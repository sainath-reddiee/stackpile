/* ============================================================================
   studios-pro.js — flagship studios (P3 + P5 + Archive/File Studio)
   ---------------------------------------------------------------------------
   A single self-contained IIFE. It runs at script load (after app-part-17
   and app-02) and only ADDS to the live registry:

     • TOOLS                — new flagship entries + upgrades of existing ones
     • SELF_CONTAINED_WIDGETS — widgets that hide the generic text UI
     • initWidget()         — wrapped so the new widget names dispatch here
     • runZipExtract()      — wrapped so the ZIP Extractor opens the browser
     • runFileInfo()        — wrapped so File Info opens the tabbed inspector

   Nothing existing is removed or reordered destructively, and the file
   degrades to a no-op if a hook it depends on is missing. All state lives
   inside this closure or in WIDGET.data; teardown goes through WIDGET.stops
   so switching tools never leaks timers, audio contexts or object URLs.

   Studios:
     1. Audio Studio            (audio-studio, widget "audiostudio")
        + waveform upgrade for audio-trim / audio-fade
     2. Video Studio            (video-studio, widget "videostudio")
     3. Document Studio         (invoice-gen + receipt-gen → "invoicestudio")
     4. Live Design/CSS/SVG     (shadow, glass, neumorphism, neobrutalism,
                                 radius, button, blob, type scale, palette,
                                 svg optimizer)
     5. Archive Browser + File Inspector (zip-extract, archive-browser,
                                           file-info)
   ========================================================================== */
