/* Stackpile tool: ndjson-converter (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ndjson-converter",{id:"ndjson-converter",cat:"Data Engineering",name:"NDJSON Converter",desc:"Convert NDJSON to a JSON array or CSV and back — auto-detects the paste, unions ragged keys, and names the exact bad line instead of failing vaguely.",
 sample:'{"order_id":101,"customer":"Asha","amount":249.5}\n{"order_id":102,"customer":"Ben","amount":99,"coupon":"SAVE10"}\n{"order_id":103,"customer":"Cora","amount":1200}',
 extras:'<div class="row"><div><label class="f" for="ndcTarget">Convert to</label><select id="ndcTarget"><option value="auto" selected>Auto (NDJSON→JSON array, JSON/CSV→NDJSON)</option><option value="json">JSON array</option><option value="ndjson">NDJSON (one object per line)</option><option value="csv">CSV (union of all keys)</option></select></div></div><p class="hint">Paste NDJSON lines, a JSON array, or CSV with a header row. Ragged records are fine: CSV columns are the union of every key, missing values become empty cells.</p>',
 run:function(inp){
  var text=String(inp==null?"":inp).trim();
  if(!text)throw new Error("Paste NDJSON (one JSON object per line), a JSON array [{...},{...}], or CSV with a header row.");
  var el=$("ndcTarget"),target=el&&el.value?String(el.value):"auto";
  if(["auto","json","ndjson","csv"].indexOf(target)<0)throw new Error("Unknown output format '"+target+"' — auto, json, ndjson or csv.");
  var records=null,detected="",notes=[],blankLines=0;

  // Silently-wrong guards on JSON pastes: integers beyond 2^53 lose precision
  // in JSON.parse, and duplicate keys silently keep only the last value.
  function guardJson(src){
    var i=0,stack=[];
    function readString(){
      var start=i;i++;
      while(i<src.length){if(src[i]==="\\"){i+=2;continue;}if(src[i]==='"'){i++;break;}i++;}
      try{return JSON.parse(src.slice(start,i));}catch(e){return src.slice(start+1,i-1);}
    }
    while(i<src.length){
      var ch=src[i];
      if(ch==='"'){
        var str=readString();
        var j=i;while(j<src.length&&/\s/.test(src[j]))j++;
        var top=stack[stack.length-1];
        if(top&&top.obj&&src[j]===":"){
          if(top.keys[str])throw new Error("Duplicate JSON key \""+str+"\" — JSON.parse would silently keep only the last value and drop the first. Rename one key before converting.");
          top.keys[str]=1;
        }
        continue;
      }
      if(ch==="{" ){stack.push({obj:true,keys:{}});i++;continue;}
      if(ch==="["){stack.push({obj:false});i++;continue;}
      if(ch==="}"||ch==="]"){stack.pop();i++;continue;}
      if(/[-0-9]/.test(ch)){
        var m=src.slice(i).match(/^-?\d+(\.\d+)?([eE][+-]?\d+)?/);
        if(m){var lit=m[0];
          if(/^-?\d+$/.test(lit)&&lit.replace("-","").length>=16){
            var big;try{big=BigInt(lit);}catch(e){big=null;}
            if(big!==null&&(big>9007199254740991n||big<-9007199254740991n))
              throw new Error("Integer "+lit+" exceeds the exact integer range (2^53) — converting it would silently change its value (JSON.parse rounds it). Quote it as a string (\""+lit+"\") to keep every digit, then convert.");
          }
          i+=lit.length;continue;
        }
      }
      i++;
    }
  }

  function parseCsv(src){
    var rows=[],row=[],cell="",quoted=false,line=1,rowLine=1;
    // Delimiter from the header line: tab, semicolon or comma, whichever appears most.
    var firstLine=src.split("\n")[0];
    var counts={"\t":(firstLine.match(/\t/g)||[]).length,";":(firstLine.match(/;/g)||[]).length,",":(firstLine.match(/,/g)||[]).length};
    var delim=counts["\t"]>counts[","]&&counts["\t"]>=counts[";"]?"\t":counts[";"]>counts[","]?";":",";
    for(var i=0;i<src.length;i++){
      var ch=src[i];
      if(quoted){
        if(ch==='"'){if(src[i+1]==='"'){cell+='"';i++;}else quoted=false;}
        else{if(ch==="\n")line++;cell+=ch;}
      }else if(ch==='"'&&cell===""){quoted=true;}
      else if(ch===delim){row.push(cell);cell="";}
      else if(ch==="\n"||ch==="\r"){
        if(ch==="\r"&&src[i+1]==="\n")i++;
        row.push(cell);cell="";rows.push({cells:row,line:rowLine});row=[];line++;rowLine=line;
      }else cell+=ch;
    }
    if(quoted)throw new Error("CSV has an unterminated quoted field (started before line "+rowLine+") — close the quote or remove it.");
    if(cell!==""||row.length){row.push(cell);rows.push({cells:row,line:rowLine});}
    rows=rows.filter(function(r){return !(r.cells.length===1&&r.cells[0].trim()==="");});
    if(rows.length<2)throw new Error("CSV needs a header row plus at least one data row — got "+rows.length+" row(s). For a header alone there is nothing to convert.");
    var header=rows[0].cells.map(function(h){return h.trim();});
    header.forEach(function(h,i){if(!h)throw new Error("CSV header column "+(i+1)+" is empty — every column needs a name to become a JSON key.");});
    var seen={};
    header.forEach(function(h){if(seen[h])throw new Error("CSV header repeats column '"+h+"' — duplicate keys would silently overwrite each other in JSON. Rename one.");seen[h]=1;});
    var inferred=0,keptString=0;
    var out=rows.slice(1).map(function(r){
      if(r.cells.length!==header.length)
        throw new Error("CSV line "+r.line+" has "+r.cells.length+" field(s), header has "+header.length+": "+r.cells.join(delim).slice(0,120)+" — fix the row (quote fields containing the delimiter) instead of guessing which column is missing.");
      var obj={};
      header.forEach(function(h,i){
        var v=r.cells[i],t=v.trim();
        if(t===""){obj[h]=null;inferred++;}
        else if(/^(true|false)$/i.test(t)){obj[h]=t.toLowerCase()==="true";inferred++;}
        else if(/^-?\d{16,}$/.test(t)&&!/^-?(900719925474099[0-2]|[0-8]\d{15})$/.test(t)){obj[h]=v;keptString++;}
        else if(/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(t)){obj[h]=Number(t);inferred++;}
        else{if(/^-?0\d/.test(t))keptString++;obj[h]=v;}
      });
      return obj;
    });
    notes.push("CSV delimiter detected as "+(delim==="\t"?"tab":delim===";"?"semicolon":"comma")+
      "; "+inferred+" cell(s) type-inferred (empty→null, true/false→boolean, plain numbers→number)"+
      (keptString?"; "+keptString+" value(s) kept as strings (leading-zero IDs like 007, or integers beyond exact JS range 2^53) so they survive unchanged":"")+
      ". Everything else stays a string — dates are not guessed.");
    return {records:out,detected:"CSV ("+header.length+" columns: "+header.join(", ")+")"};
  }

  var lines=text.split("\n");
  var nonBlank=lines.filter(function(l){return l.trim()!=="";});
  blankLines=lines.length-nonBlank.length;
  if(text[0]==="["||text[0]==="{")guardJson(text);
  if(text[0]==="["){
    var arr;try{arr=JSON.parse(text);}catch(e){throw new Error("Input starts with '[' so it looks like a JSON array, but it does not parse: "+e.message);}
    if(!Array.isArray(arr))throw new Error("JSON parsed but is not an array — paste [{...},{...}], NDJSON lines, or CSV.");
    records=arr;detected="JSON array";
  }else if(nonBlank.length>1&&nonBlank.every(function(l){return /^[{["\d\-tfn]/.test(l.trim());})){
    // Multi-line JSON-looking paste: NDJSON. Parse line by line so the error names the line.
    guardJson(text);
    records=[];
    lines.forEach(function(l,i){
      if(l.trim()==="")return;
      try{records.push(JSON.parse(l));}
      catch(e){throw new Error("Line "+(i+1)+" is not valid JSON: "+l.trim().slice(0,120)+"  ("+e.message+") — NDJSON needs exactly one complete JSON value per line; a pretty-printed object spanning lines belongs in a JSON array instead.");}
    });
    detected="NDJSON (one JSON value per line)";
  }else if(text[0]==="{"||text[0]==='"'||/^-?\d/.test(text)){
    var single;
    try{single=JSON.parse(text);}
    catch(e){
      // Maybe CSV whose first cell starts with a digit/brace, or NDJSON with a bad later line.
      if(nonBlank.length>1&&/[,;\t]/.test(nonBlank[0])&&!/[{}]/.test(nonBlank[0])){
        var c=parseCsv(text);records=c.records;detected=c.detected;
      }else{
        // Re-parse per line to name the offending line.
        for(var i=0;i<lines.length;i++){
          if(!lines[i].trim())continue;
          try{JSON.parse(lines[i]);}
          catch(e2){throw new Error("Line "+(i+1)+" is not valid JSON: "+lines[i].trim().slice(0,120)+"  ("+e2.message+")");}
        }
        throw new Error("Input does not parse as JSON, NDJSON or CSV: "+e.message);
      }
    }
    if(records===null){
      records=Array.isArray(single)?single:[single];
      detected=Array.isArray(single)?"JSON array":"a single JSON value (treated as a 1-record dataset)";
    }
  }else if(nonBlank.length>1&&(/[,;\t]/.test(nonBlank[0])||/^[A-Za-z_][\w .-]*$/.test(nonBlank[0].trim()))){
    var c2=parseCsv(text);records=c2.records;detected=c2.detected;
  }else{
    throw new Error("Cannot tell what this is: \""+nonBlank[0].slice(0,80)+"\". Paste NDJSON ({\"a\":1} per line), a JSON array ([{\"a\":1}]), or CSV with a header row (a,b,c then data rows).");
  }
  if(!records.length)throw new Error("Detected "+detected+" but it contains 0 records — there is nothing to convert and no keys to build CSV columns from.");

  var allObjects=records.every(function(r){return r!==null&&typeof r==="object"&&!Array.isArray(r);});
  var keys=[],keySeen={};
  if(allObjects)records.forEach(function(r){Object.keys(r).forEach(function(k){if(!keySeen[k]){keySeen[k]=1;keys.push(k);}});});
  var ragged=0,missingCells=0;
  if(allObjects)records.forEach(function(r){
    var miss=keys.filter(function(k){return !(k in r);}).length;
    if(miss){ragged++;missingCells+=miss;}
  });

  var dest=target;
  if(dest==="auto")dest=detected.indexOf("NDJSON")===0||detected.indexOf("single")>=0?"json":"ndjson";
  if(dest==="csv"&&!allObjects)
    throw new Error("CSV output needs every record to be a JSON object with keys — "+records.filter(function(r){return !(r!==null&&typeof r==="object"&&!Array.isArray(r));}).length+" of "+records.length+" record(s) are not objects (arrays/primitives have no column names). Convert to a JSON array or NDJSON instead.");
  if(dest==="csv"&&!keys.length)throw new Error("Records are empty objects {} — no keys exist to use as CSV columns.");

  var body,nestedCells=0,formulaCells=0;
  if(dest==="json")body=JSON.stringify(records,null,2);
  else if(dest==="ndjson")body=records.map(function(r){return JSON.stringify(r);}).join("\n");
  else{
    function esc(v){
      if(v===null||v===undefined)return "";
      var s;
      if(typeof v==="object"){s=JSON.stringify(v);nestedCells++;}
      else s=String(v);
      if(typeof v==="string"&&/^[=+\-@\t\r|%]/.test(s)){s="'"+s;formulaCells++;}
      return /[",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
    }
    body=[keys.map(esc).join(",")].concat(records.map(function(r){
      return keys.map(function(k){return k in r?esc(r[k]):"";}).join(",");
    })).join("\n");
  }

  var out=["Detected: "+detected+" — "+records.length+" record(s)"+
    (allObjects?", "+keys.length+" distinct key(s) ("+keys.join(", ")+")":" (not all records are objects)")+
    (blankLines?", "+blankLines+" blank line(s) skipped":"")+"."];
  if(ragged)out.push("Ragged records: "+ragged+" of "+records.length+" record(s) miss at least one key ("+missingCells+" missing cell(s) total) — CSV uses the union of all keys in first-seen order and leaves missing cells empty; JSON/NDJSON keep records exactly as pasted.");
  if(formulaCells)out.push("Assumption: "+formulaCells+" CSV cell(s) started with = + - @ | % and were prefixed with a single quote so spreadsheets treat them as text, not formulas (CSV injection guard). Remove the quote if you truly meant a formula.");
  if(nestedCells)out.push("Assumption: "+nestedCells+" nested object/array value(s) were JSON-stringified into CSV cells — flatten them first if you need real columns.");
  notes.forEach(function(n){out.push("Assumption: "+n);});
  out.push("","--- "+(dest==="json"?"JSON array":dest==="ndjson"?"NDJSON":"CSV")+" ---",body);
  return out.join("\n");
 }});
