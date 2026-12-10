/* Stackpile tool: image-redaction-studio (Images). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("image-redaction-studio",{id:"image-redaction-studio",cat:"Images",name:"Image Redaction Studio",desc:"Interactive visual redaction: click and drag directly on any photo or screenshot to draw multiple blackout, heavy blur, or pixelate boxes with live preview, Undo, Clear, and full-resolution PNG export. Underlying pixels are permanently destroyed in the exported file.",
 sample:"",noInput:true,hideTextUI:true,widget:"redactstudio",
 extras:'<div class="st-bar"><label class="f" for="rsFile" style="margin:0">Image</label><input type="file" id="rsFile" accept="image/*"><button type="button" class="act2" id="rsDemo">Try a demo receipt</button><button type="button" class="act2" id="rsUndo" title="Undo last box (Ctrl+Z)">↩ Undo box</button><button type="button" class="act2 btn-danger" id="rsClear">Clear all</button><span class="sp"></span><span class="st-note" id="rsInfo">Choose, drop, or paste an image — then click &amp; drag to redact.</span></div>'
 +'<div class="studio-split"><div class="studio-stage">'
 +'<div class="st-stage"><canvas id="rsCanvas" width="880" height="560" style="cursor:crosshair"></canvas></div>'
 +'<div class="st-msg" id="rsMsg"></div>'
 +'</div><div class="studio-insp">'
 +'<label class="f" style="margin-top:0">Redaction style</label>'
 +'<div class="st-tools" id="rsModes"><button type="button" class="st-tool on" data-rsmode="black">■ Blackout</button><button type="button" class="st-tool" data-rsmode="blur">◌ Heavy Blur</button><button type="button" class="st-tool" data-rsmode="pixelate">▦ Pixelate</button></div>'
 +'<div id="rsStrengthRow"></div>'
 +'<p class="st-note" id="rsCount">0 redaction box(es) drawn. Drag directly on the canvas to mask sensitive areas.</p>'
 +'<div class="st-bar"><button type="button" class="act" id="rsExport">Export Redacted PNG</button><button type="button" class="act2" id="rsCopy">📋 Copy PNG</button></div>'
 +'<p class="st-note">Blackout, blur and pixelate are permanently burned into the exported PNG pixels — the original data cannot be recovered.</p>'
 +'</div></div>'});
