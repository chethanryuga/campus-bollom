# Bloom Assistant V2 — Optional AI Setup

Bloom Assistant V2 has three layers:
1. **Deterministic campus intelligence engine (default, no API key needed):** Supports multi-topic summaries, per-subject attendance breakdowns, attendance target calculator ("How many classes to reach 95%?"), absence lists, low-attendance threshold alerts, fee balances & receipts, pending/overdue deadlines, timetable by weekday/today/tomorrow/ISO date, results averages & toppers, workflow guides, follow-up context (`history`), and offline study basics.
2. **Optional Gemini or OpenAI generative AI:** Handles open-ended conceptual questions, brainstorming, and code examples. Personal names, emails, passwords, registration numbers, and submission URLs are stripped before sending minimized, role-scoped context.
3. **Automatic offline fallback:** If an AI provider fails or is unreachable, Bloom cleanly falls back to the local campus engine and shows a notice banner.

## Enable Generative AI (Optional)

Edit `server/.env` (never commit `.env` or share keys):

### Option A — Google Gemini
```env
AI_PROVIDER="gemini"
AI_MODEL="gemini-2.0-flash"
GEMINI_API_KEY="your-gemini-key"
```

### Option B — OpenAI
```env
AI_PROVIDER="openai"
AI_MODEL="gpt-4o-mini"
OPENAI_API_KEY="your-openai-key"
```

Restart the backend server (`cd server; npm.cmd run dev`). The Bloom Assistant header automatically updates to show **Gemini enabled** or **OpenAI enabled**.
