/* Stackpile tool: mock-json (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("mock-json",{id:"mock-json",cat:"Developer",name:"Mock JSON Generator",desc:"Generate realistic fake records as a JSON array — people, products, orders or events with coherent fields (an order's total matches its quantity × price). Fixtures for front-ends, demos and pipeline tests without touching real data.",
 sample:"",noInput:true,
 extras:'<div class="sf-row"><div><label class="f" for="mjKind">Records</label><select id="mjKind"><option value="people">People</option><option value="products">Products</option><option value="orders" selected>Orders</option><option value="events">Events</option></select></div><div><label class="f" for="mjRows">Rows</label><input type="number" id="mjRows" value="8" min="1" max="500"></div></div>',
 run:function(){
   var kind=($("mjKind")&&$("mjKind").value)||"orders";
   var n=Math.min(500,Math.max(1,parseInt(($("mjRows")&&$("mjRows").value)||"8",10)||8));
   var first=["Asha","Ravi","Meera","Kiran","Divya","Arun","Priya","Vikram","Sana","Rahul","Isha","Manoj","Kavya","Nikhil","Reema","Farhan"];
   var last=["Rao","Sharma","Iyer","Reddy","Khan","Patel","Nair","Gupta","Shetty","Verma"];
   var cities=["Hyderabad","Bengaluru","Chennai","Pune","Mumbai","Delhi","Kochi","Jaipur"];
   var prods=["Wireless Mouse","Mechanical Keyboard","USB-C Hub","Laptop Stand","Noise-Cancel Headphones","Webcam 1080p","Desk Lamp","Ergonomic Chair","Monitor Arm","SSD 1TB"];
   function pick(a){return a[Math.floor(Math.random()*a.length)];}
   function ri(a,b){return a+Math.floor(Math.random()*(b-a+1));}
   function money(){return Math.round((ri(199,49999)+Math.random())*100)/100;}
   var out=[];
   for(var i=1;i<=n;i++){
     if(kind==="people"){var fn=pick(first),ln=pick(last);out.push({id:i,name:fn+" "+ln,email:(fn+"."+ln+"@example.com").toLowerCase(),city:pick(cities),age:ri(21,58),active:Math.random()>0.25});}
     else if(kind==="products")out.push({sku:"SKU-"+(1000+i),name:pick(prods),price:money(),stock:ri(0,480),rating:Math.round((3+Math.random()*2)*10)/10});
     else if(kind==="events")out.push({event_id:"evt_"+(90000+i),user_id:ri(100,999),event:pick(["page_view","click","add_to_cart","checkout","signup"]),ts:new Date(Date.now()-ri(0,86400000)).toISOString(),source:pick(["web","ios","android"])});
     else{var q=ri(1,6),p=money();out.push({order_id:"ORD-"+(5000+i),customer:pick(first)+" "+pick(last),item:pick(prods),quantity:q,unit_price:p,total:Math.round(q*p*100)/100,status:pick(["paid","paid","shipped","pending","refunded"]),placed_on:new Date(Date.now()-ri(0,2592000000)).toISOString().slice(0,10)});}
   }
   return JSON.stringify(out,null,2);
 }});
