"""Backend API tests for Digital Receipt app — auth, receipts CRUD, OCR (Gemini 3 Flash), analytics."""
import os
import uuid
from datetime import datetime, timezone

import pytest
import requests

from _receipt_image import make_receipt_image_b64

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://expense-snap-43.preview.emergentagent.com").rstrip("/")


# ---------------- HEALTH ----------------
class TestHealth:
    def test_root(self, api):
        r = api.get(f"{BASE_URL}/api/")
        assert r.status_code == 200
        assert r.json().get("ok") is True


# ---------------- AUTH ----------------
class TestAuth:
    def test_signup_login_me(self, api):
        email = f"test_{uuid.uuid4().hex[:10]}@gmail.com"
        # signup
        r = api.post(f"{BASE_URL}/api/auth/signup",
                     json={"fullName": "TEST Alpha", "email": email, "password": "test123"})
        assert r.status_code == 200, r.text
        body = r.json()
        assert "token" in body and "user" in body
        u = body["user"]
        assert u["email"] == email.lower()
        assert u["currency"] == "INR" and u["defaultCategory"] == "Other"
        token = body["token"]

        # duplicate signup -> 400
        r2 = api.post(f"{BASE_URL}/api/auth/signup",
                      json={"fullName": "x", "email": email, "password": "test123"})
        assert r2.status_code == 400

        # weak password
        r3 = api.post(f"{BASE_URL}/api/auth/signup",
                      json={"fullName": "x", "email": f"test_{uuid.uuid4().hex[:6]}@gmail.com", "password": "123"})
        assert r3.status_code == 400

        # login
        r4 = api.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": "test123"})
        assert r4.status_code == 200
        assert r4.json()["user"]["id"] == u["id"]

        # bad login
        r5 = api.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": "wrong"})
        assert r5.status_code == 401

        # me
        r6 = api.get(f"{BASE_URL}/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert r6.status_code == 200
        assert r6.json()["email"] == email.lower()

        # me without token
        r7 = api.get(f"{BASE_URL}/api/auth/me")
        assert r7.status_code == 401

    def test_patch_me(self, api, auth_headers):
        r = api.patch(f"{BASE_URL}/api/auth/me",
                      headers=auth_headers,
                      json={"currency": "USD", "defaultCategory": "Food", "fullName": "TEST Updated"})
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["currency"] == "USD"
        assert data["defaultCategory"] == "Food"
        assert data["fullName"] == "TEST Updated"
        # GET verify
        r2 = api.get(f"{BASE_URL}/api/auth/me", headers=auth_headers)
        assert r2.json()["currency"] == "USD"
        # reset back to INR
        api.patch(f"{BASE_URL}/api/auth/me", headers=auth_headers, json={"currency": "INR"})


# ---------------- RECEIPTS CRUD ----------------
class TestReceipts:
    def test_full_crud(self, api, auth_headers):
        payload = {
            "receiptImage": None,
            "shopName": "TEST Coffee Co",
            "receiptDate": "2026-01-15",
            "amount": 432.50,
            "category": "Food",
            "paymentMode": "UPI",
            "notes": "morning brew",
        }
        # Create
        r = api.post(f"{BASE_URL}/api/receipts", headers=auth_headers, json=payload)
        assert r.status_code == 200, r.text
        rec = r.json()
        assert rec["shopName"] == payload["shopName"]
        assert rec["amount"] == 432.50
        assert "id" in rec and "userId" in rec
        rid = rec["id"]

        # Get by id
        r2 = api.get(f"{BASE_URL}/api/receipts/{rid}", headers=auth_headers)
        assert r2.status_code == 200
        assert r2.json()["id"] == rid

        # List
        r3 = api.get(f"{BASE_URL}/api/receipts", headers=auth_headers)
        assert r3.status_code == 200
        assert any(x["id"] == rid for x in r3.json())

        # Update
        upd = dict(payload, amount=500.0, notes="updated")
        r4 = api.put(f"{BASE_URL}/api/receipts/{rid}", headers=auth_headers, json=upd)
        assert r4.status_code == 200
        assert r4.json()["amount"] == 500.0
        # GET verify update
        r4b = api.get(f"{BASE_URL}/api/receipts/{rid}", headers=auth_headers)
        assert r4b.json()["amount"] == 500.0
        assert r4b.json()["notes"] == "updated"

        # Delete
        r5 = api.delete(f"{BASE_URL}/api/receipts/{rid}", headers=auth_headers)
        assert r5.status_code == 200
        # GET verify 404
        r6 = api.get(f"{BASE_URL}/api/receipts/{rid}", headers=auth_headers)
        assert r6.status_code == 404

    def test_unauthorised(self, api):
        r = api.get(f"{BASE_URL}/api/receipts")
        assert r.status_code == 401

    def test_get_unknown(self, api, auth_headers):
        r = api.get(f"{BASE_URL}/api/receipts/does-not-exist", headers=auth_headers)
        assert r.status_code == 404


# ---------------- ANALYTICS ----------------
class TestAnalytics:
    @pytest.fixture(scope="class")
    def seeded(self, api, auth_headers):
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        month = datetime.now(timezone.utc).strftime("%Y-%m")
        ids = []
        for sn, amt, cat, d in [
            ("TEST Cafe",    120.0, "Food",     today),
            ("TEST Grocer",  500.0, "Grocery",  f"{month}-02"),
            ("TEST Uber",    200.0, "Travel",   today),
        ]:
            r = api.post(f"{BASE_URL}/api/receipts", headers=auth_headers,
                         json={"shopName": sn, "amount": amt, "category": cat,
                               "paymentMode": "Cash", "receiptDate": d, "notes": ""})
            assert r.status_code == 200, r.text
            ids.append(r.json()["id"])
        yield {"today": today, "month": month, "ids": ids}
        for rid in ids:
            api.delete(f"{BASE_URL}/api/receipts/{rid}", headers=auth_headers)

    def test_summary(self, api, auth_headers, seeded):
        r = api.get(f"{BASE_URL}/api/analytics/summary", headers=auth_headers)
        assert r.status_code == 200
        data = r.json()
        for k in ("monthTotal", "todayTotal", "count", "topCategory", "byCategory"):
            assert k in data
        assert data["todayTotal"] >= 320.0  # 120 + 200 today
        assert data["monthTotal"] >= 820.0
        assert isinstance(data["byCategory"], list)

    def test_monthly(self, api, auth_headers, seeded):
        r = api.get(f"{BASE_URL}/api/analytics/monthly?months=6", headers=auth_headers)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) == 6
        assert {"month", "amount"} <= set(data[0].keys())
        # current month should hold our 820+
        cur = next((x for x in data if x["month"] == seeded["month"]), None)
        assert cur is not None and cur["amount"] >= 820.0

    def test_daily(self, api, auth_headers, seeded):
        r = api.get(f"{BASE_URL}/api/analytics/daily?days=7", headers=auth_headers)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) == 7
        today = next((x for x in data if x["date"] == seeded["today"]), None)
        assert today is not None and today["amount"] >= 320.0


