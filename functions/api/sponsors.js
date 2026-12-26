/** GET /api/sponsors — slots, checkout gate, currently-live sponsors.
 * Approved price amounts are always published (email enquiry quotes the
 * same prices); checkoutEnabled says whether online payment is open. */
import { methodNotAllowed } from "../_lib/sponsors/http.js";
import { publicSponsors } from "../_lib/sponsors/service.js";

export async function onRequest(context) {
  if (context.request.method !== "GET") return methodNotAllowed(["GET"]);
  const res = await publicSponsors(context.env);
  if (res.status !== 200) return res;
  /* Edge-cache the public listing for 5 minutes (browser max-age=60
     from the service layer is preserved): repeat hits skip the
     function + D1 entirely. Admin/bookings/webhook stay no-store. */
  const headers = new Headers(res.headers);
  headers.set("cache-control", "public, max-age=60, s-maxage=300");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}
