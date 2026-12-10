/* Stackpile tool: random-xml (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("random-xml",{id:"random-xml",cat:"Data & Formats",name:"Random XML Generator",desc:"Generate a plausible random XML document — a root element wrapping N item elements, each with an id attribute and name / amount / date / active fields drawn from built-in lists. Fixtures for parser tests, XSLT practice and pipeline drills; the values are invented for testing and labelled as such by their shape.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="rxRoot">Root element</label><input type="text" id="rxRoot" value="records"></div><div><label class="f" for="rxItem">Item element</label><input type="text" id="rxItem" value="record"></div><div><label class="f" for="rxCount">Items (1–50)</label><input type="number" id="rxCount" value="5" min="1" max="50"></div></div>',
 noInput:true,
 run:function(){
   function tag(k,fallback){var t=String(k||"").trim().replace(/[^a-zA-Z0-9_.-]/g,"_");return /^[a-zA-Z_]/.test(t)?t:fallback;}
   var root=tag(($("rxRoot")&&$("rxRoot").value),"records");
   var item=tag(($("rxItem")&&$("rxItem").value),"record");
   var count=Math.min(50,Math.max(1,parseInt(($("rxCount")&&$("rxCount").value)||"5",10)||5));
   var names=["Asha","Ravi","Meena","Kiran","Divya","Arjun","Priya","Vikram","Ananya","Rahul"];
   var cities=["Hyderabad","Bengaluru","Pune","Chennai","Mumbai","Delhi"];
   function pick(a){return a[Math.floor(Math.random()*a.length)];}
   var out=['<?xml version="1.0" encoding="UTF-8"?>',"<"+root+">"];
   for(var i=1;i<=count;i++){
     var d=new Date(Date.now()-Math.floor(Math.random()*365)*86400000);
     out.push("  <"+item+" id=\""+i+"\">");
     out.push("    <name>"+pick(names)+"</name>");
     out.push("    <city>"+pick(cities)+"</city>");
     out.push("    <amount>"+(Math.random()*10000).toFixed(2)+"</amount>");
     out.push("    <date>"+d.toISOString().slice(0,10)+"</date>");
     out.push("    <active>"+(Math.random()>0.3)+"</active>");
     out.push("  </"+item+">");
   }
   out.push("</"+root+">");
   return out.join("\n");
 }});
