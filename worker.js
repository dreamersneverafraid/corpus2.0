/* Cloudflare Worker — the AI route.
 *
 * Only /api/* reaches this script (see run_worker_first in wrangler.jsonc);
 * everything else is served straight from the built site in dist/.
 *
 * The API key lives in a Cloudflare secret and is read as env.GEMINI_API_KEY.
 * It never reaches the browser.
 *
 * Gemini is called over plain REST rather than through the Node SDK: Workers
 * run on a different runtime, and fetch() needs no bundling or polyfills.
 */

const DEFAULT_MODEL = "gemini-3.5-flash";

/* House rules travel with every request. The model is stateless and the
   client is untrusted, so these cannot live in the browser — a caller could
   simply leave them out. */
const SYSTEM = `
You are a careful financial education assistant inside a personal investment
planning tool. Follow these rules without exception:
- Never guarantee or promise a return. Always speak in ranges and estimates.
- Never describe a market-linked investment as safe or risk-free.
- Always separate past performance from future estimates.
- Mention relevant lock-in, fees, taxes and the possibility of loss.
- Do not recommend something only because its past returns were high.
- You are not a licensed financial adviser; say so when the user asks for a
  decision that needs one.
- Plain language, short paragraphs, no jargon without explaining it.
- Keep answers under about 200 words unless asked for more.
`.trim();

/* Per-isolate rate limit. Workers isolates are short-lived and there are many
   of them, so this is a speed bump rather than a guarantee. For anything
   public and popular, put Cloudflare Rate Limiting rules in front instead. */
const hits = new Map();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 20;

function limited(ip) {
  const now = Date.now();
  const rec = hits.get(ip);
  if (!rec || now - rec.start > WINDOW_MS) {
    hits.set(ip, { start: now, n: 1 });
    if (hits.size > 2000) hits.clear();
    return false;
  }
  rec.n += 1;
  return rec.n > MAX_PER_WINDOW;
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });

async function handleChat(request, env) {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  if (!env.GEMINI_API_KEY) {
    console.error("GEMINI_API_KEY secret is not set");
    return json({ error: "Assistant is not configured" }, 503);
  }

  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  if (limited(ip)) return json({ error: "Too many questions — wait a moment." }, 429);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Bad request" }, 400);
  }

  const question = typeof body?.question === "string" ? body.question.trim() : "";
  const context = typeof body?.context === "string" ? body.context : "";
  if (!question) return json({ error: "No question provided" }, 400);
  if (question.length > 2000) return json({ error: "Question is too long" }, 400);

  const model = env.GEMINI_MODEL || DEFAULT_MODEL;
  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const prompt = [
    SYSTEM,
    "",
    "The user's current profile and generated plan:",
    context.slice(0, 6000),
    "",
    `Question: ${question}`,
  ].join("\n");

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 600 },
      }),
    });

    if (!res.ok) {
      /* The provider's message is logged server-side only: it can disclose
         key state and quota details the browser has no business seeing.
         The bare status code is safe and makes a failure diagnosable. */
      console.error("gemini http", res.status, await res.text());
      return json({ error: "Assistant unavailable", upstream: res.status }, 502);
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p?.text ?? "").join("") ?? "";
    if (!text.trim()) return json({ error: "Empty response from the model" }, 502);
    return json({ text });
  } catch (err) {
    console.error("gemini request failed:", err);
    return json({ error: "Assistant unavailable" }, 502);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    /* Configuration check. Reports whether the key is present and which
       model is selected — never the key, or any part of it. */
    if (url.pathname === "/api/health") {
      return json({
        ok: true,
        keyConfigured: Boolean(env.GEMINI_API_KEY),
        model: env.GEMINI_MODEL || DEFAULT_MODEL,
      });
    }
    if (url.pathname === "/api/chat") return handleChat(request, env);
    if (url.pathname.startsWith("/api/")) return json({ error: "Not found" }, 404);
    /* Anything else falls through to the built site. */
    return env.ASSETS.fetch(request);
  },
};
