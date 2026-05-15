# Digital Receipt — Smart Expense Tracking (PRD)

## Vision
A clean, premium mobile app for digitising paper receipts. Snap a photo, auto-extract details using AI (Gemini 3 Flash OCR), organise by month/category and track expenses.

## Tech Stack
- Frontend: Expo (React Native) SDK 54, expo-router file-based routing
- Backend: FastAPI + MongoDB (motor)
- AI OCR: Gemini 3 Flash via emergentintegrations (Emergent Universal Key)
- Auth: JWT email/password (bcrypt) — custom

## Modules
1. **Onboarding** — 3 slide intro, persists `dr_onboarded` flag
2. **Auth** — Signup / Login (JWT). Routes `(auth)/login`, `(auth)/signup`
3. **Dashboard** `(tabs)/dashboard` — hero monthly total, today / top category, monthly bar chart, category donut, recent receipts
4. **Receipts list** `(tabs)/receipts` — search, category & month filters, sort (latest/oldest/highest/lowest)
5. **Add receipt** `(tabs)/add` — camera + gallery (expo-image-picker), OCR auto-fill (Gemini), fully editable form, all fields validated
6. **Analytics** `(tabs)/analytics` — daily line chart (7 days), monthly bar (6 months), category bars, top category highlight
7. **Settings** `(tabs)/settings` — profile, currency picker (INR default + 5 options), default category, light/dark toggle, logout
8. **Receipt details** `/receipt/[id]` — image preview, all fields, Share (native), Export PDF (expo-print + expo-sharing), Delete (confirm)

## Data Model (MongoDB)
- `users`: id, fullName, email, passwordHash, currency, defaultCategory, createdAt
- `receipts`: id, userId, receiptImage (local URI string), shopName, receiptDate, amount, category, paymentMode, notes, createdAt, updatedAt

## Backend API (prefix `/api`)
- POST `/auth/signup` { fullName, email, password } → { token, user }
- POST `/auth/login` { email, password } → { token, user }
- GET `/auth/me` → user (Bearer)
- PATCH `/auth/me` { fullName?, currency?, defaultCategory? } → user
- POST `/receipts` (body matches ReceiptIn) → receipt
- GET `/receipts` → receipt[]
- GET `/receipts/{id}` → receipt
- PUT `/receipts/{id}` → receipt
- DELETE `/receipts/{id}` → { ok }
- POST `/ocr/receipt` { imageBase64 } → extracted fields
- GET `/analytics/summary` → { monthTotal, todayTotal, count, topCategory, byCategory[] }
- GET `/analytics/monthly?months=6` → [{ month, amount }]
- GET `/analytics/daily?days=7` → [{ date, amount }]

## Design
Archetype: Organic & Earthy. Sage green (#4A6C58) primary, off-white background. Soft rounded cards (16-22 radius), 8-pt spacing, custom bottom tab bar with centered FAB for Add. Ionicons throughout.

## Categories
Food, Grocery, Travel, Fuel, Shopping, Medical, Bills, Office, Personal, Other (with auto-suggestion fallback by keyword on shop name).

## Payment Modes
Cash, UPI, Card, Net Banking, Other.

## Currencies supported
INR (default), USD, EUR, GBP, AED.