(function(){
"use strict";
if(typeof TOOLS==="undefined"||typeof document==="undefined")return;

/* ------------------------------------------------------------------ utils */

function $(id){return document.getElementById(id);}
function on(el,ev,fn){if(el)el.addEventListener(ev,fn);return el;}
function escH(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function toastSafe(m){if(typeof toast==="function")toast(m);}
function stageBlob(blob,name){if(typeof dlBlob==="function")dlBlob(blob,name);}
function copyText(text,okMsg){
  function ok(){toastSafe(okMsg||"Copied.");}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(ok,function(){fallback();});}
  else fallback();
  function fallback(){
    var ta=document.createElement("textarea");ta.value=text;ta.style.position="fixed";ta.style.left="-9999px";
    document.body.appendChild(ta);ta.select();
    try{document.execCommand("copy");ok();}catch(e){toastSafe("Copy was blocked — select the text and copy it manually.");}
    document.body.removeChild(ta);
  }
}
function fmtBytes(n){n=n||0;if(n<1024)return n+" B";if(n<1048576)return (n/1024).toFixed(1)+" KB";if(n<1073741824)return (n/1048576).toFixed(2)+" MB";return (n/1073741824).toFixed(2)+" GB";}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function pad2(n){return (n<10?"0":"")+n;}
function fmtTime(sec){sec=Math.max(0,sec||0);var m=Math.floor(sec/60),s=Math.floor(sec%60),cs=Math.floor((sec*100)%100);return pad2(m)+":"+pad2(s)+"."+pad2(cs);}
function hexByte(n){return ("0"+(n&255).toString(16)).slice(-2);}
function toolById(id){for(var i=0;i<TOOLS.length;i++)if(TOOLS[i].id===id)return TOOLS[i];return null;}
function stopPush(fn){if(typeof WIDGET!=="undefined"&&WIDGET.stops)WIDGET.stops.push(fn);}
function dataSet(key,val){if(typeof WIDGET!=="undefined"&&WIDGET.data)WIDGET.data[key]=val;return val;}

/* Scoped stylesheet — uses the hub's own CSS variables so it is native in
   both the cream theme and html[data-theme="dark"]. Injected exactly once. */
function injectCss(){
  if($("studios-pro-css"))return;
  var css=[
    "#studios-pro-root,#toolExtras .sp-studio{color:var(--ink)}",
    ".sp-studio{display:flex;flex-direction:column;gap:12px}",
    ".sp-studio h4{margin:4px 0 2px;font-family:'Nunito',Inter,sans-serif;letter-spacing:-.01em}",
    ".sp-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px}",
    ".sp-bar .sp{flex:1 1 auto}",
    ".sp-note{font-size:.82rem;color:var(--ink-2);font-weight:600}",
    ".sp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}",
    ".sp-grid label.f,.sp-studio label.f{display:block;font-size:.78rem;font-weight:700;color:var(--ink-2);margin-bottom:3px}",
    ".sp-studio input[type=text],.sp-studio input[type=number],.sp-studio input[type=date],.sp-studio select,.sp-studio textarea{width:100%;background:var(--panel);color:var(--ink);border:1.5px solid var(--line);border-radius:10px;padding:7px 10px;font:inherit;font-size:.9rem}",
    ".sp-studio input[type=color]{width:100%;height:2.4rem;padding:2px 4px;background:var(--panel);border:1.5px solid var(--line);border-radius:10px}",
    ".sp-studio textarea{min-height:92px;resize:vertical;font-family:'IBM Plex Mono',monospace;font-size:.82rem}",
    ".sp-check{display:inline-flex;align-items:center;gap:7px;font-size:.86rem;font-weight:650;cursor:pointer}",
    ".sp-check input{width:18px;height:18px;min-height:18px;accent-color:var(--accent)}",
    ".sp-drop{border:2px dashed var(--line);border-radius:16px;background:var(--panel);padding:16px;text-align:center;transition:border-color .12s,background .12s}",
    ".sp-drop.over{border-color:var(--accent);background:var(--accent-soft)}",
    ".sp-drop b{font-family:'Nunito',Inter,sans-serif}",
    ".sp-canvas{width:100%;height:auto;display:block;border:2px solid var(--ink);border-radius:14px;background:var(--code-bg);touch-action:none;cursor:crosshair}",
    ".sp-stage{position:relative;border:2px solid var(--ink);border-radius:14px;overflow:hidden;background:#0e0b09}",
    ".sp-stage video{display:block;width:100%;height:auto;max-height:460px;background:#000}",
    ".sp-overlay{position:absolute;inset:0;width:100%;height:100%;cursor:crosshair;touch-action:none}",
    ".sp-readout{font-family:'IBM Plex Mono',monospace;font-weight:700;font-size:.92rem}",
    ".sp-progress{height:10px;border-radius:999px;background:var(--panel-2);border:1.5px solid var(--line);overflow:hidden}",
    ".sp-progress i{display:block;height:100%;width:0;background:var(--accent);transition:width .15s}",
    ".sp-kpis{display:flex;flex-wrap:wrap;gap:8px}",
    ".sp-kpi{border:1.5px solid var(--line);border-radius:10px;padding:6px 11px;background:var(--panel);font-size:.82rem}",
    ".sp-kpi b{font-family:'IBM Plex Mono',monospace}",
    ".sp-msg{font-size:.86rem;font-weight:650;min-height:1.1em}",
    ".sp-msg.ok{color:var(--ok)}.sp-msg.err{color:var(--err)}",
    ".sp-split{display:grid;grid-template-columns:minmax(280px,.9fr) minmax(320px,1.1fr);gap:16px;align-items:start}",
    "@media(max-width:860px){.sp-split{grid-template-columns:minmax(0,1fr)}}",
    ".sp-card{background:var(--panel);border:var(--border,2px solid var(--ink));border-radius:16px;box-shadow:var(--shadow);padding:14px}",
    ".sp-tabs{display:flex;flex-wrap:wrap;gap:6px}",
    ".sp-tab{background:var(--panel);color:var(--ink);border:1.5px solid var(--line);border-radius:999px;padding:6px 14px;font:inherit;font-size:.84rem;font-weight:700;cursor:pointer;min-height:2.4rem}",
    ".sp-tab.on{background:var(--ink);color:var(--bg)}",
    "html[data-theme='dark'] .sp-tab.on{background:var(--accent);color:var(--accent-ink)}",
    ".sp-presets{display:flex;flex-wrap:wrap;gap:6px}",
    ".sp-presets button{background:var(--panel);color:var(--ink);border:1.5px solid var(--line);border-radius:999px;padding:5px 12px;font:inherit;font-size:.8rem;font-weight:700;cursor:pointer;min-height:2.25rem}",
    ".sp-presets button:hover,.sp-presets button.on{background:var(--yellow-soft);border-color:var(--ink)}",
    ".sp-code{white-space:pre-wrap;overflow-wrap:anywhere;font-family:'IBM Plex Mono',monospace;font-size:.8rem;background:var(--code-bg);color:var(--code-ink);border-radius:12px;padding:12px;max-height:280px;overflow:auto;margin:0}",
    ".sp-tree{border:1.5px solid var(--line);border-radius:12px;background:var(--panel);max-height:340px;overflow:auto;font-size:.86rem}",
    ".sp-tree .row{display:flex;align-items:center;gap:8px;padding:5px 10px;cursor:pointer;border-bottom:1px solid var(--line)}",
    ".sp-tree .row:hover{background:var(--panel-2)}.sp-tree .row.on{background:var(--accent-soft)}",
    ".sp-tree .row .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".sp-tree .row .sz{font-family:'IBM Plex Mono',monospace;font-size:.75rem;color:var(--ink-2)}",
    ".sp-badge{display:inline-flex;align-items:center;gap:6px;background:var(--green-soft);color:var(--ok);border-radius:999px;padding:3px 10px;font-size:.78rem;font-weight:800}",
    ".sp-hex{font-family:'IBM Plex Mono',monospace;font-size:.78rem;white-space:pre;overflow:auto;background:var(--code-bg);color:var(--code-ink);border-radius:12px;padding:12px;max-height:420px;margin:0}",
    ".sp-hex mark{background:#ffcf4d;color:#26190e;border-radius:2px}",
    ".sp-swatches{display:flex;flex-wrap:wrap;gap:8px}",
    ".sp-swatch{width:74px;border-radius:10px;overflow:hidden;border:1.5px solid var(--line);cursor:pointer;background:var(--panel)}",
    ".sp-swatch i{display:block;height:46px}",
    ".sp-swatch b{display:block;font-size:.68rem;text-align:center;padding:3px 2px;font-family:'IBM Plex Mono',monospace}",
    ".sp-items{display:flex;flex-direction:column;gap:6px}",
    ".sp-item{display:grid;grid-template-columns:1fr 64px 96px 64px auto;gap:6px;align-items:center}",
    "@media(max-width:640px){.sp-item{grid-template-columns:1fr 1fr}}",
    ".sp-paper-wrap{background:var(--panel-2);border-radius:16px;padding:16px;overflow:auto}",
    ".sp-paper{background:#fff;color:#1d150c;width:100%;max-width:640px;margin:0 auto;min-height:480px;padding:34px 36px;box-shadow:0 10px 34px rgba(38,25,14,.18);position:relative;font-family:'Inter',system-ui,sans-serif}",
    ".sp-paper.thermal{max-width:320px;padding:16px 14px;font-family:'IBM Plex Mono',monospace;font-size:.82rem}",
    ".sp-paper table{width:100%;border-collapse:collapse;font-size:.86rem}",
    "@media(max-width:560px){.sp-paper-wrap{padding:8px}.sp-paper{padding:20px 16px;min-height:0}.sp-paper table{font-size:.8rem}.sp-stamp{font-size:1rem;right:14px;top:56px}#dblStage svg{width:100%;height:100%;display:block}}",
    ".sp-paper th{text-align:left;font-size:.72rem;letter-spacing:.04em;text-transform:uppercase;color:#7d6c57;border-bottom:1.5px solid #e7d9bf;padding:4px}",
    ".sp-paper td{padding:5px 4px;border-bottom:1px solid #f1e6d2;vertical-align:top}",
    ".sp-paper .num{text-align:right;font-variant-numeric:tabular-nums}",
    ".sp-paper .tot{display:flex;justify-content:space-between;gap:12px;font-size:.9rem;padding:2px 0}",
    ".sp-paper .grand{font-size:1.08rem;font-weight:800;border-top:2px solid #1d150c;margin-top:4px;padding-top:6px}",
    ".sp-stamp{position:absolute;top:74px;right:30px;border:4px solid;border-radius:10px;padding:4px 12px;font-weight:900;letter-spacing:.14em;font-size:1.3rem;transform:rotate(-12deg);opacity:.8;font-family:'Nunito',sans-serif}",
    ".sp-sigpad{border:1.5px dashed var(--line);border-radius:12px;background:#fff;touch-action:none;cursor:crosshair;width:100%;height:110px}",
    "@media print{",
    "body.sp-printing *{visibility:hidden!important}",
    "body.sp-printing #spPaper,body.sp-printing #spPaper *{visibility:visible!important}",
    "body.sp-printing #spPaper{position:absolute;left:0;top:0;width:100%;max-width:none;box-shadow:none}",
    "}"
  ].join("\n");
  var st=document.createElement("style");st.id="studios-pro-css";st.textContent=css;
  document.head.appendChild(st);
}

/* Generic drag/drop + file input wiring for a studio. */
function wireDrop(zone,input,accept,handler){
  if(zone){
    ["dragenter","dragover"].forEach(function(ev){zone.addEventListener(ev,function(e){e.preventDefault();zone.classList.add("over");});});
    ["dragleave","drop"].forEach(function(ev){zone.addEventListener(ev,function(e){e.preventDefault();zone.classList.remove("over");});});
    zone.addEventListener("drop",function(e){var f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(f)handler(f);});
  }
  if(input){
    if(accept)input.setAttribute("accept",accept);
    input.addEventListener("change",function(){if(input.files&&input.files[0])handler(input.files[0]);input.value="";});
  }
}
function btn(cls,id,text){return '<button type="button" class="'+(cls||"act2")+'" id="'+id+'">'+text+"</button>";}
function slider(id,label,min,max,step,val,unit){
  return '<div><label class="f" for="'+id+'">'+label+' <b id="'+id+'Val">'+val+(unit||"")+'</b></label>'
    +'<input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'" data-unit="'+(unit||"")+'"></div>';
}
function bindSlider(id,fn){
  var el=$(id);if(!el)return;
  function sync(){var v=$(id+"Val");if(v)v.textContent=el.value+(el.getAttribute("data-unit")||"");if(fn)fn(parseFloat(el.value));}
  el.addEventListener("input",sync);
}
function msg(id,text,ok){var m=$(id);if(!m)return;m.textContent=text||"";m.className="sp-msg"+(ok===true?" ok":ok===false?" err":"");}

/* Pointer position inside an element, normalised 0..1 (mouse + touch). */
function relPos(e,el){
  var r=el.getBoundingClientRect();
  var p=(e.touches&&e.touches[0])||(e.changedTouches&&e.changedTouches[0])||e;
  return {x:clamp((p.clientX-r.left)/Math.max(1,r.width),0,1),y:clamp((p.clientY-r.top)/Math.max(1,r.height),0,1)};
}
function dragBind(el,down){
  function start(e){if(e.button&&e.button!==0)return;var move=down(e);if(!move)return;e.preventDefault();
    function mv(ev){move(ev);}
    function up(){document.removeEventListener("mousemove",mv);document.removeEventListener("mouseup",up);document.removeEventListener("touchmove",mv);document.removeEventListener("touchend",up);}
    document.addEventListener("mousemove",mv);document.addEventListener("mouseup",up);
    document.addEventListener("touchmove",mv,{passive:false});document.addEventListener("touchend",up);
  }
  el.addEventListener("mousedown",start);el.addEventListener("touchstart",start,{passive:false});
}

/* ============================================================ WAV encoder
   16-bit PCM, mono or stereo, little-endian — identical layout to the
   hub's wavBlobFromBuffer, re-implemented so this file stands alone. */
function wavBlob(channels,sampleRate){
  var nCh=channels.length,len=channels[0].length;
  var bytes=44+len*nCh*2,ab=new ArrayBuffer(bytes),v=new DataView(ab);
  function ws(off,s){for(var j=0;j<s.length;j++)v.setUint8(off+j,s.charCodeAt(j));}
  ws(0,"RIFF");v.setUint32(4,bytes-8,true);ws(8,"WAVE");ws(12,"fmt ");v.setUint32(16,16,true);
  v.setUint16(20,1,true);v.setUint16(22,nCh,true);v.setUint32(24,sampleRate,true);
  v.setUint32(28,sampleRate*nCh*2,true);v.setUint16(32,nCh*2,true);v.setUint16(34,16,true);
  ws(36,"data");v.setUint32(40,len*nCh*2,true);
  var off=44,i,c,x;
  for(i=0;i<len;i++)for(c=0;c<nCh;c++){x=clamp(channels[c][i],-1,1);v.setInt16(off,x<0?x*32768:x*32767,true);off+=2;}
  return new Blob([ab],{type:"audio/wav"});
}
function audioBufferFrom(ctx,channels,rate){
  var b=ctx.createBuffer(channels.length,channels[0].length,rate);
  for(var c=0;c<channels.length;c++)b.getChannelData(c).set(channels[c]);
  return b;
}
function cloneChannels(buf){
  var out=[];for(var c=0;c<buf.numberOfChannels;c++)out.push(new Float32Array(buf.getChannelData(c)));
  return {channels:out,rate:buf.sampleRate};
}
function peakOf(channels){var p=0,c,i,a;for(c=0;c<channels.length;c++){var d=channels[c];for(i=0;i<d.length;i++){a=Math.abs(d[i]);if(a>p)p=a;}}return p;}
function reverseChannels(channels){return channels.map(function(d){var o=new Float32Array(d.length);for(var i=0;i<d.length;i++)o[i]=d[d.length-1-i];return o;});}
function sliceChannels(channels,a,b){return channels.map(function(d){return d.slice(a,b);});}
function concatChannels(parts){
  var n=parts[0].length,total=0,p,c;for(p=0;p<parts.length;p++)total+=parts[p][0].length;
  var out=[];for(c=0;c<n;c++)out.push(new Float32Array(total));
  var off=0;for(p=0;p<parts.length;p++){for(c=0;c<n;c++)out[c].set(parts[p][c],off);off+=parts[p][0].length;}
  return out;
}
/* Silence regions: runs below `db` longer than `minSec`, returned as
   [startSample,endSample] pairs. */
function silenceRegions(channels,rate,db,minSec){
  var th=Math.pow(10,db/20),len=channels[0].length,win=Math.max(1,Math.round(rate*0.02));
  var regions=[],start=-1,i,c,s,a;
  for(i=0;i<len;i+=win){
    s=0;for(c=0;c<channels.length;c++){var d=channels[c];var e=Math.min(len,i+win);for(var k=i;k<e;k++){a=d[k];s+=a*a;}}
    var rms=Math.sqrt(s/((Math.min(len,i+win)-i)*channels.length));
    if(rms<th){if(start<0)start=i;}
    else if(start>=0){if((i-start)/rate>=minSec)regions.push([start,i]);start=-1;}
  }
  if(start>=0&&(len-start)/rate>=minSec)regions.push([start,len]);
  return regions;
}

/* ============================================================ GIF encoder
   GIF89a, global 256-colour 3-3-2 palette, Netscape loop extension and
   an LZW image coder (min code size 8). Used only when the hub's own
   gifEncode() is not available. */
function gifPalette332(){
  var pal=new Uint8Array(768),i,r,g,b;
  for(i=0;i<256;i++){r=(i>>5)&7;g=(i>>2)&7;b=i&3;pal[i*3]=(r<<5)|(r<<2)|(r>>1);pal[i*3+1]=(g<<5)|(g<<2)|(g>>1);pal[i*3+2]=(b<<6)|(b<<4)|(b<<2)|b;}
  return pal;
}
function gifQuant332(rgba){
  var out=new Uint8Array(rgba.length/4),i,j;
  for(i=0,j=0;i<rgba.length;i+=4,j++)out[j]=(((rgba[i]>>5)<<5)|((rgba[i+1]>>5)<<2)|(rgba[i+2]>>6))&255;
  return out;
}
function gifLzw(indices){
  var clear=256,eoi=257,codeSize=9,next=258,dict={},bytes=[],cur=0,bits=0;
  function emit(code,size){cur|=code<<bits;bits+=size;while(bits>=8){bytes.push(cur&255);cur>>=8;bits-=8;}}
  emit(clear,codeSize);
  var prev=indices[0],i,k,key;
  for(i=1;i<indices.length;i++){
    k=indices[i];key=(prev<<8)|k;
    if(dict[key]!==undefined){prev=dict[key];}
    else{
      emit(prev,codeSize);dict[key]=next++;
      if(next>(1<<codeSize)&&codeSize<12)codeSize++;
      if(next>4094){emit(clear,codeSize);dict={};next=258;codeSize=9;}
      prev=k;
    }
  }
  emit(prev,codeSize);emit(eoi,codeSize);if(bits)bytes.push(cur&255);
  return bytes;
}
function gifEncodeFrames(frames,w,h,delayCs){
  if(typeof gifEncode==="function"&&typeof gifQuantize==="function"){
    return gifEncode(frames.map(function(f){return gifQuantize(f);}),w,h,delayCs);
  }
  var out=[],pal=gifPalette332();
  function b8(n){out.push(n&255);}
  function str(s){for(var i=0;i<s.length;i++)out.push(s.charCodeAt(i)&255);}
  str("GIF89a");b8(w);b8(w>>8);b8(h);b8(h>>8);b8(0xF7);b8(0);b8(0);
  for(var p=0;p<768;p++)b8(pal[p]);
  b8(0x21);b8(0xFF);b8(11);str("NETSCAPE2.0");b8(3);b8(1);b8(0);b8(0);b8(0);
  frames.forEach(function(rgba){
    var idx=gifQuant332(rgba);
    b8(0x21);b8(0xF9);b8(4);b8(0);b8(delayCs);b8(delayCs>>8);b8(0);b8(0);
    b8(0x2C);b8(0);b8(0);b8(0);b8(0);b8(w);b8(w>>8);b8(h);b8(h>>8);b8(0);b8(8);
    var comp=gifLzw(idx),s,n,j;
    for(s=0;s<comp.length;s+=255){n=Math.min(255,comp.length-s);b8(n);for(j=0;j<n;j++)b8(comp[s+j]);}
    b8(0);
  });
  b8(0x3B);
  return new Uint8Array(out);
}

/* ================================================================ QR code
   Self-contained QR encoder (byte mode, ECC level M) for versions 1-6.
   Used when the hub's global `qrcode` generator is not loaded. The
   Reed-Solomon step uses the standard QR polynomial 0x11d. */
var QR=(function(){
  var EXP=new Uint8Array(512),LOG=new Uint8Array(256),i,x=1;
  for(i=0;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&0x100)x^=0x11d;}
  for(i=255;i<512;i++)EXP[i]=EXP[i-255];
  function mul(a,b){return (a&&b)?EXP[LOG[a]+LOG[b]]:0;}
  function rs(data,ecLen){
    var gen=[1],k,j;for(k=0;k<ecLen;k++){var g2=[1,EXP[k]];var ng=new Array(gen.length+1).fill(0);
      for(j=0;j<gen.length;j++){ng[j]^=gen[j];ng[j+1]^=mul(gen[j],g2[1]);}gen=ng;}
    var res=data.concat(new Array(ecLen).fill(0));
    for(k=0;k<data.length;k++){var c=res[k];if(!c)continue;for(j=0;j<gen.length;j++)res[k+j]^=mul(gen[j],c);}
    return res.slice(data.length);
  }
  /* [version, size, dataCodewords, ecCodewords] for ECC level M. */
  var VERS=[[1,21,16,10],[2,25,28,16],[3,29,44,26],[4,33,64,36],[5,37,86,48],[6,41,108,64]];
  /* [blockCount, dataCodewordsPerBlock, ecCodewordsPerBlock] for ECC M.
     dataCodewords = blockCount × dataCodewordsPerBlock. */
  var RSBLOCKS={1:[1,16,10],2:[1,28,16],3:[1,44,26],4:[2,32,18],5:[2,43,24],6:[4,27,16]};
  function alignPos(ver){return [0,0,18,22,26,30,34][ver];}
  /* The 15 format-info cells of each copy, bit 0 (LSB) first. Coordinates
     follow the QR spec: copy A runs down column 8 (skipping the timing
     row) then the strip beside the bottom-left finder; copy B mirrors it
     along row 8 and the strip below the top-right finder. */
  function formatCoords(N){
    var col8=[0,1,2,3,4,5,7,8],a=[],b=[],i;
    for(i=0;i<8;i++)a.push([col8[i],8]);
    for(i=8;i<15;i++)a.push([N-15+i,8]);
    for(i=0;i<8;i++)b.push([8,N-1-i]);
    b.push([8,7]);
    for(i=9;i<15;i++)b.push([8,14-i]);
    return [a,b];
  }
  function makeMatrix(ver){
    var N=17+4*ver,m=new Uint8Array(N*N),rsv=new Uint8Array(N*N);
    function set(r,c,v){if(r<0||c<0||r>=N||c>=N)return;m[r*N+c]=v;rsv[r*N+c]=1;}
    function finder(r,c){for(var dy=-1;dy<=7;dy++)for(var dx=-1;dx<=7;dx++){var rr=r+dy,cc=c+dx;if(rr<0||cc<0||rr>=N||cc>=N)continue;
      var on=dy>=0&&dy<=6&&dx>=0&&dx<=6&&(dy===0||dy===6||dx===0||dx===6||(dy>=2&&dy<=4&&dx>=2&&dx<=4));set(rr,cc,on?1:0);}}
    finder(0,0);finder(0,N-7);finder(N-7,0);
    for(var i2=8;i2<N-8;i2++){set(6,i2,i2%2?0:1);set(i2,6,i2%2?0:1);}
    if(ver>1){var p=alignPos(ver);[[p,p]].forEach(function(pt){for(var dy=-2;dy<=2;dy++)for(var dx=-2;dx<=2;dx++)set(pt[0]+dy,pt[1]+dx,(Math.abs(dy)===2||Math.abs(dx)===2||(!dy&&!dx))?1:0);});}
    formatCoords(N)[0].concat(formatCoords(N)[1]).forEach(function(p){set(p[0],p[1],0);});
    set(N-8,8,1);
    return {n:N,m:m,rsv:rsv};
  }
  function applyMask(mx,mask){
    var N=mx.n,out=new Uint8Array(mx.m),r,c,v;
    for(r=0;r<N;r++)for(c=0;c<N;c++){v=mx.m[r*N+c];
      if(!mx.rsv[r*N+c]){var flip=false;
        if(mask===0)flip=(r+c)%2===0;else if(mask===1)flip=r%2===0;else if(mask===2)flip=c%3===0;
        else if(mask===3)flip=(r+c)%3===0;else if(mask===4)flip=(Math.floor(r/2)+Math.floor(c/3))%2===0;
        else if(mask===5)flip=(r*c)%2+(r*c)%3===0;else if(mask===6)flip=((r*c)%2+(r*c)%3)%2===0;
        else flip=((r+c)%2+(r*c)%3)%2===0;
        if(flip)v^=1;}
      out[r*N+c]=v;}
    return out;
  }
  function formatBits(mask){
    var d=(0<<3)|mask,f=d<<10;while(f>=1024)f^=0x537<<((f.toString(2).length-11));
    return ((d<<10)|f)^0x5412;
  }
  function writeFormat(mod,bits){
    var N=Math.round(Math.sqrt(mod.length));
    var coords=formatCoords(N);
    [0,1].forEach(function(copy){for(var i=0;i<15;i++){var p=coords[copy][i];mod[p[0]*N+p[1]]=(bits>>>i)&1;}});
  }
  function place(mx,dataBits){
    var N=mx.n,bit=0,dir=-1,c;
    for(c=N-1;c>0;c-=2){if(c===6)c--;var r=dir<0?N-1:0;
      for(;r>=0&&r<N;r+=dir){for(var dc=0;dc<2;dc++){var cc=c-dc;if(mx.rsv[r*N+cc])continue;
        mx.m[r*N+cc]=(bit<dataBits.length&&dataBits[bit]==="1")?1:0;bit++;}}dir=-dir;}
  }
  /* Mask penalty from the QR spec (the same four rules the hub's own
     qrcode generator scores with), so the chosen mask is the standard one. */
  function score(mod){
    var N=Math.round(Math.sqrt(mod.length)),e=0,r,c;
    function dk(rr,cc){return mod[rr*N+cc];}
    for(r=0;r<N;r++)for(c=0;c<N;c++){var i=0,a=dk(r,c),u,f;for(u=-1;u<=1;u++)if(r+u>=0&&r+u<N)for(f=-1;f<=1;f++)if(c+f>=0&&c+f<N&&(u||f)&&a===dk(r+u,c+f))i++;if(i>5)e+=3+i-5;}
    for(r=0;r<N-1;r++)for(c=0;c<N-1;c++){var s2=dk(r,c)+dk(r+1,c)+dk(r,c+1)+dk(r+1,c+1);if(s2===0||s2===4)e+=3;}
    for(r=0;r<N;r++)for(c=0;c<N-6;c++)if(dk(r,c)&&!dk(r,c+1)&&dk(r,c+2)&&dk(r,c+3)&&dk(r,c+4)&&!dk(r,c+5)&&dk(r,c+6))e+=40;
    for(c=0;c<N;c++)for(r=0;r<N-6;r++)if(dk(r,c)&&!dk(r+1,c)&&dk(r+2,c)&&dk(r+3,c)&&dk(r+4,c)&&!dk(r+5,c)&&dk(r+6,c))e+=40;
    var g=0;for(var q=0;q<mod.length;q++)g+=mod[q];e+=Math.abs(100*g/N/N-50)/5*10;
    return e;
  }
  function build(text){
    var bytes=[];for(var i4=0;i4<text.length;i4++){var ch=text.charCodeAt(i4);bytes.push(ch<256?ch:63);} 
    var ver=0,v;for(v=0;v<VERS.length;v++){if(VERS[v][2]*8>=bytes.length*8+20){ver=VERS[v][0];break;}}
    if(!ver)return null;
    var spec=VERS[ver-1];
    var bits="0100"+bytes.length.toString(2).padStart(8,"0");
    bytes.forEach(function(b){bits+=b.toString(2).padStart(8,"0");});
    var cap=spec[2]*8;bits+="0".repeat(Math.min(4,cap-bits.length));while(bits.length%8)bits+="0";
    var pad=["11101100","00010001"],pi=0;while(bits.length<cap){bits+=pad[pi%2];pi++;}
    var data=[];for(var k=0;k<bits.length;k+=8)data.push(parseInt(bits.slice(k,k+8),2));
    /* Versions past 3 split the data into several RS blocks and
       interleave them byte by byte — a single block would not scan. */
    var blk=RSBLOCKS[ver],blocks=[],bi;
    for(bi=0;bi<blk[0];bi++){var slice=data.slice(bi*blk[1],(bi+1)*blk[1]);blocks.push({data:slice,ec:rs(slice,blk[2])});}
    var all=[];
    for(var di=0;di<blk[1];di++)for(bi=0;bi<blk[0];bi++)all.push(blocks[bi].data[di]);
    for(var ei=0;ei<blk[2];ei++)for(bi=0;bi<blk[0];bi++)all.push(blocks[bi].ec[ei]);
    var allBits="";
    all.forEach(function(b){allBits+=b.toString(2).padStart(8,"0");});
    var mx=makeMatrix(ver);place(mx,allBits);
    var best=null,bestS=1e9,mask;
    /* Masks are judged with the format-info area still blank — the QR
       spec scores the data pattern, and the format bits are drawn only
       for the winning mask. */
    for(mask=0;mask<8;mask++){
      var mod=applyMask(mx,mask),judge=new Uint8Array(mod);judge[(mx.n-8)*mx.n+8]=0;
      var sc=score(judge);writeFormat(mod,formatBits(mask));if(sc<bestS){bestS=sc;best=mod;}}
    return {n:mx.n,mod:best};
  }
  return {build:build};
})();
function qrDrawCanvas(cv,text,fg,bg){
  var ctx=cv.getContext("2d");
  function fail(why){ctx.fillStyle="#fff";ctx.fillRect(0,0,cv.width,cv.height);ctx.fillStyle="#8a7a63";ctx.font="600 13px Inter,sans-serif";ctx.textAlign="center";ctx.fillText(why,cv.width/2,cv.height/2);}
  if(!text){fail("Add a payment link to see its QR code");return false;}
  var grid=null;
  if(typeof qrcode==="function"){try{var q=qrcode(0,"M");q.addData(text,"Byte");q.make();grid={n:q.getModuleCount(),dark:function(r,c){return q.isDark(r,c);}};}catch(e){}}
  if(!grid){var b=QR.build(text);if(b)grid={n:b.n,dark:function(r,c){return b.mod[r*b.n+c]===1;}};}
  if(!grid){fail("Too long for a QR code");return false;}
  var quiet=4,total=grid.n+quiet*2,cell=Math.floor(cv.width/total)||1,size=cell*total;
  ctx.fillStyle=bg||"#ffffff";ctx.fillRect(0,0,cv.width,cv.height);ctx.fillStyle=fg||"#1d150c";
  for(var r=0;r<grid.n;r++)for(var c=0;c<grid.n;c++)if(grid.dark(r,c))ctx.fillRect((c+quiet)*cell,(r+quiet)*cell,cell,cell);
  return true;
}

/* ====================================================== registry plumbing */

function registerWidget(name){
  if(typeof SELF_CONTAINED_WIDGETS!=="undefined")SELF_CONTAINED_WIDGETS[name]=1;
}
/* New tools go to the FRONT of their category block so they read as the
   flagship of that category, without disturbing any other order. */
function insertTool(tool){
  if(toolById(tool.id))return;
  var idx=0;for(var i=0;i<TOOLS.length;i++){if(TOOLS[i].cat===tool.cat){idx=i;break;}}
  TOOLS.splice(idx,0,tool);
}
function upgradeTool(id,patch){
  var t=toolById(id);if(!t)return null;
  Object.keys(patch).forEach(function(k){t[k]=patch[k];});
  return t;
}

/* initWidget() is one long if/else chain in app-part-13. Rather than edit
   it, wrap it: the original runs first, then we dispatch our own names. */
var WIDGET_HANDLERS={};
function addHandler(name,fn){WIDGET_HANDLERS[name]=fn;}
if(typeof initWidget==="function"){
  var origInitWidget=initWidget;
  initWidget=function(){
    origInitWidget();
    try{
      if(typeof activeTool!=="undefined"&&activeTool&&activeTool.widget&&WIDGET_HANDLERS[activeTool.widget])WIDGET_HANDLERS[activeTool.widget]();
    }catch(e){if(typeof console!=="undefined")console.error("studios-pro widget failed:",e);}
  };
}

/* =========================================================== 1. AUDIO STUDIO */

var AS_HTML=''
+'<div class="sp-studio" id="spAudio">'
+'<div class="sp-drop" id="asDrop"><b>Drop an audio file</b><div class="sp-note">MP3, WAV, M4A, OGG, FLAC — anything this browser can decode. Processed 100% on this device.</div>'
+'<div class="sp-bar" style="justify-content:center;margin-top:8px"><label class="act2" style="cursor:pointer">Choose audio file<input type="file" id="asFile" accept="audio/*" hidden></label>'
+btn("act","asSample","Load Sample Synth Audio")+"</div></div>"
+'<div class="sp-kpis" id="asInfo"><span class="sp-kpi">No audio loaded yet — drop a file or load the sample.</span></div>'
+'<canvas class="sp-canvas" id="asWave" width="1000" height="250"></canvas>'
+'<div class="sp-note">Drag the <b style="color:#15803d">green start</b> and <b style="color:#b3261e">red end</b> handles to choose a selection. Click the waveform to move the playhead. Fade ramps draw over the selection.</div>'
+'<div class="sp-bar">'
+btn("act","asPlay","▶ Play")+btn("act2","asPause","Pause")+btn("act2","asPlaySel","Play selection")+btn("act2","asStop","Stop")
+'<label class="sp-check"><input type="checkbox" id="asLoop"> Loop selection</label>'
+'<span class="sp"></span><span class="sp-readout" id="asTime">00:00.00 / 00:00.00</span></div>'
+'<div class="sp-grid">'
+slider("asGain","Volume",0,200,1,100,"%")
+slider("asRate","Speed",50,200,5,100,"%")
+slider("asFadeIn","Fade in",0,5,0.1,0,"s")
+slider("asFadeOut","Fade out",0,5,0.1,0,"s")
+'</div>'
+'<div class="sp-bar">'
+'<label class="sp-check"><input type="checkbox" id="asNorm"> Normalise peak</label>'
+'<label class="sp-check"><input type="checkbox" id="asReverse"> Reverse</label>'
+btn("act2","asSilence","Show silence")+btn("act","asTrim","Trim to selection")+btn("act2","asCut","Cut selection")+btn("act2","asSilenceCut","Silence trim")
+'</div>'
+'<div class="sp-bar">'
+btn("act2","asUndo","↩ Undo")+btn("act2","asRedo","Redo ↪")
+'<span class="sp"></span>'
+'<label class="f" for="asCh" style="margin:0">Channels</label><select id="asCh" style="width:auto"><option value="keep">Keep</option><option value="stereo">Stereo</option><option value="mono">Mono</option></select>'
+'<label class="f" for="asSr" style="margin:0">Sample rate</label><select id="asSr" style="width:auto"><option value="0">Original</option><option value="48000">48 kHz</option><option value="44100">44.1 kHz</option><option value="22050">22.05 kHz</option><option value="16000">16 kHz</option></select>'
+btn("act","asExport","⬇ Export WAV")
+"</div>"
+'<div class="sp-msg" id="asMsg"></div>'
+"</div>";

function asSynthSample(){
  var rate=44100,secs=4,len=rate*secs,n=2;
  var ch=[new Float32Array(len),new Float32Array(len)];
  var notes=[523.25,659.25,783.99,659.25,880,783.99,659.25,523.25];
  var step=Math.floor(len/notes.length);
  for(var s=0;s<len;s++){
    var ni=Math.min(notes.length-1,Math.floor(s/step));
    var env=Math.min(1,(s%step)/800)*Math.min(1,(step-(s%step))/2400);
    var f=notes[ni];
    var v=Math.sin(2*Math.PI*f*s/rate)*0.55+Math.sin(2*Math.PI*f*2*s/rate)*0.16+Math.sin(2*Math.PI*f*3*s/rate)*0.06;
    v=Math.tanh(v*1.3)*env*0.85;
    ch[0][s]=v*(0.9+0.1*Math.sin(2*Math.PI*0.25*s/rate));
    ch[1][s]=v*(0.9+0.1*Math.sin(2*Math.PI*0.25*s/rate+1.2));
  }
  for(var z=rate*2;z<rate*2+Math.floor(rate*0.35);z++){ch[0][z]*=0.02;ch[1][z]*=0.02;}
  return {channels:ch,rate:rate,name:"sample-synth.wav"};
}

function initAudioStudio(){
  var d=dataSet("audiostudio",{channels:null,rate:44100,name:"audio",sel0:0,sel1:1,playhead:0,
    gain:1,rate2:1,fadeIn:0,fadeOut:0,norm:false,reverse:false,showSilence:false,
    undo:[],redo:[],playing:false,ctx:null,src:null,raf:0,url:null,buf:null});
  var cv=$("asWave");if(!cv)return;
  var ctx2d=cv.getContext("2d");

  function len(){return d.channels?d.channels[0].length:0;}
  function dur(){return d.rate?len()/d.rate:0;}
  function setStatus(){
    var box=$("asInfo");if(!box)return;
    if(!d.channels){box.innerHTML='<span class="sp-kpi">No audio loaded yet.</span>';return;}
    var pk=peakOf(d.channels),db=pk?+(20*Math.log(pk)/Math.LN10).toFixed(1):"-∞";
    box.innerHTML='<span class="sp-kpi"><b>'+escH(d.name)+'</b></span>'
      +'<span class="sp-kpi">'+dur().toFixed(2)+' s</span>'
      +'<span class="sp-kpi">'+d.rate+' Hz</span>'
      +'<span class="sp-kpi">'+d.channels.length+" ch</span>"
      +'<span class="sp-kpi">peak '+db+" dB</span>"
      +'<span class="sp-kpi">selection '+((d.sel1-d.sel0)*dur()).toFixed(2)+" s</span>";
  }
  function draw(){
    var W=cv.width,H=cv.height,mid=H/2;
    ctx2d.clearRect(0,0,W,H);
    ctx2d.fillStyle=getComputedStyle(document.documentElement).getPropertyValue("--code-bg").trim()||"#f8f1de";
    ctx2d.fillRect(0,0,W,H);
    if(!d.channels){ctx2d.fillStyle="#8a7a63";ctx2d.font="600 15px Inter,sans-serif";ctx2d.textAlign="center";ctx2d.fillText("Load audio to see its waveform",W/2,mid);return;}
    var n=len(),ch=d.channels.length,bands=Math.min(W,900),bWidth=W/bands;
    var x0=d.sel0*W,x1=d.sel1*W;
    ctx2d.fillStyle="rgba(14,122,95,.13)";ctx2d.fillRect(x0,0,Math.max(1,x1-x0),H);
    for(var b=0;b<bands;b++){
      var s0=Math.floor(b/bands*n),s1=Math.max(s0+1,Math.floor((b+1)/bands*n));
      for(var c=0;c<ch;c++){
        var data=d.channels[c],mn=1,mx=-1,i;for(i=s0;i<s1&&i<n;i++){var v=data[i];if(v<mn)mn=v;if(v>mx)mx=v;}
        var top=mid-(c===0?mx:mn)*(H*0.46),ht=Math.max(1,(mx-mn)*(H*0.46)/(ch===1?1:1));
        if(ch===1){top=mid-mx*(H*0.46);ht=Math.max(1,(mx-mn)*(H*0.46));}
        else{var hh=(H*0.46);top=c===0?hh*0.5-mx*hh*0.46:H-hh*0.5-mx*hh*0.46;ht=Math.max(1,(mx-mn)*hh*0.46);}
        ctx2d.fillStyle=c===0?"#0e7a5f":"#f2517c";
        ctx2d.fillRect(b*bWidth,top,Math.max(1,bWidth-0.4),ht);
      }
    }
    if(d.fadeIn>0||d.fadeOut>0){
      var selDur=(d.sel1-d.sel0)*dur();
      ctx2d.fillStyle="rgba(242,81,124,.16)";
      if(d.fadeIn>0&&selDur>0){var fi=Math.min(d.fadeIn,selDur)/dur()*W;ctx2d.beginPath();ctx2d.moveTo(x0,H);ctx2d.lineTo(x0,0);ctx2d.lineTo(x0+fi,H);ctx2d.fill();}
      if(d.fadeOut>0&&selDur>0){var fo=Math.min(d.fadeOut,selDur)/dur()*W;ctx2d.beginPath();ctx2d.moveTo(x1,H);ctx2d.lineTo(x1,0);ctx2d.lineTo(x1-fo,H);ctx2d.fill();}
    }
    if(d.showSilence){
      var regs=silenceRegions(d.channels,d.rate,-42,0.25);
      ctx2d.fillStyle="rgba(255,207,77,.45)";
      regs.forEach(function(r){ctx2d.fillRect(r[0]/n*W,0,(r[1]-r[0])/n*W,8);});
    }
    var durS=dur();
    ctx2d.fillStyle="rgba(125,108,87,.9)";ctx2d.font="600 11px 'IBM Plex Mono',monospace";ctx2d.textAlign="left";
    var ticks=Math.max(2,Math.round(W/110));
    for(var t=0;t<=ticks;t++){var tx=t/ticks*W;ctx2d.fillRect(tx,H-12,1,12);ctx2d.fillText(fmtTime(t/ticks*durS),tx+3,H-3);}
    function handle(x,color){ctx2d.fillStyle=color;ctx2d.fillRect(x-1.5,0,3,H);ctx2d.beginPath();ctx2d.moveTo(x-8,0);ctx2d.lineTo(x+8,0);ctx2d.lineTo(x,11);ctx2d.fill();}
    handle(x0,"#15803d");handle(x1,"#b3261e");
    ctx2d.fillStyle="#b3261e";ctx2d.fillRect(d.playhead*W-1,0,2,H);
    var tm=$("asTime");if(tm)tm.textContent=fmtTime(d.playhead*durS)+" / "+fmtTime(durS);
  }
  function snapshot(){return {channels:d.channels.map(function(c){return new Float32Array(c);}),rate:d.rate,name:d.name};}
  function pushUndo(){d.undo.push(snapshot());if(d.undo.length>12)d.undo.shift();d.redo=[];}
  function restore(s){d.channels=s.channels;d.rate=s.rate;d.name=s.name;d.sel0=0;d.sel1=1;d.playhead=0;rebuild();setStatus();draw();}
  function applyLive(base){
    var ch=base.map(function(c){return new Float32Array(c);});
    if(d.reverse)ch=reverseChannels(ch);
    var g=d.gain*(d.norm?(function(){var p=peakOf(ch);return p?0.98/p:1;})():1);
    var n=ch[0].length,fi=Math.min(n,Math.round(d.fadeIn*d.rate)),fo=Math.min(n,Math.round(d.fadeOut*d.rate));
    for(var c=0;c<ch.length;c++){var arr=ch[c];
      for(var i=0;i<n;i++){var e=1;if(fi>0&&i<fi)e=i/fi;if(fo>0&&i>n-fo)e=Math.min(e,(n-1-i)/fo);arr[i]=clamp(arr[i]*g*e,-1,1);}}
    return ch;
  }
  function selection(){var n=len(),a=Math.round(d.sel0*n),b=Math.max(a+1,Math.round(d.sel1*n));return [a,b];}
  function stop(){
    d.playing=false;
    if(d.src){try{d.src.stop();}catch(e){}d.src=null;}
    if(d.raf){cancelAnimationFrame(d.raf);d.raf=0;}
  }
  function play(selOnly){
    if(!d.channels){msg("asMsg","Load audio first.",false);return;}
    stop();
    var AC=window.AudioContext||window.webkitAudioContext;if(!AC){msg("asMsg","This browser has no Web Audio support.",false);return;}
    if(!d.ctx)d.ctx=new AC();if(d.ctx.state==="suspended")d.ctx.resume();
    var range=selOnly?selection():[0,len()];
    var ch=applyLive(sliceChannels(d.channels,range[0],range[1]));
    var buf=audioBufferFrom(d.ctx,ch,d.rate);
    var src=d.ctx.createBufferSource();src.buffer=buf;src.playbackRate.value=d.rate2;src.loop=!!($("asLoop")&&$("asLoop").checked&&selOnly);
    src.connect(d.ctx.destination);src.start();d.src=src;d.playing=true;
    var t0=d.ctx.currentTime,span=(range[1]-range[0])/d.rate;
    (function tick(){
      if(!d.playing)return;
      var elapsed=(d.ctx.currentTime-t0)*d.rate2;
      if(src.loop)elapsed=elapsed%span;
      d.playhead=(range[0]/len())+elapsed/dur();
      if(d.playhead>range[1]/len()&&!src.loop){d.playhead=range[0]/len();stop();draw();return;}
      draw();d.raf=requestAnimationFrame(tick);
    })();
    src.onended=function(){if(d.src===src){d.playing=false;draw();}};
  }
  function rebuild(){d.buf=null;}
  function load(channels,rate,name){
    stop();d.channels=channels;d.rate=rate;d.name=name;d.sel0=0;d.sel1=1;d.playhead=0;d.undo=[];d.redo=[];
    setStatus();draw();msg("asMsg","Loaded "+name+" — "+channels.length+" ch · "+rate+" Hz · "+(channels[0].length/rate).toFixed(2)+" s.",true);
  }
  function loadFile(f){
    msg("asMsg","Decoding "+f.name+"…",true);
    var AC=window.AudioContext||window.webkitAudioContext;if(!AC){msg("asMsg","This browser cannot decode audio.",false);return;}
    var ac=new AC();
    f.arrayBuffer().then(function(ab){return ac.decodeAudioData(ab);}).then(function(buf){
      var got=cloneChannels(buf);load(got.channels,got.rate,f.name);ac.close();
    }).catch(function(){msg("asMsg","That file could not be decoded as audio.",false);ac.close();});
  }
  function consumeHandoff(){
    var h=window.ST_HANDOFF_FILE;if(!h)return;
    var f=h.blob?new File([h.blob],h.name||"audio",{type:(h.blob.type||"audio/wav")}):h;
    if(f&&typeof f.arrayBuffer==="function"){window.ST_HANDOFF_FILE=null;loadFile(f);}
  }

  wireDrop($("asDrop"),$("asFile"),"audio/*",loadFile);
  on($("asSample"),"click",function(){var s=asSynthSample();load(s.channels,s.rate,s.name);});
  ["asGain","asRate","asFadeIn","asFadeOut"].forEach(function(id){bindSlider(id,function(v){
    if(id==="asGain")d.gain=v/100;else if(id==="asRate")d.rate2=v/100;else if(id==="asFadeIn")d.fadeIn=v;else d.fadeOut=v;draw();});});
  on($("asNorm"),"change",function(){d.norm=$("asNorm").checked;});
  on($("asReverse"),"change",function(){d.reverse=$("asReverse").checked;draw();});
  on($("asPlay"),"click",function(){play(false);});
  on($("asPlaySel"),"click",function(){play(true);});
  on($("asPause"),"click",stop);on($("asStop"),"click",function(){stop();d.playhead=d.sel0;draw();});
  on($("asSilence"),"click",function(){d.showSilence=!d.showSilence;draw();msg("asMsg",d.showSilence?"Yellow ticks mark silences below −42 dB lasting over 0.25 s.":"Silence markers hidden.",true);});
  on($("asTrim"),"click",function(){if(!d.channels)return;var r=selection();if(r[1]-r[0]<8){msg("asMsg","Selection is too short to trim.",false);return;}pushUndo();
    d.channels=sliceChannels(d.channels,r[0],r[1]);d.sel0=0;d.sel1=1;d.playhead=0;setStatus();draw();msg("asMsg","Trimmed to the selection.",true);});
  on($("asCut"),"click",function(){if(!d.channels)return;var r=selection();if(r[0]<8&&r[1]>len()-8){msg("asMsg","That would remove everything.",false);return;}pushUndo();
    var parts=[];if(r[0]>0)parts.push(sliceChannels(d.channels,0,r[0]));if(r[1]<len())parts.push(sliceChannels(d.channels,r[1],len()));
    d.channels=concatChannels(parts);d.sel0=0;d.sel1=1;d.playhead=0;setStatus();draw();msg("asMsg","Selection cut out.",true);});
  on($("asSilenceCut"),"click",function(){if(!d.channels)return;var regs=silenceRegions(d.channels,d.rate,-42,0.3);
    if(!regs.length){msg("asMsg","No silence longer than 0.3 s was found below −42 dB.",false);return;}pushUndo();
    var keep=[],cursor=0,pad=Math.round(0.05*d.rate);regs.forEach(function(rg){var a=Math.max(cursor,rg[0]-0);var cutFrom=Math.max(cursor,rg[0]+pad);if(cutFrom>cursor)keep.push(sliceChannels(d.channels,cursor,Math.min(rg[0]+pad,len())));cursor=Math.max(cursor,rg[1]-pad);});
    if(cursor<len())keep.push(sliceChannels(d.channels,cursor,len()));
    keep=keep.filter(function(p){return p[0].length>0;});if(!keep.length){d.undo.pop();msg("asMsg","Nothing would be left after that cut.",false);return;}
    d.channels=concatChannels(keep);d.sel0=0;d.sel1=1;d.playhead=0;setStatus();draw();msg("asMsg","Removed "+regs.length+" silent region(s), keeping 50 ms of padding.",true);});
  on($("asUndo"),"click",function(){if(!d.undo.length){msg("asMsg","Nothing to undo.",false);return;}d.redo.push(snapshot());restore(d.undo.pop());msg("asMsg","Undone.",true);});
  on($("asRedo"),"click",function(){if(!d.redo.length){msg("asMsg","Nothing to redo.",false);return;}d.undo.push(snapshot());restore(d.redo.pop());msg("asMsg","Redone.",true);});
  on($("asExport"),"click",function(){
    if(!d.channels){msg("asMsg","Load audio first.",false);return;}
    msg("asMsg","Rendering…",true);
    var src=applyLive(d.channels),rate=d.rate,want=parseInt(($("asSr")&&$("asSr").value)||"0",10)||0;
    var mode=($("asCh")&&$("asCh").value)||"keep";
    if(mode==="mono"&&src.length>1){var m=new Float32Array(src[0].length);for(var i=0;i<m.length;i++)m[i]=(src[0][i]+src[1][i])/2;src=[m];}
    else if(mode==="stereo"&&src.length===1)src=[src[0],new Float32Array(src[0])];
    var chCount=src.length,target=want||rate;
    var AC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    var frames=Math.max(1,Math.ceil(src[0].length/rate*target));
    var off=new AC(chCount,frames,target);
    var buf=audioBufferFrom(off,src,rate),node=off.createBufferSource();node.buffer=buf;node.connect(off.destination);node.start();
    off.startRendering().then(function(rendered){
      var outs=[];for(var c=0;c<rendered.numberOfChannels;c++)outs.push(rendered.getChannelData(c));
      var blob=wavBlob(outs,rendered.sampleRate);
      var head=new Uint8Array(12);blob.slice(0,12).arrayBuffer().then(function(ab){var u=new Uint8Array(ab);var tag=String.fromCharCode(u[0],u[1],u[2],u[3],u[8],u[9],u[10],u[11]);
        if(tag!=="RIFFWAVE"){msg("asMsg","Export failed the WAV header check — nothing was saved.",false);return;}
        var nm=d.name.replace(/\.[^.]+$/,"")+"-studio.wav";stageBlob(blob,nm);
        msg("asMsg","Exported "+nm+" · "+rendered.sampleRate+" Hz · "+rendered.numberOfChannels+" ch · "+fmtBytes(blob.size)+" — tap the Download button.",true);
      });
    }).catch(function(e){msg("asMsg","Render failed: "+(e.message||e),false);});
  });

  dragBind(cv,function(e){
    var p=relPos(e,cv),n=1;
    var near0=Math.abs(p.x-d.sel0)<0.02,near1=Math.abs(p.x-d.sel1)<0.02,which=null;
    if(near0&&(!near1||p.x<=d.sel0))which="a";else if(near1)which="b";
    if(!which){d.playhead=p.x;draw();return function(ev){d.playhead=relPos(ev,cv).x;draw();};}
    return function(ev){var x=relPos(ev,cv).x;if(which==="a")d.sel0=clamp(x,0,d.sel1-0.005);else d.sel1=clamp(x,d.sel0+0.005,1);setStatus();draw();};
  });
  stopPush(function(){stop();if(d.ctx){try{d.ctx.close();}catch(e){}}});
  draw();consumeHandoff();
}
addHandler("audiostudio",initAudioStudio);

/* The trim / fade tools keep their own file pipeline; this adds the same
   interactive waveform (selection handles, playhead, fade ramps) above
   their controls and keeps their existing inputs in sync with it. */
function mountMiniWave(kind){
  var host=$("fileOpts")||$("fileUI");if(!host||$("awCanvas"))return;
  var wrap=document.createElement("div");wrap.className="sp-studio";wrap.style.marginBottom="10px";
  wrap.innerHTML='<canvas class="sp-canvas" id="awCanvas" width="1000" height="180"></canvas>'
    +'<div class="sp-bar"><span class="sp-note" id="awNote">Drop the audio file and its waveform appears here — drag the handles instead of typing times.</span>'
    +'<span class="sp"></span><span class="sp-readout" id="awRead"></span></div>';
  host.parentNode.insertBefore(wrap,host);
  var st={channels:null,rate:1,sel0:0,sel1:1,playhead:0,fadeIn:0,fadeOut:0};
  var cv=$("awCanvas"),g=cv.getContext("2d");
  function draw(){
    var W=cv.width,H=cv.height;g.clearRect(0,0,W,H);
    g.fillStyle=getComputedStyle(document.documentElement).getPropertyValue("--code-bg").trim()||"#f8f1de";g.fillRect(0,0,W,H);
    if(!st.channels)return;
    var data=st.channels[0],n=data.length,bands=Math.min(W,800);
    g.fillStyle="rgba(14,122,95,.14)";g.fillRect(st.sel0*W,0,(st.sel1-st.sel0)*W,H);
    g.fillStyle="#0e7a5f";
    for(var b=0;b<bands;b++){var s0=b/bands*n|0,s1=Math.max(s0+1,(b+1)/bands*n|0),mn=1,mx=-1;for(var i=s0;i<s1;i++){var v=data[i];if(v<mn)mn=v;if(v>mx)mx=v;}
      g.fillRect(b*(W/bands),H/2-mx*H*0.45,Math.max(1,W/bands-0.5),(mx-mn)*H*0.45);}
    var dur=n/st.rate;
    if(kind==="fade"&&(st.fadeIn||st.fadeOut)){g.fillStyle="rgba(242,81,124,.18)";
      if(st.fadeIn){var fi=Math.min(st.fadeIn,dur)/dur*W;g.beginPath();g.moveTo(0,H);g.lineTo(0,0);g.lineTo(fi,H);g.fill();}
      if(st.fadeOut){var fo=Math.min(st.fadeOut,dur)/dur*W;g.beginPath();g.moveTo(W,H);g.lineTo(W,0);g.lineTo(W-fo,H);g.fill();}}
    g.fillStyle="#15803d";g.fillRect(st.sel0*W-1.5,0,3,H);g.fillStyle="#b3261e";g.fillRect(st.sel1*W-1.5,0,3,H);
    var rd=$("awRead");if(rd)rd.textContent=fmtTime(st.sel0*dur)+" → "+fmtTime(st.sel1*dur);
  }
  function sync(){
    var dur=st.channels?st.channels[0].length/st.rate:0;
    var a=$("atStart"),b=$("atEnd");
    if(a)a.value=(st.sel0*dur).toFixed(2);if(b)b.value=(st.sel1*dur).toFixed(2);
    var fi=$("avFadeIn"),fo=$("avFadeOut");if(fi)fi.value=st.fadeIn.toFixed(1);if(fo)fo.value=st.fadeOut.toFixed(1);
  }
  dragBind(cv,function(e){
    if(!st.channels)return null;
    var p=relPos(e,cv),which=Math.abs(p.x-st.sel0)<Math.abs(p.x-st.sel1)?"a":"b";
    if(Math.min(Math.abs(p.x-st.sel0),Math.abs(p.x-st.sel1))>0.03){st.playhead=p.x;draw();return function(ev){st.playhead=relPos(ev,cv).x;draw();};}
    return function(ev){var x=relPos(ev,cv).x;if(which==="a")st.sel0=clamp(x,0,st.sel1-0.01);else st.sel1=clamp(x,st.sel0+0.01,1);sync();draw();};
  });
  var inp=$("fileIn");
  function take(f){if(!f)return;var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;var ac=new AC();
    f.arrayBuffer().then(function(ab){return ac.decodeAudioData(ab);}).then(function(buf){
      st.channels=[buf.getChannelData(0)];st.rate=buf.sampleRate;st.sel0=0;st.sel1=1;
      var note=$("awNote");if(note)note.textContent=f.name+" · "+buf.duration.toFixed(2)+" s · drag the green and red handles.";
      sync();draw();ac.close();}).catch(function(){ac.close();});}
  if(inp)inp.addEventListener("change",function(){if(inp.files&&inp.files[0])take(inp.files[0]);});
  ["avFadeIn","avFadeOut"].forEach(function(id){var el=$(id);if(el)el.addEventListener("input",function(){st.fadeIn=parseFloat(($("avFadeIn")||{}).value)||0;st.fadeOut=parseFloat(($("avFadeOut")||{}).value)||0;draw();});});
  draw();
}

/* =========================================================== 2. VIDEO STUDIO */

var VS_HTML=''
+'<div class="sp-studio" id="spVideo">'
+'<div class="sp-drop" id="vsDrop"><b>Drop a video file</b><div class="sp-note">Trim, crop and re-encode it, turn it into a GIF, or grab frames — entirely in this browser.</div>'
+'<div class="sp-bar" style="justify-content:center;margin-top:8px"><label class="act2" style="cursor:pointer">Choose video<input type="file" id="vsFile" accept="video/*" hidden></label>'
+btn("act","vsSample","Generate Sample Video")+"</div></div>"
+'<div class="sp-stage" id="vsStage"><video id="vsVid" playsinline preload="auto"></video><canvas class="sp-overlay" id="vsOverlay"></canvas></div>'
+'<div class="sp-bar">'
+btn("act","vsPlay","▶ Play")+btn("act2","vsBack","−1f")+btn("act2","vsFwd","+1f")
+'<label class="sp-check"><input type="checkbox" id="vsMute"> Mute</label>'
+'<label class="f" for="vsSpeed" style="margin:0">Speed</label><select id="vsSpeed" style="width:auto"><option>0.25</option><option>0.5</option><option selected>1</option><option>1.5</option><option>2</option></select>'
+'<span class="sp"></span><span class="sp-readout" id="vsTime">00:00.00 / 00:00.00</span></div>'
+'<canvas class="sp-canvas" id="vsTime2" width="1000" height="74"></canvas>'
+'<div class="sp-note">Timeline: drag the <b style="color:#15803d">green</b> and <b style="color:#b3261e">red</b> handles to set the segment. On the video, drag the crop box (and its corner) to frame the picture.</div>'
+'<div class="sp-bar"><span class="sp-note">Crop ratio</span><span class="sp-presets" id="vsRatios"></span><span class="sp"></span><span class="sp-readout" id="vsDur">segment 00:00.00</span></div>'
+'<div class="sp-tabs" id="vsModes"><button type="button" class="sp-tab on" data-vsm="video">Trim / Crop / Compress</button><button type="button" class="sp-tab" data-vsm="gif">Animated GIF</button><button type="button" class="sp-tab" data-vsm="snap">Snapshot / Frames</button></div>'
+'<div class="sp-grid" id="vsOptVideo">'
+'<div><label class="f" for="vsRes">Resolution</label><select id="vsRes"><option value="0">Source width</option><option value="1920">1920 wide</option><option value="1280" selected>1280 wide</option><option value="854">854 wide</option><option value="640">640 wide</option></select></div>'
+'<div><label class="f" for="vsBr">Bitrate</label><select id="vsBr"><option value="4000000">4 Mbps</option><option value="2500000" selected>2.5 Mbps</option><option value="1000000">1 Mbps</option><option value="500000">500 kbps</option></select></div>'
+'<div><label class="f" for="vsFps">FPS</label><select id="vsFps"><option>24</option><option selected>30</option><option>15</option></select></div>'
+"</div>"
+'<div class="sp-grid" id="vsOptGif" hidden>'
+'<div><label class="f" for="vsGifFps">GIF frames/s</label><select id="vsGifFps"><option>5</option><option selected>8</option><option>10</option><option>12</option></select></div>'
+'<div><label class="f" for="vsGifW">GIF width</label><select id="vsGifW"><option>320</option><option selected>480</option><option>640</option></select></div>'
+'<div class="sp-note">GIFs grow fast — keep the segment short (about ten seconds is the comfortable ceiling).</div>'
+"</div>"
+'<div class="sp-grid" id="vsOptSnap" hidden>'
+'<div><label class="f" for="vsStrip">Contact sheet frames</label><select id="vsStrip"><option value="1" selected>Current frame only</option><option>4</option><option>6</option><option>9</option><option>12</option></select></div>'
+'<div class="sp-note">Snapshot grabs the current frame at full source resolution, cropped.</div>'
+"</div>"
+'<div class="sp-bar">'+btn("act","vsExport","⬇ Export")+'<span class="sp-note" id="vsExportNote">WebM via this browser\'s encoder, cropped to the box above.</span><span class="sp"></span>'+btn("act2 btn-danger","vsCancel","Cancel")+"</div>"
+'<div class="sp-progress" id="vsProg" hidden><i id="vsProgBar"></i></div>'
+'<div class="sp-msg" id="vsMsg"></div>'
+"</div>";

function initVideoStudio(){
  var vid=$("vsVid"),ov=$("vsOverlay"),tl=$("vsTime2");if(!vid||!ov||!tl)return;
  var d=dataSet("videostudio",{url:null,name:"video",t0:0,t1:1,crop:{x:0,y:0,w:1,h:1},ratio:0,mode:"video",cancel:false,recording:false,dur:0});
  var og=ov.getContext("2d"),tg=tl.getContext("2d");
  var RATIOS=[["Free",0],["16:9",16/9],["9:16",9/16],["1:1",1],["4:5",4/5],["4:3",4/3]];
  $("vsRatios").innerHTML=RATIOS.map(function(r,i){return '<button type="button"'+(i===0?' class="on"':'')+' data-vsr="'+r[1]+'">'+r[0]+"</button>";}).join("");

  function fitCrop(){
    if(!(d.ratio>0)||!vid.videoWidth)return;
    var vw=vid.videoWidth,vh=vid.videoHeight,box=d.ratio/(vw/vh);
    var w=box>1?1:box,h=box>1?1/box:1;
    d.crop={x:(1-w)/2,y:(1-h)/2,w:w,h:h};
  }
  function drawOverlay(){
    var w=ov.width=ov.clientWidth*2,h=ov.height=ov.clientHeight*2;if(!w||!h)return;
    og.clearRect(0,0,w,h);
    var c=d.crop,x=c.x*w,y=c.y*h,cw=c.w*w,ch=c.h*h;
    og.fillStyle="rgba(0,0,0,.45)";og.fillRect(0,0,w,h);
    og.clearRect(x,y,cw,ch);
    og.strokeStyle="#ffcf4d";og.lineWidth=3;og.strokeRect(x+1.5,y+1.5,cw-3,ch-3);
    og.fillStyle="#ffcf4d";[[x+cw,y+ch]].forEach(function(p){og.fillRect(p[0]-14,p[1]-14,16,16);});
    og.font="700 22px Inter,sans-serif";og.fillStyle="#fff";
    og.fillText(Math.round(c.w*(vid.videoWidth||0))+"×"+Math.round(c.h*(vid.videoHeight||0)),x+10,y+30);
  }
  function drawTimeline(){
    var W=tl.width,H=tl.height;tg.clearRect(0,0,W,H);
    tg.fillStyle=getComputedStyle(document.documentElement).getPropertyValue("--code-bg").trim()||"#f8f1de";tg.fillRect(0,0,W,H);
    var dur=d.dur||0;
    tg.fillStyle="rgba(14,122,95,.18)";tg.fillRect(d.t0*W,16,(d.t1-d.t0)*W,H-32);
    tg.fillStyle="#0e7a5f";for(var i=0;i<60;i++){var hh=8+Math.abs(Math.sin(i*1.7))*30;tg.fillRect(i*(W/60)+2,H/2-hh/2,Math.max(2,W/60-3),hh);}
    function handle(x,color){tg.fillStyle=color;tg.fillRect(x-2,8,4,H-16);tg.beginPath();tg.moveTo(x-9,8);tg.lineTo(x+9,8);tg.lineTo(x,22);tg.fill();}
    handle(d.t0*W,"#15803d");handle(d.t1*W,"#b3261e");
    if(dur){tg.fillStyle="#b3261e";tg.fillRect((vid.currentTime/dur)*W-1,0,2,H);
      tg.fillStyle="rgba(125,108,87,.95)";tg.font="600 11px 'IBM Plex Mono',monospace";
      for(var s=0;s<=dur;s+=Math.max(1,Math.round(dur/8)))tg.fillText(fmtTime(s),s/dur*W+3,12);}
    var rd=$("vsDur");if(rd)rd.textContent="segment "+fmtTime(Math.max(0,(d.t1-d.t0)*dur));
  }
  function updateTime(){var el=$("vsTime");if(el)el.textContent=fmtTime(vid.currentTime)+" / "+fmtTime(d.dur||0);}
  function progress(p){var bar=$("vsProg"),fill=$("vsProgBar");if(bar)bar.hidden=false;if(fill)fill.style.width=Math.round(p*100)+"%";}
  function loadUrl(url,name){
    if(d.url)URL.revokeObjectURL(d.url);
    d.url=url;d.name=name;vid.src=url;vid.load();msg("vsMsg","Loaded "+name+".",true);
  }
  function loadFile(f){loadUrl(URL.createObjectURL(f),f.name);}
  vid.addEventListener("loadedmetadata",function(){d.dur=vid.duration||0;d.t0=0;d.t1=1;fitCrop();drawOverlay();drawTimeline();updateTime();});
  vid.addEventListener("timeupdate",function(){if(d.dur&&vid.currentTime>d.t1*d.dur){vid.currentTime=d.t0*d.dur;if(!vid.paused)vid.pause();}updateTime();drawTimeline();});
  on($("vsPlay"),"click",function(){if(!d.dur){msg("vsMsg","Load a video first.",false);return;}if(vid.paused){if(vid.currentTime<d.t0*d.dur||vid.currentTime>=d.t1*d.dur)vid.currentTime=d.t0*d.dur;vid.play();}else vid.pause();});
  on($("vsBack"),"click",function(){if(d.dur)vid.currentTime=Math.max(0,vid.currentTime-1/30);});
  on($("vsFwd"),"click",function(){if(d.dur)vid.currentTime=Math.min(d.dur,vid.currentTime+1/30);});
  on($("vsMute"),"change",function(){vid.muted=$("vsMute").checked;});
  on($("vsSpeed"),"change",function(){vid.playbackRate=parseFloat($("vsSpeed").value)||1;});
  on($("vsRatios"),"click",function(e){var b=e.target.closest("[data-vsr]");if(!b)return;d.ratio=parseFloat(b.getAttribute("data-vsr"))||0;
    Array.prototype.forEach.call($("vsRatios").children,function(c){c.classList.toggle("on",c===b);});fitCrop();drawOverlay();});
  on($("vsModes"),"click",function(e){var b=e.target.closest("[data-vsm]");if(!b)return;d.mode=b.getAttribute("data-vsm");
    Array.prototype.forEach.call($("vsModes").children,function(c){c.classList.toggle("on",c===b);});
    $("vsOptVideo").hidden=d.mode!=="video";$("vsOptGif").hidden=d.mode!=="gif";$("vsOptSnap").hidden=d.mode!=="snap";
    $("vsExportNote").textContent=d.mode==="gif"?"GIF89a encoded in this tab from the cropped segment.":d.mode==="snap"?"PNG snapshot of the current frame, or a contact sheet across the segment.":"WebM via this browser's encoder, cropped to the box above.";});

  dragBind(tl,function(e){
    var p=relPos(e,tl),which=Math.abs(p.x-d.t0)<Math.abs(p.x-d.t1)?"a":"b";
    if(Math.min(Math.abs(p.x-d.t0),Math.abs(p.x-d.t1))>0.025&&d.dur){vid.currentTime=p.x*d.dur;return function(ev){if(d.dur)vid.currentTime=relPos(ev,tl).x*d.dur;};}
    return function(ev){var x=relPos(ev,tl).x;if(which==="a")d.t0=clamp(x,0,d.t1-0.01);else d.t1=clamp(x,d.t0+0.01,1);drawTimeline();};
  });
  dragBind(ov,function(e){
    var p=relPos(e,ov),c=d.crop,corner=p.x>c.x+c.w-0.06&&p.y>c.y+c.h-0.06;
    var inside=p.x>=c.x&&p.x<=c.x+c.w&&p.y>=c.y&&p.y<=c.y+c.h;
    if(!corner&&!inside)return null;
    var ox=p.x-c.x,oy=p.y-c.y;
    return function(ev){var q=relPos(ev,ov);
      if(corner){var w=clamp(q.x-c.x,0.05,1-c.x),h=clamp(q.y-c.y,0.05,1-c.y);
        if(d.ratio>0&&vid.videoWidth){var target=d.ratio/(vid.videoWidth/vid.videoHeight);if(w/h>target)w=h*target;else h=w/target;}
        c.w=w;c.h=h;}
      else{c.x=clamp(q.x-ox,0,1-c.w);c.y=clamp(q.y-oy,0,1-c.h);}drawOverlay();};
  });
  window.addEventListener("resize",drawOverlay);stopPush(function(){window.removeEventListener("resize",drawOverlay);if(d.url)URL.revokeObjectURL(d.url);vid.pause();d.cancel=true;});

  wireDrop($("vsDrop"),$("vsFile"),"video/*",loadFile);
  on($("vsSample"),"click",function(){
    msg("vsMsg","Rendering a 3-second sample clip…",true);
    var c=document.createElement("canvas");c.width=640;c.height=360;var g=c.getContext("2d");
    var stream=c.captureStream(30),rec=new MediaRecorder(stream,{mimeType:mediaType()}),chunks=[];
    rec.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data);};
    rec.onstop=function(){stream.getTracks().forEach(function(t){t.stop();});loadUrl(URL.createObjectURL(new Blob(chunks,{type:rec.mimeType})),"sample-clip.webm");};
    rec.start();var t0=performance.now();
    (function frame(){var t=(performance.now()-t0)/1000;if(t>=3){rec.stop();return;}
      var grd=g.createLinearGradient(0,0,640,360);grd.addColorStop(0,"hsl("+(t*60)+",70%,45%)");grd.addColorStop(1,"hsl("+((t*60+120)%360)+",75%,55%)");
      g.fillStyle=grd;g.fillRect(0,0,640,360);
      g.fillStyle="#fff";g.beginPath();g.arc(120+t*140,180+Math.sin(t*4)*70,46,0,7);g.fill();
      g.fillStyle="rgba(0,0,0,.55)";g.font="800 42px Nunito,Inter,sans-serif";g.fillText("Stackpile Video Studio",70,70);
      g.font="600 22px Inter,sans-serif";g.fillText(t.toFixed(2)+" s",70,110);requestAnimationFrame(frame);})();
  });
  function mediaType(){var types=["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm;codecs=vp9","video/webm"];
    if(window.MediaRecorder){for(var i=0;i<types.length;i++)if(MediaRecorder.isTypeSupported(types[i]))return types[i];}return "video/webm";}

  function cropRect(dstW){
    var vw=vid.videoWidth,vh=vid.videoHeight,c=d.crop;
    var sx=Math.round(c.x*vw),sy=Math.round(c.y*vh),sw=Math.max(2,Math.round(c.w*vw)),sh=Math.max(2,Math.round(c.h*vh));
    var dw=dstW||sw,dh=Math.max(2,Math.round(sh*(dw/sw)));
    if(dw%2)dw--;if(dh%2)dh--;
    return {sx:sx,sy:sy,sw:sw,sh:sh,dw:dw,dh:dh};
  }
  function seekTo(sec){return new Promise(function(res){function done(){vid.removeEventListener("seeked",done);res();}vid.addEventListener("seeked",done);vid.currentTime=sec;});}

  on($("vsCancel"),"click",function(){d.cancel=true;msg("vsMsg","Cancelling…",false);});
  on($("vsExport"),"click",function(){
    if(!d.dur||!vid.videoWidth){msg("vsMsg","Load a video first.",false);return;}
    d.cancel=false;
    if(d.mode==="snap")return exportSnap();
    if(d.mode==="gif")return exportGif();
    return exportVideo();
  });
  function exportVideo(){
    var r=cropRect(parseInt($("vsRes").value,10)||0),fps=parseInt($("vsFps").value,10)||30,br=parseInt($("vsBr").value,10)||2500000;
    var canvas=document.createElement("canvas");canvas.width=r.dw;canvas.height=r.dh;var g=canvas.getContext("2d");
    var stream=canvas.captureStream(fps);
    try{var cap=vid.captureStream?vid.captureStream():vid.mozCaptureStream?vid.mozCaptureStream():null;
      if(cap)cap.getAudioTracks().forEach(function(t){stream.addTrack(t);});}catch(e){}
    var rec;try{rec=new MediaRecorder(stream,{mimeType:mediaType(),videoBitsPerSecond:br});}catch(e){msg("vsMsg","This browser cannot encode video ("+e.message+").",false);return;}
    var chunks=[];rec.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data);};
    var start=d.t0*d.dur,end=d.t1*d.dur,stopped=false;
    rec.onstop=function(){if(stopped)return;stopped=true;stream.getTracks().forEach(function(t){t.stop();});vid.pause();
      if(d.cancel){msg("vsMsg","Export cancelled — nothing was saved.",false);return;}
      var blob=new Blob(chunks,{type:rec.mimeType||"video/webm"});var ext=/mp4/.test(blob.type)?"mp4":"webm";
      stageBlob(blob,d.name.replace(/\.[^.]+$/,"")+"-studio."+ext);progress(1);
      msg("vsMsg","Exported "+r.dw+"×"+r.dh+" "+ext.toUpperCase()+" · "+fmtBytes(blob.size)+" — tap the Download button.",true);};
    function finish(){if(rec.state!=="inactive")rec.stop();}
    d.recording=true;rec.start(100);
    seekTo(start).then(function(){vid.playbackRate=1;return vid.play();}).then(function(){
      (function frame(){if(d.cancel){finish();return;}
        if(vid.currentTime>=end||vid.ended){finish();return;}
        g.drawImage(vid,r.sx,r.sy,r.sw,r.sh,0,0,r.dw,r.dh);
        progress((vid.currentTime-start)/Math.max(0.01,end-start));
        requestAnimationFrame(frame);})();
    }).catch(function(e){finish();msg("vsMsg","Playback failed: "+(e.message||e),false);});
    msg("vsMsg","Encoding the segment — the video plays through once while it is captured.",true);
  }
  function grabFrames(fps,width){
    var start=d.t0*d.dur,end=d.t1*d.dur,step=1/fps,times=[],t;
    for(t=start;t<end-0.01&&times.length<150;t+=step)times.push(t);
    var r=cropRect(width),frames=[];
    var canvas=document.createElement("canvas");canvas.width=r.dw;canvas.height=r.dh;var g=canvas.getContext("2d");
    var chain=Promise.resolve();
    times.forEach(function(tm,i){chain=chain.then(function(){if(d.cancel)return null;return seekTo(tm).then(function(){
      g.drawImage(vid,r.sx,r.sy,r.sw,r.sh,0,0,r.dw,r.dh);frames.push(g.getImageData(0,0,r.dw,r.dh).data);
      progress((i+1)/times.length);});});});
    return chain.then(function(){return {frames:frames,w:r.dw,h:r.dh};});
  }
  function exportGif(){
    var fps=parseInt($("vsGifFps").value,10)||8,width=parseInt($("vsGifW").value,10)||480;
    if((d.t1-d.t0)*d.dur>15){msg("vsMsg","Trim the segment to 15 seconds or less for a GIF.",false);return;}
    msg("vsMsg","Extracting frames…",true);vid.pause();
    grabFrames(fps,width).then(function(res){
      if(d.cancel||!res.frames.length){msg("vsMsg",d.cancel?"Cancelled.":"No frames captured.",false);return;}
      msg("vsMsg","Encoding GIF ("+res.frames.length+" frames)…",true);
      setTimeout(function(){
        var bytes=gifEncodeFrames(res.frames,res.w,res.h,Math.round(100/fps));
        var head=String.fromCharCode.apply(null,bytes.slice(0,6));
        if(head!=="GIF89a"){msg("vsMsg","GIF encoder produced an invalid header — nothing was saved.",false);return;}
        var blob=new Blob([bytes],{type:"image/gif"});
        stageBlob(blob,d.name.replace(/\.[^.]+$/,"")+".gif");
        msg("vsMsg","GIF89a · "+res.w+"×"+res.h+" · "+res.frames.length+" frames · "+fmtBytes(blob.size)+" — tap the Download button.",true);
      },40);
    });
  }
  function exportSnap(){
    var n=parseInt($("vsStrip").value,10)||1;
    if(n<=1){var r=cropRect(0),c=document.createElement("canvas");c.width=r.dw;c.height=r.dh;
      c.getContext("2d").drawImage(vid,r.sx,r.sy,r.sw,r.sh,0,0,r.dw,r.dh);
      c.toBlob(function(b){if(b){stageBlob(b,d.name.replace(/\.[^.]+$/,"")+"-frame.png");msg("vsMsg","Snapshot saved — "+r.dw+"×"+r.dh+" PNG.",true);}},"image/png");return;}
    msg("vsMsg","Building a "+n+"-frame contact sheet…",true);
    var start=d.t0*d.dur,end=d.t1*d.dur,times=[];for(var i=0;i<n;i++)times.push(start+(end-start)*(i+0.5)/n);
    var r2=cropRect(640),cols=Math.min(n,3),rows=Math.ceil(n/cols);
    var sheet=document.createElement("canvas");sheet.width=r2.dw*cols;sheet.height=r2.dh*rows;var sg=sheet.getContext("2d");
    sg.fillStyle="#1d150c";sg.fillRect(0,0,sheet.width,sheet.height);
    var chain=Promise.resolve();
    times.forEach(function(tm,i){chain=chain.then(function(){return seekTo(tm).then(function(){
      var tile=document.createElement("canvas");tile.width=r2.dw;tile.height=r2.dh;tile.getContext("2d").drawImage(vid,r2.sx,r2.sy,r2.sw,r2.sh,0,0,r2.dw,r2.dh);
      sg.drawImage(tile,(i%cols)*r2.dw,Math.floor(i/cols)*r2.dh);progress((i+1)/n);});});});
    chain.then(function(){sheet.toBlob(function(b){if(b){stageBlob(b,d.name.replace(/\.[^.]+$/,"")+"-frames.png");msg("vsMsg","Contact sheet saved — "+n+" frames.",true);}},"image/png");});
  }
  var handoff=window.ST_HANDOFF_FILE;
  if(handoff&&handoff.blob&&/video/.test(handoff.blob.type||"")){window.ST_HANDOFF_FILE=null;loadFile(new File([handoff.blob],handoff.name||"video.webm",{type:handoff.blob.type}));}
  drawTimeline();
}
addHandler("videostudio",initVideoStudio);

