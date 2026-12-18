/* Cloudflare Worker — API routes for Corpus.
 *
 * Only /api/* reaches this script (see run_worker_first in wrangler.jsonc);
 * everything else is served straight from the built site in dist/.
 *
 *   GET  /api/health       configuration check — never returns the key
 *   POST /api/chat         Gemini-backed assistant (Google Search grounded)
 *   POST /api/plans        save a plan, returns a share code
 *   GET  /api/plans/:code  load a saved plan
 *
 * The API key lives in a Cloudflare secret (env.GEMINI_API_KEY) and never
 * reaches the browser. The database is a D1 binding (env.DB).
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

You have Google Search available. Use it whenever the question depends on a
current figure or fact: a gold or share price, a scheme interest rate, a fund's
recent return, a tax rule, a platform's charges, or anything the user asks for
"today" or "right now". Never answer such a question from memory, because your
training data is out of date and a stale figure in a money decision is worse
than no figure.

When you have searched: give the figure, say what it is as of, and name the
source in the text. If the search does not settle it, say plainly that you could
not confirm a current figure and point the user to the official source — do not
fall back on a remembered number.

When you have not searched, do not state any current rate, price or charge as
fact. Say what it depends on and where to look it up.
`.trim();

/* Per-isolate rate limit. Workers isolates are short-lived and there are many
   of them, so this is a speed bump rather than a guarantee. For anything
   public and popular, put Cloudflare Rate Limiting rules in front instead. */
const hits = new Map();
const WINDOW_MS = 60000;
const MAX_PER_WINDOW = 20;

function limited(ip, cost = 1) {
  const now = Date.now();
  const rec = hits.get(ip);
  if (!rec || now - rec.start > WINDOW_MS) {
    hits.set(ip, { start: now, n: cost });
    if (hits.size > 2000) hits.clear();
    return false;
  }
  rec.n += cost;
  return rec.n > MAX_PER_WINDOW;
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });

/* ----------------------------------------------------------- share codes */

/* No vowels and no look-alike characters: a code gets read aloud and typed
   by hand, so 0/O and 1/I/l cost more trouble than the entropy is worth.
   10 characters from a 28-character alphabet is about 48 bits — far past
   guessable, which matters because the code is the only thing protecting
   the row. */
const ALPHABET = "23456789BCDFGHJKMNPQRSTVWXYZ";
const CODE_RE = /^[23456789BCDFGHJKMNPQRSTVWXYZ]{10}$/;
const MAX_PAYLOAD = 64 * 1024;

function makeCode() {
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}

async function savePlan(request, env) {
  if (!env.DB) return json({ error: "Saving is not configured" }, 503);

  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  if (limited(ip, 2)) return json({ error: "Too many saves — wait a moment." }, 429);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Bad request" }, 400);
  }

  const profile = body && body.profile;
  const assumptions = body && body.assumptions;
  const summary = body && body.summary !== undefined ? body.summary : null;
  if (!profile || !assumptions || typeof profile !== "object" || typeof assumptions !== "object") {
    return json({ error: "Missing profile or assumptions" }, 400);
  }

  const profileJson = JSON.stringify(profile);
  const assumptionsJson = JSON.stringify(assumptions);
  const summaryJson = summary === null ? null : JSON.stringify(summary);
  if (profileJson.length + assumptionsJson.length > MAX_PAYLOAD) {
    return json({ error: "Plan is too large to save" }, 413);
  }

  const id = makeCode();
  try {
    await env.DB.prepare(
      "INSERT INTO plans (id, created_at, profile, assumptions, summary) VALUES (?, ?, ?, ?, ?)",
    )
      .bind(id, new Date().toISOString(), profileJson, assumptionsJson, summaryJson)
      .run();
  } catch (err) {
    console.error("d1 insert failed:", err);
    return json({ error: "Could not save the plan" }, 502);
  }

  return json({ code: id });
}

async function loadPlan(code, env) {
  if (!env.DB) return json({ error: "Saving is not configured" }, 503);
  if (!CODE_RE.test(code)) return json({ error: "That code does not look right" }, 400);

  try {
    const row = await env.DB.prepare(
      "SELECT id, created_at, profile, assumptions, summary FROM plans WHERE id = ?",
    )
      .bind(code)
      .first();
    if (!row) return json({ error: "No plan found with that code" }, 404);

    return json({
      code: row.id,
      createdAt: row.created_at,
      profile: JSON.parse(row.profile),
      assumptions: JSON.parse(row.assumptions),
      summary: row.summary ? JSON.parse(row.summary) : null,
    });
  } catch (err) {
    console.error("d1 select failed:", err);
    return json({ error: "Could not load the plan" }, 502);
  }
}

