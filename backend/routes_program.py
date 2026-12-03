from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from core import db, iso, new_id, audit, require_roles

router = APIRouter()
PROGRAM_FIELDS = ["operator_name", "staff_hours", "recipients", "retention", "follow_up_options"]

SEED_DIRECTORY = [
    ("Lee", "sheriff", "Lee County Sheriff's Office", "Unincorporated Lee County and areas it serves", "239-477-1000", "https://www.sheriffleefl.org/contact-us/"),
    ("Lee", "police", "Fort Myers Police Department", "City of Fort Myers", "239-321-7700", "https://fortmyers.gov/m/directory/department?did=34"),
    ("Lee", "police", "Cape Coral Police Department", "City of Cape Coral", "239-574-3223", "https://sao20.org/victim-witness-services/agency-contact-for-victims/"),
    ("Collier", "sheriff", "Collier County Sheriff's Office", "Unincorporated Collier County and areas it serves", "239-252-9300", "https://www.colliersheriff.org/my-ccso/contacts-and-emails"),
    ("Collier", "police", "Naples Police Department", "City of Naples", "239-213-4844", "https://www.naplesgov.com/police"),
    ("Charlotte", "sheriff", "Charlotte County Sheriff's Office", "Unincorporated Charlotte County and areas it serves", "941-639-2101", "https://www.ccso.org/"),
    ("Charlotte", "police", "Punta Gorda Police Department", "City of Punta Gorda", "941-639-4111", "https://www.ci.punta-gorda.fl.us/government/police"),
    ("Hendry", "sheriff", "Hendry County Sheriff's Office", "Hendry County", "863-674-4060", "https://sao20.org/victim-witness-services/agency-contact-for-victims/"),
    ("Glades", "sheriff", "Glades County Sheriff's Office", "Glades County", "863-946-1600", "https://sao20.org/victim-witness-services/agency-contact-for-victims/"),
]


class ProgramIn(BaseModel):
    operator_name: str = Field(default="", max_length=200)
    staff_hours: str = Field(default="", max_length=300)
    recipients: str = Field(default="", max_length=500)
    retention: str = Field(default="", max_length=500)
    follow_up_options: str = Field(default="", max_length=500)
    intake_enabled: bool = False


class DirectoryIn(BaseModel):
    county: str = Field(min_length=2, max_length=60)
    kind: Literal["sheriff", "police"]
    name: str = Field(min_length=2, max_length=200)
    area: str = Field(default="", max_length=300)
    phone: str = Field(min_length=7, max_length=40)
    source_url: str = Field(default="", max_length=400)
    verified: bool = False


async def get_program() -> dict:
    doc = await db.settings.find_one({"key": "program"}, {"_id": 0}) or {}
    out = {f: doc.get(f, "") for f in PROGRAM_FIELDS}
    out["intake_enabled"] = bool(doc.get("intake_enabled"))
    out["intake_open"] = out["intake_enabled"] and all(out[f].strip() for f in PROGRAM_FIELDS)
    return out


async def seed_program(org_name: str):
    if not await db.settings.find_one({"key": "program"}, {"_id": 1}):
        await db.settings.insert_one({"key": "program", "operator_name": org_name, "intake_enabled": False, "updated_at": iso()})
    if await db.directory.count_documents({}) == 0:
        await db.directory.insert_many([{"id": new_id(), "county": c, "kind": k, "name": n, "area": a, "phone": p, "source_url": s,
                                         "verified": False, "created_at": iso()} for c, k, n, a, p, s in SEED_DIRECTORY])


@router.get("/public/program")
async def public_program():
    return await get_program()


@router.get("/public/directory")
async def public_directory():
    return await db.directory.find({"verified": True}, {"_id": 0, "source_url": 0}).sort([("county", 1), ("kind", 1)]).to_list(200)


@router.get("/staff/settings")
async def staff_settings(user: dict = Depends(require_roles("admin"))):
    return await get_program()


@router.put("/staff/settings")
async def update_settings(body: ProgramIn, user: dict = Depends(require_roles("admin"))):
    data = body.model_dump()
    if body.intake_enabled and not all(data[f].strip() for f in PROGRAM_FIELDS):
        raise HTTPException(status_code=400, detail="Fill in the operator, staff hours, recipients, retention and follow-up options before opening the form.")
    await db.settings.update_one({"key": "program"}, {"$set": {**data, "updated_at": iso()}}, upsert=True)
    await audit(user["email"], "settings.program_updated", "settings", "program", f"intake_enabled={body.intake_enabled}")
    return await get_program()


@router.get("/staff/directory")
async def staff_directory(user: dict = Depends(require_roles("admin"))):
    return await db.directory.find({}, {"_id": 0}).sort([("county", 1), ("kind", 1)]).to_list(200)


@router.post("/staff/directory")
async def add_directory(body: DirectoryIn, user: dict = Depends(require_roles("admin"))):
    doc = {"id": new_id(), **body.model_dump(), "created_at": iso()}
    await db.directory.insert_one(doc)
    await audit(user["email"], "directory.created", "directory", doc["id"], f"{body.name} verified={body.verified}")
    doc.pop("_id", None)
    return doc


@router.put("/staff/directory/{entry_id}")
async def update_directory(entry_id: str, body: DirectoryIn, user: dict = Depends(require_roles("admin"))):
    res = await db.directory.update_one({"id": entry_id}, {"$set": body.model_dump()})
    if not res.matched_count:
        raise HTTPException(status_code=404, detail="Entry not found")
    await audit(user["email"], "directory.updated", "directory", entry_id, f"{body.name} verified={body.verified}")
    return await db.directory.find_one({"id": entry_id}, {"_id": 0})
