// functions/api/_middleware.js
// Guards everything under /api/* except the login endpoint.
import { verifyToken, getCookie } from "../../lib/auth.js";

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);

  // public endpoint
  if (url.pathname === "/api/login") return next();

  const token = getCookie(request, "cl_session");
  const session = await verifyToken(env.SESSION_SECRET, token);
  if (!session) {
    return new Response(JSON.stringify({ error: "unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" }
    });
  }

  context.data.session = session; // { shop_id, exp }
  return next();
}
