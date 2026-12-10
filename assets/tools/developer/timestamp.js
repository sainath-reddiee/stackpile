/* Stackpile tool: timestamp (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("timestamp",{id:"timestamp",cat:"Developer",name:"Timestamp Converter",desc:"Convert a Unix epoch to a readable date, or a date/time to epoch — seconds, milliseconds, microseconds and nanoseconds are detected from the digit count, shown in your local timezone and UTC, with a relative 'time ago / from now' line.",
 sample:"1796751407",
 run:function(inp){
   var v=inp.trim(),out=[];
   function rel(ms){var diff=ms-Date.now(),past=diff<0,a=Math.abs(diff),s=Math.floor(a/1000);
     function u(n,u2){return n+" "+u2+(n===1?"":"s");}
     var txt=s<60?u(s,"second"):s<3600?u(Math.floor(s/60),"minute"):s<86400?u(Math.floor(s/3600),"hour"):s<2592000?u(Math.floor(s/86400),"day"):s<31557600?u(Math.floor(s/2592000),"month"):u(Math.floor(s/31557600),"year");
     return past?txt+" ago":"in "+txt;}
   function show(d,unit){out.push("Detected unit:      "+unit,"Local:  "+d.toLocaleString(undefined,{weekday:"short",year:"numeric",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"}),"UTC:    "+d.toUTCString(),"ISO:    "+d.toISOString(),"Relative: "+rel(d.getTime()),"Epoch seconds:      "+Math.floor(d.getTime()/1000),"Epoch milliseconds: "+d.getTime());}
   if(/^-?\d+$/.test(v)){ var digits=v.replace("-","").length; var n=Number(v); var ms,unit;
     if(digits>=18){ms=Math.floor(n/1e6);unit="nanoseconds";}
     else if(digits>=15){ms=Math.floor(n/1e3);unit="microseconds";}
     else if(digits>=12){ms=n;unit="milliseconds";}
     else {ms=n*1000;unit="seconds";}
     var d=new Date(ms); if(isNaN(d)) throw new Error("That epoch is outside the range JavaScript dates can show.");
     show(d,unit);
   } else { var d2=new Date(v); if(isNaN(d2)) throw new Error("Enter epoch digits, or a date like 2026-12-08 09:30.");
     show(d2,"date / time input"); }
   return out.join("\n");
 }});
