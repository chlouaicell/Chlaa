// Cloudflare Worker v2: يحمي مفتاح Gemini ويخدم الدردشة والصوت لموقعك فقط
const ORIGIN = "https://chlouaicell.github.io";
const CHAT = { fast: "gemini-flash-lite-latest", smart: "gemini-flash-latest" };
const TTS_MODEL = "gemini-3.1-flash-tts-preview";
const LIMIT = 30; // طلبات في الدقيقة لكل عنوان IP (حد تقريبي)
const hits = new Map();

export default {
  async fetch(req, env) {
    const cors = {
      "Access-Control-Allow-Origin": ORIGIN,
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST" || req.headers.get("Origin") !== ORIGIN) {
      return new Response("forbidden", { status: 403, headers: cors });
    }
    const ip = req.headers.get("CF-Connecting-IP") || "x";
    const now = Date.now();
    const a = (hits.get(ip) || []).filter((t) => now - t < 60000);
    if (a.length >= LIMIT) return json({ error: { message: "429 too many requests" } }, 429, cors);
    a.push(now);
    hits.set(ip, a);
    if (hits.size > 5000) hits.clear();

    const raw = await req.text();
    if (raw.length > 4000000) return new Response("too large", { status: 413, headers: cors });
    let body;
    try { body = JSON.parse(raw); } catch (e) { return new Response("bad request", { status: 400, headers: cors }); }

    const tts = new URL(req.url).pathname.endsWith("/tts");
    const model = tts ? TTS_MODEL : CHAT[body.__model] || CHAT.fast;
    delete body.__model;
    const url =
      "https://generativelanguage.googleapis.com/v1beta/models/" + model +
      (tts ? ":generateContent" : ":streamGenerateContent?alt=sse");
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_KEY },
      body: JSON.stringify(body),
    });
    return new Response(r.body, {
      status: r.status,
      headers: { ...cors, "Content-Type": tts ? "application/json" : "text/event-stream" },
    });
  },
};

function json(o, s, cors) {
  return new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
}
