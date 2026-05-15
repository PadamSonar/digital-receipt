import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://expense-snap-43.preview.emergentagent.com").rstrip("/")


@pytest.fixture(scope="session")
def base_url():
    return BASE_URL


@pytest.fixture(scope="session")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def auth_user(api):
    """Sign up a fresh TEST_ user for the whole session and return token + user dict."""
    email = f"test_{uuid.uuid4().hex[:10]}@gmail.com"
    pwd = "test123"
    r = api.post(f"{BASE_URL}/api/auth/signup", json={"fullName": "TEST User", "email": email, "password": pwd})
    assert r.status_code == 200, f"signup failed: {r.status_code} {r.text}"
    data = r.json()
    return {"token": data["token"], "user": data["user"], "email": email, "password": pwd}


@pytest.fixture(scope="session")
def auth_headers(auth_user):
    return {"Authorization": f"Bearer {auth_user['token']}", "Content-Type": "application/json"}
