/* Stackpile tool: fact-designer (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("fact-designer",{id:"fact-designer",cat:"Data Engineering",name:"Fact Table Designer (Grain & Measures)",desc:"Design a dimensional fact table properly: declare the grain, classify every measure as additive, semi-additive or non-additive, and get the CREATE TABLE plus the grain statement every design review asks for.",
 sample:"fct_sales | one row per order line | revenue:additive, quantity:additive, balance:semi, margin_pct:non",
 run:function(inp){
   /* Syntax: fact_table | grain statement | measures | dimension keys | options
        measures: name:additive|semi|non[:type], non-additive components margin_pct:non(margin,revenue)
                  (or margin_pct:non:decimal(9,4)(margin,revenue)); degenerate dims order_number:degenerate[:varchar]
        dimension keys: date_key, customer_key(conformed), product_key(local)
        options (semicolon list, 4th or 5th section): type=transaction|periodic|accumulating;
                  milestones=ordered_on,shipped_on,delivered_on (accumulating, required, 2+);
                  snapshot=day|week|month|quarter (periodic); degenerate=order_number,invoice_id; unique-grain */
   if(/create\s+table/i.test(String(inp||"")))
     throw new Error("That is CREATE TABLE DDL — this designer needs the grain and each measure's additivity, which DDL cannot tell it. Translate it to: fct_orders | one row per order line | revenue:additive, balance:semi, margin_pct:non(margin,revenue) | date_key, customer_key(conformed)");
   var RESERVED={order:1,group:1,user:1,select:1,from:1,where:1,table:1,column:1,check:1,primary:1,key:1,index:1,value:1,case:1,when:1,then:1,else:1,end:1,and:1,or:1,not:1,null:1,true:1,false:1,left:1,right:1,join:1,on:1,as:1,by:1,limit:1,offset:1,union:1,all:1,distinct:1,having:1,window:1,partition:1,over:1,current_date:1,current_timestamp:1};
   function checkReserved(name,what){
     if(Object.prototype.hasOwnProperty.call(RESERVED,String(name).toLowerCase()))
       throw new Error(what+" \""+name+"\" is a reserved SQL word — generated DDL would not parse unquoted. Rename it, e.g. "+String(name).toLowerCase()+"_value / orders.");
   }
   function checkTypeParams(name,type){
     var dm=String(type).match(/^(?:decimal|numeric)\((\d+),(\d+)\)$/i);
     if(dm&&( +dm[1]<1||+dm[1]>38||+dm[2]>+dm[1]))
       throw new Error("Measure \""+name+"\" type "+type+" is invalid — precision 1..38 and scale 0..precision, e.g. decimal(18,2).");
     var vm=String(type).match(/^varchar\((\d+)\)$/i);
     if(vm&&(+vm[1]<1||+vm[1]>65535))
       throw new Error("Measure \""+name+"\" type "+type+" is outside the portable varchar range 1..65535.");
   }
   var p=String(inp||"").split("|").map(function(x){return x.trim();});
   while(p.length>3&&p[p.length-1]==="")p.pop();
   if(p.length<3||p.length>5)throw new Error("Use: fact_table | grain statement | measure:additivity, measure:additivity (additive / semi / non) | optional dimension keys (comma list) | optional options (type=periodic; unique-grain)");
   var f=p[0],grain=p[1].replace(/\s*\n\s*/g," ");
   f.split(".").forEach(function(part){checkReserved(part,"Fact table name");});
   if(!/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*)?$/.test(f))throw new Error("Fact table name \""+f+"\" is not a valid identifier (letters, digits, underscores; optionally schema.table). Nothing unvalidated goes into generated DDL.");
   if(!grain)throw new Error("Declare the grain — one sentence, e.g. \"one row per order line\". A fact table without a declared grain cannot be reviewed.");
   var KINDS={additive:"additive",semi:"semi","semi-additive":"semi",semiadditive:"semi",non:"non","non-additive":"non",nonadditive:"non",degenerate:"degenerate"};
   var TYPES=/^(int|integer|bigint|smallint|double|float|real|decimal\(\d{1,2},\d{1,2}\)|numeric\(\d{1,2},\d{1,2}\))$/i;
   var DEGEN_TYPES=/^(varchar(\(\d{1,5}\))?|text|int|integer|bigint)$/i;
   function splitTop(s){var parts=[],depth=0,cur="";for(var i=0;i<s.length;i++){var ch=s[i];if(ch==="(")depth++;else if(ch===")")depth--;if(ch===","&&depth===0){parts.push(cur);cur="";}else cur+=ch;}if(depth!==0)throw new Error("Unbalanced parentheses in: "+s);if(cur.trim())parts.push(cur);return parts;}
   var seen=Object.create(null),ms=splitTop(p[2]).map(function(x){return x.trim();}).filter(Boolean).map(function(x){
     var components=null,body=x;
     var cm=body.match(/^(.*?)\(\s*([A-Za-z_][\w]*(?:\s*,\s*[A-Za-z_][\w]*)*)\s*\)\s*$/);
     if(cm&&/:/.test(cm[1])){body=cm[1].trim();components=cm[2].split(",").map(function(y){return y.trim();});}
     var kv=body.split(":").map(function(y){return y.trim();});
     var name=kv[0];
     checkReserved(name,"Measure name");
     if(!/^[A-Za-z_][\w]*$/.test(name))throw new Error("Measure name \""+name+"\" is not a valid identifier (letters, digits, underscores).");
     if(kv.length<2||!kv[1])throw new Error("Measure \""+name+"\" has no additivity — classify it explicitly: "+name+":additive, "+name+":semi or "+name+":non. Unclassified measures become wrong dashboard numbers.");
     if(/^milestone$/i.test(kv[1]))throw new Error("Measure \""+name+"\": milestones are declared in the options section — type=accumulating; milestones=ordered_on,shipped_on — not as measures.");
     var kind=KINDS[kv[1].toLowerCase()];
     if(!kind)throw new Error("Measure \""+name+"\" has unknown additivity \""+kv[1]+"\" — use additive, semi (semi-additive) or non (non-additive). It will not be silently treated as additive.");
     var type=kind==="degenerate"?"varchar":"decimal(18,2)";
     if(kv.length>2){
       var ok=kind==="degenerate"?DEGEN_TYPES.test(kv[2]):TYPES.test(kv[2]);
       if(kv.length>3||!ok)throw new Error("Measure \""+name+"\" has unsupported type \""+(kv[2]||"")+"\" — use "+(kind==="degenerate"?"varchar, varchar(n), text, int or bigint, e.g. "+name+":degenerate:varchar(30)":"int, bigint, double, or decimal(p,s) e.g. "+name+":additive:bigint")+".");
       type=kv[2].toLowerCase();checkTypeParams(name,type);
     }
     if(components&&kind!=="non")throw new Error("Measure \""+name+"\": components in parentheses belong on a non-additive measure, e.g. margin_pct:non(margin,revenue) — "+kind+" measures are stored directly.");
     if(components&&components.length!==2)throw new Error("Non-additive measure \""+name+"\" needs exactly two components (numerator,denominator), e.g. "+name+":non(margin,revenue) — got "+components.length+".");
     if(components)components.forEach(function(c){
       if(c.toLowerCase()===name.toLowerCase())throw new Error("Non-additive measure \""+name+"\" lists itself as a component — components are the stored numerator and denominator.");
     });
     if(components&&components[0].toLowerCase()===components[1].toLowerCase())throw new Error("Non-additive measure \""+name+"\" lists component \""+components[0]+"\" twice — numerator and denominator must differ.");
     var k=name.toLowerCase();
     if(seen[k])throw new Error("Measure \""+name+"\" is listed twice — each measure column should appear once.");
     seen[k]=1;
     return {name:name,kind:kind,type:type,components:components};
   });
   if(!ms.length)throw new Error("List at least one measure, e.g. revenue:additive");
   if(!ms.some(function(m){return m.kind!=="degenerate";}))throw new Error("Every column listed is degenerate — a fact needs at least one real measure (additive, semi or non) beside its degenerate dimensions.");
   /* Sections 4-5: dimension keys and/or options, either order, at most one of each. */
   var dimSection=null,optSection=null;
   p.slice(3).forEach(function(sec){
     if(!sec)throw new Error("Empty section between the pipes — drop the extra \"|\" or fill the section (dimension keys, or options like type=periodic; unique-grain).");
     var isOpt=/[=;]/.test(sec)||/(^|;)\s*unique-grain\s*(;|$)/i.test(sec);
     if(isOpt){
       if(optSection!==null)throw new Error("Options given twice — combine them in one section: type=periodic; unique-grain.");
       optSection=sec;
     }else{
       if(dimSection!==null)throw new Error("Dimension keys given twice — combine them in one comma list, e.g. date_key, customer_key(conformed).");
       dimSection=sec;
     }
   });
   var opts={type:"transaction",typeGiven:false,milestones:null,snapshot:null,degenerate:null,uniqueGrain:false};
   if(optSection!==null){
     optSection.split(";").map(function(x){return x.trim();}).filter(Boolean).forEach(function(o){
       var kv=o.match(/^([A-Za-z-]+)\s*(?:=\s*(.+))?$/);
       if(!kv)throw new Error("Option \""+o+"\" is not recognised — options look like type=periodic; milestones=ordered_on,shipped_on; snapshot=month; degenerate=order_number; unique-grain.");
       var key=kv[1].toLowerCase(),val=(kv[2]||"").trim();
       function needVal(){if(!val)throw new Error("Option \""+key+"\" needs a value, e.g. "+key+"="+(key==="type"?"periodic":key==="snapshot"?"month":"a,b")+".");return val;}
       function idList(what){
         var list=needVal().split(",").map(function(x){return x.trim();}).filter(Boolean);
         if(!list.length)throw new Error("Option \""+key+"\" is empty — list at least one "+what+".");
         var s={};
         list.forEach(function(x){
           if(!/^[A-Za-z_][\w]*$/.test(x))throw new Error(what+" \""+x+"\" in option \""+key+"\" is not a valid identifier (letters, digits, underscores).");
           if(s[x.toLowerCase()])throw new Error(what+" \""+x+"\" is listed twice in option \""+key+"\".");
           s[x.toLowerCase()]=1;
         });
         return list;
       }
       if(key==="type"){
         if(opts.typeGiven)throw new Error("Option \"type\" given twice — pick one fact type.");
         opts.type=needVal().toLowerCase();opts.typeGiven=true;
         if(["transaction","periodic","accumulating"].indexOf(opts.type)<0)throw new Error("Fact type \""+val+"\" is not recognised — use type=transaction, type=periodic or type=accumulating.");
       }else if(key==="milestones"){
         if(opts.milestones)throw new Error("Option \"milestones\" given twice — combine them in one list.");
         opts.milestones=idList("Milestone");
       }else if(key==="degenerate"){
         if(opts.degenerate)throw new Error("Option \"degenerate\" given twice — combine them in one list.");
         opts.degenerate=idList("Degenerate dimension");
       }else if(key==="snapshot"){
         if(opts.snapshot)throw new Error("Option \"snapshot\" given twice.");
         opts.snapshot=needVal().toLowerCase();
         if(["day","week","month","quarter"].indexOf(opts.snapshot)<0)throw new Error("Snapshot period \""+val+"\" is not recognised — use snapshot=day, week, month or quarter.");
       }else if(key==="unique-grain"||key==="unique"){
         if(key==="unique"&&val.toLowerCase()!=="grain")throw new Error("Option \"unique="+val+"\" is not recognised — use unique-grain (a unique constraint over the grain keys).");
         if(opts.uniqueGrain)throw new Error("Option \"unique-grain\" given twice.");
         opts.uniqueGrain=true;
       }else throw new Error("Option \""+key+"\" is not recognised — use type=, milestones=, snapshot=, degenerate= or unique-grain.");
     });
   }
   if(opts.milestones&&opts.type!=="accumulating")throw new Error("milestones= declared but fact type is "+opts.type+" — milestones belong on an accumulating snapshot: type=accumulating; milestones="+opts.milestones.join(",")+".");
   if(opts.type==="accumulating"&&(!opts.milestones||opts.milestones.length<2))
     throw new Error("Accumulating snapshot needs at least two milestones to accumulate between — add options: type=accumulating; milestones=ordered_on,shipped_on,delivered_on.");
   if(opts.snapshot&&opts.type!=="periodic")throw new Error("snapshot="+opts.snapshot+" declared but fact type is "+opts.type+" — snapshot periods belong on a periodic snapshot: type=periodic; snapshot="+opts.snapshot+".");
   var dims=[{name:"date_key",conformed:null}];
   if(dimSection!==null){
     dims=splitTop(dimSection).map(function(x){return x.trim();}).filter(Boolean).map(function(x){
       var m=x.match(/^([A-Za-z_][\w]*)(?:\(([^)]*)\))?$/);
       if(!m)throw new Error("Dimension key \""+x+"\" is not valid — use a plain key, optionally annotated: customer_key, customer_key(conformed) or product_key(local).");
       var ann=m[2]?m[2].trim().toLowerCase():null;
       if(ann&&ann!=="conformed"&&ann!=="local")throw new Error("Dimension key \""+m[1]+"\" is annotated \"("+m[2]+")\" — annotate (conformed) for a dimension shared across marts or (local) for a mart-only one.");
       checkReserved(m[1],"Dimension key");
       return {name:m[1],conformed:ann};
     });
     if(!dims.length)throw new Error("Dimension key list is empty — list keys like date_key, customer_key, product_key, or drop the section.");
     var dseen=Object.create(null);
     dims.forEach(function(d){
       var k=d.name.toLowerCase();
       if(dseen[k])throw new Error("Dimension key \""+d.name+"\" is listed twice.");
       if(seen[k])throw new Error("\""+d.name+"\" is listed as both a dimension key and a measure — pick one.");
       dseen[k]=1;
     });
   }else if(seen["date_key"])throw new Error("\"date_key\" is a dimension key, not a measure — move it to the dimension-key section.");
   var dimSeen=Object.create(null);dims.forEach(function(d){dimSeen[d.name.toLowerCase()]=1;});
   var degenCols=ms.filter(function(m){return m.kind==="degenerate";}).map(function(m){return {name:m.name,type:m.type};});
   (opts.degenerate||[]).forEach(function(name){checkReserved(name,"Degenerate dimension");
     if(seen[name.toLowerCase()])throw new Error("Degenerate dimension \""+name+"\" is also listed as a measure — declare it once, either as "+name+":degenerate in the measures or in degenerate=, not both.");
     if(dimSeen[name.toLowerCase()])throw new Error("Degenerate dimension \""+name+"\" is also listed as a dimension key — a degenerate dimension stays on the fact precisely because there is no dimension table to join.");
     degenCols.push({name:name,type:"varchar"});
   });
   var milestoneCols=(opts.milestones||[]).map(function(name){checkReserved(name,"Milestone");
     var base=name.replace(/_(date|on|at)$/i,"");
     return {name:name,base:base,col:base+"_date_key"};
   });
   var generated=[]; /* {col,def,note} */
   function addGenerated(col,def,note,what){
     if(seen[col.toLowerCase()])throw new Error("Generated column \""+col+"\" ("+what+") collides with a measure of the same name — rename one of them.");
     if(dimSeen[col.toLowerCase()])throw new Error("Generated column \""+col+"\" ("+what+") collides with a dimension key of the same name — rename one of them.");
     if(degenCols.some(function(d){return d.name.toLowerCase()===col.toLowerCase();}))throw new Error("Generated column \""+col+"\" ("+what+") collides with a degenerate dimension of the same name — rename one of them.");
     if(generated.some(function(g){return g.col.toLowerCase()===col.toLowerCase();}))throw new Error("Generated column \""+col+"\" ("+what+") would be generated twice — rename the milestone/component that produced it.");
     generated.push({col:col,def:def,note:note});
   }
   var snapshotKey=null;
   if(opts.type==="periodic"){
     if(dimSeen["date_key"])snapshotKey="date_key";
     else{
       snapshotKey="snapshot_date_key";
       addGenerated(snapshotKey,"snapshot_date_key int not null","snapshot date ("+(opts.snapshot||"day")+"-end), yyyymmdd, joins dim_date — the period this row balances at","periodic snapshot date");
     }
   }
   milestoneCols.forEach(function(mc){
     addGenerated(mc.col,mc.col+" int not null default -1","milestone: "+mc.name+" (-1 = not yet reached; update in place when it lands)","milestone "+mc.name);
   });
   for(var mi=0;mi+1<milestoneCols.length;mi++){
     var lagCol="days_"+milestoneCols[mi].base+"_to_"+milestoneCols[mi+1].base;
     addGenerated(lagCol,lagCol+" int","lag "+milestoneCols[mi].name+" → "+milestoneCols[mi+1].name+"; null until both milestones land, recomputed on update","milestone lag");
   }
   var componentCols=[];
   ms.forEach(function(m){
     if(!m.components)return;
     m.components.forEach(function(comp){
       checkReserved(comp,"Component");
       var compMeasure=ms.filter(function(x){return x.name.toLowerCase()===comp.toLowerCase();})[0];
       if(compMeasure&&compMeasure.kind==="degenerate")
         throw new Error("Non-additive measure \""+m.name+"\" lists degenerate dimension \""+comp+"\" as a component — components must be stored numeric measures (numerator, denominator), not degenerate keys.");
       if(dimSeen[comp.toLowerCase()])
         throw new Error("Non-additive measure \""+m.name+"\" lists dimension key \""+comp+"\" as a component — components must be stored numeric measures.");
       if(seen[comp.toLowerCase()])return;
       if(componentCols.some(function(c){return c.name.toLowerCase()===comp.toLowerCase();}))return;
       componentCols.push({name:comp,forMeasure:m.name});
     });
   });
   componentCols.forEach(function(c){
     addGenerated(c.name,c.name+" decimal(18,2)","stored component of "+c.forMeasure+" — additive; "+c.forMeasure+" is recomputed from its components at query time","component of "+c.forMeasure);
   });
   var warnings=[];
   var semi=ms.filter(function(m){return m.kind==="semi";});
   var additive=ms.filter(function(m){return m.kind==="additive";});
   if(opts.type==="periodic"){
     if(!semi.length)warnings.push("WARNING: periodic snapshot "+f+" has no semi-additive measure — a periodic snapshot exists to carry balances/levels that sum across dimensions but never across time. Tag balances :semi, or this is really a transaction fact.");
     if(additive.length)warnings.push("WARNING: additive measure(s) "+additive.map(function(m){return m.name;}).join(", ")+" on a periodic snapshot are period flows only — summing them across snapshot dates double-counts unless each row holds just that period's activity.");
     if(!/snapshot|period|date|day|week|month|quarter|year/i.test(grain))warnings.push("WARNING: periodic grain \""+grain+"\" does not mention the snapshot period — a periodic grain reads like \"one row per account per month-end snapshot\".");
   }
   if(opts.type==="accumulating"){
     if(semi.length)warnings.push("WARNING: semi-additive measure(s) "+semi.map(function(m){return m.name;}).join(", ")+" on an accumulating snapshot — balances belong on a periodic snapshot; an accumulating row is updated in place, so a balance here is only ever the latest value.");
     if(dimSeen["date_key"])warnings.push("WARNING: date_key on an accumulating snapshot is ambiguous — the milestone date keys carry the dates; a single date_key usually means this is really a transaction or periodic fact.");
     if(!degenCols.length)warnings.push("WARNING: accumulating snapshot "+f+" has no degenerate instance id (e.g. order_number:degenerate) — without one, the load cannot upsert the same pipeline instance as milestones land.");
   }
   var typeNote=opts.type==="periodic"?"periodic snapshot — one row per grain per "+(opts.snapshot||"day")+" snapshot; balances are semi-additive (sum across dims, never across snapshot dates)":
     opts.type==="accumulating"?"accumulating snapshot — one row per pipeline instance, updated in place as milestones land; lag measures fill in over time":
     "transaction fact — one row per event, insert-only";
   var out=[];
   warnings.forEach(function(w){out.push("-- "+w);});
   if(warnings.length)out.push("");
   out.push("-- "+f,"-- Grain: "+grain+". If two rows can share this grain, the design is wrong — fix the grain first.",
     "-- Fact type: "+typeNote+".","","create table "+f+" (");
   var lines=[]; /* {def,note} — comma goes before the comment */
   dims.forEach(function(d){
     var note;
     if(snapshotKey==="date_key"&&d.name==="date_key")note="snapshot date ("+(opts.snapshot||"day")+"-end), yyyymmdd, joins dim_date — the period this row balances at";
     else if(d.name==="date_key")note="yyyymmdd, joins dim_date";
     else note="joins dim_"+d.name.replace(/_key$/i,"");
     if(d.conformed==="conformed")note+=" (conformed — shared across marts, do not fork a local copy)";
     else if(d.conformed==="local")note+=" (local to this mart — not conformed; drill-across to other marts will not work on it)";
     lines.push({def:d.name+" int not null",note:note});
   });
   generated.forEach(function(g){lines.push({def:g.def,note:g.note});});
   degenCols.forEach(function(d){
     lines.push({def:d.name+" "+d.type,note:"degenerate dimension — stays on the fact, no dimension table"+(opts.type==="accumulating"?" (the pipeline instance id the load upserts by)":"")});
   });
   ms.filter(function(m){return m.kind!=="degenerate";}).forEach(function(m){
     lines.push({def:m.name+" "+m.type,note:m.kind==="semi"?"SEMI-ADDITIVE: sums across every dimension except time — snapshot it, never sum it over dates":
       m.kind==="non"?"NON-ADDITIVE: a ratio or percentage — store the numerator and denominator and compute it at query time"+(m.components?" ("+m.components[0]+" / "+m.components[1]+")":""):
       "additive: safe to sum across every dimension"});
   });
   if(opts.uniqueGrain){
     var grainKeys;
     if(opts.type==="accumulating"&&degenCols.length)grainKeys=degenCols.map(function(d){return d.name;});
     else{
       grainKeys=dims.map(function(d){return d.name;});
       if(snapshotKey&&snapshotKey!=="date_key")grainKeys.unshift(snapshotKey);
       degenCols.forEach(function(d){grainKeys.push(d.name);});
     }
     var base=f.split(".").pop();
     lines.push({def:"constraint uq_"+base+"_grain unique ("+grainKeys.join(", ")+")",
       note:"grain uniqueness enforced in DDL — a duplicate grain row fails the load instead of silently doubling measures"});
   }
   lines.forEach(function(l,i){
     out.push("  "+l.def+(i<lines.length-1?",":"")+"  -- "+l.note);
   });
   out.push(");","","-- Reviewer checklist:",
     "-- 1) Grain declared in one sentence, and the load enforces it (unique key or dedupe on the grain).",
     "-- 2) Every measure classified above — an unclassified measure becomes a wrong dashboard number later.",
     "-- 3) Degenerate dimensions (order numbers, invoice ids) stay on the fact, not in a junk dimension,",
     "--    unless they carry attributes worth conforming.");
   var n=4;
   if(opts.uniqueGrain)out.push("-- "+(n++)+") Grain uniqueness is enforced by the unique constraint above — make sure the load fails loudly on a duplicate, not dedupes silently.");
   else out.push("-- "+(n++)+") No unique-grain constraint requested — add the unique-grain option to enforce the grain in DDL, or enforce it in the load and prove it in tests.");
   ms.filter(function(m){return m.components;}).forEach(function(m){
     out.push("-- "+(n++)+") "+m.name+" = "+m.components[0]+" / "+m.components[1]+" at query time; store the components, never average the ratio.");
   });
   var conformedDims=dims.filter(function(d){return d.conformed==="conformed";});
   var localDims=dims.filter(function(d){return d.conformed==="local";});
   if(conformedDims.length)out.push("-- "+(n++)+") Conformed dimensions declared: "+conformedDims.map(function(d){return "dim_"+d.name.replace(/_key$/i,"");}).join(", ")+" — reuse these exact tables in every mart that shares the grain.");
   else out.push("-- "+(n++)+") No dimension key is marked (conformed) — declare shared dimensions like customer_key(conformed) so drill-across marts is a design decision, not an accident.");
   if(localDims.length)out.push("-- "+(n++)+") Local dimension(s): "+localDims.map(function(d){return d.name;}).join(", ")+" — fine for mart-only attributes, but they cannot be drilled across; conform them before a second mart needs them.");
   if(opts.type==="periodic")out.push("-- "+(n++)+") Periodic load: one snapshot batch per "+(opts.snapshot||"day")+"; a missed period is a hole in every trend — backfill the snapshot, do not carry balances forward silently. Semi-additive measures are read at one snapshot date (or last-value), never summed over dates.");
   if(opts.type==="accumulating")out.push("-- "+(n++)+") Accumulating load: upsert by the degenerate instance id, stamp each milestone key as it lands (-1 until then), recompute lags; late milestones update the same row, never insert a second one.");
   return out.join("\n");
 }});
