import re
import asyncio
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel, Field

from core import (db, iso, new_id, enc, dec, sha256_hex, audit, audit_hash, require_roles, hash_password,
                  public_user, get_object, ROLES, CASE_ROLES, CONFESSION_ROLES, PRAYER_ROLES)

router = APIRouter(prefix="/staff")
STATUSES = ["received", "in_review", "escalated", "referred", "closed"]
URGENCIES = ["standard", "priority", "urgent"]
INDEPENDENT_ROLES = ("admin", "safeguarding_lead")


class CaseUpdate(BaseModel):
    status: Optional[Literal["received", "in_review", "escalated", "referred", "closed"]] = None
    urgency: Optional[Literal["standard", "priority", "urgent"]] = None
    assigned_to: Optional[str] = None
    conflict_flag: Optional[bool] = None
    safeguarding_escalated: Optional[bool] = None
    public_status_note: Optional[str] = Field(default=None, max_length=300)
    required_routes: Optional[list[Literal["police", "dcf"]]] = None
    reason: str = Field(min_length=3, max_length=1000)


class AgencyContactIn(BaseModel):
    agency_type: Literal["police", "dcf", "crime_stoppers", "fbi", "other"]
    recipient: str = Field(min_length=2, max_length=300)
    outcome: Literal["completed", "attempt"]
    basis: Literal["legal_duty", "discretionary"]
    consent_obtained: bool = False
    details_shared: str = Field(default="", max_length=2000)
    reference: str = Field(default="", max_length=200)
    contacted_at: str = Field(min_length=10, max_length=40)
    follow_up_assigned_to: str = ""
    follow_up_note: str = Field(default="", max_length=500)


class NoteIn(BaseModel):
    text: str = Field(min_length=2, max_length=6000)


class ReferralIn(BaseModel):
    recipient: str = Field(min_length=2, max_length=300)
    legal_basis: str = Field(min_length=2, max_length=1000)
    notes: str = Field(default="", max_length=3000)


class RecuseIn(BaseModel):
    reason: str = Field(min_length=3, max_length=1000)


class PrayerModerate(BaseModel):
    status: Literal["approved", "declined", "pending"]
    shareable_text: str = Field(default="", max_length=3000)
    moderator_note: str = Field(default="", max_length=1000)


class UserCreate(BaseModel):
    email: str = Field(min_length=3, max_length=200)
    name: str = Field(min_length=1, max_length=200)
    role: Literal["admin", "safeguarding_lead", "reviewer", "prayer_moderator"]
    password: str = Field(min_length=10, max_length=200)


class UserUpdate(BaseModel):
    role: Optional[Literal["admin", "safeguarding_lead", "reviewer", "prayer_moderator"]] = None
    active: Optional[bool] = None
    password: Optional[str] = Field(default=None, min_length=10, max_length=200)


class ScriptureIn(BaseModel):
    reference: str = Field(min_length=2, max_length=100)
    original_text: str = Field(min_length=2, max_length=2000)
    adapted_text: str = Field(default="", max_length=2000)
    adaptation_note: str = Field(default="", max_length=300)
    active: bool = True
    order: int = 0


def _case_scope(user: dict) -> dict:
    query = {"recused": {"$ne": user["id"]}}
    if user["role"] not in CONFESSION_ROLES:
        query["intake_type"] = "report"
    if user["role"] not in INDEPENDENT_ROLES:
        query["conflict_flag"] = {"$ne": True}
    return query


async def _load_case(case_id: str, user: dict) -> dict:
    case = await db.cases.find_one({"case_id": case_id}, {"_id": 0, "access_code_hash": 0})
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    if case["intake_type"] == "confession" and user["role"] not in CONFESSION_ROLES:
        raise HTTPException(status_code=403, detail="Confessions are restricted to safeguarding leads.")
    if user["id"] in case.get("recused", []):
        raise HTTPException(status_code=403, detail="You declared a conflict of interest for this case.")
    if case.get("conflict_flag") and user["role"] not in INDEPENDENT_ROLES:
        raise HTTPException(status_code=403, detail="This case is under independent handling.")
    return case


