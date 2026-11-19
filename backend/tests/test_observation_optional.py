# Iteration 2: observation type fields, all-optional report submission, missing_fields + flags in staff views
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
ADMIN = {"email": "f.b.fisher73@gmail.com", "password": "FisherAdmin2026"}
RUN = uuid.uuid4().hex[:6]
STATE = {}


@pytest.fixture(scope="module")
def admin():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json=ADMIN)
    assert r.status_code == 200, r.text
    return s


class TestObservationIntake:
    def test_only_observation_fields(self):
        r = requests.post(f"{API}/public/reports", json={
            "observation_methods": ["spiritual_sight", "heard"],
            "observation_details": f"TEST_obs_{RUN} saw it with my spiritual eye"})
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["case_id"].startswith("CG-") and d["access_code"]
        assert d["urgency"] == "standard"
        STATE["partial"] = d["case_id"]

    def test_invalid_observation_method(self):
        r = requests.post(f"{API}/public/reports", json={"observation_methods": ["TEST_xray"]})
        assert r.status_code == 422
        assert "observation" in r.text.lower()

    def test_complete_report(self):
        r = requests.post(f"{API}/public/reports", json={
            "category": "unsure", "source_labels": ["observed"], "observation_methods": ["natural_sight"],
            "observation_details": "TEST_ full", "account": f"TEST_full_{RUN} {uuid.uuid4().hex}",
            "approx_date": "TEST_ Jan 2026", "location": "TEST_ city", "people_involved": "TEST_ unknown",
            "minor_involved": "no", "immediate_danger": "no", "anonymous": True, "accuracy_ack": True})
        assert r.status_code == 200, r.text
        STATE["full"] = r.json()["case_id"]

    def test_observation_details_too_long(self):
        r = requests.post(f"{API}/public/reports", json={"observation_details": "x" * 4001})
        assert r.status_code == 422


class TestStaffView:
    def test_partial_case_detail(self, admin):
        r = admin.get(f"{API}/staff/cases/{STATE['partial']}")
        assert r.status_code == 200, r.text
        d = r.json()
        sub = d.get("submission") or d.get("report") or {}
        assert sub["observation_methods"] == ["spiritual_sight", "heard"]
        assert sub["observation_details"].startswith(f"TEST_obs_{RUN}")
        assert "what happened" in sub["missing_fields"] and "accuracy confirmation" in sub["missing_fields"]
        assert "how observed" not in sub["missing_fields"]
        flags = d["case"]["flags"]
        assert "incomplete_submission" in flags and "spiritual_or_sensory_witness" in flags
        assert d["case"]["category"] == "not_given"

    def test_full_case_no_missing(self, admin):
        d = admin.get(f"{API}/staff/cases/{STATE['full']}").json()
        sub = d.get("submission") or d.get("report") or {}
        assert sub["missing_fields"] == []
        assert "incomplete_submission" not in d["case"]["flags"]
        assert "spiritual_or_sensory_witness" not in d["case"]["flags"]

    def test_case_list_flags(self, admin):
        r = admin.get(f"{API}/staff/cases", params={"q": STATE["partial"]})
        assert r.status_code == 200
        body = r.json()
        items = body if isinstance(body, list) else body.get("items", body.get("cases", []))
        hit = [c for c in items if c["case_id"] == STATE["partial"]]
        assert hit and "incomplete_submission" in hit[0]["flags"]
