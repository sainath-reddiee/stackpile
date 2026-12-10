/* Stackpile tool: xml-xslt (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("xml-xslt",{id:"xml-xslt",cat:"Data & Formats",name:"XSLT Transformer",desc:"Apply an XSLT stylesheet to an XML document with the browser's built-in XSLT processor. Paste the XML, a line containing only ===, then the stylesheet — the same two-document convention as the XML Diff tool. Output is the transformed result (text, XML or HTML depending on the stylesheet's output method).",
 sample:"<catalog><book><title>Data Pipelines</title></book><book><title>SQL Basics</title></book></catalog>\n===\n<xsl:stylesheet version=\"1.0\" xmlns:xsl=\"http://www.w3.org/1999/XSL/Transform\"><xsl:output method=\"text\"/><xsl:template match=\"/\">Titles: <xsl:for-each select=\"//book\"><xsl:value-of select=\"title\"/>; </xsl:for-each></xsl:template></xsl:stylesheet>",
 run:function(inp){
   var parts=inp.split(/^\s*===\s*$/m);
   if(parts.length<2)throw new Error("Paste the XML, then a line with just ===, then the XSLT stylesheet.");
   if(typeof XSLTProcessor==="undefined")throw new Error("This browser has no built-in XSLT processor. Some recent versions of Chrome, Edge and Safari have removed it. Try Firefox, or an older browser build, for this tool.");
   var xmlDoc=new DOMParser().parseFromString(parts[0].trim(),"text/xml");
   if(xmlDoc.getElementsByTagName("parsererror").length)throw new Error("The XML side is not valid XML.");
   var xslDoc=new DOMParser().parseFromString(parts.slice(1).join("\n===\n").trim(),"text/xml");
   if(xslDoc.getElementsByTagName("parsererror").length)throw new Error("The stylesheet side is not valid XML.");
   var proc=new XSLTProcessor();
   try{proc.importStylesheet(xslDoc);}
   catch(e){throw new Error("The stylesheet was rejected: "+e.message);}
   var frag=proc.transformToFragment(xmlDoc,document);
   var holder=document.createElement("div");
   holder.appendChild(frag);
   var xmlOut=Array.prototype.map.call(holder.childNodes,function(nd){
     return nd.nodeType===1?new XMLSerializer().serializeToString(nd):(nd.nodeValue||"");
   }).join("");
   return xmlOut||holder.textContent||"";
 }});
