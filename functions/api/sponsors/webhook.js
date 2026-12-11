/**
 * POST /api/sponsors/webhook — Dodo Payments webhook (Standard Webhooks).
 * Raw-body HMAC verification first, then idempotency by webhook-id, then
 * event processing. Payment success only reaches paid_pending_approval;
 * a human approves before anything goes live.
 */
import { verifyDodoSignatureDetailed } from "../../_lib/sponsors/core.js";
import { json, methodNotAllowed } from "../../_lib/sponsors/http.js";
import { processDodoEvent } from "../../_lib/sponsors/service.js";

const MAX_BODY_BYTES = 65536;

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== "POST") return methodNotAllowed(["POST"]);
  const db = env.SPONSORS_DB;
  if (!env.DODO_PAYMENTS_WEBHOOK_KEY || !db || typeof db.prepare !== "function") {
    return json({ ok: false, error: "webhook_not_configured" }, 503);
  }
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_BODY_BYTES) return json({ ok: false, error: "body_too_large" }, 413);
  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).length > MAX_BODY_BYTES) {
    return json({ ok: false, error: "body_too_large" }, 413);
  }

  const webhookId = request.headers.get("webhook-id");
  const verdict = await verifyDodoSignatureDetailed({
    secret: env.DODO_PAYMENTS_WEBHOOK_KEY,
    id: webhookId,
    timestamp: request.headers.get("webhook-timestamp"),
    body: rawBody,
    signature: request.headers.get("webhook-signature"),
  });
  if (!verdict.ok) {
    return json({ ok: false, error: "invalid_signature" }, 401);
  }

  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return json({ ok: false, error: "invalid_json" }, 400);
  }

  // Claim the event id. Already-processed => duplicate ack; claimed but not
  // finished => 503 so Dodo retries after the in-flight attempt settles.
  const receivedAt = new Date().toISOString();
  try {
    await db
      .prepare(
        `INSERT INTO webhook_events (id, event_type, payload_json, received_at)
         VALUES (?, ?, ?, ?)`,
      )
      .bind(
        webhookId,
        typeof payload.type === "string" ? payload.type : null,
        rawBody.slice(0, 8192),
        receivedAt,
      )
      .run();
  } catch (err) {
    if (!/constraint|unique/i.test(String((err && err.message) || err))) throw err;
    const existing = await db
      .prepare("SELECT processed_at FROM webhook_events WHERE id = ?")
      .bind(webhookId)
      .first();
    if (existing && existing.processed_at) {
      return json({ ok: true, duplicate: true });
    }
    return json({ ok: false, error: "event_in_progress" }, 503);
  }

  let result;
  try {
    result = await processDodoEvent(env, payload);
  } catch (err) {
    // Release the claim so the sender's retry can reprocess from scratch.
    await db.prepare("DELETE FROM webhook_events WHERE id = ?").bind(webhookId).run()
      .catch(() => {});
    return json({ ok: false, error: "processing_failed" }, 500);
  }

  const data = payload.data && typeof payload.data === "object" ? payload.data : {};
  const metadata = data.metadata && typeof data.metadata === "object" ? data.metadata : {};
  await db
    .prepare(
      `UPDATE webhook_events SET result = ?, processed_at = ?,
         booking_id = ?, payment_id = ? WHERE id = ?`,
    )
    .bind(
      result,
      new Date().toISOString(),
      typeof metadata.booking_id === "string" ? metadata.booking_id : null,
      typeof data.payment_id === "string" ? data.payment_id : null,
      webhookId,
    )
    .run()
    .catch(() => {});
  return json({ ok: true, result });
}
