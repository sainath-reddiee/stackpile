/** /api/signal/* — P2P room signalling (introductions only, no file data).
 * POST actions: rooms, join, decide, poll, send, invites, invites/list,
 * invites/revoke, unlock, close, leave. GET health reports whether the
 * SIGNAL_DB D1 binding exists. Same-origin only; tokens travel in the JSON
 * body, never in URLs. */
import { json, methodNotAllowed, readJsonBody, sameOriginOk } from "../../_lib/sponsors/http.js";
import * as signal from "../../_lib/signal/service.js";

const ACTIONS = {
  "ice": (env, request, body) => signal.iceServers(env, request, body),
  "rooms": (env, request, body) => signal.createRoom(env, request, body),
  "join": (env, request, body) => signal.joinRoom(env, request, body),
  "decide": (env, request, body) => signal.decide(env, body),
  "poll": (env, request, body) => signal.poll(env, body),
  "send": (env, request, body) => signal.send(env, body),
  "invites": (env, request, body) => signal.createInvite(env, body),
  "invites/list": (env, request, body) => signal.listInvites(env, body),
  "invites/revoke": (env, request, body) => signal.revokeInvite(env, body),
  "unlock": (env, request, body) => signal.unlockRoom(env, body),
  "close": (env, request, body) => signal.closeRoom(env, body),
  "leave": (env, request, body) => signal.leaveRoom(env, body),
};

export async function onRequest(context) {
  const { request, env, params } = context;
  const path = Array.isArray(params.path) ? params.path.join("/") : String(params.path || "");
  if (path === "health") {
    if (request.method !== "GET") return methodNotAllowed(["GET"]);
    return signal.health(env);
  }
  const action = ACTIONS[path];
  if (!action) return json({ ok: false, error: "not_found" }, 404);
  if (request.method !== "POST") return methodNotAllowed(["POST"]);
  if (!sameOriginOk(request)) return json({ ok: false, error: "cross_origin" }, 403);
  const body = await readJsonBody(request, 49152);
  if (!body.ok) return body.response;
  try {
    return await action(env, request, body.value || {});
  } catch (err) {
    return json({ ok: false, error: "signal_error",
      message: "Signalling failed. Manual code exchange still works." }, 500);
  }
}
