import mysql from 'mysql2/promise';
import { createHmac } from 'node:crypto';

let pool;

function db() {
  return (pool ??= mysql.createPool({
    host: process.env.TIDB_HOST,
    port: Number(process.env.TIDB_PORT || 4000),
    user: process.env.TIDB_USER,
    password: process.env.TIDB_PASSWORD,
    database: process.env.TIDB_DATABASE,
    ssl: { rejectUnauthorized: true },
    connectionLimit: 3,
    connectTimeout: 5000,
  }));
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Faqat POST so‘rovi.' });
  }

  const { question, provider = 'deepseek', history = [] } = req.body || {};

  if (typeof question !== 'string' || !question.trim() || question.length > 500) {
    return res.status(400).json({ error: 'Savol 1–500 belgi bo‘lishi kerak.' });
  }
  if (!['deepseek', 'groq'].includes(provider)) {
    return res.status(400).json({ error: 'Model noto‘g‘ri.' });
  }

  const deep = provider === 'deepseek';
  const key = deep ? process.env.DEEPSEEK_API_KEY : process.env.GROQ_API_KEY;

  if (!key) {
    return res.status(503).json({ error: 'Bu model uchun server API kaliti sozlanmagan.' });
  }
  if (!process.env.TIDB_HOST || !process.env.RATE_LIMIT_SECRET) {
    return res.status(503).json({ error: 'Serverda TiDB yoki limit sozlamasi yetishmaydi.' });
  }

  try {
    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown')
      .split(',')[0]
      .trim();
    const id = createHmac('sha256', process.env.RATE_LIMIT_SECRET).update(ip).digest('hex');
    const bucket = Math.floor(Date.now() / 60000);

    await db().execute(
      'INSERT INTO rate_limits VALUES (?,?,1) ON DUPLICATE KEY UPDATE requests=requests+1',
      [id, bucket]
    );
    const [rows] = await db().execute(
      'SELECT requests FROM rate_limits WHERE client_id=? AND minute_bucket=?',
      [id, bucket]
    );

    if (rows[0].requests > 5) {
      return res.status(429).json({ error: 'Bir daqiqada 5 ta savol mumkin. Biroz kuting.' });
    }

    const safe = Array.isArray(history)
      ? history
          .slice(-6)
          .filter((x) => x && ['user', 'assistant'].includes(x.role) && typeof x.content === 'string')
          .map((x) => ({ role: x.role, content: x.content.slice(0, 1000) }))
      : [];

    const model = deep
      ? process.env.DEEPSEEK_MODEL || 'deepseek-chat'
      : process.env.GROQ_MODEL || 'llama-3.1-8b-instant';

    const response = await fetch(
      deep
        ? 'https://api.deepseek.com/chat/completions'
        : 'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'system',
              content:
                'You are MuKo, a helpful age-appropriate assistant. Respond in the user language. Avoid unsafe instructions. Do not request private information.',
            },
            ...safe,
            { role: 'user', content: question },
          ],
          max_tokens: 800,
        }),
        signal: AbortSignal.timeout(18000),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      return res.status(502).json({ error: 'AI xato: ' + errText });
    }

    const data = await response.json();
    const answer = data.choices?.[0]?.message?.content;

    if (typeof answer !== 'string' || !answer.trim()) {
      return res.status(502).json({ error: 'AI bo‘sh javob qaytardi.' });
    }

    if (process.env.SAVE_CHATS === 'true') {
      await db().execute('INSERT INTO chats(model,question,answer) VALUES (?,?,?)', [
        model,
        question,
        answer,
      ]);
    }

    return res.json({ answer, model });
  } catch (e) {
    console.error(e);
    return res.status(503).json({ error: 'Xato: ' + e.message });
  }
}
