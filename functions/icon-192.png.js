/* PWA install icon (icon-192.png), served as real PNG bytes.
   The artwork matches assets/img/favicon.svg (cream tile, stacked bars).
   It lives in a Pages Function because this repo is pushed as UTF-8 text
   snapshots, which cannot carry binary PNG files; base64 here is the
   source of truth and the response is byte-identical PNG. */
const B64 =
  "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";
export function onRequest() {
  const bin = atob(B64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Response(bytes, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
