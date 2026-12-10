/* Stackpile tool: xml-xpath (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("xml-xpath",{id:"xml-xpath",cat:"Data & Formats",name:"XPath Tester & XML Text Extractor",desc:"Run an XPath expression against an XML document with the browser's own XPath engine and see the matched nodes, values or text — or tick the box to skip XPath and pull the document's full text content out instead. Namespaced documents may need the prefixes your document declares; an expression the engine rejects is reported as-is.",
 sample:"<catalog><book id=\"1\"><title>Data Pipelines</title><price>10</price></book><book id=\"2\"><title>SQL Basics</title><price>12</price></book></catalog>",
 extras:'<div class="row"><div><label class="f" for="xxPath">XPath expression</label><input type="text" id="xxPath" value="//book/title"></div></div><label class="check"><input type="checkbox" id="xxText"> Extract all text content instead of running XPath</label>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some XML first.");
   var doc=new DOMParser().parseFromString(inp.trim(),"text/xml");
   if(doc.getElementsByTagName("parsererror").length)throw new Error("That is not valid XML — check for unclosed tags or unescaped & characters.");
   if($("xxText")&&$("xxText").checked){
     return (doc.documentElement.textContent||"").replace(/\s+\n/g,"\n").trim();
   }
   var expr=(($("xxPath")&&$("xxPath").value)||"").trim();
   if(!expr)throw new Error("Enter an XPath expression (or tick the text-extraction box).");
   var result;
   try{result=document.evaluate(expr,doc,null,XPathResult.ANY_TYPE,null);}
   catch(e){throw new Error("The XPath engine rejected that expression: "+e.message);}
   var out=[];
   if(result.resultType===XPathResult.NUMBER_TYPE)return "Number result: "+result.numberValue;
   if(result.resultType===XPathResult.STRING_TYPE)return "String result: "+result.stringValue;
   if(result.resultType===XPathResult.BOOLEAN_TYPE)return "Boolean result: "+result.booleanValue;
   var node;
   while((node=result.iterateNext())){
     if(node.nodeType===2)out.push("@"+node.name+" = "+node.value);
     else if(node.nodeType===3)out.push(node.nodeValue);
     else if(node.nodeType===1)out.push(new XMLSerializer().serializeToString(node));
     else out.push(String(node.nodeValue||""));
   }
   if(!out.length)return "No matches for "+expr;
   return out.length+" match(es):\n\n"+out.join("\n");
 }});
