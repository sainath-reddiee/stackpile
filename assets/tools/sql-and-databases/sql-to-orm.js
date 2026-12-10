/* Stackpile tool: sql-to-orm (SQL & Databases). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sql-to-orm",{id:"sql-to-orm",cat:"SQL & Databases",name:"SQL DDL → Prisma / Drizzle / TypeScript",desc:"Paste a CREATE TABLE and get the model in the ORM your app actually uses: a Prisma model, a Drizzle (pg-core) table, or a TypeScript interface — primary keys, nullability, uniques and foreign keys carried over.",
 sample:"CREATE TABLE orders (\n  order_id BIGSERIAL PRIMARY KEY,\n  customer_id BIGINT NOT NULL REFERENCES customers(customer_id),\n  total DECIMAL(12,2) NOT NULL,\n  status VARCHAR(20) NOT NULL DEFAULT 'placed',\n  coupon TEXT,\n  placed_on TIMESTAMPTZ NOT NULL\n);",
 extras:'<label class="f" for="ormTarget">Target</label><select id="ormTarget"><option value="prisma">Prisma model</option><option value="drizzle">Drizzle table (pg-core)</option><option value="typescript">TypeScript interface</option></select>',
 run:function(inp){
   var m=inp.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?["`\[]?([\w.]+)["`\]]?\s*\(([\s\S]*)\)\s*;?\s*$/i);
   if(!m)throw new Error("Paste a CREATE TABLE statement — one table per run.");
   var rawName=m[1].split(".").pop(),body=m[2];
   var depth=0,segs=[],cur="";
   body.split("").forEach(function(ch){if(ch==="(")depth++;if(ch===")")depth--;if(ch===","&&depth===0){segs.push(cur);cur="";}else cur+=ch;});
   if(cur.trim())segs.push(cur);
   var cols=[],tablePk=[],fks={};
   segs.forEach(function(seg){
     var s=seg.trim();if(!s)return;
     var pkM=s.match(/^primary\s+key\s*\(([^)]+)\)/i);if(pkM){tablePk=pkM[1].split(",").map(function(x){return x.trim().replace(/["`\[\]]/g,"");});return;}
     var fkM=s.match(/^(?:constraint\s+\w+\s+)?foreign\s+key\s*\(\s*([\w"]+)\s*\)\s*references\s+["`\[]?([\w.]+)["`\]]?\s*\(\s*([\w"]+)\s*\)/i);
     if(fkM){fks[fkM[1].replace(/["`]/g,"")]={table:fkM[2].split(".").pop(),col:fkM[3].replace(/["`]/g,"")};return;}
     if(/^(unique|check|constraint|key|index)\b/i.test(s)&&!/^[\w"]+\s+(unique)/i.test(s)&&s.split(/\s+/).length>1&&/^(unique\s*\(|check\s*\(|constraint|key\b|index\b)/i.test(s))return;
     var cm=s.match(/^["`\[]?([\w]+)["`\]]?\s+([\s\S]+)$/);if(!cm)return;
     var name=cm[1],rest=cm[2].trim();
     var refM=rest.match(/references\s+["`\[]?([\w.]+)["`\]]?\s*\(\s*([\w"]+)\s*\)/i);
     var typePart=rest.split(/\b(primary\s+key|not\s+null|null|unique|default|references|check|constraint)\b/i)[0].trim().replace(/\s+/g," ");
     var col={name:name,type:typePart.toLowerCase(),pk:/primary\s+key/i.test(rest)||false,notnull:/not\s+null/i.test(rest)||/primary\s+key/i.test(rest),unique:/\bunique\b/i.test(rest),def:(rest.match(/default\s+('[^']*'|[\w.()]+)/i)||[])[1]||null,ref:refM?{table:refM[1].split(".").pop(),col:refM[2].replace(/["`]/g,"")}:fks[name]||null,serial:/serial/i.test(typePart)||/\bidentity\b/i.test(rest)};
     cols.push(col);
   });
   tablePk.forEach(function(k){cols.forEach(function(c){if(c.name===k){c.pk=true;c.notnull=true;}});});
   if(!cols.length)throw new Error("No columns parsed from that DDL — check the parentheses and commas.");
   function pascal(s){return s.replace(/[^A-Za-z0-9]+(.)/g,function(mm,c){return c.toUpperCase();}).replace(/^(.)/,function(c){return c.toUpperCase();});}
   function camel(s){var p=pascal(s);return p.charAt(0).toLowerCase()+p.slice(1);}
   function singular(s){return s.length>1&&/s$/.test(s)&&!/ss$/.test(s)?s.slice(0,-1):s;}
   var target=($("ormTarget")&&$("ormTarget").value)||"prisma",out=[];
   if(target==="prisma"){
     function pType(c){var t=c.type;if(/bigserial/.test(t))return "BigInt";if(/serial/.test(t))return "Int";if(/bigint/.test(t))return "BigInt";if(/\bint/.test(t))return "Int";if(/decimal|numeric|money/.test(t))return "Decimal";if(/double|float|real/.test(t))return "Float";if(/bool/.test(t))return "Boolean";if(/timestamp|datetime|date|time/.test(t))return "DateTime";if(/json/.test(t))return "Json";if(/uuid/.test(t))return "String";return "String";}
     out.push("model "+pascal(singular(rawName))+" {");
     cols.forEach(function(c){var line="  "+camel(c.name)+" "+pType(c)+(c.notnull?"":"?");if(c.pk)line+=" @id";if(c.pk&&c.serial)line+=" @default(autoincrement())";else if(c.def&&c.pk)line+=" @default("+c.def+")";if(c.unique&&!c.pk)line+=" @unique";if(/uuid/.test(c.type))line+=" @db.Uuid";if(/varchar|char/.test(c.type)){var lm=c.type.match(/\((\d+)\)/);if(lm)line+=" @db.VarChar("+lm[1]+")";}if(c.type==="text")line+=" @db.Text";out.push(line);});
     cols.forEach(function(c){if(c.ref)out.push("  "+camel(c.name.replace(/_id$/,""))+" "+pascal(singular(c.ref.table))+" @relation(fields: ["+camel(c.name)+"], references: ["+camel(c.ref.col)+"])");});
     out.push("","","  @@map(\""+rawName+"\")","}","","// Back-relations on the referenced models are not generated — add the","// List fields there (e.g. orders Orders[]) so Prisma can resolve both sides.");
   }else if(target==="drizzle"){
     function dCol(c){
       var t=c.type,n=c.name;
       if(/bigserial/.test(t))return "bigserial(\""+n+"\", { mode: \"number\" })";
       if(/serial/.test(t))return "serial(\""+n+"\")";
       if(/bigint/.test(t))return "bigint(\""+n+"\", { mode: \"number\" })";
       if(/\bint/.test(t))return "integer(\""+n+"\")";
       if(/decimal|numeric/.test(t)){var dm=t.match(/\((\d+)\s*,\s*(\d+)\)/);return "decimal(\""+n+"\""+(dm?", { precision: "+dm[1]+", scale: "+dm[2]+" }":"")+")";}
       if(/double/.test(t))return "doublePrecision(\""+n+"\")";
       if(/float|real/.test(t))return "real(\""+n+"\")";
       if(/bool/.test(t))return "boolean(\""+n+"\")";
       if(/timestamptz/.test(t))return "timestamp(\""+n+"\", { withTimezone: true })";
       if(/timestamp|datetime/.test(t))return "timestamp(\""+n+"\")";
       if(/date/.test(t))return "date(\""+n+"\")";
       if(/jsonb/.test(t))return "jsonb(\""+n+"\")";
       if(/json/.test(t))return "json(\""+n+"\")";
       if(/uuid/.test(t))return "uuid(\""+n+"\")";
       if(/text/.test(t))return "text(\""+n+"\")";
       var vm=t.match(/varchar\s*\((\d+)\)/);if(vm)return "varchar(\""+n+"\", { length: "+vm[1]+" })";
       return "text(\""+n+"\")";
     }
     out.push("import { pgTable, serial, bigserial, integer, bigint, varchar, text, decimal, real, doublePrecision, boolean, date, timestamp, json, jsonb, uuid } from \"drizzle-orm/pg-core\";","","export const "+camel(rawName)+" = pgTable(\""+rawName+"\", {");
     cols.forEach(function(c,i){var line="  "+camel(c.name)+": "+dCol(c);if(c.pk)line+=".primaryKey()";if(c.notnull&&!c.pk)line+=".notNull()";if(c.unique&&!c.pk)line+=".unique()";if(c.def&&!/nextval/i.test(c.def))line+=".default("+c.def+")";if(c.ref)line+=".references(() => "+camel(c.ref.table)+"."+camel(c.ref.col)+")";out.push(line+(i<cols.length-1?",":""));});
     out.push("});","","// Foreign keys reference the imported table objects — import the referenced","// tables from their own schema files. Composite PKs need a table-level","// primaryKey() in the second pgTable argument; this DDL had "+(tablePk.length>1?"one — add it by hand":"none")+".");
   }else{
     function tType(c){var t=c.type;if(/bigint|bigserial/.test(t))return "bigint";if(/int|serial/.test(t))return "number";if(/decimal|numeric|double|float|real|money/.test(t))return "number";if(/bool/.test(t))return "boolean";if(/timestamp|datetime|date|time/.test(t))return "Date";if(/json/.test(t))return "Record<string, unknown>";return "string";}
     out.push("export interface "+pascal(singular(rawName))+" {");
     cols.forEach(function(c){out.push("  "+c.name+(c.notnull?"":"?")+": "+tType(c)+";"+(c.ref?" // FK → "+c.ref.table+"."+c.ref.col:""));});
     out.push("}","","// bigint maps to JS bigint — if your API serialises to JSON, convert at the","// boundary (JSON.stringify cannot serialise bigint) or type it as number and","// accept the 2^53 precision ceiling.");
   }
   return out.join("\n");
 }});
