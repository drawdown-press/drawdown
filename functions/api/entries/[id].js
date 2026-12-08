// functions/api/entries/[id].js
// PUT    /api/entries/:id  -> update the provided fields
// DELETE /api/entries/:id  -> delete the entry
// Both are scoped to the session's shop_id. Protected by functions/api/_middleware.js.

const FIELDS = [
  "job_name", "job_number", "client", "material", "ink_set",
  "target_mode", "target_pantone", "target_cmyk", "target_lab",
  "correction", "achieved_de", "operator", "press", "printer", "note", "measurement_condition"
];

export async function onRequestPut(context) {
  const { request, env, data, params } = context;
  const shopId = data.session.shop_id;
  const id = Number(params.id);
  if (!id) return json({ error: "bad id" }, 400);

  let e;
  try { e = await request.json(); } catch { return json({ error: "bad json" }, 400); }
  if (e.material !== undefined && !String(e.material).trim()) {
    return json({ error: "material is required" }, 400);
  }

  const sets = [], args = [];
  for (const f of FIELDS) {
    if (e[f] === undefined) continue;            // only update fields that were sent
    sets.push(`${f} = ?`);
    if (f === "achieved_de") {
      args.push(e[f] === null || e[f] === "" ? null : Number(e[f]));
    } else {
      args.push(e[f] === "" ? null : e[f]);
    }
  }
  if (!sets.length) return json({ error: "nothing to update" }, 400);

  args.push(id, shopId);
  const res = await env.DB.prepare(
    `UPDATE entries SET ${sets.join(", ")} WHERE id = ? AND shop_id = ?`
  ).bind(...args).run();

  if (!res.meta.changes) return json({ error: "not found" }, 404);
  return json({ ok: true, updated: res.meta.changes });
}

export async function onRequestDelete(context) {
  const { env, data, params } = context;
  const shopId = data.session.shop_id;
  const id = Number(params.id);
  if (!id) return json({ error: "bad id" }, 400);

  const res = await env.DB.prepare(
    "DELETE FROM entries WHERE id = ? AND shop_id = ?"
  ).bind(id, shopId).run();

  if (!res.meta.changes) return json({ error: "not found" }, 404);
  return json({ ok: true, deleted: res.meta.changes });
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status, headers: { "Content-Type": "application/json" }
  });
}
