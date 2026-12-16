// Live voorraad van Picard per ProductID. Geeft ALLEEN het aantal terug (nooit prijzen).
// Inlog staat in Vercel: PICARD_USER en PICARD_PASS.
const MAX_IDS = 50;

async function quantity(id, auth) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const r = await fetch(`http://stock.picard.de/info/json/${id}`, {
      headers: { accept: "application/json", authorization: auth },
      signal: ctrl.signal,
    });
    if (!r.ok) return null;
    const j = JSON.parse(await r.text());
    const raw = j && (j.Quantity ?? j.quantity);
    const q = parseInt(String(raw ?? "").replace(/[^\d-]/g, ""), 10);
    return Number.isFinite(q) ? Math.max(0, q) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  const raw = String((req.query && (req.query.ids || req.query.id)) || "");
  const ids = [...new Set(raw.split(",").map((s) => s.trim()).filter((s) => /^\d{5,10}$/.test(s)))].slice(0, MAX_IDS);
  res.setHeader("content-type", "application/json; charset=utf-8");
  if (!ids.length) {
    res.statusCode = 400;
    return res.end(JSON.stringify({ error: "geen geldige ids" }));
  }
  if (!process.env.PICARD_USER || !process.env.PICARD_PASS) {
    res.statusCode = 503;
    return res.end(JSON.stringify({ error: "niet ingesteld" }));
  }
  const auth = "Basic " + Buffer.from(`${process.env.PICARD_USER}:${process.env.PICARD_PASS}`).toString("base64");
  const values = await Promise.all(ids.map((id) => quantity(id, auth)));
  const q = {};
  ids.forEach((id, i) => { if (values[i] != null) q[id] = values[i]; });
  // Kort cachen op Vercel zodat Picard niet bij elke bezoeker opnieuw wordt bevraagd.
  res.setHeader("cache-control", "public, max-age=0, s-maxage=120, stale-while-revalidate=600");
  res.end(JSON.stringify({ q, t: new Date().toISOString() }));
}
