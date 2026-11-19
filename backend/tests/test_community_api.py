# Regression tests for community reporting API: public intake, evidence, status, prayer, auth, RBAC, case mgmt, audit, scripture
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
ADMIN = {"email": "f.b.fisher73@gmail.com", "password": "FisherAdmin2026"}
PW = "TestPass12345!"
RUN = uuid.uuid4().hex[:6]
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
STATE = {}


def login(email, password):
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    return s


def report_payload(**kw):
    p = {"category": "unsure", "source_labels": ["observed"], "account": f"TEST_ account {RUN} {uuid.uuid4().hex}",
         "minor_involved": "no", "immediate_danger": "no", "anonymous": True, "accuracy_ack": True}
    p.update(kw)
    return p


@pytest.fixture(scope="module")
def admin():
    return login(**ADMIN)


@pytest.fixture(scope="module")
def staff(admin):
    out = {}
    for role in ("reviewer", "safeguarding_lead", "prayer_moderator"):
        email = f"test_{role}_{RUN}@example.com"
        r = admin.post(f"{API}/staff/users", json={"email": email, "name": f"TEST_{role}", "role": role, "password": PW})
        assert r.status_code == 200, r.text
        out[role] = {"id": r.json()["id"], "session": login(email, PW)}
    yield out
    for v in out.values():
        admin.patch(f"{API}/staff/users/{v['id']}", json={"active": False})


@pytest.fixture(scope="module")
def report():
    r = requests.post(f"{API}/public/reports", json=report_payload(category="abuse_or_neglect"))
    assert r.status_code == 200, r.text
    return r.json()


@pytest.fixture(scope="module")
def confession():
    r = requests.post(f"{API}/public/confessions", json={"name": f"TEST_{RUN}", "name_type": "chosen",
                      "statement": "TEST_ statement own conduct long enough", "others_at_risk": "no",
                      "own_conduct_ack": True, "review_ack": True})
    assert r.status_code == 200, r.text
    return r.json()


# --- Auth / playbook
class TestAuth:
    def test_login_cookies(self):
        r = requests.post(f"{API}/auth/login", json=ADMIN)
        assert r.status_code == 200 and r.json()["role"] == "admin"
        sc = r.headers.get("set-cookie", "").lower()
        assert "access_token" in sc and "httponly" in sc and "secure" in sc and "samesite=none" in sc

    def test_me_and_refresh(self, admin):
        assert admin.get(f"{API}/auth/me").json()["email"] == ADMIN["email"]
        assert admin.post(f"{API}/auth/refresh").status_code == 200

    def test_cors_credentials(self):
        r = requests.options(f"{API}/auth/login", headers={"Origin": BASE_URL, "Access-Control-Request-Method": "POST"})
        assert r.headers.get("access-control-allow-origin") == BASE_URL
        assert r.headers.get("access-control-allow-credentials") == "true"

    def test_lockout_after_5(self, admin):
        email = f"test_lock_{RUN}@example.com"
        admin.post(f"{API}/staff/users", json={"email": email, "name": "TEST_lock", "role": "reviewer", "password": PW})
        codes = [requests.post(f"{API}/auth/login", json={"email": email, "password": "wrongpass"}).status_code for _ in range(5)]
        assert codes == [401] * 5
        r = requests.post(f"{API}/auth/login", json={"email": email, "password": PW})
        assert r.status_code == 429


# --- Public intake
class TestPublic:
    def test_report_receipt(self, report):
        assert report["case_id"].startswith("CG-") and len(report["access_code"]) == 23
        assert report["urgency"] == "priority"

    def test_report_validation(self):
        # all fields are optional now (iteration 2); invalid enum values still 422
        r = requests.post(f"{API}/public/reports", json=report_payload(category="TEST_bogus"))
        assert r.status_code == 422

    def test_status_and_wrong_code(self, report):
        r = requests.post(f"{API}/public/status", json={"case_id": report["case_id"], "access_code": report["access_code"]})
        assert r.status_code == 200 and "Received" in r.json()["status_label"]
        r = requests.post(f"{API}/public/status", json={"case_id": report["case_id"], "access_code": "AAAAA-BBBBB-CCCCC-DDDDD"})
        assert r.status_code == 404

    def test_supplement(self, report):
        r = requests.post(f"{API}/public/supplements", json={"case_id": report["case_id"], "access_code": report["access_code"], "text": "TEST_ supplement"})
        assert r.status_code == 200

    def test_prayer(self):
        r = requests.post(f"{API}/public/prayer", json={"request": "TEST_ prayer please", "no_allegations_ack": False})
        assert r.status_code == 422
        r = requests.post(f"{API}/public/prayer", json={"first_name": "TEST_", "request": "TEST_ prayer please", "no_allegations_ack": True})
        assert r.status_code == 200

    def test_evidence_limits(self, report):
        url = f"{API}/public/cases/{report['case_id']}/evidence"
        d = {"access_code": report["access_code"]}
        assert requests.post(url, data=d, files={"file": ("a.exe", b"MZ123", "application/octet-stream")}).status_code == 400
        assert requests.post(url, data=d, files={"file": ("a.png", b"notpng", "image/png")}).status_code == 400
        big = b"%PDF" + b"0" * (10 * 1024 * 1024 + 10)
        assert requests.post(url, data=d, files={"file": ("big.pdf", big, "application/pdf")}).status_code == 400
        for i in range(5):
            r = requests.post(url, data=d, files={"file": (f"e{i}.png", PNG, "image/png")})
            assert r.status_code == 200, r.text
        r = requests.post(url, data=d, files={"file": ("e6.png", PNG, "image/png")})
        assert r.status_code == 400 and "5" in r.json()["detail"]


