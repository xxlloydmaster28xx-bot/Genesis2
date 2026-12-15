import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

interface TelegramBody {
  chatId?: string;
  choice?: string;
  highScore?: number;
  isTest?: boolean;
  customMessage?: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Local / AI Studio proxy matching Cloudflare Pages Function at /api/telegram
  app.post('/api/telegram', async (req, res) => {
    const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
    if (!token) {
      res.status(500).json({
        ok: false,
        error:
          'TELEGRAM_BOT_TOKEN is not set in server environment variables (.env or hosting dashboard).',
      });
      return;
    }

    const body = (req.body || {}) as TelegramBody;
    const chatId = String(body.chatId || process.env.TELEGRAM_CHAT_ID || '').trim();
    if (!chatId || chatId.length > 64) {
      res.status(400).json({
        ok: false,
        error:
          'Missing Telegram User ID or Group Chat ID. Add it in Secret Developer Settings first!',
      });
      return;
    }

    const choice = String(body.choice || 'YES!').slice(0, 120);
    const scoreLine =
      typeof body.highScore === 'number' && Number.isFinite(body.highScore)
        ? `\n🏆 Arcade High Score: ${Math.floor(body.highScore)}`
        : '';

    const text = body.isTest
      ? `🧪 Test Alert from Love Letter Arcade!\nYour Telegram bot & Chat ID (${chatId}) are connected properly.`
      : body.customMessage
        ? String(body.customMessage).slice(0, 1000)
        : `💌 PROMPOSAL ALERT! 💌\n\nShe just pressed: "${choice}" 🎉💖${scoreLine}\n\nTimestamp: ${new Date().toUTCString()}`;

    try {
      const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
        }),
      });
      const tgData = (await tgRes.json().catch(() => ({}))) as {
        ok?: boolean;
        description?: string;
      };

      if (!tgRes.ok || !tgData.ok) {
        res.status(502).json({
          ok: false,
          error: tgData.description || `Telegram API returned HTTP ${tgRes.status}`,
        });
        return;
      }

      res.json({ ok: true });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to reach Telegram API.',
      });
    }
  });

  const distDir = path.resolve(__dirname, 'dist');
  if (process.env.NODE_ENV === 'production' && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

void startServer();
