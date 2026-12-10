/* Stackpile tool: med-global-days (Medical Coding). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("med-global-days",{id:"med-global-days",cat:"Medical Coding",name:"Global Period & Multiple-Procedure Calculator",desc:"From a date of surgery and the code's global-days indicator (000 / 010 / 090 / YYY / ZZZ / MMM — read it off your own PFS fee-schedule lookup; the PFS table itself is not bundled here), get the global window, the last bundled day, whether a second date falls inside it and which modifier family that points to — plus the standard multiple-procedure reduction on a list of allowed amounts.",
 sample:"1200\n800\n500",
 extras:'<div class="row"><div><label class="f" for="gpDos">Date of surgery</label><input type="date" id="gpDos" value="2026-12-01"></div><div><label class="f" for="gpInd">Global-days indicator (from the PFS lookup)</label><select id="gpInd"><option value="090">090 — 90-day global</option><option value="010">010 — 10-day global</option><option value="000">000 — 0-day global</option><option value="ZZZ">ZZZ — add-on code</option><option value="YYY">YYY — payer-priced</option><option value="MMM">MMM — maternity</option></select></div><div><label class="f" for="gpSecond">Second date to test (optional)</label><input type="date" id="gpSecond" value="2026-12-20"></div></div><label class="f" for="toolInput">Allowed amounts for the multiple-procedure reduction — one per line (optional)</label>',
 run:function(inp){
  function pd(v){var p=(v||"").split("-");if(p.length!==3)return null;var d=new Date(Date.UTC(+p[0],+p[1]-1,+p[2]));return isNaN(d.getTime())?null:d;}
  function fd(d){return d.toISOString().slice(0,10);}
  function add(d,n){return new Date(d.getTime()+n*86400000);}
  var dos=pd($("gpDos")&&$("gpDos").value);if(!dos)throw new Error("Enter the date of surgery.");
  var ind=($("gpInd")&&$("gpInd").value)||"090";
  var out=["Global period — indicator "+ind+" · date of surgery "+fd(dos),""];
  var days=null,start=dos;
  if(ind==="000"){days=0;out.push("000: the global period is the day of the procedure only. There is no pre-operative or post-operative window — related care on other days is separately reportable.");}
  else if(ind==="010"){days=10;out.push("010: the day of the procedure plus the following 10 days (11 days total). No pre-operative day is included.");}
  else if(ind==="090"){days=90;start=add(dos,-1);out.push("090: the day before the procedure, the day of it, and the following 90 days (92 days total). The window opens "+fd(start)+".");}
  else if(ind==="ZZZ"){out.push("ZZZ: an add-on code — it has no global period of its own and follows the global period of the primary procedure it is billed with. Run this tool again with the primary code's indicator for the dates.");}
  else if(ind==="YYY"){out.push("YYY: the global period is set by the payer that priced the code — there is no standard window to compute. Check the payer's policy or fee-schedule notes for this code.");}
  else if(ind==="MMM"){out.push("MMM: a maternity code — the global package is the maternity package itself (typically the antepartum, delivery and postpartum care for the pregnancy), not a fixed number of days, so no end date is computed here.");}
  if(days!==null){
    var end=add(dos,days);
    out.push("Last day of the global period: "+fd(end)+" (date of surgery + "+days+" days).","Related post-operative care inside "+fd(start)+" – "+fd(end)+" is bundled into the surgical payment; unrelated care needs the modifier that proves it is unrelated.");
    var second=pd($("gpSecond")&&$("gpSecond").value);
    if(second){
      var inside=second>=start&&second<=end;
      out.push("","Second date "+fd(second)+": "+(inside?"INSIDE the global window.":"OUTSIDE the global window — no global-period modifier is needed for that reason."));
      if(inside)out.push("If that date carries a service, the modifier family it usually points to:","  · 24 — an unrelated E/M service in the post-op period","  · 25 — a significant, separately identifiable E/M on the day of a procedure","  · 57 — an E/M that resulted in the decision for a major (090) surgery","  · 58 — a staged or planned related procedure in the post-op period","  · 78 — an unplanned return to the operating room for a related procedure","  · 79 — an unrelated procedure in the post-op period","Which one applies is a documentation question, not a date question — the note has to prove it.");
    }
  }
  var amounts=(inp||"").split(/[\n,]+/).map(function(x){return parseFloat(x.replace(/[^0-9.]/g,""));}).filter(function(x){return x>0;});
  if(amounts.length){
    var sorted=amounts.slice().sort(function(a,b){return b-a;});
    var tot=0,full=0;
    out.push("","Multiple-procedure reduction (standard MPFS pattern: highest-valued procedure at 100%, second at 50%, third and each after at 25%):");
    sorted.forEach(function(a,i){var f=i===0?1:(i===1?0.5:0.25);tot+=a*f;full+=a;out.push("  Procedure "+(i+1)+": "+a.toFixed(2)+" × "+(f*100)+"% = "+(a*f).toFixed(2));});
    out.push("  Reduced total: "+tot.toFixed(2)+"  ·  Unreduced total: "+full.toFixed(2)+"  ·  Reduction: "+(full-tot).toFixed(2));
    out.push("Bilateral surgery is a different rule (150% of the single-procedure amount where the bilateral indicator allows it), and commercial payers vary the percentages — this is the standard Medicare pattern, shown for planning, not a payment promise.");
  }
  out.push("","The indicator is the coder's input from their own PFS / fee-schedule lookup — it is not looked up here, because the PFS relative-value files are not bundled in this hub.",MED_DISCLAIMER);
  return out.join("\n");
 }});
