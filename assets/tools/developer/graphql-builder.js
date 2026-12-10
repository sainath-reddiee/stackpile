/* Stackpile tool: graphql-builder (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("graphql-builder",{id:"graphql-builder",cat:"Developer",name:"GraphQL Query Builder",desc:"Build a GraphQL operation from an indented field list — two spaces per nesting level, one field per line, arguments in brackets kept as written. The structural companion to the GraphQL Formatter.",
 sample:"viewer\n  id\n  name\n  orders(first: 5)\n    id\n    total\n    lines\n      sku\n      qty",
 extras:'<div class="sf-row"><div><label class="f" for="gqOp">Operation</label><select id="gqOp"><option>query</option><option>mutation</option><option>subscription</option></select></div><div style="flex:1;min-width:160px"><label class="f" for="gqName">Operation name (optional)</label><input type="text" id="gqName" placeholder="e.g. ViewerOrders"></div></div>',
 run:function(inp){
   var lines=inp.split("\n").filter(function(l){return l.trim();});
   if(!lines.length)throw new Error("Write at least one field, indented two spaces per level.");
   var root={name:null,children:[]},stack=[root];
   lines.forEach(function(l){
     var indent=l.match(/^ */)[0].length;
     var level=Math.floor(indent/2);
     var node={name:l.trim(),children:[]};
     stack=stack.slice(0,level+1);
     stack[stack.length-1].children.push(node);
     stack.push(node);
   });
   function print(node,depth){
     var pad=new Array(depth+1).join("  ");
     if(!node.children.length)return [pad+node.name];
     var out=[pad+node.name+" {"];
     node.children.forEach(function(c){out=out.concat(print(c,depth+1));});
     out.push(pad+"}");
     return out;
   }
   var op=($("gqOp")&&$("gqOp").value)||"query";
   var nm=(($("gqName")&&$("gqName").value)||"").trim();
   var body=[];
   root.children.forEach(function(c){body=body.concat(print(c,1));});
   return op+(nm?" "+nm:"")+" {\n"+body.join("\n")+"\n}";
 }});
