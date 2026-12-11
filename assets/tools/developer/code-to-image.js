/* Stackpile tool: code-to-image (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("code-to-image",{id:"code-to-image",cat:"Developer",name:"Code to Image",desc:"Turn a code snippet into a clean PNG for slides, docs and posts — monospace rendering with basic syntax colouring, on a dark or cream card. Rendered on a local canvas; download from the Download bar.",
 noInput:true,widget:"codeimg",
 extras:'<label class="f" for="ciCode">Code</label><textarea id="ciCode" spellcheck="false" style="min-height:150px">select customer_id, count(*) as orders\nfrom orders\ngroup by 1\norder by 2 desc;</textarea>'
 +'<div class="sf-row"><div><label class="f" for="ciTheme">Theme</label><select id="ciTheme"><option value="dark">Dark</option><option value="cream">Cream</option></select></div><div><label class="f" for="ciFont">Font size</label><select id="ciFont"><option>15</option><option selected>17</option><option>20</option></select></div><div><label class="check"><input type="checkbox" id="ciNums" checked> Line numbers</label></div></div>'
 +'<div class="actions"><button type="button" class="act" id="ciRender">Render image</button></div>'
 +'<div class="wbox"><canvas id="ciCanvas" width="880" height="300"></canvas></div>'});