/* =================================================== 3. DOCUMENT STUDIO */

var CURRENCIES=[["USD","$","en-US"],["INR","₹","en-IN"],["EUR","€","de-DE"],["GBP","£","en-GB"],["JPY","¥","ja-JP"],["AUD","A$","en-AU"],["CAD","C$","en-CA"],["SGD","S$","en-SG"],["AED","AED ","en-AE"],["CHF","CHF ","de-CH"]];
var DOC_MODES=[["invoice","Invoice"],["receipt","Receipt"],["quote","Quote"],["po","Purchase Order"]];
var DOC_TEMPLATES=[["accent","Modern Accent"],["minimal","Classic Minimal"],["bold","Executive Bold"]];

var DOC_HTML=''
+'<div class="sp-studio"><div class="sp-split">'
+'<div id="spDocForm">'
+'<div class="sp-bar"><span class="sp-presets" id="docModes"></span></div>'
+'<div class="sp-bar"><span class="sp-presets" id="docTemplates"></span><span class="sp"></span><label class="f" for="docAccent" style="margin:0">Accent</label><input type="color" id="docAccent" value="#0e7a5f" style="width:54px"></div>'
+'<div class="sp-grid">'
+'<div><label class="f" for="docFrom">From (your business)</label><input type="text" id="docFrom" value="Northwind Studio"></div>'
+'<div><label class="f" for="docFromSub">Your details</label><input type="text" id="docFromSub" value="12 Atelier Lane · hello@northwind.studio"></div>'
+'<div><label class="f" for="docTo">Bill to</label><input type="text" id="docTo" value="Acme Imports"></div>'
+'<div><label class="f" for="docToSub">Client details</label><input type="text" id="docToSub" value="44 Harbour Road"></div>'
+'<div><label class="f" for="docNo">Number</label><input type="text" id="docNo" value="INV-1001"></div>'
+'<div><label class="f" for="docDate">Date</label><input type="date" id="docDate"></div>'
+'<div><label class="f" for="docDue">Due date</label><input type="date" id="docDue"></div>'
+'<div><label class="f" for="docCur">Currency</label><select id="docCur"></select></div>'
+"</div>"
+'<h4>Line items</h4><div class="sp-items" id="docItems"></div>'
+'<div class="sp-bar">'+btn("act2","docAdd","+ Add line")+'</div>'
+'<div class="sp-grid">'
+'<div><label class="f" for="docTaxMode">Tax</label><select id="docTaxMode"><option value="single">Single tax</option><option value="split">Split tax (CGST + SGST)</option></select></div>'
+'<div><label class="f" for="docTax">Tax % (each half if split)</label><input type="number" id="docTax" value="18" min="0" step="0.5"></div>'
+'<div><label class="f" for="docTaxName">Tax name</label><input type="text" id="docTaxName" value="GST"></div>'
+'<div><label class="f" for="docDisc">Overall discount %</label><input type="number" id="docDisc" value="0" min="0" step="0.5"></div>'
+'<div><label class="f" for="docShip">Shipping</label><input type="number" id="docShip" value="0" min="0" step="0.01"></div>'
+'<div><label class="f" for="docStatus">Stamp</label><select id="docStatus"><option value="">None</option><option>PAID</option><option>UNPAID</option><option>DRAFT</option><option>OVERDUE</option></select></div>'
+"</div>"
+'<div class="sp-grid">'
+'<div><label class="f" for="docPay">Payment link / UPI (for the QR code)</label><input type="text" id="docPay" value="upi://pay?pa=studio@upi&pn=Northwind&cu=INR"></div>'
+'<div><label class="f" for="docNote">Notes / terms</label><input type="text" id="docNote" value="Payable within 14 days. Thank you for your business."></div>'
+"</div>"
+'<div class="sp-bar"><label class="act2" style="cursor:pointer">Upload logo<input type="file" id="docLogo" accept="image/png,image/jpeg" hidden></label>'
+'<span class="sp-note" id="docLogoNote">No logo yet</span><canvas class="sp-sigpad" id="docSig" width="460" height="110" style="max-width:260px"></canvas>'+btn("act2","docSigClear","Clear signature")+"</div>"
+'<div class="sp-bar"><label class="f" for="docClients" style="margin:0">Saved clients</label><select id="docClients" style="width:auto"><option value="">— load —</option></select>'
+btn("act2","docSaveClient","Save client")+btn("act2","docJson","JSON backup")+'<label class="act2" style="cursor:pointer">Restore JSON<input type="file" id="docRestore" accept="application/json" hidden></label></div>'
+'<div class="sp-bar">'+btn("act","docPdf","⬇ Download PDF")+btn("act2","docPrint","Print / Save as PDF")+'<span class="sp"></span><span class="sp-note" id="docAuto"></span></div>'
+'<div class="sp-msg" id="docMsg"></div>'
+"</div>"
+'<div><div class="sp-paper-wrap"><div class="sp-paper" id="spPaper"></div></div></div>'
+"</div></div>";

