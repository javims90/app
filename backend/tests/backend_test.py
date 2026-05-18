"""Backend tests for English Quest - auth, curriculum, progress."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ['REACT_APP_BACKEND_URL'].rstrip('/') if os.environ.get('REACT_APP_BACKEND_URL') else 'https://english-quest-76.preview.emergentagent.com'
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@example.com"
ADMIN_PASSWORD = "admin123"


@pytest.fixture(scope="module")
def admin_session():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, r.text
    return s


@pytest.fixture(scope="module")
def new_user_session():
    s = requests.Session()
    email = f"TEST_{uuid.uuid4().hex[:8]}@example.com"
    r = s.post(f"{API}/auth/register", json={"email": email, "password": "Passw0rd!", "name": "Test User"})
    assert r.status_code == 200, r.text
    s.email = email
    return s


# Health
def test_root():
    r = requests.get(f"{API}/")
    assert r.status_code == 200
    assert r.json().get("app") == "English Quest"


# Auth
def test_login_admin_sets_cookies():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200
    data = r.json()
    assert data["user"]["email"] == ADMIN_EMAIL
    assert data["user"]["role"] == "admin"
    assert "access_token" in s.cookies or "access_token" in data


def test_login_invalid():
    r = requests.post(f"{API}/auth/login", json={"email": "nope@example.com", "password": "wrong"})
    assert r.status_code == 401


def test_register_and_me(new_user_session):
    r = new_user_session.get(f"{API}/auth/me")
    assert r.status_code == 200
    assert r.json()["email"] == new_user_session.email


def test_register_duplicate(new_user_session):
    r = new_user_session.post(f"{API}/auth/register",
                              json={"email": new_user_session.email, "password": "Passw0rd!", "name": "Dup"})
    assert r.status_code == 400


def test_me_unauth():
    r = requests.get(f"{API}/auth/me")
    assert r.status_code == 401


def test_refresh(new_user_session):
    r = new_user_session.post(f"{API}/auth/refresh")
    assert r.status_code == 200


def test_logout_clears_cookies():
    s = requests.Session()
    s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    r = s.post(f"{API}/auth/logout")
    assert r.status_code == 200
    # cleared cookies => me should 401
    s2 = requests.Session()
    r2 = s2.get(f"{API}/auth/me")
    assert r2.status_code == 401


# Curriculum
def test_curriculum_levels():
    r = requests.get(f"{API}/curriculum")
    assert r.status_code == 200
    levels = r.json()["levels"]
    ids = [lv["id"] for lv in levels]
    assert ids == ["A1", "A2", "B1", "B2", "C1", "C2"]
    for lv in levels:
        assert 8 <= len(lv["lessons"]) <= 10
        for lsn in lv["lessons"]:
            assert len(lsn["questions"]) > 0


# Progress
def test_progress_complete_and_persist(new_user_session):
    payload = {"level_id": "A1", "lesson_id": "a1-l1", "correct": 5, "total": 5}
    r = new_user_session.post(f"{API}/progress/complete", json=payload)
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["earned_xp"] > 0
    assert data["lesson_completed"] is True
    assert "A1::a1-l1" in data["user"]["completed_lessons"]
    assert "first_step" in data["user"]["badges"]

    # GET progress
    r2 = new_user_session.get(f"{API}/progress")
    assert r2.status_code == 200
    assert "A1::a1-l1" in r2.json()["completed_lessons"]


def test_progress_invalid_lesson(new_user_session):
    r = new_user_session.post(f"{API}/progress/complete",
                              json={"level_id": "ZZ", "lesson_id": "x", "correct": 1, "total": 1})
    assert r.status_code == 404


def test_progress_unauth():
    r = requests.post(f"{API}/progress/complete",
                      json={"level_id": "A1", "lesson_id": "a1-l1", "correct": 1, "total": 1})
    assert r.status_code == 401