# ---------------- OCR (Gemini 3 Flash) ----------------
class TestOCR:
    def test_ocr_real_receipt(self, api, auth_headers):
        b64 = make_receipt_image_b64()
        assert len(b64) > 5000  # non-trivial image
        r = api.post(f"{BASE_URL}/api/ocr/receipt",
                     headers={**auth_headers},
                     json={"imageBase64": b64},
                     timeout=90)
        assert r.status_code == 200, f"OCR failed {r.status_code}: {r.text}"
        data = r.json()
        # required fields present
        for k in ("shopName", "receiptDate", "amount", "category", "paymentMode", "notes", "rawText"):
            assert k in data, f"missing {k} in OCR response"
        # The image very clearly says STARBUCKS / TOTAL 735
        assert isinstance(data["amount"], (int, float))
        # Soft assertion: model should recognise something
        assert data["shopName"] or data["rawText"], f"OCR returned empty: {data}"
        # Category should be one of allowed
        assert data["category"] in {"Food", "Grocery", "Travel", "Fuel", "Shopping",
                                    "Medical", "Bills", "Office", "Personal", "Other"}
        assert data["paymentMode"] in {"Cash", "UPI", "Card", "Net Banking", "Other"}

    def test_ocr_requires_auth(self, api):
        r = api.post(f"{BASE_URL}/api/ocr/receipt", json={"imageBase64": "abc"})
        assert r.status_code == 401
