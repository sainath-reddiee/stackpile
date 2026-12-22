/* Stackpile tool: parquet-designer (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("parquet-designer",{id:"parquet-designer",cat:"Data Engineering",name:"Parquet / Partition Designer",desc:"Recommend partition columns and file-size targets from table size and query pattern — fewer small files, faster scans.",
 sample:"orders | 500 GB | date, region",
 run:function(inp){
   var p=String(inp||"").split("|").map(function(x){return x.trim();});
   if(p.length!==3)throw new Error("Use: table | size (e.g. 500 GB) | filter columns (comma list)");
   var table=p[0];
   if(!/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*){0,2}$/.test(table))throw new Error("Table name \""+table+"\" is not a valid identifier (letters, digits, underscores; optionally db.table).");
   var m=p[1].replace(/,/g,"").match(/^(\d+(?:\.\d+)?)\s*(KB|MB|GB|TB|PB)$/i);
   if(!m)throw new Error("Size \""+p[1]+"\" needs a number and a unit — e.g. 50 MB, 500 GB, 2 TB. The unit matters: it changes the file count by 1,000×.");
   var mult={KB:1/1048576,MB:1/1024,GB:1,TB:1024,PB:1048576}[m[2].toUpperCase()];
   var gb=parseFloat(m[1])*mult;
   if(!(gb>0))throw new Error("Table size must be greater than 0, got \""+p[1]+"\".");
   var cols=p[2].split(",").map(function(x){return x.trim();}).filter(Boolean);
   if(!cols.length)throw new Error("List at least one filter column, e.g. date, region — partitioning with no filter column is just folder decoration.");
   var seen={};
   cols.forEach(function(c){
     if(!/^[A-Za-z_][\w]*$/.test(c))throw new Error("Filter column \""+c+"\" is not a valid identifier (letters, digits, underscores).");
     var k=c.toLowerCase(); if(seen[k])throw new Error("Filter column \""+c+"\" is listed twice — each partition column should appear once.");
     seen[k]=1;
   });
   var files=function(mb){return Math.max(1,Math.ceil(gb*1024/mb));};
   var highCard=cols.filter(function(c){return /(_id|_uuid|_guid|_key)$/i.test(c)||/^(id|uuid|guid|session|user|email)$/i.test(c);});
   var lowCard=cols.filter(function(c){return highCard.indexOf(c)<0;});
   var out=["Table: "+table+" ("+p[1]+" = "+(gb>=1024?(gb/1024).toLocaleString(undefined,{maximumFractionDigits:2})+" TB":gb.toLocaleString(undefined,{maximumFractionDigits:2})+" GB")+")"];
   if(gb*1024<=256){
     out.push("This table fits in a single ~256 MB file — do not partition it. Partitioning a small table creates the small-files problem it is meant to solve; just write compacted files and revisit when it grows past a few GB.");
   }else if(!lowCard.length){
     out.push("⚠ Do NOT partition on "+cols.join(", ")+" — "+(cols.length>1?"these look like":"this looks like")+" high-cardinality identifier"+(cols.length>1?"s":"")+", so you would get roughly one partition per value and a small-files explosion. Partition on a low-cardinality column queries actually filter by (a date, region, status), and use sorting/Z-order/clustering for the ID lookups instead.");
   }else{
     out.push("Partition on (in order): "+lowCard.join(", ")+" — most selective / most filtered first");
     if(highCard.length)out.push("⚠ Leave "+highCard.join(", ")+" out of the partition spec — high-cardinality ID columns explode partition count; sort or cluster by them inside each partition instead.");
   }
   out.push("Target file size: 128–512 MB (256 MB default) → ~"+files(256).toLocaleString()+" files at 256 MB (~"+files(128).toLocaleString()+" at 128 MB, ~"+files(512).toLocaleString()+" at 512 MB)");
   out.push("Row group: ~100k–1M rows · Encoding: dictionary for low-cardinality strings · Compression: zstd (or snappy for CPU-bound reads)");
   out.push("","Anti-patterns: partitioning on a high-cardinality ID, one file per hour for small tables, and sorting by a column nobody filters on.");
   return out.join("\n");
 }});
