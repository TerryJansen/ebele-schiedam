// Tijdelijk: toont alleen de opbouw (veldnamen en typen) van de Picard-voorraadrespons, geen prijzen.
function shape(v, depth = 0) {
  if (depth > 4) return "…";
  if (Array.isArray(v)) return v.length ? [shape(v[0], depth + 1), `(${v.length} items)`] : [];
  if (v && typeof v === "object") {
    const o = {};
    for (const [k, x] of Object.entries(v)) {
      o[k] = /qty|quant|stock|menge|bestand|avail|lager|amount|anzahl|count|delivery|liefer/i.test(k) && typeof x !== "object" ? x : shape(x, depth + 1);
    }
    return o;
  }
  return typeof v;
}
export default async function handler(req, res) {
  const id = String((req.query && req.query.id) || "10014826").replace(/\D/g, "");
  try {
    const r = await fetch(`http://stock.picard.de/info/json/${id}`, { headers: { accept: "application/json", authorization: "Basic " + Buffer.from(`${process.env.PICARD_USER || ""}:${process.env.PICARD_PASS || ""}`).toString("base64") } });
    const text = await r.text();
    let out;
    try { out = { status: r.status, contentType: r.headers.get("content-type"), shape: shape(JSON.parse(text)) }; }
    catch { out = { status: r.status, contentType: r.headers.get("content-type"), notJson: true, length: text.length, start: text.slice(0, 200).replace(/\d+[.,]\d{2}/g, "#") }; }
    res.setHeader("content-type", "application/json"); res.end(JSON.stringify(out, null, 1));
  } catch (e) { res.statusCode = 502; res.end(String(e)); }
}
