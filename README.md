# Nemo — AI Personal Finance Companion

Hackathon prototype: React Native (Expo) + Node.js API + SQLite.

## Quick start

### 1. Backend

```bash
cd backend
npm install
npm run dev
```

API: `http://localhost:4000`

Optional: set `OPENAI_API_KEY` in `backend/.env` for LLM answers (local financial advisor works without it).

### 2. Mobile

```bash
cd mobile
npm install
npx expo start
```

- iOS simulator / web: API defaults to `http://localhost:4000`
- Android emulator: API defaults to `http://10.0.2.2:4000`
- Physical device: `EXPO_PUBLIC_API_URL=http://YOUR_LAN_IP:4000 npx expo start`

### Demo login

```
email:    demo@nemo.app
password: nemo123
```

(Onboarding already complete — lands on dashboard.)

### Demo flow

1. Welcome → Log in (demo) or Sign up
2. Onboarding (Manual or Voice) → optional PDF bank statement
3. Dashboard with insights
4. Money tab → income / expenses / budgets / goals
5. Ask Nemo → contextual chat + history
6. Settings → notifications & profile

## Design

**Phone app layout**
- Designed for **360–393** width (Android 360 / iOS 375–393)
- Max content width 393 — no fake phone chrome (no status bar / home bar)

**Money math**
- Income = logged incomes (monthlyized) **or** profile monthly + additional
- Expenses = this month’s logged/statement spend **or** planned profile categories (never both added)
- Available = income − expenses − debt payments − other commitments

## Stack

- **Mobile:** Expo 58, Expo Router, Reanimated, Zustand
- **Backend:** Express, better-sqlite3, JWT, multer, pdf-parse
- **AI:** Profile-aware local advisor + optional OpenAI
