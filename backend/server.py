from fastapi import FastAPI, APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import json
import re
import uuid
import base64
from pathlib import Path
from datetime import datetime, timezone, timedelta
from typing import List, Optional

import bcrypt
import jwt as pyjwt
from pydantic import BaseModel, Field, EmailStr

from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Env
MONGO_URL = os.environ['MONGO_URL']
DB_NAME = os.environ['DB_NAME']
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')
JWT_SECRET = os.environ.get('JWT_SECRET', 'change-me')
JWT_ALG = 'HS256'
JWT_EXPIRE_DAYS = 30

# Mongo
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# App
app = FastAPI(title="Digital Receipt API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

# Logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ============== MODELS ==============
class SignupReq(BaseModel):
    fullName: str
    email: EmailStr
    password: str


class LoginReq(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    fullName: str
    email: EmailStr
    currency: str = "INR"
    defaultCategory: str = "Other"
    createdAt: str


class AuthResp(BaseModel):
    token: str
    user: UserOut


class UpdateUserReq(BaseModel):
    fullName: Optional[str] = None
    currency: Optional[str] = None
    defaultCategory: Optional[str] = None


class ReceiptIn(BaseModel):
    receiptImage: Optional[str] = None  # local URI path on device
    shopName: str
    receiptDate: str  # ISO date string
    amount: float
    category: str
    paymentMode: str
    notes: Optional[str] = ""


class ReceiptOut(ReceiptIn):
    id: str
    userId: str
    createdAt: str
    updatedAt: str


class OCRReq(BaseModel):
    imageBase64: str  # base64 image (no data: prefix needed)


class OCRResp(BaseModel):
    shopName: str = ""
    receiptDate: str = ""
    amount: float = 0
    category: str = "Other"
    paymentMode: str = "Cash"
    notes: str = ""
    rawText: str = ""


# ============== HELPERS ==============
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode('utf-8'), hashed.encode('utf-8'))
    except Exception:
        return False


def create_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "iat": datetime.now(timezone.utc),
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRE_DAYS),
    }
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


async def get_current_user(creds: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> dict:
    if not creds or not creds.credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = pyjwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALG])
        user_id = payload.get("sub")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


def user_to_out(u: dict) -> dict:
    return {
        "id": u["id"],
        "fullName": u["fullName"],
        "email": u["email"],
        "currency": u.get("currency", "INR"),
        "defaultCategory": u.get("defaultCategory", "Other"),
        "createdAt": u.get("createdAt", ""),
    }


# Simple keyword-based fallback categorizer
CATEGORY_KEYWORDS = {
    "Food": ["restaurant", "cafe", "coffee", "pizza", "burger", "kitchen", "diner", "eat", "starbucks", "dominos", "kfc", "mcdonald", "swiggy", "zomato", "food"],
    "Grocery": ["supermarket", "mart", "grocery", "groceries", "dmart", "bigbazaar", "reliance fresh", "more", "spencer"],
    "Travel": ["uber", "ola", "rapido", "indigo", "spicejet", "airline", "flight", "irctc", "rail", "metro", "bus", "taxi", "travel"],
    "Fuel": ["petrol", "fuel", "diesel", "hp", "bharat petroleum", "indian oil", "shell", "iocl"],
    "Shopping": ["mall", "store", "amazon", "flipkart", "myntra", "ajio", "fashion", "apparel", "clothing"],
    "Medical": ["pharmacy", "medical", "chemist", "apollo", "medplus", "hospital", "clinic", "diagnostic"],
    "Bills": ["electricity", "internet", "broadband", "airtel", "jio", "vodafone", "vi ", "bsnl", "gas bill", "water bill", "recharge"],
    "Office": ["stationery", "office", "printing", "xerox"],
    "Personal": ["salon", "spa", "barber"],
}