def _assistance_view(a: dict) -> dict:
    if not a or not a.get("filed_with_assistance"):
        return {"filed_with_assistance": False}
    return {"filed_with_assistance": True, "helper_name": dec(a.get("helper_name_enc", "")), "helper_relationship": a.get("helper_relationship", ""),
            "person_consented": a.get("person_consented", False), "scope": a.get("scope", "")}


@router.get("/stats")
async def stats(user: dict = Depends(require_roles(*ROLES))):
    out = {}
    if user["role"] in CASE_ROLES:
        scope = _case_scope(user)
        out["open_cases"] = await db.cases.count_documents({**scope, "status": {"$ne": "closed"}})
        out["urgent"] = await db.cases.count_documents({**scope, "status": {"$ne": "closed"}, "urgency": "urgent"})
        out["unassigned"] = await db.cases.count_documents({**scope, "status": {"$ne": "closed"}, "assigned_to": None})
        out["escalated"] = await db.cases.count_documents({**scope, "safeguarding_escalated": True, "status": {"$ne": "closed"}})
    if user["role"] in PRAYER_ROLES:
        out["prayer_pending"] = await db.prayer_requests.count_documents({"status": "pending"})
    return out


@router.get("/cases")
async def list_cases(user: dict = Depends(require_roles(*CASE_ROLES)), intake_type: Optional[str] = None,
                     status: Optional[str] = None, urgency: Optional[str] = None, q: Optional[str] = None,
                     mine: bool = False):
    query = _case_scope(user)
    if intake_type in ("report", "confession") and not (intake_type == "confession" and user["role"] not in CONFESSION_ROLES):
        query["intake_type"] = intake_type
    if status in STATUSES:
        query["status"] = status
    if urgency in URGENCIES:
        query["urgency"] = urgency
    if q:
        query["case_id"] = {"$regex": re.escape(q.strip().upper()[:20])}
    if mine:
        query["assigned_to"] = user["id"]
    cases = await db.cases.find(query, {"_id": 0, "access_code_hash": 0, "recused": 0}).sort("created_at", -1).to_list(500)
    order = {"urgent": 0, "priority": 1, "standard": 2}
    cases.sort(key=lambda c: (c["status"] == "closed", order.get(c["urgency"], 3)))
    return cases


