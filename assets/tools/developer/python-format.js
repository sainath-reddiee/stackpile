/* Stackpile tool: python-format (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("python-format",{id:"python-format",cat:"Developer",name:"Python Formatter & Linter (Ruff)",desc:"The real Ruff formatter and linter — Ruff 0.17.6 (MIT, by Astral) compiled to WebAssembly — not a whitespace tidy-up: it re-wraps long lines, normalises quotes, sorts out spacing and blank lines exactly like the Ruff on your machine, and its Check mode runs Ruff's linter over your code too. The first Run downloads the engine (~10 MB) from the jsDelivr CDN; after that it runs entirely in this tab and your code never leaves the device. For a no-download tidy of tabs and trailing spaces, the basic Python Formatter below stays instant.",
 sample:"import os,sys\n\ndef fetch_rows( conn, table ):\n    query = f'select * from {table}'\n    rows = conn.execute( query ).fetchall()\n    return [ dict(r) for r in rows ]\n\n\nprint( fetch_rows )",
 engineDl:"Ruff engine (~10 MB)",
 extras:'<div class="row"><div><label class="f" for="rfMode">Mode</label><select id="rfMode"><option value="format">Format only</option><option value="lint">Format + lint report</option></select></div><div><label class="f" for="rfLineLen">Line length</label><select id="rfLineLen"><option value="79">79 (PEP 8)</option><option value="88" selected>88 (Ruff default)</option><option value="100">100</option><option value="120">120</option></select></div><div><label class="f" for="rfQuote">Quote style</label><select id="rfQuote"><option value="double">Double quotes</option><option value="single">Single quotes</option><option value="preserve">Preserve</option></select></div><div><label class="f" for="rfIndent">Indent width</label><select id="rfIndent"><option value="2">2 spaces</option><option value="4" selected>4 spaces</option><option value="8">8 spaces</option></select></div></div>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some Python first.");
   var mode=($("rfMode")&&$("rfMode").value)||"format";
   var ll=parseInt(($("rfLineLen")&&$("rfLineLen").value)||"88",10);
   var iw=parseInt(($("rfIndent")&&$("rfIndent").value)||"4",10);
   var q=($("rfQuote")&&$("rfQuote").value)||"double";
   return fmtRuff().then(function(R){
     var ws=new R.Workspace({"line-length":ll,"indent-width":iw,format:{"quote-style":q}},R.PositionEncoding.Utf16);
     var out;
     try{out=ws.format(inp);}
     catch(e){throw new Error("Ruff could not parse this Python — "+(e&&e.message?e.message:e));}
     if(mode==="lint"){
       var diags=[];
       try{diags=ws.check(inp)||[];}catch(e2){diags=[];}
       var lines=["","# --- Ruff check on your original input: "+(diags.length?diags.length+" finding"+(diags.length===1?"":"s"):"no findings")+" ---"];
       diags.slice(0,50).forEach(function(d){
         var loc=(d.start_location?d.start_location.row+":"+d.start_location.column:"?");
         lines.push("# "+(d.code?d.code+" ":"")+loc+" — "+String(d.message||"").replace(/\n/g," "));
       });
       if(diags.length>50)lines.push("# …and "+(diags.length-50)+" more findings (first 50 shown).");
       out=out.replace(/\s+$/,"")+"\n"+lines.join("\n")+"\n";
     }
     if(ws.free)ws.free();
     return out;
   });
 }});
