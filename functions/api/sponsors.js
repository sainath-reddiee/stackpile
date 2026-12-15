/** GET /api/sponsors — slots, checkout gate, currently-live sponsors.
 * Approved price amounts are always published (email enquiry quotes the
 * same prices); checkoutEnabled says whether online payment is open. */
import { methodNotAllowed } from "../_lib/sponsors/http.js";
import { publicSponsors } from "../_lib/sponsors/service.js";

export async function onRequest(context) {
  if (context.request.method !== "GET") return methodNotAllowed(["GET"]);
  return publicSponsors(context.env);
}