@router.get("/cases/{case_id}")
async def case_detail(case_id: str, user: dict = Depends(require_roles(*CASE_ROLES))):
    case = await _load_case(case_id, user)
    out = {"case": case}
    if case["intake_type"] == "report":
        r = await db.reports.find_one({"case_id": case_id}, {"_id": 0})
        out["submission"] = {
            "source_labels": r["source_labels"], "account": dec(r["account_enc"]), "approx_date": r["approx_date"],
            "observation_methods": r.get("observation_methods", []), "observation_details": dec(r.get("observation_details_enc", "")),
            "missing_fields": r.get("missing_fields", []),
            "date_unknown": r["date_unknown"], "location": dec(r["location_enc"]), "location_unknown": r["location_unknown"],
            "people_involved": dec(r["people_involved_enc"]), "minor_involved": r["minor_involved"],
            "immediate_danger": r["immediate_danger"], "assistance": _assistance_view(r.get("assistance")), "created_at": r["created_at"],
            "person_location": dec(r.get("person_location_enc", "")), "approximate_age": r.get("approximate_age", ""),
        }
        c = await db.contacts.find_one({"case_id": case_id}, {"_id": 0})
        out["contact"] = {"anonymous": c["anonymous"], "name": dec(c["name_enc"]), "method": c["method"],
                          "value": dec(c["value_enc"]), "safety_notes": dec(c["safety_notes_enc"]), "follow_up": dec(c.get("follow_up_enc", ""))}
    else:
        f = await db.confessions.find_one({"case_id": case_id}, {"_id": 0})
        out["submission"] = {
            "name": dec(f["name_enc"]), "name_type": f["name_type"], "statement": dec(f["statement_enc"]),
            "acknowledgement": dec(f["acknowledgement_enc"]), "prayer_text": dec(f["prayer_text_enc"]),
            "others_at_risk": f["others_at_risk"], "assistance": _assistance_view(f.get("assistance")), "created_at": f["created_at"],
        }
    sups = await db.supplements.find({"case_id": case_id}, {"_id": 0}).sort("created_at", 1).to_list(200)
    out["supplements"] = [{"id": s["id"], "text": dec(s["text_enc"]), "source": s["source"], "created_at": s["created_at"]} for s in sups]
    notes = await db.notes.find({"case_id": case_id}, {"_id": 0}).sort("created_at", 1).to_list(500)
    out["notes"] = [{"id": n["id"], "text": dec(n["text_enc"]), "author_name": n["author_name"], "created_at": n["created_at"]} for n in notes]
    refs = await db.referrals.find({"case_id": case_id}, {"_id": 0}).sort("created_at", 1).to_list(100)
    out["referrals"] = [{**{k: v for k, v in x.items() if k != "notes_enc"}, "notes": dec(x["notes_enc"])} for x in refs]
    out["evidence"] = await db.evidence.find({"case_id": case_id, "is_deleted": False}, {"_id": 0, "storage_path": 0}).to_list(20)
    history = await db.audit_events.find({"record_id": case_id}, {"_id": 0, "hash": 0, "prev_hash": 0}).sort("seq", -1).to_list(100)
    out["history"] = history
    contacts = await db.agency_contacts.find({"case_id": case_id}, {"_id": 0}).sort("contacted_at", 1).to_list(200)
    out["agency_contacts"] = [{**{k: v for k, v in x.items() if k != "details_enc"}, "details_shared": dec(x["details_enc"])} for x in contacts]
    await audit(user["email"], "case.viewed", "case", case_id)
    return out


@router.patch("/cases/{case_id}")
async def update_case(case_id: str, body: CaseUpdate, user: dict = Depends(require_roles(*CASE_ROLES))):
    case = await _load_case(case_id, user)
    changes = {}
    if body.status and body.status != case["status"]:
        changes["status"] = body.status
    if body.urgency and body.urgency != case["urgency"]:
        changes["urgency"] = body.urgency
    if body.assigned_to is not None and body.assigned_to != (case.get("assigned_to") or ""):
        if body.assigned_to == "":
            changes.update({"assigned_to": None, "assigned_name": None})
        else:
            staff = await db.users.find_one({"id": body.assigned_to, "active": True}, {"_id": 0})
            if not staff or staff["role"] not in CASE_ROLES:
                raise HTTPException(status_code=400, detail="That staff member cannot be assigned cases.")
            if staff["id"] in case.get("recused", []):
                raise HTTPException(status_code=400, detail="That staff member declared a conflict for this case.")
            if case["intake_type"] == "confession" and staff["role"] not in CONFESSION_ROLES:
                raise HTTPException(status_code=400, detail="Confessions can only be assigned to safeguarding leads.")
            if case.get("conflict_flag") and staff["role"] not in INDEPENDENT_ROLES:
                raise HTTPException(status_code=400, detail="Independent-handling cases need a safeguarding lead.")
            changes.update({"assigned_to": staff["id"], "assigned_name": staff["name"]})
    if body.conflict_flag is not None and body.conflict_flag != case.get("conflict_flag"):
        changes["conflict_flag"] = body.conflict_flag
        if body.conflict_flag and case.get("assigned_to"):
            assignee = await db.users.find_one({"id": case["assigned_to"]}, {"_id": 0, "role": 1})
            if assignee and assignee["role"] not in INDEPENDENT_ROLES:
                changes.update({"assigned_to": None, "assigned_name": None})
    if body.safeguarding_escalated is not None and body.safeguarding_escalated != case.get("safeguarding_escalated"):
        changes["safeguarding_escalated"] = body.safeguarding_escalated
        if body.safeguarding_escalated and case["status"] in ("received", "in_review"):
            changes["status"] = "escalated"
    if body.required_routes is not None and sorted(body.required_routes) != sorted(case.get("required_routes", [])):
        changes["required_routes"] = sorted(set(body.required_routes))
    if body.public_status_note is not None and body.public_status_note != case.get("public_status_note", ""):
        changes["public_status_note"] = body.public_status_note
    if not changes:
        raise HTTPException(status_code=400, detail="Nothing changed.")
    changes["updated_at"] = iso()
    await db.cases.update_one({"case_id": case_id}, {"$set": changes})
    summary = ", ".join(f"{k}={v}" for k, v in changes.items() if k not in ("updated_at", "assigned_to"))
    await audit(user["email"], "case.updated", "case", case_id, f"{summary} | reason: {body.reason}")
    return await db.cases.find_one({"case_id": case_id}, {"_id": 0, "access_code_hash": 0, "recused": 0})


