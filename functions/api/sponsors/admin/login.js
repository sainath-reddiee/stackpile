/** POST /api/sponsors/admin/login { token } -> sets the owner session cookie. */
import {
  clientIp, hashIp, json, methodNotAllowed, readJsonBody, sameOriginOk, tokenMatches,
} from "../../../_lib/sponsors/http.js";
import {
  clearLoginFailures, createSessionValue, loginThrottled, recordLoginFailure,
  sessionCookieHeader,
} from "../../../_lib/sponsors/session.js";

export async function onRequest({ request, env }) {
  if (request.method !== "POST") return methodNotAllowed(["POST"]);
  const origin = request.headers.get("origin");
  if (!origin || !sameOriginOk(request)) return json({ ok: false, error: "cross_origin" }, 403);
  if (!env.SPONSORS_ADMIN_TOKEN || !String(env.SPONSORS_ADMIN_TOKEN).trim()) {
    return json({ ok: false, error: "admin_not_configured" }, 503);
  }
  const body = await readJsonBody(request, 1024);
  if (!body.ok) return body.response;
  const ipHash = await hashIp(clientIp(request), env.SPONSORS_ADMIN_TOKEN);
  const db = env.SPONSORS_DB;
  if (db && (await loginThrottled(db, ipHash))) {
    return json({ ok: false, error: "too_many_attempts" }, 429, { "retry-after": "900" });
  }
  if (!(await tokenMatches(body.value && body.value.token, env))) {
    if (db) await recordLoginFailure(db, ipHash);
    await new Promise((r) => setTimeout(r, 500)); // slow down guessing
    return json({ ok: false, error: "unauthorized" }, 401);
  }
  if (db) await clearLoginFailures(db, ipHash);
  const value = await createSessionValue(env);
  return json({ ok: true }, 200, { "set-cookie": sessionCookieHeader(value) });
}
