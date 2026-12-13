/* Stackpile tool: cloud-cost-bill-analyser (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cloud-cost-bill-analyser",{id:"cloud-cost-bill-analyser",cat:"IT & Workplace",name:"Cloud Cost Estimator + Bill Analyser",desc:"Estimate monthly cloud cost from your own dated, editable rates, and analyse a bill CSV for top cost drivers and likely savings. No invented live prices.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ccRates">Estimator lines — service, quantity, unit rate per month, currency. EXAMPLE placeholder rates below: replace with your contracted rates.</label><textarea id="ccRates" rows="5">Compute VM (example rate),2,4200,INR\nManaged DB (example rate),1,6800,INR\nObject storage 500 GB (example rate),1,1150,INR\nLoad balancer (example rate),1,1800,INR</textarea></div></div><div class="row"><div><label class="f" for="ccBill">Bill CSV (optional) — needs a service/name column and a cost/amount column, e.g. exported from AWS Cost Explorer, Azure Cost Management or GCP Billing</label><textarea id="ccBill" rows="7">service,cost\nAmazon EC2,18450\nAmazon RDS,9200\nNAT Gateway,3100\nData Transfer,2650\nEBS Snapshots,940\nCloudWatch Logs,610</textarea></div></div><div class="row"><div><label class="f" for="ccAsOf">Rates as of (date you verified them)</label><input type="text" id="ccAsOf" value="13 Dec 2026 — example placeholders, not live prices"></div></div><p class="mono">This tool never fetches or invents live cloud prices. Rates are yours, dated and editable; the bill analysis uses only your CSV. On-device only.</p>',
 noInput:true,
 run:function(){
  var asOf=($("ccAsOf").value||"").trim()||"undated";
  var ratesRaw=($("ccRates").value||"").trim(), billRaw=($("ccBill").value||"").trim();
  if(!ratesRaw&&!billRaw)throw new Error("Add estimator lines (service, quantity, monthly unit rate, currency) and/or paste a bill CSV.");
  function num(s){var n=Number(String(s).replace(/[, ]/g,""));return isFinite(n)?n:NaN;}
  function money(n,cur){return (cur?cur+" ":"")+n.toLocaleString("en-IN",{maximumFractionDigits:2});}
  var out=["Cloud cost — on-device. Rates as of: "+asOf+". These are your numbers, not live provider prices."];
  if(ratesRaw){
    var lines=[],currencies={},total=0;
    ratesRaw.split(/\r?\n/).map(function(l){return l.trim();}).filter(Boolean).forEach(function(l,i){
      var p=l.split(",").map(function(x){return x.trim();});
      if(p.length<3)throw new Error("Estimator line "+(i+1)+" ('"+l+"') must be: service, quantity, unit rate per month[, currency].");
      var qty=num(p[1]),rate=num(p[2]),cur=p[3]||"";
      if(!(qty>0))throw new Error("Estimator line "+(i+1)+": quantity must be above 0.");
      if(!(rate>=0))throw new Error("Estimator line "+(i+1)+": unit rate must be a number, 0 or more. Use your contracted rate.");
      currencies[cur]=1;total+=qty*rate;
      lines.push({name:p[0],qty:qty,rate:rate,cur:cur,sub:qty*rate});
    });
    var curs=Object.keys(currencies).filter(Boolean);
    if(curs.length>1)throw new Error("Mixed currencies ("+curs.join(", ")+") cannot be totalled honestly. Convert to one currency first.");
    var cur=curs[0]||"";
    out.push("","Step 1 — Monthly estimate from your rates");
    lines.sort(function(a,b){return b.sub-a.sub;}).forEach(function(l){
      out.push("  "+l.name+": "+l.qty+" x "+money(l.rate,cur)+" = "+money(l.sub,cur)+" / month ("+(total?Math.round(l.sub/total*100):0)+"%)");});
    out.push("  Estimated monthly total: "+money(total,cur),
      "  Estimated yearly run-rate: "+money(total*12,cur)+" (before tax, discounts, credits and usage variation)",
      "  Sensitivity: +20% usage on the top line alone adds "+money(lines[0].sub*0.2,cur)+" / month.");
  }
  if(billRaw){
    var rows=billRaw.split(/\r?\n/).map(function(l){return l.trim();}).filter(Boolean);
    if(rows.length<2)throw new Error("Bill CSV needs a header row plus at least one data row.");
    function splitCsv(l){var out2=[],cur2="",q=false;for(var i=0;i<l.length;i++){var c=l[i];
      if(c==='"')q=!q;else if(c===","&&!q){out2.push(cur2);cur2="";}else cur2+=c;}out2.push(cur2);return out2.map(function(x){return x.trim().replace(/^"|"$/g,"");});}
    var header=splitCsv(rows[0]).map(function(h){return h.toLowerCase();});
    var svcIdx=header.findIndex(function(h){return /service|product|name|description/.test(h);});
    var costIdx=header.findIndex(function(h){return /cost|amount|total|charge/.test(h);});
    if(svcIdx<0||costIdx<0)throw new Error("Bill CSV header must contain a service/name column and a cost/amount column. Found: "+rows[0]);
    var agg={},billTotal=0,skipped=0;
    rows.slice(1).forEach(function(l){var p=splitCsv(l);var c=num(p[costIdx]);
      if(!p[svcIdx]||isNaN(c)){skipped++;return;}
      agg[p[svcIdx]]=(agg[p[svcIdx]]||0)+c;billTotal+=c;});
    var items=Object.keys(agg).map(function(k){return {name:k,cost:agg[k]};}).sort(function(a,b){return b.cost-a.cost;});
    if(!items.length)throw new Error("No bill rows parsed — check the cost column contains numbers.");
    out.push("","Step 2 — Bill analysis ("+items.length+" service(s), total "+money(billTotal,"")+(skipped?", "+skipped+" row(s) skipped as unparsable":"")+")");
    items.forEach(function(it,i){out.push("  "+(i+1)+". "+it.name+": "+money(it.cost,"")+" ("+(billTotal?Math.round(it.cost/billTotal*100):0)+"% of bill)");});
    var top3=items.slice(0,3).reduce(function(s,i){return s+i.cost;},0);
    out.push("  Top 3 drivers = "+(billTotal?Math.round(top3/billTotal*100):0)+"% of the bill. Optimise there first; the tail rarely matters.",
      "","Step 3 — Likely savings checks (verify before acting)");
    var checks=[];
    items.forEach(function(it){
      if(/nat gateway/i.test(it.name))checks.push(it.name+" is a classic silent cost: check idle NAT gateways and whether VPC endpoints or a NAT instance fit better.");
      if(/data transfer|egress|bandwidth/i.test(it.name))checks.push(it.name+": look for cross-region/AZ chatter, uncompressed payloads and traffic that could stay on the private network or a CDN.");
      if(/snapshot|backup/i.test(it.name))checks.push(it.name+": check retention — old snapshots of deleted volumes keep billing.");
      if(/log/i.test(it.name))checks.push(it.name+": check log retention and verbose/debug logging left on in production.");
      if(/elastic ip|public ip|unattached|idle/i.test(it.name))checks.push(it.name+": unattached/idle resources bill at full rate — release or stop them.");
      if(/ec2|compute|virtual machine|vm/i.test(it.name))checks.push(it.name+" (compute): check rightsizing, off-hours scheduling for non-prod, and committed-use discounts for steady load.");
      if(/rds|database|sql/i.test(it.name))checks.push(it.name+" (database): check instance size vs actual CPU/connections, storage autoscaling caps, and non-prod uptime hours.");
    });
    if(!checks.length)checks.push("No keyword-matched checks. Start with the top driver: is it sized for peak or for average, and does non-prod need to run 24x7?");
    checks.forEach(function(c){out.push("  - "+c);});
    out.push("  Rule of thumb, not a promise: rightsizing plus off-hours non-prod commonly saves 15-30% on compute-heavy bills — measure yours before quoting a number.");
  }
  out.push("","Limits: estimates are only as good as the rates you entered and their date ("+asOf+"). Provider prices, discounts, taxes and free tiers change — re-verify against your contract or console before budgeting. Bill analysis groups by the service column as exported; it cannot see usage inside a service.");
  return out.join("\n");
 }});