@router.post("/cases/{case_id}/recuse")
async def recuse(case_id: str, body: RecuseIn, user: dict = Depends(require_roles(*CASE_ROLES))):
    case = await _load_case(case_id, user)
    update = {"$addToSet": {"recused": user["id"]}, "$set": {"updated_at": iso()}}
    if case.get("assigned_to") == user["id"]:
        update["$set"].update({"assigned_to": None, "assigned_name": None})
    await db.cases.update_one({"case_id": case_id}, update)
    await audit(user["email"], "case.conflict_declared", "case", case_id, body.reason)
    return {"ok": True}


@router.post("/cases/{case_id}/agency-contacts")
async def add_agency_contact(case_id: str, body: AgencyContactIn, user: dict = Depends(require_roles(*CASE_ROLES))):
    await _load_case(case_id, user)
    if body.basis == "discretionary" and not body.consent_obtained:
        raise HTTPException(status_code=400, detail="A discretionary referral needs the person's permission first. Record that permission was given.")
    assignee_name = None
    if body.outcome == "attempt":
        staff = await db.users.find_one({"id": body.follow_up_assigned_to, "active": True}, {"_id": 0})
        if not staff or staff["role"] not in CASE_ROLES:
            raise HTTPException(status_code=400, detail="An unsuccessful attempt needs a staff member assigned to follow up.")
        assignee_name = staff["name"]
    doc = {"id": new_id(), "case_id": case_id, **body.model_dump(exclude={"details_shared"}), "details_enc": enc(body.details_shared),
           "follow_up_name": assignee_name, "created_by_name": user["name"], "created_at": iso()}
    await db.agency_contacts.insert_one(doc)
    update = {"$set": {"updated_at": iso()}}
    if body.outcome == "completed":
        update["$addToSet"] = {"completed_routes": body.agency_type}
    await db.cases.update_one({"case_id": case_id}, update)
    await audit(user["email"], f"agency.contact_{body.outcome}", "case", case_id, f"type={body.agency_type} recipient={body.recipient} basis={body.basis}")
    return {"ok": True}


@router.post("/cases/{case_id}/notes")
async def add_note(case_id: str, body: NoteIn, user: dict = Depends(require_roles(*CASE_ROLES))):
    await _load_case(case_id, user)
    note = {"id": new_id(), "case_id": case_id, "text_enc": enc(body.text), "author_id": user["id"], "author_name": user["name"], "created_at": iso()}
    await db.notes.insert_one(note)
    await audit(user["email"], "case.note_added", "case", case_id)
    return {"id": note["id"], "text": body.text, "author_name": user["name"], "created_at": note["created_at"]}


