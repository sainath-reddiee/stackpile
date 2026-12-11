/** GET /api/sponsors/admin/bookings?status=&limit=&offset= (Bearer admin token). */
import { methodNotAllowed, requireAdmin } from "../../../_lib/sponsors/http.js";
import { adminListBookings } from "../../../_lib/sponsors/service.js";

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== "GET") return methodNotAllowed(["GET"]);
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const q = new URL(request.url).searchParams;
  return adminListBookings(env, {
    status: q.get("status"),
    limit: q.get("limit"),
    offset: q.get("offset"),
  });
}
