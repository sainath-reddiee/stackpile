/* Stackpile tool: conversion-rate (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("conversion-rate",{id:"conversion-rate",cat:"Business & Finance",name:"Conversion Rate Calculator",desc:"Conversions as a share of visitors — and the reverse question every target asks: how many conversions (or visitors) a goal rate actually needs. The CTR / CPC / CPM / ROAS family lives in the Ad Metrics Calculator; this is the funnel one.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="cvVisits">Visitors / sessions</label><input type="number" id="cvVisits" value="10000" min="0"></div><div><label class="f" for="cvConv">Conversions</label><input type="number" id="cvConv" value="240" min="0"></div><div><label class="f" for="cvTarget">Target rate (%)</label><input type="number" id="cvTarget" value="4" min="0" step="0.1"></div></div>',
 run:function(){
   var v=parseFloat(($("cvVisits")&&$("cvVisits").value)||"0")||0,c=parseFloat(($("cvConv")&&$("cvConv").value)||"0")||0,t=parseFloat(($("cvTarget")&&$("cvTarget").value)||"0")||0;
   if(!v)throw new Error("Enter the visitor count.");
   var rate=c/v*100;
   var lines=["Conversion rate: "+c.toLocaleString()+" ÷ "+v.toLocaleString()+" = "+rate.toFixed(2)+"%","Non-converting visitors: "+(v-c).toLocaleString()+" ("+(100-rate).toFixed(2)+"%)"];
   if(t>0){var need=Math.ceil(v*t/100);lines.push("","To hit "+t+"% at this traffic: "+need.toLocaleString()+" conversions ("+(need-c>0?"+"+(need-c).toLocaleString()+" more than now":"already there"),"At the current "+rate.toFixed(2)+"% rate, "+t+"% worth of conversions needs "+Math.ceil(c/(t/100)).toLocaleString()+" visitors.");}
   return lines.join("\n");
 }});