def guess_category(text: str) -> str:
    t = (text or "").lower()
    for cat, kws in CATEGORY_KEYWORDS.items():
        for kw in kws:
            if kw in t:
                return cat
    return "Other"


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ============== AUTH ROUTES ==============
@api_router.post("/auth/signup", response_model=AuthResp)
async def signup(body: SignupReq):
    email = body.email.lower().strip()
    if len(body.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = str(uuid.uuid4())
    doc = {
        "id": user_id,
        "fullName": body.fullName.strip(),
        "email": email,
        "passwordHash": hash_password(body.password),
        "currency": "INR",
        "defaultCategory": "Other",
        "createdAt": now_iso(),
    }
    await db.users.insert_one(doc)
    token = create_token(user_id)
    return {"token": token, "user": user_to_out(doc)}


@api_router.post("/auth/login", response_model=AuthResp)
async def login(body: LoginReq):
    email = body.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user.get("passwordHash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_token(user["id"])
    return {"token": token, "user": user_to_out(user)}


@api_router.get("/auth/me", response_model=UserOut)
async def me(user: dict = Depends(get_current_user)):
    return user_to_out(user)


@api_router.patch("/auth/me", response_model=UserOut)
async def update_me(body: UpdateUserReq, user: dict = Depends(get_current_user)):
    updates = {k: v for k, v in body.dict().items() if v is not None}
    if updates:
        await db.users.update_one({"id": user["id"]}, {"$set": updates})
    fresh = await db.users.find_one({"id": user["id"]}, {"_id": 0})
    return user_to_out(fresh)


# ============== RECEIPTS ROUTES ==============
@api_router.post("/receipts", response_model=ReceiptOut)
async def create_receipt(body: ReceiptIn, user: dict = Depends(get_current_user)):
    rid = str(uuid.uuid4())
    now = now_iso()
    doc = body.dict()
    doc.update({"id": rid, "userId": user["id"], "createdAt": now, "updatedAt": now})
    await db.receipts.insert_one(dict(doc))
    doc.pop("_id", None)
    return doc


@api_router.get("/receipts", response_model=List[ReceiptOut])
async def list_receipts(user: dict = Depends(get_current_user)):
    cursor = db.receipts.find({"userId": user["id"]}, {"_id": 0}).sort("receiptDate", -1)
    return await cursor.to_list(length=2000)


@api_router.get("/receipts/{rid}", response_model=ReceiptOut)
async def get_receipt(rid: str, user: dict = Depends(get_current_user)):
    doc = await db.receipts.find_one({"id": rid, "userId": user["id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Receipt not found")
    return doc


@api_router.put("/receipts/{rid}", response_model=ReceiptOut)
async def update_receipt(rid: str, body: ReceiptIn, user: dict = Depends(get_current_user)):
    existing = await db.receipts.find_one({"id": rid, "userId": user["id"]})
    if not existing:
        raise HTTPException(status_code=404, detail="Receipt not found")
    updates = body.dict()
    updates["updatedAt"] = now_iso()
    await db.receipts.update_one({"id": rid}, {"$set": updates})
    fresh = await db.receipts.find_one({"id": rid}, {"_id": 0})
    return fresh


@api_router.delete("/receipts/{rid}")
async def delete_receipt(rid: str, user: dict = Depends(get_current_user)):
    res = await db.receipts.delete_one({"id": rid, "userId": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Receipt not found")
    return {"ok": True}


# ============== OCR ROUTE ==============
OCR_SYSTEM = (
    "You are an expert receipt OCR engine. Extract structured fields from receipt images and return ONLY valid JSON. "
    "No markdown, no commentary."
)

OCR_USER_PROMPT = """Analyze this receipt image and extract the following fields. Return STRICT JSON only.

Fields:
- shopName: vendor/store name (string)
- receiptDate: date on receipt in YYYY-MM-DD format. If unclear, leave empty string.
- amount: total amount as a number (no currency symbol). If multiple totals, pick the grand total.
- category: ONE of [Food, Grocery, Travel, Fuel, Shopping, Medical, Bills, Office, Personal, Other]. Guess based on shop name and items.
- paymentMode: ONE of [Cash, UPI, Card, Net Banking, Other]. Guess from text; if not visible default to "Cash".
- notes: short note about items or context (max 100 chars).
- rawText: short summary of receipt text (max 200 chars).

Return JSON like:
{"shopName": "", "receiptDate": "", "amount": 0, "category": "Other", "paymentMode": "Cash", "notes": "", "rawText": ""}"""


def _extract_json(text: str) -> dict:
    if not text:
        return {}
    # strip code fences
    cleaned = re.sub(r"```(?:json)?", "", text).replace("```", "").strip()
    # find first { ... last }
    m = re.search(r"\{[\s\S]*\}", cleaned)
    if not m:
        return {}
    try:
        return json.loads(m.group(0))
    except Exception:
        return {}


@api_router.post("/ocr/receipt", response_model=OCRResp)
async def ocr_receipt(body: OCRReq, user: dict = Depends(get_current_user)):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="OCR not configured")
    b64 = body.imageBase64
    # strip data URL prefix if present
    if "," in b64 and b64.lower().startswith("data:"):
        b64 = b64.split(",", 1)[1]
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"ocr-{uuid.uuid4()}",
            system_message=OCR_SYSTEM,
        ).with_model("gemini", "gemini-3-flash-preview")
        img = ImageContent(image_base64=b64)
        msg = UserMessage(text=OCR_USER_PROMPT, file_contents=[img])
        raw = await chat.send_message(msg)
        data = _extract_json(raw if isinstance(raw, str) else str(raw))
    except Exception as e:
        logger.exception("OCR error: %s", e)
        raise HTTPException(status_code=502, detail=f"OCR failed: {e}")

    # Normalize
    shop = str(data.get("shopName", "")).strip()
    date_s = str(data.get("receiptDate", "")).strip()
    try:
        amount = float(str(data.get("amount", 0)).replace(",", "").replace("₹", "").replace("$", "").strip() or 0)
    except Exception:
        amount = 0.0
    category = str(data.get("category", "")).strip() or guess_category(shop + " " + data.get("rawText", ""))
    valid_cats = {"Food", "Grocery", "Travel", "Fuel", "Shopping", "Medical", "Bills", "Office", "Personal", "Other"}
    if category not in valid_cats:
        category = guess_category(shop + " " + str(data.get("rawText", "")))
    payment = str(data.get("paymentMode", "Cash")).strip()
    valid_pm = {"Cash", "UPI", "Card", "Net Banking", "Other"}
    if payment not in valid_pm:
        payment = "Cash"

    return OCRResp(
        shopName=shop,
        receiptDate=date_s,
        amount=amount,
        category=category,
        paymentMode=payment,
        notes=str(data.get("notes", "")).strip()[:200],
        rawText=str(data.get("rawText", "")).strip()[:500],
    )


# ============== ANALYTICS ROUTES ==============
@api_router.get("/analytics/summary")
async def analytics_summary(user: dict = Depends(get_current_user)):
    """Return dashboard summary: monthTotal, todayTotal, count, topCategory."""
    now = datetime.now(timezone.utc)
    today_str = now.strftime("%Y-%m-%d")
    month_prefix = now.strftime("%Y-%m")

    cursor = db.receipts.find({"userId": user["id"]}, {"_id": 0})
    receipts = await cursor.to_list(length=5000)

    total_month = 0.0
    total_today = 0.0
    by_cat: dict = {}
    for r in receipts:
        amt = float(r.get("amount", 0) or 0)
        date_s = str(r.get("receiptDate", ""))[:10]
        if date_s.startswith(month_prefix):
            total_month += amt
            by_cat[r.get("category", "Other")] = by_cat.get(r.get("category", "Other"), 0) + amt
        if date_s == today_str:
            total_today += amt

    top_cat = max(by_cat.items(), key=lambda x: x[1])[0] if by_cat else "—"

    return {
        "monthTotal": round(total_month, 2),
        "todayTotal": round(total_today, 2),
        "count": len(receipts),
        "topCategory": top_cat,
        "byCategory": [{"category": k, "amount": round(v, 2)} for k, v in by_cat.items()],
    }


@api_router.get("/analytics/monthly")
async def analytics_monthly(months: int = 6, user: dict = Depends(get_current_user)):
    """Return last N months totals."""
    cursor = db.receipts.find({"userId": user["id"]}, {"_id": 0})
    receipts = await cursor.to_list(length=5000)
    buckets: dict = {}
    now = datetime.now(timezone.utc)
    # initialize last N months
    keys = []
    for i in range(months - 1, -1, -1):
        y = now.year
        m = now.month - i
        while m <= 0:
            m += 12
            y -= 1
        k = f"{y:04d}-{m:02d}"
        keys.append(k)
        buckets[k] = 0.0
    for r in receipts:
        d = str(r.get("receiptDate", ""))[:7]
        if d in buckets:
            buckets[d] += float(r.get("amount", 0) or 0)
    return [{"month": k, "amount": round(buckets[k], 2)} for k in keys]


@api_router.get("/analytics/daily")
async def analytics_daily(days: int = 7, user: dict = Depends(get_current_user)):
    """Return last N days totals."""
    cursor = db.receipts.find({"userId": user["id"]}, {"_id": 0})
    receipts = await cursor.to_list(length=5000)
    now = datetime.now(timezone.utc).date()
    keys = []
    buckets: dict = {}
    for i in range(days - 1, -1, -1):
        d = now - timedelta(days=i)
        k = d.isoformat()
        keys.append(k)
        buckets[k] = 0.0
    for r in receipts:
        d = str(r.get("receiptDate", ""))[:10]
        if d in buckets:
            buckets[d] += float(r.get("amount", 0) or 0)
    return [{"date": k, "amount": round(buckets[k], 2)} for k in keys]


# ============== HEALTH ==============
@api_router.get("/")
async def root():
    return {"message": "Digital Receipt API", "ok": True}


# Mount
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
