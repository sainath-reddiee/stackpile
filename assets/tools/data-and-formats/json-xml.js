/* Stackpile tool: json-xml (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-xml",{id:"json-xml",cat:"Data & Formats",name:"JSON → XML",desc:"Convert JSON to XML for legacy integrations, SOAP-adjacent payloads and config files.",
 sample:'{"order":{"id":1024,"total":249.5}}',
 run:function(inp){var obj=JSON.parse(inp);function x(tag,v){if(Array.isArray(v))return v.map(function(i){return x(tag,i);}).join("");if(v&&typeof v==="object")return "<"+tag+">"+Object.keys(v).map(function(k){return x(k,v[k]);}).join("")+"</"+tag+">";return "<"+tag+">"+String(v).replace(/&/g,"&amp;").replace(/</g,"&lt;")+"</"+tag+">";}var root=Object.keys(obj)[0];return '<?xml version="1.0" encoding="UTF-8"?>\n'+x(root,obj[root]);}});
