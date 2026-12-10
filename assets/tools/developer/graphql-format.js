/* Stackpile tool: graphql-format (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("graphql-format",{id:"graphql-format",cat:"Developer",name:"GraphQL Formatter",desc:"Re-indent a GraphQL query, mutation or schema definition — braces opened onto their own structure, one field per line, arguments kept inline. A basic formatter for everyday queries; exotic fragments may need a quick manual tidy.",
 sample:"query GetUser($id: ID!) { user(id: $id) { id name email posts { title likes } } }",
 run:function(inp){
   var s=inp.trim();if(!s)throw new Error("Paste a GraphQL query or schema first.");
   var toks=s.match(/("(?:\\.|[^"\\])*"|"""[\s\S]*?"""|[{}()\[\]:,@$!|]|\.\.\.|-?\d+(?:\.\d+)?|[A-Za-z_][\w]*)/g);
   if(!toks||!toks.length)throw new Error("Nothing that looks like GraphQL in there.");
   var out=[],indent=0,par=0,prev="",lineStart=true;
   function nl(){out.push("\n"+new Array(indent+1).join("  "));lineStart=true;}
   toks.forEach(function(t){
     if(t==="{"){out.push(" {");indent++;nl();}
     else if(t==="}"){indent=Math.max(0,indent-1);nl();out.push("}");nl();}
     else if(t==="("){out.push("(");par++;prev=t;lineStart=false;}
     else if(t===")"){out.push(")");par=Math.max(0,par-1);prev=t;lineStart=false;}
     else if(t===","){out.push(par>0?", ":",");prev=t;lineStart=false;}
     else if(t===":"){out.push(": ");prev=t;lineStart=false;}
     else{
       var isWord=/^[A-Za-z_"-]/.test(t)||t==="...";
       if(!lineStart){
         if(par===0&&isWord&&(/^[A-Za-z_"-]/.test(prev)||prev===")"||prev==="}"||/^-?\d/.test(prev)))nl();
         else if(prev!==":"&&prev!=="("&&prev!=="$"&&prev!=="@"&&t!=="!")out.push(" ");
       }
       out.push(t);prev=t;lineStart=false;
     }
   });
   return out.join("").replace(/\n\s*\n+/g,"\n").trim();
 }});
