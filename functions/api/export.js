// functions/api/export.js
// GET /api/export -> full shop log as CSV download
export async function onRequestGet(context) {
  const { env, data } = context;
  const shopId = data.session.shop_id;

  const { results } = await env.DB.prepare(
    "SELECT * FROM entries WHERE shop_id = ? ORDER BY datetime(created) DESC"
  ).bind(shopId).all();

  const cols = [
    "created", "job_name", "job_number", "client", "material", "ink_set",
    "target_mode", "target_pantone", "target_cmyk", "target_lab",
    "correction", "achieved_de", "operator", "press", "measurement_condition", "note"
  ];

  const esc = (v) => {
    if (v == null) return "";
    const s = String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const lines = [cols.join(",")];
  for (const r of results) lines.push(cols.map((c) => esc(r[c])).join(","));
  const csv = lines.join("\r\n");

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="colorlog-${new Date().toISOString().slice(0, 10)}.csv"`
    }
  });
}
