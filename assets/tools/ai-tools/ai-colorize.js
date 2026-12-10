/* Stackpile tool: ai-colorize (AI Tools). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ai-colorize",{id:"ai-colorize",cat:"AI Tools",name:"AI Colourize Photo (On-Device, Partial)",desc:"Partial — colourise a black-and-white photo with a tiny on-device neural model (Mini-UNet Colorizer, ~4M parameters, ONNX: your photo's lightness goes in, predicted colour comes out, ~16 MB one-time download). Exact limit: quality is well below server AI colourisers (DDColor and friends) — colours are a plausible guess, muted on historical photos, and never the photo's original colours.",
 special:"aicolor",fileAccept:"image/*",sample:"",
 fileOpts:'<label class="f" for="acStrength">Colour strength</label><select id="acStrength"><option value="0.7">0.7 — subtle</option><option value="1" selected>1.0 — as predicted</option><option value="1.3">1.3 — vivid</option></select>'});
