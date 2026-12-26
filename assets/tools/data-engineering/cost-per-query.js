/* Stackpile tool: cost-per-query (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cost-per-query",{id:"cost-per-query",cat:"Data Engineering",name:"Cost-per-Query Calculator",desc:"What does one dashboard refresh or one dbt run actually cost? Warehouse credits in, cost per query out.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="cpqEngine">Engine / billing unit</label><select id="cpqEngine"><option value="snowflake">Snowflake — credits</option><option value="bigquery">BigQuery — TB billed</option><option value="databricks">Databricks — DBUs</option></select></div><div><label class="f" for="cpqCredits">Units used (period)</label><input type="number" id="cpqCredits" value="1200"></div><div><label class="f" for="cpqQueries">Queries in period</label><input type="number" id="cpqQueries" value="45000"></div><div><label class="f" for="cpqPrice">$ per unit</label><input type="number" id="cpqPrice" value="2.5" step="0.1"></div></div><div class="row"><div><label class="f" for="cpqIdle">Idle / suspended-tail share % (optional)</label><input type="number" id="cpqIdle" value="0" min="0" max="95"></div><div><label class="f" for="cpqCache">Result-cache hit opportunity % (optional)</label><input type="number" id="cpqCache" value="0" min="0" max="95"></div><div><label class="f" for="cpqPrune">Scan-pruning saving % (optional)</label><input type="number" id="cpqPrune" value="0" min="0" max="95"></div></div><p class="hint">Optional attribution: paste CSV lines name,queries,units in the input box (e.g. team/model rows) for per-model cost and concentration.</p>',
 run:function(inp){
  function ctl(id){try{var e=$(id);return e&&e.value!=null?String(e.value).trim():"";}catch(x){return "";}}
  function num(id,label,opts){
    opts=opts||{};var raw=ctl(id);
    if(raw===""&&opts.optional)return 0;
    if(!/^-?\d+(\.\d+)?$/.test(raw))throw new Error(label+" must be a plain number — got '"+raw+"'. No silent parsing of garbage.");
    var v=Number(raw);
    if(opts.whole&&Math.floor(v)!==v)throw new Error(label+" must be a whole number — got "+v+".");
    if(opts.positive&&!(v>0))throw new Error(label+" must be above zero — got "+v+".");
    if(opts.min!==undefined&&(v<opts.min||v>opts.max))throw new Error(label+" must be between "+opts.min+" and "+opts.max+" — got "+v+".");
    return v;
  }
  var engine=ctl("cpqEngine")||"snowflake";
  var UNIT={snowflake:"credits",bigquery:"TB billed",databricks:"DBUs"};
  if(!UNIT[engine])throw new Error("Engine must be snowflake, bigquery or databricks — got '"+engine+"'.");
  var unit=UNIT[engine];
  var cr=num("cpqCredits","Units used ("+unit+")",{positive:true});
  var q=num("cpqQueries","Queries in period",{positive:true,whole:true});
  var p=num("cpqPrice","$ per unit",{positive:true});
  var idle=num("cpqIdle","Idle share %",{optional:true,min:0,max:95});
  var cache=num("cpqCache","Cache opportunity %",{optional:true,min:0,max:95});
  var prune=num("cpqPrune","Scan-pruning saving %",{optional:true,min:0,max:95});
  var total=cr*p,per=total/q;
  function money(v){if(!isFinite(v))throw new Error("Result overflowed — check units.");var d=Math.abs(v)>0&&Math.abs(v)<0.01?6:2;return "$"+v.toLocaleString(undefined,{minimumFractionDigits:d,maximumFractionDigits:d});}
  function perQ(v){var d=v>0&&v<0.0001?Math.min(12,Math.ceil(-Math.log10(v))+2):4;return "$"+v.toFixed(d);}
  var L=["Period cost: "+money(total)+"  ("+cr.toLocaleString()+" "+unit+" x $"+p+")",
    "Cost per query: "+perQ(per),
    "Queries per $1: "+((q/total>=100||Math.floor(q/total)===q/total)?(Math.round(q/total)).toLocaleString():(q/total).toFixed(2))];
  if(idle>0){
    var idleCost=total*idle/100,prod=total-idleCost;
    L.push("","Idle tail: "+idle+"% = "+money(idleCost)+" of the period bought no query work.",
      "Productive cost per query (idle removed): "+perQ(prod/q)+" — the gap to "+perQ(per)+" is auto-suspend/right-sizing headroom, not query tuning.");
  }
  /* Attribution: CSV name,queries,units (any header naming those columns,
     quoted names, thousands commas) or a JSON array of {name,queries,units}. */
  var rows=[];
  var rawInp=String(inp==null?"":inp).trim();
  function splitCsv(line){var out=[],cur="",q=false;for(var i=0;i<line.length;i++){var c=line[i];if(q){if(c==='"'){if(line[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=c;}else if(c==='"')q=true;else if(c===","||c==="|"||c==="\t"){out.push(cur);cur="";}else cur+=c;}out.push(cur);return out.map(function(x){return x.trim();});}
  function addRow(name,qs,us,where){
    if(!name)throw new Error("Attribution "+where+" has an empty name.");
    var qn=String(qs).replace(/,/g,""),un=String(us).replace(/[$,]/g,"");
    if(!/^\d+$/.test(qn)||+qn<=0)throw new Error("Attribution '"+name+"': queries must be a positive whole number — got '"+qs+"'.");
    if(!/^\d+(\.\d+)?$/.test(un))throw new Error("Attribution '"+name+"': units must be zero or above — got '"+us+"'.");
    rows.push({name:String(name),q:+qn,u:+un,cost:+un*p});
  }
  if(rawInp.charAt(0)==="["||rawInp.charAt(0)==="{"){
    var j;try{j=JSON.parse(rawInp);}catch(e){throw new Error("Attribution JSON does not parse: "+e.message+' — use [{"name":"fct_orders","queries":1200,"units":340.5}] or CSV name,queries,units.');}
    var arr=Array.isArray(j)?j:(j.rows||null);
    if(!arr)throw new Error('Attribution JSON must be an array like [{"name":"fct_orders","queries":1200,"units":340.5}].');
    arr.forEach(function(r,i){if(!r||typeof r!=="object")throw new Error("Attribution JSON row "+(i+1)+" is not an object.");
      var nm=r.name!=null?r.name:(r.model!=null?r.model:r.warehouse);
      var qq=r.queries!=null?r.queries:r.query_count;
      var uu=r.units!=null?r.units:(r.credits!=null?r.credits:(r.dbu!=null?r.dbu:r.tb_billed));
      if(nm==null||qq==null||uu==null)throw new Error("Attribution JSON row "+(i+1)+" needs name, queries and units (aliases model/query_count/credits accepted) — got keys: "+Object.keys(r).join(", ")+".");
      addRow(nm,qq,uu,"JSON row "+(i+1));});
    if(rows.length)L.unshift("Detected: JSON attribution ("+rows.length+" rows).");
  }else if(rawInp){
    var lines=rawInp.split(/\n+/).map(function(x){return x.trim();}).filter(Boolean);
    lines.forEach(function(line,i){
      var f=splitCsv(line);
      if(i===0&&f.length===3&&!/^\d/.test(f[1])&&/quer/i.test(f[1])&&/(unit|credit|dbu|tb|byte)/i.test(f[2]))return; /* header */
      if(f.length!==3)throw new Error("Attribution line "+(i+1)+" '"+line+"' — use name,queries,units (e.g. fct_orders,1200,340.5). Quote names containing commas.");
      addRow(f[0],f[1],f[2],"line "+(i+1));
    });
  }
  if(rows.length){
    var seen={};rows.forEach(function(r){if(seen[r.name])throw new Error("Attribution name '"+r.name+"' listed twice — aggregate it first.");seen[r.name]=1;});
    rows.sort(function(a,b){return b.cost-a.cost;});
    var rq=rows.reduce(function(s,r){return s+r.q;},0),ru=rows.reduce(function(s,r){return s+r.u;},0),rc=ru*p;
    L.push("","Attribution ("+rows.length+" rows, "+rq.toLocaleString()+" queries, "+ru.toLocaleString()+" "+unit+" = "+money(rc)+"):");
    if(rc===0)L.push("  (all attributed units are zero — shares are undefined; check the units column is really "+unit+")");
    rows.forEach(function(r){
      L.push("  "+r.name+": "+money(r.cost)+" ("+(rc?(100*r.cost/rc).toFixed(1):"0.0")+"%), "+r.q.toLocaleString()+" queries, "+perQ(r.cost/r.q)+"/query");
    });
    var top3=rows.slice(0,3).reduce(function(s,r){return s+r.cost;},0);
    L.push("Concentration: top "+Math.min(3,rows.length)+" = "+(rc?(100*top3/rc).toFixed(1):"0.0")+"% of attributed cost — optimise there first; the long tail is rounding.");
    if(Math.abs(ru-cr)/cr>0.05)L.push("Note: attributed units ("+ru.toLocaleString()+") differ from period units ("+cr.toLocaleString()+") by >5% — shares above are of attributed cost, not the whole bill. Reconcile before chargeback.");
    /* rollup by prefix before / or : */
    var groups={};rows.forEach(function(r){var g=r.name.split(/[/:]/)[0];if(g!==r.name){groups[g]=groups[g]||{cost:0,q:0};groups[g].cost+=r.cost;groups[g].q+=r.q;}});
    var gk=Object.keys(groups);
    if(gk.length>1){L.push("Rollup by prefix:");gk.sort(function(a,b){return groups[b].cost-groups[a].cost;}).forEach(function(g){
      L.push("  "+g+": "+money(groups[g].cost)+" ("+(rc?(100*groups[g].cost/rc).toFixed(1):"0.0")+"%), "+perQ(groups[g].cost/groups[g].q)+"/query");});}
  }
  if(cache>0||prune>0||idle>0){
    L.push("","Optimization scenarios (each alone, then combined multiplicatively — savings do not add):");
    if(idle>0)L.push("  Kill the idle tail (auto-suspend 60s / right-size): save "+money(total*idle/100)+" ("+idle+"%) -> "+money(total*(1-idle/100)));
    if(cache>0)L.push("  Result-cache hits on "+cache+"% of repeated queries: save "+money(total*cache/100)+" -> "+money(total*(1-cache/100))+" (Snowflake/BigQuery cache is free; Databricks: Photon/result cache varies)");
    if(prune>0)L.push("  Partition/cluster pruning cutting scanned data "+prune+"%: save "+money(total*prune/100)+" -> "+money(total*(1-prune/100)));
    var combined=total*(1-idle/100)*(1-cache/100)*(1-prune/100);
    L.push("  Combined: "+money(combined)+" (save "+money(total-combined)+", "+(100*(1-combined/total)).toFixed(1)+"%), cost/query "+perQ(combined/q)+") — assumes each saving cuts billed units linearly; cache/pruning only save money if the warehouse can suspend or downsize.");
  }
  L.push("","Rate check: $"+p+" per "+unit+" for "+engine+" — switching engine does not auto-change the $/unit box; set it to your contract rate (e.g. BigQuery on-demand list is $6.25/TB).",
    "Use credits from ACCOUNT_USAGE.WAREHOUSE_METERING_HISTORY (QUERY_HISTORY itself carries no credits column — attribute it with the Warehouse Cost Analysis tool) or jobs bytes billed (BigQuery) for the real numerator — averages hide the 10 queries that cost 80%.");
  return L.join("\n");
 }});
