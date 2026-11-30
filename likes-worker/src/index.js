// Like counter for the notes on danieltreacy.com.
//
//   GET  /likes?ids=a,b,c  ->  {"a": 3, "b": 0, "c": 12}
//   POST /likes/:id        ->  {"id": "a", "count": 4}
//
// Counts live in D1 (SQLite), so increments are atomic. A like is only
// accepted for a note listed in the site's /notes/ids.json, and each IP is
// rate limited. There are no accounts; the site remembers "already liked" in
// the visitor's browser.

const ID = /^[0-9]{8}-[0-9a-z-]{1,40}$/;
const MAX_IDS = 100; // D1 allows at most 100 bound parameters per query

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request.headers.get("Origin"), env);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method === "GET" && url.pathname === "/likes") {
      const ids = [...new Set((url.searchParams.get("ids") || "").split(","))]
        .filter((id) => ID.test(id))
        .slice(0, MAX_IDS);
      const counts = Object.fromEntries(ids.map((id) => [id, 0]));
      if (ids.length) {
        const placeholders = ids.map(() => "?").join(",");
        const { results } = await env.DB
          .prepare(`SELECT id, count FROM likes WHERE id IN (${placeholders})`)
          .bind(...ids)
          .all();
        for (const row of results) counts[row.id] = row.count;
      }
      return json(counts, 200, cors);
    }

    const match = url.pathname.match(/^\/likes\/([^/]+)$/);
    if (request.method === "POST" && match) {
      const id = match[1];
      if (!ID.test(id)) return json({ error: "bad id" }, 400, cors);

      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const { success } = await env.LIKE_LIMITER.limit({ key: ip });
      if (!success) return json({ error: "too many likes, slow down" }, 429, cors);

      let known;
      try {
        known = await noteIds(env);
      } catch (err) {
        return json({ error: "could not check the note list" }, 503, cors);
      }
      if (!known.includes(id)) return json({ error: "no such note" }, 404, cors);

      const row = await env.DB
        .prepare(
          `INSERT INTO likes (id, count) VALUES (?, 1)
           ON CONFLICT(id) DO UPDATE SET count = count + 1
           RETURNING count`
        )
        .bind(id)
        .first();
      return json({ id, count: row.count }, 200, cors);
    }

    return json({ error: "not found" }, 404, cors);
  },
};

// The list of published notes, cached at Cloudflare's edge for 5 minutes, so a
// brand-new note can take up to 5 minutes to become likeable.
async function noteIds(env) {
  const res = await fetch(`${env.SITE_URL}/notes/ids.json`, {
    cf: { cacheTtl: 300, cacheEverything: true },
  });
  if (!res.ok) throw new Error(`ids.json returned ${res.status}`);
  return res.json();
}

function corsHeaders(origin, env) {
  const allowed = env.ALLOWED_ORIGINS.split(",").map((o) => o.trim());
  const headers = {
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  if (origin && allowed.includes(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
