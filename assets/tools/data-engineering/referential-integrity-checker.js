/* Stackpile tool: referential-integrity-checker (Data Engineering). */
"use strict";
__lazyFill("referential-integrity-checker",{id:"referential-integrity-checker",cat:"Data Engineering",name:"Referential Integrity Checker",desc:"Generate orphan-row checks, dbt relationships tests and Soda checks from DDL foreign keys or child → parent mappings.",
 sample:"orders.customer_id -> customers.id\norder_items.order_id -> orders.id\norders.product_id -> products.id",
 run:function(inp){
  var text=String(inp==null?"":inp).trim();
  if(!text)throw new Error("Use one mapping per line: orders.customer_id -> customers.id — or paste CREATE TABLE DDL with FOREIGN KEY clauses.");
  var rels=[],detected="child -> parent mappings";
  function add(child,ccols,parent,pcols){
    if(ccols.length!==pcols.length)throw new Error("Composite FK arity mismatch: "+child+"("+ccols.join(",")+") -> "+parent+"("+pcols.join(",")+") — child and parent column counts must match.");
    var key=(child+"|"+ccols.join(",")+"|"+parent+"|"+pcols.join(",")).toLowerCase();
    if(rels.some(function(r){return r.key===key;}))return;
    rels.push({child:child,ccol:ccols[0],ccols:ccols,parent:parent,pcol:pcols[0],pcols:pcols,key:key});
  }
  function cols(str){return str.split(",").map(function(c){return c.trim();}).filter(Boolean);}
  if(/^(version\s*:|models\s*:)/m.test(text)&&/relationships/.test(text)){detected="dbt schema.yml relationships tests";
    var model=null,col=null;
    text.split(/\r?\n/).forEach(function(line){var m;
      if((m=line.match(/^(\s*)-\s*name:\s*([\w]+)\s*$/))){
        if(m[1].length>=6)col=m[2];else if(!model)model=m[2];return;}
      var rel=line.match(/relationships[\s\S]*?to:\s*ref\(['"]([\w]+)['"]\)[\s\S]*?field:\s*(\w+)/);
      if(rel&&model&&col)add(model,[col],rel[1],[rel[2]]);
    });
    if(!rels.length)throw new Error("Detected dbt schema.yml but no relationships tests found — expected relationships: {to: ref('customers'), field: id} under a column.");
  }else if(/create\s+table|alter\s+table/i.test(text)){detected="DDL foreign keys";
    /* split into statements so ALTER TABLE ... ADD FOREIGN KEY works too */
    text.split(";").forEach(function(stmt){
      var tm=stmt.match(/(?:create|alter)\s+table\s+(?:if\s+not\s+exists\s+)?([a-z_][\w.]*)/i);if(!tm)return;
      var child=tm[1],m;
      var re=/foreign\s+key\s*\(\s*([a-z_][\w\s,]*)\s*\)\s*references\s+([a-z_][\w.]*)\s*\(\s*([a-z_][\w\s,]*)\s*\)/gi;
      while((m=re.exec(stmt))!==null)add(child,cols(m[1]),m[2],cols(m[3]));
      /* inline column REFERENCES, excluding constraint keywords */
      var re2=/(?:^|[(,])\s*"?([a-z_]\w*)"?\s+[a-z][\w]*(?:\s*\([^)]*\))?[^,()]*\breferences\s+([a-z_][\w.]*)\s*\(\s*([a-z_]\w*)\s*\)/gi;
      while((m=re2.exec(stmt))!==null){
        if(/^(foreign|constraint|primary|unique|check|key|index)$/i.test(m[1]))continue;
        add(child,[m[1]],m[2],[m[3]]);
      }
    });
    if(!rels.length)throw new Error("DDL pasted but no FOREIGN KEY / REFERENCES clauses found — add them or use mapping lines: orders.customer_id -> customers.id.");
  }else{
    text.split(/\r?\n/).forEach(function(l,i){
      l=l.trim();if(!l)return;
      var m=l.match(/^([a-z_][\w.]*)\.(?:\(\s*([a-z_][\w\s,]*)\s*\)|([a-z_]\w*))\s*(?:->|\u2192|references)\s*([a-z_][\w.]*)\.(?:\(\s*([a-z_][\w\s,]*)\s*\)|([a-z_]\w*))$/i);
      if(!m)throw new Error("Line "+(i+1)+" not understood: '"+l+"' — use child_table.child_col -> parent_table.parent_col (composite: child.(a,b) -> parent.(a,b)).");
      add(m[1],cols(m[2]||m[3]),m[4],cols(m[5]||m[6]));});
  }
  if(!rels.length)throw new Error("No relationships found.");
  var out=["-- Detected: "+detected+" ("+rels.length+" relationship(s)). NULL child keys are excluded (optional FK) — add a not_null check separately if the FK is mandatory.",""];
  function joinOn(r){return r.ccols.map(function(c,i){return "p."+r.pcols[i]+" = c."+c;}).join(" AND ");}
  function notNull(r){return r.ccols.map(function(c){return "c."+c+" IS NOT NULL";}).join(" AND ");}
  rels.forEach(function(r){
    out.push("-- Orphans: "+r.child+"."+r.ccols.join(",")+" -> "+r.parent+"."+r.pcols.join(","),
     "SELECT COUNT(*) AS orphan_rows FROM "+r.child+" c LEFT JOIN "+r.parent+" p ON "+joinOn(r)+" WHERE "+notNull(r)+" AND p."+r.pcol+" IS NULL;","");
  });
  out.push("# dbt relationships tests (schema.yml):","models:");
  var byChild={};rels.forEach(function(r){(byChild[r.child]=byChild[r.child]||[]).push(r);});
  Object.keys(byChild).forEach(function(c){
    out.push("  - name: "+c.split(".").pop(),"    columns:");
    byChild[c].forEach(function(r){
      if(r.ccols.length>1){out.push("      # composite FK ("+r.ccols.join(", ")+") -> "+r.parent+"("+r.pcols.join(", ")+"): dbt relationships is single-column — use the orphan SQL above or dbt_utils.unique_combination_of_columns + a custom test.");return;}
      out.push("      - name: "+r.ccol,"        tests:","          - relationships: {to: ref('"+r.parent.split(".").pop()+"'), field: "+r.pcol+"}");});
  });
  out.push("","# Soda checks:");
  rels.forEach(function(r){out.push("checks for "+r.child+":","  - failed rows:","      name: no orphan "+r.ccols.join("+"),"      fail query: SELECT "+r.ccols.map(function(c){return "c."+c;}).join(", ")+" FROM "+r.child+" c LEFT JOIN "+r.parent+" p ON "+joinOn(r)+" WHERE "+notNull(r)+" AND p."+r.pcol+" IS NULL");});
  return out.join("\n");
 }});
