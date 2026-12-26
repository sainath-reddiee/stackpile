/* Stackpile tool: copy-into (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("copy-into",{id:"copy-into",cat:"Data Engineering",name:"Snowflake COPY INTO Generator",desc:"Generate a Snowflake COPY INTO load statement with the right FILE_FORMAT for CSV / JSON / Parquet, an ON_ERROR policy, and the VALIDATE + COPY_HISTORY queries to prove what actually loaded.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="cpTable">Target table</label><input type="text" id="cpTable" value="raw.orders"></div><div><label class="f" for="cpStage">Stage / path</label><input type="text" id="cpStage" value="@my_stage/incoming/"></div></div><div class="row"><div><label class="f" for="cpFormat">File format</label><select id="cpFormat"><option>CSV</option><option>JSON</option><option>PARQUET</option><option>AVRO</option><option>ORC</option></select></div><div><label class="f" for="cpErr">ON_ERROR</label><select id="cpErr"><option>ABORT_STATEMENT</option><option>SKIP_FILE</option><option>CONTINUE</option><option>SKIP_FILE_1</option><option>SKIP_FILE_10</option><option>SKIP_FILE_1%</option><option>SKIP_FILE_10%</option></select></div><div><label class="f" for="cpMatch">MATCH_BY_COLUMN_NAME</label><select id="cpMatch"><option value="auto" selected>Auto (by format)</option><option value="case_insensitive">CASE_INSENSITIVE</option><option value="case_sensitive">CASE_SENSITIVE</option><option value="none">NONE (positional / VARIANT)</option></select></div></div><div class="row"><div><label class="f" for="cpStageType">Stage kind</label><select id="cpStageType"><option value="existing" selected>Existing stage / path</option><option value="internal-create">Create internal stage</option><option value="external-s3">Create external stage (S3)</option><option value="external-azure">Create external stage (Azure)</option><option value="external-gcs">Create external stage (GCS)</option></select></div><div><label class="f" for="cpUrl">External URL (s3:// / azure:// / gcs://)</label><input type="text" id="cpUrl" placeholder="s3://my-bucket/incoming/"></div><div><label class="f" for="cpIntegration">Storage integration</label><input type="text" id="cpIntegration" placeholder="my_s3_integration"></div></div><div class="row"><div><label class="f" for="cpCreateIntegration">Create storage integration</label><select id="cpCreateIntegration"><option value="no" selected>No</option><option value="yes">Yes (ACCOUNTADMIN)</option></select></div><div><label class="f" for="cpCloudId">AWS role ARN / Azure tenant ID</label><input type="text" id="cpCloudId" placeholder="arn:aws:iam::123456789012:role/snowflake"></div><div><label class="f" for="cpFormatName">Named file format (instead of inline)</label><input type="text" id="cpFormatName" placeholder="raw.csv_ff"></div></div><div class="row"><div><label class="f" for="cpValidation">VALIDATION_MODE</label><select id="cpValidation"><option value="none" selected>None (load)</option><option value="RETURN_ERRORS">RETURN_ERRORS</option><option value="RETURN_ALL_ERRORS">RETURN_ALL_ERRORS</option><option value="RETURN_10_ROWS">RETURN_10_ROWS</option></select></div><div><label class="f" for="cpPurge">PURGE</label><select id="cpPurge"><option value="no" selected>No</option><option value="yes">Yes (internal stage)</option></select></div><div><label class="f" for="cpForce">FORCE reload</label><select id="cpForce"><option value="no" selected>No</option><option value="yes">Yes</option></select></div><div><label class="f" for="cpReturnFailed">RETURN_FAILED_ONLY</label><select id="cpReturnFailed"><option value="no" selected>No</option><option value="yes">Yes</option></select></div><div><label class="f" for="cpSchemaEvolution">Schema evolution</label><select id="cpSchemaEvolution"><option value="no" selected>No</option><option value="yes">ENABLE_SCHEMA_EVOLUTION</option></select></div><div><label class="f" for="cpVectorized">Vectorized scanner (Parquet)</label><select id="cpVectorized"><option value="auto" selected>Auto</option><option value="yes">Yes</option><option value="no">No</option></select></div></div><div class="row"><div><label class="f" for="cpColumns">Target columns (optional)</label><input type="text" id="cpColumns" placeholder="order_id, customer_id, total"></div><div><label class="f" for="cpPattern">PATTERN regex (optional)</label><input type="text" id="cpPattern" placeholder=".*orders.*[.]csv"></div><div><label class="f" for="cpFiles">FILES list (optional)</label><input type="text" id="cpFiles" placeholder="orders_1.csv, orders_2.csv"></div><div><label class="f" for="cpSizeLimit">SIZE_LIMIT bytes (optional)</label><input type="text" id="cpSizeLimit" placeholder="104857600"></div></div><div class="row"><div><label class="f" for="cpFormatOpts">Format options (key=value; …)</label><input type="text" id="cpFormatOpts" placeholder="skip_header=2; field_delimiter=|"></div></div><div class="hint">For a new stage put the stage name (optionally db.schema.stage/path) in Stage / path. A direct cloud URL (s3://…) in Stage / path needs a storage integration. Format options are validated per format — unknown keys throw instead of generating a COPY Snowflake rejects.</div>',
 noInput:true,
 run:function(){
  /* Accelerator: CSV/JSON/Parquet/Avro/ORC format options, internal +
     external (S3/Azure/GCS) stages with storage integrations,
     MATCH_BY_COLUMN_NAME variants, ON_ERROR incl. SKIP_FILE_n / n%,
     PURGE / FORCE / SIZE_LIMIT / RETURN_FAILED_ONLY / VALIDATION_MODE,
     ENABLE_SCHEMA_EVOLUTION, PATTERN / FILES / column list, and the
     VALIDATE + COPY_HISTORY + error-table capture to prove the load.
     Every control value is whitelisted or escaped; contradictions throw. */
  function elVal(id){try{var e=(typeof $==="function")?$(id):null;return e?String(e.value==null?"":e.value).trim():"";}catch(err){return "";}}
  function pick(id,allowed,def,label){
    var v=(elVal(id)||def).toLowerCase();
    if(allowed.indexOf(v)<0)throw new Error("Unknown "+label+" '"+v+"' — pick one of: "+allowed.join(", ")+".");
    return v;
  }
  function yesNo(id,label){return pick(id,["no","yes"],"no",label)==="yes";}
  function lit(s){return "'"+String(s).replace(/'/g,"''")+"'";}
  function ident(raw,label){
    var s=String(raw==null?"":raw).trim();
    if(!s)throw new Error(label+" is empty — give a plain identifier or a \"quoted identifier\".");
    if(s.charAt(0)==='"'){
      var m=s.match(/^"((?:[^"]|"")+)"$/);
      if(!m)throw new Error(label+" '"+s+"' is not a plain identifier or a well-formed \"quoted identifier\" (double an embedded quote to escape it).");
      var v=m[1].replace(/""/g,'"');
      if(!v.trim()||/[\u0000-\u001f\u007f]/.test(v))throw new Error(label+" '"+s+"' is not a plain identifier — quoted identifiers here may not be blank or contain control characters.");
      if(v.length>255)throw new Error(label+" is longer than Snowflake's 255-character identifier limit.");
      var plainEquiv=/^[A-Z_][A-Z0-9_$]*$/.test(v);
      return {sql:'"'+v.replace(/"/g,'""')+'"',key:plainEquiv?"U:"+v:"Q:"+v,plain:plainEquiv?v:null,raw:v};
    }
    if(!/^[A-Za-z_][A-Za-z0-9_$]*$/.test(s))throw new Error(label+" '"+s+"' is not a plain (optionally qualified) identifier — fix it rather than generating a COPY that fails or, worse, loads somewhere else.");
    if(s.length>255)throw new Error(label+" '"+s+"' is longer than Snowflake's 255-character identifier limit.");
    var up=s.toUpperCase();
    var RESERVED={SELECT:1,FROM:1,WHERE:1,TABLE:1,ORDER:1,GROUP:1,USER:1,CHECK:1,PRIMARY:1,KEY:1,INDEX:1,VALUES:1,COLUMN:1,COPY:1,INTO:1,STAGE:1,FILE:1,FORMAT:1,CURRENT_DATE:1,CURRENT_TIMESTAMP:1,CURRENT_ROLE:1,CURRENT_USER:1};
    return {sql:RESERVED[up]?'"'+up+'"':up,key:"U:"+up,plain:up,raw:up};
  }
  function splitTop(s,sep){
    var out=[],cur="",inQ=false;
    for(var i=0;i<s.length;i++){
      var ch=s.charAt(i);
      if(inQ){cur+=ch;if(ch==='"'){if(s.charAt(i+1)==='"'){cur+='"';i++;}else inQ=false;}continue;}
      if(ch==='"'){inQ=true;cur+=ch;continue;}
      if(ch===sep){out.push(cur);cur="";continue;}
      cur+=ch;
    }
    if(inQ)throw new Error("Unbalanced double quote in '"+s.trim()+"' — close the quoted identifier.");
    out.push(cur);return out;
  }
  function qual(raw,label,minParts,maxParts){
    var parts=splitTop(String(raw),".").map(function(p){return p.trim();});
    if(parts.length<minParts||parts.length>maxParts)
      throw new Error(label+" '"+String(raw).trim()+"' must be "+minParts+" to "+maxParts+" dot-separated parts — got "+parts.length+".");
    var ids=parts.map(function(p,i){return ident(p,label+" part "+(i+1));});
    return {parts:ids,sql:ids.map(function(x){return x.sql;}).join("."),key:ids.map(function(x){return x.key;}).join(".")};
  }

  var tableRaw=elVal("cpTable"),stageRaw=elVal("cpStage");
  if(!tableRaw)throw new Error("Target table is blank — enter the table to load into (e.g. raw.orders). A blank was not replaced with a default table.");
  if(!stageRaw)throw new Error("Stage / path is blank — enter @stage/path (e.g. @my_stage/incoming/) or a direct s3:// / azure:// / gcs:// URL with a storage integration.");
  var format=(elVal("cpFormat")||"CSV").toUpperCase();
  if(["CSV","JSON","PARQUET","AVRO","ORC"].indexOf(format)<0)
    throw new Error("Unknown file format '"+format+"' — formats: CSV, JSON, PARQUET, AVRO, ORC.");
  var onError=(elVal("cpErr")||"ABORT_STATEMENT").toUpperCase();
  var oeM=onError.match(/^(ABORT_STATEMENT|SKIP_FILE|CONTINUE|SKIP_FILE_(\d+)(%?))$/);
  if(!oeM)throw new Error("Unknown ON_ERROR '"+onError+"' — use ABORT_STATEMENT, SKIP_FILE, CONTINUE, SKIP_FILE_<n> (error count) or SKIP_FILE_<n>% (error percentage).");
  if(oeM[2]!=null){
    var oeN=parseInt(oeM[2],10);
    if(oeM[3]==="%"&&(oeN<1||oeN>100))throw new Error("ON_ERROR = "+onError+": the percentage must be between 1 and 100.");
    if(oeM[3]!=="%"&&oeN<1)throw new Error("ON_ERROR = "+onError+": the error count must be at least 1 (SKIP_FILE alone skips on the first error).");
  }
  var matchSel=pick("cpMatch",["auto","case_insensitive","case_sensitive","none"],"auto","MATCH_BY_COLUMN_NAME setting");
  var stageType=pick("cpStageType",["existing","internal-create","external-s3","external-azure","external-gcs"],"existing","stage kind");
  var validation=(elVal("cpValidation")||"none").toUpperCase();
  if(validation!=="NONE"&&!/^RETURN_(ERRORS|ALL_ERRORS|\d+_ROWS)$/.test(validation))
    throw new Error("Unknown VALIDATION_MODE '"+validation+"' — use RETURN_ERRORS, RETURN_ALL_ERRORS or RETURN_<n>_ROWS.");
  if(/^RETURN_(\d+)_ROWS$/.test(validation)&&parseInt(RegExp.$1,10)<1)
    throw new Error("VALIDATION_MODE = "+validation+": n must be at least 1.");
  var purge=yesNo("cpPurge","PURGE setting"),force=yesNo("cpForce","FORCE setting"),
      returnFailed=yesNo("cpReturnFailed","RETURN_FAILED_ONLY setting"),
      schemaEvolution=yesNo("cpSchemaEvolution","schema-evolution setting"),
      createIntegration=yesNo("cpCreateIntegration","create-integration setting");
  var vectorized=pick("cpVectorized",["auto","yes","no"],"auto","vectorized-scanner setting");
  if(vectorized!=="auto"&&format!=="PARQUET")
    throw new Error("USE_VECTORIZED_SCANNER only applies to PARQUET loads — set the vectorized scanner back to Auto for "+format+".");
  var sizeLimitRaw=elVal("cpSizeLimit"),sizeLimit=null;
  if(sizeLimitRaw){
    if(!/^\d+$/.test(sizeLimitRaw)||parseInt(sizeLimitRaw,10)<1)
      throw new Error("SIZE_LIMIT '"+sizeLimitRaw+"' must be a positive whole number of bytes, e.g. 104857600 for 100 MB.");
    sizeLimit=sizeLimitRaw.replace(/^0+(?=\d)/,"");
  }
  var table=qual(tableRaw,"Target table",1,3);
  var tableShort=table.parts[table.parts.length-1].raw;

  /* ---- columns / pattern / files ---- */
  var columns=null;
  if(elVal("cpColumns")){
    columns=splitTop(elVal("cpColumns"),",").map(function(c){
      if(!c.trim())throw new Error("Empty column entry in the target-columns field — remove the stray comma.");
      return ident(c,"Target column");
    });
    var seenCol={};
    columns.forEach(function(c){
      if(seenCol[c.key])throw new Error("Target column "+c.sql+" is listed twice — keep one entry.");
      seenCol[c.key]=1;
    });
  }
  var pattern=elVal("cpPattern")||null,files=null;
  if(pattern){
    if(/[\r\n]/.test(pattern))throw new Error("PATTERN must be a single-line regular expression.");
    try{new RegExp(pattern);}catch(e){throw new Error("PATTERN '"+pattern+"' does not compile as a regular expression — "+e.message);}
  }
  if(elVal("cpFiles")){
    files=elVal("cpFiles").split(",").map(function(f){return f.trim();});
    files.forEach(function(f){
      if(!f)throw new Error("Empty entry in the FILES list — remove the stray comma.");
      if(!/^[A-Za-z0-9_][A-Za-z0-9_.\/=:%+-]*$/.test(f)||f.indexOf("..")>=0)
        throw new Error("FILES entry '"+f+"' contains characters this generator will not emit — use plain relative file names/paths.");
    });
    var seenFile={};
    files.forEach(function(f){if(seenFile[f])throw new Error("FILES entry '"+f+"' is listed twice.");seenFile[f]=1;});
  }
  if(pattern&&files)throw new Error("PATTERN and FILES are mutually exclusive in COPY — pick one way to select files.");

  /* ---- format options ---- */
  var BOOL="bool",INT="int",STR="str",LIST="list";
  function enumOf(vals){return {enum:vals};}
  var COMPRESSION_CSV=enumOf(["AUTO","GZIP","BZ2","BROTLI","ZSTD","DEFLATE","RAW_DEFLATE","NONE"]);
  var FORMAT_OPTS={
    CSV:{FIELD_DELIMITER:STR,RECORD_DELIMITER:STR,SKIP_HEADER:INT,SKIP_BLANK_LINES:BOOL,
      FIELD_OPTIONALLY_ENCLOSED_BY:STR,ESCAPE:STR,ESCAPE_UNENCLOSED_FIELD:STR,TRIM_SPACE:BOOL,
      ERROR_ON_COLUMN_COUNT_MISMATCH:BOOL,REPLACE_INVALID_CHARACTERS:BOOL,EMPTY_FIELD_AS_NULL:BOOL,
      ENCODING:enumOf(["UTF8","UTF-16","UTF-16LE","UTF-16BE","UTF-32","UTF-32LE","UTF-32BE","ISO-8859-1","ISO-8859-2","WINDOWS-1250","WINDOWS-1251","WINDOWS-1252"]),
      COMPRESSION:COMPRESSION_CSV,DATE_FORMAT:STR,TIME_FORMAT:STR,TIMESTAMP_FORMAT:STR,
      BINARY_FORMAT:enumOf(["HEX","BASE64","UTF8"]),NULL_IF:LIST},
    JSON:{COMPRESSION:COMPRESSION_CSV,STRIP_OUTER_ARRAY:BOOL,STRIP_NULL_VALUES:BOOL,ENABLE_OCTAL:BOOL,
      ALLOW_DUPLICATE:BOOL,IGNORE_UTF8_ERRORS:BOOL,REPLACE_INVALID_CHARACTERS:BOOL,TRIM_SPACE:BOOL,
      DATE_FORMAT:STR,TIME_FORMAT:STR,TIMESTAMP_FORMAT:STR,BINARY_FORMAT:enumOf(["HEX","BASE64","UTF8"]),NULL_IF:LIST},
    PARQUET:{COMPRESSION:enumOf(["AUTO","SNAPPY","NONE"]),SNAPPY_COMPRESSION:BOOL,BINARY_AS_TEXT:BOOL,
      TRIM_SPACE:BOOL,REPLACE_INVALID_CHARACTERS:BOOL,NULL_IF:LIST},
    AVRO:{COMPRESSION:enumOf(["AUTO","GZIP","DEFLATE","SNAPPY","NONE"]),BINARY_AS_TEXT:BOOL,TRIM_SPACE:BOOL,NULL_IF:LIST},
    ORC:{COMPRESSION:enumOf(["AUTO","SNAPPY","ZLIB","LZO","NONE"]),BINARY_AS_TEXT:BOOL,TRIM_SPACE:BOOL,NULL_IF:LIST}
  };
  var DEFAULT_OPTS={
    CSV:[["FIELD_DELIMITER","','"],["FIELD_OPTIONALLY_ENCLOSED_BY","'\"'"],["SKIP_HEADER","1"],["NULL_IF","('NULL', '')"],["EMPTY_FIELD_AS_NULL","TRUE"]],
    JSON:[["STRIP_OUTER_ARRAY","TRUE"]],
    PARQUET:[["SNAPPY_COMPRESSION","TRUE"]],
    AVRO:[["COMPRESSION","AUTO"]],
    ORC:[["COMPRESSION","AUTO"]]
  };
  var userOpts={},userOptOrder=[];
  if(elVal("cpFormatOpts")){
    elVal("cpFormatOpts").split(";").forEach(function(pair){
      pair=pair.trim();if(!pair)return;
      var eq=pair.indexOf("=");
      if(eq<0)throw new Error("Format option '"+pair+"' is not key=value — e.g. skip_header=2; field_delimiter=|.");
      var key=pair.slice(0,eq).trim().toUpperCase().replace(/[\s-]+/g,"_"),val=pair.slice(eq+1).trim();
      if(!FORMAT_OPTS[format][key])
        throw new Error("Unknown "+format+" format option '"+key.toLowerCase()+"' — valid "+format+" options: "+Object.keys(FORMAT_OPTS[format]).join(", ").toLowerCase()+".");
      if(userOpts[key]!=null)throw new Error("Format option '"+key.toLowerCase()+"' is given twice — keep one value.");
      if(val==="")throw new Error("Format option '"+key.toLowerCase()+"' has no value.");
      var kind=FORMAT_OPTS[format][key],rendered;
      if(kind===BOOL){
        if(!/^(true|false)$/i.test(val))throw new Error("Format option '"+key.toLowerCase()+"' must be true or false — got '"+val+"'.");
        rendered=val.toUpperCase();
      }else if(kind===INT){
        if(!/^\d+$/.test(val))throw new Error("Format option '"+key.toLowerCase()+"' must be a non-negative whole number — got '"+val+"'.");
        rendered=val.replace(/^0+(?=\d)/,"");
      }else if(kind===LIST){
        var items;
        if(/^\(/.test(val)){
          if(!/\)$/.test(val))throw new Error("Format option '"+key.toLowerCase()+"' list '"+val+"' does not close — use null_if=NULL|N/A or null_if=('NULL','N/A').");
          items=[];var inner=val.slice(1,-1),cur="",inSq=false;
          for(var ci=0;ci<inner.length;ci++){var ch=inner.charAt(ci);
            if(inSq){if(ch==="'"){if(inner.charAt(ci+1)==="'"){cur+="'";ci++;}else inSq=false;}else cur+=ch;}
            else if(ch==="'")inSq=true;
            else if(ch===","){items.push(cur.trim());cur="";}
            else cur+=ch;}
          if(inSq)throw new Error("Format option '"+key.toLowerCase()+"' has an unterminated quoted value — use null_if=NULL|N/A or null_if=('NULL','N/A').");
          items.push(cur.trim());
        }else items=val.split("|").map(function(v){return v.trim();});
        if(items.some(function(v){return /[\r\n]/.test(v);}))throw new Error("Format option '"+key.toLowerCase()+"' values must be single-line.");
        rendered="("+items.map(lit).join(", ")+")";
      }else if(kind&&kind.enum){
        var ev=val.toUpperCase();if(ev==="UTF-8"||ev==="UTF_8")ev="UTF8";
        if(kind.enum.indexOf(ev)<0)throw new Error("Format option '"+key.toLowerCase()+"' must be one of "+kind.enum.join(", ")+" — got '"+val+"'.");
        rendered=ev;
      }else{
        if(/[\r\n]/.test(val))throw new Error("Format option '"+key.toLowerCase()+"' must be a single-line value.");
        if((key==="FIELD_DELIMITER"||key==="FIELD_OPTIONALLY_ENCLOSED_BY"||key==="ESCAPE"||key==="ESCAPE_UNENCLOSED_FIELD")&&val.length!==1&&val.toUpperCase()!=="NONE"&&val!=="\\t")
          throw new Error("Format option '"+key.toLowerCase()+"' must be a single character (or NONE) — got '"+val+"'.");
        rendered=lit(val);
      }
      userOpts[key]=rendered;userOptOrder.push(key);
    });
  }
  if(format==="PARQUET"&&userOpts.COMPRESSION&&userOpts.SNAPPY_COMPRESSION)
    throw new Error("PARQUET: set either compression= or snappy_compression=, not both — they describe the same thing.");
  var formatNameRaw=elVal("cpFormatName"),formatName=null;
  if(formatNameRaw){
    if(userOptOrder.length)
      throw new Error("A named file format and inline format options are both set — pick one: clear the named format to use inline options, or clear the options to use "+formatNameRaw+".");
    formatName=qual(formatNameRaw,"Named file format",1,3);
  }
  function inlineFormatLines(){
    var lines=["TYPE = "+format],emitted={};
    DEFAULT_OPTS[format].forEach(function(pair){
      if(userOpts[pair[0]]!=null)return;
      if(format==="PARQUET"&&pair[0]==="SNAPPY_COMPRESSION"&&userOpts.COMPRESSION)return;
      lines.push(pair[0]+" = "+pair[1]);emitted[pair[0]]=1;
    });
    userOptOrder.forEach(function(k){lines.push(k+" = "+userOpts[k]);});
    return lines;
  }
  function fileFormatClause(indent){
    if(formatName)return [indent+"FILE_FORMAT = "+formatName.sql];
    var lines=[indent+"FILE_FORMAT = ("];
    inlineFormatLines().forEach(function(l){lines.push(indent+"  "+l);});
    lines.push(indent+")");
    return lines;
  }

  /* ---- match-by-column-name + schema evolution ---- */
  var match=matchSel;
  if(match==="auto")match=(format==="CSV"&&!schemaEvolution)?"none":"case_insensitive";
  if(schemaEvolution&&match==="none")
    throw new Error("ENABLE_SCHEMA_EVOLUTION requires MATCH_BY_COLUMN_NAME (CASE_INSENSITIVE or CASE_SENSITIVE) — with NONE there are no column names to evolve from.");
  if(schemaEvolution&&columns)
    throw new Error("Schema evolution and an explicit target-column list conflict — evolution adds columns by name; drop the column list or turn evolution off.");
  if(match!=="none"&&columns)
    throw new Error("MATCH_BY_COLUMN_NAME and an explicit target-column list conflict — pick name matching or a positional column list, not both.");
  if(match!=="none"&&format==="CSV"&&userOpts.SKIP_HEADER==="0")
    throw new Error("CSV MATCH_BY_COLUMN_NAME reads column names from the header row, but skip_header=0 — set skip_header=1 (or more) so the header is consumed as names, not loaded as data.");
  if(match==="none"&&format!=="CSV"&&columns)
    throw new Error(format+" with MATCH_BY_COLUMN_NAME = NONE loads into a single VARIANT column, so a multi-column target list cannot work — use CASE_INSENSITIVE matching or drop the column list.");

  /* ---- contradictions among copy options ---- */
  if(validation!=="NONE"){
    if(purge)throw new Error("VALIDATION_MODE loads nothing, so PURGE has nothing to purge — turn PURGE off for a validation run.");
    if(force)throw new Error("VALIDATION_MODE loads nothing, so FORCE is meaningless — turn FORCE off for a validation run.");
    if(returnFailed)throw new Error("RETURN_FAILED_ONLY and VALIDATION_MODE both control what COPY returns — pick one.");
    if(schemaEvolution)throw new Error("Schema evolution changes the table during a real load; it cannot run under VALIDATION_MODE — validate first, then load with evolution.");
    if(onError!=="ABORT_STATEMENT")throw new Error("VALIDATION_MODE reports errors itself; ON_ERROR = "+onError+" would hide them — set ON_ERROR back to ABORT_STATEMENT for validation.");
  }
  if(returnFailed&&onError==="ABORT_STATEMENT")
    throw new Error("RETURN_FAILED_ONLY only matters when COPY skips bad rows/files — with ON_ERROR = ABORT_STATEMENT the first error fails the load. Use CONTINUE or SKIP_FILE.");

  /* ---- stage resolution ---- */
  var urlRaw=elVal("cpUrl"),integrationRaw=elVal("cpIntegration"),cloudId=elVal("cpCloudId");
  var integration=integrationRaw?qual(integrationRaw,"Storage integration",1,1):null;
  var CLOUD={ "external-s3":{scheme:"s3",provider:"S3",label:"S3"},
              "external-azure":{scheme:"azure",provider:"AZURE",label:"Azure"},
              "external-gcs":{scheme:"gcs",provider:"GCS",label:"GCS"} };
  function checkUrl(url,expectScheme,label){
    var m=String(url).match(/^(s3|azure|gcs):\/\/([A-Za-z0-9][A-Za-z0-9.\-]*[A-Za-z0-9])(\/[A-Za-z0-9_.\/=:\-]*)?$/);
    if(!m)throw new Error(label+" '"+url+"' is not a plain s3://bucket/path, azure://account.blob.core.windows.net/container/path or gcs://bucket/path URL — no quotes, spaces or query strings.");
    if(expectScheme&&m[1]!==expectScheme)
      throw new Error(label+" '"+url+"' uses "+m[1]+":// but the stage kind expects "+expectScheme+":// — match the URL scheme to the cloud.");
    if(url.indexOf("..")>=0)throw new Error(label+" '"+url+"' contains '..' — give the literal bucket/container path.");
    return url;
  }
  function splitStagePath(raw){
    /* returns {nameRaw, path} splitting the first '/' outside quotes */
    var inQ=false;
    for(var i=0;i<raw.length;i++){
      var ch=raw.charAt(i);
      if(inQ){if(ch==='"'){if(raw.charAt(i+1)==='"')i++;else inQ=false;}continue;}
      if(ch==='"'){inQ=true;continue;}
      if(ch==="/")return {nameRaw:raw.slice(0,i),path:raw.slice(i)};
    }
    return {nameRaw:raw,path:""};
  }
  function checkPath(path,label){
    if(!path)return "";
    if(!/^\/[A-Za-z0-9_.\/=:\-]*$/.test(path)||path.indexOf("..")>=0||path.indexOf("//")>=0)
      throw new Error(label+" path '"+path+"' contains characters this generator will not emit unquoted — use a plain /path/with-dashes_and=partitions/.");
    return path;
  }
  var out=[],fromClause=null,stageRef=null,isExternal=false,directUrl=null;
  if(stageType==="existing"){
    if(urlRaw)throw new Error("An external URL is set but the stage kind is 'Existing stage / path' — either put the URL in Stage / path, or pick a Create external stage kind.");
    if(createIntegration)throw new Error("Create storage integration is on but the stage kind is 'Existing' — pick a Create external stage kind, or turn integration creation off.");
    if(cloudId)throw new Error("An AWS role ARN / Azure tenant ID is set but no integration is being created — clear it, or pick a Create external stage kind with integration creation on.");
    if(/^(s3|azure|gcs):\/\//.test(stageRaw)){
      directUrl=checkUrl(stageRaw,null,"Stage / path");
      isExternal=true;
      if(!integration)throw new Error("Loading directly from "+directUrl+" needs a storage integration — name one in the Storage integration field, or create an external stage instead.");
      fromClause=lit(directUrl);
    }else{
      if(integration)throw new Error("A storage integration is named but Stage / path is a named stage — the integration belongs on the stage definition, not the COPY. Clear it, or load from the cloud URL directly.");
      if(stageRaw.charAt(0)!=="@")
        throw new Error("Stage / path '"+stageRaw+"' is not a plain @stage/path — prefix a stage with @ (e.g. @my_stage/incoming/), use @~/path for your user stage, or give a direct s3:// / azure:// / gcs:// URL with a storage integration.");
      var rest=stageRaw.slice(1);
      if(rest.charAt(0)==="~"||rest.charAt(0)==="%"){
        var special=rest.charAt(0),sp=splitStagePath(rest.slice(1));
        var spName=sp.nameRaw;
        if(special==="%"&&spName)ident(spName,"Table stage table");
        if(special==="~"&&spName)throw new Error("User stage is @~/path — '"+stageRaw+"' has text between ~ and the path.");
        stageRef="@"+special+spName+checkPath(sp.path,"Stage");
      }else{
        var parts=splitStagePath(rest);
        var stg=qual(parts.nameRaw,"Stage name",1,3);
        stageRef="@"+stg.sql+checkPath(parts.path,"Stage");
      }
      fromClause=stageRef;
    }
  }else{
    var rawName=stageRaw.charAt(0)==="@"?stageRaw.slice(1):stageRaw;
    if(/^(s3|azure|gcs):\/\//.test(rawName))
      throw new Error("Stage / path holds a cloud URL but the stage kind creates a named stage — put the stage name in Stage / path and the URL in the External URL field.");
    var np=splitStagePath(rawName);
    var newStage=qual(np.nameRaw,"Stage name",1,3);
    var subPath=checkPath(np.path,"Stage");
    stageRef="@"+newStage.sql+subPath;
    fromClause=stageRef;
    if(stageType==="internal-create"){
      if(urlRaw)throw new Error("An external URL is set but the stage kind is internal — clear the URL, or pick a Create external stage kind.");
      if(integration||createIntegration||cloudId)throw new Error("Storage-integration fields are set but the stage kind is internal — internal stages need no integration; clear them.");
      out.push("-- Internal stage (files land here with PUT, or via Snowpipe/ingest tooling):");
      out.push("CREATE STAGE IF NOT EXISTS "+newStage.sql);
      fileFormatClause("  ").forEach(function(l){out.push(l);});
      out[out.length-1]+=";";
      out.push("-- stage files, e.g.: PUT file://orders.csv "+stageRef+" AUTO_COMPRESS = TRUE;");
      out.push("");
    }else{
      var cloud=CLOUD[stageType];isExternal=true;
      if(!urlRaw)throw new Error("Create external stage ("+cloud.label+") needs the External URL — e.g. "+cloud.scheme+"://bucket/incoming/.");
      checkUrl(urlRaw,cloud.scheme,"External URL");
      if(!integration)throw new Error("Create external stage ("+cloud.label+") needs a storage integration name — external stages never embed cloud credentials.");
      if(createIntegration){
        out.push("-- Storage integration (run once, as ACCOUNTADMIN; then complete the cloud-side trust):");
        out.push("CREATE STORAGE INTEGRATION IF NOT EXISTS "+integration.sql);
        out.push("  TYPE = EXTERNAL_STAGE");
        out.push("  STORAGE_PROVIDER = '"+cloud.provider+"'");
        out.push("  ENABLED = TRUE");
        if(stageType==="external-s3"){
          if(!/^arn:aws[a-z-]*:iam::\d{12}:role\/[A-Za-z0-9+=,.@\-_\/]+$/.test(cloudId))
            throw new Error("AWS role ARN '"+(cloudId||"(empty)")+"' is not an IAM role ARN — expected arn:aws:iam::<12-digit account>:role/<name>.");
          out.push("  STORAGE_AWS_ROLE_ARN = "+lit(cloudId));
        }else if(stageType==="external-azure"){
          if(!/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(cloudId))
            throw new Error("Azure tenant ID '"+(cloudId||"(empty)")+"' is not a tenant GUID — expected xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx.");
          out.push("  STORAGE_AZURE_TENANT_ID = "+lit(cloudId));
        }else{
          if(cloudId)throw new Error("GCS integrations take no cloud ID at creation — Snowflake creates a service account; clear the field and grant that account access to the bucket after DESC INTEGRATION.");
        }
        out.push("  STORAGE_ALLOWED_LOCATIONS = ("+lit(urlRaw)+");");
        out.push("DESC INTEGRATION "+integration.sql+";  -- copy the Snowflake-side identity into your cloud trust policy / bucket ACL, then re-run");
        out.push("");
      }else if(cloudId){
        throw new Error("An AWS role ARN / Azure tenant ID is set but integration creation is off — turn creation on, or clear the field (an existing integration already carries its trust).");
      }
      out.push("-- External stage ("+cloud.label+"):");
      out.push("CREATE STAGE IF NOT EXISTS "+newStage.sql);
      out.push("  URL = "+lit(urlRaw));
      out.push("  STORAGE_INTEGRATION = "+integration.sql);
      fileFormatClause("  ").forEach(function(l){out.push(l);});
      out[out.length-1]+=";";
      out.push("");
    }
  }
  if(purge&&isExternal)
    throw new Error("PURGE only works on internal stages — files in external cloud storage are never deleted by COPY. Turn PURGE off and manage retention in the bucket/container.");

  /* ---- assemble ---- */
  out.push("-- COPY INTO "+table.sql+" from "+(directUrl||stageRef)+" ("+format+", ON_ERROR = "+onError+")");
  if(stageRef&&!directUrl){
    out.push("-- preflight (optional, read-only): LIST "+stageRef+";");
    if(!formatName){
      out.push("-- preview one file's shape before loading:");
      out.push("-- SELECT $1 FROM "+stageRef+" (FILE_FORMAT => (TYPE = "+format+")) LIMIT 10;");
    }
  }
  if(schemaEvolution){
    out.push("ALTER TABLE "+table.sql+" SET ENABLE_SCHEMA_EVOLUTION = TRUE;  -- table must allow evolution (owner privilege); new file columns are added, dropped ones are not removed");
  }
  var copy=["COPY INTO "+table.sql+(columns?" ("+columns.map(function(c){return c.sql;}).join(", ")+")":""),
            "FROM "+fromClause];
  if(files)copy.push("FILES = ("+files.map(lit).join(", ")+")");
  if(pattern){copy.push("-- PATTERN regex is matched against the whole staged path, so anchor it (e.g. .*orders.*[.]csv), not just the file name");
    copy.push("PATTERN = "+lit(pattern));}
  if(directUrl)copy.push("STORAGE_INTEGRATION = "+integration.sql);
  fileFormatClause("").forEach(function(l){copy.push(l);});
  if(format==="JSON"&&!formatName&&userOpts.STRIP_OUTER_ARRAY==null)
    copy.push("-- STRIP_OUTER_ARRAY = TRUE assumes one JSON array per file; for newline-delimited JSON set format option strip_outer_array=false.");
  if(match!=="none"){
    copy.push("MATCH_BY_COLUMN_NAME = "+match.toUpperCase()+
      (match==="case_sensitive"?"  -- file field names must match table columns exactly, case included"
       :"  -- maps file fields to table columns by name, ignoring case"));
  }else if(format==="CSV"){
    copy.push("-- CSV loads by column position: file column order must match the table (header names are skipped, not matched). Reorder the file, list target columns, or use MATCH_BY_COLUMN_NAME with a header row.");
  }else{
    copy.push("-- MATCH_BY_COLUMN_NAME = NONE: each "+format+" record loads into a single VARIANT column — the target table must have exactly one VARIANT column.");
  }
  if(schemaEvolution)copy.push("ENABLE_SCHEMA_EVOLUTION = TRUE");
  copy.push("ON_ERROR = "+onError);
  if(purge)copy.push("PURGE = TRUE  -- deletes staged files after a successful load (internal stage only)");
  if(force)copy.push("FORCE = TRUE  -- reloads files Snowflake already loaded (load metadata is bypassed; duplicates are on you)");
  if(sizeLimit)copy.push("SIZE_LIMIT = "+sizeLimit);
  if(returnFailed)copy.push("RETURN_FAILED_ONLY = TRUE");
  if(validation!=="NONE")copy.push("VALIDATION_MODE = "+validation+"  -- loads nothing; returns the errors/rows instead");
  if(vectorized!=="auto")copy.push("USE_VECTORIZED_SCANNER = "+(vectorized==="yes"?"TRUE":"FALSE"));
  copy[copy.length-1]+=";";
  copy.forEach(function(l){out.push(l);});

  out.push("");
  if(validation!=="NONE"){
    out.push("-- Validation run: nothing was loaded. Fix the reported errors, then re-run with VALIDATION_MODE off.");
    out.push("-- (VALIDATE/COPY_HISTORY below only describe real loads, so they are omitted here.)");
  }else{
    var errTable=table.parts.slice(0,-1).map(function(p){return p.sql;})
      .concat([table.parts[table.parts.length-1].plain?tableShort+"_LOAD_ERRORS":'"'+tableShort.replace(/"/g,'""')+'_LOAD_ERRORS"']).join(".");
    out.push("-- 1) Errors from the load above (run in the same session, immediately after COPY —");
    out.push("--    '_last' is the most recent COPY in this session):");
    out.push("SELECT file, line, category, code, column_name, row_number, rejected_record");
    out.push("FROM TABLE(VALIDATE("+table.sql+", JOB_ID => '_last'));");
    out.push("");
    out.push("-- 2) Persist those errors as an error table for triage (re-runnable):");
    out.push("CREATE TABLE IF NOT EXISTS "+errTable+" AS");
    out.push("SELECT CURRENT_TIMESTAMP() AS captured_at, * FROM TABLE(VALIDATE("+table.sql+", JOB_ID => '_last')) WHERE 1 = 0;");
    out.push("INSERT INTO "+errTable);
    out.push("SELECT CURRENT_TIMESTAMP(), * FROM TABLE(VALIDATE("+table.sql+", JOB_ID => '_last'));");
    out.push("");
    out.push("-- 3) Load history, last 24 hours (rows parsed vs loaded, first error if any):");
    out.push("SELECT file_name, status, rows_parsed, rows_loaded, errors_seen, first_error");
    out.push("FROM TABLE(INFORMATION_SCHEMA.COPY_HISTORY(");
    out.push("  TABLE_NAME => "+lit(table.parts.map(function(x){return x.sql;}).join("."))+",");
    out.push("  START_TIME => DATEADD(hours, -24, CURRENT_TIMESTAMP())");
    out.push("));");
  }
  out.push("");
  out.push("-- ON_ERROR guide: ABORT_STATEMENT fails the whole load on the first bad row (default, safest for money data); SKIP_FILE drops bad files but loads the rest; SKIP_FILE_<n> / SKIP_FILE_<n>% tolerates up to n errors (or n% of a file) before skipping it; CONTINUE loads what's parseable — use it only when partial data is acceptable, and always check COPY_HISTORY after.");
  return out.join("\n");
 }});
