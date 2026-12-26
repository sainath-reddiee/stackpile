/* Stackpile tool: date-format-code-converter (Data Engineering). */
"use strict";
__lazyFill("date-format-code-converter",{id:"date-format-code-converter",cat:"Data Engineering",name:"Date Format Code Converter",desc:"Convert date format codes between strftime, Snowflake, BigQuery, Postgres, Java and Excel — with ambiguity warnings.",
 sample:"%Y-%m-%d %H:%M:%S",
 extras:'<div class="row"><div><label class="f" for="dfFrom">From</label><select id="dfFrom"><option value="">Auto-detect</option><option>strftime</option><option>snowflake</option><option>bigquery</option><option>postgres</option><option>java</option><option>excel</option></select></div></div>',
 run:function(inp){
  function el(id){try{var e=(typeof $==="function")?$(id):null;return e?String(e.value||"").trim():"";}catch(x){return "";}}
  var text=String(inp==null?"":inp).trim();
  if(!text)throw new Error("Paste a format string — e.g. %Y-%m-%d (strftime) or YYYY-MM-DD HH24:MI:SS (Snowflake).");
  if(text.length>200)throw new Error("Format string too long — paste only the format, not a full query.");
  var from=el("dfFrom");
  if(!from)from=/%[YymdHMSIjpbBAazf]/.test(text)?"strftime":/HH24|MI:SS|FF\d/.test(text)?"snowflake":/%E|%O/.test(text)?"bigquery":/yyyy|dd\/MM|hh:mm|HH:mm/.test(text)?"java":"snowflake";
  // token maps to canonical
  var MAPS={
   strftime:{"%Y":"YYYY","%y":"YY","%m":"MM","%d":"DD","%H":"HH24","%I":"HH12","%M":"MI","%S":"SS","%f":"FF","%p":"AM","%b":"MON","%B":"MONTH","%a":"DY","%A":"DAY","%j":"DDD","%z":"TZ","%%":"%"},
   snowflake:{YYYY:"YYYY",YY:"YY",MM:"MM",DD:"DD",HH24:"HH24",HH12:"HH12",MI:"MI",SS:"SS",FF9:"FF",FF6:"FF",FF3:"FF",FF:"FF",AM:"AM",PM:"AM",MON:"MON",MONTH:"MONTH",DY:"DY",DAY:"DAY",DDD:"DDD","TZH:TZM":"TZ",TZHTZM:"TZ"},
   bigquery:{"%E*S":"FF","%Y":"YYYY","%y":"YY","%m":"MM","%d":"DD","%H":"HH24","%I":"HH12","%M":"MI","%S":"SS","%E4Y":"YYYY","%p":"AM","%b":"MON","%B":"MONTH","%a":"DY","%A":"DAY","%j":"DDD","%z":"TZ"},
   postgres:{YYYY:"YYYY",YY:"YY",MM:"MM",DD:"DD",HH24:"HH24",HH12:"HH12",MI:"MI",SS:"SS",MS:"FF",AM:"AM",Mon:"MON",Month:"MONTH",Dy:"DY",Day:"DAY",DDD:"DDD"},
   java:{yyyy:"YYYY",yy:"YY",MM:"MM",dd:"DD",HH:"HH24",hh:"HH12",mm:"MI",ss:"SS",SSSSSS:"FF",SSS:"FF",a:"AM",MMM:"MON",MMMM:"MONTH",EEE:"DY",EEEE:"DAY",DDD:"DDD",XXX:"TZ",XX:"TZ",X:"TZ",ZZZZZ:"TZ",z:"TZ"},
   excel:{yyyy:"YYYY",yy:"YY",mm:"MM",dd:"DD",hh:"HH24",ss:"SS",mmm:"MON",mmmm:"MONTH",ddd:"DY",dddd:"DAY"}
  };
  var OUT={
   strftime:{YYYY:"%Y",YY:"%y",MM:"%m",DD:"%d",HH24:"%H",HH12:"%I",MI:"%M",SS:"%S",FF:"%f",AM:"%p",MON:"%b",MONTH:"%B",DY:"%a",DAY:"%A",DDD:"%j",TZ:"%z","%":"%%"},
   snowflake:{YYYY:"YYYY",YY:"YY",MM:"MM",DD:"DD",HH24:"HH24",HH12:"HH12",MI:"MI",SS:"SS",FF:"FF3",AM:"AM",MON:"MON",MONTH:"MONTH",DY:"DY",DAY:"DAY",DDD:"DDD",TZ:"TZH:TZM"},
   bigquery:{YYYY:"%Y",YY:"%y",MM:"%m",DD:"%d",HH24:"%H",HH12:"%I",MI:"%M",SS:"%S",FF:"%E*S",AM:"%p",MON:"%b",MONTH:"%B",DY:"%a",DAY:"%A",DDD:"%j",TZ:"%z"},
   postgres:{YYYY:"YYYY",YY:"YY",MM:"MM",DD:"DD",HH24:"HH24",HH12:"HH12",MI:"MI",SS:"SS",FF:"MS",AM:"AM",MON:"Mon",MONTH:"Month",DY:"Dy",DAY:"Day",DDD:"DDD",TZ:"OF"},
   java:{YYYY:"yyyy",YY:"yy",MM:"MM",DD:"dd",HH24:"HH",HH12:"hh",MI:"mm",SS:"ss",FF:"SSS",AM:"a",MON:"MMM",MONTH:"MMMM",DY:"EEE",DAY:"EEEE",DDD:"DDD",TZ:"XXX"},
   excel:{YYYY:"yyyy",YY:"yy",MM:"mm",DD:"dd",HH24:"hh",HH12:"hh",MI:"mm",SS:"ss",AM:"AM/PM",MON:"mmm",MONTH:"mmmm",DY:"ddd",DAY:"dddd"}
  };
  var src=MAPS[from];if(!src)throw new Error("Unknown source dialect '"+from+"'.");
  var keys=Object.keys(src).sort(function(a,b){return b.length-a.length;});
  var canon="",i=0,unknown=[];
  while(i<text.length){
    if(text[i]==="'"&&text.indexOf("'",i+1)>i){canon+="\u0003"+text.slice(i+1,text.indexOf("'",i+1))+"\u0004";i=text.indexOf("'",i+1)+1;continue;}
    var hit=null;
    for(var k=0;k<keys.length;k++){if(text.substr(i,keys[k].length)===keys[k]){hit=keys[k];break;}}
    if(hit){canon+="\u0001"+src[hit]+"\u0002";i+=hit.length;}
    else{canon+=text[i];i++;}
  }
  if(canon.indexOf("\u0001")<0)throw new Error("No recognised "+from+" format tokens in '"+text+"'. Check the From dialect.");
  var out=["Detected: "+from+" format — converted below. Watch MM (month) vs MI/mm (minutes): the classic silent-corruption swap."];
  Object.keys(OUT).forEach(function(d){
    if(d===from)return;
    var missing=[];
    var s=canon.replace(/\u0003([^\u0004]*)\u0004/g,function(_,lit){return d==="java"?"'"+lit+"'":lit;})
      .replace(/\u0001([^\u0002]+)\u0002/g,function(_,tok){
      if(OUT[d][tok])return OUT[d][tok];missing.push(tok);return "["+tok+"?]";});
    out.push(d+": "+s+(missing.length?"   (no direct equivalent: "+missing.join(", ")+")":""));
  });
  var unk=text.match(/%[A-Za-z]/g);if(unk&&from!=="snowflake"&&from!=="postgres"&&from!=="java"&&from!=="excel"){var known=Object.keys(src);var bad=unk.filter(function(u){return known.indexOf(u)<0;});if(bad.length)out.push("Warning: unrecognised token(s) "+bad.join(", ")+" left as-is — week/epoch tokens (%U %W %s) have no exact equivalent in every dialect; verify manually.");}
  if(/MM/.test(text)&&from==="java")out.push("Note: Java MM=month, mm=minutes — converted accordingly.");
  if(from==="excel")out.push("Note: Excel mm means month or minutes by position; assumed month in date part — verify time part manually.");
  return out.join("\n");
 }});
