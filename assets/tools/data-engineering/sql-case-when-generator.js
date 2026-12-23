/* Stackpile tool: sql-case-when-generator (Data Engineering). */
"use strict";
__lazyFill("sql-case-when-generator",{id:"sql-case-when-generator",cat:"Data Engineering",name:"CASE WHEN Generator",desc:"Generate SQL CASE WHEN from value mappings, ranges or CSV — with ELSE handling and duplicate checks.",
 sample:"status: paid -> Revenue, pending -> Pipeline, refunded -> Refund, cancelled -> Lost",
 extras:'<div class="row"><div><label class="f" for="cwElse">ELSE label</label><input type="text" id="cwElse" placeholder="Other"></div><div><label class="f" for="cwAlias">Alias</label><input type="text" id="cwAlias" placeholder="status_group"></div></div>',
 run:function(inp){
  function el(id){try{var e=(typeof $==="function")?$(id):null;return e?String(e.value||"").trim():"";}catch(x){return "";}}
  var text=String(inp==null?"":inp).trim();
  if(!text)throw new Error("Use: status: paid -> Revenue, pending -> Pipeline — or ranges: amount: 0-99 -> Small, 100-999 -> Medium, 1000+ -> Large.");
  var detected="native mapping",col=null,pairs=[];
  var lines=text.split(/\r?\n/).filter(function(l){return l.trim();});
  if(lines.length>1&&/,/.test(lines[0])&&!/->|=>/.test(text)){detected="CSV (value,label per row)";
    lines.forEach(function(l,i){var p=l.split(",").map(function(s){return s.trim();});
      if(i===0&&/^(value|from|source)$/i.test(p[0])){col=p[0];return;}
      if(p.length<2)throw new Error("CSV row "+(i+1)+" needs value,label: '"+l+"'.");
      pairs.push([p[0],p.slice(1).join(", ")]);});
    col=col||"value_column";
  }else{
    var m=text.match(/^([a-z_][\w.]*)\s*:\s*([\s\S]+)$/i);
    var body=text;
    if(m){col=m[1];body=m[2];}else col="value_column";
    body.split(/[,;\n]/).forEach(function(part){
      part=part.trim();if(!part)return;
      var p=part.split(/\s*(?:->|=>|=|:)\s*/);
      if(p.length<2)throw new Error("Mapping '"+part+"' needs 'value -> label'.");
      pairs.push([p[0].trim(),p.slice(1).join(" ").trim()]);});
  }
  if(!pairs.length)throw new Error("No mappings found. Example: status: paid -> Revenue, pending -> Pipeline.");
  var seen={},dups=[];
  pairs.forEach(function(p){var k=p[0].toLowerCase();if(seen[k])dups.push(p[0]);seen[k]=1;});
  if(dups.length)throw new Error("Duplicate mapping value(s): "+dups.join(", ")+" — first match wins in CASE, so remove duplicates.");
  function q(v){return "'"+String(v).replace(/'/g,"''")+"'";}
  function cond(v){
    var r=v.match(/^(-?[\d.]+)\s*-\s*(-?[\d.]+)$/);if(r)return col+" >= "+r[1]+" AND "+col+" <= "+r[2];
    r=v.match(/^(-?[\d.]+)\+$/);if(r)return col+" >= "+r[1];
    r=v.match(/^([<>]=?)\s*(-?[\d.]+)$/);if(r)return col+" "+r[1]+" "+r[2];
    if(/^-?[\d.]+$/.test(v))return col+" = "+v;
    if(/^(null|empty)$/i.test(v))return col+" IS NULL";
    return col+" = "+q(v);
  }
  var elseLabel=el("cwElse")||"Other",alias=el("cwAlias")||(col.replace(/\W+/g,"_")+"_group");
  var out=["-- Detected: "+detected+" ("+pairs.length+" mapping(s) on "+col+"); ELSE '"+elseLabel+"' assumed — unmapped values land there, check coverage with a GROUP BY on "+col+".","CASE"];
  pairs.forEach(function(p){out.push("  WHEN "+cond(p[0])+" THEN "+q(p[1]));});
  out.push("  ELSE "+q(elseLabel),"END AS "+alias);
  return out.join("\n");
 }});
