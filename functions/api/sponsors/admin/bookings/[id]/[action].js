/**
 * POST /api/sponsors/admin/bookings/:id/(approve|reject|deactivate|refund)
 * Bearer SPONSORS_ADMIN_TOKEN. Optional JSON body: { reason, note }.
 */
import {
  json, methodNotAllowed, readJsonBody, requireAdmin, sameOriginOk,
} from "../../../../../_lib/sponsors/http.js";
import { adminAction } from "../../../../../_lib/sponsors/service.js";

export async function onRequest(context) {
  const { request, env, params } = context;
  if (request.method !== "POST") return methodNotAllowed(["POST"]);
  if (!sameOriginOk(request)) return json({ ok: false, error: "cross_origin" }, 403);
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const body = await readJsonBody(request, 4096);
  if (!body.ok) return body.response;
  return adminAction(env, params.id, params.action, body.value || {});
}
