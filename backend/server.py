"""Main FastAPI server for English Quest - gamified English learning app."""
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import logging
import secrets
from datetime import datetime, timezone, timedelta
from typing import Optional, List

import bcrypt
import jwt
from bson import ObjectId
from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field

from curriculum import CURRICULUM

# ---------- DB ----------
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# ---------- Constants ----------
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_MINUTES = 60 * 24  # 24h for smoother UX during demo
REFRESH_TOKEN_DAYS = 7
MAX_FAILED_ATTEMPTS = 5
LOCKOUT_MINUTES = 15

# ---------- App ----------
app = FastAPI(title="English Quest API")
api_router = APIRouter(prefix="/api")

# ---------- Helpers ----------
def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id, "email": email, "type": "access",
        "exp": datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_MINUTES),
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id, "type": "refresh",
        "exp": datetime.now(timezone.utc) + timedelta(days=REFRESH_TOKEN_DAYS),
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def set_auth_cookies(response: Response, access: str, refresh: str):
    response.set_cookie("access_token", access, httponly=True, secure=True, samesite="none",
                        max_age=ACCESS_TOKEN_MINUTES * 60, path="/")
    response.set_cookie("refresh_token", refresh, httponly=True, secure=True, samesite="none",
                        max_age=REFRESH_TOKEN_DAYS * 86400, path="/")


def serialize_user(user_doc: dict) -> dict:
    return {
        "id": str(user_doc["_id"]),
        "email": user_doc["email"],
        "name": user_doc.get("name", ""),
        "role": user_doc.get("role", "user"),
        "xp": user_doc.get("xp", 0),
        "streak": user_doc.get("streak", 0),
        "last_active": user_doc.get("last_active"),
        "completed_lessons": user_doc.get("completed_lessons", []),
        "badges": user_doc.get("badges", []),
        "created_at": user_doc.get("created_at"),
    }


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


# ---------- Schemas ----------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str = Field(min_length=1, max_length=80)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class CompleteLessonIn(BaseModel):
    level_id: str
    lesson_id: str
    correct: int
    total: int


# ---------- Auth Routes ----------
@api_router.post("/auth/register")
async def register(payload: RegisterIn, request: Request, response: Response):
    email = payload.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    doc = {
        "email": email,
        "password_hash": hash_password(payload.password),
        "name": payload.name.strip(),
        "role": "user",
        "xp": 0,
        "streak": 0,
        "last_active": None,
        "completed_lessons": [],
        "badges": [],
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    result = await db.users.insert_one(doc)
    doc["_id"] = result.inserted_id
    user_id = str(result.inserted_id)
    access = create_access_token(user_id, email)
    refresh = create_refresh_token(user_id)
    set_auth_cookies(response, access, refresh)
    return {"user": serialize_user(doc), "access_token": access}


@api_router.post("/auth/login")
async def login(payload: LoginIn, request: Request, response: Response):
    email = payload.email.lower().strip()
    ip = request.client.host if request.client else "unknown"
    identifier = f"{ip}:{email}"

    # brute force check
    attempt = await db.login_attempts.find_one({"identifier": identifier})
    if attempt and attempt.get("count", 0) >= MAX_FAILED_ATTEMPTS:
        locked_until = attempt.get("locked_until")
        if locked_until and datetime.fromisoformat(locked_until) > datetime.now(timezone.utc):
            raise HTTPException(status_code=429, detail="Too many failed attempts. Try again later.")

    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        count = (attempt.get("count", 0) if attempt else 0) + 1
        locked_until = (datetime.now(timezone.utc) + timedelta(minutes=LOCKOUT_MINUTES)).isoformat() \
            if count >= MAX_FAILED_ATTEMPTS else None
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {"$set": {"count": count, "locked_until": locked_until}},
            upsert=True,
        )
        raise HTTPException(status_code=401, detail="Invalid email or password")

    await db.login_attempts.delete_one({"identifier": identifier})
    user_id = str(user["_id"])
    access = create_access_token(user_id, email)
    refresh = create_refresh_token(user_id)
    set_auth_cookies(response, access, refresh)
    return {"user": serialize_user(user), "access_token": access}


@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"ok": True}


@api_router.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return serialize_user(user)


@api_router.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user_id = payload["sub"]
        user = await db.users.find_one({"_id": ObjectId(user_id)})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        access = create_access_token(user_id, user["email"])
        response.set_cookie("access_token", access, httponly=True, secure=True, samesite="none",
                            max_age=ACCESS_TOKEN_MINUTES * 60, path="/")
        return {"ok": True}
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")


