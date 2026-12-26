/* Stackpile tool: csv-delimiter-encoding-detector (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("csv-delimiter-encoding-detector",{id:"csv-delimiter-encoding-detector",cat:"Data Engineering",name:"CSV Delimiter & Encoding Detector",desc:"Paste CSV and get its delimiter, quoting, header, ragged rows, BOM/mojibake signals and per-column types — plus COPY and read_csv options.",
 sample:"order_id,customer,amount,placed_on,postcode\n1001,\"Acme, Inc.\",1299.50,2026-12-01,001234\n1002,Beta Traders,250.00,2026-12-02,560001\n1003,Gamma Labs,,2026-12-03,110001",
 run:function(inp){
  var raw=String(inp==null?"":inp);
  if(!raw.trim())throw new Error("Paste the CSV itself (a few rows is enough, include the header if there is one) — I will report delimiter, quoting, header, ragged rows, encoding signals and column types.");
  var bom=raw.charCodeAt(0)===0xFEFF;
  var text=bom?raw.slice(1):raw;
  if(/^\s*[\[{]/.test(text))throw new Error("That starts like JSON, not CSV — paste delimited rows (comma/semicolon/tab/pipe). For JSON, flatten it to rows first or use a JSON-to-CSV tool.");
  var ctrl=(text.match(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g)||[]).length;
  if(ctrl>0)throw new Error("Found "+ctrl+" control/binary character(s) — this looks like a binary file (xlsx/parquet/zip) pasted as text, not CSV. Export it as CSV text and paste that.");
  var crlf=(text.match(/\r\n/g)||[]).length,lfOnly=(text.replace(/\r\n/g,"").match(/\n/g)||[]).length;
  function parse(delim,quote){
    var rows=[],row=[],cur="",q=false,quotedFields=0,fieldQuoted=false,line=1,rowLine=1,multiline=0;
    for(var i=0;i<text.length;i++){var c=text[i];
      if(q){
        if(c===quote){if(text[i+1]===quote){cur+=quote;i++;}else q=false;}
        else{if(c==="\n"){line++;multiline++;}cur+=c;}
      }else if(c===quote&&cur===""){q=true;fieldQuoted=true;}
      else if(c===delim){row.push(cur);if(fieldQuoted)quotedFields++;cur="";fieldQuoted=false;}
      else if(c==="\n"||c==="\r"){
        if(c==="\r"&&text[i+1]==="\n")i++;
        row.push(cur);if(fieldQuoted)quotedFields++;cur="";fieldQuoted=false;
        rows.push({cells:row,line:rowLine});row=[];line++;rowLine=line;
      }else cur+=c;
    }
    if(q)return null; /* unclosed quote under this delimiter/quote guess */
    if(cur!==""||row.length){row.push(cur);if(fieldQuoted)quotedFields++;rows.push({cells:row,line:rowLine});}
    return {rows:rows,quotedFields:quotedFields,multiline:multiline};
  }
  if(/(^|[,;\t|])"/m.test(text)&&text.replace(/""/g,"").split('"').length%2===0)throw new Error("A quoted field opens with \" and never closes — fix the quoting (escape inner quotes by doubling: \"\") or paste a clean sample; loaders will swallow following rows into that field.");
  var candidates=[",",";","\t","|","^","~"];
  var best=null;
  candidates.forEach(function(d){
    ['"',"'"].forEach(function(quote){
      var p=parse(d,quote);if(!p||!p.rows.length)return;
      var counts={};p.rows.forEach(function(r){counts[r.cells.length]=(counts[r.cells.length]||0)+1;});
      var mode=0,modeN=0;Object.keys(counts).forEach(function(k){if(counts[k]>modeN){modeN=counts[k];mode=+k;}});
      if(mode<2)return;
      var score=modeN*10+mode; /* consistency first, then width */
      if(!best||score>best.score)best={delim:d,quote:quote,parsed:p,mode:mode,modeN:modeN,score:score};
    });
  });
  var delimName={",":"comma (,)",";":"semicolon (;)","\t":"tab (\\t)","|":"pipe (|)","^":"caret (^)","~":"tilde (~)"};
  var singleCol=false,rows,quote='"',quotedFields=0,multiline=0,mode=1;
  if(!best){
    var p0=parse(",")||parse(",","'");
    if(!p0)throw new Error("Could not parse this as CSV — a quote opens and never closes. Check for an unescaped \" inside a field, or paste a clean sample of a few rows.");
    rows=p0.rows.filter(function(r){return !(r.cells.length===1&&r.cells[0].trim()==="");});
    if(rows.length<2&&(!rows.length||rows[0].cells[0].trim().split(/\s+/).length>3))
      throw new Error("That is a single line of text, not tabular CSV — paste at least a header plus one data row, or a one-column list with one value per line.");
    singleCol=true;quotedFields=p0.quotedFields;
  }else{
    rows=best.parsed.rows;quote=best.quote;quotedFields=best.parsed.quotedFields;multiline=best.parsed.multiline;mode=best.mode;
  }
  var emptyRows=rows.filter(function(r){return r.cells.every(function(c){return c.trim()==="";});});
  var dataRows=rows.filter(function(r){return !r.cells.every(function(c){return c.trim()==="";});});
  if(!dataRows.length)throw new Error("No data rows found — paste actual CSV rows, not just blank lines.");
  if(!singleCol&&dataRows[0].cells.length!==mode&&dataRows[0].cells.every(function(c){return /^[A-Za-z][A-Za-z0-9_ ]*$/.test(c.trim());})&&new Set(dataRows[0].cells.map(function(c){return c.trim().toLowerCase();})).size===dataRows[0].cells.length)mode=dataRows[0].cells.length;
  var ragged=dataRows.filter(function(r){return r.cells.length!==mode;});
  function cellType(v){
    var s=v.trim();
    if(s===""||/^(null|n\/a|na|none|nil|\\n)$/i.test(s))return "null";
    if(/^(true|false|yes|no)$/i.test(s))return "boolean";
    if(/^-?\d+$/.test(s))return "integer";
    if(/^-?(\d+\.\d*|\.\d+|\d+)([eE][+-]?\d+)?$/.test(s)&&/[.eE]/.test(s))return "decimal";
    var dm=s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
    if(dm){var dt=new Date(Date.UTC(+dm[1],+dm[2]-1,+dm[3]));var ok=dt.getUTCFullYear()===+dm[1]&&dt.getUTCMonth()===+dm[2]-1&&dt.getUTCDate()===+dm[3]&&(dm[4]==null||(+dm[4]<24&&+dm[5]<60&&(dm[6]==null||+dm[6]<60)));return ok?(s.length>10?"timestamp":"date"):"invalid-date";}
    if(/^\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}$/.test(s))return "date-ambiguous";
    if(/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(s))return "email";
    return "string";
  }
  var first=dataRows[0].cells;
  var headerLikely=false,headerWhy="";
  if(dataRows.length>=2){
    var firstTypes=first.map(cellType);
    var restTypes=[];
    for(var c=0;c<mode;c++){var t={};dataRows.slice(1).forEach(function(r){var ty=cellType(r.cells[c]==null?"":r.cells[c]);if(ty!=="null")t[ty]=(t[ty]||0)+1;});
      restTypes.push(Object.keys(t).sort(function(a,b){return t[b]-t[a];})[0]||"null");}
    var firstAllText=firstTypes.every(function(t){return t==="string";});
    var distinct=new Set(first.map(function(s){return s.trim().toLowerCase();})).size===first.length;
    var typeClash=firstTypes.some(function(t,i){return t==="string"&&restTypes[i]!=="string"&&restTypes[i]!=="null";});
    var nameLike=first.every(function(s){return /^[A-Za-z][A-Za-z0-9_ ]*$/.test(s.trim());});
    headerLikely=firstAllText&&distinct&&(typeClash||(!singleCol&&nameLike));
    headerWhy=headerLikely?"first row is all distinct text"+(typeClash?" while data rows are typed (number/date/…)":" with identifier-like names"):
      "first row looks like data ("+firstTypes.join(", ")+")"+(!distinct?"; duplicate values in row 1":"");
  }
  var body=headerLikely?dataRows.slice(1):dataRows;
  var colNames=[];
  for(var ci=0;ci<mode;ci++)colNames.push(headerLikely&&first[ci]&&first[ci].trim()?first[ci].trim():"col_"+(ci+1));
  var cols=[];
  for(var c2=0;c2<mode;c2++){
    var vals=body.map(function(r){return r.cells[c2]==null?"":r.cells[c2];});
    var types={},nulls=0,leadingZero=0,bigInt=0,maxLen=0,examples=[];
    vals.forEach(function(v){
      var s=v.trim(),t=cellType(v);
      if(t==="null")nulls++;else{types[t]=(types[t]||0)+1;if(examples.length<2&&examples.indexOf(s)<0)examples.push(s);}
      if(/^-?0\d+$/.test(s))leadingZero++;
      if(/^-?\d{16,}$/.test(s))bigInt++;
      if(s.length>maxLen)maxLen=s.length;
    });
    var nonNull=vals.length-nulls;
    var dom=Object.keys(types).sort(function(a,b){return types[b]-types[a];})[0]||"null";
    var purity=nonNull?Math.round(100*(types[dom]||0)/nonNull):0;
    var sqlType=types["invalid-date"]?"VARCHAR":dom==="integer"&&!leadingZero&&!bigInt?"NUMBER(38,0)":dom==="decimal"?"NUMBER(38,6)":dom==="boolean"?"BOOLEAN":dom==="date"?"DATE":dom==="timestamp"?"TIMESTAMP_NTZ":"VARCHAR";
    cols.push({name:colNames[c2],dom:dom,types:types,purity:purity,nulls:nulls,total:vals.length,leadingZero:leadingZero,bigInt:bigInt,maxLen:maxLen,examples:examples,sqlType:sqlType,
      distinct:new Set(vals.map(function(v){return v.trim();})).size});
  }
  /* encoding signals — honest limits: pasted text is already decoded */
  var mojibake=(text.match(/Ã[\x80-\xBF]|â€|Â[\x80-\xBF]|�/g)||[]).length;
  var replacement=(text.match(/�/g)||[]).length;
  var nonAscii=(text.match(/[^\x00-\x7F]/g)||[]).length;
  var out=[];
  out.push("Detected: "+(singleCol?"single-column file (no delimiter found — one value per line)":delimName[best.delim]+"-delimited")+
    ", "+dataRows.length+" record(s) × "+mode+" column(s), header "+(headerLikely?"present":"not detected")+
    ", quote char "+(quotedFields?quote+" ("+quotedFields+" quoted field(s))":"none seen")+
    ", line endings "+(crlf&&lfOnly?"mixed CRLF/LF ⚠":crlf?"CRLF (Windows)":"LF")+
    (bom?", UTF-8 BOM present":"")+".");
  out.push("");
  out.push("Header: "+(headerLikely?"YES — "+first.map(function(s){return s.trim();}).join(", "):"NO")+" ("+headerWhy+")."+(headerLikely?"":" If row 1 is actually a header, say so in your loader (skip_header / header=0) — guessing wrong either drops a data row or loads the header as data."));
  if(ragged.length){
    out.push("⚠ Ragged rows: "+ragged.length+" of "+dataRows.length+" record(s) do not have "+mode+" fields:");
    ragged.slice(0,8).forEach(function(r){out.push("  line "+r.line+": "+r.cells.length+" field(s) — "+r.cells.join(" | ").slice(0,100));});
    if(ragged.length>8)out.push("  …and "+(ragged.length-8)+" more.");
    out.push("  Usual causes: an unquoted delimiter inside a text field, or a trailing delimiter. Loaders will error or silently shift columns — fix at source if you can.");
  }else out.push("Shape: every record has exactly "+mode+" field(s) — no ragged rows.");
  if(emptyRows.length)out.push("Empty lines: "+emptyRows.length+" (lines "+emptyRows.slice(0,6).map(function(r){return r.line;}).join(", ")+") — most loaders skip these, but confirm yours does.");
  if(multiline)out.push("Quoted fields span multiple physical lines ("+multiline+" embedded newline(s)) — line-based splitters (awk/cut, naive split) will corrupt this file; use a real CSV parser.");
  var trailing=dataRows.filter(function(r){return r.cells.length===mode&&r.cells[mode-1].trim()===""&&mode>1;}).length;
  if(trailing===dataRows.length&&mode>1)out.push("⚠ Last column is empty in every row — likely a trailing delimiter on each line; the real column count may be "+(mode-1)+".");
  out.push("");
  out.push("Encoding signals: "+(bom?"UTF-8 BOM (EF BB BF) at the start — strip it or the first column name becomes '\\ufeff"+colNames[0]+"'. ":"No BOM. ")+
    (replacement?"⚠ "+replacement+" replacement character(s) (�) — bytes were already lost in a bad decode before this paste; re-export from source. ":"")+
    (mojibake>replacement?"⚠ "+mojibake+" mojibake pattern(s) (Ã/â€/Â sequences) — classic UTF-8 read as Latin-1/Windows-1252; re-read the file as UTF-8. ":"")+
    (nonAscii&&!mojibake?nonAscii+" non-ASCII character(s), no mojibake patterns — consistent with clean UTF-8 text. ":"")+
    (!nonAscii?"Pure ASCII in this sample — encoding is a non-issue for these rows, but a later row with accents could still break a Latin-1 assumption. ":"")+
    "Note: pasted text is already decoded, so this cannot prove the file's original encoding — check the file itself (e.g. `file -i data.csv`) before a production load.");
  out.push("","Columns (inferred from "+body.length+" data row(s)):");
  cols.forEach(function(col){
    out.push("  "+col.name+": "+col.dom+(col.purity<100&&col.dom!=="null"?" ("+col.purity+"% of non-null values; rest are mixed types)":"")+
      " · nulls "+col.nulls+"/"+col.total+" · distinct "+col.distinct+" · max length "+col.maxLen+
      (col.examples.length?" · e.g. "+col.examples.join(", "):"")+" → "+col.sqlType);
    if(col.leadingZero)out.push("    ⚠ "+col.leadingZero+" value(s) have leading zeros (codes/postcodes) — keep VARCHAR; a numeric load silently destroys them.");
    if(col.bigInt)out.push("    ⚠ "+col.bigInt+" integer(s) have 16+ digits — beyond float53 exactness; load as NUMBER(38,0)/string, never FLOAT.");
    if(col.dom==="invalid-date"||col.types&&col.types["invalid-date"])out.push("    ⚠ Values look like ISO dates but are not real calendar dates/times (e.g. 2023-02-29) — kept VARCHAR; a DATE load would reject or null them. Fix at source.");
    if(col.dom==="date-ambiguous")out.push("    ⚠ Slash/dash dates are day/month ambiguous (01/02/2026) — confirm DD/MM vs MM/DD with the producer before parsing; do not let the loader guess.");
    if(col.purity<80&&col.dom!=="string"&&col.dom!=="null")out.push("    ⚠ Mixed types in one column — land it as VARCHAR in staging and cast with TRY_CAST, quarantining failures.");
  });
  var delimChar=singleCol?",":best.delim;
  var delimSql=delimChar==="\t"?"'\\t'":"'"+delimChar+"'";
  out.push("","Suggested load options (adjust table/stage names):");
  out.push("  -- Snowflake");
  out.push("  CREATE TABLE your_table ("+cols.map(function(c){return c.name.replace(/[^A-Za-z0-9_]/g,"_")+" "+c.sqlType;}).join(", ")+");");
  out.push("  COPY INTO your_table FROM @your_stage/file.csv");
  out.push("    FILE_FORMAT = (TYPE = CSV FIELD_DELIMITER = "+delimSql+" SKIP_HEADER = "+(headerLikely?1:0)+
    (quotedFields?" FIELD_OPTIONALLY_ENCLOSED_BY = '"+quote+"'":"")+
    " NULL_IF = ('NULL','null','N/A','') EMPTY_FIELD_AS_NULL = TRUE"+(bom?" ENCODING = 'UTF8'":"")+")");
  out.push("    ON_ERROR = 'ABORT_STATEMENT';  -- ragged rows then fail loudly instead of shifting columns");
  var dtypeCols=cols.filter(function(c){return c.leadingZero||c.bigInt;});
  out.push("  # pandas");
  out.push("  pd.read_csv('file.csv', sep="+(delimChar==="\t"?"'\\t'":"'"+delimChar+"'")+
    ", header="+(headerLikely?"0":"None")+(quotedFields?", quotechar='"+quote+"'":"")+
    (bom?", encoding='utf-8-sig'":mojibake?", encoding='utf-8'  # fix the mojibake at source first":"")+
    (dtypeCols.length?", dtype={"+dtypeCols.map(function(c){return "'"+c.name+"': str";}).join(", ")+"}":"")+")");
  return out.join("\n");
 }});
