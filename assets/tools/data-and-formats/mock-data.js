/* Stackpile tool: mock-data (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("mock-data",{id:"mock-data",cat:"Data & Formats",name:"Mock Data Generator",desc:"Generate realistic fake rows (names, emails, cities, amounts) as CSV — fixtures and demos without real data.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="mdN">Rows</label><input type="number" id="mdN" value="10" min="1" max="500"></div><div><label class="f" for="mdKind">Dataset</label><select id="mdKind"><option value="people">People</option><option value="orders">Orders</option></select></div></div>',
 noInput:true,
 run:function(){
   var n=Math.min(500,Math.max(1,parseInt(($("mdN")&&$("mdN").value)||"10",10)||10)),kind=($("mdKind")&&$("mdKind").value)||"people";
   var first=["Asha","Ravi","Meera","Kiran","Divya","Arjun","Priya","Vikram","Sneha","Rahul"],last=["Reddy","Sharma","Iyer","Khan","Patel","Nair","Gupta","Rao"],cities=["Hyderabad","Bengaluru","Chennai","Pune","Mumbai","Delhi"];
   function pick(a){return a[Math.floor(Math.random()*a.length)];}
   var out=[];
   if(kind==="orders"){out.push("order_id,customer,city,total,status");for(var i=0;i<n;i++)out.push((1001+i)+","+pick(first)+" "+pick(last)+","+pick(cities)+","+(Math.floor(Math.random()*4900)+100)+","+pick(["paid","paid","shipped","pending"]));}
   else{out.push("id,name,email,city,role");for(var j=0;j<n;j++){var fn=pick(first),ln=pick(last);out.push((j+1)+","+fn+" "+ln+","+fn.toLowerCase()+"."+ln.toLowerCase()+"@example.com,"+pick(cities)+","+pick(["Data Engineer","Analyst","Architect","Scientist"]));}}
   return out.join("\n")+"\n\n-- fake data for testing only — no real people";
 }});
