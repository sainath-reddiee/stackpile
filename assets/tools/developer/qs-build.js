/* Stackpile tool: qs-build (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("qs-build",{id:"qs-build",cat:"Developer",name:"Query String Builder",desc:"Turn key=value lines into an encoded query string — and a full URL if you give a base.",sample:"q=snowflake cost\npage=2\nfilter=a&b",
 extras:'<div class="row"><div><label class="f" for="qsbBase">Base URL (optional)</label><input type="text" id="qsbBase" placeholder="https://example.com/search"></div></div>',
 run:function(inp){var pairs=[];inp.split(/\n/).forEach(function(l){var i=l.indexOf("=");if(i>0)pairs.push(encodeURIComponent(l.slice(0,i).trim())+"="+encodeURIComponent(l.slice(i+1).trim()));});if(!pairs.length)throw new Error("Add key=value lines.");var qs=pairs.join("&");var base=($("qsbBase").value||"").trim();return base?base+(base.indexOf("?")>=0?"&":"?")+qs:"?"+qs;}});
