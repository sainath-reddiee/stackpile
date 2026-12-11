/**
 * POST /api/sponsors/bookings — sponsor intake + Dodo checkout.
 * Checkout disabled => 503 { error: "checkout_disabled", emailFallback }
 * and nothing is reserved. Enabled => days are reserved transactionally
 * (45-min pending hold) before the checkout session is created.
 */
import {
  json, methodNotAllowed, readJsonBody, sameOriginOk,
} from "../../_lib/sponsors/http.js";
import { createBooking } from "../../_lib/sponsors/service.js";

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== "POST") return methodNotAllowed(["POST"]);
  if (!sameOriginOk(request)) return json({ ok: false, error: "cross_origin" }, 403);
  const body = await readJsonBody(request, 16384);
  if (!body.ok) return body.response;
  return createBooking(env, request, body.value);
}
