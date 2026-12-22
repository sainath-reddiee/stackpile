/* Stackpile tool: data-contract (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("data-contract",{id:"data-contract",cat:"Data Engineering",name:"Data Contract Generator (YAML)",desc:"Generate a data contract YAML — owner, SLA, schema with types, quality rules — from 'table: col type, …'.",
 sample:"orders: order_id bigint, customer_id bigint, total decimal(10,2), placed_on timestamp",
 run:function(inp){
   var TYPES={bigint:1,int:1,integer:1,smallint:1,tinyint:1,mediumint:1,serial:1,bigserial:1,
     decimal:1,numeric:1,number:1,float:1,double:1,real:1,money:1,
     varchar:1,char:1,text:1,string:1,nvarchar:1,nchar:1,clob:1,
     boolean:1,bool:1,bit:1,date:1,time:1,timestamp:1,timestamptz:1,datetime:1,datetime2:1,
     variant:1,json:1,jsonb:1,object:1,array:1,binary:1,varbinary:1,blob:1,bytes:1,uuid:1,interval:1};
   function splitTop(str){
     var out=[],depth=0,cur="",q=null;
     for(var i=0;i<str.length;i++){
       var ch=str[i];
       if(q){cur+=ch;if(ch===q)q=null;continue;}
       if(ch==="'"||ch==='"'){q=ch;cur+=ch;continue;}
       if(ch==="("||ch==="<"||ch==="[")depth++;
       else if(ch===")"||ch===">"||ch==="]")depth--;
       if(ch===","&&depth===0){out.push(cur);cur="";}
       else cur+=ch;
     }
     if(depth!==0)throw new Error("Unbalanced brackets in column list — check decimal(10,2)-style types and defaults.");
     if(cur.trim())out.push(cur);
     return out.map(function(s){return s.trim();}).filter(Boolean);
   }
   function yamlStr(s){
     return /^[A-Za-z0-9_][\w ./-]*$/.test(s)&&!/^(true|false|null|yes|no|on|off)$/i.test(s)?s:JSON.stringify(s);
   }
   var raw=String(inp).trim();
   if(!raw)throw new Error("Use: table: col1 type [pk|unique|not null|default x|pii], …  — or paste a CREATE TABLE statement. Options after | : owner=team, freshness_hours=24, availability=99.5, version=1.0.0");
   /* ---- options after the last top-level | segments ---- */
   var opt={owner:null,freshness_hours:24,availability:"99.5",version:"1.0.0"};
   var segs=raw.split("|");
   var body=segs[0].trim();
   for(var i=1;i<segs.length;i++){
     var m=segs[i].trim().match(/^([a-z_]+)\s*=\s*(.+)$/);
     if(!m)throw new Error("Option '"+segs[i].trim()+"' is not key=value. Supported: owner, freshness_hours, availability, version.");
     var k=m[1],v=m[2].trim();
     if(k==="owner"){
       if(!/^[A-Za-z0-9][\w .-]*$/.test(v))throw new Error("owner='"+v+"' contains characters this generator will not emit; use a plain team/person name.");
       opt.owner=v;
     }else if(k==="freshness_hours"){
       if(!/^\d+(\.\d+)?$/.test(v)||+v<=0||+v>24*30)throw new Error("freshness_hours='"+v+"' must be a number of hours, 0-720.");
       opt.freshness_hours=+v;
     }else if(k==="availability"){
       if(!/^\d+(\.\d+)?$/.test(v)||+v<=0||+v>100)throw new Error("availability='"+v+"' must be a percentage 0-100.");
       opt.availability=v;
     }else if(k==="version"){
       if(!/^\d+\.\d+\.\d+$/.test(v))throw new Error("version='"+v+"' must be semver, e.g. 1.0.0.");
       opt.version=v;
     }else throw new Error("Unknown option '"+k+"'. Supported: owner, freshness_hours, availability, version.");
   }
   /* ---- table + column list: 'table: cols' or CREATE TABLE ---- */
   var table,colStr,tablePk=[];
   var ddl=body.match(/^create\s+(?:or\s+replace\s+)?(?:temp(?:orary)?\s+)?table\s+(?:if\s+not\s+exists\s+)?([A-Za-z_][\w.]*)\s*\(([\s\S]*)\)\s*;?$/i);
   if(ddl){table=ddl[1];colStr=ddl[2];}
   else{
     var mm=body.match(/^([A-Za-z_][\w.]*)\s*:\s*([\s\S]+)$/);
     if(!mm)throw new Error("Use: table: col1 type, col2 type  — or paste a CREATE TABLE statement.");
     table=mm[1];colStr=mm[2];
   }
   var parts=splitTop(colStr);
   if(!parts.length)throw new Error("No columns found for '"+table+"'.");
   var cols=[],seen={};
   parts.forEach(function(part){
     var pkLine=part.match(/^primary\s+key\s*\(([^)]+)\)$/i);
     if(pkLine){
       tablePk=pkLine[1].split(",").map(function(s){return s.trim();});
       tablePk.forEach(function(c){
         if(!/^[A-Za-z_][\w]*$/.test(c))throw new Error("PRIMARY KEY column '"+c+"' is not a plain identifier.");
       });
       return;
     }
     if(/^(constraint|foreign\s+key|unique\s*\(|check\s*\(|key\s|index\s)/i.test(part))
       throw new Error("Table constraint '"+part+"' is not supported inline — put pk/unique/not null on the column itself, or PRIMARY KEY (a, b).");
     var cm=part.match(/^"?([A-Za-z_][\w]*)"?\s+([\s\S]+)$/);
     if(!cm)throw new Error("Column '"+part+"' has no type. Every contract column needs an explicit type, e.g. 'total decimal(10,2)' — refusing to guess string.");
     var name=cm[1],rest=cm[2].trim();
     var low=name.toLowerCase();
     if(seen[low])throw new Error("Duplicate column '"+name+"' — a contract cannot list a column twice (case-insensitive).");
     seen[low]=1;
     /* type: known base, optional (params), optional [] / array<..> / struct<..> */
     var type=null;
     var tm=rest.match(/^([A-Za-z]+(?:\s+(?:precision|with\s+time\s+zone|without\s+time\s+zone))?)\s*(\([^)]*\))?\s*(\[\s*\])?\s*/i);
     if(tm&&TYPES[tm[1].toLowerCase().replace(/\s+/g," ")]!==undefined||tm&&TYPES[tm[1].toLowerCase()]!==undefined){
       type=(tm[1].toLowerCase().replace(/\s+/g," ")+(tm[2]?tm[2].replace(/\s+/g,""):"")+(tm[3]?"[]":""));
       rest=rest.slice(tm[0].length).trim();
     }else if(/^(array|struct|map)\s*</i.test(rest)){
       var depth=0,end=-1;
       for(var j=0;j<rest.length;j++){
         if(rest[j]==="<")depth++;
         else if(rest[j]===">"){depth--;if(depth===0){end=j;break;}}
       }
       if(end<0)throw new Error("Column '"+name+"': unbalanced < > in type '"+rest+"'.");
       type=rest.slice(0,end+1).replace(/\s+/g," ").toLowerCase();
       rest=rest.slice(end+1).trim();
     }else{
       throw new Error("Column '"+name+"': type '"+rest.split(/\s+/)[0]+"' is not a recognised SQL type. Use a standard type (bigint, varchar(255), decimal(10,2), timestamp, variant, text[], …).");
     }
     var col={name:name,type:type,required:false,unique:false,pk:false,pii:false,def:null,ref:null};
     /* constraints, in any order */
     while(rest){
       var c;
       if(c=rest.match(/^primary\s+key\b\s*/i)){col.pk=true;col.required=true;col.unique=true;}
       else if(c=rest.match(/^pk\b\s*/i)){col.pk=true;col.required=true;col.unique=true;}
       else if(c=rest.match(/^unique\b\s*/i)){col.unique=true;}
       else if(c=rest.match(/^not\s+null\b\s*/i)){col.required=true;}
       else if(c=rest.match(/^null\b\s*/i)){col.required=false;}
       else if(c=rest.match(/^pii\b\s*/i)){col.pii=true;}
       else if(c=rest.match(/^default\s+('[^']*'|[^\s,]+(?:\([^)]*\))?)\s*/i)){col.def=c[1];}
       else if(c=rest.match(/^references\s+([A-Za-z_][\w.]*)\s*\(\s*([A-Za-z_][\w]*)\s*\)\s*/i)){col.ref=c[1]+"."+c[2];}
       else if(c=rest.match(/^check\s*\([^)]*\)\s*/i)){/* accepted, not emitted */}
       else throw new Error("Column '"+name+"': unrecognised constraint '"+rest.split(/\s+/)[0]+"'. Supported: pk / primary key, unique, not null, null, default <value>, references tbl(col), pii, check (…).");
       rest=rest.slice(c[0].length).trim();
     }
     cols.push(col);
   });
   if(!cols.length)throw new Error("No columns found for '"+table+"'.");
   tablePk.forEach(function(c){
     var hit=cols.filter(function(x){return x.name.toLowerCase()===c.toLowerCase();})[0];
     if(!hit)throw new Error("PRIMARY KEY lists '"+c+"' but no such column is defined.");
     hit.pk=true;hit.required=true;hit.unique=true;
   });
   var pkCols=cols.filter(function(c){return c.pk;}).map(function(c){return c.name;});
   var uniqueCols=cols.filter(function(c){return c.unique&&!c.pk;}).map(function(c){return c.name;});
   /* ---- emit ---- */
   var L=["dataset: "+table,
          "version: "+opt.version,
          "owner: "+(opt.owner?yamlStr(opt.owner):"data-platform  # TODO: real owner (pass | owner=<team>)"),
          "sla:",
          "  freshness_hours: "+opt.freshness_hours,
          "  availability: "+opt.availability+"%",
          "schema:"];
   cols.forEach(function(c){
     L.push("  - name: "+c.name);
     L.push("    type: "+yamlStr(c.type));
     L.push("    required: "+(c.required?"true":"false"+(c.pk?"":"  # nullable unless you add 'not null'")));
     if(c.pk)L.push("    primary_key: true");
     if(c.unique&&!c.pk)L.push("    unique: true");
     if(c.def!==null)L.push("    default: "+yamlStr(c.def.replace(/^'|'$/g,"")));
     if(c.ref)L.push("    references: "+c.ref);
     if(c.pii)L.push("    pii: true  # mask/hash before sharing outside the owning team");
   });
   L.push("quality:");
   L.push("  - rule: row_count > 0");
   if(pkCols.length)L.push("  - rule: no_duplicates_on("+pkCols.join(", ")+")");
   else if(uniqueCols.length)L.push("  - rule: no_duplicates_on("+uniqueCols[0]+")");
   else L.push("  # no pk/unique column declared — add 'pk' to the grain column to get a duplicate check");
   cols.filter(function(c){return c.required;}).forEach(function(c){
     L.push("  - rule: "+c.name+" is not null");
   });
   L.push("  - rule: freshness < "+(Math.round(opt.freshness_hours*1.1*10)/10)+"h  # SLA "+opt.freshness_hours+"h + 10% grace");
   L.push("breaking_change_policy: version bump + 2-week consumer notice");
   return L.join("\n");
 }});
