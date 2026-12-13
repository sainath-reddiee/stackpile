/* Stackpile tool: standup-status-generator (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("standup-status-generator",{id:"standup-status-generator",cat:"IT & Workplace",name:"Standup and Status Generator",desc:"Yesterday, today and blockers — or a raw git/Jira paste — turned into a crisp standup, a weekly status and a manager update. Deduped and trimmed.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="suYesterday">Yesterday — one item per line (or paste git log / Jira list)</label><textarea id="suYesterday" rows="4">ORD-1234 fix null customer name crash in checkout\nReviewed PR #482 payment retry changes\nORD-1234 fix null customer name crash in checkout</textarea></div><div><label class="f" for="suToday">Today — one item per line</label><textarea id="suToday" rows="3">Add connection-pool alert for checkout DB\nPair with Anita on revised test plan</textarea></div><div><label class="f" for="suBlockers">Blockers (leave empty or write none)</label><textarea id="suBlockers" rows="2">Waiting on bank sandbox access for UAT since Tuesday</textarea></div></div><div class="row"><div><label class="f" for="suName">Your name (optional)</label><input type="text" id="suName" value=""></div></div><p class="mono">Duplicates are removed and ticket ids kept. On-device only — paste freely.</p>',
 noInput:true,
 run:function(){
  function parse(id){
    var seen={},out=[];
    (($("su"+id).value)||"").split(/\r?\n/).forEach(function(l){
      var t=l.trim().replace(/^[-*•]\s*/,"").replace(/^[0-9a-f]{7,40}\s+/,"");
      if(!t||/^none\.?$/i.test(t)||/^no blockers?\.?$/i.test(t))return;
      var key=t.toLowerCase().replace(/\s+/g," ");
      if(seen[key])return; seen[key]=1;
      out.push(t.charAt(0).toUpperCase()+t.slice(1));
    });
    return out;
  }
  var y=parse("Yesterday"),t=parse("Today"),b=parse("Blockers");
  var name=($("suName").value||"").trim();
  if(!y.length&&!t.length)throw new Error("Add at least one Yesterday or Today item — one per line. A git log or Jira list paste works too.");
  function mask(s){return s.replace(/\b(password|secret|token)\s*[:=]\s*\S+/gi,"$1=[MASKED]");}
  y=y.map(mask);t=t.map(mask);b=b.map(mask);
  var tickets={}; y.concat(t).forEach(function(l){var m=l.match(/\b[A-Z][A-Z0-9]+-\d+\b/g);if(m)m.forEach(function(x){tickets[x]=1;});});
  var ticketList=Object.keys(tickets);
  var vague=/^(worked on|working on|stuff|misc|meetings?|various)\b/i;
  var warnings=[];
  y.concat(t).forEach(function(l){if(vague.test(l))warnings.push("'"+l+"' is vague — name the ticket or outcome so it reads as progress.");});
  if(!b.length)warnings.push("No blockers listed. If that is true, say so explicitly — silence reads as not checked.");
  if(t.length>5)warnings.push(t.length+" items for today is a wish list, not a plan. Star the top 2-3.");
  var out=[];
  out.push("=== Standup (spoken, ~30 seconds) ===",
    (name?name+": ":"")+"Yesterday: "+(y.length?y.join("; "):"—")+".",
    "Today: "+(t.length?t.join("; "):"—")+".",
    "Blockers: "+(b.length?b.join("; "):"none")+".","",
    "=== Slack / Teams standup ===",
    "*Yesterday*"); 
  (y.length?y:["—"]).forEach(function(l){out.push("• "+l);});
  out.push("*Today*"); (t.length?t:["—"]).forEach(function(l){out.push("• "+l);});
  out.push("*Blockers*"); (b.length?b:["None"]).forEach(function(l){out.push("• "+l);});
  out.push("","=== Weekly status ===",
    "Done: "+(y.length?y.join("; "):"—"),
    "Next: "+(t.length?t.join("; "):"—"),
    "Risks/blockers: "+(b.length?b.join("; "):"none currently"),
    ticketList.length?"Tickets touched: "+ticketList.join(", "):"Tickets touched: none named — add ids for traceability",
    "","=== Manager update (outcome-first) ===",
    "Progress: "+(y.length?y[0]:"—")+(y.length>1?" (plus "+(y.length-1)+" more item(s))":"")+".",
    "Focus next: "+(t.length?t[0]:"—")+".",
    b.length?"Needs attention: "+b.join("; ")+". Help unblocking this is the highest-value ask.":"No blockers; on track as far as stated here.");
  if(warnings.length){out.push("","=== Make it stronger ===");warnings.forEach(function(w){out.push("- "+w);});}
  out.push("","Limits: this tidies and dedupes what you wrote; it cannot know outcomes you did not state. Lead each item with the result, not the activity, for the manager version to land.");
  return out.join("\n");
 }});
