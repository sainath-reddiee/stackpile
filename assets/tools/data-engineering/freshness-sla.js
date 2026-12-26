/* Stackpile tool: freshness-sla (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("freshness-sla",{id:"freshness-sla",cat:"Data Engineering",name:"Data Freshness SLA Calculator",desc:"How stale is a table right now, and does it breach its SLA? Paste the last-landed timestamp and the SLA in hours.",
 sample:"2026-12-08T06:30:00 | 8",
 extras:'<div class="row"><div><label class="f" for="freshTz">Timezone (IANA)</label><input type="text" id="freshTz" value="UTC" placeholder="Asia/Kolkata, America/New_York, Europe/London"></div>'
 +'<div><label class="f" for="freshNow">Now override (optional, ISO)</label><input type="text" id="freshNow" placeholder="2026-12-08T12:00:00"></div>'
 +'<div><label class="f" for="freshCadence">Landing cadence (hours, optional)</label><input type="number" id="freshCadence" min="0" step="any" placeholder="24"></div></div>'
 +'<div class="row"><div><label class="f" for="freshBizStart">Business hours start (HH:MM)</label><input type="text" id="freshBizStart" placeholder="09:00"></div>'
 +'<div><label class="f" for="freshBizEnd">Business hours end (HH:MM)</label><input type="text" id="freshBizEnd" placeholder="17:00"></div>'
 +'<div><label class="f" for="freshWeekdays">Weekdays only</label><select id="freshWeekdays"><option value="yes">yes (Mon–Fri)</option><option value="no">no (every day)</option></select></div>'
 +'<div><label class="f" for="freshSlaClock">SLA measured in</label><select id="freshSlaClock"><option value="clock">clock hours</option><option value="business">business hours</option></select></div></div>'
 +'<label class="f" for="freshHistory">History (optional — past lag hours, or past landing timestamps; one per line or comma separated)</label><textarea id="freshHistory" spellcheck="false" style="min-height:80px" placeholder="6.5, 7, 9.2, 6.8 — or landing timestamps 2026-12-06T06:30:00, 2026-12-07T06:45:00"></textarea>',
 run:function(inp){
   function val(id){if(typeof $!=="function")return "";var e=$(id);return e&&e.value!=null?String(e.value).trim():"";}
   var raw=String(inp==null?"":inp).trim();
   if(!raw)throw new Error("Use: 2026-12-08T06:30:00 | SLA hours — options after more | : tz=Asia/Kolkata, now=2026-12-08T12:00:00, cadence=24, biz=09:00-17:00, weekdays=yes, clock=business, history=6.5,7,9.2");
   var detectedNote="";
   if(raw.indexOf("|")<0){
     /* English: "last landed 2026-12-08 06:30, SLA 8 hours" */
     var tsM=raw.match(/\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:?\d{2})?/);
     var slaM=raw.match(/sla\s*(?:of\s*)?(\d+(?:\.\d+)?\s*(?:h|hr|hours?|m|min|minutes?|d|days?))/i);
     if(tsM&&slaM){detectedNote="Detected: plain-English freshness description.";
       raw=tsM[0].replace(" ","T")+" | "+slaM[1].replace(/\s+/g,"");}
   }
   var segs=raw.split("|").map(function(s){return s.trim();});
   if(segs.length<2||!segs[0]||!segs[1])throw new Error("Use: 2026-12-08T06:30:00 | SLA hours (e.g. | 8, | 30m, | 2d).");
   var opts={};
   var KNOWN={tz:1,timezone:1,now:1,cadence:1,cadence_hours:1,biz:1,business_hours:1,weekdays:1,weekdays_only:1,clock:1,sla_clock:1,history:1};
   for(var i=2;i<segs.length;i++){
     var m=segs[i].match(/^([a-z][a-z0-9_]*)\s*=\s*([\s\S]+)$/);
     if(!m)throw new Error("Option '"+segs[i]+"' is not key=value. Supported: tz, now, cadence, biz, weekdays, clock, history.");
     if(!KNOWN[m[1]])throw new Error("Unknown option '"+m[1]+"'. Supported: tz, now, cadence, biz, weekdays, clock, history.");
     if(opts[m[1]]!==undefined)throw new Error("Option '"+m[1]+"' given twice — keep one value.");
     opts[m[1]]=m[2].trim();
   }
   function pick(names,extraId,def){
     var found=null;
     names.forEach(function(n){if(opts[n]!==undefined){if(found!==null&&found!==opts[n])throw new Error("Options '"+names.join("' and '")+"' disagree — keep one.");found=opts[n];}});
     if(found!==null)return found;
     var ex=extraId?val(extraId):"";
     return ex||def;
   }
   /* ---- timezone ---- */
   var tzRaw=pick(["tz","timezone"],"freshTz","UTC");
   if(!/^(UTC|GMT|[A-Za-z_]+\/[A-Za-z0-9_+\-]+(?:\/[A-Za-z0-9_+\-]+)?)$/.test(tzRaw))
     throw new Error("Timezone '"+tzRaw+"' is not an IANA name. Use e.g. UTC, Asia/Kolkata, America/New_York, Europe/London — abbreviations like IST and offsets like +05:30 are ambiguous across daylight-saving changes, so they are refused.");
   var tz;
   try{tz=new Intl.DateTimeFormat("en-US",{timeZone:tzRaw}).resolvedOptions().timeZone;}
   catch(e){throw new Error("Timezone '"+tzRaw+"' is not a timezone this browser knows (Intl rejected it). Use an IANA name such as Asia/Kolkata or America/New_York.");}
   var dtf=new Intl.DateTimeFormat("en-US",{timeZone:tz,hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",weekday:"short"});
   function parts(ms){
     var o={};
     dtf.formatToParts(new Date(ms)).forEach(function(p){o[p.type]=p.value;});
     return {y:+o.year,mo:+o.month,d:+o.day,h:+o.hour%24,mi:+o.minute,s:+o.second,wd:o.weekday};
   }
   function wallAsUTC(p){return Date.UTC(p.y,p.mo-1,p.d,p.h,p.mi,p.s);}
   function offsetMs(ms){return wallAsUTC(parts(ms))-Math.floor(ms/1000)*1000;}
   function fmtOffset(ms){
     var mins=Math.round(offsetMs(ms)/60000),sign=mins<0?"-":"+";
     mins=Math.abs(mins);
     return "UTC"+sign+String(Math.floor(mins/60)).padStart(2,"0")+":"+String(mins%60).padStart(2,"0");
   }
   function fmt(ms){
     var p=parts(ms);
     function z(n){return String(n).padStart(2,"0");}
     return p.y+"-"+z(p.mo)+"-"+z(p.d)+" "+z(p.h)+":"+z(p.mi)+":"+z(p.s)+" "+tz+" ("+fmtOffset(ms)+", "+p.wd+")";
   }
   function fmtUTC(ms){return new Date(ms).toISOString().replace("T"," ").replace(/\.\d{3}Z$/,"Z");}
   /* wall-clock time in tz -> instant. strict: loud on DST gap/ambiguity. clamp: gap -> first valid instant. */
   function wallToInstant(wall,mode,label){
     var target=Date.UTC(wall.y,wall.mo-1,wall.d,wall.h,wall.mi,wall.s);
     var cands={};
     for(var k=-3;k<=3;k++){
       var off=offsetMs(target+k*6*3600000);
       var cand=target-off+(wall.ms||0);
       var p=parts(cand);
       if(p.y===wall.y&&p.mo===wall.mo&&p.d===wall.d&&p.h===wall.h&&p.mi===wall.mi&&p.s===wall.s)cands[cand]=1;
     }
     var list=Object.keys(cands).map(Number).sort(function(a,b){return a-b;});
     if(list.length===1)return list[0];
     if(list.length>1){
       if(mode==="clamp")return list[0];
       throw new Error(label+" falls in the repeated hour when clocks go back in "+tz+" — it happens twice. Add an explicit offset (e.g. ...-04:00 or ...-05:00) to say which one you mean.");
     }
     if(mode!=="clamp")
       throw new Error(label+" does not exist in "+tz+" — clocks jump over it (daylight-saving spring-forward). Fix the timestamp or add an explicit offset.");
     var lo=target-14*3600000,hi=target+14*3600000;
     for(var it=0;it<40&&hi-lo>1000;it++){
       var mid=Math.floor((lo+hi)/2);
       if(wallAsUTC(parts(mid))<target)lo=mid;else hi=mid;
     }
     return hi;
   }
   function parseTimestamp(text,label){
     var s=String(text).trim();
     if(/^\d{10}$/.test(s))return {ms:+s*1000,note:"epoch seconds"};
     if(/^\d{13}$/.test(s))return {ms:+s,note:"epoch milliseconds"};
     if(/^\d{4}-\d{2}-\d{2}$/.test(s))
       throw new Error(label+" '"+s+"' is a date with no time — midnight in which timezone? Give a full timestamp, e.g. "+s+"T06:30:00 with the Timezone field set, or "+s+"T06:30:00+05:30.");
     var m=s.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,6}))?)?(Z|[+-]\d{2}(?::?\d{2})?)?$/i);
     if(!m)throw new Error(label+" '"+s+"' is not an ISO timestamp. Use 2026-12-08T06:30:00 (read in the Timezone field), 2026-12-08T06:30:00+05:30, or 2026-12-08T01:00:00Z. Ambiguous forms like 08/12/2026 are refused.");
     var wall={y:+m[1],mo:+m[2],d:+m[3],h:+m[4],mi:+m[5],s:m[6]?+m[6]:0,ms:m[7]?+((m[7]+"000").slice(0,3)):0};
     var chk=new Date(Date.UTC(wall.y,wall.mo-1,wall.d));
     if(chk.getUTCFullYear()!==wall.y||chk.getUTCMonth()!==wall.mo-1||chk.getUTCDate()!==wall.d)
       throw new Error(label+" '"+s+"' is not a real calendar date.");
     if(wall.h>23||wall.mi>59||wall.s>59)
       throw new Error(label+" '"+s+"' has an impossible time of day.");
     if(m[8]){
       var off=0;
       if(!/^z$/i.test(m[8])){
         var om=m[8].match(/^([+-])(\d{2})(?::?(\d{2}))?$/);
         var oh=+om[2],omin=+(om[3]||0);
         if(omin>59||oh>14||(oh===14&&omin>0))throw new Error(label+" '"+s+"' has an impossible UTC offset '"+m[8]+"'.");
         off=(om[1]==="-"?-1:1)*(oh*60+omin)*60000;
       }
       return {ms:Date.UTC(wall.y,wall.mo-1,wall.d,wall.h,wall.mi,wall.s,wall.ms)-off,note:"explicit offset "+m[8].toUpperCase()};
     }
     return {ms:wallToInstant(wall,"strict",label+" '"+s+"'"),note:"no offset — read as wall-clock time in "+tz};
   }
   function parseDurationHours(text,label){
     var m=String(text).trim().match(/^(\d+(?:\.\d+)?|\.\d+)\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes|d|day|days)?$/i);
     if(!m)throw new Error(label+" '"+text+"' must be a positive number of hours (e.g. 8), or carry a unit (30m, 8h, 2d).");
     var n=+m[1],unit=(m[2]||"h").toLowerCase();
     var hours=unit.charAt(0)==="m"?n/60:unit.charAt(0)==="d"?n*24:n;
     if(!(hours>0))throw new Error(label+" must be greater than zero — got '"+text+"'. A zero or negative SLA breaches by construction and hides the real commitment.");
     if(hours>24*366)throw new Error(label+" '"+text+"' is over a year — check the unit; SLA/cadence values that large usually mean minutes or seconds were pasted as hours.");
     return hours;
   }
   var landedP=parseTimestamp(segs[0],"Last-landed timestamp");
   var landed=landedP.ms;
   var sla=parseDurationHours(segs[1],"SLA");
   var nowRaw=pick(["now"],"freshNow","");
   var nowP=nowRaw?parseTimestamp(nowRaw,"Now override"):null;
   var now=nowP?nowP.ms:Date.now();
   var cadenceRaw=pick(["cadence","cadence_hours"],"freshCadence","");
   var cadence=cadenceRaw?parseDurationHours(cadenceRaw,"Cadence"):null;
   var cadenceSource=cadenceRaw?"given":"";
   /* ---- business hours ---- */
   var bizRaw=pick(["biz","business_hours"],"","");
   var bizStartRaw=bizRaw?bizRaw.split("-")[0]:val("freshBizStart");
   var bizEndRaw=bizRaw?(bizRaw.split("-")[1]||""):val("freshBizEnd");
   if(bizRaw&&bizRaw.split("-").length!==2)throw new Error("biz='"+bizRaw+"' must look like biz=09:00-17:00.");
   function parseHM(text,label){
     var m=String(text).trim().match(/^(\d{1,2}):(\d{2})$/);
     if(!m||+m[1]>23||+m[2]>59)throw new Error(label+" '"+text+"' must be HH:MM in 24-hour time, e.g. 09:00.");
     return +m[1]*60+ +m[2];
   }
   var biz=null;
   if(bizStartRaw||bizEndRaw){
     if(!bizStartRaw||!bizEndRaw)throw new Error("Business hours need both a start and an end (e.g. 09:00 and 17:00) — only one was given.");
     var bs=parseHM(bizStartRaw,"Business hours start"),be=parseHM(bizEndRaw,"Business hours end");
     if(bs===be)throw new Error("Business hours start and end are both "+bizStartRaw+" — that is either a zero-length or a 24-hour window; say which by using clock hours instead.");
     biz={start:bs,end:be,overnight:be<bs};
   }
   var weekdaysRaw=pick(["weekdays","weekdays_only"],"freshWeekdays","yes").toLowerCase();
   if(!/^(yes|no|true|false)$/.test(weekdaysRaw))throw new Error("weekdays='"+weekdaysRaw+"' must be yes or no.");
   var weekdaysOnly=weekdaysRaw==="yes"||weekdaysRaw==="true";
   var clockRaw=pick(["clock","sla_clock"],"freshSlaClock","clock").toLowerCase();
   if(clockRaw!=="clock"&&clockRaw!=="business")throw new Error("clock='"+clockRaw+"' must be 'clock' or 'business'.");
   if(clockRaw==="business"&&!biz)throw new Error("SLA is measured in business hours but no business window was given — set Business hours start/end (or | biz=09:00-17:00).");
   function bizWindow(dateUTC){
     /* dateUTC: ms at UTC midnight of the tz-local calendar date the window starts on */
     var d=new Date(dateUTC),wd=d.getUTCDay();
     if(weekdaysOnly&&(wd===0||wd===6))return null;
     function wallOf(dayMs,mins){
       var dd=new Date(dayMs);
       return {y:dd.getUTCFullYear(),mo:dd.getUTCMonth()+1,d:dd.getUTCDate(),h:Math.floor(mins/60),mi:mins%60,s:0,ms:0};
     }
     var start=wallToInstant(wallOf(dateUTC,biz.start),"clamp","business start");
     var end=wallToInstant(wallOf(dateUTC+(biz.overnight?86400000:0),biz.end),"clamp","business end");
     return {start:start,end:end};
   }
   function localDateUTC(ms){var p=parts(ms);return Date.UTC(p.y,p.mo-1,p.d);}
   function businessElapsedMs(from,to){
     if(to<=from)return 0;
     var total=0,day=localDateUTC(from)-86400000,last=localDateUTC(to)+86400000,guard=0;
     while(day<=last){
       if(++guard>20000)throw new Error("Business-hours span is over ~54 years — check the landed timestamp; refusing to iterate further.");
       var w=bizWindow(day);
       if(w)total+=Math.max(0,Math.min(to,w.end)-Math.max(from,w.start));
       day+=86400000;
     }
     return total;
   }
   function addBusinessMs(from,amountMs){
     var remaining=amountMs,day=localDateUTC(from)-86400000,guard=0;
     while(true){
       if(++guard>20000)throw new Error("Business-hours SLA deadline is over ~54 years out — check the SLA and business window.");
       var w=bizWindow(day);
       if(w&&w.end>from){
         var segStart=Math.max(from,w.start),avail=w.end-segStart;
         if(remaining<=avail)return segStart+remaining;
         remaining-=avail;
       }
       day+=86400000;
     }
   }
   function nextBizStart(afterMs){
     var day=localDateUTC(afterMs)-86400000;
     for(var g=0;g<370;g++){
       var w=bizWindow(day);
       if(w&&w.end>afterMs)return Math.max(w.start,afterMs);
       day+=86400000;
     }
     throw new Error("No business window found in the next year — check the business-hours settings.");
   }
   /* ---- history ---- */
   var historyRaw=pick(["history"],"freshHistory","");
   var hist=null;
   if(historyRaw){
     var entries=historyRaw.split(/[\n;,]+/).map(function(s){return s.trim();}).filter(Boolean);
     if(!entries.length)throw new Error("History was given but contains no entries.");
     if(entries.length>10000)throw new Error("History has "+entries.length+" entries — cap is 10000; paste a representative window.");
     var isTs=function(s){return /^\d{4}-\d{2}-\d{2}[T ]/.test(s);};
     var tsCount=entries.filter(isTs).length;
     if(tsCount&&tsCount!==entries.length)
       throw new Error("History mixes lag hours and timestamps — paste one kind only: either past lag hours (6.5, 7, 9.2) or past landing timestamps, so the statistics mean one thing.");
     var lags=[],note="";
     if(tsCount){
       var stamps=entries.map(function(s){return parseTimestamp(s,"History timestamp").ms;}).sort(function(a,b){return a-b;});
       for(var si=1;si<stamps.length;si++)if(stamps[si]===stamps[si-1])throw new Error("History contains the same landing timestamp twice ("+fmtUTC(stamps[si])+") — a zero-length interval would poison the statistics.");
       if(stamps[stamps.length-1]>now)throw new Error("History contains a landing timestamp in the future ("+fmt(stamps[stamps.length-1])+") relative to now — fix the history or the Now override.");
       if(stamps.length<2)throw new Error("History has one landing timestamp — intervals need at least two landings. Paste more timestamps, or paste lag hours instead.");
       for(var sj=1;sj<stamps.length;sj++)lags.push((stamps[sj]-stamps[sj-1])/3600000);
       note="intervals between "+stamps.length+" past landings";
       if(Math.abs(stamps[stamps.length-1]-landed)>60000)note+="; note the latest history landing ("+fmt(stamps[stamps.length-1])+") differs from the last-landed input";
       if(cadence===null){
         var sorted0=lags.slice().sort(function(a,b){return a-b;});
         cadence=sorted0[Math.ceil(0.5*sorted0.length)-1];
         cadenceSource="median interval from history";
       }
     }else{
       lags=entries.map(function(s){
         if(/^0(\.0+)?\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes)?$/i.test(s))return 0;
         return parseDurationHours(s,"History lag");
       });
       note="past lag hours as pasted";
     }
     var sorted=lags.slice().sort(function(a,b){return a-b;});
     function pct(p){return sorted[Math.max(0,Math.ceil(p/100*sorted.length)-1)];}
     var mean=lags.reduce(function(a,b){return a+b;},0)/lags.length;
     var breaching=lags.filter(function(h){return h>sla;}).length;
     hist={n:lags.length,mean:mean,p50:pct(50),p95:pct(95),min:sorted[0],max:sorted[sorted.length-1],
       breachPct:breaching/lags.length*100,breaching:breaching,lags:lags,note:note};
   }
   /* ---- verdict ---- */
   function hrs(x){return (Math.round(x*100)/100).toString();}
   function human(ms){
     var mins=Math.round(Math.abs(ms)/60000);
     var d=Math.floor(mins/1440),h=Math.floor(mins%1440/60),mi=mins%60;
     var bits=[];
     if(d)bits.push(d+"d");
     if(h||d)bits.push(h+"h");
     bits.push(mi+"m");
     return bits.join(" ");
   }
   var ageMs=now-landed,ageH=ageMs/3600000;
   var deadline=clockRaw==="business"?addBusinessMs(landed,sla*3600000):landed+sla*3600000;
   var bizAgeMs=biz?businessElapsedMs(landed,now):null;
   var effectiveAgeH=clockRaw==="business"?bizAgeMs/3600000:ageH;
   var L=[];
   if(detectedNote)L.push(detectedNote);
   L.push("Last landed:  "+fmt(landed));
   L.push("              "+fmtUTC(landed)+"  ("+landedP.note+")");
   L.push("Now:          "+fmt(now)+(nowP?"  (override)":""));
   L.push("Timezone:     "+tz+(tz!==tzRaw?" (from '"+tzRaw+"')":""));
   if(ageMs<0){
     L.push("Age now:      "+hrs(ageH)+" hours (in the future)");
     L.push("SLA:          "+hrs(sla)+" "+(clockRaw==="business"?"business":"clock")+" hours");
     L.push("Status:       ⚠ FUTURE TIMESTAMP — the landed time is "+human(ageMs)+" ahead of now. That is a clock/timezone bug in the pipeline or this input, not freshness headroom; fix the timestamp before trusting any SLA reading.");
   }else{
     L.push("Age now:      "+hrs(ageH)+" clock hours ("+human(ageMs)+")");
     if(biz)L.push("Business age: "+hrs(bizAgeMs/3600000)+" business hours inside "+bizStartRaw+"–"+bizEndRaw+(biz.overnight?" (overnight)":"")+" "+tz+(weekdaysOnly?", Mon–Fri":", every day"));
     L.push("SLA:          "+hrs(sla)+" "+(clockRaw==="business"?"business":"clock")+" hours");
     if(effectiveAgeH<=sla)L.push("Status:       ✓ WITHIN SLA ("+hrs(sla-effectiveAgeH)+" "+(clockRaw==="business"?"business ":"")+"hours of headroom)");
     else L.push("Status:       ✗ BREACHED by "+hrs(effectiveAgeH-sla)+" "+(clockRaw==="business"?"business ":"")+"hours");
   }
   L.push("SLA deadline: "+fmt(deadline));
   L.push("              "+fmtUTC(deadline));
   if(cadence!==null){
     /* Whole-day cadence is a wall-clock schedule (daily 06:30 landing):
        across DST the next slot is 06:30 local, 23/25 absolute hours on.
        Sub-day cadence is absolute elapsed time. */
     var wholeDays=cadence%24===0;
     function addCadence(fromMs,k){
       if(!wholeDays)return fromMs+k*cadence*3600000;
       var q=parts(fromMs);
       return wallToInstant({y:q.y,mo:q.mo,d:q.d+k*(cadence/24),h:q.h,mi:q.mi,s:q.s,ms:0},"clamp","next landing");
     }
     var nextExpected=addCadence(landed,1);
     L.push("Cadence:      every "+hrs(cadence)+" hours"+(cadenceSource?" ("+cadenceSource+")":""));
     if(now<nextExpected){
       L.push("Next expected landing: "+fmt(nextExpected)+" (in "+human(nextExpected-now)+")");
     }else{
       var missed=wholeDays?0:Math.floor((now-landed)/(cadence*3600000));
       if(wholeDays){while(addCadence(landed,missed+1)<=now&&missed<100000)missed++;}
       var upcoming=addCadence(landed,missed+1);
       L.push("Next expected landing: "+fmt(nextExpected)+" — OVERDUE by "+human(now-nextExpected)+"; "+missed+" expected landing(s) missed since the last one");
       L.push("Next scheduled slot:   "+fmt(upcoming)+" (in "+human(upcoming-now)+")");
     }
     if(biz){
       var probe=Math.max(nextExpected,now);
       var nb=nextBizStart(probe);
       if(nb>probe)L.push("Note: that landing falls outside business hours; the next business window opens "+fmt(nb)+".");
     }
   }else{
     L.push("Next expected landing: unknown — no cadence given. Set Landing cadence (hours), | cadence=24, or paste landing-timestamp history; the SLA deadline above is the latest acceptable landing, not the expected one.");
   }
   if(hist){
     L.push("");
     L.push("History ("+hist.note+"): n="+hist.n);
     L.push("  mean "+hrs(hist.mean)+"h · p50 "+hrs(hist.p50)+"h · p95 "+hrs(hist.p95)+"h · min "+hrs(hist.min)+"h · max "+hrs(hist.max)+"h (percentiles: nearest-rank)");
     L.push("  Breached the "+hrs(sla)+"h SLA in "+hist.breaching+"/"+hist.n+" cases ("+hrs(hist.breachPct)+"%)");
     if(clockRaw==="business")L.push("  Note: SLA is in business hours, so historical lags above are read as business hours too — if they were clock hours, convert before trusting the breach rate.");
     L.push("  Projected breach risk (empirical, next landing): "+hrs(hist.breachPct)+"%"+(hist.n<10?" — small sample (n="+hist.n+"), treat as unstable":""));
     if(ageMs>=0&&effectiveAgeH<=sla){
       var survived=hist.lags.filter(function(h){return h>effectiveAgeH;});
       if(survived.length){
         var cond=survived.filter(function(h){return h>sla;}).length/survived.length*100;
         L.push("  Given the current age ("+hrs(effectiveAgeH)+"h), "+survived.length+" historical case(s) ran longer; "+hrs(cond)+"% of those went on to breach.");
       }else L.push("  Current age already exceeds every historical case — no conditional estimate is possible from this history.");
     }
     if(hist.p95>sla)L.push("  p95 ("+hrs(hist.p95)+"h) exceeds the SLA — this pipeline breaches on a normal bad day, not only on incidents.");
   }
   return L.join("\n");
 }});
