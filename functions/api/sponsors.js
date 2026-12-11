/** GET /api/sponsors — slots, checkout gate, currently-live sponsors.
 * Price amounts are included only while checkout is enabled (on hold:
 * omitted, pricing by email enquiry). */
import { methodNotAllowed } from "../_lib/sponsors/http.js";
import { publicSponsors } from "../_lib/sponsors/service.js";

export async function onRequest(context) {
  if (context.request.method !== "GET") return methodNotAllowed(["GET"]);
  return publicSponsors(context.env);
}
