/* Stackpile tool: toml-json (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("toml-json",{id:"toml-json",cat:"Data & Formats",name:"TOML → JSON (Basic)",desc:"Convert everyday TOML config — tables, key = value pairs, strings, numbers, booleans, dates and arrays — to JSON: the subset most config files actually use. Multiline strings and inline tables are outside it, and the tool says so when it meets them.",
 sample:'title = "Nightly ETL"\n\n[server]\nhost = "localhost"\nport = 8080\nenabled = true\ntags = ["api", "etl"]',
 run:function(inp){
  if(/"""/.test(inp)||/'''/.test(inp))throw new Error("Multiline strings are outside this basic converter — flatten them to one line first.");
  var root={},cur=root;
  function setPath(obj,path,val){var o=obj;for(var i=0;i<path.length-1;i++){if(typeof o[path[i]]!=="object"||o[path[i]]===null)o[path[i]]={};o=o[path[i]];}o[path[path.length-1]]=val;}
  function getPath(path){var o=root;path.forEach(function(k){if(typeof o[k]!=="object"||o[k]===null||Array.isArray(o[k]))o[k]={};o=o[k];});return o;}
  function parseVal(v){v=v.trim();
   if(v[0]==='"'){try{return JSON.parse(v);}catch(e){throw new Error("Bad string value: "+v);}}
   if(v[0]==="'")return v.slice(1,-1);
   if(v[0]==="["){try{return JSON.parse(v.replace(/'/g,'"'));}catch(e){throw new Error("Bad array value: "+v);}}
   if(v==="true")return true;if(v==="false")return false;
   if(/^-?\d[\d_]*$/.test(v))return parseInt(v.replace(/_/g,""),10);
   if(/^-?\d[\d_]*\.\d+([eE][+-]?\d+)?$/.test(v)||/^-?\d[eE][+-]?\d+$/.test(v))return parseFloat(v.replace(/_/g,""));
   return v;}
  var lines=inp.split("\n"),pending="";
  lines.forEach(function(raw,ix){
   var line=raw.trim();
   if(pending){pending+=" "+line;if(line.indexOf("]")>=0){line=pending;pending="";}else return;}
   if(!line||line[0]==="#")return;
   var am=line.match(/^\[\[(.+)\]\]$/),tm=line.match(/^\[(.+)\]$/);
   if(am){var ap=am[1].split(".").map(function(x){return x.trim().replace(/^"|"$/g,"");});var parent=getPath(ap.slice(0,-1));var key=ap[ap.length-1];if(!Array.isArray(parent[key]))parent[key]=[];var obj={};parent[key].push(obj);cur=obj;return;}
   if(tm){cur=getPath(tm[1].split(".").map(function(x){return x.trim().replace(/^"|"$/g,"");}));return;}
   var eq=line.indexOf("=");if(eq<0)throw new Error("Line "+(ix+1)+" is not key = value: "+line);
   var kpath=line.slice(0,eq).trim().split(".").map(function(x){return x.trim().replace(/^"|"$/g,"");});
   var vraw=line.slice(eq+1).trim();
   if(vraw[0]==="["&&vraw.indexOf("]")<0){pending=line;return;}
   var hashIdx=-1,inD=false,inS=false;for(var ci=0;ci<vraw.length;ci++){var cc=vraw[ci];if(cc==='"'&&vraw[ci-1]!=="\\")inD=!inD;else if(cc==="'")inS=!inS;else if(cc==="#"&&!inD&&!inS){hashIdx=ci;break;}}
   if(hashIdx>=0)vraw=vraw.slice(0,hashIdx).trim();
   setPath(cur,kpath,parseVal(vraw));
  });
  if(pending)throw new Error("An array value never closed: "+pending);
  return JSON.stringify(root,null,2)+"\n\n-- Basic TOML only: tables, [[array tables]], dotted keys, strings, numbers, booleans, dates (kept as text) and arrays. Inline tables { } and multiline strings are not converted.";
 }});
