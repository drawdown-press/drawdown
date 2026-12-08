// functions/api/login.js
// POST { passphrase } -> sets the shop session cookie.
import { makeToken, sessionCookie, safeEqual } from "../../lib/auth.js";

export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try { body = await request.json(); } catch { body = {}; }
  const pass = (body && body.passphrase) || "";

  if (!env.SHOP_PASSPHRASE || !safeEqual(pass, env.SHOP_PASSPHRASE)) {
    return json({ error: "invalid passphrase" }, 401);
  }

  const thirtyDays = 30 * 24 * 60 * 60;
  const token = await makeToken(env.SESSION_SECRET, {
    shop_id: 1,                       // single shop for now
    exp: Date.now() + thirtyDays * 1000
  });

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": sessionCookie(token, thirtyDays)
    }
  });
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status, headers: { "Content-Type": "application/json" }
  });
}
