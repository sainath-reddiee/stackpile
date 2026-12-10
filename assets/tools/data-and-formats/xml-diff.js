/* Stackpile tool: xml-diff (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("xml-diff",{id:"xml-diff",cat:"Data & Formats",name:"XML Diff",desc:"Compare two XML documents side by side: both are pretty-printed first (so formatting noise disappears), then a line diff shows exactly what was added, removed or changed. Paste document A, a line with just ===, then document B.",
 sample:"<catalog><book id=\"1\"><title>Data Pipelines</title><price>10</price></book></catalog>\n===\n<catalog><book id=\"1\"><title>Data Pipelines</title><price>12</price></book><book id=\"2\"><title>SQL Basics</title></book></catalog>",
 run:function(inp){
   var parts=inp.split(/^\s*===\s*$/m);
   if(parts.length<2)throw new Error("Paste TWO XML documents separated by a line containing only === — document A above the line, document B below it.");
   function pretty(xml){
     var doc=new DOMParser().parseFromString(xml.trim(),"text/xml");
     if(doc.getElementsByTagName("parsererror").length)throw new Error("One side is not valid XML — check for unclosed tags or unescaped & characters.");
     var s=new XMLSerializer().serializeToString(doc).replace(/>\s+</g,"><").trim(),pad=0,out=[];
     s.split(/(?=<)/).forEach(function(node){if(!node)return;
       if(/^<\//.test(node))pad=Math.max(pad-1,0);
       out.push(new Array(pad+1).join("  ")+node);
       if(/^<[^!?\/][^>]*[^\/]>$/.test(node)&&!/<\//.test(node))pad++;
     });
     return out;
   }
   var A=pretty(parts[0]),B=pretty(parts.slice(1).join("\n===\n"));
   var n=A.length,m=B.length,dp=[],i,j;
   if(n*m>490000)throw new Error("These documents are too large for a line-by-line diff in the browser ("+n+" × "+m+" lines) — split them, or compare with the Text Diff tool.");
   for(i=0;i<=n;i++){dp.push(new Array(m+1).fill(0));}
   for(i=n-1;i>=0;i--)for(j=m-1;j>=0;j--)dp[i][j]=(A[i]===B[j])?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
   var out=[],add=0,del=0,same=0;i=0;j=0;
   while(i<n&&j<m){
     if(A[i]===B[j]){out.push("  "+A[i]);same++;i++;j++;}
     else if(dp[i+1][j]>=dp[i][j+1]){out.push("- "+A[i]);del++;i++;}
     else{out.push("+ "+B[j]);add++;j++;}
   }
   while(i<n){out.push("- "+A[i]);del++;i++;}
   while(j<m){out.push("+ "+B[j]);add++;j++;}
   var head=(add===0&&del===0)?"The two documents are identical once formatted — "+same+" line(s), no differences.":"Documents differ: "+add+" line(s) added, "+del+" line(s) removed, "+same+" unchanged. (- = only in A, + = only in B)";
   return head+"\n\n"+out.join("\n");
 }});
