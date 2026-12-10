/* Stackpile tool: whatsapp-mockup (Social & Marketing). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("whatsapp-mockup",{id:"whatsapp-mockup",cat:"Social & Marketing",name:"WhatsApp Chat Mockup",desc:"Turn lines of text into a WhatsApp-style chat screenshot (PNG). One message per line; start a line with > for an outgoing (green, right) message, or Name: message for a named incoming message.",widget:"whatsapp",
 sample:"Asha: Did the new build ship?\n> It did — 435 tools now\nAsha: And the neural voice?\n> Kokoro runs fully on-device. Try it in AI Tools.",
 extras:'<canvas id="waCanvas" style="width:100%;max-width:440px;border:2px solid var(--ink);border-radius:14px;background:#ece5dd"></canvas><div class="w-row"><button type="button" class="act2" id="waDl">Download PNG</button></div>',
 run:function(inp){var lines=(inp||"").split("\n").map(function(s){return s.trim();}).filter(Boolean);if(!lines.length)throw new Error("Write at least one chat line first.");renderWhatsapp(lines);return "Rendered "+lines.length+" message(s) above — press Download PNG to save the mockup. It is drawn locally on a canvas; it is a mockup, not a real screenshot.";}});