@router.post("/cases/{case_id}/referrals")
async def add_referral(case_id: str, body: ReferralIn, user: dict = Depends(require_roles(*CASE_ROLES))):
    await _load_case(case_id, user)
    ref = {"id": new_id(), "case_id": case_id, "recipient": body.recipient, "legal_basis": body.legal_basis,
           "notes_enc": enc(body.notes), "created_by_name": user["name"], "created_at": iso()}
    await db.referrals.insert_one(ref)
    await audit(user["email"], "case.referral_recorded", "case", case_id, f"recipient={body.recipient}")
    return {k: v for k, v in ref.items() if k not in ("notes_enc", "_id")} | {"notes": body.notes}


@router.get("/evidence/{evidence_id}/download")
async def download_evidence(evidence_id: str, user: dict = Depends(require_roles(*CASE_ROLES))):
    ev = await db.evidence.find_one({"id": evidence_id, "is_deleted": False}, {"_id": 0})
    if not ev:
        raise HTTPException(status_code=404, detail="File not found")
    await _load_case(ev["case_id"], user)
    data, _ = await asyncio.to_thread(get_object, ev["storage_path"])
    intact = sha256_hex(data) == ev["sha256"]
    await db.evidence.update_one({"id": evidence_id}, {"$push": {"custody": {"at": iso(), "actor": user["email"], "action": "downloaded", "integrity_ok": intact}}})
    await audit(user["email"], "evidence.downloaded", "case", ev["case_id"], f"evidence={evidence_id} integrity_ok={intact}")
    return Response(content=data, media_type=ev["content_type"], headers={
        "Content-Disposition": f'attachment; filename="{ev["case_id"]}-{evidence_id[:8]}.{ev["original_filename"].rsplit(".", 1)[-1]}"',
        "X-Integrity-OK": str(intact).lower(), "Cache-Control": "no-store"})


@router.get("/assignees")
async def assignees(user: dict = Depends(require_roles(*CASE_ROLES))):
    users = await db.users.find({"active": True, "role": {"$in": list(CASE_ROLES)}}, {"_id": 0, "id": 1, "name": 1, "role": 1}).to_list(500)
    return users


@router.get("/prayer")
async def list_prayer(user: dict = Depends(require_roles(*PRAYER_ROLES)), status: Optional[str] = None):
    query = {"status": status} if status in ("pending", "approved", "declined") else {}
    items = await db.prayer_requests.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return [{"id": p["id"], "first_name": p["first_name"], "request": dec(p["request_enc"]), "share_consent": p["share_consent"],
             "status": p["status"], "shareable_text": dec(p.get("shareable_text_enc", "")), "moderator_note": p["moderator_note"],
             "moderated_by": p["moderated_by"], "created_at": p["created_at"]} for p in items]


@router.patch("/prayer/{prayer_id}")
async def moderate_prayer(prayer_id: str, body: PrayerModerate, user: dict = Depends(require_roles(*PRAYER_ROLES))):
    p = await db.prayer_requests.find_one({"id": prayer_id}, {"_id": 0})
    if not p:
        raise HTTPException(status_code=404, detail="Request not found")
    if body.status == "approved" and body.shareable_text.strip() and not p["share_consent"]:
        raise HTTPException(status_code=400, detail="The requester did not consent to sharing; keep it private.")
    await db.prayer_requests.update_one({"id": prayer_id}, {"$set": {
        "status": body.status, "shareable_text_enc": enc(body.shareable_text), "moderator_note": body.moderator_note,
        "moderated_by": user["name"], "updated_at": iso()}})
    await audit(user["email"], "prayer.moderated", "prayer_request", prayer_id, f"status={body.status}")
    return {"ok": True}


