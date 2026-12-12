/** GET /api/sponsors/admin/session -> 200 when the owner session/token is valid. */
import { json, methodNotAllowed, requireAdmin } from "../../../_lib/sponsors/http.js";

export async function onRequest({ request, env }) {
  if (request.method !== "GET") return methodNotAllowed(["GET"]);
  const denied = await requireAdmin(request, env);
  return denied || json({ ok: true });
}