/* ------------------------------------------------------------- assistant */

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

  const question = typeof (body && body.question) === "string" ? body.question.trim() : "";
  const context = typeof (body && body.context) === "string" ? body.context : "";
  if (!question) return json({ error: "No question provided" }, 400);
  if (question.length > 2000) return json({ error: "Question is too long" }, 400);

  const model = env.GEMINI_MODEL || DEFAULT_MODEL;
  const endpoint =
    "https://generativelanguage.googleapis.com/v1beta/models/" +
    encodeURIComponent(model) +
    ":generateContent";

  const prompt = [
    SYSTEM,
    "",
    "The user's current profile and generated plan:",
    context.slice(0, 6000),
    "",
    "Question: " + question,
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
        /* Google Search grounding. The model decides for itself whether a
         * question needs a search, so an ordinary "explain SIP" answer costs
         * nothing extra and "what is gold at today" goes to the live web.
         * Without this the model would answer current rates from training
         * data: confident, specific and wrong. */
        tools: [{ google_search: {} }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 2048 },
      }),
    });

    if (!res.ok) {
      /* The provider's message is logged server-side only: it can disclose
         key state and quota details the browser has no business seeing.
         The bare status code is safe and makes a failure diagnosable. */
      console.error("gemini http", res.status, await res.text());
      /* 429 from the provider is a quota wall, not a fault in this app. Saying
       * so plainly saves the next person hunting for a bug that isn't there.
       * The provider's own message stays server-side: it can disclose key and
       * quota detail the browser has no business seeing. */
      if (res.status === 429) {
        return json(
          {
            error:
              "The AI provider's usage limit has been reached. This is a quota on the API key, not a fault in your plan — try again in a minute, or later today if the daily limit is used up.",
            upstream: 429,
          },
          429,
        );
      }
      return json({ error: "Assistant unavailable", upstream: res.status }, 502);
    }

    const data = await res.json();
    const parts =
      data && data.candidates && data.candidates[0] && data.candidates[0].content
        ? data.candidates[0].content.parts || []
        : [];
    const text = parts.map((p) => (p && p.text) || "").join("");
    if (!text.trim()) return json({ error: "Empty response from the model" }, 502);

    /* Grounding metadata, when the model chose to search. Google's terms
     * require the sources to be shown to the user, and a live figure with no
     * visible source is indistinguishable from an invented one — so the
     * client renders these, it does not just log them. */
    const gm =
      (data.candidates && data.candidates[0] && data.candidates[0].groundingMetadata) || null;
    const sources = [];
    if (gm && Array.isArray(gm.groundingChunks)) {
      for (const c of gm.groundingChunks) {
        const w = c && c.web;
        if (w && w.uri) {
          sources.push({ title: String(w.title || w.uri).slice(0, 120), uri: String(w.uri) });
        }
        if (sources.length >= 6) break;
      }
    }
    const queries =
      gm && Array.isArray(gm.webSearchQueries) ? gm.webSearchQueries.slice(0, 4).map(String) : [];

    return json({ text, sources, queries, grounded: sources.length > 0 });
  } catch (err) {
    console.error("gemini request failed:", err);
    return json({ error: "Assistant unavailable" }, 502);
  }
}

/* ----------------------------------------------------------------- entry */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    /* Configuration check. Reports what is wired up — never the key, or any
       part of it. */
    if (path === "/api/health") {
      return json({
        ok: true,
        keyConfigured: Boolean(env.GEMINI_API_KEY),
        databaseConfigured: Boolean(env.DB),
        model: env.GEMINI_MODEL || DEFAULT_MODEL,
      });
    }

    if (path === "/api/chat") return handleChat(request, env);

    if (path === "/api/plans" && request.method === "POST") return savePlan(request, env);

    const loadMatch = path.match(/^\/api\/plans\/([^/]+)$/);
    if (loadMatch && request.method === "GET") return loadPlan(loadMatch[1].toUpperCase(), env);

    if (path.indexOf("/api/") === 0) return json({ error: "Not found" }, 404);

    /* Anything else falls through to the built site. */
    return env.ASSETS.fetch(request);
  },
};
