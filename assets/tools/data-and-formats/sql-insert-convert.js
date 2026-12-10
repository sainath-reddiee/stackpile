/* Stackpile tool: sql-insert-convert (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sql-insert-convert",{id:"sql-insert-convert",cat:"Data & Formats",name:"SQL INSERT → JSON / CSV",desc:"Turn INSERT INTO … VALUES … statements into clean JSON or CSV — moving seed data and fixtures between systems without a database round-trip.",
 sample:"INSERT INTO users (id, name, active, score) VALUES (1, 'Asha', TRUE, 98.5), (2, 'Ravi', FALSE, NULL);",
 extras:'<label class="f" for="siFmt">Output</label><select id="siFmt"><option value="json">JSON</option><option value="csv">CSV</option><option value="both">JSON + CSV</option></select>',
 run:function(inp){
  var vm=inp.search(/\bVALUES\b/i);if(vm<0)throw new Error("No VALUES clause found — paste an INSERT INTO … VALUES … statement.");
  var head=inp.slice(0,vm),rest=inp.slice(vm+6);
  var cols=[];var cm=head.match(/\(([^)]*)\)\s*$/);
  if(cm)cols=cm[1].split(",").map(function(c){return c.trim().replace(/^["`\[]|["`\]]$/g,"");}).filter(Boolean);
  function groups(s){var out=[],depth=0,start=-1,inS=false;for(var i=0;i<s.length;i++){var ch=s[i];
    if(inS){if(ch==="'"){if(s[i+1]==="'")i++;else inS=false;}continue;}
    if(ch==="'"){inS=true;continue;}
    if(ch==="("){if(depth===0)start=i;depth++;}
    else if(ch===")"){depth--;if(depth===0&&start>=0){out.push(s.slice(start+1,i));start=-1;}}
   }return out;}
  function splitVals(g){var parts=[],depth=0,cur="",inS=false;for(var i=0;i<g.length;i++){var ch=g[i];
    if(inS){cur+=ch;if(ch==="'"){if(g[i+1]==="'"){cur+="'";i++;}else inS=false;}continue;}
    if(ch==="'"){inS=true;cur+=ch;continue;}
    if(ch==="(")depth++;if(ch===")")depth--;
    if(ch===","&&depth===0){parts.push(cur);cur="";continue;}
    cur+=ch;}
   if(cur.trim()!=="")parts.push(cur);return parts;}
  function val(v){v=v.trim();if(/^NULL$/i.test(v))return null;if(/^TRUE$/i.test(v))return true;if(/^FALSE$/i.test(v))return false;
   if(v.length>=2&&v[0]==="'"&&v[v.length-1]==="'")return v.slice(1,-1).replace(/''/g,"'");
   if(/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(v))return Number(v);return v;}
  var rows=groups(rest).map(function(g){return splitVals(g).map(val);});
  if(!rows.length)throw new Error("No value rows found after VALUES.");
  if(!cols.length)cols=rows[0].map(function(_,i){return "col"+(i+1);});
  var objs=rows.map(function(r){var o={};cols.forEach(function(c,i){o[c]=i<r.length?r[i]:null;});return o;});
  var fmt=($("siFmt")&&$("siFmt").value)||"json";var out=[];
  if(fmt==="json"||fmt==="both")out.push(JSON.stringify(objs,null,2));
  if(fmt==="csv"||fmt==="both"){if(out.length)out.push("","— CSV —","");out.push(cols.map(csvEscape).join(","));objs.forEach(function(o){out.push(cols.map(function(c){return csvEscape(o[c]===null?"":o[c]);}).join(","));});}
  out.push("","-- "+rows.length+" row(s) × "+cols.length+" column(s). SQL '' string escaping is resolved; anything that is not NULL / TRUE / FALSE / a number / a 'quoted string' passes through as text.");
  return out.join("\n");
 }});
