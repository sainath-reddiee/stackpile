/* Stackpile tool: star-schema (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("star-schema",{id:"star-schema",cat:"Data Engineering",name:"Star Schema Generator",desc:"Generate a dimensional model — dimension tables with surrogate keys and a fact table wired to them — from 'fact: measures | dimension: attributes | …'.",
 sample:"fct_orders: total, quantity | customer: name, city, tier | product: name, category",
 run:function(inp){
  /* Syntax (segments separated by |, fact first):
       fact[(grain=order_line)][type=transaction|periodic|accumulating]: measure[:type[:additive|semi-additive|non-additive|degenerate]], …
         measure shorthand: name:degenerate;  non-additive components: margin_pct:double:non-additive(margin,revenue)
         accumulating milestones: ordered_on:milestone (or ordered_on:date:milestone), shipped_on:milestone, …
       dim[scd1|scd2|scd3|junk][conformed][roles=order_date,ship_date]: attr[:type[:tracked]], …
         role-playing shorthand: date as order_date  (one role; use roles=a,b for several FKs to one dim)
         scd3: mark each history-tracked attribute with :tracked — emits current + prior_<attr> + <attr>_effective_from
       bridge <name>[no-weight]: dimA, dimB   (many-to-many; weighting_factor column unless [no-weight])
     Types optional; defaults varchar / decimal(18,2). */
  if(/create\s+table/i.test(String(inp||"")))
    throw new Error("That is CREATE TABLE DDL — this generator needs the fact/dimension split and measure additivity, which DDL cannot tell it. Translate it to: fct_orders(grain=order_line): total, quantity | customer[scd2]: name, city | product: name, category");
  var RESERVED={order:1,group:1,user:1,select:1,from:1,where:1,table:1,column:1,check:1,primary:1,key:1,index:1,value:1,case:1,when:1,then:1,else:1,end:1,and:1,or:1,not:1,null:1,true:1,false:1,left:1,right:1,join:1,on:1,as:1,by:1,limit:1,offset:1,union:1,all:1,distinct:1,having:1,window:1,partition:1,over:1,current_date:1,current_timestamp:1};
  function checkReserved(name,what){
    if(Object.prototype.hasOwnProperty.call(RESERVED,String(name).toLowerCase()))
      throw new Error(what+" '"+name+"' is a reserved SQL word — generated DDL would not parse unquoted. Rename it, e.g. "+String(name).toLowerCase()+"_value.");
  }
  var segs=String(inp||"").split("|").map(function(x){return x.trim();}).filter(Boolean);
  if(segs.length<2)throw new Error("Use: fact: measures | dimension: attributes | dimension: attributes");
  var TYPES=/^(varchar(\(\d{1,5}\))?|text|int|bigint|smallint|decimal\(\d{1,2},\d{1,2}\)|numeric\(\d{1,2},\d{1,2}\)|boolean|date|timestamp|double)$/i;
  var KINDS=["additive","semi-additive","non-additive","degenerate"];
  function ident(s,what){if(!/^[A-Za-z_][\w]*$/.test(s))throw new Error(what+" '"+s+"' is not a plain identifier.");return s;}
  function splitTop(text,owner){
    var parts=[],depth=0,cur="";
    for(var i=0;i<text.length;i++){var ch=text[i];
      if(ch==="(")depth++;else if(ch===")")depth--;
      if(ch===","&&depth===0){parts.push(cur);cur="";}else cur+=ch;}
    if(depth!==0)throw new Error("Unbalanced parentheses in "+owner+" column list: '"+text+"'");
    parts.push(cur);
    return parts.map(function(c){return c.trim();}).filter(Boolean);
  }
  function parseCols(text,isFact,owner){
    var seen=Object.create(null),cols=[];
    splitTop(text,owner).forEach(function(raw){
      var components=null,body=raw;
      var cm=body.match(/^(.*?)\(\s*([A-Za-z_][\w]*(?:\s*,\s*[A-Za-z_][\w]*)*)\s*\)\s*$/);
      if(cm&&/:/.test(cm[1])){body=cm[1].trim();components=cm[2].split(",").map(function(x){return x.trim();});}
      var parts=body.split(":").map(function(x){return x.trim();});
      if(parts.length>3)throw new Error("Column '"+raw+"' in "+owner+": use name[:type"+(isFact?"[:additive|semi-additive|non-additive|degenerate]":"[:tracked]")+"].");
      var name=ident(parts[0],"Column");checkReserved(name,"Column");
      if(seen[name.toLowerCase()])throw new Error("Duplicate column '"+name+"' in "+owner+" — remove the repeat.");
      seen[name.toLowerCase()]=1;
      var type=parts[1]||"",kind=parts[2]?parts[2].toLowerCase():"",tracked=false,milestone=false;
      if(isFact){
        if(type.toLowerCase()==="milestone"||kind==="milestone"){milestone=true;if(type.toLowerCase()==="milestone")type="";if(kind==="milestone")kind="";}
        else if(KINDS.indexOf(type.toLowerCase())>=0&&!kind){kind=type.toLowerCase();type="";}
        if(kind&&KINDS.indexOf(kind)<0)throw new Error("Measure tag '"+parts[2]+"' on "+name+" — use additive, semi-additive, non-additive or degenerate.");
        if(kind==="tracked")throw new Error("Measure '"+name+"': :tracked is an SCD3 dimension-attribute tag, not a fact measure tag.");
        if(milestone&&kind)throw new Error("Milestone '"+name+"' cannot also be tagged '"+kind+"' — a milestone becomes a date key on the fact, not a measure.");
        if(components&&kind!=="non-additive")throw new Error("Measure '"+name+"': components in parentheses belong on a non-additive measure, e.g. margin_pct:double:non-additive(margin,revenue).");
        if(components&&components.length!==2)throw new Error("Non-additive measure '"+name+"' needs exactly two components (numerator,denominator), e.g. "+name+":non-additive(margin,revenue) — got "+components.length+".");
        if(components)components.forEach(function(c){
          if(c.toLowerCase()===name.toLowerCase())throw new Error("Non-additive measure '"+name+"' lists itself as a component — components are the stored numerator and denominator.");
        });
        if(components&&components[0].toLowerCase()===components[1].toLowerCase())throw new Error("Non-additive measure '"+name+"' lists component '"+components[0]+"' twice — numerator and denominator must differ.");
      }else{
        if(components)throw new Error("Attribute '"+raw+"' in "+owner+": component lists belong on non-additive fact measures, not dimension attributes.");
        if(type.toLowerCase()==="tracked"&&!kind){tracked=true;type="";}
        else if(kind==="tracked"){tracked=true;kind="";}
        else if(kind)throw new Error("Attribute '"+raw+"' in "+owner+": additivity/degenerate tags belong on fact measures, not dimension attributes (SCD3 attributes use :tracked).");
      }
      var explicitType=!!type;
      type=type?type.toLowerCase().replace(/\s+/g,""):(milestone?"date":isFact?"decimal(18,2)":"varchar");
      var dmT=type.match(/^(?:decimal|numeric)\((\d+),(\d+)\)$/);
      if(dmT&&(+dmT[1]<1||+dmT[1]>38||+dmT[2]>+dmT[1]))
        throw new Error("Type '"+type+"' for "+owner+"."+name+" is invalid — decimal precision 1..38 and scale 0..precision, e.g. decimal(18,2).");
      var vmT=type.match(/^varchar\((\d+)\)$/);
      if(vmT&&(+vmT[1]<1||+vmT[1]>65535))
        throw new Error("Type '"+type+"' for "+owner+"."+name+" is outside the portable varchar range 1..65535.");
      if(!TYPES.test(type))throw new Error("Type '"+parts[1]+"' for "+owner+"."+name+" is not supported — use varchar(n), text, int, bigint, decimal(p,s), boolean, date, timestamp or double.");
      if(milestone&&type!=="date"&&type!=="timestamp")throw new Error("Milestone '"+name+"' has type '"+type+"' — milestones are dates: use "+name+":milestone or "+name+":date:milestone.");
      if(kind==="degenerate"&&!explicitType)type="varchar";
      cols.push({name:name,type:type,kind:kind||(isFact&&!milestone?"additive":""),tracked:tracked,milestone:milestone,components:components});
    });
    if(!cols.length)throw new Error(owner+" has no columns — list at least one after the colon.");
    return cols;
  }
  function bracketGroups(head){
    var groups=[],rest=head.replace(/\[([^\]]*)\]/g,function(m,g){groups.push(g.trim());return "";}).trim();
    if(/[\[\]]/.test(rest))throw new Error("Segment '"+head+"': unbalanced brackets — variants look like customer[scd2], date[roles=order_date,ship_date].");
    return {rest:rest,groups:groups};
  }
  function parseFact(seg){
    var m=seg.match(/^([^:]+):\s*(.+)$/);
    if(!m)throw new Error("Each segment needs 'name: col, col' — got '"+seg+"'");
    var head=m[1].trim(),grain="",type="transaction",typeGiven=false;
    var bg=bracketGroups(head);head=bg.rest;
    bg.groups.forEach(function(g){
      var tm=g.match(/^type\s*=\s*([A-Za-z-]+)$/i);
      if(/^scd[123]$/i.test(g))throw new Error("SCD type belongs on a dimension, not the fact '"+m[1].trim()+"'.");
      if(/^roles?\s*=/i.test(g))throw new Error("Roles belong on a dimension, not the fact — e.g. date[roles=order_date,ship_date]: day_name.");
      if(!tm)throw new Error("Fact variant '["+g+"]' is not recognised — use [type=transaction], [type=periodic] or [type=accumulating].");
      if(typeGiven)throw new Error("Fact declares [type=…] twice — pick one fact type.");
      type=tm[1].toLowerCase();typeGiven=true;
      if(["transaction","periodic","accumulating"].indexOf(type)<0)throw new Error("Fact type '"+tm[1]+"' is not recognised — use transaction, periodic or accumulating.");
    });
    var gm=head.match(/^(.+?)\(\s*grain\s*=\s*([A-Za-z_][\w ]*?)\)$/i);
    if(gm){head=gm[1].trim();grain=gm[2].trim();}
    else if(/\(/.test(head))throw new Error("Segment '"+head+"': fact variant is (grain=order_line), e.g. fct_orders(grain=order_line): total");
    var name=ident(head,"Fact");checkReserved(name,"Fact table");
    return {name:name,grain:grain,type:type,typeGiven:typeGiven,cols:parseCols(m[2],true,"fact "+name)};
  }
  function parseDim(seg){
    var m=seg.match(/^([^:]+):\s*(.+)$/);
    if(!m)throw new Error("Each segment needs 'name: col, col' — got '"+seg+"'");
    var head=m[1].trim(),scd="scd1",scdGiven=false,junk=false,conformed=false,roles=[];
    var bg=bracketGroups(head);head=bg.rest;
    bg.groups.forEach(function(g){
      var rm=g.match(/^roles?\s*=\s*(.*)$/i);
      if(/^scd[123]$/i.test(g)){
        if(scdGiven)throw new Error("Dimension '"+head+"' declares an SCD type twice — pick one of [scd1], [scd2], [scd3].");
        scd=g.toLowerCase();scdGiven=true;
      }
      else if(/^junk$/i.test(g))junk=true;
      else if(/^conformed$/i.test(g))conformed=true;
      else if(rm){
        if(roles.length)throw new Error("Dimension '"+head+"' declares roles twice — combine them: [roles=order_date,ship_date].");
        roles=rm[1].split(",").map(function(x){return x.trim();}).filter(Boolean);
        if(!roles.length)throw new Error("Dimension '"+head+"': [roles=…] is empty — name at least one role, e.g. [roles=order_date,ship_date].");
        roles.forEach(function(r){ident(r,"Role");});
      }
      else if(/^type\s*=/i.test(g))throw new Error("Fact type belongs on the fact, not dimension '"+head+"' — e.g. fct_orders[type=periodic]: balance.");
      else throw new Error("Segment '"+m[1].trim()+"': dimension variant is [scd1], [scd2], [scd3], [junk], [conformed] or [roles=a,b], e.g. customer[scd2]: name, city");
    });
    var am=head.match(/^(.+?)\s+as\s+(\S+)$/i);
    if(am){
      if(roles.length)throw new Error("Dimension '"+head+"' uses both 'as <role>' and [roles=…] — pick one role syntax.");
      head=am[1].trim();roles=[ident(am[2],"Role")];
    }
    if(/\(/.test(head)){
      if(/\(\s*grain\s*=/i.test(head))throw new Error("Grain belongs on the fact, not dimension '"+head+"'.");
      throw new Error("Segment '"+head+"': dimension variants use brackets — [scd1], [scd2], [scd3], [junk], [conformed], [roles=a,b].");
    }
    var name=ident(head,"Dimension");
    if(/^dim_/i.test(name))name=name.slice(4); /* dim_customer -> customer, never dim_dim_customer */
    if(junk&&scd!=="scd1")throw new Error("Dimension '"+name+"' is [junk] and ["+scd+"] — a junk dimension holds low-cardinality flags overwritten in place; history-tracked attributes belong in their own [scd2]/[scd3] dimension.");
    var cols=parseCols(m[2],false,"dim_"+name);
    var tracked=cols.filter(function(c){return c.tracked;});
    if(scd==="scd3"&&!tracked.length)throw new Error("Dimension '"+name+"' is [scd3] but no attribute is marked :tracked — SCD3 keeps current + prior values only for tracked attributes, e.g. customer[scd3]: name, city:varchar:tracked.");
    if(scd!=="scd3"&&tracked.length)throw new Error("Dimension '"+name+"' marks "+tracked.map(function(c){return c.name;}).join(", ")+" :tracked but is not [scd3] — add [scd3] or drop :tracked.");
    if(scd==="scd2")["effective_from","effective_to","is_current","row_hash"].forEach(function(gen){
      if(cols.some(function(x){return x.name.toLowerCase()===gen;}))
        throw new Error("Attribute '"+gen+"' collides with the SCD2 column generated for dim_"+name+" — rename it (the generated "+gen+" carries the history dating).");
    });
    tracked.forEach(function(c){
      if(c.name.toLowerCase()===name.toLowerCase()+"_id")throw new Error("Attribute '"+c.name+"' is the natural key of dim_"+name+" — a key cannot be SCD3-tracked; track a descriptive attribute instead.");
      ["prior_"+c.name,c.name+"_effective_from"].forEach(function(gen){
        if(cols.some(function(x){return x.name.toLowerCase()===gen.toLowerCase();}))
          throw new Error("Attribute '"+gen+"' collides with the SCD3 column generated for tracked '"+c.name+"' in dim_"+name+" — rename it.");
      });
    });
    return {name:name,scd:scd,junk:junk,conformed:conformed,roles:roles,cols:cols};
  }
  function parseBridge(seg){
    var m=seg.match(/^bridge\s+([^:]+):\s*(.+)$/i);
    if(!m)throw new Error("Bridge segment needs 'bridge <name>: dimA, dimB' — got '"+seg+"'");
    var bg=bracketGroups(m[1].trim()),weight=true,weightGiven=false;
    bg.groups.forEach(function(g){
      if(/^(no-weight|noweight)$/i.test(g)){if(weightGiven)throw new Error("Bridge '"+bg.rest+"' declares weighting twice.");weight=false;weightGiven=true;}
      else if(/^weight$/i.test(g)){if(weightGiven)throw new Error("Bridge '"+bg.rest+"' declares weighting twice.");weight=true;weightGiven=true;}
      else throw new Error("Bridge variant '["+g+"]' is not recognised — weighting_factor is included by default; use [no-weight] to omit it.");
    });
    var name=ident(bg.rest,"Bridge");
    if(/^bridge_/i.test(name))name=name.slice(7);
    var members=splitTop(m[2],"bridge_"+name).map(function(x){
      var mem=ident(x,"Bridge member");
      if(/^dim_/i.test(mem))mem=mem.slice(4);
      return mem;
    });
    if(members.length<2)throw new Error("Bridge '"+name+"' needs at least two dimensions to bridge, e.g. bridge "+name+": customer, segment — got "+members.length+".");
    var seen=Object.create(null);
    members.forEach(function(mem){
      if(seen[mem.toLowerCase()])throw new Error("Bridge '"+name+"' lists dimension '"+mem+"' twice.");
      seen[mem.toLowerCase()]=1;
    });
    return {name:name,members:members,weight:weight};
  }
  if(/^bridge\b/i.test(segs[0]))throw new Error("The fact segment comes first; bridge segments follow the dimensions they bridge, e.g. fct_orders: total | customer: name | segment: name | bridge segment: customer, segment.");
  var fact=parseFact(segs[0]),dims=[],bridges=[];
  segs.slice(1).forEach(function(s){
    if(/^bridge\b/i.test(s))bridges.push(parseBridge(s));else dims.push(parseDim(s));
  });
  if(!dims.length)throw new Error("Declare at least one dimension segment, e.g. customer: name, city — a fact with no dimensions is just a flat table.");
  var dimNames=Object.create(null),warnings=[];
  dims.forEach(function(d){
    if(dimNames[d.name.toLowerCase()])throw new Error("Duplicate dimension '"+d.name+"' — conform it once and reuse (for role-playing FKs use "+d.name+"[roles=a,b] on one segment).");
    dimNames[d.name.toLowerCase()]=1;
    if(d.name.toLowerCase()===fact.name.toLowerCase()||("dim_"+d.name).toLowerCase()===fact.name.toLowerCase())
      throw new Error("Dimension '"+d.name+"' collides with the fact table name '"+fact.name+"'.");
    d.cols.forEach(function(c){
      if(c.name.toLowerCase()===d.name.toLowerCase()+"_key")throw new Error("Attribute '"+c.name+"' collides with the generated surrogate key in dim_"+d.name+" — rename it.");
    });
  });
  /* Role-playing FKs + generated fact columns, all collision-checked together. */
  function roleKey(r){return /_key$/i.test(r)?r:r+"_key";}
  function roleBase(r){return r.replace(/_key$/i,"");}
  var fks=[],roleSeen=Object.create(null);
  dims.forEach(function(d){
    if(!d.roles.length){fks.push({col:d.name+"_key",dim:d,role:null});return;}
    var local=Object.create(null);
    d.roles.forEach(function(r){
      if(local[r.toLowerCase()])throw new Error("Dimension '"+d.name+"' lists role '"+r+"' twice — each role is one FK; duplicates would generate the same column.");
      local[r.toLowerCase()]=1;
      if(roleSeen[r.toLowerCase()])throw new Error("Role '"+r+"' is claimed by both dim_"+roleSeen[r.toLowerCase()]+" and dim_"+d.name+" — role names must be unique across the model.");
      roleSeen[r.toLowerCase()]=d.name;
      fks.push({col:roleKey(r),dim:d,role:r});
    });
  });
  var fkSeen=Object.create(null);
  fks.forEach(function(f){
    if(fkSeen[f.col.toLowerCase()])throw new Error("Foreign key '"+f.col+"' would be generated twice (dim_"+fkSeen[f.col.toLowerCase()]+" and dim_"+f.dim.name+") — rename the role or dimension so every FK column is unique.");
    fkSeen[f.col.toLowerCase()]=f.dim.name;
    if(f.role&&dimNames[roleBase(f.role).toLowerCase()]&&roleBase(f.role).toLowerCase()!==f.dim.name.toLowerCase())
      throw new Error("Role '"+f.role+"' on dim_"+f.dim.name+" collides with dimension '"+roleBase(f.role)+"' (view dim_"+roleBase(f.role)+" would clash with that table) — rename the role.");
  });
  bridges.forEach(function(b){
    if(dimNames[b.name.toLowerCase()])throw new Error("Bridge '"+b.name+"' collides with dimension '"+b.name+"' — name the bridge for the relationship, e.g. bridge customer_segment: customer, segment.");
    if(b.name.toLowerCase()===fact.name.toLowerCase()||("bridge_"+b.name).toLowerCase()===fact.name.toLowerCase())
      throw new Error("Bridge '"+b.name+"' collides with the fact table name '"+fact.name+"'.");
    b.members.forEach(function(mem){
      if(!dimNames[mem.toLowerCase()])
        throw new Error("Bridge '"+b.name+"' references dimension '"+mem+"', which is not declared — declared dimensions: "+dims.map(function(d){return d.name;}).join(", ")+". Declare it as its own segment first.");
      if(mem.toLowerCase()===fact.name.toLowerCase())throw new Error("Bridge '"+b.name+"' cannot bridge the fact table '"+fact.name+"'.");
    });
    if(bridges.filter(function(x){return x.name.toLowerCase()===b.name.toLowerCase();}).length>1)
      throw new Error("Duplicate bridge '"+b.name+"' — one bridge table per many-to-many relationship.");
  });
  var milestones=fact.cols.filter(function(c){return c.milestone;});
  var measures=fact.cols.filter(function(c){return !c.milestone;});
  if(fact.type==="accumulating"&&milestones.length<2)
    throw new Error("Accumulating snapshot '"+fact.name+"' needs at least two milestone dates to accumulate between, e.g. ordered_on:milestone, shipped_on:milestone, delivered_on:milestone — got "+milestones.length+".");
  if(fact.type!=="accumulating"&&milestones.length)
    throw new Error("Milestone(s) "+milestones.map(function(c){return c.name;}).join(", ")+" declared but fact type is "+fact.type+" — milestones belong on an accumulating snapshot: "+fact.name+"[type=accumulating]: …");
  if(!measures.length)throw new Error("Fact '"+fact.name+"' has no measures — list at least one measure column (milestones alone do not make a fact).");
  var dateDim=dims.filter(function(d){return d.name.toLowerCase()==="date";})[0]||null;
  var generated=[]; /* {col, def, note} fact columns the tool adds */
  function addGenerated(col,def,note,what){
    if(generated.some(function(g){return g.col.toLowerCase()===col.toLowerCase();}))
      throw new Error("Generated column '"+col+"' ("+what+") collides with another generated column — rename the milestone/role/bridge that produced it.");
    generated.push({col:col,def:def,note:note});
  }
  var snapshotKey=null;
  if(fact.type==="periodic"){
    if(fkSeen["date_key"]&&dateDim&&!dateDim.roles.length){snapshotKey="date_key";}
    else{
      snapshotKey="snapshot_date_key";
      addGenerated(snapshotKey,"snapshot_date_key int not null"+(dateDim?" references dim_date(date_key)":""),
        dateDim?"snapshot date — the period this row balances at":"snapshot date, yyyymmdd — joins your dim_date; the period this row balances at","periodic snapshot date");
    }
  }
  var milestoneKeys=milestones.map(function(c){
    var base=c.name.replace(/_(date|on|at)$/i,""),col=base+"_date_key";
    addGenerated(col,col+" int not null default -1"+(dateDim?" references dim_date(date_key)":""),
      "milestone: "+c.name+" (-1 = not yet reached; update in place when it lands)","milestone "+c.name);
    return {name:c.name,base:base,col:col};
  });
  for(var mi=0;mi+1<milestoneKeys.length;mi++){
    var lagCol="days_"+milestoneKeys[mi].base+"_to_"+milestoneKeys[mi+1].base;
    addGenerated(lagCol,lagCol+" int","lag "+milestoneKeys[mi].name+" → "+milestoneKeys[mi+1].name+"; null until both milestones land, recomputed on update","milestone lag");
  }
  bridges.forEach(function(b){
    addGenerated(b.name+"_group_key",b.name+"_group_key bigint not null",
      "joins bridge_"+b.name+" — one group per fact row; load the bridge group before the fact","bridge "+b.name);
  });
  var componentCols=[];
  measures.forEach(function(c){
    if(!c.components)return;
    c.components.forEach(function(comp){
      checkReserved(comp,"Component");
      var compM=fact.cols.filter(function(x){return x.name.toLowerCase()===comp.toLowerCase();})[0];
      if(compM&&compM.kind==="degenerate")
        throw new Error("Non-additive measure '"+c.name+"' lists degenerate dimension '"+comp+"' as a component — components must be stored numeric measures (numerator, denominator).");
      if(compM&&compM.milestone)
        throw new Error("Non-additive measure '"+c.name+"' lists milestone '"+comp+"' as a component — components must be stored numeric measures.");
      if(measures.some(function(x){return x.name.toLowerCase()===comp.toLowerCase();}))return;
      if(componentCols.some(function(x){return x.name.toLowerCase()===comp.toLowerCase();}))return;
      componentCols.push({name:comp,forMeasure:c.name});
    });
  });
  componentCols.forEach(function(c){
    addGenerated(c.name,c.name+" decimal(18,2)","stored component of "+c.forMeasure+" — additive; "+c.forMeasure+" is recomputed from its components at query time","component of "+c.forMeasure);
  });
  var autoDateKey=fact.type==="transaction"&&!fkSeen["date_key"]&&!dateDim;
  if(autoDateKey)addGenerated("date_key","date_key int not null","yyyymmdd, joins your dim_date (declare a date dimension to generate it here)","event date");
  generated.forEach(function(g){
    if(fkSeen[g.col.toLowerCase()])throw new Error("Generated column '"+g.col+"' collides with the foreign key to dim_"+fkSeen[g.col.toLowerCase()]+" — rename the milestone/role/bridge that produced it.");
  });
  fact.cols.forEach(function(c){
    if(fkSeen[c.name.toLowerCase()])throw new Error("Measure '"+c.name+"' collides with the generated foreign key to dim_"+fkSeen[c.name.toLowerCase()]+" — rename it.");
    if(generated.some(function(g){return g.col.toLowerCase()===c.name.toLowerCase()&&!componentCols.some(function(x){return x.name===g.col;});}))
      throw new Error("Measure '"+c.name+"' collides with a generated fact column of the same name (snapshot/milestone/lag/bridge key) — rename the measure.");
  });
  /* Loud warnings: generated anyway, never silently wrong. */
  if(!fact.grain)warnings.push("WARNING: no grain declared for "+fact.name+" — grain is the contract every measure obeys. Declare it: "+fact.name+"(grain=order_line): …");
  var semi=measures.filter(function(c){return c.kind==="semi-additive";});
  var additive=measures.filter(function(c){return c.kind==="additive";});
  if(fact.type==="periodic"){
    if(!semi.length)warnings.push("WARNING: periodic snapshot "+fact.name+" has no semi-additive measure — a periodic snapshot exists to carry balances/levels that sum across dimensions but never across time. Tag balances :semi-additive, or this is really a transaction fact.");
    if(additive.length)warnings.push("WARNING: additive measure(s) "+additive.map(function(c){return c.name;}).join(", ")+" on a periodic snapshot are period flows only — summing them across snapshot dates double-counts unless each row holds just that period's activity.");
    if(fact.grain&&!/snapshot|period|date|day|week|month|quarter|year/i.test(fact.grain))warnings.push("WARNING: periodic grain '"+fact.grain+"' does not mention the snapshot period — a periodic grain reads like 'one row per account per month-end snapshot'.");
  }
  if(fact.type==="accumulating"&&semi.length)
    warnings.push("WARNING: semi-additive measure(s) "+semi.map(function(c){return c.name;}).join(", ")+" on an accumulating snapshot — balances belong on a periodic snapshot; an accumulating row is updated in place, so a balance here is only ever the latest value.");
  if(fact.type==="accumulating"&&fkSeen["date_key"])
    warnings.push("WARNING: plain date_key FK on accumulating snapshot "+fact.name+" is ambiguous — the milestone date keys carry the dates; give the date dimension roles ([roles=…]) or drop it.");
  dims.forEach(function(d){
    if(!d.junk)return;
    var odd=d.cols.filter(function(c){return !/^(boolean|varchar|text)/.test(c.type);});
    if(odd.length)warnings.push("WARNING: junk dimension dim_"+d.name+" holds non-flag attribute(s) "+odd.map(function(c){return c.name+" ("+c.type+")";}).join(", ")+" — junk dimensions are for low-cardinality flags/indicators; measures belong on the fact, descriptive attributes in their own dimension.");
  });
  bridges.forEach(function(b){
    if(!b.weight)warnings.push("WARNING: bridge_"+b.name+" has no weighting_factor — measures joined through it will double-count across group members. Keep [no-weight] only for existence/filter joins, never for summed measures.");
  });
  var out=[];
  warnings.forEach(function(w){out.push("-- "+w);});
  if(warnings.length)out.push("");
  dims.forEach(function(d){
    var natKey=d.name+"_id";
    var hasNat=d.cols.some(function(c){return c.name.toLowerCase()===natKey;});
    var kindNote=d.junk?"junk dimension (low-cardinality flags/indicators grouped to keep the fact narrow)":
      d.scd==="scd2"?"SCD Type 2 (history rows, effective dating)":
      d.scd==="scd3"?"SCD Type 3 (current + prior value per tracked attribute; older history is overwritten — use SCD2 if you need it)":
      "SCD Type 1 (overwrite in place)";
    out.push("-- dim_"+d.name+": "+kindNote+(d.conformed?"; conformed — shared across marts, do not fork a local copy":""));
    if(d.roles.length)out.push("-- role-playing: one dim_"+d.name+", "+d.roles.length+" fact FK(s) ("+d.roles.map(roleKey).join(", ")+") — never copy the dimension per role.");
    out.push("create table dim_"+d.name+" (");
    var lines=[{def:d.name+"_key bigint generated always as identity primary key",note:""}];
    if(!hasNat)lines.push({def:natKey+" varchar not null",note:"natural/business key from source"});
    d.cols.forEach(function(c){
      var isNat=c.name.toLowerCase()===natKey;
      lines.push({def:c.name+" "+c.type+(isNat?" not null":""),note:isNat?"natural/business key from source":c.tracked?"current value (SCD3 tracked)":""});
      if(c.tracked){
        lines.push({def:"prior_"+c.name+" "+c.type,note:"previous value (SCD3; the value before that is gone)"});
        lines.push({def:c.name+"_effective_from date",note:"when the current "+c.name+" took effect"});
      }
    });
    if(d.scd==="scd2"){
      lines.push({def:"effective_from date not null",note:""},
                 {def:"effective_to date",note:"null = current row"},
                 {def:"is_current boolean not null default true",note:""},
                 {def:"row_hash varchar",note:"hash of tracked attributes, for change detection"});
    }
    out.push(lines.map(function(l,i){return "  "+l.def+(i<lines.length-1?",":"")+(l.note?"  -- "+l.note:"");}).join("\n"));
    out.push(");");
    var unknownCols=[d.name+"_key"].concat(hasNat?[]:[natKey]).concat(d.cols.map(function(c){return c.name;})).concat(d.scd==="scd2"?["effective_from","is_current"]:[]);
    var unknownVals=["-1"].concat(unknownCols.slice(1).map(function(cn){
      var col=d.cols.filter(function(c){return c.name===cn;})[0];
      if(cn==="effective_from")return "'1900-01-01'";
      if(cn==="is_current")return "true";
      var isNat=cn.toLowerCase()===natKey.toLowerCase();
      if(!col)return "'Unknown'";
      if(/^(int|bigint|smallint|decimal|numeric|double)/.test(col.type))return isNat?"-1":"null";
      if(col.type==="boolean")return isNat?"false":"null";
      if(col.type==="date")return "'1900-01-01'";
      if(col.type==="timestamp")return "'1900-01-01 00:00:00'";
      var vm2=col.type.match(/^varchar\((\d+)\)$/);
      if(vm2&&+vm2[1]<7)return "'"+("Unknown".slice(0,+vm2[1]))+"'";
      return "'Unknown'";
    }));
    out.push("insert into dim_"+d.name+" ("+unknownCols.join(", ")+") values ("+unknownVals.join(", ")+") overriding system value;  -- unknown member, facts never drop on a missing dim");
    d.roles.forEach(function(r){
      out.push("create view dim_"+roleBase(r)+" as select * from dim_"+d.name+";  -- role-playing alias so BI tools can join "+roleKey(r)+" without a self-join puzzle");
    });
    out.push("");
  });
  bridges.forEach(function(b){
    out.push("-- bridge_"+b.name+": many-to-many between "+b.members.map(function(x){return "dim_"+x;}).join(", ")+
      (b.weight?"; weighting_factor allocates each fact measure across the group (weights per group must sum to 1)":"; no weighting factor — filter joins only, summed measures double-count"));
    out.push("create table bridge_"+b.name+" (");
    var blines=[{def:b.name+"_group_key bigint not null",note:"one group per fact row, allocated at load"}];
    b.members.forEach(function(mem){
      var dim=dims.filter(function(d){return d.name.toLowerCase()===mem.toLowerCase();})[0];
      blines.push({def:dim.name+"_key bigint not null references dim_"+dim.name+"("+dim.name+"_key)",note:""});
    });
    if(b.weight)blines.push({def:"weighting_factor decimal(9,6) not null default 1",note:"share of the fact measure allocated to this member; per group the weights sum to 1"});
    blines.push({def:"primary key ("+b.name+"_group_key, "+b.members.map(function(mem){
      return dims.filter(function(d){return d.name.toLowerCase()===mem.toLowerCase();})[0].name+"_key";
    }).join(", ")+")",note:""});
    out.push(blines.map(function(l,i){return "  "+l.def+(i<blines.length-1?",":"")+(l.note?"  -- "+l.note:"");}).join("\n"));
    out.push(");","");
  });
  var typeNote=fact.type==="periodic"?"periodic snapshot — one row per grain per snapshot period; balances are semi-additive (sum across dims, never across "+(snapshotKey||"snapshot dates")+")":
    fact.type==="accumulating"?"accumulating snapshot — one row per pipeline instance, updated in place as milestones land; lag measures fill in over time":
    "transaction fact — one row per event, insert-only";
  out.push("-- "+fact.name+": "+typeNote);
  out.push("create table "+fact.name+" (");
  var flines=[];
  fks.forEach(function(f){
    var note=f.role?"role-playing FK to dim_"+f.dim.name:"";
    if(snapshotKey==="date_key"&&f.col==="date_key")note="snapshot date: the period this row balances at";
    flines.push({def:f.col+" bigint not null references dim_"+f.dim.name+"("+f.dim.name+"_key)",note:note});
  });
  generated.forEach(function(g){flines.push({def:g.def,note:g.note});});
  measures.forEach(function(c){
    var note=c.kind==="degenerate"?"degenerate dimension (stays on the fact, no dim table)":
             c.kind==="semi-additive"?"semi-additive: sum across dims, never across time (use last/first)":
             c.kind==="non-additive"?"NON-additive: do not sum; recompute from components"+(c.components?" ("+c.components.join(" / ")+")":""):"";
    flines.push({def:c.name+" "+c.type,note:note});
  });
  out.push(flines.map(function(l,i){return "  "+l.def+(i<flines.length-1?",":"")+(l.note?"  -- "+l.note:"");}).join("\n"));
  out.push(");","");
  out.push("-- Grain: "+(fact.grain?"one row per "+fact.grain:"one row per fact event (declare it: "+fact.name+"(grain=…) — grain is the contract every measure obeys)")+".");
  var nonAdd=measures.filter(function(c){return c.kind!=="additive"&&c.kind!=="degenerate";});
  if(nonAdd.length)out.push("-- Careful: "+nonAdd.map(function(c){return c.name+" ("+c.kind+")";}).join(", ")+" must not be blindly summed in dashboards.");
  measures.filter(function(c){return c.components;}).forEach(function(c){
    out.push("-- "+c.name+" = "+c.components[0]+" / "+c.components[1]+" at query time; store the components, never average the ratio.");
  });
  if(fact.type==="accumulating")out.push("-- Accumulating load: upsert by the degenerate instance id, stamp each milestone key as it lands (-1 until then), recompute lags; late milestones update the same row, never insert a second one.");
  if(fact.type==="periodic")out.push("-- Periodic load: one snapshot batch per period; a missed period is a hole in every trend — backfill the snapshot, do not carry balances forward silently.");
  bridges.forEach(function(b){
    out.push("-- Bridge use: join "+fact.name+"."+b.name+"_group_key = bridge_"+b.name+"."+b.name+"_group_key"+(b.weight?", multiply measures by weighting_factor before summing":"")+".");
  });
  var conformedDims=dims.filter(function(d){return d.conformed;});
  if(conformedDims.length)out.push("-- Conformed dimensions declared: "+conformedDims.map(function(d){return "dim_"+d.name;}).join(", ")+" — reuse these exact tables in every mart that shares the grain; local copies break drill-across.");
  else out.push("-- Conformed dimensions (one shared dim_"+dims[0].name+") beat one-off copies per mart — mark shared dims [conformed] to declare them.");
  return out.join("\n");
}});
