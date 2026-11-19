import os
import re
import asyncio
from typing import List, Literal, Optional

from fastapi import APIRouter, Request, HTTPException, UploadFile, File, Form
from pydantic import BaseModel, Field

from core import (db, iso, new_id, enc, sha256_hex, gen_case_id, gen_access_code, hash_code,
                  audit, rate_limit, put_object)

router = APIRouter(prefix="/public")

CATEGORIES = [
    "suspected_crime", "abuse_or_neglect", "unwanted_touching", "persistent_advances",
    "inappropriate_messages", "possible_incest", "boundary_violation", "trusted_adult_misconduct",
    "other_safety", "unsure",
]
SOURCE_LABELS = ["observed", "disclosed_to_me", "heard_from_another", "personally_experienced"]
OBSERVATION_METHODS = ["natural_sight", "spiritual_sight", "angel_of_god", "present_in_person", "from_a_distance",
                       "felt_in_body", "smelled", "heard", "other_way"]
YNU = Literal["yes", "no", "unsure"]
YNU_OPT = Literal["yes", "no", "unsure", ""]
PUBLIC_STATUS = {
    "received": "Received — waiting for a person to review it",
    "in_review": "Being reviewed by a trained person",
    "escalated": "Being reviewed by a trained person",
    "referred": "A review step has been completed",
    "closed": "Closed",
}
ALLOWED_EXT = {"jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png", "webp": "image/webp", "pdf": "application/pdf", "txt": "text/plain"}
MAX_FILE_BYTES = 10 * 1024 * 1024
MAX_FILES_PER_CASE = 5
MAGIC = {"jpg": [b"\xff\xd8\xff"], "jpeg": [b"\xff\xd8\xff"], "png": [b"\x89PNG"], "webp": [b"RIFF"], "pdf": [b"%PDF"]}


class Assistance(BaseModel):
    filed_with_assistance: bool = False
    helper_name: str = Field(default="", max_length=200)
    helper_relationship: str = Field(default="", max_length=200)
    person_consented: bool = False
    scope: str = Field(default="", max_length=1000)


class ReportIn(BaseModel):
    category: str = ""
    source_labels: List[str] = []
    observation_methods: List[str] = []
    observation_details: str = Field(default="", max_length=4000)
    account: str = Field(default="", max_length=12000)
    approx_date: str = Field(default="", max_length=200)
    date_unknown: bool = False
    location: str = Field(default="", max_length=500)
    location_unknown: bool = False
    people_involved: str = Field(default="", max_length=3000)
    minor_involved: YNU_OPT = ""
    immediate_danger: YNU_OPT = ""
    anonymous: bool = True
    contact_name: str = Field(default="", max_length=200)
    contact_method: str = Field(default="", max_length=50)
    contact_value: str = Field(default="", max_length=300)
    contact_safety_notes: str = Field(default="", max_length=1000)
    assistance: Assistance = Assistance()
    accuracy_ack: bool = False
    has_attachments: bool = False


