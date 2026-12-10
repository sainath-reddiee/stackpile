/* Stackpile tool: uuid7 (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("uuid7",{id:"uuid7",cat:"Developer",name:"UUID v7 Generator",desc:"Time-ordered UUIDs (RFC 9562 version 7) — sortable like ObjectIds, standard like UUIDs, the right default for new database keys. Paste one to read back its embedded millisecond timestamp.",sample:"",
 extras:'<div class="row"><div><label class="f" for="u7N">How many</label><input type="number" id="u7N" value="5"></div></div>',
 run:function(inp){var paste=inp.trim();var m=paste.match(/^([0-9a-f]{8})-([0-9a-f]{4})-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);if(m){var ms=parseInt(m[1]+m[2],16);return ["UUID v7: "+paste.toLowerCase(),"Embedded timestamp: "+new Date(ms).toISOString()+" ("+ms+" ms)"].join("\n");}
 var n=Math.min(100,Math.max(1,parseInt(($("u7N")&&$("u7N").value),10)||5));var out=[];
 for(var i=0;i<n;i++){var ms2=Date.now();var b=new Uint8Array(16);crypto.getRandomValues(b);b[0]=(ms2/Math.pow(2,40))&0xFF;b[1]=(ms2/Math.pow(2,32))&0xFF;b[2]=(ms2/Math.pow(2,24))&0xFF;b[3]=(ms2/Math.pow(2,16))&0xFF;b[4]=(ms2/Math.pow(2,8))&0xFF;b[5]=ms2&0xFF;b[6]=0x70|(b[6]&0x0F);b[8]=0x80|(b[8]&0x3F);var h=Array.from(b).map(function(x){return x.toString(16).padStart(2,"0");}).join("");out.push(h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20));}return out.join("\n");}});
