/* Stackpile tool: file-cost-analysis (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("file-cost-analysis",{id:"file-cost-analysis",cat:"Data Engineering",name:"Warehouse Cost Analysis (from ACCOUNT_USAGE Export)",desc:"Drop a Snowflake ACCOUNT_USAGE export — QUERY_HISTORY or WAREHOUSE_METERING_HISTORY as CSV or JSON — or a BigQuery / Databricks job-history export, and get the cost breakdown a live connection would give you: totals, cost by warehouse, by user and by day, the most expensive queries, and waste flags. If the export carries credits (metering history) the money is exact at your credit price, with Snowflake's daily 10% cloud-services allowance applied (CREDITS_USED already includes cloud services, so they are never added twice); if it carries only query timings (query history) the tool attributes cost by wall-clock busy intervals — overlapping queries share the hour instead of each paying for it — using each row's WAREHOUSE_SIZE when present, and labels the result an estimate with the method printed. The file never leaves your device — there is no warehouse connection behind this tool.",noInput:true,hideTextUI:true,widget:"filecost",
 extras:'<label class="f" for="fcFile">Export file (.csv, .tsv or .json) — or paste the export in the box below</label><input type="file" id="fcFile" accept=".csv,.tsv,.txt,.json">'
 +'<div class="sf-row"><div><label class="f" for="fcKind">Export type</label><select id="fcKind"><option value="auto">Auto-detect from the columns</option><option value="metering">Snowflake WAREHOUSE_METERING_HISTORY (has credits)</option><option value="query">Snowflake QUERY_HISTORY (timings, no credits)</option><option value="bigquery">BigQuery job history (bytes billed)</option><option value="generic">Generic (any credits / bytes / duration columns)</option></select></div><div><label class="f" for="fcSize">Warehouse size (query-history estimate)</label><select id="fcSize"><option value="1">X-Small — 1 credit/hr</option><option value="2">Small — 2 credits/hr</option><option value="4" selected>Medium — 4 credits/hr</option><option value="8">Large — 8 credits/hr</option><option value="16">X-Large — 16 credits/hr</option><option value="32">2X-Large — 32 credits/hr</option></select></div><div><label class="f" for="fcPrice">Price — $ per credit (or $ per TB billed)</label><input type="number" id="fcPrice" value="3.00" step="0.05" min="0"></div></div>'
 +'<label class="f" for="fcIn">Export contents</label><textarea id="fcIn" spellcheck="false" style="min-height:150px" placeholder="Paste CSV or JSON here, or pick the file above."></textarea>'
 +'<div class="actions"><button type="button" class="act" id="fcRun">Analyse cost</button><button type="button" class="act2" id="fcSample">Load sample QUERY_HISTORY</button><button type="button" class="act2" id="fcCsv">Download breakdown (CSV)</button></div>'
 +'<p class="msg" id="fcMsg">Nothing is uploaded and nothing connects to a warehouse — the export is parsed locally.</p>'
 +'<div class="wbox" id="fcSummary" hidden></div><div id="fcTables"></div>'
 +'<label class="f" for="fcOut">Cost report</label><textarea id="fcOut" class="out" readonly spellcheck="false" style="min-height:200px" placeholder="The full report lands here."></textarea>',
 run:function(inp){
  /* Storage-format cost model (the widget above analyses real exports;
     this models a dataset before you land it).
     Input key=value pairs, comma/newline separated:
       size_tb=10            raw/uncompressed size (required, >0)
       format=parquet        csv|json|parquet|orc|avro|delta|iceberg
       compression=zstd      none|snappy|gzip|zstd|lz4
       engine=bigquery       snowflake|bigquery|athena|databricks
       queries_per_day=200   scan_pct=5 (share of stored data each query reads)
       storage_usd_tb_month=23   scan_usd_tb=6.25 (override engine defaults)
       warehouse_credits_hr=4    seconds_per_query=30 (snowflake/databricks)
       dbu_per_hour=10           price_per_unit=3 (credit/DBU $)
       growth_pct_month=5        months=12
     Ratios are labelled planning estimates, not measurements. */
  var kv={},detected=[];
  var rawInp=String(inp==null?"":inp).trim();
  if(rawInp.charAt(0)==="{"||rawInp.charAt(0)==="["){
    var jj;try{jj=JSON.parse(rawInp);}catch(e){throw new Error("That looks like JSON but does not parse: "+e.message+' — use {"size_tb":10,"format":"parquet"} or key=value pairs.');}
    if(Array.isArray(jj)||!jj||typeof jj!=="object")throw new Error('JSON input must be one object, e.g. {"size_tb":10,"format":"parquet","queries_per_day":200,"scan_pct":5}.');
    Object.keys(jj).forEach(function(k){kv[k.toLowerCase()]=String(jj[k]);});
    detected.push("JSON object ("+Object.keys(jj).join(", ")+")");
    rawInp="";
  }else if(rawInp&&!/^[a-z_]+\s*=/i.test(rawInp)){
    /* plain-English figures: "10 TB parquet dataset, 200 queries per day scanning 5% on bigquery" */
    var em;
    if(em=rawInp.match(/([\d,]+(?:\.\d+)?)\s*TB\b/i))kv.size_tb=em[1].replace(/,/g,"");
    else if(em=rawInp.match(/([\d,]+(?:\.\d+)?)\s*GB\b/i))kv.size_tb=String(parseFloat(em[1].replace(/,/g,""))/1024);
    if(em=rawInp.match(/\b(parquet|orc|avro|delta|iceberg|csv|json)\b/i))kv.format=em[1].toLowerCase();
    if(em=rawInp.match(/\b(zstd|snappy|gzip|lz4)\b/i))kv.compression=em[1].toLowerCase();
    if(em=rawInp.match(/\b(snowflake|bigquery|athena|databricks)\b/i))kv.engine=em[1].toLowerCase();
    if(em=rawInp.match(/([\d,]+)\s*queries?\s*(?:a|per|\/)\s*day/i))kv.queries_per_day=em[1].replace(/,/g,"");
    if(em=rawInp.match(/scan(?:ning|s)?\s*([\d.]+)\s*%/i))kv.scan_pct=em[1];
    if(Object.keys(kv).length){detected.push("plain-English figures ("+Object.keys(kv).map(function(k){return k+"="+kv[k];}).join(", ")+")");rawInp="";}
  }
  rawInp.split(/[,\n;]+/).map(function(x){return x.trim();}).filter(Boolean).forEach(function(tok){
    var m=tok.match(/^([a-z_]+)\s*=\s*(\S+)$/i);
    if(!m)throw new Error("Use key=value pairs, e.g. size_tb=10, format=parquet, compression=zstd, engine=bigquery, queries_per_day=200, scan_pct=5 — got '"+tok+"'.");
    var k=m[1].toLowerCase();
    if(k in kv)throw new Error("Option '"+k+"' given twice.");
    kv[k]=m[2];
  });
  var KNOWN=["size_tb","format","compression","engine","queries_per_day","scan_pct","storage_usd_tb_month","scan_usd_tb","warehouse_credits_hr","seconds_per_query","dbu_per_hour","price_per_unit","growth_pct_month","months"];
  Object.keys(kv).forEach(function(k){if(KNOWN.indexOf(k)<0)throw new Error("Unknown option '"+k+"' — supported: "+KNOWN.join(", ")+".");});
  function num(k,def,min,max,whole){
    if(kv[k]===undefined){if(def===undefined)throw new Error("Option "+k+" is required (e.g. "+k+"=10).");return def;}
    if(!/^-?\d+(\.\d+)?$/.test(kv[k]))throw new Error("Option "+k+" must be a plain number — got '"+kv[k]+"'.");
    var v=Number(kv[k]);
    if(whole&&Math.floor(v)!==v)throw new Error("Option "+k+" must be a whole number — got "+v+".");
    if(v<min||v>max)throw new Error("Option "+k+" must be between "+min+" and "+max+" — got "+v+".");
    return v;
  }
  var sizeTb=num("size_tb",undefined,0.000001,1000000);
  var format=(kv.format||"parquet").toLowerCase(),codec=(kv.compression||"zstd").toLowerCase(),engine=(kv.engine||"bigquery").toLowerCase();
  /* stored fraction of raw size by format at snappy-class compression (planning estimates) */
  var FORMAT={csv:1.0,json:1.15,avro:0.55,parquet:0.32,orc:0.30,delta:0.34,iceberg:0.34};
  var CODEC={none:1.6,snappy:1.0,lz4:0.97,gzip:0.82,zstd:0.78};
  if(!(format in FORMAT))throw new Error("format must be csv, json, avro, parquet, orc, delta or iceberg — got '"+format+"'.");
  if(!(codec in CODEC))throw new Error("compression must be none, snappy, lz4, gzip or zstd — got '"+codec+"'.");
  if(["snowflake","bigquery","athena","databricks"].indexOf(engine)<0)throw new Error("engine must be snowflake, bigquery, athena or databricks — got '"+engine+"'.");
  if((format==="csv"||format==="json")&&codec!=="none"&&codec!=="gzip")throw new Error(format+" with "+codec+": row formats in object storage are effectively gzip-or-nothing for scan engines — use compression=gzip or none, or switch format=parquet.");
  var qpd=num("queries_per_day",0,0,10000000,true);
  var scanPct=num("scan_pct",100,0,100);
  var months=num("months",12,1,120,true);
  var growth=num("growth_pct_month",0,0,100);
  var DEF={snowflake:{storage:23,scan:null},bigquery:{storage:20,scan:6.25},athena:{storage:23,scan:5},databricks:{storage:23,scan:null}};
  var storageRate=num("storage_usd_tb_month",DEF[engine].storage,0,10000);
  var scanRate=kv.scan_usd_tb!==undefined?num("scan_usd_tb",undefined,0,10000):DEF[engine].scan;
  function storedTb(fmt,cd){return sizeTb*FORMAT[fmt]*CODEC[cd];}
  function money(v){if(!isFinite(v)||Math.abs(v)>1e15)throw new Error("Result overflowed sane money — growth/size inputs compound past any real bill; check growth_pct_month and months.");var d=Math.abs(v)>0&&Math.abs(v)<0.01?6:2;return "$"+v.toLocaleString(undefined,{minimumFractionDigits:d,maximumFractionDigits:d});}
  var stored=storedTb(format,codec);
  var assumed=[];
  if(kv.format===undefined)assumed.push("format=parquet");
  if(kv.compression===undefined)assumed.push("compression=zstd");
  if(kv.engine===undefined)assumed.push("engine=bigquery");
  if(kv.queries_per_day===undefined)assumed.push("queries_per_day=0 (storage only)");
  if(kv.queries_per_day!==undefined&&kv.scan_pct===undefined)assumed.push("scan_pct=100 (every query reads the whole stored dataset)");
  if(kv.storage_usd_tb_month===undefined)assumed.push("storage_usd_tb_month="+storageRate+" ("+engine+" default)");
  if((engine==="bigquery"||engine==="athena")&&kv.scan_usd_tb===undefined)assumed.push("scan_usd_tb="+scanRate+" ("+engine+" default)");
  if(kv.months===undefined)assumed.push("months=12");
  if(kv.growth_pct_month===undefined)assumed.push("growth_pct_month=0");
  var L=[];
  if(detected.length)L.push("Detected: "+detected.join("; ")+" — edit input to use labelled key=value pairs.");
  L.push("Assumed defaults (not in your input): "+(assumed.length?assumed.join(", "):"none")+".");
  L.push("Dataset: "+sizeTb+" TB raw -> "+stored.toFixed(3)+" TB stored as "+format+"/"+codec+
      " ("+(100*stored/sizeTb).toFixed(1)+"% of raw; ratio is a planning estimate — measure on a sample before committing).",
    "Storage: "+money(stored*storageRate)+"/month at $"+storageRate+"/TB-month ("+(kv.storage_usd_tb_month!==undefined?"your override":engine+" default; override storage_usd_tb_month")+").");
  var scanMonthly=null;
  if(qpd>0){
    var scannedPerQuery=stored*scanPct/100;
    if(engine==="bigquery"||engine==="athena"){
      var billed=Math.max(scannedPerQuery,10/1048576); /* 10 MB minimum billed per query (BQ/Athena) */
      scanMonthly=qpd*30*billed*scanRate;
      L.push("Scan: "+qpd+" queries/day x "+scanPct+"% of "+stored.toFixed(3)+" TB = "+billed.toFixed(4)+" TB billed/query"+
        (billed>scannedPerQuery?" (10 MB minimum billed applies)":"")+" -> "+money(scanMonthly)+"/month at $"+scanRate+"/TB scanned.");
    }else{
      var unitsPerHour=engine==="snowflake"?num("warehouse_credits_hr",4,0.01,512):num("dbu_per_hour",10,0.01,10000);
      var secs=num("seconds_per_query",30,0.1,86400),price=num("price_per_unit",engine==="databricks"?0.55:3,0.01,1000);
      var unitName=engine==="snowflake"?"credits":"DBUs";
      scanMonthly=qpd*30*unitsPerHour*(secs/3600)*price;
      L.push("Compute: "+qpd+" queries/day x "+secs+"s on "+unitsPerHour+" "+unitName+"/hr = "+
        (qpd*30*unitsPerHour*secs/3600).toFixed(1)+" "+unitName+"/month -> "+money(scanMonthly)+"/month at $"+price+"/"+unitName.replace(/s$/,"")+
        ". (Scan size drives seconds — pruning shows up here, not in a per-TB line.)");
    }
  }else L.push("Scan/compute: queries_per_day=0 — storage-only model. Add queries_per_day + scan_pct for query cost.");
  var monthly=stored*storageRate+(scanMonthly||0);
  L.push("Total: "+money(monthly)+"/month at today's size.");
  if(growth>0){
    var tot=0,sz=stored;
    for(var i=0;i<months;i++){tot+=sz*storageRate+(scanMonthly?scanMonthly*Math.pow(1+growth/100,i):0);sz*=1+growth/100;}
    if(!isFinite(sz)||sz>1e12)throw new Error("Growth compounds to an absurd stored size ("+sz.toExponential(2)+" TB) — check growth_pct_month and months.");
    L.push("Growth "+growth+"%/month over "+months+" months: "+money(tot)+" cumulative; stored size reaches "+sz.toFixed(2)+" TB. (Scan cost scaled with size; partition pruning that holds scan_pct flat is what keeps this linear.)");
  }else L.push("Flat size over "+months+" months: "+money(monthly*months)+" cumulative.");
  L.push("","Format comparison (same raw data, zstd where legal, storage/month):");
  ["csv","json","avro","parquet","orc","delta","iceberg"].forEach(function(f){
    var cd=(f==="csv"||f==="json")?"gzip":"zstd",tb=storedTb(f,cd);
    L.push("  "+f+" ("+cd+"): "+tb.toFixed(3)+" TB, "+money(tb*storageRate)+"/month"+(f===format?"  <- selected":""));
  });
  if(format==="csv"||format==="json"){
    var pq=storedTb("parquet","zstd");
    L.push("Switching "+format+" -> parquet/zstd saves "+money((stored-pq)*storageRate)+"/month storage"+
      (qpd>0&&(engine==="bigquery"||engine==="athena")?" and cuts scanned bytes ~"+Math.round(100*(1-pq/stored))+"% before column pruning":"")+
      " — usually the single biggest lever in this model.");
  }
  if(qpd>0&&scanPct>=50)L.push("Warning: scan_pct="+scanPct+"% means queries read most of the dataset — partitioning/clustering to single-digit scan_pct beats any format change.");
  L.push("","Estimates only: compression ratios vary 2-5x by data entropy; validate with a 1% sample converted both ways.");
  return L.join("\n");
 }
});