class ConfessionIn(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    name_type: Literal["legal", "chosen"]
    statement: str = Field(min_length=10, max_length=12000)
    acknowledgement: str = Field(default="", max_length=4000)
    prayer_text: str = Field(default="", max_length=4000)
    others_at_risk: YNU
    own_conduct_ack: bool
    review_ack: bool
    assistance: Assistance = Assistance()


class CaseAccessIn(BaseModel):
    case_id: str = Field(min_length=4, max_length=40)
    access_code: str = Field(min_length=8, max_length=60)


class SupplementIn(CaseAccessIn):
    text: str = Field(min_length=3, max_length=6000)


class PrayerIn(BaseModel):
    first_name: str = Field(default="", max_length=100)
    request: str = Field(min_length=5, max_length=3000)
    share_consent: bool = False
    no_allegations_ack: bool


def _digest(text: str) -> str:
    return sha256_hex(re.sub(r"\W+", " ", text.lower()).strip().encode())


def _assistance_doc(a: Assistance) -> dict:
    if not a.filed_with_assistance:
        return {"filed_with_assistance": False}
    if not a.helper_name.strip() or not a.helper_relationship.strip():
        raise HTTPException(status_code=422, detail="Please give the helper's name and relationship for an assisted filing.")
    return {"filed_with_assistance": True, "helper_name_enc": enc(a.helper_name), "helper_relationship": a.helper_relationship,
            "person_consented": a.person_consented, "scope": a.scope}


async def _new_case(intake_type: str, category: str, urgency: str, flags: list) -> tuple[dict, str]:
    code = gen_access_code()
    case_id = gen_case_id()
    while await db.cases.find_one({"case_id": case_id}, {"_id": 1}):
        case_id = gen_case_id()
    case = {
        "id": new_id(), "case_id": case_id, "intake_type": intake_type, "category": category,
        "status": "received", "urgency": urgency, "jurisdiction": "USA", "assigned_to": None,
        "assigned_name": None, "flags": flags, "conflict_flag": False, "safeguarding_escalated": False,
        "recused": [], "public_status_note": "", "access_code_hash": hash_code(code),
        "created_at": iso(), "updated_at": iso(),
    }
    await db.cases.insert_one(case)
    return case, code


async def _case_by_access(case_id: str, access_code: str) -> dict:
    case = await db.cases.find_one({"case_id": case_id.strip().upper()}, {"_id": 0})
    if not case or case["access_code_hash"] != hash_code(access_code):
        raise HTTPException(status_code=404, detail="We could not match that case ID and access code.")
    return case


@router.post("/reports")
async def submit_report(body: ReportIn, request: Request):
    if body.category and body.category not in CATEGORIES:
        raise HTTPException(status_code=422, detail="Unknown category.")
    if any(s not in SOURCE_LABELS for s in body.source_labels):
        raise HTTPException(status_code=422, detail="Unknown source label.")
    if any(m not in OBSERVATION_METHODS for m in body.observation_methods):
        raise HTTPException(status_code=422, detail="Unknown observation type.")
    assistance = _assistance_doc(body.assistance)
    has_anything = (body.category or body.source_labels or body.observation_methods or body.minor_involved or body.immediate_danger
                    or body.date_unknown or body.location_unknown or assistance["filed_with_assistance"] or body.has_attachments
                    or any(s.strip() for s in (body.observation_details, body.account, body.approx_date, body.location,
                                               body.people_involved, body.contact_name, body.contact_value)))
    if not has_anything:
        raise HTTPException(status_code=422, detail="Please share at least something before submitting.")
    await rate_limit(request, "submit", 8, 60)
    missing = [label for label, empty in [
        ("kind of concern", not body.category), ("how they know", not body.source_labels),
        ("how observed", not body.observation_methods and not body.observation_details.strip()),
        ("what happened", not body.account.strip()), ("date", not body.approx_date.strip() and not body.date_unknown),
        ("location", not body.location.strip() and not body.location_unknown), ("people involved", not body.people_involved.strip()),
        ("child involved question", not body.minor_involved), ("danger question", not body.immediate_danger),
        ("contact details", not body.anonymous and not body.contact_value.strip()), ("accuracy confirmation", not body.accuracy_ack),
    ] if empty]
    digest = _digest(body.account) if body.account.strip() else ""
    flags = []
    if digest and await db.reports.find_one({"digest": digest}, {"_id": 1}):
        flags.append("possible_duplicate")
    if missing:
        flags.append("incomplete_submission")
    if any(m in ("spiritual_sight", "angel_of_god", "felt_in_body", "smelled") for m in body.observation_methods):
        flags.append("spiritual_or_sensory_witness")
    if body.minor_involved == "yes":
        flags.append("minor_involved")
    if body.immediate_danger == "yes":
        flags.append("immediate_danger_reported")
    if assistance["filed_with_assistance"]:
        flags.append("filed_with_assistance")
    urgency = "urgent" if body.immediate_danger == "yes" else (
        "priority" if body.minor_involved == "yes" or body.category in ("abuse_or_neglect", "possible_incest") else "standard")
    case, code = await _new_case("report", body.category or "not_given", urgency, flags)
    await db.reports.insert_one({
        "case_id": case["case_id"], "source_labels": body.source_labels, "account_enc": enc(body.account),
        "observation_methods": body.observation_methods, "observation_details_enc": enc(body.observation_details),
        "missing_fields": missing,
        "approx_date": "" if body.date_unknown else body.approx_date, "date_unknown": body.date_unknown,
        "location_enc": "" if body.location_unknown else enc(body.location), "location_unknown": body.location_unknown,
        "people_involved_enc": enc(body.people_involved), "minor_involved": body.minor_involved,
        "immediate_danger": body.immediate_danger, "digest": digest, "assistance": assistance, "created_at": iso(),
    })
    await db.contacts.insert_one({
        "case_id": case["case_id"], "anonymous": body.anonymous,
        "name_enc": "" if body.anonymous else enc(body.contact_name),
        "method": "" if body.anonymous else body.contact_method,
        "value_enc": "" if body.anonymous else enc(body.contact_value),
        "safety_notes_enc": "" if body.anonymous else enc(body.contact_safety_notes),
    })
    await audit("public:reporter", "case.submitted", "report", case["case_id"], f"urgency={urgency}")
    return {"case_id": case["case_id"], "access_code": code, "urgency": urgency, "created_at": case["created_at"]}


@router.post("/confessions")
async def submit_confession(body: ConfessionIn, request: Request):
    if not body.own_conduct_ack or not body.review_ack:
        raise HTTPException(status_code=422, detail="Please confirm both acknowledgements before submitting.")
    assistance = _assistance_doc(body.assistance)
    await rate_limit(request, "submit", 8, 60)
    urgency = "urgent" if body.others_at_risk == "yes" else "priority"
    flags = ["others_at_risk_reported"] if body.others_at_risk == "yes" else []
    case, code = await _new_case("confession", "own_conduct", urgency, flags)
    await db.confessions.insert_one({
        "case_id": case["case_id"], "name_enc": enc(body.name), "name_type": body.name_type,
        "statement_enc": enc(body.statement), "acknowledgement_enc": enc(body.acknowledgement),
        "prayer_text_enc": enc(body.prayer_text), "others_at_risk": body.others_at_risk,
        "assistance": assistance, "created_at": iso(),
    })
    await audit("public:confessor", "case.submitted", "confession", case["case_id"], f"urgency={urgency}")
    return {"case_id": case["case_id"], "access_code": code, "urgency": urgency, "created_at": case["created_at"]}


@router.post("/cases/{case_id}/evidence")
async def upload_evidence(case_id: str, request: Request, access_code: str = Form(...), file: UploadFile = File(...)):
    await rate_limit(request, "evidence", 20, 60)
    case = await _case_by_access(case_id, access_code)
    if case["intake_type"] != "report":
        raise HTTPException(status_code=400, detail="Attachments are only accepted for reports.")
    if await db.evidence.count_documents({"case_id": case["case_id"]}) >= MAX_FILES_PER_CASE:
        raise HTTPException(status_code=400, detail=f"A case can hold up to {MAX_FILES_PER_CASE} files.")
    ext = (file.filename or "").rsplit(".", 1)[-1].lower() if "." in (file.filename or "") else ""
    if ext not in ALLOWED_EXT:
        raise HTTPException(status_code=400, detail="Allowed file types: JPG, PNG, WEBP, PDF, TXT.")
    data = await file.read()
    if len(data) == 0 or len(data) > MAX_FILE_BYTES:
        raise HTTPException(status_code=400, detail="Each file must be under 10 MB.")
    if ext in MAGIC and not any(data.startswith(m) for m in MAGIC[ext]):
        raise HTTPException(status_code=400, detail="The file contents do not match its type.")
    evidence_id = new_id()
    path = f"{os.environ['APP_STORAGE_PREFIX']}/evidence/{case['case_id']}/{evidence_id}.{ext}"
    result = await asyncio.to_thread(put_object, path, data, ALLOWED_EXT[ext])
    digest = sha256_hex(data)
    await db.evidence.insert_one({
        "id": evidence_id, "case_id": case["case_id"], "storage_path": result["path"],
        "original_filename": file.filename[:200], "content_type": ALLOWED_EXT[ext], "size": len(data),
        "sha256": digest, "is_deleted": False, "created_at": iso(),
        "custody": [{"at": iso(), "actor": "submitter", "action": "uploaded", "sha256": digest}],
    })
    await audit("public:reporter", "evidence.uploaded", "evidence", evidence_id, f"case={case['case_id']} sha256={digest[:16]}")
    return {"id": evidence_id, "filename": file.filename, "size": len(data)}


@router.post("/status")
async def check_status(body: CaseAccessIn, request: Request):
    await rate_limit(request, "status", 10, 15)
    case = await _case_by_access(body.case_id, body.access_code)
    await audit("public:case_holder", "case.status_checked", "case", case["case_id"])
    return {"case_id": case["case_id"], "intake_type": case["intake_type"],
            "status_label": PUBLIC_STATUS.get(case["status"], "Received"), "last_updated": case["updated_at"][:10],
            "message": case.get("public_status_note", "")}


@router.post("/supplements")
async def add_supplement(body: SupplementIn, request: Request):
    await rate_limit(request, "status", 10, 15)
    case = await _case_by_access(body.case_id, body.access_code)
    await db.supplements.insert_one({"id": new_id(), "case_id": case["case_id"], "text_enc": enc(body.text),
                                     "source": "submitter", "created_at": iso()})
    await audit("public:case_holder", "case.supplement_added", "case", case["case_id"])
    return {"ok": True}


@router.post("/prayer")
async def submit_prayer(body: PrayerIn, request: Request):
    if not body.no_allegations_ack:
        raise HTTPException(status_code=422, detail="Please confirm your request does not name or accuse anyone.")
    await rate_limit(request, "prayer", 6, 60)
    pid = new_id()
    await db.prayer_requests.insert_one({
        "id": pid, "first_name": body.first_name.strip(), "request_enc": enc(body.request),
        "share_consent": body.share_consent, "status": "pending", "shareable_text_enc": "",
        "moderator_note": "", "moderated_by": None, "created_at": iso(), "updated_at": iso(),
    })
    await audit("public:prayer", "prayer.submitted", "prayer_request", pid)
    return {"ok": True}


@router.get("/scripture")
async def scripture():
    verses = await db.scriptures.find({"active": True}, {"_id": 0}).sort("order", 1).to_list(100)
    return [{"id": v["id"], "reference": v["reference"], "text": v["adapted_text"] or v["original_text"],
             "adapted": bool(v["adapted_text"]), "adaptation_note": v.get("adaptation_note", ""), "translation": "KJV"} for v in verses]
