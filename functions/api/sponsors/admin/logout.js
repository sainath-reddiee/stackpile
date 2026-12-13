/** POST /api/sponsors/admin/logout -> clears the owner session cookie. */
import { json, methodNotAllowed, sameOriginOk } from "../../../_lib/sponsors/http.js";
import { clearCookieHeader } from "../../../_lib/sponsors/session.js";

export async function onRequest({ request }) {
  if (request.method !== "POST") return methodNotAllowed(["POST"]);
  // Same CSRF bar as other cookie writes: same-origin Origin plus the
  // admin console's custom header (a cross-site form can send neither).
  const origin = request.headers.get("origin");
  if (!origin || !sameOriginOk(request) ||
      request.headers.get("x-requested-with") !== "stackpile-admin") {
    return json({ ok: false, error: "cross_origin" }, 403);
  }
  return json({ ok: true }, 200, { "set-cookie": clearCookieHeader() });
}
