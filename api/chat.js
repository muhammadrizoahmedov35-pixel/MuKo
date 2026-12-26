const mysql = require('mysql2/promise');

let pool;
function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.TIDB_HOST,
      port: Number(process.env.TIDB_PORT) || 4000,
      user: process.env.TIDB_USER,
      password: process.env.TIDB_PASSWORD,
      database: process.env.TIDB_DATABASE || 'muko_db',
      ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0
    });
  }
  return pool;
}

const CREATOR_REPLY =
  'Meni Komilova Munavvar — Andijon Davlat Universiteti Dasturiy injinering talabasi yaratgan.';

function isCreatorQuestion(text) {
  const q = text.toLowerCase();
  const patterns = [
    /seni kim yarat/,
    /kim yaratdi/,
    /muallif(ing|i)? kim/,
    /kim yozdi/,
    /kim yasadi/,
    /who created you/,
    /who made you/,
    /creator/
  ];
  return patterns.some((re) => re.test(q));
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Faqat POST so‘rov qabul qilinadi.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const message = (body.message || '').trim();
    const sessionId = (body.sessionId || 'default').slice(0, 64);

    if (!message) {
      return res.status(400).json({ error: 'Xabar bo‘sh bo‘lmasligi kerak.' });
    }

    if (message.length > 500) {
      return res.status(400).json({ error: 'Xabar uzunligi 500 belgidan oshmasligi kerak.' });
    }

    let db = null;
    if (process.env.TIDB_HOST && process.env.TIDB_USER && process.env.TIDB_PASSWORD) {
      db = getPool();
    }

    const groqModel = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

    if (isCreatorQuestion(message)) {
      if (db) {
        try {
          await db.execute(
            'INSERT INTO chats (session_id, user_message, ai_reply, provider) VALUES (?, ?, ?, ?)',
            [sessionId, message, CREATOR_REPLY, 'groq']
          );
        } catch (dbErr) {
          console.error('TiDB saqlash xatosi:', dbErr.message);
        }
      }
      return res.status(200).json({
        reply: CREATOR_REPLY,
        model: groqModel,
        provider: 'groq'
      });
    }

    const groqKey = process.env.GROQ_API_KEY;
    if (!groqKey) {
      return res.status(500).json({ error: 'Serverda GROQ_API_KEY sozlanmagan.' });
    }

    const aiResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${groqKey}`
      },
      body: JSON.stringify({
        model: groqModel,
        messages: [
          {
            role: 'system',
            content:
              'Sen MuKo — o‘zbek tilida ravon, aniq va foydali javob beradigan sun’iy intellekt yordamchisisan. Agar seni kim yaratgani so‘ralsa, faqat shunday javob ber: "Meni Komilova Munavvar — Andijon Davlat Universiteti Dasturiy injinering talabasi yaratgan."'
          },
          { role: 'user', content: message }
        ],
        temperature: 0.7,
        max_tokens: 1024
      })
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      console.error('Groq API xatosi:', errText);
      return res.status(502).json({
        error: 'AI xizmatidan javob olishda xatolik yuz berdi. Birozdan so‘ng qayta urinib ko‘ring.'
      });
    }

    const data = await aiResponse.json();
    const reply = data?.choices?.[0]?.message?.content?.trim() || 'Javob olinmadi.';

    if (db) {
      try {
        await db.execute(
          'INSERT INTO chats (session_id, user_message, ai_reply, provider) VALUES (?, ?, ?, ?)',
          [sessionId, message, reply, 'groq']
        );
      } catch (dbErr) {
        console.error('TiDB saqlash xatosi:', dbErr.message);
      }
    }

    return res.status(200).json({
      reply,
      model: groqModel,
      provider: 'groq'
    });
  } catch (err) {
    console.error('Server xatosi:', err);
    return res.status(500).json({ error: 'Ichki server xatosi yuz berdi.' });
  }
};
