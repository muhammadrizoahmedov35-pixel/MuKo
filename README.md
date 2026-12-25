# MuKo
Keramik robotli o‘zbekcha AI chat. GitHub repozitoriy ildiziga ZIP ichidagi fayllarni yuklang. Vercel Other preset, public output, npm install. API kalitlarini GitHubga qo‘ymang.

## Sozlash
TiDB bazasida schema.sql ni bajaring. Vercel Environment Variables bo‘limiga .env.example dagi qiymatlarni kiriting. RATE_LIMIT_SECRET uchun uzun tasodifiy maxfiy satr ishlating. DeepSeek pullik API; Groq Llama cheklangan bepul tarif mavjud bo‘lsa ishlaydi, tarif/model va yosh talablarini xizmatdan tekshiring. ChatGPT bepul veb versiyasi API emas. API xizmatlari uchun tegishli yosh va hisob talablariga rioya qiling. Kalit bo‘lmasa model tushunarli xato beradi. SAVE_CHATS=false standart; true qilinsa savol va javob bazaga yoziladi, foydalanuvchini bundan xabardor qilish kerak. Suhbatlar standartda faqat sahifa xotirasida. IP bo‘yicha daqiqasiga 5 so‘rov, umumiy budjet limiti emas; umumiy IP foydalanuvchilari limitni bo‘lishadi. Rate limit jadvalidagi eski yozuvlarni vaqti-vaqti bilan tozalang: DELETE FROM rate_limits WHERE minute_bucket < FLOOR(UNIX_TIMESTAMP()/60)-1440;

## Fayllar
- public/index.html — interfeys
- public/style.css — moslashuvchan dizayn, tungi rejim
- public/robot.svg — original vektor robot
- public/app.js — chat, hisoblagich, model tanlash, animatsiya, nusxalash
- api/chat.js — server API, validatsiya, TiDB rate limit
- schema.sql — CREATE TABLE buyruqlari
- package.json — Node bog‘liqliklari
- vercel.json — Vercel sozlamalari
- .env.example — maxfiy sozlamalar namunasi

## Tekshiruv
Deploydan keyin ikkala modelga savol yuboring, 501 belgili POST 400 qaytarishini, 6-so‘rov 429 qaytarishini, kalit bo‘lmaganda 503 qaytarishini tekshiring. Telefon va kompyuterda sinang. Jonli API/TiDB sinovi hali bajarilmagan.
