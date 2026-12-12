/** POST /api/sponsors/admin/logout -> clears the owner session cookie. */
import { json, methodNotAllowed, sameOriginOk } from "../../../_lib/sponsors/http.js";
import { clearCookieHeader } from "../../../_lib/sponsors/session.js";

export async function onRequest({ request }) {
  if (request.method !== "POST") return methodNotAllowed(["POST"]);
  if (!sameOriginOk(request)) return json({ ok: false, error: "cross_origin" }, 403);
  return json({ ok: true }, 200, { "set-cookie": clearCookieHeader() });
}