@router.get("/users")
async def list_users(user: dict = Depends(require_roles("admin"))):
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).sort("created_at", 1).to_list(500)
    return [public_user(u) for u in users]


@router.post("/users")
async def create_user(body: UserCreate, user: dict = Depends(require_roles("admin"))):
    email = body.email.strip().lower()
    if await db.users.find_one({"email": email}, {"_id": 1}):
        raise HTTPException(status_code=400, detail="A staff account with that email already exists.")
    doc = {"id": new_id(), "email": email, "name": body.name.strip(), "role": body.role, "active": True,
           "password_hash": hash_password(body.password), "created_at": iso()}
    await db.users.insert_one(doc)
    await audit(user["email"], "user.created", "user", doc["id"], f"role={body.role} email={email}")
    return public_user(doc)


@router.patch("/users/{user_id}")
async def update_user(user_id: str, body: UserUpdate, user: dict = Depends(require_roles("admin"))):
    target = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    if user_id == user["id"] and (body.active is False or (body.role and body.role != "admin")):
        raise HTTPException(status_code=400, detail="You cannot remove your own admin access.")
    changes = {}
    if body.role:
        changes["role"] = body.role
    if body.active is not None:
        changes["active"] = body.active
    if body.password:
        changes["password_hash"] = hash_password(body.password)
    if not changes:
        raise HTTPException(status_code=400, detail="Nothing changed.")
    update = {"$set": changes}
    if body.password or body.active is False or body.role:
        update["$inc"] = {"token_version": 1}
    await db.users.update_one({"id": user_id}, update)
    detail = ", ".join(f"{k}={v}" for k, v in changes.items() if k != "password_hash") + (" password_reset" if body.password else "")
    await audit(user["email"], "user.updated", "user", user_id, detail)
    return public_user({**target, **changes})


@router.get("/audit")
async def audit_log(user: dict = Depends(require_roles("admin")), limit: int = Query(200, ge=1, le=1000), q: Optional[str] = None):
    pattern = re.escape(q[:40]) if q else ""
    query = {"$or": [{"record_id": {"$regex": pattern}}, {"action": {"$regex": pattern}}, {"actor": {"$regex": pattern}}]} if q else {}
    return await db.audit_events.find(query, {"_id": 0}).sort("seq", -1).to_list(limit)


@router.get("/audit/verify")
async def verify_audit(user: dict = Depends(require_roles("admin"))):
    prev, count = "GENESIS", 0
    async for ev in db.audit_events.find({}, {"_id": 0}).sort("seq", 1):
        if ev["prev_hash"] != prev or audit_hash(ev) != ev["hash"]:
            return {"intact": False, "checked": count, "broken_at_seq": ev["seq"]}
        prev, count = ev["hash"], count + 1
    await audit(user["email"], "audit.verified", "audit", "chain", f"events={count}")
    return {"intact": True, "checked": count}


@router.get("/scripture")
async def list_scripture(user: dict = Depends(require_roles("admin"))):
    return await db.scriptures.find({}, {"_id": 0}).sort("order", 1).to_list(200)


@router.post("/scripture")
async def create_scripture(body: ScriptureIn, user: dict = Depends(require_roles("admin"))):
    doc = {"id": new_id(), **body.model_dump(), "created_at": iso()}
    await db.scriptures.insert_one(doc)
    await audit(user["email"], "scripture.created", "scripture", doc["id"], body.reference)
    doc.pop("_id", None)
    return doc


@router.put("/scripture/{sid}")
async def update_scripture(sid: str, body: ScriptureIn, user: dict = Depends(require_roles("admin"))):
    res = await db.scriptures.update_one({"id": sid}, {"$set": body.model_dump()})
    if not res.matched_count:
        raise HTTPException(status_code=404, detail="Verse not found")
    await audit(user["email"], "scripture.updated", "scripture", sid, f"{body.reference} active={body.active}")
    return await db.scriptures.find_one({"id": sid}, {"_id": 0})
