/* Stackpile tool: qr-code (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("qr-code",{id:"qr-code",cat:"Utilities",name:"QR Code Generator",desc:"A QR workbench: type any text, URL or Wi-Fi payload and watch the code redraw live — pick the pixel size, error-correction level, colours and quiet zone, then download a print-ready PNG or a scalable SVG. Generated entirely on your device.",
 sample:"https://dataengineerhub.blog/tools/",
 widget:"qrcode",
 extras:'<label class="f">Live preview</label><div style="display:flex;justify-content:center;padding:10px 0"><canvas id="qrCanvas" width="288" height="288" style="max-width:288px;width:100%;height:auto;border:2px solid var(--ink);border-radius:12px;background:#fff"></canvas></div>'
 +'<div class="row"><div><label class="f" for="qrSize">PNG size (px)</label><select id="qrSize"><option value="256">256</option><option value="512" selected>512</option><option value="1024">1024</option><option value="2048">2048</option></select></div><div><label class="f" for="qrEc">Error correction</label><select id="qrEc"><option value="L">L — ~7% damage</option><option value="M" selected>M — ~15%</option><option value="Q">Q — ~25%</option><option value="H">H — ~30% (logos, print)</option></select></div><div><label class="f" for="qrMargin">Quiet zone (modules)</label><select id="qrMargin"><option value="0">0</option><option value="2">2</option><option value="4" selected>4 (standard)</option><option value="8">8</option></select></div></div>'
 +'<div class="row"><div><label class="f" for="qrFg">Code colour</label><input type="color" id="qrFg" value="#111111"></div><div><label class="f" for="qrBg">Background colour</label><input type="color" id="qrBg" value="#ffffff"></div></div>'
 +'<div class="w-row"><button type="button" class="act" id="qrDlPng">Download PNG</button><button type="button" class="act2" id="qrDlSvg">Download SVG</button></div><div class="st-note" id="qrMeta"></div>',
 run:function(inp){
   if(!inp||!inp.trim())throw new Error("Enter text or a URL first.");
   var info=qrRender();
   if(!info)throw new Error("That text is too long for a QR code at this error-correction level — shorten it or drop to level L.");
   return "QR code rendered above — version "+info.version+", "+info.modules+"×"+info.modules+" modules, error correction "+(($("qrEc")&&$("qrEc").value)||"M")+".\n\nDownload the PNG (print and screens) or the SVG (infinite scaling) from the buttons above the preview. Dark-on-light with a quiet zone scans fastest; if you invert the colours, test-scan before printing — some scanners refuse light-on-dark.";
 }});