# --- RBAC & case management
class TestStaff:
    def test_rbac(self, staff, report, confession):
        rev, pm, sl = staff["reviewer"]["session"], staff["prayer_moderator"]["session"], staff["safeguarding_lead"]["session"]
        ids = [c["case_id"] for c in rev.get(f"{API}/staff/cases").json()]
        assert report["case_id"] in ids and confession["case_id"] not in ids
        assert rev.get(f"{API}/staff/cases/{confession['case_id']}").status_code == 403
        for p in ("audit", "users", "scripture"):
            assert rev.get(f"{API}/staff/{p}").status_code == 403
        assert pm.get(f"{API}/staff/cases").status_code == 403
        assert pm.get(f"{API}/staff/prayer").status_code == 200
        assert confession["case_id"] in [c["case_id"] for c in sl.get(f"{API}/staff/cases").json()]

    def test_case_detail_and_supplement(self, admin, report):
        d = admin.get(f"{API}/staff/cases/{report['case_id']}").json()
        assert d["submission"]["account"].startswith("TEST_")
        assert any(s["text"] == "TEST_ supplement" for s in d["supplements"])
        assert len(d["evidence"]) == 5
        STATE["ev"] = d["evidence"][0]["id"]

    def test_update_requires_reason(self, admin, report):
        r = admin.patch(f"{API}/staff/cases/{report['case_id']}", json={"status": "in_review"})
        assert r.status_code == 422
        r = admin.patch(f"{API}/staff/cases/{report['case_id']}", json={"status": "in_review", "urgency": "urgent", "reason": "TEST_ triage"})
        assert r.status_code == 200 and r.json()["status"] == "in_review" and r.json()["urgency"] == "urgent"

    def test_assign_and_escalate(self, admin, staff, report):
        rid = staff["reviewer"]["id"]
        r = admin.patch(f"{API}/staff/cases/{report['case_id']}", json={"assigned_to": rid, "reason": "TEST_ assign"})
        assert r.status_code == 200 and r.json()["assigned_to"] == rid
        r = admin.patch(f"{API}/staff/cases/{report['case_id']}", json={"safeguarding_escalated": True, "reason": "TEST_ esc"})
        assert r.status_code == 200 and r.json()["status"] == "escalated"
        s = requests.post(f"{API}/public/status", json={"case_id": report["case_id"], "access_code": report["access_code"]}).json()
        assert "escalat" not in s["status_label"].lower() and "Being reviewed" in s["status_label"]

    def test_notes_referrals_history(self, admin, report):
        cid = report["case_id"]
        assert admin.post(f"{API}/staff/cases/{cid}/notes", json={"text": "TEST_ note"}).status_code == 200
        assert admin.post(f"{API}/staff/cases/{cid}/referrals", json={"recipient": "TEST_ CPS", "legal_basis": "TEST_ mandated"}).status_code == 200
        d = admin.get(f"{API}/staff/cases/{cid}").json()
        assert d["notes"][-1]["text"] == "TEST_ note" and d["referrals"][-1]["recipient"] == "TEST_ CPS"
        assert any(h["action"] == "case.updated" for h in d["history"])

    def test_evidence_download(self, admin):
        r = admin.get(f"{API}/staff/evidence/{STATE['ev']}/download")
        assert r.status_code == 200 and r.headers.get("x-integrity-ok") == "true" and r.content == PNG

    def test_conflict_and_recuse(self, admin, staff, report):
        rev = staff["reviewer"]["session"]
        # reviewer recuse on a fresh report
        r2 = requests.post(f"{API}/public/reports", json=report_payload()).json()
        assert rev.post(f"{API}/staff/cases/{r2['case_id']}/recuse", json={"reason": "TEST_ conflict"}).status_code == 200
        assert rev.get(f"{API}/staff/cases/{r2['case_id']}").status_code == 403
        assert r2["case_id"] not in [c["case_id"] for c in rev.get(f"{API}/staff/cases").json()]
        # conflict flag hides from reviewer and unassigns reviewer
        r = admin.patch(f"{API}/staff/cases/{report['case_id']}", json={"conflict_flag": True, "reason": "TEST_ indep"})
        assert r.status_code == 200 and r.json()["assigned_to"] is None
        assert rev.get(f"{API}/staff/cases/{report['case_id']}").status_code == 403

    def test_bad_search_regex(self, admin):
        r = admin.get(f"{API}/staff/cases", params={"q": "("})
        assert r.status_code in (200, 400), f"cases search regex -> {r.status_code}"

    def test_audit_verify(self, admin):
        assert len(admin.get(f"{API}/staff/audit").json()) > 0
        v = admin.get(f"{API}/staff/audit/verify").json()
        assert v["intact"] is True and v["checked"] > 0

    def test_audit_bad_regex(self, admin):
        r = admin.get(f"{API}/staff/audit", params={"q": "("})
        assert r.status_code in (200, 400), f"audit search regex -> {r.status_code}"

    def test_scripture_inactive_hidden(self, admin):
        ref = f"TEST_ {RUN} 1:1"
        r = admin.post(f"{API}/staff/scripture", json={"reference": ref, "original_text": "TEST_ text", "active": True, "order": 99})
        assert r.status_code == 200
        sid = r.json()["id"]
        assert ref in [v["reference"] for v in requests.get(f"{API}/public/scripture").json()]
        r = admin.put(f"{API}/staff/scripture/{sid}", json={"reference": ref, "original_text": "TEST_ text2", "active": False, "order": 99})
        assert r.status_code == 200 and r.json()["active"] is False
        assert ref not in [v["reference"] for v in requests.get(f"{API}/public/scripture").json()]
