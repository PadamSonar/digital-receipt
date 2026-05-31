# MoneyCare - Personal Finance App
Expo + FastAPI mobile app for tracking income, expenses, budgets, bills, savings.

## Features
- Onboarding (3 slides) + Email/Password auth + Emergent Google Auth
- Bottom tab navigation with center FAB (Home, Transactions, +, Reports, Settings)
- Dashboard: balance, monthly income/expense cards, today's spending, budget progress, top categories, recent transactions, upcoming bills
- Add/Edit/Delete Transactions (12 expense + 6 income categories, 5 payment modes, custom date picker, notes)
- Transactions list: search, filter by type & category, group by date
- Budget: monthly total + per-category, 80%/100% warnings, color-coded progress
- Reports: 6-month income vs expense bar chart, 7-day spending trend, top categories, best/worst month, smart insight
- Bills & Reminders: recurring weekly/monthly/yearly, overdue/upcoming/paid sections
- Savings Goals: progress bars, add money, target date
- Settings: profile edit, currency switch (6 currencies), Light/Dark/System theme, CSV export, PIN lock, reset/seed demo, logout
- Demo seed data on first login

## Storage
Local-first via @/src/utils/storage (AsyncStorage + SecureStore). Backend (FastAPI + Mongo) only for Emergent Google Auth session verification.
