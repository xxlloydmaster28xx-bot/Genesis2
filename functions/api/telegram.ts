interface PagesContext {
  request: Request;
  env: Record<string, string | undefined>;
}

interface TelegramRequestBody {
  chatId?: string;
  choice?: string;
  highScore?: number;
  isTest?: boolean;
  customMessage?: string;
}

function jsonResponse(payload: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const token = (context.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!token) {
    return jsonResponse(
      {
        ok: false,
        error:
          'TELEGRAM_BOT_TOKEN is not configured in Cloudflare Pages Environment Variables yet.',
      },
      500
    );
  }

  let body: TelegramRequestBody = {};
  try {
    body = (await context.request.json()) as TelegramRequestBody;
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
  }

  const chatId = String(body.chatId || context.env.TELEGRAM_CHAT_ID || '').trim();
  if (!chatId || chatId.length > 64) {
    return jsonResponse(
      {
        ok: false,
        error:
          'Missing Telegram User ID or Group Chat ID. Add it in Secret Developer Settings first!',
      },
      400
    );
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
      return jsonResponse(
        {
          ok: false,
          error: tgData.description || `Telegram API returned HTTP ${tgRes.status}`,
        },
        502
      );
    }

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to contact Telegram API.',
      },
      502
    );
  }
}
