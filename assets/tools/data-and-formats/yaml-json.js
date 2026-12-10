/* Stackpile tool: yaml-json (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("yaml-json",{id:"yaml-json",cat:"Data & Formats",name:"YAML → JSON",desc:"Convert simple YAML (flat maps, nested maps by indentation, and lists) to JSON — the reverse of JSON → YAML.",
 sample:"name: nightly_etl\nretries: 2\nowner:\n  team: data\n  active: true",
 run:function(inp){
   var root={},stack=[[-1,root]];
   inp.split("\n").forEach(function(line){
     if(!line.trim()||line.trim().indexOf("#")===0)return;
     var indent=line.match(/^\s*/)[0].length,txt=line.trim();
     while(stack.length&&stack[stack.length-1][0]>=indent)stack.pop();
     var parent=stack[stack.length-1][1];
     if(txt.indexOf("- ")===0){if(!Array.isArray(parent)){return;}parent.push(txt.slice(2));return;}
     var m=txt.match(/^([^:]+):\s*(.*)$/);if(!m)return;
     var key=m[1].trim(),val=m[2].trim();
     if(val===""){var child={};parent[key]=child;stack.push([indent,child]);}
     else{var v=val;if(/^-?\d+$/.test(v))v=parseInt(v,10);else if(/^-?\d*\.\d+$/.test(v))v=parseFloat(v);else if(v==="true")v=true;else if(v==="false")v=false;parent[key]=v;}
   });
   return JSON.stringify(root,null,2)+"\n\n-- simple YAML only: flat/nested maps and scalar values";
 }});
