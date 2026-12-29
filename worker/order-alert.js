// Sein Mya Nay Chi — server-side order alert (Cloudflare Worker)
// Receives order JSON from the shop app, sends Telegram + Viber alerts
// using server-side secrets so EVERY customer order reaches the owner.
// Secrets (wrangler secret put): ALERT_SHARED_SECRET, TELEGRAM_BOT_TOKEN,
// TELEGRAM_CHAT_ID, VIBER_AUTH_TOKEN, VIBER_RECEIVER_ID

const ALLOWED_ORIGINS = [
  'https://boylay250840-web.github.io',
];

function corsHeaders(origin) {
  const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Alert-Secret',
    'Access-Control-Max-Age': '86400',
  };
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) },
  });
}

function buildMessage(order) {
  const items = Array.isArray(order.items) ? order.items : [];
  const itemsText = items
    .slice(0, 50)
    .map(i => `• ${String(i.name || '').slice(0, 120)} × ${Number(i.qty) || 0}`)
    .join('\n');
  const total = items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 0), 0);
  return [
    '🛒 အော်ဒါအသစ် ဝင်ပါပြီ!',
    `Order ID: ${String(order.id || '-').slice(0, 60)}`,
    `ဝယ်သူ: ${String(order.customerName || '-').slice(0, 120)}`,
    `ဖုန်း: ${String(order.phone || '-').slice(0, 40)}`,
    `လိပ်စာ: ${[order.address, order.township, order.region].filter(Boolean).join('၊ ').slice(0, 300) || '-'}`,
    `ငွေပေးချေမှု: ${String(order.paymentType || '-').slice(0, 40)}`,
    total > 0 ? `စုစုပေါင်း: ${total.toLocaleString()} Ks` : '',
    itemsText ? `ပစ္စည်းများ:\n${itemsText}` : '',
    order.note ? `မှတ်ချက်: ${String(order.note).slice(0, 300)}` : '',
  ].filter(Boolean).join('\n');
}

async function sendTelegram(env, text) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return 'not_configured';
  const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true }),
  });
  return r.ok ? 'sent' : 'failed';
}

async function sendViber(env, text) {
  if (!env.VIBER_AUTH_TOKEN || !env.VIBER_RECEIVER_ID) return 'not_configured';
  const r = await fetch('https://chatapi.viber.com/pa/send_message', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Viber-Auth-Token': env.VIBER_AUTH_TOKEN },
    body: JSON.stringify({
      receiver: env.VIBER_RECEIVER_ID,
      type: 'text',
      text,
      sender: { name: 'Sein Mya Nay Chi' },
    }),
  });
  const j = await r.json().catch(() => null);
  return j && j.status === 0 ? 'sent' : 'failed';
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (url.pathname === '/health') {
      return json({ ok: true, service: 'smnc-order-alert' }, 200, origin);
    }
    if (request.method !== 'POST') {
      return json({ ok: false, error: 'method_not_allowed' }, 405, origin);
    }
    if (!env.ALERT_SHARED_SECRET || request.headers.get('X-Alert-Secret') !== env.ALERT_SHARED_SECRET) {
      return json({ ok: false, error: 'unauthorized' }, 401, origin);
    }

    let order;
    try {
      const raw = await request.text();
      if (raw.length > 20000) return json({ ok: false, error: 'too_large' }, 413, origin);
      order = JSON.parse(raw);
    } catch {
      return json({ ok: false, error: 'bad_json' }, 400, origin);
    }
    if (!order || typeof order !== 'object' || !order.id || !Array.isArray(order.items) || order.items.length === 0) {
      return json({ ok: false, error: 'bad_order' }, 400, origin);
    }

    const text = order.test
      ? '✅ စိန်မြနေခြည် Order Alert Server ချိတ်ဆက်မှု အောင်မြင်ပါပြီ။'
      : buildMessage(order);

    const [telegram, viber] = await Promise.all([
      sendTelegram(env, text).catch(() => 'failed'),
      sendViber(env, text).catch(() => 'failed'),
    ]);

    const ok = telegram === 'sent' || viber === 'sent';
    return json({ ok, telegram, viber }, ok ? 200 : 502, origin);
  },
};
