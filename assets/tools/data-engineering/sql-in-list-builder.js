/* Stackpile tool: sql-in-list-builder (Data Engineering). */
"use strict";
__lazyFill("sql-in-list-builder",{id:"sql-in-list-builder",cat:"Data Engineering",name:"SQL IN-List Builder",desc:"Build a safe SQL IN list from pasted values, CSV column or JSON — typed, escaped, deduped, chunked.",
 sample:"ORD-1001\nORD-1002\nO'Brien-7\nORD-1001",
 extras:'<div class="row"><div><label class="f" for="inCol">Column</label><input type="text" id="inCol" placeholder="order_id"></div><div><label class="f" for="inChunk">Chunk size</label><input type="text" id="inChunk" placeholder="1000"></div></div>',
 run:function(inp){
  function el(id){try{var e=(typeof $==="function")?$(id):null;return e?String(e.value||"").trim():"";}catch(x){return "";}}
  var text=String(inp==null?"":inp).trim();
  if(!text)throw new Error("Paste values one per line, a CSV column, or a JSON array — e.g. ORD-1001 per line.");
  var detected="one value per line",vals=[];
  if(/^\[/.test(text)){detected="JSON array";var arr;try{arr=JSON.parse(text);}catch(e){throw new Error("JSON array did not parse: "+e.message);}
    if(!Array.isArray(arr))throw new Error("JSON must be an array of values.");
    if(arr.some(function(v){return v!==null&&typeof v==="object";}))throw new Error("JSON array contains objects/arrays — paste a flat array of values, e.g. [\"ORD-1\", \"ORD-2\"] or [1, 2, 3].");
    vals=arr.map(function(v){return v===null?"":String(v);});
  }else{
    var lines=text.split(/\r?\n/).map(function(l){return l.trim();}).filter(Boolean);
    if(lines.length>1&&lines.every(function(l){return l.indexOf(",")>=0;})){detected="CSV (first column taken)";
      vals=lines.map(function(l){return l.split(",")[0].trim().replace(/^"|"$/g,"");});
      if(/^[a-z_][a-z0-9_ ]*$/i.test(vals[0])&&vals.slice(1).some(function(v){return /\d/.test(v);}))vals.shift();
    }else if(lines.length===1&&lines[0].indexOf(",")>=0){detected="comma-separated list";
      vals=lines[0].split(",").map(function(s){return s.trim().replace(/^'|'$/g,"");});
    }else vals=lines.map(function(l){return l.replace(/,$/,"").replace(/^'|'$/g,"").replace(/^"([\s\S]*)"$/,"$1").replace(/""/g,'"');});
  }
  var nulls=vals.filter(function(v){return v===""||/^null$/i.test(v);}).length;
  vals=vals.filter(function(v){return v!==""&&!/^null$/i.test(v);});
  if(!vals.length)throw new Error("No non-null values found — IN () with only NULL matches nothing; use IS NULL instead.");
  var seen={},uniq=[],dups=0;
  vals.forEach(function(v){if(seen[v])dups++;else{seen[v]=1;uniq.push(v);}});
  var leadingZero=uniq.some(function(v){return /^-?0\d+$/.test(v);});
  var bigInt=uniq.some(function(v){return /^-?\d{16,}$/.test(v);});
  var numeric=!leadingZero&&!bigInt&&uniq.every(function(v){return /^-?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(v);});
  var col=el("inCol")||"id";
  if(!/^("[^"]+"|[A-Za-z_][\w$]*)(\.("[^"]+"|[A-Za-z_][\w$]*))*$/.test(col))throw new Error("Column '"+col+"' is not a plain (optionally dotted/quoted) identifier, e.g. order_id or o.order_id — refusing to interpolate it into SQL.");
  if(el("inChunk")&&!/^\d+$/.test(el("inChunk")))throw new Error("Chunk size must be a whole number 1-10000 (Oracle IN limit is 1000), e.g. 1000.");
  var chunk=parseInt(el("inChunk")||"1000",10);
  if(!(chunk>=1&&chunk<=10000))throw new Error("Chunk size must be 1–10000 (Oracle IN limit is 1000).");
  function fmt(v){return numeric?v:"'"+v.replace(/'/g,"''")+"'";}
  var out=["-- Detected: "+detected+" — "+uniq.length+" unique value(s), type "+(numeric?"numeric":"string")+(dups?", "+dups+" duplicate(s) removed":"")+(leadingZero&&!numeric?", leading-zero values kept as strings so codes/postcodes survive":"")+(bigInt?", 16+ digit values kept as strings to avoid float precision loss":"")+(nulls?", "+nulls+" NULL/empty dropped (IN never matches NULL — add OR "+col+" IS NULL if needed)":"")+"."];
  for(var i=0;i<uniq.length;i+=chunk){
    var part=uniq.slice(i,i+chunk).map(fmt).join(", ");
    out.push((i===0?"":"OR ")+col+" IN ("+part+")");
  }
  if(uniq.length>1000)out.push("-- Note: >1000 values — for production, load into a temp table and JOIN instead of a giant IN list.");
  return out.join("\n");
 }});
