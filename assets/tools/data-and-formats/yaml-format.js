/* Stackpile tool: yaml-format (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("yaml-format",{id:"yaml-format",cat:"Data & Formats",name:"YAML Formatter & Validator",desc:"Validate and re-format simple YAML — flat and nested maps plus scalar lists — into clean 2-space YAML. Bad structure (a line with no key, broken indentation) is reported with its line number instead of silently mangled.",
 sample:"name: nightly_etl\nretries: 2\nowner:\n    team: data\n    active: true\ntags:\n  - etl\n  - nightly",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some YAML first.");
   function scalar(v){
     if(/^-?\d+$/.test(v))return parseInt(v,10);
     if(/^-?\d*\.\d+$/.test(v))return parseFloat(v);
     if(v==="true")return true; if(v==="false")return false;
     if(v==="null"||v==="~")return null;
     if((v.charAt(0)==='"'&&v.charAt(v.length-1)==='"')||(v.charAt(0)==="'"&&v.charAt(v.length-1)==="'"))return v.slice(1,-1);
     return v;
   }
   var root={},stack=[{ind:-1,box:root}],lines=inp.split("\n");
   for(var li=0;li<lines.length;li++){
     var raw=lines[li];
     if(!raw.trim()||raw.trim().indexOf("#")===0)continue;
     var ind=raw.match(/^\s*/)[0].length,txt=raw.trim();
     while(stack.length>1&&stack[stack.length-1].ind>=ind)stack.pop();
     var top=stack[stack.length-1];
     if(txt.indexOf("- ")===0||txt==="-"){
       if(!Array.isArray(top.box))throw new Error("Line "+(li+1)+": a list item appears where a map value was expected — check the indentation above it.");
       top.box.push(scalar(txt.slice(1).trim()));continue;
     }
     var mm=txt.match(/^([^:]+):\s*(.*)$/);
     if(!mm)throw new Error("Line "+(li+1)+": not a key: value line — \""+txt.slice(0,60)+"\"");
     if(Array.isArray(top.box))throw new Error("Line "+(li+1)+": a map key appears inside a list — this formatter covers maps plus scalar lists only.");
     var key=mm[1].trim(),val=mm[2].trim();
     if(/^[&*]/.test(val)||/\s[&*][A-Za-z0-9_-]+$/.test(val)||val==="|"||val===">"||/^[|>][+-]?\d*$/.test(val))
       throw new Error("Line "+(li+1)+": anchors, aliases and block scalars (| >) are beyond this formatter's subset — refusing to rewrite them as plain strings. Use the YAML → JSON tool for a full parse, or expand the anchor by hand.");
     if(val===""){
       var nxt=null;for(var lj=li+1;lj<lines.length;lj++){if(lines[lj].trim()&&lines[lj].trim().indexOf("#")!==0){nxt=lines[lj].trim();break;}}
       var child=(nxt&&(nxt.indexOf("- ")===0||nxt==="-"))?[]:{};
       top.box[key]=child;stack.push({ind:ind,box:child});
     }else top.box[key]=scalar(val);
   }
   function q(v){
     if(v===null)return "null";
     if(typeof v==="number"||typeof v==="boolean")return String(v);
     var s=String(v);
     if(s===""||/[:#\[\]{}&*!|>'"%@`]/.test(s)||/^\s|\s$/.test(s)||/^(true|false|null|~|-?\d+(\.\d+)?)$/i.test(s))return '"'+s.replace(/\\/g,"\\\\").replace(/"/g,'\\"')+'"';
     return s;
   }
   function emit(box,ind,out){
     var pad=new Array(ind+1).join(" ");
     if(Array.isArray(box)){box.forEach(function(v){out.push(pad+"- "+q(v));});return out;}
     Object.keys(box).forEach(function(k){
       var v=box[k];
       if(v!==null&&typeof v==="object"){out.push(pad+k+":");emit(v,ind+2,out);}
       else out.push(pad+k+": "+q(v));
     });
     return out;
   }
   return emit(root,0,[]).join("\n")+"\n\n# valid simple YAML: re-formatted with 2-space indentation. Subset covered: nested maps and scalar lists — anchors, multiline strings and lists of maps are beyond this formatter.";
 }});