function docMoney(sym,loc,v){return sym+Number(v||0).toLocaleString(loc,{minimumFractionDigits:2,maximumFractionDigits:2});}
function docReadItems(){
  var rows=[];document.querySelectorAll("#docItems .sp-item").forEach(function(row){
    var ins=row.querySelectorAll("input");if(ins.length<4)return;
    rows.push({desc:ins[0].value,qty:parseFloat(ins[1].value)||0,price:parseFloat(ins[2].value)||0,disc:parseFloat(ins[3].value)||0});
  });
  return rows;
}
function docCompute(){
  var items=docReadItems(),sub=0;
  items.forEach(function(it){it.amount=it.qty*it.price*(1-Math.min(90,Math.max(0,it.disc))/100);sub+=it.amount;});
  var disc=sub*(parseFloat(($("docDisc")||{}).value)||0)/100;
  var taxable=Math.max(0,sub-disc);
  var taxPct=parseFloat(($("docTax")||{}).value)||0,split=($("docTaxMode")||{}).value==="split";
  var tax=taxable*taxPct/100,ship=parseFloat(($("docShip")||{}).value)||0;
  return {items:items,sub:sub,disc:disc,taxable:taxable,taxPct:taxPct,split:split,tax:tax,ship:ship,total:taxable+tax+ship};
}
function docState(){
  var cur=CURRENCIES[($("docCur")||{}).selectedIndex||0]||CURRENCIES[0];
  return {mode:docCurrentMode(),template:docCurrentTemplate(),accent:($("docAccent")||{}).value||"#0e7a5f",
    from:($("docFrom")||{}).value||"",fromSub:($("docFromSub")||{}).value||"",to:($("docTo")||{}).value||"",toSub:($("docToSub")||{}).value||"",
    no:($("docNo")||{}).value||"",date:($("docDate")||{}).value||"",due:($("docDue")||{}).value||"",
    cur:cur,taxName:($("docTaxName")||{}).value||"Tax",status:($("docStatus")||{}).value||"",
    pay:($("docPay")||{}).value||"",note:($("docNote")||{}).value||"",calc:docCompute()};
}
var DOC_MODE="invoice",DOC_TEMPLATE="accent";
function docCurrentMode(){return DOC_MODE;}
function docCurrentTemplate(){return DOC_TEMPLATE;}
var DOC_LABELS={invoice:["INVOICE","Invoice no.","Due"],receipt:["RECEIPT","Receipt no.","Paid"],quote:["QUOTATION","Quote no.","Valid until"],po:["PURCHASE ORDER","PO no.","Deliver by"]};

