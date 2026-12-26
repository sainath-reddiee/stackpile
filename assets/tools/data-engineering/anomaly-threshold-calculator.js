/* Stackpile tool: anomaly-threshold-calculator (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("anomaly-threshold-calculator",{id:"anomaly-threshold-calculator",cat:"Data Engineering",name:"Anomaly Threshold Calculator",desc:"Turn a metric history into anomaly thresholds — mean/SD, median/MAD and IQR fences, plus a ready Soda/SQL check. Paste numbers or a CSV.",
 sample:"day,row_count\n2026-12-01,10240\n2026-12-02,10180\n2026-12-03,10310\n2026-12-04,10090\n2026-12-05,10220\n2026-12-06,10150\n2026-12-07,4100\n2026-12-08,10260\n2026-12-09,10190\n2026-12-10,10340",
 run:function(inp){
  var text=String(inp==null?"":inp).trim();
  if(!text)throw new Error("Paste a metric history: numbers (comma, space or newline separated), a CSV with a numeric column, or 'mean 100, sd 15' if that is all you have.");
  function fmt(n){if(!isFinite(n))return String(n);var a=Math.abs(n);
    if(a!==0&&(a>=1e12||a<0.0001))return n.toExponential(4);
    return String(Math.round(n*10000)/10000);}
  function numTok(t){
    var s=String(t).trim().replace(/^[$\u20ac\u00a3\u20b9]|,$/g,"").replace(/%$/,"");
    if(/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s))s=s.replace(/,/g,"");
    if(!/^-?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s))return null;
    var v=Number(s);return isFinite(v)?v:null;
  }
  function stats(vals){
    var n=vals.length,sorted=vals.slice().sort(function(a,b){return a-b;});
    var mean=vals.reduce(function(a,b){return a+b;},0)/n;
    var ss=vals.reduce(function(a,b){return a+(b-mean)*(b-mean);},0);
    var popSd=Math.sqrt(ss/n),sampSd=n>1?Math.sqrt(ss/(n-1)):0;
    function q(p){var i=(n-1)*p,lo=Math.floor(i),hi=Math.ceil(i);return sorted[lo]+(sorted[hi]-sorted[lo])*(i-lo);}
    var median=q(0.5),q1=q(0.25),q3=q(0.75),iqr=q3-q1;
    var devs=vals.map(function(v){return Math.abs(v-median);}).sort(function(a,b){return a-b;});
    var mad=n%2?devs[(n-1)/2]:(devs[n/2-1]+devs[n/2])/2;
    return {n:n,sorted:sorted,mean:mean,popSd:popSd,sampSd:sampSd,median:median,q1:q1,q3:q3,iqr:iqr,mad:mad,min:sorted[0],max:sorted[n-1]};
  }
  function checks(col,lo,hi,label){
    var c=/^[A-Za-z_][A-Za-z0-9_]*$/.test(col)?col:'"'+col.replace(/"/g,'""')+'"';
    return ["Check ("+label+") — replace your_table / "+col+" with the real names:",
      "  SQL:  SELECT COUNT(*) AS failures FROM your_table WHERE "+c+" < "+fmt(lo)+" OR "+c+" > "+fmt(hi)+";  -- expect 0",
      "  SodaCL:",
      "    checks for your_table:",
      "      - failed rows:",
      "          name: "+col+" within anomaly thresholds",
      "          fail condition: "+c+" < "+fmt(lo)+" or "+c+" > "+fmt(hi)];
  }
  function report(col,vals,labels){
    var s=stats(vals),out=[];
    out.push("Column '"+col+"': n="+s.n+" · min "+fmt(s.min)+" · max "+fmt(s.max));
    out.push("  mean "+fmt(s.mean)+" · sample SD "+fmt(s.sampSd)+" · population SD "+fmt(s.popSd)+(s.mean!==0?" · CV "+fmt(Math.abs(s.sampSd/s.mean)*100)+"%":""));
    out.push("  median "+fmt(s.median)+" · MAD "+fmt(s.mad)+" · Q1 "+fmt(s.q1)+" · Q3 "+fmt(s.q3)+" · IQR "+fmt(s.iqr));
    if(Math.abs(s.mean-s.median)>0.5*s.sampSd&&s.sampSd>0)
      out.push("  ⚠ Mean and median differ by more than 0.5 SD — the series is skewed or has outliers; prefer the median/MAD or IQR thresholds over z-score here.");
    if(s.sampSd===0){
      out.push("  ⚠ Every value is identical ("+fmt(s.mean)+") — SD/MAD/IQR are all 0, so any deviation is anomalous by construction. Threshold = exactly "+fmt(s.mean)+"; if this metric should vary, check the pipeline is not stuck repeating a value.");
      return out.concat(checks(col,s.mean,s.mean,"constant series"));
    }
    out.push("  z-score thresholds (mean ± k·sample SD):");
    [2,2.5,3].forEach(function(k){
      out.push("    ±"+k+"σ: ["+fmt(s.mean-k*s.sampSd)+", "+fmt(s.mean+k*s.sampSd)+"]"+(k===3?"  ← usual alert line (≈0.3% false alarms if roughly normal)":k===2?"  (≈5% false alarms if roughly normal — noisy for daily checks)":""));
    });
    var madLo=s.median-3.5*1.4826*s.mad,madHi=s.median+3.5*1.4826*s.mad;
    if(s.mad>0)out.push("  Modified z (median ± 3.5·1.4826·MAD, robust to outliers): ["+fmt(madLo)+", "+fmt(madHi)+"]");
    else out.push("  Modified z: MAD is 0 (over half the values equal the median) — that threshold collapses to the median, so use IQR or z-score instead.");
    var iqrLo=s.q1-1.5*s.iqr,iqrHi=s.q3+1.5*s.iqr;
    out.push("  IQR fences: 1.5·IQR ["+fmt(iqrLo)+", "+fmt(iqrHi)+"] · 3·IQR (extreme) ["+fmt(s.q1-3*s.iqr)+", "+fmt(s.q3+3*s.iqr)+"]");
    var outliers=[];
    vals.forEach(function(v,i){
      var z=(v-s.mean)/s.sampSd,tags=[];
      if(Math.abs(z)>3)tags.push("z="+fmt(z));
      if(v<iqrLo||v>iqrHi)tags.push("outside 1.5·IQR");
      if(s.mad>0&&(v<madLo||v>madHi))tags.push("outside MAD band");
      if(tags.length)outliers.push("    "+(labels&&labels[i]?labels[i]+" = ":"#"+(i+1)+" = ")+fmt(v)+" ("+tags.join(", ")+")");
    });
    out.push(outliers.length?"  Outliers in the history you pasted ("+outliers.length+" of "+s.n+") — exclude known incidents before freezing thresholds, or they widen every band:":"  No outliers in the pasted history by z>3, IQR or MAD — thresholds above are not being stretched by a past incident.");
    out=out.concat(outliers);
    if(s.n<14)out.push("  Note: n="+s.n+" is a short history — thresholds will move as more days land; 28+ points (4 weekly cycles) is a steadier base for a daily metric.");
    var recLo,recHi,recWhy;
    if(s.mad>0){recLo=madLo;recHi=madHi;recWhy="median/MAD — one bad day in the history does not widen it";}
    else if(s.iqr>0){recLo=iqrLo;recHi=iqrHi;recWhy="IQR fences (MAD is 0)";}
    else{recLo=s.mean-3*s.sampSd;recHi=s.mean+3*s.sampSd;recWhy="\u00b13\u03c3 z-score — MAD and IQR are both 0 (over half the values equal the median), so their bands collapse to a point and would alert on any real variation";}
    out.push("  Recommended alert band: ["+fmt(recLo)+", "+fmt(recHi)+"] ("+recWhy+")");
    return out.concat(checks(col,recLo,recHi,"recommended band"));
  }
  /* JSON route: [100,110,...], {"row_count":[...]}, [{"day":..,"row_count":100},...] */
  if(/^[\[{]/.test(text)){
    var parsed;try{parsed=JSON.parse(text);}catch(e){throw new Error("That starts like JSON but does not parse ("+e.message+") — paste a JSON array of numbers, an object of numeric arrays, or plain numbers/CSV.");}
    var jcols=[];
    function jnums(a){return Array.isArray(a)&&a.length>=3&&a.every(function(v){return typeof v==="number"&&isFinite(v);})?a:null;}
    if(Array.isArray(parsed)&&jnums(parsed))jcols.push({name:"value",vals:parsed,labels:parsed.map(function(_,i){return "#"+(i+1);})});
    else if(Array.isArray(parsed)&&parsed.length>=3&&parsed.every(function(r){return r&&typeof r==="object"&&!Array.isArray(r);})){
      var keys=[];parsed.forEach(function(r){Object.keys(r).forEach(function(k){if(keys.indexOf(k)<0)keys.push(k);});});
      keys.forEach(function(k){var vs=parsed.map(function(r){return r[k];});if(jnums(vs))jcols.push({name:k,vals:vs,labels:parsed.map(function(r,i){var lab=keys.map(function(k2){return r[k2];}).find(function(v){return typeof v==="string";});return lab||"row "+(i+1);})});});
    }else if(parsed&&typeof parsed==="object"&&!Array.isArray(parsed)){
      Object.keys(parsed).forEach(function(k){var vs=jnums(parsed[k]);if(vs)jcols.push({name:k,vals:vs,labels:vs.map(function(_,i){return "#"+(i+1);})});});
    }
    if(!jcols.length)throw new Error("JSON parsed but no numeric series with at least 3 values found — use [100,110,90], {\"row_count\":[100,110,90]}, or an array of row objects with a numeric field.");
    var jout=["Detected: JSON — analysed "+jcols.length+" numeric series.",""];
    jcols.slice(0,6).forEach(function(c,i){if(i)jout.push("");jout=jout.concat(report(c.name,c.vals,c.labels));});
    return jout.join("\n");
  }
  /* English mean/sd mode */
  var meanM=text.match(/\b(?:mean|average|avg|mu)\b\s*(?:is|=|:)?\s*(-?[\d,]*\.?\d+(?:[eE][+-]?\d+)?)/i);
  var sdM=text.match(/\b(?:sd|std(?:dev)?|standard\s+deviation|sigma)\b\s*(?:is|=|:)?\s*(-?[\d,]*\.?\d+(?:[eE][+-]?\d+)?)/i);
  var sigmaM=text.match(/(\d+(?:\.\d+)?)\s*(?:sigma|σ|standard\s+deviations?)/i);
  if(meanM||sdM){
    if(!meanM)throw new Error("Found a standard deviation but no mean — give both, e.g. 'mean 100, sd 15', or paste the raw numbers.");
    if(!sdM)throw new Error("Found a mean ("+meanM[1]+") but no standard deviation — thresholds need spread: 'mean "+meanM[1]+", sd 15', or paste the raw numbers and I will compute both.");
    var mean=numTok(meanM[1]),sd=numTok(sdM[1]);
    if(mean===null)throw new Error("Mean '"+meanM[1]+"' is not a number I can use.");
    if(sd===null||sd<=0)throw new Error("Standard deviation must be a number greater than 0, got '"+sdM[1]+"' — an SD of 0 or negative cannot produce thresholds (check for a typo; if the metric truly never varies, alert on any change from the mean).");
    var ks=[2,2.5,3];
    if(sigmaM){var k0=Number(sigmaM[1]);if(!(k0>0&&k0<=10))throw new Error("Sigma multiplier '"+sigmaM[1]+"' is out of range — use something between 0 and 10, typically 2–3.");if(ks.indexOf(k0)<0)ks.push(k0);ks.sort(function(a,b){return a-b;});}
    var out=["Detected: mean/SD summary in words (mean "+fmt(mean)+", SD "+fmt(sd)+") — z-score thresholds only; median/MAD/IQR need the raw history, so none are invented here.","",
      "z-score thresholds (mean ± k·SD):"];
    ks.forEach(function(k){out.push("  ±"+k+"σ: ["+fmt(mean-k*sd)+", "+fmt(mean+k*sd)+"]"+(sigmaM&&k===Number(sigmaM[1])?"  ← the "+k+"σ line you asked for":""));});
    if(mean!==0)out.push("Coefficient of variation: "+fmt(Math.abs(sd/mean)*100)+"%"+(Math.abs(sd/mean)>0.5?" — very volatile relative to its mean; a ±3σ band will be wide and slow to fire, consider alerting on % change vs a rolling median instead.":"."));
    out.push("","Assumes roughly normal variation around a stable mean. If the metric has weekly seasonality (weekday/weekend), a single band false-alarms every weekend — compute thresholds per day-of-week from raw history instead.","");
    return out.concat(checks("value",mean-3*sd,mean+3*sd,"±3σ")).join("\n");
  }
  var lines=text.split(/\r?\n/).map(function(s){return s.trim();}).filter(Boolean);
  /* CSV / TSV with header, or labelled rows */
  var delim=lines[0].indexOf("\t")>=0?"\t":lines[0].indexOf(";")>=0&&lines[0].indexOf(",")<0?";":",";
  function splitCsv(l){var cells=[],cur="",q=false;for(var i=0;i<l.length;i++){var ch=l[i];
      if(q){if(ch==='"'){if(l[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=ch;}
      else if(ch==='"'&&cur.trim()==="")q=true;
      else if(ch===delim){cells.push(cur.trim());cur="";}
      else cur+=ch;}
    cells.push(cur.trim());return cells;}
  var grid=lines.map(splitCsv);
  var isCsv=grid.length>=3&&grid[0].length>=2&&grid.every(function(r){return r.length===grid[0].length;});
  if(isCsv){
    var header=grid[0],body=grid.slice(1);
    var headerIsText=header.some(function(h){return numTok(h)===null;});
    var cols=[];
    for(var c=0;c<header.length;c++){
      var vals=[],labels=[],bad=0;
      body.forEach(function(r,i){var v=numTok(r[c]);if(v===null)bad++;else{vals.push(v);labels.push(r[0]&&c!==0?r[0]:"row "+(i+2));}});
      if(vals.length>=3&&bad<=Math.max(0,body.length-vals.length)&&vals.length>=body.length*0.8)
        cols.push({name:headerIsText?header[c]:"column_"+(c+1),vals:vals,labels:labels,skipped:bad});
    }
    if(headerIsText&&cols.length){
      var shown=cols.slice(0,6);
      var out2=["Detected: "+(delim==="\t"?"TSV":delim===";"?"semicolon CSV":"CSV")+" with header ("+header.join(", ")+") — analysed "+shown.length+" numeric column(s)"+(cols.length>shown.length?", showing first 6 of "+cols.length:"")+"; non-numeric columns used only as row labels.",""];
      shown.forEach(function(col,i){
        if(i)out2.push("");
        if(col.skipped)out2.push("Note: skipped "+col.skipped+" non-numeric/empty cell(s) in '"+col.name+"'.");
        out2=out2.concat(report(col.name,col.vals,col.labels));
      });
      return out2.join("\n");
    }
    /* headerless numeric grid: fall through to flat list if single column-ish */
    if(!headerIsText){
      var flat=[];grid.forEach(function(r){r.forEach(function(cell){var v=numTok(cell);if(v!==null)flat.push(v);});});
      if(flat.length>=3&&flat.length===grid.length*grid[0].length)
        return ["Detected: headerless numeric grid ("+grid.length+" rows × "+grid[0].length+" columns) — flattened into one series of "+flat.length+" values. Add a header row to analyse columns separately.",""].concat(report("value",flat,null)).join("\n");
    }
    throw new Error("That looks like a table ("+header.join(", ")+") but no column is mostly numeric with at least 3 values — paste the metric column itself, or a CSV like 'day,row_count' with numbers under row_count.");
  }
  /* plain number list (also 'label: value' lines) */
  var vals2=[],labels2=[],labelled=0;
  var tokens=[];
  lines.forEach(function(line){
    var m=line.match(/^([^:=,]+)[:=]\s*(.+)$/);
    if(m&&numTok(m[2])!==null&&numTok(m[1])===null){labelled++;vals2.push(numTok(m[2]));labels2.push(m[1].trim());return;}
    line.split(/[\s,;]+/).filter(Boolean).forEach(function(t){tokens.push(t);});
  });
  if(tokens.length){
    if(labelled)throw new Error("Mixed input: some lines are 'label: value' and some are bare numbers — pick one form so labels line up with values.");
    tokens.forEach(function(t){
      var v=numTok(t);
      if(v===null)throw new Error("'"+t+"' is not a number — paste only numbers (comma/space/newline separated), a CSV with a header, or 'mean 100, sd 15'. If '"+t+"' is a column header, keep the CSV header row and the rows under it.");
      vals2.push(v);labels2.push(null);
    });
  }
  if(vals2.length<3)throw new Error("Only "+vals2.length+" number(s) found — anomaly thresholds need at least 3 points, and 14–28 for anything you will alert on. Paste more history, or give 'mean X, sd Y'.");
  var det=labelled?"Detected: "+labelled+" labelled value(s) ('label: value' lines) — labels kept for outlier reporting.":
    "Detected: plain number list ("+vals2.length+" values, no labels) — treated as one metric series in the order pasted.";
  return [det,""].concat(report("value",vals2,labels2)).join("\n");
 }});