# ---------- Curriculum ----------
def public_curriculum():
    """Return curriculum without exposing 'correct' answers in question metadata? 
    Keep correct answer since this is a learning app prototype — frontend checks immediately.
    """
    return CURRICULUM


@api_router.get("/curriculum")
async def get_curriculum():
    return {"levels": public_curriculum()}


# ---------- Progress ----------
def compute_badges(user: dict) -> List[str]:
    badges = set(user.get("badges", []))
    completed = user.get("completed_lessons", [])
    xp = user.get("xp", 0)
    streak = user.get("streak", 0)

    if len(completed) >= 1:
        badges.add("first_step")
    if len(completed) >= 5:
        badges.add("getting_started")
    if len(completed) >= 15:
        badges.add("dedicated_learner")
    if xp >= 100:
        badges.add("xp_100")
    if xp >= 500:
        badges.add("xp_500")
    if xp >= 1000:
        badges.add("xp_1000")
    if streak >= 3:
        badges.add("streak_3")
    if streak >= 7:
        badges.add("streak_7")
    if streak >= 30:
        badges.add("streak_30")

    # level completion badges
    for level in CURRICULUM:
        lesson_ids = {f"{level['id']}::{lsn['id']}" for lsn in level["lessons"]}
        if lesson_ids.issubset(set(completed)):
            badges.add(f"master_{level['id']}")
    return sorted(badges)


@api_router.post("/progress/complete")
async def complete_lesson(payload: CompleteLessonIn, user: dict = Depends(get_current_user)):
    # find lesson
    level = next((l for l in CURRICULUM if l["id"] == payload.level_id), None)
    if not level:
        raise HTTPException(status_code=404, detail="Level not found")
    lesson = next((ls for ls in level["lessons"] if ls["id"] == payload.lesson_id), None)
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")

    lesson_key = f"{payload.level_id}::{payload.lesson_id}"
    completed = list(user.get("completed_lessons", []))
    already_done = lesson_key in completed

    # XP: full XP for full score, partial otherwise. Half XP if already done (replay)
    base_xp = lesson["xp"]
    score_ratio = (payload.correct / max(payload.total, 1))
    earned = int(round(base_xp * score_ratio))
    if already_done:
        earned = max(1, earned // 2)

    if not already_done and score_ratio >= 0.6:
        completed.append(lesson_key)

    # Streak
    today = datetime.now(timezone.utc).date()
    last_active_str = user.get("last_active")
    streak = user.get("streak", 0)
    if last_active_str:
        last = datetime.fromisoformat(last_active_str).date()
        if last == today:
            pass  # same day, keep streak
        elif (today - last).days == 1:
            streak += 1
        else:
            streak = 1
    else:
        streak = 1

    new_xp = user.get("xp", 0) + earned
    update = {
        "xp": new_xp,
        "streak": streak,
        "last_active": datetime.now(timezone.utc).isoformat(),
        "completed_lessons": completed,
    }
    # compute badges
    temp_user = {**user, **update}
    update["badges"] = compute_badges(temp_user)

    await db.users.update_one({"_id": user["_id"]}, {"$set": update})
    fresh = await db.users.find_one({"_id": user["_id"]})
    return {
        "user": serialize_user(fresh),
        "earned_xp": earned,
        "lesson_completed": (not already_done) and score_ratio >= 0.6,
        "score_ratio": score_ratio,
    }


@api_router.get("/progress")
async def get_progress(user: dict = Depends(get_current_user)):
    return serialize_user(user)


# ---------- Health ----------
@api_router.get("/")
async def root():
    return {"app": "English Quest", "version": "1.0"}


app.include_router(api_router)


# ---------- CORS ----------
frontend_url = os.environ.get("FRONTEND_URL", "http://localhost:3000")
allowed = [frontend_url, "http://localhost:3000"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------- Logging ----------
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ---------- Startup ----------
@app.on_event("startup")
async def startup():
    # indexes
    await db.users.create_index("email", unique=True)
    await db.login_attempts.create_index("identifier")
    await db.password_reset_tokens.create_index("expires_at", expireAfterSeconds=0)

    # seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@example.com").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Admin",
            "role": "admin",
            "xp": 0,
            "streak": 0,
            "last_active": None,
            "completed_lessons": [],
            "badges": [],
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info(f"Seeded admin: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one({"email": admin_email},
                                  {"$set": {"password_hash": hash_password(admin_password)}})
        logger.info("Admin password updated from env")


@app.on_event("shutdown")
async def shutdown():
    client.close()
