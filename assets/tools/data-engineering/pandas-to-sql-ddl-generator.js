/* Stackpile tool: pandas-to-sql-ddl-generator (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pandas-to-sql-ddl-generator",{id:"pandas-to-sql-ddl-generator",cat:"Data Engineering",name:"Pandas to SQL DDL Generator",desc:"Paste df.dtypes, df.info() output, read_csv code or a CSV header and get CREATE TABLE DDL for Snowflake, Postgres and BigQuery with type mapping.",
 sample:"order_id          int64\ncustomer_name    object\namount          float64\nis_paid            bool\ncreated_at  datetime64[ns]\ndtype: object",
 extras:'<div class="row"><div><label class="f" for="pdTable">Table name</label><input type="text" id="pdTable" value="my_table"></div><div><label class="f" for="pdTarget">Dialect</label><select id="pdTarget"><option value="all" selected>All three (Snowflake + Postgres + BigQuery)</option><option value="snowflake">Snowflake</option><option value="postgres">Postgres</option><option value="bigquery">BigQuery</option></select></div></div><p class="hint">Accepts df.dtypes / df.info() output, a dtype dict, pd.read_csv(...) code with dtype=/parse_dates=/usecols=, or CSV (header alone, or header + rows to infer types from values).</p>',
 run:function(inp){
  var text=String(inp==null?"":inp).trim();
  if(!text)throw new Error("Paste df.dtypes output, df.info() output, pd.read_csv(...) code, a dtype dict, or CSV with a header row.");
  var tEl=$("pdTable"),dEl=$("pdTarget");
  var table=tEl&&String(tEl.value||"").trim()?String(tEl.value).trim():"my_table";
  var target=dEl&&dEl.value?String(dEl.value):"all";
  if(["all","snowflake","postgres","bigquery"].indexOf(target)<0)throw new Error("Unknown dialect '"+target+"' — all, snowflake, postgres or bigquery.");
  var tableFromPaste=null;
  var cols=[]; // {name, dtype (pandas-ish), nullable: true/false/null, source}
  var detected="",assumptions=[];
  function addCol(name,dtype,nullable,source){
    name=String(name).trim().replace(/^['"]|['"]$/g,"");
    if(!name)throw new Error("Empty column name in the paste — every column needs a name.");
    if(cols.some(function(c){return c.name.toLowerCase()===name.toLowerCase();}))
      throw new Error("Column '"+name+"' appears twice — duplicate columns would make invalid DDL. Rename or drop one.");
    cols.push({name:name,dtype:String(dtype).trim(),nullable:nullable==null?null:nullable,source:source||""});
  }

  var DTYPE_RE="^(?:u?int(?:8|16|32|64)|float(?:16|32|64)|bool(?:ean)?|object|string|category|datetime64(?:\\[[^\\]]+\\])?|timedelta64(?:\\[[^\\]]+\\])?|Int(?:8|16|32|64)|Float(?:32|64)|boolean|complex(?:64|128)|bytes|decimal|date|str|int|float)$";
  var lines=text.split("\n").map(function(l){return l.replace(/\s+$/,"");}).filter(function(l){return l.trim()!=="";});

  if(/read_csv\s*\(/.test(text)){
    detected="pd.read_csv(...) code";
    var fileM=text.match(/read_csv\s*\(\s*['"]([^'"]+)['"]/);
    if(fileM){
      var base=fileM[1].split("/").pop().replace(/\.[A-Za-z0-9]+$/,"").replace(/[^A-Za-z0-9_]+/g,"_");
      if(base)tableFromPaste=base;
    }
    var parseDates=[];
    var pdM=text.match(/parse_dates\s*=\s*\[([^\]]*)\]/);
    if(pdM)parseDates=(pdM[1].match(/['"]([^'"]+)['"]/g)||[]).map(function(s){return s.replace(/['"]/g,"");});
    var dtypeM=text.match(/dtype\s*=\s*\{([\s\S]*?)\}/);
    var dtypeCols={};
    if(dtypeM){
      var pairRe=/['"]([^'"]+)['"]\s*:\s*(?:['"]([^'"]+)['"]|([A-Za-z_][A-Za-z0-9_.]*))/g,m;
      while((m=pairRe.exec(dtypeM[1])))dtypeCols[m[1]]=m[2]||m[3].split(".").pop();
    }
    var useM=text.match(/usecols\s*=\s*\[([^\]]*)\]/);
    var useCols=useM?(useM[1].match(/['"]([^'"]+)['"]/g)||[]).map(function(s){return s.replace(/['"]/g,"");}):[];
    var names=useCols.length?useCols:Object.keys(dtypeCols);
    parseDates.forEach(function(n){if(names.indexOf(n)<0)names.push(n);});
    if(!names.length)
      throw new Error("read_csv code names no columns (no dtype={...}, usecols=[...] or parse_dates=[...]) — the column names live in the CSV file, not the code. Paste the CSV header row or df.dtypes output instead; inventing columns here would produce DDL for a table that does not exist.");
    names.forEach(function(n){
      if(parseDates.indexOf(n)>=0)addCol(n,"datetime64[ns]",null,"parse_dates");
      else if(dtypeCols[n])addCol(n,dtypeCols[n],null,"dtype dict");
      else{addCol(n,"object",null,"usecols only");assumptions.push("'"+n+"' is in usecols but has no dtype — mapped as text; add it to dtype={...} if it is numeric.");}
    });
    if(fileM)assumptions.push("Table name '"+tableFromPaste+"' taken from the CSV file name — override it in the Table name field if the target table differs.");
  }else if(/non-null/i.test(text)&&/dtype/i.test(text)){
    detected="df.info() output";
    var entriesM=text.match(/RangeIndex:\s*([\d,]+)\s+entries/i)||text.match(/Index:\s*([\d,]+)\s+entries/i);
    var entries=entriesM?parseInt(entriesM[1].replace(/,/g,""),10):null;
    var parsed=0;
    lines.forEach(function(l){
      var m=l.match(/^\s*\d+\s+(\S.*?)\s+([\d,]+)\s+non-null\s+(\S+)\s*$/);
      if(!m)return;
      var nonNull=parseInt(m[2].replace(/,/g,""),10);
      addCol(m[1],m[3],entries===null?null:nonNull<entries,"df.info()");
      parsed++;
    });
    if(!parsed)throw new Error("Looks like df.info() output but no 'N column count non-null dtype' rows parsed — paste the full info() block including the column rows.");
    if(entries===null)assumptions.push("Entry count not found in the info() paste, so nullability is unknown — no NOT NULL constraints emitted.");
    else assumptions.push("NOT NULL emitted only where info() shows non-null count = "+entries.toLocaleString("en-US")+" entries; that proves this snapshot, not future loads — keep it only if the source guarantees it.");
  }else if(/^\s*\{/.test(text)&&/['"]\s*:/.test(text)){
    detected="dtype dict";
    var pairRe2=/['"]([^'"]+)['"]\s*:\s*(?:['"]([^'"]+)['"]|([A-Za-z_][A-Za-z0-9_.]*))/g,m2,found=0;
    while((m2=pairRe2.exec(text))){addCol(m2[1],m2[2]||m2[3].split(".").pop(),null,"dict");found++;}
    if(!found)throw new Error("Dict-like paste but no 'column': 'dtype' pairs found — e.g. {'order_id': 'int64', 'amount': 'float64'}.");
  }else{
    // df.dtypes lines: "name    dtype" (2+ spaces or tab), optional trailing "dtype: object"
    var dtypeLines=0,badLines=[];
    lines.forEach(function(l){
      if(/^dtype:\s*\S+$/.test(l.trim()))return;
      var m=l.match(/^(.+?)(?:\s{2,}|\t|\s*:\s*|\s*,\s*)(\S+)$/);
      if(m&&new RegExp(DTYPE_RE).test(m[2])){addCol(m[1],m[2],null,"df.dtypes");dtypeLines++;}
      else badLines.push(l);
    });
    if(dtypeLines&&!badLines.length){
      detected="df.dtypes output";
    }else if(dtypeLines&&badLines.length){
      throw new Error("Some lines parsed as df.dtypes but these did not: "+badLines.map(function(l){return '"'+l.trim().slice(0,80)+'"';}).join(", ")+" — each line must be 'column_name  dtype' with a pandas dtype (int64, float64, object, bool, datetime64[ns], ...). Fix or remove those lines; silently dropping columns would corrupt the DDL.");
    }else if(lines.every(function(l){return /^\S+\s{2,}\S+$/.test(l.trim())&&l.indexOf(",")<0;})){
      var bad=lines[0].trim().split(/\s{2,}/);
      throw new Error("Column '"+bad[0]+"' has dtype '"+bad[1]+"' which is not a pandas dtype this tool maps (int64, float64, object, bool, datetime64[ns], category, Int64, ...). If this is df.dtypes output, convert that column in pandas first; if it is CSV, include the comma-separated header.");
    }else{
      // CSV: header (+ optional data rows for value inference)
      var first=lines[0];
      var delim=first.indexOf("\t")>=0?"\t":first.indexOf(";")>first.indexOf(",")?";":",";
      if(first.indexOf(delim)<0)
        throw new Error("Cannot tell what this is: \""+first.slice(0,80)+"\". Paste df.dtypes output (order_id  int64 per line), df.info() output, pd.read_csv(...) code with dtype=/usecols=, or CSV with a comma-separated header.");
      function splitCsvLine(l){
        var out=[],cur="",q=false;
        for(var i=0;i<l.length;i++){var ch=l[i];
          if(q){if(ch==='"'){if(l[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=ch;}
          else if(ch==='"'&&cur==="")q=true;
          else if(ch===delim){out.push(cur);cur="";}
          else cur+=ch;
        }
        if(q)throw new Error("Unterminated quote in CSV line: "+l.slice(0,100));
        out.push(cur);return out;
      }
      var header=splitCsvLine(first).map(function(h){return h.trim();});
      header.forEach(function(h,i){if(!h)throw new Error("CSV header column "+(i+1)+" is empty — name every column.");});
      var dataRows=lines.slice(1).map(function(l,i){
        var cells=splitCsvLine(l);
        if(cells.length!==header.length)
          throw new Error("CSV data line "+(i+2)+" has "+cells.length+" field(s), header has "+header.length+": "+l.slice(0,120));
        return cells;
      });
      if(dataRows.length){
        detected="CSV with "+dataRows.length+" data row(s) — types inferred from values";
        header.forEach(function(h,ci){
          var vals=dataRows.map(function(r){return r[ci].trim();});
          var nonEmpty=vals.filter(function(v){return v!=="";});
          var nullable=nonEmpty.length<vals.length;
          var dtype="object";
          if(nonEmpty.length&&nonEmpty.every(function(v){return /^(true|false)$/i.test(v);}))dtype="bool";
          else if(nonEmpty.length&&nonEmpty.every(function(v){return /^-?\d+$/.test(v);}))
            dtype=nonEmpty.some(function(v){return Math.abs(Number(v))>2147483647;})?"int64":"int32";
          else if(nonEmpty.length&&nonEmpty.every(function(v){return /^-?(\d+\.\d*|\.\d+|\d+)([eE][+-]?\d+)?$/.test(v);}))dtype="float64";
          else if(nonEmpty.length&&nonEmpty.every(function(v){return /^\d{4}-\d{2}-\d{2}$/.test(v);}))dtype="date";
          else if(nonEmpty.length&&nonEmpty.every(function(v){return /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(v);}))dtype="datetime64[ns]";
          if(!nonEmpty.length)assumptions.push("'"+h+"' is empty in every pasted row — mapped as text; check the real source type.");
          addCol(h,dtype,nullable,"CSV values");
        });
        assumptions.push("Types inferred from only "+dataRows.length+" row(s) — a column that looks integer here may hold decimals/nulls later. Prefer df.dtypes from the full frame for production DDL.");
      }else{
        detected="CSV header only — types guessed from column names";
        header.forEach(function(h){
          var n=h.toLowerCase(),dtype="object",why=null;
          if(/(^|_)id$/.test(n)){dtype="int64";why="*_id → integer";}
          else if(/(_at|_ts|timestamp|datetime)$/.test(n)){dtype="datetime64[ns]";why="*_at → timestamp";}
          else if(/(^|_)(date|day)$/.test(n)){dtype="date";why="*date → date";}
          else if(/^(is|has|can)_/.test(n)){dtype="bool";why="is_/has_ → boolean";}
          else if(/(amount|price|cost|total|revenue|salary|balance)/.test(n)){dtype="decimal";why="money-like name → decimal";}
          else if(/(qty|quantity|count|age|year|rank)/.test(n)){dtype="int64";why="count-like name → integer";}
          if(why)assumptions.push("'"+h+"': "+why+" (name heuristic only — a header carries no types).");
          addCol(h,dtype,null,"header heuristic");
        });
        assumptions.push("Header-only paste: every type is a name-based guess, text where no pattern matched. Paste df.dtypes or a few data rows to ground them.");
      }
    }
  }
  if(!cols.length)throw new Error("No columns found in the paste — nothing to build DDL from.");

  if(tableFromPaste&&table==="my_table")table=tableFromPaste;
  if(!/^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*){0,2}$/.test(table))
    throw new Error("Table name '"+table+"' is not a valid (optionally schema-qualified) identifier.");

  // Sanitize column identifiers, loudly.
  var renames=[];
  cols.forEach(function(c){
    var clean=c.name.replace(/[^A-Za-z0-9_]+/g,"_").replace(/^(\d)/,"_$1").replace(/_+$/,"")||"column";
    if(clean!==c.name)renames.push(c.name+" → "+clean);
    c.sqlName=clean;
  });
  var seenSql={};
  cols.forEach(function(c){
    if(seenSql[c.sqlName.toLowerCase()])throw new Error("Columns collide after sanitizing to SQL identifiers ('"+c.sqlName+"') — rename one in the source.");
    seenSql[c.sqlName.toLowerCase()]=1;
  });
  if(renames.length)assumptions.push("Column names sanitized to SQL identifiers: "+renames.join(", ")+".");

  function mapType(c){
    var d=c.dtype,dl=d.toLowerCase();
    var tz=/datetime64\[.*(?:tz|utc|\+|-)/i.test(d)||/timestamp.*tz/i.test(dl);
    var table3={
      int8:["SMALLINT","SMALLINT","INT64"],int16:["SMALLINT","SMALLINT","INT64"],
      int32:["INTEGER","INTEGER","INT64"],int64:["BIGINT","BIGINT","INT64"],int:["BIGINT","BIGINT","INT64"],
      uint8:["SMALLINT","SMALLINT","INT64"],uint16:["INTEGER","INTEGER","INT64"],uint32:["BIGINT","BIGINT","INT64"],
      uint64:["NUMBER(20,0)","NUMERIC(20,0)","NUMERIC"],
      float16:["FLOAT","REAL","FLOAT64"],float32:["FLOAT","REAL","FLOAT64"],float64:["FLOAT","DOUBLE PRECISION","FLOAT64"],float:["FLOAT","DOUBLE PRECISION","FLOAT64"],
      bool:["BOOLEAN","BOOLEAN","BOOL"],boolean:["BOOLEAN","BOOLEAN","BOOL"],
      object:["VARCHAR","TEXT","STRING"],string:["VARCHAR","TEXT","STRING"],str:["VARCHAR","TEXT","STRING"],
      category:["VARCHAR","TEXT","STRING"],
      date:["DATE","DATE","DATE"],
      decimal:["NUMBER(38,10)","NUMERIC(38,10)","NUMERIC"],
      bytes:["BINARY","BYTEA","BYTES"],
      complex64:["VARCHAR","TEXT","STRING"],complex128:["VARCHAR","TEXT","STRING"]
    };
    if(/^datetime64/.test(dl)||dl==="datetime")
      return tz?["TIMESTAMP_TZ","TIMESTAMPTZ","TIMESTAMP"]:["TIMESTAMP_NTZ","TIMESTAMP","DATETIME"];
    if(/^timedelta64/.test(dl))return ["NUMBER(38,0)","INTERVAL","INT64"];
    var key=dl.replace(/\[.*\]$/,"");
    if(table3[key])return table3[key];
    // Nullable extension dtypes Int64 / Float64 / boolean (capitalised in pandas)
    if(/^Int(8|16|32|64)$/.test(d))return mapType({name:c.name,dtype:"int"+d.slice(3)});
    if(/^Float(32|64)$/.test(d))return mapType({name:c.name,dtype:"float"+d.slice(5)});
    throw new Error("Column '"+c.name+"' has dtype '"+c.dtype+"' which has no standard SQL mapping here — convert it in pandas first (e.g. astype('string') / astype('int64')) or map it manually; guessing would silently change the data.");
  }
  var typeNotes=[];
  cols.forEach(function(c){
    c.types=mapType(c);
    if(c.dtype.toLowerCase()==="uint64")typeNotes.push("'"+c.name+"' uint64 exceeds signed BIGINT/INT64 — mapped to exact numeric (NUMBER(20,0)/NUMERIC) instead of overflowing.");
    if(c.dtype.toLowerCase()==="category")typeNotes.push("'"+c.name+"' is a pandas category — stored as text; add a CHECK/lookup table if the category set must be enforced.");
    if(c.dtype.toLowerCase()==="object")typeNotes.push("'"+c.name+"' object is pandas' catch-all (usually strings, sometimes mixed types) — mapped as text; verify no dicts/lists/numbers hide in it.");
    if(/^timedelta64/.test(c.dtype.toLowerCase()))typeNotes.push("'"+c.name+"' timedelta: Postgres INTERVAL; Snowflake NUMBER = total seconds and BigQuery INT64 = total microseconds (convert on load — neither has a true interval column type here).");
    if(c.dtype.toLowerCase()==="decimal")typeNotes.push("'"+c.name+"' decimal precision/scale unknown — NUMBER(38,10)/NUMERIC(38,10) assumed; tighten to the real money precision (often (18,2)).");
    if(/^datetime64/.test(c.dtype.toLowerCase())&&!/tz|utc/i.test(c.dtype))typeNotes.push("'"+c.name+"' is timezone-naive — TIMESTAMP_NTZ / TIMESTAMP / DATETIME preserve that; do not load it into a tz-aware type without deciding the source timezone.");
  });

  // PK candidate: exact table_id / id first, then first *_id.
  var pk=null;
  var tableBase=table.split(".").pop().replace(/s$/,"");
  cols.forEach(function(c){if(!pk&&(c.sqlName.toLowerCase()===tableBase+"_id"||c.sqlName.toLowerCase()==="id"))pk=c;});
  if(!pk)cols.forEach(function(c){if(!pk&&/_id$/i.test(c.sqlName)&&/int/i.test(c.dtype))pk=c;});

  var dialects=[["snowflake","Snowflake",0],["postgres","Postgres",1],["bigquery","BigQuery",2]]
    .filter(function(x){return target==="all"||target===x[0];});
  var out=["Detected: "+detected+" — "+cols.length+" column(s) for table "+table+": "+
    cols.map(function(c){return c.sqlName+" "+c.dtype;}).join(", ")+"."];
  assumptions.forEach(function(a){out.push("Assumption: "+a);});
  typeNotes.forEach(function(n){out.push("Note: "+n);});
  if(cols.some(function(c){return c.nullable===null;}))
    out.push("Assumption: nullability unknown for "+cols.filter(function(c){return c.nullable===null;}).length+" column(s) (dtypes/header carry no null counts) — no NOT NULL emitted for them.");
  dialects.forEach(function(x){
    out.push("","-- "+x[1]);
    var body=cols.map(function(c){
      return "  "+c.sqlName+" "+c.types[x[2]]+(c.nullable===false?" NOT NULL":"");
    }).join(",\n");
    out.push("CREATE TABLE "+table+" (\n"+body+"\n);");
  });
  out.push("");
  if(pk){
    out.push("Primary-key candidate: "+pk.sqlName+" (name pattern"+(pk.nullable===false?", and no nulls in the paste":"")+") — a candidate only: dtypes cannot prove uniqueness. Verify before constraining: SELECT "+pk.sqlName+", COUNT(*) FROM "+table+" GROUP BY 1 HAVING COUNT(*) > 1; and check for NULLs. No PRIMARY KEY clause was emitted: Snowflake/BigQuery do not enforce it, and on Postgres a wrong PK blocks loads.");
  }else{
    out.push("Primary-key candidate: none obvious (no id / *_id integer column) — decide the grain of "+table+" explicitly; a table without a known key cannot be deduped or merged safely.");
  }
  return out.join("\n");
 }});
