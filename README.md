# MuKo AI (Faqat Groq versiyasi)

DeepSeek to‘liq olib tashlangan, faqat **Groq API** va **TiDB Serverless** (ixtiyoriy) bilan ishlaydigan toza loyiha.

## Fayllar
- `api/chat.js` — Groq API’ga ulanuvchi backend (Vercel Serverless Function)
- `public/index.html` — qorong‘i dizayndagi chat interfeysi
- `vercel.json` — Vercel marshrutlash sozlamalari
- `package.json` — `mysql2` bog‘liqligi
- `.env.example` — kerakli Environment Variables namunasi

## Vercel’da ishga tushirish
1. GitHub repoga ushbu fayllarni yuklang.
2. Vercel → `Settings` → `Environment Variables` bo‘limida:
   - `GROQ_API_KEY` — Groq API kalitingiz
   - `GROQ_MODEL` — `openai/gpt-oss-120b`
   - (ixtiyoriy) `TIDB_HOST`, `TIDB_PORT`, `TIDB_USER`, `TIDB_PASSWORD`, `TIDB_DATABASE`
3. **Redeploy** qiling.
