/* Stackpile tool: image-compress (Images). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("image-compress",{id:"image-compress",cat:"Images",name:"Image Compressor",desc:"A batch image compressor with interactive Before/After split inspection: quality slider or aim at a target file size, PNG/JPEG/WebP output, quick max-dimension presets, EXIF metadata strip/keep, 1-click download per file or ZIP all — everything runs locally.",
 sample:"",noInput:true,hideTextUI:true,widget:"imgcomp",
 extras:'<div class="studio-split"><div class="studio-stage">'
 +'<div class="st-drop" id="icDrop"><b>Drop images here, paste (Ctrl+V), or click to choose</b><span>PNG, JPEG, WebP · batch supported · nothing leaves your device</span><input type="file" id="icFile" accept="image/*" multiple style="margin-top:8px"></div>'
 +'<div class="st-bar"><button type="button" class="act2" id="icDemo">Try a demo photo</button><span class="sp"></span><span class="st-note" id="icInfo">No images yet — drop one or more above.</span></div>'
 +'<div id="icCompareMeta" class="st-note" style="font-weight:700" hidden></div>'
 +'<div id="icCompareWrap" hidden></div>'
 +'<div class="st-flist" id="icList"></div>'
 +'</div><div class="studio-insp">'
 +'<div class="st-grid"><div><label class="f" for="icMode">Mode</label><select id="icMode"><option value="quality">Quality slider</option><option value="target">Target file size</option></select></div><div><label class="f" for="icFmt">Output format</label><select id="icFmt"><option value="keep">Keep original format</option><option value="image/jpeg">JPEG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></div></div>'
 +'<div id="icQualRow"></div><div id="icTargetRow" hidden></div>'
 +'<label class="f" for="icWidth">Max width (px, blank = original)</label><input type="number" id="icWidth" placeholder="original" min="16" max="12000">'
  +'<div class="st-preset-pills" id="icSizePresets"><button type="button" data-ickb="20">20 KB</button><button type="button" data-ickb="50">50 KB</button><button type="button" data-ickb="100">100 KB</button><button type="button" data-ickb="200">200 KB</button><button type="button" data-ickb="500">500 KB</button><button type="button" data-ickb="1024">1 MB</button></div>'
  +'<div class="st-preset-pills" id="icDimPresets"><button type="button" class="on" data-icw="">Original</button><button type="button" data-icw="800">800px</button><button type="button" data-icw="1280">1280px</button><button type="button" data-icw="1920">1920px</button><button type="button" data-icw="2560">2560px</button></div>'
 +'<label class="check"><input type="checkbox" id="icExif"> Keep EXIF metadata (JPEG only — stripped by default)</label>'
 +'<div class="st-bar"><button type="button" class="act" id="icAll">Compress all</button><button type="button" class="act2" id="icZip" disabled>Download All ZIP</button></div>'
 +'<div class="st-note" id="icSummary"></div>'
 +'<div class="st-msg" id="icMsg"></div>'
 +'</div></div>'});
