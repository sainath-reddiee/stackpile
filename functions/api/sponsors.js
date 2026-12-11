/** GET /api/sponsors — slots, prices, checkout gate, currently-live sponsors. */
import { methodNotAllowed } from "../_lib/sponsors/http.js";
import { publicSponsors } from "../_lib/sponsors/service.js";

export async function onRequest(context) {
  if (context.request.method !== "GET") return methodNotAllowed(["GET"]);
  return publicSponsors(context.env);
}
