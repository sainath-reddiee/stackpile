/* Stackpile tool: random-values (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("random-values",{id:"random-values",cat:"Utilities",name:"Random Value Generator — Hex · IP · Date · Prime & More",desc:"One generator for the small random values other sites split into a dozen tools: hex strings, binary, bytes, decimals, fractions, a random letter, a random word, IPv4 addresses, dates, times and prime numbers. Pick a type, pick a count, press Run.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="rvType">Type</label><select id="rvType"><option value="hex">Hex string</option><option value="binary">Binary string</option><option value="byte">Bytes (0–255)</option><option value="decimal">Decimal number</option><option value="fraction">Fraction</option><option value="letter">Letter</option><option value="word">Word</option><option value="ip">IPv4 address</option><option value="date">Date</option><option value="time">Time</option><option value="prime">Prime number</option></select></div><div><label class="f" for="rvCount">How many (1–100)</label><input type="number" id="rvCount" value="8" min="1" max="100"></div><div><label class="f" for="rvLen">Hex / binary length</label><input type="number" id="rvLen" value="16" min="1" max="256"></div></div>',
 noInput:true,
 run:function(){
   var type=($("rvType")&&$("rvType").value)||"hex";
   var count=Math.min(100,Math.max(1,parseInt(($("rvCount")&&$("rvCount").value)||"8",10)||8));
   var len=Math.min(256,Math.max(1,parseInt(($("rvLen")&&$("rvLen").value)||"16",10)||16));
   var WORDS=["pipeline","warehouse","schema","query","table","stream","batch","delta","index","cluster","vector","matrix","signal","harbor","meadow","copper","silver","meadow","falcon","willow","summit","timber","onyx","quartz","velvet","walnut","zephyr","cobalt","marble","saffron","tundra","lagoon","beacon","cipher","meadow","orchard","pebble","rocket","saddle","temple","umbra","violet","walnut","yonder","zealot","anchor","breeze","cinder","dagger","ember","fjord","glacier","herald","inkwell","jasmine","kindle","lantern","meridian","nomad","obsidian","prairie","quiver","ridgeline","solstice","thicket"];
   function ri(a,b){return a+Math.floor(Math.random()*(b-a+1));}
   function pick(arr){return arr[Math.floor(Math.random()*arr.length)];}
   var primes=null;
   function randomPrime(){
     if(!primes){
       var N=100000,sieve=new Array(N+1).fill(true);sieve[0]=sieve[1]=false;
       for(var i=2;i*i<=N;i++)if(sieve[i])for(var j=i*i;j<=N;j+=i)sieve[j]=false;
       primes=[];for(var k=2;k<=N;k++)if(sieve[k])primes.push(k);
     }
     return pick(primes);
   }
   function one(){
     if(type==="hex"){var s="";for(var i=0;i<len;i++)s+="0123456789abcdef".charAt(ri(0,15));return s;}
     if(type==="binary"){var s2="";for(var i2=0;i2<len;i2++)s2+=Math.random()<0.5?"0":"1";return s2;}
     if(type==="byte")return String(ri(0,255));
     if(type==="decimal")return (Math.random()*1000).toFixed(2);
     if(type==="fraction"){var d=ri(2,99);return ri(1,d-1)+"/"+d;}
     if(type==="letter")return "abcdefghijklmnopqrstuvwxyz".charAt(ri(0,25));
     if(type==="word")return pick(WORDS);
     if(type==="ip")return ri(1,254)+"."+ri(0,255)+"."+ri(0,255)+"."+ri(1,254);
     if(type==="date"){var dt=new Date(Date.UTC(2020,0,1)+Math.floor(Math.random()*3653)*86400000);return dt.toISOString().slice(0,10);}
     if(type==="time")return String(ri(0,23)).padStart(2,"0")+":"+String(ri(0,59)).padStart(2,"0")+":"+String(ri(0,59)).padStart(2,"0");
     if(type==="prime")return String(randomPrime());
     return "";
   }
   var out=[];
   for(var i=0;i<count;i++)out.push(one());
   return out.join("\n");
 }});
