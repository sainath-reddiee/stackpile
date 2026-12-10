/* Stackpile tool: find-replace (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("find-replace",{id:"find-replace",cat:"Text",name:"Find & Replace",desc:"Replace every occurrence of one string with another across a whole document.",
 sample:"The warehouse is slow. The warehouse bills by the minute.",
 extras:'<div class="row"><div><label class="f" for="frFind">Find</label><input type="text" id="frFind" value="warehouse"></div><div><label class="f" for="frRep">Replace with</label><input type="text" id="frRep" value="Snowflake warehouse"></div></div>',
 run:function(inp){var f=($("frFind")&&$("frFind").value)||"";if(!f)throw new Error("Enter text to find.");var r=($("frRep")&&$("frRep").value)||"";var n=inp.split(f).length-1;return inp.split(f).join(r)+"\n\n-- "+n+" replacement(s)";}});
