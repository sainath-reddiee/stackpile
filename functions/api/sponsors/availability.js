/** GET /api/sponsors/availability?slotId=&startDate=&durationDays= */
import { methodNotAllowed } from "../../_lib/sponsors/http.js";
import { availability } from "../../_lib/sponsors/service.js";

export async function onRequest(context) {
  if (context.request.method !== "GET") return methodNotAllowed(["GET"]);
  const q = new URL(context.request.url).searchParams;
  return availability(context.env, {
    slotId: q.get("slotId"),
    startDate: q.get("startDate"),
    durationDays: q.get("durationDays"),
  });
}
