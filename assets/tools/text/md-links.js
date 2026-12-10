/* Stackpile tool: md-links (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("md-links",{id:"md-links",cat:"Text",name:"Markdown Link Extractor",desc:"Extract every Markdown link as text → URL, plus any bare URLs in the text.",sample:"See the [Snowflake docs](https://docs.snowflake.com) and [dbt](https://docs.getdbt.com/docs/introduction). Mirror: https://example.com/file",
 run:function(inp){var out=[];var re=/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,m;while((m=re.exec(inp))!==null)out.push(m[1]+" → "+m[2]);var bare=inp.replace(re,"").match(/https?:\/\/[^\s)]+/g)||[];bare.forEach(function(u){out.push("(bare) → "+u);});return out.length?out.length+" link(s):\n"+out.join("\n"):"No links found.";}});
