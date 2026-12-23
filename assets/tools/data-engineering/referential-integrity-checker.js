/* Stackpile tool: referential-integrity-checker (Data Engineering). */
"use strict";
__lazyFill("referential-integrity-checker",{id:"referential-integrity-checker",cat:"Data Engineering",name:"Referential Integrity Checker",desc:"Generate orphan-row checks, dbt relationships tests and Soda checks from DDL foreign keys or child → parent mappings.",
 sample:"orders.customer_id -> customers.id\norder_items.order_id -> orders.id\norders.product_id -> products.id",
 run:function(inp){
  var text=String(inp==null?"":inp).trim();
  if(!text)throw new Error("Use one mapping per line: orders.customer_id -> customers.id — or paste CREATE TABLE DDL with FOREIGN KEY clauses.");
  var rels=[],detected="child -> parent mappings";
  if(/create\s+table/i.test(text)){detected="CREATE TABLE DDL foreign keys";
    var tables=text.split(/create\s+table/i).slice(1);
    tables.forEach(function(t){
      var tm=t.match(/^\s+(?:if\s+not\s+exists\s+)?([a-z_][\w.]*)/i);if(!tm)return;
      var child=tm[1],re=/foreign\s+key\s*\(\s*([a-z_]\w*)\s*\)\s*references\s+([a-z_][\w.]*)\s*\(\s*([a-z_]\w*)\s*\)/gi,m;
      while((m=re.exec(t))!==null)rels.push({child:child,ccol:m[1],parent:m[2],pcol:m[3]});
      var re2=/([a-z_]\w*)\s+[\w()]+[^,]*\breferences\s+([a-z_][\w.]*)\s*\(\s*([a-z_]\w*)\s*\)/gi;
      while((m=re2.exec(t))!==null)if(!rels.some(function(r){return r.child===child&&r.ccol===m[1];}))rels.push({child:child,ccol:m[1],parent:m[2],pcol:m[3]});
    });
    if(!rels.length)throw new Error("DDL pasted but no FOREIGN KEY / REFERENCES clauses found — add them or use mapping lines: orders.customer_id -> customers.id.");
  }else{
    text.split(/\r?\n/).forEach(function(l,i){
      l=l.trim();if(!l)return;
      var m=l.match(/^([a-z_][\w.]*)\.([a-z_]\w*)\s*(?:->|→|references)\s*([a-z_][\w.]*)\.([a-z_]\w*)$/i);
      if(!m)throw new Error("Line "+(i+1)+" not understood: '"+l+"' — use child_table.child_col -> parent_table.parent_col.");
      rels.push({child:m[1],ccol:m[2],parent:m[3],pcol:m[4]});});
  }
  if(!rels.length)throw new Error("No relationships found.");
  var out=["-- Detected: "+detected+" ("+rels.length+" relationship(s)). NULL child keys are excluded (optional FK) — add a not_null check separately if the FK is mandatory.",""];
  rels.forEach(function(r){
    out.push("-- Orphans: "+r.child+"."+r.ccol+" -> "+r.parent+"."+r.pcol,
     "SELECT COUNT(*) AS orphan_rows FROM "+r.child+" c LEFT JOIN "+r.parent+" p ON p."+r.pcol+" = c."+r.ccol+" WHERE c."+r.ccol+" IS NOT NULL AND p."+r.pcol+" IS NULL;","");
  });
  out.push("# dbt relationships tests (schema.yml):","models:");
  var byChild={};rels.forEach(function(r){(byChild[r.child]=byChild[r.child]||[]).push(r);});
  Object.keys(byChild).forEach(function(c){
    out.push("  - name: "+c.split(".").pop(),"    columns:");
    byChild[c].forEach(function(r){out.push("      - name: "+r.ccol,"        tests:","          - relationships: {to: ref('"+r.parent.split(".").pop()+"'), field: "+r.pcol+"}");});
  });
  out.push("","# Soda checks:");
  rels.forEach(function(r){out.push("checks for "+r.child+":","  - failed rows:","      name: no orphan "+r.ccol,"      fail query: SELECT c."+r.ccol+" FROM "+r.child+" c LEFT JOIN "+r.parent+" p ON p."+r.pcol+" = c."+r.ccol+" WHERE c."+r.ccol+" IS NOT NULL AND p."+r.pcol+" IS NULL");});
  return out.join("\n");
 }});