function docRender(){
  var paper=$("spPaper");if(!paper)return;
  var s=docState(),m=DOC_LABELS[s.mode],calc=s.calc,sym=s.cur[1],loc=s.cur[2];
  function money(v){return docMoney(sym,loc,v);}
  paper.className="sp-paper"+(s.mode==="receipt"?" thermal":"");
  var accent=s.accent,head="";
  if(s.template==="accent")head='<div style="height:8px;background:'+accent+';margin:-34px -36px 18px"></div>';
  if(s.template==="bold")head='<div style="background:#1d150c;color:#fff;margin:-34px -36px 18px;padding:20px 36px;font-family:Nunito,sans-serif;font-weight:900;font-size:1.5rem;letter-spacing:-.02em">'+escH(m[0])+"</div>";
  var logo=($("docLogo")&&$("docLogo")._url)?'<img src="'+$("docLogo")._url+'" alt="" style="max-height:52px;max-width:150px">':"";
  var rows=calc.items.map(function(it){return "<tr><td>"+escH(it.desc||"—")+"</td><td class='num'>"+it.qty+"</td><td class='num'>"+money(it.price)+"</td><td class='num'>"+(it.disc?it.disc+"%":"—")+"</td><td class='num'>"+money(it.amount)+"</td></tr>";}).join("");
  var totals="<div class='tot'><span>Subtotal</span><span>"+money(calc.sub)+"</span></div>";
  if(calc.disc)totals+="<div class='tot'><span>Discount</span><span>−"+money(calc.disc)+"</span></div>";
  if(calc.split){var half=calc.tax/2;totals+="<div class='tot'><span>"+escH(s.taxName)+" "+(calc.taxPct/2)+"% + "+escH(s.taxName)+" "+(calc.taxPct/2)+"%</span><span>"+money(half)+" + "+money(half)+"</span></div>";}
  else if(calc.tax)totals+="<div class='tot'><span>"+escH(s.taxName)+" "+calc.taxPct+"%</span><span>"+money(calc.tax)+"</span></div>";
  if(calc.ship)totals+="<div class='tot'><span>Shipping</span><span>"+money(calc.ship)+"</span></div>";
  totals+="<div class='tot grand'><span>Total</span><span>"+money(calc.total)+"</span></div>";
  var stamp=s.status?'<div class="sp-stamp" style="color:'+(s.status==="PAID"?"#15803d":s.status==="OVERDUE"?"#b3261e":"#9a5b00")+'">'+escH(s.status)+"</div>":"";
  var qrBlock="";if(s.pay){qrBlock='<canvas id="docQr" width="132" height="132" style="width:84px;height:84px"></canvas><div style="font-size:.72rem;color:#7d6c57;max-width:120px;overflow-wrap:anywhere">'+escH(s.pay.slice(0,60))+"</div>";}
  var sig=($("docSig")&&$("docSig")._drawn)?'<img src="'+$("docSig").toDataURL("image/png")+'" alt="signature" style="height:48px">':"";
  if(s.mode==="receipt"){
    var bar="=".repeat(32);
    paper.innerHTML=stamp+'<div style="text-align:center"><b>'+escH(s.from||"RECEIPT")+'</b><br><span style="color:#7d6c57">'+escH(s.fromSub)+"</span></div><div>"+bar+"</div>"
      +calc.items.map(function(it){return '<div class="tot"><span>'+escH((it.desc||"")+" x"+it.qty)+"</span><span>"+money(it.amount)+"</span></div>";}).join("")
      +"<div>"+"-".repeat(32)+"</div>"+totals+'<div style="text-align:center;margin-top:8px">'+escH(s.no)+" · "+escH(s.date)+"<br>"+escH(s.note)+"</div>";
  }else{
    paper.innerHTML=head+stamp
      +'<div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start"><div>'+(s.template==="bold"?"":'<div style="font-family:Nunito,sans-serif;font-weight:900;font-size:1.7rem;letter-spacing:-.02em;color:'+accent+'">'+escH(m[0])+"</div>")
      +'<div style="color:#7d6c57;font-size:.85rem">'+escH(m[1])+" "+escH(s.no)+"</div></div><div>"+logo+"</div></div>"
      +'<div style="display:flex;justify-content:space-between;gap:16px;margin:16px 0"><div><b>'+escH(s.from)+'</b><br><span style="color:#7d6c57;font-size:.85rem">'+escH(s.fromSub)+'</span></div>'
      +'<div style="text-align:right"><span style="color:#7d6c57;font-size:.78rem">BILL TO</span><br><b>'+escH(s.to)+'</b><br><span style="color:#7d6c57;font-size:.85rem">'+escH(s.toSub)+"</span></div></div>"
      +'<div style="display:flex;gap:18px;font-size:.85rem;margin-bottom:12px"><div><span style="color:#7d6c57">Date</span><br><b>'+escH(s.date)+'</b></div><div><span style="color:#7d6c57">'+escH(m[2])+'</span><br><b>'+escH(s.due)+"</b></div></div>"
      +'<table><thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Price</th><th class="num">Disc</th><th class="num">Amount</th></tr></thead><tbody>'+rows+"</tbody></table>"
      +'<div style="width:min(260px,100%);margin-left:auto;margin-top:10px">'+totals+"</div>"
      +'<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-top:18px"><div>'+qrBlock+'</div><div style="text-align:right"><div style="min-height:48px">'+sig+'</div><div style="border-top:1.5px solid #1d150c;font-size:.78rem;color:#7d6c57">Authorised signature</div></div></div>'
      +'<div style="margin-top:14px;font-size:.82rem;color:#7d6c57">'+escH(s.note)+"</div>";
  }
  var qr=$("docQr");if(qr)qrDrawCanvas(qr,s.pay,"#1d150c","#ffffff");
}

function docItemRow(it){
  it=it||{desc:"",qty:1,price:0,disc:0};
  var row=document.createElement("div");row.className="sp-item";
  row.innerHTML='<input type="text" placeholder="Description" value="'+escH(it.desc)+'">'
    +'<input type="number" min="0" step="1" title="Qty" value="'+it.qty+'">'
    +'<input type="number" min="0" step="0.01" title="Unit price" value="'+it.price+'">'
    +'<input type="number" min="0" max="100" step="0.5" title="Discount %" value="'+(it.disc||0)+'">'
    +'<span><button type="button" class="act2" data-docup>↑</button><button type="button" class="act2" data-docdown>↓</button><button type="button" class="act2 btn-danger" data-docdel>✕</button></span>';
  return row;
}
function docSaveDraft(){
  try{var s=docState();s.items=s.calc.items;delete s.calc;localStorage.setItem("sp-doc-draft",JSON.stringify(s));
    var n=$("docAuto");if(n)n.textContent="Draft auto-saved";}catch(e){}
}
function docLoadDraft(raw){
  var s;try{s=typeof raw==="string"?JSON.parse(raw):raw;}catch(e){return;}if(!s)return;
  function setv(id,v){var el=$(id);if(el&&v!==undefined)el.value=v;}
  setv("docFrom",s.from);setv("docFromSub",s.fromSub);setv("docTo",s.to);setv("docToSub",s.toSub);
  setv("docNo",s.no);setv("docDate",s.date);setv("docDue",s.due);setv("docTaxName",s.taxName);
  setv("docPay",s.pay);setv("docNote",s.note);setv("docStatus",s.status||"");
  if(s.accent)setv("docAccent",s.accent);
  if(s.cur){var sel=$("docCur");if(sel){for(var i=0;i<sel.options.length;i++)if(sel.options[i].value===s.cur[0])sel.selectedIndex=i;}}
  var box=$("docItems");if(box&&s.items){box.innerHTML="";(s.items.length?s.items:[{desc:"",qty:1,price:0,disc:0}]).forEach(function(it){box.appendChild(docItemRow(it));});}
  if(s.mode)docSetMode(s.mode);if(s.template)docSetTemplate(s.template);
}
function docSetMode(mode){DOC_MODE=mode;Array.prototype.forEach.call($("docModes").children,function(b){b.classList.toggle("on",b.getAttribute("data-docmode")===mode);});docRender();}
function docSetTemplate(t){DOC_TEMPLATE=t;Array.prototype.forEach.call($("docTemplates").children,function(b){b.classList.toggle("on",b.getAttribute("data-doctpl")===t);});docRender();}
function docClientsRefresh(){
  var sel=$("docClients");if(!sel)return;var saved={};try{saved=JSON.parse(localStorage.getItem("sp-doc-clients")||"{}");}catch(e){}
  sel.innerHTML='<option value="">— load client —</option>'+Object.keys(saved).map(function(k){return '<option value="'+escH(k)+'">'+escH(k)+"</option>";}).join("");
}

function initDocStudio(){
  $("docModes").innerHTML=DOC_MODES.map(function(m){return '<button type="button" data-docmode="'+m[0]+'">'+m[1]+"</button>";}).join("");
  $("docTemplates").innerHTML=DOC_TEMPLATES.map(function(t){return '<button type="button" data-doctpl="'+t[0]+'">'+t[1]+"</button>";}).join("");
  $("docCur").innerHTML=CURRENCIES.map(function(c){return '<option value="'+c[0]+'">'+c[1].trim()+" "+c[0]+"</option>";}).join("");
  var today=new Date(),due=new Date(Date.now()+14*86400000);
  function iso(d){return localISO(d);}
  $("docDate").value=iso(today);$("docDue").value=iso(due);
  var box=$("docItems");
  [{desc:"Brand identity sprint",qty:1,price:85000,disc:0},{desc:"Stationery print run",qty:250,price:45,disc:10}].forEach(function(it){box.appendChild(docItemRow(it));});
  try{var prev=localStorage.getItem("sp-doc-draft");if(prev)docLoadDraft(prev);
    else{var seq=parseInt(localStorage.getItem("sp-doc-seq")||"1000",10)+1;localStorage.setItem("sp-doc-seq",String(seq));$("docNo").value="INV-"+seq;}}catch(e){}
  if(typeof activeTool!=="undefined"&&activeTool&&activeTool.id==="receipt-gen")docSetMode("receipt");
  docSetMode(DOC_MODE);docSetTemplate(DOC_TEMPLATE);docClientsRefresh();

  var form=$("spDocForm");
  form.addEventListener("input",function(){docRender();docSaveDraft();});
  on($("docModes"),"click",function(e){var b=e.target.closest("[data-docmode]");if(b){docSetMode(b.getAttribute("data-docmode"));docSaveDraft();}});
  on($("docTemplates"),"click",function(e){var b=e.target.closest("[data-doctpl]");if(b){docSetTemplate(b.getAttribute("data-doctpl"));docSaveDraft();}});
  on($("docAdd"),"click",function(){box.appendChild(docItemRow({desc:"",qty:1,price:0,disc:0}));docRender();});
  box.addEventListener("click",function(e){
    var row=e.target.closest(".sp-item");if(!row)return;
    if(e.target.hasAttribute("data-docdel")){if(box.children.length>1)row.parentNode.removeChild(row);}
    else if(e.target.hasAttribute("data-docup")&&row.previousElementSibling)row.parentNode.insertBefore(row,row.previousElementSibling);
    else if(e.target.hasAttribute("data-docdown")&&row.nextElementSibling)row.parentNode.insertBefore(row.nextElementSibling,row);
    else return;docRender();docSaveDraft();
  });
  on($("docLogo"),"change",function(){var f=$("docLogo").files&&$("docLogo").files[0];if(!f)return;var r=new FileReader();
    r.onload=function(){$("docLogo")._url=r.result;$("docLogoNote").textContent=f.name;docRender();};r.readAsDataURL(f);});
  var sig=$("docSig"),sg=sig.getContext("2d");sg.strokeStyle="#1d150c";sg.lineWidth=2;sg.lineCap="round";
  dragBind(sig,function(e){var drawing=false;return function(ev){var p=relPos(ev,sig);var x=p.x*sig.width,y=p.y*sig.height;
    if(!drawing){sg.beginPath();sg.moveTo(x,y);drawing=true;}else{sg.lineTo(x,y);sg.stroke();}sig._drawn=true;};});
  sig.addEventListener("mouseup",docRender);sig.addEventListener("touchend",docRender);
  on($("docSigClear"),"click",function(){sg.clearRect(0,0,sig.width,sig.height);sig._drawn=false;docRender();});
  on($("docSaveClient"),"click",function(){var name=($("docTo").value||"").trim();if(!name){msg("docMsg","Enter the client name first.",false);return;}
    var all={};try{all=JSON.parse(localStorage.getItem("sp-doc-clients")||"{}");}catch(e){}
    all[name]={to:name,toSub:$("docToSub").value};localStorage.setItem("sp-doc-clients",JSON.stringify(all));docClientsRefresh();msg("docMsg","Saved client “"+name+"”.",true);});
  on($("docClients"),"change",function(){var all={};try{all=JSON.parse(localStorage.getItem("sp-doc-clients")||"{}");}catch(e){}
    var c=all[$("docClients").value];if(!c)return;$("docTo").value=c.to;$("docToSub").value=c.toSub;docRender();});
  on($("docJson"),"click",function(){var s=docState();s.items=s.calc.items;delete s.calc;stageBlob(new Blob([JSON.stringify(s,null,2)],{type:"application/json"}),"document-draft.json");});
  on($("docRestore"),"change",function(){var f=$("docRestore").files&&$("docRestore").files[0];if(!f)return;var r=new FileReader();r.onload=function(){docLoadDraft(r.result);docRender();msg("docMsg","Draft restored.",true);};r.readAsText(f);});
  on($("docPrint"),"click",function(){document.body.classList.add("sp-printing");window.print();setTimeout(function(){document.body.classList.remove("sp-printing");},600);});
  on($("docPdf"),"click",exportDocPdf);
  docRender();
}

