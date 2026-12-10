/* Stackpile tool: git-branch-gen (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("git-branch-gen",{id:"git-branch-gen",cat:"Developer",name:"Git Branch Name Generator",desc:"Turn a plain-English change description (and an optional ticket id) into clean, conventional branch names — slugified, lowercased, length-capped, with the variants teams actually use.",
 sample:"Fix login timeout on mobile Safari",
 extras:'<div class="sf-row"><div><label class="f" for="gbType">Type</label><select id="gbType"><option>feature</option><option selected>fix</option><option>hotfix</option><option>chore</option><option>docs</option><option>refactor</option><option>spike</option></select></div><div style="flex:1;min-width:160px"><label class="f" for="gbTicket">Ticket id (optional)</label><input type="text" id="gbTicket" placeholder="e.g. DATA-123"></div></div>',
 run:function(inp){
   var s=inp.trim().toLowerCase();
   if(!s)throw new Error("Describe the change first — e.g. 'Add retry logic to the loader'.");
   var slug=s.replace(/['']/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,48).replace(/-+$/,"");
   var type=($("gbType")&&$("gbType").value)||"feature";
   var ticket=($("gbTicket")&&$("gbTicket").value.trim())||"";
   var short=slug.split("-").slice(0,4).join("-");
   var out=[];
   if(ticket)out.push(type+"/"+ticket.toLowerCase()+"-"+slug);
   out.push(type+"/"+slug);
   out.push(type+"/"+short);
   out.push(slug);
   if(ticket)out.push(ticket.toLowerCase()+"/"+slug);
   return "Branch name options:\n\n"+out.map(function(x){return "  "+x;}).join("\n")+"\n\nCreate it with:\n  git switch -c "+out[0];
 }});
