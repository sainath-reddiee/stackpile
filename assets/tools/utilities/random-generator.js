/* Stackpile tool: random-generator (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("random-generator",{id:"random-generator",cat:"Utilities",name:"Random Generator — Usernames · Business · Teams · Fantasy & More",desc:"The name-generator family as ONE tool with many categories, all from local word lists — no 150 near-identical pages: usernames, business names, team names, startup names, fantasy character names, pet names, band names, product names, project codenames, fictional cities, restaurant names and book titles. Pick a category, pick a count.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="rgCat">Category</label><select id="rgCat"><option value="username">Usernames</option><option value="business">Business names</option><option value="team">Team names</option><option value="startup">Startup names</option><option value="fantasy">Fantasy character names</option><option value="pet">Pet names</option><option value="band">Band names</option><option value="product">Product names</option><option value="codename">Project codenames</option><option value="city">Fictional cities</option><option value="restaurant">Restaurant names</option><option value="book">Book titles</option></select></div><div><label class="f" for="rgCount">How many (1–50)</label><input type="number" id="rgCount" value="10" min="1" max="50"></div></div>',
 noInput:true,
 run:function(){
   var cat=($("rgCat")&&$("rgCat").value)||"username";
   var count=Math.min(50,Math.max(1,parseInt(($("rgCount")&&$("rgCount").value)||"10",10)||10));
   function pick(a){return a[Math.floor(Math.random()*a.length)];}
   function cap(s){return s.charAt(0).toUpperCase()+s.slice(1);}
   var ADJ=["swift","bright","quiet","bold","clever","gentle","rapid","silent","golden","crimson","azure","velvet","cosmic","rustic","nimble","sturdy","lunar","solar","velvet","amber"];
   var NOUN=["falcon","willow","harbor","summit","meadow","cipher","beacon","orchard","quartz","timber","lagoon","pebble","rocket","saddle","temple","violet","walnut","zephyr","cobalt","marble"];
   var FIRST=["Asha","Ravi","Meena","Kiran","Divya","Arjun","Priya","Vikram","Ananya","Rahul","Sana","Omar","Lena","Yusuf","Mira","Dev","Tara","Nils","Ivy","Kai"];
   var FANT=["thor","wyn","ara","bel","cor","dra","el","fal","gal","hel","ith","kael","lor","mir","nor","oth","quil","rin","syl","tar"];
   var FEND=["ador","wyn","mir","dalf","rion","thas","viel","mond","kar","fell","nor","shade","born","crest","fall","gard","helm","spire","wick","ford"];
   function one(){
     switch(cat){
       case "username":return pick(NOUN)+pick(ADJ)+Math.floor(Math.random()*900+100);
       case "business":return "The "+cap(pick(ADJ))+" "+cap(pick(NOUN))+" "+pick(["Company","Collective","Studio","Works","Group","Partners"]);
       case "team":return "The "+cap(pick(ADJ))+" "+cap(pick(NOUN))+"s";
       case "startup":return cap(pick(NOUN))+pick(["ly","hub","base","stack","loop","flow","forge","wise","sync","beam"])+"";
       case "fantasy":return cap(pick(FANT))+pick(FEND)+" "+cap(pick(FANT))+pick(FEND);
       case "pet":return pick(["Biscuit","Mango","Pepper","Mochi","Ziggy","Ladoo","Simba","Coco","Rusty","Pixel","Chutney","Oreo","Milo","Kaju","Bolt","Daisy"]);
       case "band":return pick(["The",""])+" "+cap(pick(ADJ))+" "+cap(pick(NOUN))+"s";
       case "product":return cap(pick(NOUN))+pick(["Pro","Max","Lite","Air","Go","One","Plus","Mini"])+" "+(Math.floor(Math.random()*9)+2)+".0";
       case "codename":return "Project "+cap(pick(NOUN));
       case "city":return cap(pick(FANT))+pick(["pur","abad","nagar","ville","ford","mouth","haven","field","bridge","ton"]);
       case "restaurant":return "The "+cap(pick(ADJ))+" "+cap(pick(NOUN))+" "+pick(["Kitchen","Table","House","Café","Dhaba","Bistro"]);
       case "book":return "The "+cap(pick(NOUN))+" of "+cap(pick(ADJ))+" "+cap(pick(["Tides","Stars","Hours","Roads","Seasons","Letters","Echoes","Gardens"]));
     }
     return cap(pick(ADJ))+" "+cap(pick(NOUN));
   }
   var out=[];
   for(var i=0;i<count;i++)out.push(one());
   return out.join("\n")+"\n\n— Invented names from local word lists; check trademark / handle availability before real use.";
 }});
