/* Stackpile tool: csv-chart-config (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("csv-chart-config",{id:"csv-chart-config",cat:"Data & Formats",name:"CSV → Chart.js Config Generator",desc:"Turn CSV into a ready Chart.js bar/line config — first column is labels, the rest are datasets.",
 sample:"month,signups,churn\nJan,120,12\nFeb,150,10\nMar,170,14",
 run:function(inp){var rows=parseCSV(inp);if(rows.length<2)throw new Error("Paste CSV with a header row.");var labels=rows.slice(1).map(function(r){return r[0];});var ds=rows[0].slice(1).map(function(h,j){return {label:h,data:rows.slice(1).map(function(r){var v=parseFloat(r[j+1]);return isNaN(v)?0:v;})};});return JSON.stringify({type:"bar",data:{labels:labels,datasets:ds},options:{responsive:true,scales:{y:{beginAtZero:true}}}},null,2)+"\n\n<!-- Paste into Chart.js: new Chart(ctx, CONFIG) — https://www.chartjs.org -->";}});
