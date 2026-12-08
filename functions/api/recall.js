// functions/api/recall.js
// GET /api/recall?material=&client=&lab=L,a,b&limit=
// Returns both recall axes:
//   by_client_material : exact client+material, newest first
//   by_color           : same material, ranked by CIEDE2000 nearest the given Lab
import { deltaE00, parseLab } from "../../lib/color.js";

export async function onRequestGet(context) {
  const { request, env, data } = context;
  const shopId = data.session.shop_id;
  const url = new URL(request.url);

  const material = url.searchParams.get("material");
  const client = url.searchParams.get("client");
  const labStr = url.searchParams.get("lab");
  const limit = Math.min(parseInt(url.searchParams.get("limit") || "10", 10) || 10, 50);

  let byClientMaterial = [];
  if (client && material) {
    const q = await env.DB.prepare(
      "SELECT * FROM entries WHERE shop_id=? AND client=? AND material=? ORDER BY datetime(created) DESC LIMIT ?"
    ).bind(shopId, client, material, limit).all();
    byClientMaterial = q.results;
  }

  let byColor = [];
  if (material) {
    const { results } = await env.DB.prepare(
      "SELECT * FROM entries WHERE shop_id=? AND material=? AND target_lab IS NOT NULL ORDER BY datetime(created) DESC LIMIT 500"
    ).bind(shopId, material).all();

    const target = parseLab(labStr);
    if (target) {
      byColor = results
        .map((r) => {
          const lab = parseLab(r.target_lab);
          return lab ? { ...r, recall_de: round2(deltaE00(target, lab)) } : null;
        })
        .filter(Boolean)
        .sort((a, b) => a.recall_de - b.recall_de)
        .slice(0, limit);
    } else {
      byColor = results.slice(0, limit);
    }
  }

  return json({ by_client_material: byClientMaterial, by_color: byColor });
}

const round2 = (n) => Math.round(n * 100) / 100;
function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status, headers: { "Content-Type": "application/json" }
  });
}
