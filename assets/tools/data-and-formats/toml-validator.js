/* Stackpile tool: toml-validator (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("toml-validator",{id:"toml-validator",cat:"Data & Formats",name:"TOML Validator",desc:"Validate TOML configuration (pyproject.toml, Cargo.toml, dbt profiles) and see it as JSON: sections, key/value pairs, strings, numbers, booleans, dates, arrays and inline tables. Errors are reported with their line number. The parser covers everyday TOML; multi-line basic strings and dotted-key edge cases beyond that are reported rather than misread.",
 sample:"[tool.demo]\nname = \"nightly\"\nretries = 2\nactive = true\nports = [8000, 8001]",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some TOML first.");
   var root={},current=root;
   function setPath(base,path,val){
     var node=base;
     for(var i=0;i<path.length-1;i++){
       if(!node[path[i]]||typeof node[path[i]]!=="object")node[path[i]]={};
       node=node[path[i]];
     }
     node[path[path.length-1]]=val;
   }
   function parseValue(raw,lineNo){
     raw=raw.trim();
     if(raw.charAt(0)==='"'){
       if(raw.indexOf('"""')===0)throw new Error("Line "+lineNo+": multi-line strings are outside this validator's subset.");
       var m=raw.match(/^"((?:\\.|[^"\\])*)"\s*(#.*)?$/);
       if(!m)throw new Error("Line "+lineNo+": malformed string.");
       try{return JSON.parse('"'+m[1]+'"');}catch(e){return m[1];}
     }
     if(raw.charAt(0)==="'"){
       var m2=raw.match(/^'([^']*)'\s*(#.*)?$/);
       if(!m2)throw new Error("Line "+lineNo+": malformed literal string.");
       return m2[1];
     }
     if(raw.charAt(0)==="["){
       if(raw.charAt(raw.length-1)!=="]")throw new Error("Line "+lineNo+": array is not closed on this line (multi-line arrays are outside this subset).");
       var inner=raw.slice(1,-1).trim();
       if(!inner)return [];
       return splitTop(inner).map(function(x){return parseValue(x,lineNo);});
     }
     if(raw.charAt(0)==="{"){
       if(raw.charAt(raw.length-1)!=="}")throw new Error("Line "+lineNo+": inline table is not closed.");
       var obj={};
       var innerT=raw.slice(1,-1).trim();
       if(innerT)splitTop(innerT).forEach(function(pair){
         var eq=pair.indexOf("=");
         if(eq<0)throw new Error("Line "+lineNo+": bad inline table entry.");
         obj[pair.slice(0,eq).trim()]=parseValue(pair.slice(eq+1),lineNo);
       });
       return obj;
     }
     var bare=raw.replace(/\s*#.*$/,"").trim();
     if(bare==="true")return true;
     if(bare==="false")return false;
     if(/^-?\d+$/.test(bare.replace(/_/g,"")))return parseInt(bare.replace(/_/g,""),10);
     if(/^-?\d[\d_]*\.\d+([eE][+-]?\d+)?$/.test(bare)||/^-?\d+([eE][+-]?\d+)$/.test(bare.replace(/_/g,"")))return parseFloat(bare.replace(/_/g,""));
     if(/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})?)?$/.test(bare))return bare;
     if(/^\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(bare))return bare;
     throw new Error("Line "+lineNo+": unrecognised value '"+bare.slice(0,40)+"'.");
   }
   function splitTop(s){
     var parts=[],depth=0,cur="",inStr=false,q="";
     for(var i=0;i<s.length;i++){
       var c=s.charAt(i);
       if(inStr){cur+=c;if(c===q)inStr=false;continue;}
       if(c==='"'||c==="'"){inStr=true;q=c;cur+=c;continue;}
       if(c==="["||c==="{")depth++;
       if(c==="]"||c==="}")depth--;
       if(c===","&&depth===0){parts.push(cur);cur="";continue;}
       cur+=c;
     }
     if(cur.trim())parts.push(cur);
     return parts;
   }
   var lines=inp.replace(/\r\n?/g,"\n").split("\n");
   for(var li=0;li<lines.length;li++){
     var line=lines[li].trim();
     if(!line||line.charAt(0)==="#")continue;
     if(line.charAt(0)==="["){
       var isArrTable=line.indexOf("[[")===0;
       var close=line.indexOf(isArrTable?"]]":"]");
       if(close<0)throw new Error("Line "+(li+1)+": section header is not closed.");
       var path=line.slice(isArrTable?2:1,close).split(".").map(function(p){return p.trim().replace(/^["']|["']$/g,"");});
       if(path.some(function(p){return !p;}))throw new Error("Line "+(li+1)+": empty section name.");
       if(isArrTable){
         var parent=root;
         for(var pi=0;pi<path.length-1;pi++){if(!parent[path[pi]])parent[path[pi]]={};parent=parent[path[pi]];}
         var lastKey=path[path.length-1];
         if(!Array.isArray(parent[lastKey]))parent[lastKey]=[];
         var fresh={};parent[lastKey].push(fresh);
         current=fresh;
       }else{
         current=root;
         path.forEach(function(p){if(!current[p]||typeof current[p]!=="object"||Array.isArray(current[p]))current[p]={};current=current[p];});
       }
       continue;
     }
     var eqIdx=line.indexOf("=");
     if(eqIdx<0)throw new Error("Line "+(li+1)+": expected 'key = value'.");
     var keyPath=line.slice(0,eqIdx).split(".").map(function(p){return p.trim().replace(/^["']|["']$/g,"");});
     if(keyPath.some(function(p){return !p;}))throw new Error("Line "+(li+1)+": empty key.");
     setPath(current,keyPath,parseValue(line.slice(eqIdx+1),li+1));
   }
   return "✓ Valid TOML (everyday subset) — parsed structure:\n\n"+JSON.stringify(root,null,2);
 }});
