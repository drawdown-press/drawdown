// functions/api/entries.js
// GET  /api/entries?client=&material=&q=&limit=   -> list (newest first)
// POST /api/entries                                -> save a reading

export async function onRequestGet(context) {
  const { request, env, data } = context;
  const shopId = data.session.shop_id;
  const url = new URL(request.url);

  const client = url.searchParams.get("client");
  const material = url.searchParams.get("material");
  const q = url.searchParams.get("q");
  const limit = Math.min(parseInt(url.searchParams.get("limit") || "200", 10) || 200, 1000);

  let sql = "SELECT * FROM entries WHERE shop_id = ?";
  const args = [shopId];

  if (client)   { sql += " AND client = ?";   args.push(client); }
  if (material) { sql += " AND material = ?"; args.push(material); }
  if (q) {
    sql += " AND (job_name LIKE ? OR client LIKE ? OR material LIKE ? OR note LIKE ?"
         + " OR target_pantone LIKE ? OR target_cmyk LIKE ? OR target_lab LIKE ? OR operator LIKE ?)";
    const like = `%${q}%`;
    args.push(like, like, like, like, like, like, like, like);
  }
  sql += " ORDER BY datetime(created) DESC LIMIT ?";
  args.push(limit);

  const { results } = await env.DB.prepare(sql).bind(...args).all();
  return json({ entries: results });
}

export async function onRequestPost(context) {
  const { request, env, data } = context;
  const shopId = data.session.shop_id;

  let e;
  try { e = await request.json(); } catch { return json({ error: "bad json" }, 400); }
  if (!e.material) return json({ error: "material is required" }, 400);

  const created = new Date().toISOString();
  const res = await env.DB.prepare(`
    INSERT INTO entries
      (shop_id, created, job_name, job_number, client, material, ink_set,
       target_mode, target_pantone, target_cmyk, target_lab,
       correction, achieved_de, operator, press, printer, note, measurement_condition)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `).bind(
    shopId, created,
    e.job_name || null, e.job_number || null, e.client || null,
    e.material, e.ink_set || null,
    e.target_mode || null, e.target_pantone || null,
    e.target_cmyk || null, e.target_lab || null,
    e.correction || null,
    (e.achieved_de != null ? Number(e.achieved_de) : null),
    e.operator || null, e.press || null, e.printer || null, e.note || null,
    e.measurement_condition || null
  ).run();

  return json({ ok: true, id: res.meta.last_row_id, created }, 201);
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status, headers: { "Content-Type": "application/json" }
  });
}
