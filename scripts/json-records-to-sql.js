function jsonRecordsToSql(raw, opts){
  opts=opts||{};
  var data=raw;
  if(typeof raw==="string"){
    var txt=raw.replace(/^\uFEFF/,"").trim();
    if(!txt)throw new Error("Paste a JSON object or an array of objects first.");
    data=JSON.parse(txt);
    if(typeof data==="string")data=JSON.parse(data);
  }
  if(data&&typeof data==="object"&&!Array.isArray(data)){
    if(Array.isArray(data.data))data=data.data;
    else if(Array.isArray(data.records))data=data.records;
    else if(Array.isArray(data.rows))data=data.rows;
    else data=[data];
  }
  if(!Array.isArray(data)||!data.length)throw new Error("Expected a JSON object or a non-empty array of objects.");
  var dialect=opts.dialect||"postgres";
  var types={
    postgres:{int:"BIGINT",float:"DOUBLE PRECISION",bool:"BOOLEAN",text:"TEXT",date:"DATE",datetime:"TIMESTAMP"},
    mysql:{int:"BIGINT",float:"DOUBLE",bool:"TINYINT(1)",text:"TEXT",date:"DATE",datetime:"DATETIME"},
    sqlite:{int:"INTEGER",float:"REAL",bool:"INTEGER",text:"TEXT",date:"TEXT",datetime:"TEXT"},
    sqlserver:{int:"BIGINT",float:"FLOAT",bool:"BIT",text:"NVARCHAR(MAX)",date:"DATE",datetime:"DATETIME2"},
    snowflake:{int:"NUMBER(38,0)",float:"FLOAT",bool:"BOOLEAN",text:"VARCHAR",date:"DATE",datetime:"TIMESTAMP_NTZ"}
  }[dialect];
  if(!types)throw new Error("Unknown SQL dialect.");
  function flatInto(obj,prefix,out){
    Object.keys(obj).forEach(function(k){
      var key=prefix?prefix+"_"+k:k, v=obj[k];
      if(Array.isArray(v)){
        var prim=v.every(function(x){return x==null||typeof x==="string"||typeof x==="number"||typeof x==="boolean";});
        out[key]=prim?v.map(function(x){return x==null?"":String(x);}).join(", "):JSON.stringify(v);
      }else if(opts.flatten!==false&&v&&typeof v==="object"){
        flatInto(v,key,out);
      }else if(v&&typeof v==="object"){
        out[key]=JSON.stringify(v);
      }else out[key]=v;
    });
    return out;
  }
  var records=data.map(function(row,i){
    if(!row||typeof row!=="object"||Array.isArray(row))throw new Error("Record "+(i+1)+" is not a JSON object.");
    return flatInto(row,"",{});
  });
  var used={},order=[],keyMap={};
  records.forEach(function(rec){
    Object.keys(rec).forEach(function(rawKey){
      if(keyMap[rawKey])return;
      var base=String(rawKey).replace(/[^A-Za-z0-9_]/g,"_").replace(/_+/g,"_").replace(/^_+|_+$/g,"");
      if(!base)base="col";
      if(/^[0-9]/.test(base))base="c_"+base;
      var name=base,n=2;
      while(used[name]){name=base+"_"+n;n++;}
      used[name]=1;keyMap[rawKey]=name;order.push(rawKey);
    });
  });
  if(!order.length)throw new Error("Those objects have no fields to turn into columns.");
  function kindOf(v){
    if(v==null)return null;
    if(typeof v==="boolean")return "bool";
    if(typeof v==="number")return isFinite(v)?(Math.floor(v)===v?"int":"float"):"text";
    if(typeof v==="string"){
      if(/^\d{4}-\d{2}-\d{2}$/.test(v))return "date";
      if(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(v))return "datetime";
      return "text";
    }
    return "text";
  }
  function mergeKind(a,b){
    if(!a)return b; if(!b||a===b)return a;
    if((a==="int"&&b==="float")||(a==="float"&&b==="int"))return "float";
    if((a==="date"&&b==="datetime")||(a==="datetime"&&b==="date"))return "datetime";
    return "text";
  }
  var kinds={};
  order.forEach(function(raw){
    var k=null;
    records.forEach(function(rec){ if(Object.prototype.hasOwnProperty.call(rec,raw))k=mergeKind(k,kindOf(rec[raw])); });
    kinds[raw]=k||"text";
  });
  function quoteIdent(name){
    if(dialect==="mysql")return "`"+name.replace(/`/g,"``")+"`";
    if(dialect==="sqlserver")return "["+name.replace(/]/g,"]]")+"]";
    return '"'+name.replace(/"/g,'""')+'"';
  }
  function lit(v){
    if(v==null)return "NULL";
    if(typeof v==="boolean"){
      if(dialect==="mysql"||dialect==="sqlite"||dialect==="sqlserver")return v?"1":"0";
      return v?"TRUE":"FALSE";
    }
    if(typeof v==="number")return isFinite(v)?String(v):"NULL";
    var s=String(v).replace(/'/g,"''");
    if(dialect==="mysql")s=s.replace(/\\/g,"\\\\");
    return "'"+s+"'";
  }
  var tableRaw=String(opts.table||"my_table").trim()||"my_table";
  var tableName=tableRaw.replace(/[^A-Za-z0-9_]/g,"_").replace(/_+/g,"_").replace(/^_+|_+$/g,"")||"my_table";
  if(/^[0-9]/.test(tableName))tableName="t_"+tableName;
  var qTable=quoteIdent(tableName);
  var qCols=order.map(function(raw){return quoteIdent(keyMap[raw]);});
  var lines=[];
  lines.push("-- "+dialect+" · "+records.length+" row(s) · nested objects flattened with _ · primitive arrays joined · object arrays stored as JSON text");
  if(opts.drop){
    lines.push(dialect==="sqlserver"?"IF OBJECT_ID(N'"+tableName+"', N'U') IS NOT NULL DROP TABLE "+qTable+";":"DROP TABLE IF EXISTS "+qTable+";");
  }
  if(opts.create!==false){
    var defs=order.map(function(raw){return "  "+quoteIdent(keyMap[raw])+" "+types[kinds[raw]];});
    var create=dialect==="snowflake"?"CREATE OR REPLACE TABLE ":"CREATE TABLE ";
    lines.push(create+qTable+" (\n"+defs.join(",\n")+"\n);");
  }
  if(opts.insert!==false){
    var batch=opts.multi===false?1:100;
    for(var i=0;i<records.length;i+=batch){
      var chunk=records.slice(i,i+batch);
      var values=chunk.map(function(rec){
        return "("+order.map(function(raw){return lit(Object.prototype.hasOwnProperty.call(rec,raw)?rec[raw]:null);}).join(", ")+")";
      });
      lines.push("INSERT INTO "+qTable+" ("+qCols.join(", ")+") VALUES\n"+values.join(",\n")+";");
    }
  }
  return lines.join("\n\n")+"\n";
}