function exportDocPdf(){
  if(typeof PDFLib==="undefined"){msg("docMsg","The PDF engine (pdf-lib) did not load — reload the page.",false);return;}
  msg("docMsg","Building the PDF…",true);
  var s=docState(),calc=s.calc,sym=s.cur[1],loc=s.cur[2],m=DOC_LABELS[s.mode];
  function money(v){return docMoney(sym,loc,v);}
  function safe(t){t=String(t==null?"":t);return typeof pdfSafeText==="function"?pdfSafeText(t):t.replace(/[^\x20-\x7E]/g,"?");}
  var rgb=PDFLib.rgb,doc=PDFLib.PDFDocument.create();
  Promise.resolve(doc).then(function(pdf){
    var page=pdf.addPage([595.28,841.89]);
    return pdf.embedFont(PDFLib.StandardFonts.Helvetica).then(function(f){return pdf.embedFont(PDFLib.StandardFonts.HelveticaBold).then(function(fb){return {pdf:pdf,page:page,f:f,fb:fb};});});
  }).then(function(x){
    var pdf=x.pdf,page=x.page,cover=x.page,f=x.f,fb=x.fb,W=595.28,H=841.89,M=48,y=H-64;
    var accent=hexToRgb(s.accent);
    function text(str,xx,yy,o){page.drawText(safe(str),Object.assign({x:xx,y:yy,size:11,font:f,color:rgb(0.12,0.09,0.06)},o||{}));}
    if(s.template==="bold"){page.drawRectangle({x:0,y:H-78,width:W,height:78,color:rgb(0.11,0.08,0.05)});text(m[0],M,H-50,{font:fb,size:22,color:rgb(1,1,1)});}
    else{page.drawRectangle({x:0,y:H-14,width:W,height:14,color:rgb(accent[0],accent[1],accent[2])});text(m[0],M,y,{font:fb,size:22,color:rgb(accent[0],accent[1],accent[2])});y-=16;}
    y=s.template==="bold"?H-110:y;
    text(m[1]+" "+s.no,M,y,{size:10,color:rgb(0.45,0.38,0.28)});y-=26;
    text(s.from,M,y,{font:fb,size:12});text("BILL TO",W-M-180,y,{size:9,color:rgb(0.45,0.38,0.28)});y-=14;
    text(s.fromSub,M,y,{size:9,color:rgb(0.45,0.38,0.28)});text(s.to,W-M-180,y,{font:fb,size:11});y-=13;
    text(s.toSub,W-M-180,y,{size:9,color:rgb(0.45,0.38,0.28)});y-=22;
    text("Date: "+s.date+"    "+m[2]+": "+s.due,M,y,{size:10});y-=24;
    if(s.status)text(s.status,W-M-110,H-150,{font:fb,size:18,color:s.status==="PAID"?rgb(0.08,0.45,0.24):rgb(0.7,0.15,0.12)});
    var cols=[M,300,360,420,480];["Description","Qty","Price","Disc","Amount"].forEach(function(h,i){text(h,cols[i],y,{font:fb,size:9,color:rgb(0.45,0.38,0.28)});});
    y-=6;page.drawLine({start:{x:M,y:y},end:{x:W-M,y:y},thickness:1,color:rgb(0.85,0.8,0.7)});y-=16;
    calc.items.forEach(function(it){
      if(y<120){page=pdf.addPage([W,H]);y=H-64;}
      text(String(it.desc||"").slice(0,48),cols[0],y,{size:10});text(String(it.qty),cols[1],y,{size:10});
      text(money(it.price),cols[2],y,{size:10});text(it.disc?it.disc+"%":"-",cols[3],y,{size:10});text(money(it.amount),cols[4],y,{size:10});y-=16;});
    y-=8;page.drawLine({start:{x:360,y:y},end:{x:W-M,y:y},thickness:0.5,color:rgb(0.85,0.8,0.7)});y-=16;
    function tot(label,value,bold){text(label,360,y,{font:bold?fb:f,size:bold?12:10});text(value,470,y,{font:bold?fb:f,size:bold?12:10});y-=15;}
    tot("Subtotal",money(calc.sub));if(calc.disc)tot("Discount","-"+money(calc.disc));
    if(calc.split){tot(s.taxName+" "+(calc.taxPct/2)+"%",money(calc.tax/2));tot(s.taxName+" "+(calc.taxPct/2)+"%",money(calc.tax/2));}
    else if(calc.tax)tot(s.taxName+" "+calc.taxPct+"%",money(calc.tax));
    if(calc.ship)tot("Shipping",money(calc.ship));tot("TOTAL",money(calc.total),true);y-=10;
    var jobs=[];
    if($("docLogo")&&$("docLogo")._url)jobs.push(fetch($("docLogo")._url).then(function(r){return r.arrayBuffer();}).then(function(ab){
      var emb=/png/i.test($("docLogo").files&&$("docLogo").files[0]?$("docLogo").files[0].type:"" )?pdf.embedPng(ab):pdf.embedJpg(ab);return emb;}).then(function(img){cover.drawImage(img,{x:W-M-120,y:H-150,width:110,height:110*(img.height/img.width)});}).catch(function(){}));
    if($("docSig")&&$("docSig")._drawn)jobs.push(fetch($("docSig").toDataURL("image/png")).then(function(r){return r.arrayBuffer();}).then(function(ab){return pdf.embedPng(ab);}).then(function(img){page.drawImage(img,{x:W-M-150,y:Math.max(70,y-30),width:120,height:40});text("Authorised signature",W-M-150,Math.max(58,y-44),{size:8,color:rgb(0.45,0.38,0.28)});}).catch(function(){}));
    if(s.pay){var qcv=document.createElement("canvas");qcv.width=240;qcv.height=240;if(qrDrawCanvas(qcv,s.pay,"#1d150c","#ffffff")){
      jobs.push(fetch(qcv.toDataURL("image/png")).then(function(r){return r.arrayBuffer();}).then(function(ab){return pdf.embedPng(ab);}).then(function(img){page.drawImage(img,{x:M,y:Math.max(60,y-40),width:72,height:72});}));}}
    return Promise.all(jobs).then(function(){text(s.note,M,52,{size:9,color:rgb(0.45,0.38,0.28)});
      pdf.setTitle(safe(m[0]+" "+s.no));pdf.setCreator("Stackpile Document Studio");return pdf.save();});
  }).then(function(bytes){
    var checked=typeof verifyPdfBytes==="function"?verifyPdfBytes(bytes):bytes;
    var u=checked instanceof Uint8Array?checked:new Uint8Array(checked);
    var head=String.fromCharCode(u[0],u[1],u[2],u[3],u[4]);
    if(head!=="%PDF-"){msg("docMsg","The PDF failed verification — nothing was saved.",false);return;}
    stageBlob(new Blob([u],{type:"application/pdf"}),s.no.replace(/[^A-Za-z0-9-]+/g,"-")+".pdf");
    msg("docMsg","PDF ready ("+fmtBytes(u.length)+", verified %PDF header) — tap the Download button.",true);
  }).catch(function(e){msg("docMsg","PDF export failed: "+(e.message||e),false);});
}
function hexToRgb(hex){var n=parseInt(String(hex).replace("#",""),16);if(isNaN(n))return [0.05,0.48,0.37];return [((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255];}
addHandler("invoicestudio",initDocStudio);

/* ================================================= 4. DESIGN / CSS / SVG */

function cssBox(id,code){var el=$(id);if(el)el.textContent=code;return code;}
function copyBar(id,getCode,fileName){
  return '<div class="sp-bar"><pre class="sp-code" id="'+id+'" style="flex:1 1 100%"></pre></div>'
    +'<div class="sp-bar">'+btn("act","copy"+id,"Copy CSS")+(fileName?btn("act2","dl"+id,"Download"):"")+"</div>";
}
function bindCopy(id,getCode){on($("copy"+id),"click",function(){copyText(getCode(),"CSS copied.");});}

function previewCard(stageId,inner){return '<div class="sp-card" id="'+stageId+'" style="min-height:180px;display:flex;align-items:center;justify-content:center">'+inner+"</div>";}

var DESIGN={
"shadow-gen":{
  html:'<div class="sp-studio"><div class="sp-split"><div>'
    +'<div class="sp-presets" id="shPresets"></div><div class="sp-grid" style="margin-top:10px">'
    +slider("dshX","X offset",-60,60,1,0,"px")+slider("dshY","Y offset",-60,60,1,18,"px")
    +slider("dshBlur","Blur",0,120,1,40,"px")+slider("dshSpread","Spread",-40,60,1,0,"px")
    +slider("dshOp","Opacity",0,100,1,18,"%")
    +'<div><label class="f" for="dshColor">Colour</label><input type="color" id="dshColor" value="#26190e"></div>'
    +'</div><label class="sp-check"><input type="checkbox" id="dshInset"> Inset</label>'
    +'<h4>Layers</h4><div class="sp-note" id="dshLayers"></div>'
    +copyBar("dshOut")+'</div><div>'+previewCard("dshStage",'<div id="dshBox" style="width:200px;height:130px;border-radius:18px;background:var(--panel);display:flex;align-items:center;justify-content:center;font-weight:800">Card</div>')
    +'<div class="sp-bar" style="margin-top:8px"><span class="sp-note">Stage</span><span class="sp-presets"><button type="button" id="dshLight" class="on">Light</button><button type="button" id="dshDark">Dark</button></span></div></div></div></div>',
  init:function(){
    var layers=[{on:true}];
    var PRESETS=[["Soft card",{x:0,y:12,b:32,s:0,op:12}],["Elevation",{x:0,y:4,b:8,s:-2,op:30}],["Neon",{x:0,y:0,b:28,s:2,op:70}],["Hard",{x:8,y:8,b:0,s:0,op:90}]];
    $("shPresets").innerHTML=PRESETS.map(function(p,i){return '<button type="button" data-shp="'+i+'">'+p[0]+"</button>";}).join("");
    function rgba(){var h=($("dshColor").value||"#26190e").slice(1),n=parseInt(h,16);return "rgba("+((n>>16)&255)+","+((n>>8)&255)+","+(n&255)+","+(($("dshOp").value||18)/100)+")";}
    function css(){var inset=$("dshInset").checked?"inset ":"";return inset+$("dshX").value+"px "+$("dshY").value+"px "+$("dshBlur").value+"px "+$("dshSpread").value+"px "+rgba();}
    function render(){var c=css();$("dshBox").style.boxShadow=c;cssBox("dshOut","box-shadow: "+c+";\n\n/* with a hairline base layer */\nbox-shadow: 0 1px 2px rgba(38,25,14,.06), "+c+";");}
    ["dshX","dshY","dshBlur","dshSpread","dshOp"].forEach(function(id){bindSlider(id,render);});
    on($("dshColor"),"input",render);on($("dshInset"),"change",render);
    on($("shPresets"),"click",function(e){var b=e.target.closest("[data-shp]");if(!b)return;var p=PRESETS[+b.getAttribute("data-shp")][1];
      ["dshX","dshY","dshBlur","dshSpread","dshOp"].forEach(function(id,i){var el=$(id);el.value=[p.x,p.y,p.b,p.s,p.op][i];el.dispatchEvent(new Event("input"));});});
    on($("dshLight"),"click",function(){$("dshStage").style.background="var(--panel)";$("dshBox").style.background="#fff";});
    on($("dshDark"),"click",function(){$("dshStage").style.background="#1d150c";$("dshBox").style.background="#2a2118";$("dshBox").style.color="#f5ecdd";});
    bindCopy("dshOut",function(){return $("dshOut").textContent;});render();
  }
},
"glass-css":{
  html:'<div class="sp-studio"><div class="sp-split"><div><div class="sp-grid">'
    +slider("dglBlur","Blur",0,40,1,16,"px")+slider("dglOp","Transparency",0,80,1,22,"%")
    +slider("dglSat","Saturation",0,300,5,180,"%")+slider("dglBorder","Border opacity",0,100,1,35,"%")
    +'<div><label class="f" for="dglTint">Tint</label><input type="color" id="dglTint" value="#ffffff"></div></div>'
    +copyBar("dglOut")+'</div><div id="dglStage" style="border-radius:18px;min-height:280px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#f2517c,#ffcf4d 45%,#0e7a5f 75%,#4f8ef7)">'
    +'<div id="dglCard" style="width:240px;padding:22px;border-radius:20px"><b style="font-size:1.15rem">Glass card</b><p style="margin:6px 0 0;font-size:.88rem">Frosted over a vivid backdrop — the blur only shows where there is colour behind it.</p></div></div></div></div>',
  init:function(){
    function render(){var tint=($("dglTint").value||"#ffffff"),n=parseInt(tint.slice(1),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;
      var op=($("dglOp").value/100),blur=$("dglBlur").value,sat=$("dglSat").value,bo=$("dglBorder").value/100;
      var card=$("dglCard");card.style.background="rgba("+r+","+g+","+b+","+op+")";
      card.style.backdropFilter="blur("+blur+"px) saturate("+sat+"%)";card.style.webkitBackdropFilter=card.style.backdropFilter;
      card.style.border="1px solid rgba("+r+","+g+","+b+","+Math.min(1,bo)+")";card.style.boxShadow="0 8px 32px rgba(0,0,0,.18)";card.style.color=op>0.55?"#1d150c":"#fff";
      cssBox("dglOut",[".glass {","  background: rgba("+r+", "+g+", "+b+", "+op+");","  backdrop-filter: blur("+blur+"px) saturate("+sat+"%);","  -webkit-backdrop-filter: blur("+blur+"px) saturate("+sat+"%);","  border: 1px solid rgba("+r+", "+g+", "+b+", "+Math.min(1,bo)+");","  border-radius: 20px;","  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18);","}"].join("\n"));}
    ["dglBlur","dglOp","dglSat","dglBorder"].forEach(function(id){bindSlider(id,render);});on($("dglTint"),"input",render);
    bindCopy("dglOut",function(){return $("dglOut").textContent;});render();
  }
},
"neumorphism":{
  html:'<div class="sp-studio"><div class="sp-split"><div><div class="sp-grid">'
    +'<div><label class="f" for="dnmColor">Base colour</label><input type="color" id="dnmColor" value="#e4ddd0"></div>'
    +slider("dnmAngle","Light angle",0,359,1,315,"°")+slider("dnmDist","Distance",2,30,1,9,"px")
    +slider("dnmBlur","Blur",0,80,1,20,"px")+slider("dnmInt","Intensity",4,60,1,26,"")
    +'<div><label class="f" for="dnmShape">Shape</label><select id="dnmShape"><option>Flat</option><option>Concave</option><option>Convex</option><option>Pressed</option></select></div>'
    +slider("dnmRad","Radius",0,80,1,22,"px")+"</div>"+copyBar("dnmOut")+"</div>"
    +'<div id="dnmStage" style="border-radius:18px;min-height:260px;display:flex;align-items:center;justify-content:center"><div id="dnmBox" style="width:180px;height:180px;display:flex;align-items:center;justify-content:center;font-weight:800">Soft UI</div></div></div></div>',
  init:function(){
    function shade(hex,amt){var n=parseInt(hex.slice(1),16),r=clamp(((n>>16)&255)+amt,0,255),g=clamp(((n>>8)&255)+amt,0,255),b=clamp((n&255)+amt,0,255);return "rgb("+r+","+g+","+b+")";}
    function render(){var col=$("dnmColor").value,ang=$("dnmAngle").value*Math.PI/180,dist=+$("dnmDist").value,blur=+$("dnmBlur").value,inten=+$("dnmInt").value,rad=+$("dnmRad").value;
      var dx=Math.round(Math.cos(ang)*dist),dy=Math.round(Math.sin(ang)*dist);
      var dark=shade(col,-inten),light=shade(col,inten);
      var shadow=dx+"px "+dy+"px "+blur+"px "+dark+", "+(-dx)+"px "+(-dy)+"px "+blur+"px "+light;
      var shape=$("dnmShape").value,bg=col,inset="";
      if(shape==="Pressed")inset="inset ";
      else if(shape==="Concave")bg="linear-gradient("+(+ $("dnmAngle").value+180)+"deg, "+shade(col,-12)+", "+shade(col,12)+")";
      else if(shape==="Convex")bg="linear-gradient("+$("dnmAngle").value+"deg, "+shade(col,14)+", "+shade(col,-14)+")";
      var box=$("dnmBox");box.style.background=bg;box.style.boxShadow=inset+shadow;box.style.borderRadius=rad+"px";box.style.color=shade(col,-70);
      $("dnmStage").style.background=col;
      cssBox("dnmOut",".neu {\n  background: "+(bg.indexOf("gradient")<0?col:bg)+";\n  border-radius: "+rad+"px;\n  box-shadow: "+inset+shadow+";\n}\n\n/* Only reads correctly on a "+col+" surface. */");}
    ["dnmAngle","dnmDist","dnmBlur","dnmInt","dnmRad"].forEach(function(id){bindSlider(id,render);});
    on($("dnmColor"),"input",render);on($("dnmShape"),"change",render);
    bindCopy("dnmOut",function(){return $("dnmOut").textContent;});render();
  }
},
"neobrutalism":{
  html:'<div class="sp-studio"><div class="sp-split"><div><div class="sp-grid">'
    +'<div><label class="f" for="dnbColor">Accent</label><input type="color" id="dnbColor" value="#f2517c"></div>'
    +slider("dnbOff","Shadow offset",2,14,1,6,"px")+slider("dnbBorder","Border",1,6,1,3,"px")
    +slider("dnbRad","Radius",0,40,1,16,"px")+"</div>"+copyBar("dnbOut")+"</div>"
    +'<div class="sp-card" style="min-height:240px;display:flex;align-items:center;justify-content:center" id="dnbStage"></div></div></div>',
  init:function(){
    function render(){var col=$("dnbColor").value,off=+$("dnbOff").value,bw=+$("dnbBorder").value,rad=+$("dnbRad").value,ink="#26190e";
      $("dnbStage").innerHTML='<div id="dnbCard" style="background:#fffdf7;color:#26190e;border:'+bw+'px solid '+ink+';border-radius:'+rad+'px;box-shadow:'+off+'px '+off+'px 0 '+ink+';padding:20px;max-width:280px"><b style="font-size:1.1rem">Hard shadow, no blur</b><p style="margin:6px 0 12px;font-size:.9rem">Press the button — the shadow shrinks instead of fading.</p><button type="button" id="dnbBtn" style="background:'+col+';color:#fff;border:'+bw+'px solid '+ink+';border-radius:999px;padding:9px 20px;font-weight:800;box-shadow:4px 4px 0 '+ink+';cursor:pointer">Press me</button></div>';
      var btn2=$("dnbBtn");btn2.addEventListener("mousedown",function(){btn2.style.transform="translate(3px,3px)";btn2.style.boxShadow="1px 1px 0 "+ink;});
      btn2.addEventListener("mouseup",function(){btn2.style.transform="";btn2.style.boxShadow="4px 4px 0 "+ink;});
      cssBox("dnbOut",[".nb-card { background:#fffdf7; border:"+bw+"px solid "+ink+"; border-radius:"+rad+"px; box-shadow:"+off+"px "+off+"px 0 "+ink+"; padding:20px; }",
        ".nb-btn { background:"+col+"; color:#fff; border:"+bw+"px solid "+ink+"; border-radius:999px; padding:9px 20px; font-weight:800; box-shadow:4px 4px 0 "+ink+"; cursor:pointer; }",
        ".nb-btn:active { transform:translate(3px,3px); box-shadow:1px 1px 0 "+ink+"; }"].join("\n"));}
    ["dnbOff","dnbBorder","dnbRad"].forEach(function(id){bindSlider(id,render);});on($("dnbColor"),"input",render);
    bindCopy("dnbOut",function(){return $("dnbOut").textContent;});render();
  }
},
"radius-gen":{
  html:'<div class="sp-studio"><div class="sp-split"><div>'
    +'<div class="sp-tabs"><button type="button" class="sp-tab on" id="dr4">4 corners</button><button type="button" class="sp-tab" id="dr8">8-point blob</button></div>'
    +'<div class="sp-grid" id="drGrid4">'+slider("drTL","Top left",0,160,1,28,"")+slider("drTR","Top right",0,160,1,28,"")+slider("drBR","Bottom right",0,160,1,72,"")+slider("drBL","Bottom left",0,160,1,28,"")+"</div>"
    +'<div class="sp-grid" id="drGrid8" hidden>'+slider("drA","Top",0,100,1,40,"%")+slider("drB","Right",0,100,1,60,"%")+slider("drC","Bottom",0,100,1,50,"%")+slider("drD","Left",0,100,1,45,"%")+"</div>"
    +copyBar("drOut")+"</div>"
    +'<div class="sp-card" style="min-height:280px;display:flex;align-items:center;justify-content:center"><div id="drBox" style="width:220px;height:220px;background:linear-gradient(135deg,var(--accent),var(--teal,#0e7a5f))"></div></div></div></div>',
  init:function(){
    var mode=4;
    function render(){var br;if(mode===4)br=$("drTL").value+"px "+$("drTR").value+"px "+$("drBR").value+"px "+$("drBL").value+"px";
      else{var a=+$("drA").value,b=+$("drB").value,c=+$("drC").value,d=+$("drD").value;br=a+"% "+(100-a)+"% "+c+"% "+(100-c)+"% / "+d+"% "+b+"% "+(100-b)+"% "+(100-d)+"%";}
      $("drBox").style.borderRadius=br;cssBox("drOut","border-radius: "+br+";");}
    ["drTL","drTR","drBR","drBL","drA","drB","drC","drD"].forEach(function(id){bindSlider(id,render);});
    on($("dr4"),"click",function(){mode=4;$("drGrid4").hidden=false;$("drGrid8").hidden=true;$("dr4").classList.add("on");$("dr8").classList.remove("on");render();});
    on($("dr8"),"click",function(){mode=8;$("drGrid4").hidden=true;$("drGrid8").hidden=false;$("dr8").classList.add("on");$("dr4").classList.remove("on");render();});
    bindCopy("drOut",function(){return $("drOut").textContent;});render();
  }
},
"button-css":{
  html:'<div class="sp-studio"><div class="sp-split"><div>'
    +'<div class="sp-presets" id="dbtPresets"></div><div class="sp-grid" style="margin-top:10px">'
    +'<div><label class="f" for="dbtBg">Background</label><input type="color" id="dbtBg" value="#0e7a5f"></div>'
    +'<div><label class="f" for="dbtFg">Text</label><input type="color" id="dbtFg" value="#ffffff"></div>'
    +slider("dbtPx","Padding X",8,48,1,24,"px")+slider("dbtPy","Padding Y",4,28,1,12,"px")
    +slider("dbtRad","Radius",0,40,1,12,"px")+'<div><label class="f" for="dbtFont">Font size</label><input type="number" id="dbtFont" value="15" min="10" max="28"></div></div>'
    +'<label class="sp-check"><input type="checkbox" id="dbtHover"> Preview hover state</label>'+copyBar("dbtOut")+"</div>"
    +'<div class="sp-card" style="min-height:240px;display:flex;align-items:center;justify-content:center;background:var(--panel-2)"><button type="button" id="dbtBtn">Download report</button></div></div></div>',
  init:function(){
    var PRESETS=[["Primary",{bg:"#0e7a5f",fg:"#fff",rad:12}],["Ghost",{bg:"transparent",fg:"#0e7a5f",rad:12,border:"#0e7a5f"}],["Glass",{bg:"rgba(255,255,255,.25)",fg:"#1d150c",rad:16,blur:8}],
      ["Brutalist",{bg:"#ffcf4d",fg:"#26190e",rad:10,hard:true}],["Pill",{bg:"#f2517c",fg:"#fff",rad:999}],["Gradient",{bg:"linear-gradient(135deg,#f2517c,#ffcf4d)",fg:"#fff",rad:14}]];
    $("dbtPresets").innerHTML=PRESETS.map(function(p,i){return '<button type="button" data-dbt="'+i+'">'+p[0]+"</button>";}).join("");
    var cur={border:"transparent",blur:0,hard:false,grad:false};
    function render(){var bg=$("dbtBg").value,fg=$("dbtFg").value,rad=+$("dbtRad").value,px=+$("dbtPx").value,py=+$("dbtPy").value,fs=+$("dbtFont").value;
      var b=$("dbtBtn"),hover=$("dbtHover").checked;var bgCss=cur.grad?cur.bg:bg;
      b.style.cssText="padding:"+py+"px "+px+"px;background:"+(hover&&!cur.grad?"color-mix(in srgb,"+bg+" 85%, #fff)":bgCss)+";color:"+fg+";border-radius:"+rad+"px;font:700 "+fs+"px/1.2 Inter,sans-serif;cursor:pointer;border:2px solid "+(cur.border||"transparent")+";"
        +(cur.blur?"backdrop-filter:blur("+cur.blur+"px);":"")+(cur.hard?"box-shadow:4px 4px 0 #26190e;":"transition:filter .15s,transform .05s;");
      if(hover)b.style.transform=cur.hard?"translate(2px,2px)":"translateY(1px)";
      cssBox("dbtOut",[".btn {","  padding: "+py+"px "+px+"px;","  background: "+bgCss+";","  color: "+fg+";","  border: 2px solid "+(cur.border||"transparent")+";","  border-radius: "+rad+"px;","  font: 700 "+fs+"px/1.2 Inter, sans-serif;","  cursor: pointer;",
        cur.blur?"  backdrop-filter: blur("+cur.blur+"px);":"",cur.hard?"  box-shadow: 4px 4px 0 #26190e;":"  transition: filter .15s ease, transform .05s ease;","}",
        ".btn:hover { "+(cur.hard?"transform: translate(-1px,-1px); box-shadow: 5px 5px 0 #26190e;":"filter: brightness(1.08);")+" }",
        ".btn:active { transform: translateY(1px); }"].filter(Boolean).join("\n"));}
    ["dbtPx","dbtPy","dbtRad"].forEach(function(id){bindSlider(id,render);});
    ["dbtBg","dbtFg","dbtFont"].forEach(function(id){on($(id),"input",function(){cur.grad=false;render();});});
    on($("dbtHover"),"change",render);
    on($("dbtPresets"),"click",function(e){var b=e.target.closest("[data-dbt]");if(!b)return;var p=PRESETS[+b.getAttribute("data-dbt")][1];
      cur={border:p.border||"transparent",blur:p.blur||0,hard:!!p.hard,grad:/gradient/.test(p.bg),bg:p.bg};
      if(!cur.grad)$("dbtBg").value=p.bg;$("dbtFg").value=p.fg.slice(0,7)==="#"?p.fg:"#ffffff";$("dbtRad").value=Math.min(40,p.rad);render();});
    bindCopy("dbtOut",function(){return $("dbtOut").textContent;});render();
  }
},
"blob-css":{
  html:'<div class="sp-studio"><div class="sp-split"><div><div class="sp-grid">'
    +slider("dblPts","Complexity",3,9,1,6,"")+slider("dblCon","Contrast",10,90,1,45,"%")
    +'<div><label class="f" for="dblSeed">Seed</label><input type="number" id="dblSeed" value="7"></div>'
    +'<div><label class="f" for="dblFill">Fill</label><input type="color" id="dblFill" value="#0e7a5f"></div>'
    +'<div><label class="f" for="dblFill2">Gradient end</label><input type="color" id="dblFill2" value="#f2517c"></div></div>'
    +'<label class="sp-check"><input type="checkbox" id="dblGrad" checked> Gradient fill</label>'
    +'<div class="sp-bar">'+btn("act2","dblRand","Randomise")+btn("act","dblCopy","Copy SVG")+btn("act2","dblSvg","Download SVG")+btn("act2","dblPng","Download PNG")+"</div></div>"
    +'<div class="sp-card" style="min-height:300px;display:flex;align-items:center;justify-content:center"><div id="dblStage" style="width:min(300px,100%);aspect-ratio:1"></div></div></div></div>',
  init:function(){
    function rnd(seed){var s=seed%2147483647;if(s<=0)s+=2147483646;return function(){s=s*16807%2147483647;return (s-1)/2147483646;};}
    function blobPath(){var pts=+$("dblPts").value,con=(+$("dblCon").value)/100,rand=rnd(+$("dblSeed").value||1),cx=150,cy=150,R=112;
      var a=[];for(var i=0;i<pts;i++){var ang=i/pts*Math.PI*2,rad=R*(1-con/2+rand()*con);a.push([cx+Math.cos(ang)*rad,cy+Math.sin(ang)*rad]);}
      var d="M"+a[0][0].toFixed(1)+" "+a[0][1].toFixed(1);for(i=0;i<pts;i++){var p0=a[(i-1+pts)%pts],p1=a[i],p2=a[(i+1)%pts],p3=a[(i+2)%pts];
        var c1x=p1[0]+(p2[0]-p0[0])/6,c1y=p1[1]+(p2[1]-p0[1])/6,c2x=p2[0]-(p3[0]-p1[0])/6,c2y=p2[1]-(p3[1]-p1[1])/6;
        d+="C"+c1x.toFixed(1)+" "+c1y.toFixed(1)+" "+c2x.toFixed(1)+" "+c2y.toFixed(1)+" "+p2[0].toFixed(1)+" "+p2[1].toFixed(1);}return d+"Z";}
    function svg(){var grad=$("dblGrad").checked,f1=$("dblFill").value,f2=$("dblFill2").value;
      var fill=grad?"url(#g)":f1;var defs=grad?'<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+f1+'"/><stop offset="1" stop-color="'+f2+'"/></linearGradient></defs>':"";
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">'+defs+'<path d="'+blobPath()+'" fill="'+fill+'"/></svg>';}
    function render(){$("dblStage").innerHTML=svg();}
    ["dblPts","dblCon"].forEach(function(id){bindSlider(id,render);});
    ["dblSeed","dblFill","dblFill2"].forEach(function(id){on($(id),"input",render);});on($("dblGrad"),"change",render);
    on($("dblRand"),"click",function(){$("dblSeed").value=Math.floor(Math.random()*9999);render();});
    on($("dblCopy"),"click",function(){copyText(svg(),"SVG copied.");});
    on($("dblSvg"),"click",function(){stageBlob(new Blob([svg()],{type:"image/svg+xml"}),"blob.svg");});
    on($("dblPng"),"click",function(){var c=document.createElement("canvas");c.width=600;c.height=600;var g=c.getContext("2d");var im=new Image();
      im.onload=function(){g.drawImage(im,0,0,600,600);c.toBlob(function(b){if(b)stageBlob(b,"blob.png");},"image/png");};
      im.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg());});
    render();
  }
},
"type-scale":{
  html:'<div class="sp-studio"><div class="sp-split"><div><div class="sp-grid">'
    +slider("dtsBase","Base size",12,22,0.5,16,"px")
    +'<div><label class="f" for="dtsRatio">Ratio</label><select id="dtsRatio"><option value="1.125">1.125 minor second</option><option value="1.200">1.200 minor third</option><option value="1.250" selected>1.250 major third</option><option value="1.333">1.333 perfect fourth</option><option value="1.414">1.414 augmented fourth</option><option value="1.618">1.618 golden</option></select></div></div>'
    +copyBar("dtsOut")+"</div>"
    +'<div class="sp-card" id="dtsPrev" style="min-height:280px;overflow:auto"></div></div></div>',
  init:function(){
    var STEPS=[[5,"h1"],[4,"h2"],[3,"h3"],[2,"h4"],[1,"h5"],[0,"body"],[-1,"small"]];
    function render(){var base=+$("dtsBase").value,ratio=+$("dtsRatio").value;
      var vars=[":root {"];var html="";
      STEPS.forEach(function(s){var px=base*Math.pow(ratio,s[0]);vars.push("  --font-"+s[1]+": "+px.toFixed(2)+"px; /* "+(px/16).toFixed(3)+"rem */");
        html+='<div style="font-size:'+px.toFixed(2)+'px;line-height:1.25;font-weight:'+(s[0]>0?800:400)+';margin:2px 0"><b style="font-size:.62rem;color:var(--ink-2);font-weight:700;letter-spacing:.04em">'+s[1].toUpperCase()+" "+px.toFixed(1)+'px</b><br>'+(s[0]>2?"The quick brown fox":"The quick brown fox jumps over the lazy dog")+"</div>";});
      vars.push("}");$("dtsPrev").innerHTML=html;cssBox("dtsOut",vars.join("\n"));}
    bindSlider("dtsBase",render);on($("dtsRatio"),"change",render);
    bindCopy("dtsOut",function(){return $("dtsOut").textContent;});render();
  }
},
"palette-gen":{
  html:'<div class="sp-studio"><div class="sp-bar"><label class="f" for="dpalBase" style="margin:0">Base</label><input type="color" id="dpalBase" value="#0e7a5f" style="width:64px"><span class="sp-note">Tints, shades, complement, analogous and triadic — click a swatch to copy its hex.</span></div><div id="dpalOut"></div></div>',
  init:function(){
    function hsl(h,s,l){h=((h%360)+360)%360;s/=100;l/=100;var c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2,r=0,g=0,b=0;
      if(h<60){r=c;g=x;}else if(h<120){r=x;g=c;}else if(h<180){g=c;b=x;}else if(h<240){g=x;b=c;}else if(h<300){r=x;b=c;}else{r=c;b=x;}
      function p(v){return ("0"+Math.round((v+m)*255).toString(16)).slice(-2);}return "#"+p(r)+p(g)+p(b);}
    function render(){var n=parseInt($("dpalBase").value.slice(1),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;
      var rn=r/255,gn=g/255,bn=b/255,mx=Math.max(rn,gn,bn),mn=Math.min(rn,gn,bn),l=(mx+mn)/2,d=mx-mn,s=d?(l>0.5?d/(2-mx-mn):d/(mx+mn)):0,h=0;
      if(d){if(mx===rn)h=(gn-bn)/d%6;else if(mx===gn)h=(bn-rn)/d+2;else h=(rn-gn)/d+4;h*=60;if(h<0)h+=360;}
      var groups=[["Tints",[25,45,65,80].map(function(L){return hsl(h,s*100*(1-L/160),L);})],["Shades",[40,30,20,12].map(function(L){return hsl(h,s*100,L);})],
        ["Complement",[hsl(h+180,s*100,l*100)]],["Analogous",[hsl(h-30,s*100,l*100),hsl(h+30,s*100,l*100)]],["Triadic",[hsl(h+120,s*100,l*100),hsl(h+240,s*100,l*100)]]];
      $("dpalOut").innerHTML=groups.map(function(gr){return '<h4>'+gr[0]+'</h4><div class="sp-swatches">'+gr[1].map(function(c){
        var dark=parseInt(c.slice(1),16)>0x888888;return '<div class="sp-swatch" data-pal="'+c+'"><i style="background:'+c+'"></i><b style="color:'+(dark?"#1d150c":"#fff")+'">'+c+"</b></div>";}).join("")+"</div>";}).join("");}
    on($("dpalBase"),"input",render);
    on($("dpalOut"),"click",function(e){var sw=e.target.closest("[data-pal]");if(sw)copyText(sw.getAttribute("data-pal"),sw.getAttribute("data-pal")+" copied.");});
    render();
  }
},
"svg-optimizer":{
  html:'<div class="sp-studio"><div class="sp-drop" id="dsvgDrop"><b>Drop an .svg file, or paste markup below</b><div class="sp-bar" style="justify-content:center;margin-top:8px"><label class="act2" style="cursor:pointer">Choose SVG<input type="file" id="dsvgFile" accept="image/svg+xml,.svg" hidden></label></div></div>'
    +'<textarea id="dsvgIn" placeholder="<svg ...>...</svg>"></textarea>'
    +'<div class="sp-bar"><span class="sp-badge" id="dsvgSave">— no SVG yet</span><span class="sp"></span>'
    +'<span class="sp-presets"><button type="button" id="dsvgBg1" class="on">Checker</button><button type="button" id="dsvgBg2">Light</button><button type="button" id="dsvgBg3">Dark</button></span></div>'
    +'<div class="sp-split"><div><div class="sp-note">Original</div><div class="sp-card" id="dsvgBefore" style="min-height:200px;overflow:auto"></div></div>'
    +'<div><div class="sp-note">Optimised</div><div class="sp-card" id="dsvgAfter" style="min-height:200px;overflow:auto"></div></div></div>'
    +'<div class="sp-bar">'+btn("act","dsvgCopy","Copy optimised SVG")+btn("act2","dsvgDl","Download .svg")+btn("act2","dsvg1","PNG @1x")+btn("act2","dsvg2","PNG @2x")+btn("act2","dsvg4","PNG @4x")+"</div>"
    +'<div class="sp-msg" id="dsvgMsg"></div></div>',
  init:function(){
    var last={w:256,h:256,out:""};
    function optimise(src){
      var out=src.replace(/<!--[\s\S]*?-->/g,"").replace(/<\?xml[\s\S]*?\?>/g,"").replace(/<!DOCTYPE[^>]*>/gi,"");
      out=out.replace(/<metadata[\s\S]*?<\/metadata>/gi,"").replace(/<title[\s\S]*?<\/title>/gi,"").replace(/<desc[\s\S]*?<\/desc>/gi,"");
      out=out.replace(/\s+(xmlns:(xlink|sketch|inkscape|dc|cc|rdf|sodipodi)|inkscape:[a-z-]+|sodipodi:[a-z-]+|sketch:[a-z]+)="[^"]*"/gi," ");
      out=out.replace(/<g(\s[^>]*)?>\s*<\/g>/gi,"");
      out=out.replace(/\s{2,}/g," ").replace(/>\s+</g,"><").trim();
      out=out.replace(/(\d*\.\d{3,})/g,function(m){return String(Math.round(parseFloat(m)*100)/100);});
      return out;
    }
    function show(src){
      if(!/<svg[\s>]/i.test(src)){msg("dsvgMsg","That doesn't look like SVG markup.",false);return;}
      var out=optimise(src);last.out=out;
      var m=src.match(/viewBox="[^"]*?\s([\d.]+)\s+([\d.]+)\s*"/);last.w=m?Math.ceil(+m[1]):256;last.h=m?Math.ceil(+m[2]):256;
      $("dsvgBefore").innerHTML=src;$("dsvgAfter").innerHTML=out;
      var before=new Blob([src]).size,after=new Blob([out]).size,pct=before?Math.round((1-after/before)*100):0;
      $("dsvgSave").textContent=fmtBytes(before)+" → "+fmtBytes(after)+"  ("+(pct>=0?"−":"+")+Math.abs(pct)+"%)";
      msg("dsvgMsg","Stripped comments, metadata, editor namespaces and empty groups; collapsed whitespace and rounded decimals.",true);
    }
    var t;on($("dsvgIn"),"input",function(){clearTimeout(t);t=setTimeout(function(){if($("dsvgIn").value.trim())show($("dsvgIn").value);},180);});
    function take(f){var r=new FileReader();r.onload=function(){$("dsvgIn").value=r.result;show(String(r.result));};r.readAsText(f);}
    wireDrop($("dsvgDrop"),$("dsvgFile"),".svg,image/svg+xml",take);
    function bg(c){["dsvgBefore","dsvgAfter"].forEach(function(id){$(id).style.background=c;});}
    on($("dsvgBg1"),"click",function(){bg("repeating-conic-gradient(#ddd 0% 25%, #fff 0% 50%) 0 0/22px 22px");});
    on($("dsvgBg2"),"click",function(){bg("#fffdf7");});
    on($("dsvgBg3"),"click",function(){bg("#1d150c");});
    on($("dsvgCopy"),"click",function(){if(last.out)copyText(last.out,"Optimised SVG copied.");});
    on($("dsvgDl"),"click",function(){if(last.out)stageBlob(new Blob([last.out],{type:"image/svg+xml"}),"optimised.svg");});
    function png(scale){if(!last.out){msg("dsvgMsg","Nothing to export yet.",false);return;}var c=document.createElement("canvas");
      c.width=Math.max(1,last.w*scale);c.height=Math.max(1,last.h*scale);var im=new Image();
      im.onload=function(){c.getContext("2d").drawImage(im,0,0,c.width,c.height);c.toBlob(function(b){if(b)stageBlob(b,"optimised@"+scale+"x.png");},"image/png");};
      im.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(last.out);}
    on($("dsvg1"),"click",function(){png(1);});on($("dsvg2"),"click",function(){png(2);});on($("dsvg4"),"click",function(){png(4);});
    bg("repeating-conic-gradient(#ddd 0% 25%, #fff 0% 50%) 0 0/22px 22px");
    if(typeof activeTool!=="undefined"&&activeTool&&activeTool.sample){$("dsvgIn").value=activeTool.sample;show(activeTool.sample);}
  }
}
};

function mountDesign(id){
  var spec=DESIGN[id];if(!spec)return;
  var host=$("toolExtras");if(!host||host.querySelector(".sp-studio"))return;
  var wrap=document.createElement("div");wrap.innerHTML=spec.html;
  host.appendChild(wrap.firstChild);
  try{spec.init();}catch(e){if(typeof console!=="undefined")console.error("design studio "+id+" failed:",e);}
}

/* ======================================= 5. ARCHIVE BROWSER + FILE INSPECTOR */

var ZIP_HTML=''
+'<div class="sp-studio" id="spZip">'
+'<div class="sp-drop" id="zipDrop"><b>Drop a .zip archive</b><div class="sp-note">Read locally with JSZip — browsable folder tree, inline previews, nothing uploaded.</div>'
+'<div class="sp-bar" style="justify-content:center;margin-top:8px"><label class="act2" style="cursor:pointer">Choose ZIP<input type="file" id="zipFile" accept=".zip,application/zip" hidden></label></div></div>'
+'<div class="sp-kpis" id="zipInfo"></div>'
+'<div class="sp-bar"><input type="text" id="zipSearch" placeholder="Filter files…" style="flex:1"><span class="sp"></span>'+btn("act","zipAll","Extract everything")+"</div>"
+'<div class="sp-split"><div class="sp-tree" id="zipTree"><div class="sp-note" style="padding:12px">No archive loaded.</div></div>'
+'<div><div class="sp-bar"><b id="zipPrevName">Preview</b><span class="sp"></span>'+btn("act2","zipOne","Extract this file")+'</div><div id="zipPrev" class="sp-card" style="min-height:220px;overflow:auto"><span class="sp-note">Select a file in the tree.</span></div></div></div>'
+'<div class="sp-msg" id="zipMsg"></div></div>';

function initZipBrowser(){
  if($("spZip"))return;
  var host=$("toolExtras")||$("fileResult");if(!host)return;
  var wrap=document.createElement("div");wrap.innerHTML=ZIP_HTML;host.appendChild(wrap.firstChild);
  var state={zip:null,entries:[],current:null,name:"archive.zip"};
  function renderTree(){
    var q=($("zipSearch").value||"").toLowerCase();
    var rows=state.entries.filter(function(e){return !q||e.name.toLowerCase().indexOf(q)>=0;});
    var tree=$("zipTree");
    if(!rows.length){tree.innerHTML='<div class="sp-note" style="padding:12px">'+(state.zip?"Nothing matches.":"No archive loaded.")+"</div>";return;}
    tree.innerHTML=rows.map(function(e,i){var depth=e.name.split("/").length-1;
      return '<div class="row'+(state.current===e?' on"':'"')+' data-zi="'+i+'" style="padding-left:'+(10+depth*16)+'px"><span>'+(e.dir?"📁":"📄")+'</span><span class="nm">'+escH(e.name.split("/").pop()||e.name)+'</span><span class="sz">'+(e.dir?"—":fmtBytes(e.size))+"</span></div>";}).join("");
    tree._rows=rows;
  }
  function preview(e){
    state.current=e;$("zipPrevName").textContent=e.name;renderTree();
    var box=$("zipPrev");if(e.dir){box.innerHTML='<span class="sp-note">Folder.</span>';return;}
    var ext=(e.name.split(".").pop()||"").toLowerCase();
    box.innerHTML='<span class="sp-note">Loading preview…</span>';
    if(/^(png|jpe?g|gif|webp|bmp|svg)$/.test(ext)){
      e.entry.async("blob").then(function(b){var url=URL.createObjectURL(b);box.innerHTML='<img src="'+url+'" alt="" style="max-width:100%;border-radius:8px">';stopPush(function(){URL.revokeObjectURL(url);});});return;}
    if(/^(txt|md|json|csv|js|ts|css|html|xml|yml|yaml|log|py|sql|sh|ini|tsv)$/.test(ext)||e.size<200000){
      e.entry.async("string").then(function(t){var body=t.length>20000?t.slice(0,20000)+"\n…":t;
        if(ext==="json"){try{body=JSON.stringify(JSON.parse(t),null,2).slice(0,20000);}catch(err){}}
        box.innerHTML='<pre class="sp-code">'+escH(body)+"</pre>";}).catch(function(){box.innerHTML='<span class="sp-note">Binary file — use Extract to save it.</span>';});return;}
    box.innerHTML='<span class="sp-note">Binary file ('+fmtBytes(e.size)+") — use Extract to save it.</span>";
  }
  function load(file){
    if(typeof JSZip==="undefined"){msg("zipMsg","JSZip did not load — reload the page.",false);return;}
    msg("zipMsg","Reading "+file.name+"…",true);state.name=file.name;
    JSZip.loadAsync(file).then(function(zip){state.zip=zip;state.entries=[];state.current=null;
      zip.forEach(function(path,entry){state.entries.push({name:path,dir:entry.dir,size:entry._data?entry._data.uncompressedSize:0,comp:entry._data?entry._data.compressedSize:0,entry:entry});});
      state.entries.sort(function(a,b){return a.name<b.name?-1:1;});
      var files=state.entries.filter(function(e){return !e.dir;});
      var comp=files.reduce(function(s,e){return s+e.comp;},0),uncomp=files.reduce(function(s,e){return s+e.size;},0);
      $("zipInfo").innerHTML='<span class="sp-kpi"><b>'+escH(file.name)+'</b></span><span class="sp-kpi">'+files.length+' files</span><span class="sp-kpi">compressed '+fmtBytes(comp)+'</span><span class="sp-kpi">uncompressed '+fmtBytes(uncomp)+"</span>";
      renderTree();msg("zipMsg","Archive ready — click any file to preview it.",true);
    }).catch(function(e){msg("zipMsg","That file could not be read as a ZIP ("+(e.message||e)+").",false);});
  }
  wireDrop($("zipDrop"),$("zipFile"),".zip,application/zip",load);
  on($("zipSearch"),"input",renderTree);
  on($("zipTree"),"click",function(e){var row=e.target.closest("[data-zi]");if(!row)return;var entry=$("zipTree")._rows[+row.getAttribute("data-zi")];if(entry&&!entry.dir)preview(entry);});
  on($("zipOne"),"click",function(){if(!state.current){msg("zipMsg","Select a file first.",false);return;}
    state.current.entry.async("blob").then(function(b){stageBlob(b,state.current.name.split("/").pop()||"file");});});
  on($("zipAll"),"click",function(){if(!state.zip){msg("zipMsg","Load an archive first.",false);return;}
    msg("zipMsg","Re-packing every file…",true);
    state.zip.generateAsync({type:"blob"}).then(function(b){stageBlob(b,state.name.replace(/\.zip$/i,"")+"-extracted.zip");msg("zipMsg","All files packed — tap the Download button.",true);});});
  var queued=window.ST_HANDOFF_FILE;
  if(queued&&queued.blob){window.ST_HANDOFF_FILE=null;load(new File([queued.blob],queued.name||"archive.zip",{type:"application/zip"}));}
  var native=$("fileIn");
  if(native)native.addEventListener("change",function(){if(native.files&&native.files[0])load(native.files[0]);});
}
addHandler("zipbrowser",initZipBrowser);

var FILE_HTML=''
+'<div class="sp-studio" id="spFile"><div class="sp-drop" id="fiDrop"><b>Drop any file</b><div class="sp-note">Overview and magic bytes, a hex + ASCII viewer with search, and a text/JSON preview.</div>'
+'<div class="sp-bar" style="justify-content:center;margin-top:8px"><label class="act2" style="cursor:pointer">Choose file<input type="file" id="fiFile" hidden></label></div></div>'
+'<div class="sp-tabs"><button type="button" class="sp-tab on" data-fit="ov">Overview & magic bytes</button><button type="button" class="sp-tab" data-fit="hex">Hex & ASCII</button><button type="button" class="sp-tab" data-fit="text">Text / JSON</button></div>'
+'<div id="fiOv"></div>'
+'<div id="fiHex" hidden><div class="sp-bar"><label class="f" for="fiOff" style="margin:0">Offset</label><input type="number" id="fiOff" value="0" min="0" step="16" style="width:120px">'+btn("act2","fiPrev","◀")
+btn("act2","fiNext","▶")+'<input type="text" id="fiFind" placeholder="Search bytes or text" style="flex:1">'+btn("act2","fiFindBtn","Find")+'<span class="sp-note" id="fiFindNote"></span></div><pre class="sp-hex" id="fiHexOut"></pre></div>'
+'<div id="fiText" hidden><pre class="sp-code" id="fiTextOut"></pre></div>'
+'<div class="sp-msg" id="fiMsg"></div></div>';

var MAGIC=[["89504e47","PNG image"],["ffd8ff","JPEG image"],["47494638","GIF image"],["25504446","PDF document"],["504b0304","ZIP archive"],
  ["1f8b08","GZIP"],["424d","BMP image"],["49492a00","TIFF image"],["7f454c46","ELF binary"],["4d5a","Windows executable"],
  ["494433","MP3 audio"],["664c6143","FLAC audio"],["4f676753","Ogg media"],["1a45dfa3","Matroska / WebM"],["000001ba","MPEG program stream"],
  ["52494646","RIFF container (WAV / WebP / AVI)"],["3c3f786d","XML"],["7b","JSON object (probable)"],["efbbbf","UTF-8 with BOM"]];
function magicOf(bytes){var hex="";for(var i=0;i<Math.min(8,bytes.length);i++)hex+=hexByte(bytes[i]);
  for(var m=0;m<MAGIC.length;m++)if(hex.indexOf(MAGIC[m][0])===0)return MAGIC[m][1];return "No known signature — plain data or text";}

function initFileInspector(){
  if($("spFile"))return;
  var host=$("toolExtras")||$("fileResult");if(!host)return;
  var wrap=document.createElement("div");wrap.innerHTML=FILE_HTML;host.appendChild(wrap.firstChild);
  var state={bytes:null,name:"",off:0};
  function hexDump(from){
    var b=state.bytes;if(!b)return;from=clamp(from||0,0,Math.max(0,b.length-16));state.off=from;
    var end=Math.min(b.length,from+16*24),lines=[],find=($("fiFind").value||"").toLowerCase();
    for(var off=from;off<end;off+=16){var chunk=b.slice(off,Math.min(b.length,off+16));
      var hex=Array.prototype.map.call(chunk,function(x){return hexByte(x);}).join(" ");
      var asc=Array.prototype.map.call(chunk,function(x){return x>=32&&x<127?String.fromCharCode(x):"·";}).join("");
      var line=off.toString(16).padStart(8,"0")+"  "+hex.padEnd(47," ")+"  |"+asc+"|";
      lines.push(find?escH(line).replace(new RegExp(escH(find).replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"gi"),"<mark>$&</mark>"):escH(line));}
    $("fiHexOut").innerHTML=lines.join("\n")+(b.length>end?"\n… "+b.length.toLocaleString()+" bytes total":"");
    $("fiOff").value=from;
  }
  function overview(){var b=state.bytes,head="";for(var i=0;i<Math.min(8,b.length);i++)head+=hexByte(b[i])+" ";
    var text=new TextDecoder("utf-8",{fatal:false}).decode(b.slice(0,4000)),printable=0;
    for(i=0;i<Math.min(b.length,4000);i++)if(b[i]===9||b[i]===10||b[i]===13||(b[i]>=32&&b[i]<127))printable++;
    var ratio=b.length?printable/Math.min(b.length,4000):0;
    $("fiOv").innerHTML='<div class="sp-kpis"><span class="sp-kpi"><b>'+escH(state.name)+'</b></span><span class="sp-kpi">'+fmtBytes(b.length)+'</span>'
      +'<span class="sp-kpi">'+escH(magicOf(b))+'</span><span class="sp-kpi">'+(ratio>0.85?"looks like text":"looks like binary")+"</span></div>"
      +'<pre class="sp-code">First bytes: '+head.trim()+"\nSHA-256: computing…</pre>";
    crypto.subtle.digest("SHA-256",b.slice().buffer).then(function(h){var hex=Array.prototype.map.call(new Uint8Array(h),function(x){return hexByte(x);}).join("");
      var pre=$("fiOv").querySelector("pre");if(pre)pre.textContent=pre.textContent.replace("computing…",hex);});
    var pretty=text;if(/^\s*[\[{]/.test(text)){try{pretty=JSON.stringify(JSON.parse(new TextDecoder().decode(b)),null,2);}catch(e){}}
    $("fiTextOut").textContent=pretty.slice(0,30000)+(b.length>30000?"\n…":"");
  }
  function load(file){msg("fiMsg","Reading "+file.name+"…",true);state.name=file.name;
    file.arrayBuffer().then(function(ab){state.bytes=new Uint8Array(ab);state.off=0;overview();hexDump(0);
      msg("fiMsg","Inspected "+fmtBytes(state.bytes.length)+" locally.",true);}).catch(function(e){msg("fiMsg","Could not read that file ("+(e.message||e)+").",false);});}
  wireDrop($("fiDrop"),$("fiFile"),"",load);
  on($("spFile"),"click",function(e){var tab=e.target.closest("[data-fit]");if(!tab)return;
    Array.prototype.forEach.call(tab.parentNode.children,function(c){c.classList.toggle("on",c===tab);});
    var which=tab.getAttribute("data-fit");$("fiOv").hidden=which!=="ov";$("fiHex").hidden=which!=="hex";$("fiText").hidden=which!=="text";});
  on($("fiPrev"),"click",function(){hexDump(state.off-16*24);});
  on($("fiNext"),"click",function(){hexDump(state.off+16*24);});
  on($("fiOff"),"change",function(){hexDump(parseInt($("fiOff").value,10)||0);});
  on($("fiFindBtn"),"click",function(){if(!state.bytes)return;var q=$("fiFind").value;if(!q){hexDump(state.off);return;}
    var needle=[];if(/^[0-9a-f\s]+$/i.test(q)&&q.replace(/\s/g,"").length>=2){q.replace(/\s/g,"").replace(/../g,function(p){needle.push(parseInt(p,16));});}
    else{for(var i=0;i<q.length;i++)needle.push(q.charCodeAt(i));}
    var b=state.bytes;outer:for(var off=state.off+1;off<b.length-needle.length;off++){for(var k=0;k<needle.length;k++)if(b[off+k]!==needle[k])continue outer;
      hexDump(off-off%16);$("fiFindNote").textContent="found at 0x"+off.toString(16);return;}$("fiFindNote").textContent="not found after this point";});
  var native=$("fileIn");if(native)native.addEventListener("change",function(){if(native.files&&native.files[0])load(native.files[0]);});
}
addHandler("fileinspector",initFileInspector);

/* ============================================================== registration */

var __booted=false;
function boot(){
  if(__booted)return;__booted=true;
  injectCss();

  insertTool({id:"audio-studio",cat:"Media",name:"Audio Studio",
    desc:"A full audio workbench: interactive waveform with draggable trim handles and a live playhead, real-time preview of volume, speed, fade-in/out, normalise and reverse, one-click silence trimming, undo/redo, and a verified 16-bit WAV export — plus a built-in sample so you can try it with nothing to upload.",
    widget:"audiostudio",noInput:true,sample:"",extras:AS_HTML});
  registerWidget("audiostudio");

  insertTool({id:"video-studio",cat:"Media",name:"Video Studio",
    desc:"A visual video workbench: play, frame-step and scrub with draggable trim handles, draw the crop directly on the picture (with 16:9, 9:16, 1:1, 4:5 and 4:3 presets), then export a trimmed, cropped and compressed WebM, a real GIF89a, or PNG snapshots and contact sheets. Includes a generated sample clip so it works with no upload.",
    widget:"videostudio",noInput:true,sample:"",extras:VS_HTML});
  registerWidget("videostudio");

  insertTool({id:"archive-browser",cat:"Files",name:"Archive Browser",
    desc:"Open a ZIP and browse it like a folder: a filterable file tree with compressed and uncompressed sizes, inline previews for text, JSON, CSV, code and images, and one-click extraction of a single file or the whole archive. Read locally with JSZip — nothing is uploaded.",
    widget:"zipbrowser",noInput:true,sample:""});
  registerWidget("zipbrowser");

  /* invoice-gen and receipt-gen become the visual document studio. The
     original text run() is kept (so nothing that calls it breaks) but the
     self-contained widget takes over the panel. */
  var docPatch={widget:"invoicestudio",noInput:true,hideTextUI:true,extras:DOC_HTML,
    desc:"A live WYSIWYG document studio: Invoice, Receipt, Quote or Purchase Order on paper as you type, three templates, accent colour, logo, twelve currencies, reorderable line items with per-line discounts, single or split tax, a payment QR code, a drawn signature and status stamps — saved automatically, exported as a verified vector PDF or printed."};
  if(upgradeTool("invoice-gen",docPatch))registerWidget("invoicestudio");
  upgradeTool("receipt-gen",{widget:"invoicestudio",noInput:true,hideTextUI:true,extras:DOC_HTML,
    desc:"The same visual document studio, opening in Receipt mode: a thermal-paper preview with store name, line items, tax and total, switchable to a full Invoice, Quote or Purchase Order — with PDF export and print."});

  upgradeTool("zip-extract",{widget:"zipbrowser",
    desc:"Open a ZIP and browse it like a folder: filterable tree, compressed versus uncompressed sizes, inline previews for text, JSON, CSV, code and images, and one-click extraction of any file or the whole archive. Read locally with JSZip."});
  upgradeTool("file-info",{widget:"fileinspector",
    desc:"A tabbed file inspector: overview with type detection from the real magic bytes plus a SHA-256 checksum, a hex and ASCII viewer with offset navigation and search, and a text/JSON preview. Everything is read locally."});
  registerWidget("fileinspector");

  /* Design tools keep their original inputs and run(); the live preview is
     mounted alongside them whenever the tool opens. */
  var designIds=["shadow-gen","glass-css","neumorphism","neobrutalism","radius-gen","button-css","blob-css","type-scale","palette-gen","svg-optimizer"];
  designIds.forEach(function(id){if(toolById(id)){/* marker only — presence checked at open time */}});

  /* selectTool wrapper: after the hub does its normal setup, attach the
     waveform upgrade on the audio tools and the live previews on the
     design tools. Guarded so it never throws into the hub's own flow. */
  if(typeof selectTool==="function"){
    var origSelect=selectTool;
    selectTool=function(id){
      var result=origSelect.apply(this,arguments);
      try{
        if(id==="audio-trim")mountMiniWave("trim");
        else if(id==="audio-volume")mountMiniWave("fade");
        else if(DESIGN[id])mountDesign(id);
      }catch(e){if(typeof console!=="undefined")console.error("studios-pro enhancement failed:",e);}
      return result;
    };
  }

  /* Re-render listings so the three new tools show up without a reload,
     mirroring the registry-refresh pattern already used in app-02. */
  try{
    ["statTools","statTools2","statTools3","statTools4","statTools5","mTools"].forEach(function(id){var el=$(id);if(el)el.textContent=TOOLS.length;});
    if(typeof renderToolList==="function")renderToolList();
    if(typeof renderChrome==="function")renderChrome();
    if(typeof CATVIEW!=="undefined"&&CATVIEW.cat&&typeof renderCatView==="function")renderCatView();
    /* Deep links are applied before this script loads; re-apply so a link
       straight to one of the new studios lands on it instead of Home. */
    if(typeof routeNeedsApply==="function"&&routeNeedsApply()&&typeof applyRoute==="function")applyRoute(true);
  }catch(e){}
}

/* Deferred scripts run at readyState "interactive", BEFORE later defer
     scripts (bundle-stubs.js registers 62 office/med tools after this file).
     Booting immediately called applyRoute(true) before those stubs existed,
     bouncing every bundle-tool deep link Home with the palette pre-filled.
     Wait for DOMContentLoaded: all deferred scripts have registered. */
  if(document.readyState==="complete")boot();
  else{document.addEventListener("DOMContentLoaded",boot);window.addEventListener("load",function(){boot();});}
})();

//# sourceMappingURL=studios-pro.js.map
