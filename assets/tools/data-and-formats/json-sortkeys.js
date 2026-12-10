/* Stackpile tool: json-sortkeys (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-sortkeys",{id:"json-sortkeys",cat:"Data & Formats",name:"JSON Sort Keys",desc:"Sort every object's keys alphabetically, recursively — stable diffs and canonical JSON for hashing and comparison.",sample:"{\"zebra\":1,\"apple\":{\"dog\":2,\"cat\":3},\"mango\":[{\"b\":1,\"a\":2}]}",
 run:function(inp){var o=JSON.parse(inp);function s(v){if(Array.isArray(v))return v.map(s);if(v&&typeof v==="object"){var r={};Object.keys(v).sort().forEach(function(k){r[k]=s(v[k]);});return r;}return v;}return JSON.stringify(s(o),null,2);}});
