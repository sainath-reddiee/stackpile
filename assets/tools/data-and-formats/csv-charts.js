/* Stackpile tool: csv-charts (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("csv-charts",{id:"csv-charts",cat:"Data & Formats",name:"CSV Charts",desc:"Chart a CSV in one paste: first column is the labels, the numeric columns become the series — bar, line or pie (pie uses the first numeric column). Rendered as a crisp SVG above the output; the numbers stay yours and local.",
 sample:"month,signups,upgrades\nJan,120,30\nFeb,180,44\nMar,240,61\nApr,310,80",
 extras:'<div class="row"><div><label class="f" for="ccType">Chart type</label><select id="ccType"><option value="bar">Bar</option><option value="line">Line</option><option value="pie">Pie (first numeric column)</option></select></div></div><div id="ccPrev" class="md-preview" style="min-height:120px"><p style="margin:0;color:var(--ink-2)">The chart appears here when you run the tool.</p></div>',
 run:function(inp){
   var rows=parseCsvText(inp);
   if(rows.length<3)throw new Error("Paste a CSV with a header row and at least two data rows.");
   var head=rows[0],data=rows.slice(1).filter(function(r){return r.join("").trim();});
   var type=($("ccType")&&$("ccType").value)||"bar";
   var numCols=[];for(var c=1;c<head.length;c++){if(data.every(function(r){return !isNaN(parseFloat(r[c]));}))numCols.push(c);}
   if(!numCols.length)throw new Error("No fully numeric column found after the first (labels) column.");
   var labels=data.map(function(r){return r[0];});
   var series=numCols.map(function(c){return {name:head[c],vals:data.map(function(r){return parseFloat(r[c]);})};});
   var colors=["#f2517c","#0e7a5f","#f5a623","#3a7bd5","#8e44ad","#d35400"];
   var W=720,H=360,padL=56,padB=34,padT=18,padR=14,cw=W-padL-padR,ch=H-padT-padB;
   var maxV=0;series.forEach(function(s){s.vals.forEach(function(v){if(v>maxV)maxV=v;});});
   if(maxV<=0)maxV=1;
   var svg='<svg viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto" role="img" aria-label="CSV chart">';
   svg+='<rect x="0" y="0" width="'+W+'" height="'+H+'" fill="var(--panel)"/>';
   for(var gI=0;gI<=4;gI++){var gy=padT+ch-(ch*gI/4);svg+='<line x1="'+padL+'" y1="'+gy+'" x2="'+(W-padR)+'" y2="'+gy+'" stroke="var(--line)" stroke-width="1"/><text x="'+(padL-6)+'" y="'+(gy+4)+'" font-size="11" text-anchor="end" fill="var(--ink-2)">'+(maxV*gI/4).toLocaleString(undefined,{maximumFractionDigits:1})+'</text>';}
   if(type==="pie"){
     var vals=series[0].vals,tot=vals.reduce(function(a,b){return a+b;},0)||1,ang=-Math.PI/2,cx=W/2,cy=H/2,rr=Math.min(W,H)/2-30;
     vals.forEach(function(v,i){var sweep=v/tot*Math.PI*2,x1=cx+rr*Math.cos(ang),y1=cy+rr*Math.sin(ang);ang+=sweep;var x2=cx+rr*Math.cos(ang),y2=cy+rr*Math.sin(ang);var large=sweep>Math.PI?1:0;svg+='<path d="M'+cx+','+cy+' L'+x1.toFixed(1)+','+y1.toFixed(1)+' A'+rr+','+rr+' 0 '+large+' 1 '+x2.toFixed(1)+','+y2.toFixed(1)+' Z" fill="'+colors[i%colors.length]+'" stroke="var(--panel)" stroke-width="2"><title>'+esc(labels[i])+": "+v+" ("+(v/tot*100).toFixed(1)+"%)</title></path>";});
     labels.forEach(function(l,i){svg+='<rect x="'+(W-170)+'" y="'+(30+i*20)+'" width="11" height="11" fill="'+colors[i%colors.length]+'"/><text x="'+(W-154)+'" y="'+(40+i*20)+'" font-size="12" fill="var(--ink)">'+esc(l)+" — "+series[0].vals[i]+"</text>";});
   }else if(type==="line"){
     series.forEach(function(s,si){
       var pts=s.vals.map(function(v,i){var x=padL+cw*(labels.length===1?0.5:i/(labels.length-1)),y=padT+ch-(v/maxV*ch);return x.toFixed(1)+","+y.toFixed(1);}).join(" ");
       svg+='<polyline points="'+pts+'" fill="none" stroke="'+colors[si%colors.length]+'" stroke-width="2.5"/>';
       s.vals.forEach(function(v,i){var x=padL+cw*(labels.length===1?0.5:i/(labels.length-1)),y=padT+ch-(v/maxV*ch);svg+='<circle cx="'+x+'" cy="'+y+'" r="3.5" fill="'+colors[si%colors.length]+'"><title>'+esc(s.name)+" · "+esc(labels[i])+": "+v+"</title></circle>";});
     });
     labels.forEach(function(l,i){var x=padL+cw*(labels.length===1?0.5:i/(labels.length-1));svg+='<text x="'+x+'" y="'+(H-10)+'" font-size="11" text-anchor="middle" fill="var(--ink-2)">'+esc(l)+"</text>";});
   }else{
     var groupW=cw/labels.length,barW=Math.min(46,groupW/(series.length+0.6));
     labels.forEach(function(l,i){
       series.forEach(function(s,si){var v=s.vals[i],bh=v/maxV*ch,x=padL+groupW*i+groupW/2-barW*series.length/2+si*barW,y=padT+ch-bh;svg+='<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+(barW-2)+'" height="'+bh.toFixed(1)+'" fill="'+colors[si%colors.length]+'"><title>'+esc(s.name)+" · "+esc(l)+": "+v+"</title></rect>";});
       svg+='<text x="'+(padL+groupW*i+groupW/2)+'" y="'+(H-10)+'" font-size="11" text-anchor="middle" fill="var(--ink-2)">'+esc(l)+"</text>";
     });
   }
   svg+="</svg>";
   var legend=series.map(function(s,si){return '<span style="display:inline-block;margin-right:14px"><span style="display:inline-block;width:11px;height:11px;background:'+colors[si%colors.length]+';border-radius:3px"></span> '+esc(s.name)+"</span>";}).join("");
   var prev=$("ccPrev");if(prev)prev.innerHTML=svg+'<p style="margin:8px 0 0;font-size:.88rem">'+legend+"</p>";
   var totals=series.map(function(s){return s.name+": total "+s.vals.reduce(function(a,b){return a+b;},0).toLocaleString()+", max "+Math.max.apply(null,s.vals).toLocaleString()+" ("+labels[s.vals.indexOf(Math.max.apply(null,s.vals))]+")";});
   return ["CSV chart — "+type+" · "+labels.length+" categories · "+series.length+" series.",""].concat(totals).join("\n");
 }});
