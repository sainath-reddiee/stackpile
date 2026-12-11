/* Stackpile tool: svg-png (Images). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("svg-png",{id:"svg-png",cat:"Images",name:"SVG → PNG Converter",desc:"Rasterise SVG markup or a .svg file to a PNG at the width you choose — the icon, logo or diagram as a crisp raster for slides, docs and app stores. The browser renders the vector itself, so edges stay sharp at any size, and transparency is preserved unless you pick a background.",
 widget:"svgpng",
 extras:'<div id="wSvgDrop" style="border:2px dashed var(--line);border-radius:14px;padding:16px;margin:10px 0;background:var(--panel)">'
  +'<p style="margin:0 0 8px"><b>Choose a .svg file — or drag &amp; drop it here</b></p>'
  +'<p class="mono" style="font-size:.85rem;margin:0 0 10px">SVG files or pasted SVG markup · Nothing leaves this device</p>'
  +'<label class="btn btn-black" style="cursor:pointer">Browse .svg file<input type="file" id="wSvgFile" accept=".svg,image/svg+xml" hidden></label> '
  +'<span id="wSvgChip" class="mono" style="font-size:.85rem"></span>'
  +'</div>'
  +'<div class="row"><div><label class="f" for="wSvgW">Width</label><select id="wSvgW"><option value="256">256 px</option><option value="512">512 px</option><option value="1024" selected>1024 px</option><option value="2048">2048 px</option><option value="4096">4096 px</option><option value="x1">Natural size (1×)</option><option value="x2">2× natural size</option><option value="x3">3× natural size</option><option value="custom">Custom width…</option></select></div>'
  +'<div id="wSvgCustomWrap" hidden><label class="f" for="wSvgCustomW">Custom width (px)</label><input type="number" id="wSvgCustomW" value="800" min="16" max="12000"></div>'
  +'<div><label class="f" for="wSvgBg">Background</label><select id="wSvgBg"><option value="transparent" selected>Transparent (preserved)</option><option value="white">White</option><option value="black">Black</option><option value="custom">Custom colour…</option></select></div>'
  +'<div id="wSvgBgColorWrap" hidden><label class="f" for="wSvgBgColor">Background colour</label><input type="color" id="wSvgBgColor" value="#fff6e9"></div></div>'
  +'<label class="f" for="wSvgCode">…or paste SVG markup</label><textarea id="wSvgCode" rows="4" style="width:100%" placeholder="<svg …>…</svg>"></textarea>'
  +'<div style="margin-top:10px"><button type="button" class="btn btn-black" id="wSvgRender" disabled>Render PNG</button> <span id="wSvgHint" class="run-hint"></span></div>'
  +'<div id="wSvgPrev" style="margin-top:12px"></div><p id="wSvgMsg" class="dz-status" style="margin-top:8px"></p>',sample:""});
