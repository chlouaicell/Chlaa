// Cloudflare Worker: يحمي مفتاح Gemini ويسمح فقط لموقعك باستخدامه
const ORIGIN = "https://chlouaicell.github.io";
const MODEL = "gemini-flash-lite-latest";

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
    const body = await req.text();
    if (body.length > 4000000) return new Response("too large", { status: 413, headers: cors });
    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":streamGenerateContent?alt=sse",
      { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_KEY }, body }
    );
    return new Response(r.body, { status: r.status, headers: { ...cors, "Content-Type": "text/event-stream" } });
  },
};
