"use strict";
/* Spreadsheet formula engine for Sheet Studio. Pure code, no DOM, so it can be unit-tested in Node.
   Workbook shape: { "Sheet1": [[raw,...],...], ... } where raw is a number, string, boolean or "" and a
   string starting with "=" is a formula. Calc(wb).get(sheet,row,col) returns a number, string, boolean
   or an error object {err:"#DIV/0!"}. Rows and columns are zero based. */
(function(root){
var OFFICE=root.OFFICE=root.OFFICE||{};

function colName(c){var s="";c++;while(c>0){var m=(c-1)%26;s=String.fromCharCode(65+m)+s;c=Math.floor((c-1)/26);}return s;}
function colIndex(s){var n=0;for(var i=0;i<s.length;i++)n=n*26+(s.charCodeAt(i)-64);return n-1;}
function addr(r,c){return colName(c)+(r+1);}
function parseAddr(a){var m=/^\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(a);return m?{r:parseInt(m[2],10)-1,c:colIndex(m[1].toUpperCase())}:null;}
function err(e){return {err:e};}
function isErr(v){return v&&typeof v==="object"&&!Array.isArray(v)&&typeof v.err==="string";}

/* ------------------------------------------------------------- tokenizer */
function tokenize(src){
  var t=[],i=0,n=src.length,m;
  while(i<n){
    var ch=src[i];
    if(/\s/.test(ch)){i++;continue;}
    if(ch==='"'){var j=i+1,s="";while(j<n){if(src[j]==='"'){if(src[j+1]==='"'){s+='"';j+=2;continue;}break;}s+=src[j++];}
      if(j>=n)throw err("#VALUE!");t.push({k:"str",v:s});i=j+1;continue;}
    var rest=src.slice(i);
    if((m=/^(?:'([^']+)'|([A-Za-z_][A-Za-z0-9_.]*))!/.exec(rest))){
      var sheet=m[1]||m[2],after=rest.slice(m[0].length),r1=/^\$?[A-Za-z]{1,3}\$?\d+(?::\$?[A-Za-z]{1,3}\$?\d+)?/.exec(after);
      if(!r1)throw err("#REF!");
      t.push({k:"ref",sheet:sheet,v:r1[0]});i+=m[0].length+r1[0].length;continue;}
    if((m=/^\$?[A-Za-z]{1,3}\$?\d+(?::\$?[A-Za-z]{1,3}\$?\d+)?(?![A-Za-z0-9_(])/.exec(rest))){t.push({k:"ref",v:m[0]});i+=m[0].length;continue;}
    if((m=/^(\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(rest))){t.push({k:"num",v:parseFloat(m[0])});i+=m[0].length;continue;}
    if((m=/^[A-Za-z_][A-Za-z0-9_.]*/.exec(rest))){
      var w=m[0];i+=w.length;
      if(src[i]==="("){t.push({k:"fn",v:w.toUpperCase()});}
      else if(/^(TRUE|FALSE)$/i.test(w))t.push({k:"bool",v:w.toUpperCase()==="TRUE"});
      else t.push({k:"name",v:w});
      continue;}
    if((m=/^(<>|<=|>=|[-+*\/^&=<>%(),:])/.exec(rest))){t.push({k:"op",v:m[0]});i+=m[0].length;continue;}
    throw err("#NAME?");
  }
  return t;
}

/* ----------------------------------------------------------------- parser */
function parse(tokens){
  var p=0;
  function peek(){return tokens[p];}
  function isOp(v){var x=tokens[p];return x&&x.k==="op"&&x.v===v;}
  function expr(){return cmp();}
  function cmp(){
    var l=cat();
    while(peek()&&peek().k==="op"&&/^(=|<>|<|>|<=|>=)$/.test(peek().v)){var o=tokens[p++].v;l={t:"bin",o:o,a:l,b:cat()};}
    return l;
  }
  function cat(){var l=add();while(isOp("&")){p++;l={t:"bin",o:"&",a:l,b:add()};}return l;}
  function add(){var l=mul();while(isOp("+")||isOp("-")){var o=tokens[p++].v;l={t:"bin",o:o,a:l,b:mul()};}return l;}
  function mul(){var l=pow();while(isOp("*")||isOp("/")){var o=tokens[p++].v;l={t:"bin",o:o,a:l,b:pow()};}return l;}
  function pow(){var l=unary();while(isOp("^")){p++;l={t:"bin",o:"^",a:l,b:unary()};}return l;}
  function unary(){
    if(isOp("-")){p++;return {t:"neg",a:unary()};}
    if(isOp("+")){p++;return unary();}
    return postfix();
  }
  function postfix(){var e=primary();while(isOp("%")){p++;e={t:"pct",a:e};}return e;}
  function primary(){
    var x=tokens[p++];
    if(!x)throw err("#VALUE!");
    if(x.k==="num")return {t:"num",v:x.v};
    if(x.k==="str")return {t:"str",v:x.v};
    if(x.k==="bool")return {t:"bool",v:x.v};
    if(x.k==="ref")return {t:"ref",sheet:x.sheet,v:x.v};
    if(x.k==="name")throw err("#NAME?");
    if(x.k==="fn"){
      if(!isOp("("))throw err("#NAME?");p++;
      var args=[];
      if(!isOp(")")){
        for(;;){
          if(isOp(",")||isOp(")"))args.push({t:"blank"});else args.push(expr());
          if(isOp(",")){p++;continue;}
          break;
        }
      }
      if(!isOp(")"))throw err("#VALUE!");p++;
      return {t:"fn",n:x.v,args:args};
    }
    if(x.k==="op"&&x.v==="("){var e=expr();if(!isOp(")"))throw err("#VALUE!");p++;return e;}
    throw err("#VALUE!");
  }
  var ast=expr();
  if(p<tokens.length)throw err("#VALUE!");
  return ast;
}

/* ---------------------------------------------------------- value helpers */
function flat(a){var out=[];a.forEach(function(x){if(x&&x.range){x.vals.forEach(function(row){row.forEach(function(v){out.push(v);});});}else out.push(x);});return out;}
function toNum(v){
  if(isErr(v))throw v;
  if(v&&v.range)v=v.vals[0][0];
  if(v===""||v==null)return 0;
  if(typeof v==="boolean")return v?1:0;
  if(typeof v==="number")return v;
  var n=Number(String(v).trim());
  if(String(v).trim()===""||isNaN(n))throw err("#VALUE!");
  return n;
}
function toStr(v){
  if(isErr(v))throw v;
  if(v&&v.range)v=v.vals[0][0];
  if(v==null)return "";
  if(typeof v==="boolean")return v?"TRUE":"FALSE";
  if(typeof v==="number")return String(Math.round(v*1e12)/1e12);
  return String(v);
}
function toBool(v){
  if(isErr(v))throw v;
  if(v&&v.range)v=v.vals[0][0];
  if(typeof v==="boolean")return v;
  if(typeof v==="number")return v!==0;
  if(v===""||v==null)return false;
  var s=String(v).toUpperCase();if(s==="TRUE")return true;if(s==="FALSE")return false;
  throw err("#VALUE!");
}
function nums(args){
  var out=[];
  args.forEach(function(a){
    if(a&&a.range){a.vals.forEach(function(row){row.forEach(function(v){if(isErr(v))throw v;if(typeof v==="number")out.push(v);else if(typeof v==="boolean"){}});});}
    else out.push(toNum(a));
  });
  return out;
}
function cmpVals(a,b){
  if(isErr(a))throw a;if(isErr(b))throw b;
  var an=typeof a==="number"||typeof a==="boolean",bn=typeof b==="number"||typeof b==="boolean";
  if(a===""||a==null)a=bn?0:"";if(b===""||b==null)b=an?0:"";
  var ta=typeof a,tb=typeof b;
  if(ta===tb){if(ta==="string"){a=a.toLowerCase();b=b.toLowerCase();}return a<b?-1:a>b?1:0;}
  var rank={number:1,string:2,boolean:3};return rank[ta]<rank[tb]?-1:1;
}
function criteria(c){
  /* COUNTIF style criteria: ">5", "<=3", "<>x", "=y", "text", number */
  if(typeof c==="number"||typeof c==="boolean")return function(v){return typeof v===typeof c&&v===c||(typeof c==="number"&&typeof v==="string"&&v!==""&&Number(v)===c);};
  var s=String(c),m=/^(<>|<=|>=|=|<|>)?(.*)$/.exec(s),op=m[1]||"=",val=m[2],num=val!==""&&!isNaN(Number(val));
  var wild=/[*?]/.test(val)&&op==="="||/[*?]/.test(val)&&op==="<>";
  var re=wild?new RegExp("^"+val.replace(/[.+^${}()|[\]\\]/g,"\\$&").replace(/\*/g,".*").replace(/\?/g,".")+"$","i"):null;
  return function(v){
    if(isErr(v))return false;
    if(op==="="||op==="<>"){
      var eq;
      if(re)eq=re.test(String(v));
      else if(num)eq=(typeof v==="number"?v:(v!==""&&!isNaN(Number(v))&&typeof v!=="boolean"?Number(v):NaN))===Number(val);
      else eq=String(v).toLowerCase()===val.toLowerCase();
      return op==="="?eq:!eq;
    }
    if(num){if(typeof v!=="number")return false;var n=Number(val);return op===">"?v>n:op==="<"?v<n:op===">="?v>=n:v<=n;}
    var a=String(v).toLowerCase(),b=val.toLowerCase();return op===">"?a>b:op==="<"?a<b:op===">="?a>=b:a<=b;
  };
}
function round(n,d){var f=Math.pow(10,d);return Math.round((n+Math.sign(n)*1e-12)*f)/f;}

/* -------------------------------------------------------------- functions */
var LAZY={IF:1,IFERROR:1,AND:0,OR:0};
var F={
  SUM:function(a){return nums(a).reduce(function(x,y){return x+y;},0);},
  AVERAGE:function(a){var v=nums(a);if(!v.length)throw err("#DIV/0!");return v.reduce(function(x,y){return x+y;},0)/v.length;},
  MIN:function(a){var v=nums(a);return v.length?Math.min.apply(null,v):0;},
  MAX:function(a){var v=nums(a);return v.length?Math.max.apply(null,v):0;},
  COUNT:function(a){var c=0;flat(a).forEach(function(v){if(typeof v==="number")c++;});return c;},
  COUNTA:function(a){var c=0;flat(a).forEach(function(v){if(v!==""&&v!=null)c++;});return c;},
  COUNTBLANK:function(a){var c=0;flat(a).forEach(function(v){if(v===""||v==null)c++;});return c;},
  MEDIAN:function(a){var v=nums(a).sort(function(x,y){return x-y;});if(!v.length)throw err("#NUM!");var m=v.length>>1;return v.length%2?v[m]:(v[m-1]+v[m])/2;},
  PRODUCT:function(a){return nums(a).reduce(function(x,y){return x*y;},1);},
  ABS:function(a){return Math.abs(toNum(a[0]));},
  SQRT:function(a){var n=toNum(a[0]);if(n<0)throw err("#NUM!");return Math.sqrt(n);},
  POWER:function(a){return Math.pow(toNum(a[0]),toNum(a[1]));},
  MOD:function(a){var d=toNum(a[1]);if(d===0)throw err("#DIV/0!");var n=toNum(a[0]);return n-d*Math.floor(n/d);},
  INT:function(a){return Math.floor(toNum(a[0]));},
  ROUND:function(a){return round(toNum(a[0]),a[1]==null?0:toNum(a[1]));},
  ROUNDUP:function(a){var d=a[1]==null?0:toNum(a[1]),n=toNum(a[0]),f=Math.pow(10,d);return Math.sign(n)*Math.ceil(Math.abs(n)*f-1e-12)/f;},
  ROUNDDOWN:function(a){var d=a[1]==null?0:toNum(a[1]),n=toNum(a[0]),f=Math.pow(10,d);return Math.sign(n)*Math.floor(Math.abs(n)*f+1e-12)/f;},
  CEILING:function(a){var s=toNum(a[1]);if(s===0)return 0;return Math.ceil(toNum(a[0])/s)*s;},
  FLOOR:function(a){var s=toNum(a[1]);if(s===0)throw err("#DIV/0!");return Math.floor(toNum(a[0])/s)*s;},
  PI:function(){return Math.PI;},
  RAND:function(){return Math.random();},
  AND:function(a){return flat(a).every(toBool);},
  OR:function(a){return flat(a).some(toBool);},
  NOT:function(a){return !toBool(a[0]);},
  CONCAT:function(a){return flat(a).map(toStr).join("");},
  CONCATENATE:function(a){return flat(a).map(toStr).join("");},
  LEN:function(a){return toStr(a[0]).length;},
  UPPER:function(a){return toStr(a[0]).toUpperCase();},
  LOWER:function(a){return toStr(a[0]).toLowerCase();},
  TRIM:function(a){return toStr(a[0]).replace(/\s+/g," ").trim();},
  LEFT:function(a){return toStr(a[0]).slice(0,a[1]==null?1:toNum(a[1]));},
  RIGHT:function(a){var s=toStr(a[0]),n=a[1]==null?1:toNum(a[1]);return n?s.slice(-n):"";},
  MID:function(a){var s=toStr(a[0]),st=toNum(a[1]),n=toNum(a[2]);if(st<1)throw err("#VALUE!");return s.substr(st-1,n);},
  SUBSTITUTE:function(a){var s=toStr(a[0]),f=toStr(a[1]),t=toStr(a[2]);return f?s.split(f).join(t):s;},
  REPT:function(a){return toStr(a[0]).repeat(Math.max(0,toNum(a[1])));},
  TEXT:function(a){var f0=toStr(a[1]);if(OFFICE.formatValue&&f0){var raw0=a[0]&&a[0].range?a[0].vals[0][0]:a[0],fv=null;try{fv=OFFICE.formatValue(typeof raw0==="number"?raw0:(typeof raw0==="string"&&raw0!==""&&isFinite(Number(raw0))?Number(raw0):raw0),f0);}catch(e){}if(fv)return fv.t;}var n=toNum(a[0]),f=f0,m=/^(.*?)(0+)(?:\.(0+))?(%?)$/.exec(f);if(!m)return toStr(a[0]);var dec=m[3]?m[3].length:0,pct=m[4]==="%";var v=pct?n*100:n;return m[1]+v.toFixed(dec)+(pct?"%":"");},
  VALUE:function(a){return toNum(a[0]);},
  TODAY:function(){var d=new Date();return Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(1899,11,30))/864e5);},
  NOW:function(){return (Date.now()/864e5)+25569;},
  SUMIF:function(a){
    var rng=a[0],test=criteria(a[1].range?a[1].vals[0][0]:a[1]),sum=a[2]||a[0],r=flat([rng]),s=flat([sum]),t=0;
    r.forEach(function(v,i){if(test(v)&&typeof s[i]==="number")t+=s[i];});return t;},
  COUNTIF:function(a){var test=criteria(a[1].range?a[1].vals[0][0]:a[1]),c=0;flat([a[0]]).forEach(function(v){if(test(v))c++;});return c;},
  AVERAGEIF:function(a){
    var test=criteria(a[1].range?a[1].vals[0][0]:a[1]),r=flat([a[0]]),s=flat([a[2]||a[0]]),t=0,c=0;
    r.forEach(function(v,i){if(test(v)&&typeof s[i]==="number"){t+=s[i];c++;}});if(!c)throw err("#DIV/0!");return t/c;},
  VLOOKUP:function(a){
    var key=a[0].range?a[0].vals[0][0]:a[0],tbl=a[1].vals,col=toNum(a[2]),approx=a[3]==null?true:toBool(a[3]);
    if(col<1||col>(tbl[0]||[]).length)throw err("#REF!");
    if(!approx){for(var i=0;i<tbl.length;i++)if(cmpVals(tbl[i][0],key)===0)return tbl[i][col-1];throw err("#N/A");}
    var hit=-1;for(var j=0;j<tbl.length;j++){if(cmpVals(tbl[j][0],key)<=0)hit=j;else break;}
    if(hit<0)throw err("#N/A");return tbl[hit][col-1];},
  INDEX:function(a){var t=a[0].vals,r=toNum(a[1]),c=a[2]==null?1:toNum(a[2]);if(r<1||r>t.length||c<1||c>t[0].length)throw err("#REF!");return t[r-1][c-1];},
  MATCH:function(a){
    var key=a[0].range?a[0].vals[0][0]:a[0],v=flat([a[1]]),t=a[2]==null?1:toNum(a[2]);
    if(t===0){for(var i=0;i<v.length;i++)if(cmpVals(v[i],key)===0)return i+1;throw err("#N/A");}
    var hit=-1;for(var j=0;j<v.length;j++){var c=cmpVals(v[j],key);if(t>0?c<=0:c>=0)hit=j;else break;}
    if(hit<0)throw err("#N/A");return hit+1;},
  ROWS:function(a){return a[0].range?a[0].vals.length:1;},
  COLUMNS:function(a){return a[0].range?a[0].vals[0].length:1;},
  ISNUMBER:function(a){var v=a[0].range?a[0].vals[0][0]:a[0];return typeof v==="number";},
  ISBLANK:function(a){var v=a[0].range?a[0].vals[0][0]:a[0];return v===""||v==null;},
  ISTEXT:function(a){var v=a[0].range?a[0].vals[0][0]:a[0];return typeof v==="string"&&v!=="";}
};
OFFICE.formulaFunctions=Object.keys(F).concat(["IF","IFERROR"]).sort();

/* ------------------------------------------------------------------- Calc */
function Calc(wb){
  this.wb=wb;this.cache={};this.stack={};
}
Calc.prototype.invalidate=function(){this.cache={};};
Calc.prototype.sheetNames=function(){return Object.keys(this.wb);};
Calc.prototype.raw=function(sheet,r,c){var s=this.wb[sheet];if(!s)return undefined;var row=s[r];if(!row)return "";var v=row[c];return v==null?"":v;};
Calc.prototype.get=function(sheet,r,c){
  var raw=this.raw(sheet,r,c);
  if(typeof raw!=="string"||raw.charAt(0)!=="="||raw.length<2)return raw;
  var key=sheet+"\u0001"+r+"\u0001"+c;
  if(Object.prototype.hasOwnProperty.call(this.cache,key))return this.cache[key];
  if(this.stack[key])return err("#CIRC!");
  this.stack[key]=1;var out;
  try{out=this.evalFormula(raw.slice(1),sheet);if(out&&out.range)out=out.vals[0][0];}
  catch(e){out=isErr(e)?e:err("#VALUE!");}
  delete this.stack[key];this.cache[key]=out;return out;
};
Calc.prototype.evalFormula=function(src,sheet){
  var ast=parse(tokenize(src));return this.ev(ast,sheet);
};
Calc.prototype.refVal=function(node,sheet){
  var sh=node.sheet||sheet;if(!this.wb[sh])throw err("#REF!");
  var parts=node.v.split(":"),a=parseAddr(parts[0]);if(!a)throw err("#REF!");
  if(parts.length===1){var v=this.get(sh,a.r,a.c);if(isErr(v))throw v;return v;}
  var b=parseAddr(parts[1]);if(!b)throw err("#REF!");
  var r1=Math.min(a.r,b.r),r2=Math.max(a.r,b.r),c1=Math.min(a.c,b.c),c2=Math.max(a.c,b.c),vals=[];
  if((r2-r1+1)*(c2-c1+1)>1000000)throw err("#REF!");
  for(var r=r1;r<=r2;r++){var row=[];for(var c=c1;c<=c2;c++)row.push(this.get(sh,r,c));vals.push(row);}
  return {range:true,vals:vals};
};
Calc.prototype.ev=function(n,sheet){
  var self=this;
  switch(n.t){
    case "num":case "str":case "bool":return n.v;
    case "blank":return null;
    case "ref":return this.refVal(n,sheet);
    case "neg":return -toNum(this.ev(n.a,sheet));
    case "pct":return toNum(this.ev(n.a,sheet))/100;
    case "bin":{
      var a=this.ev(n.a,sheet),b=this.ev(n.b,sheet);
      switch(n.o){
        case "+":return toNum(a)+toNum(b);
        case "-":return toNum(a)-toNum(b);
        case "*":return toNum(a)*toNum(b);
        case "/":{var d=toNum(b);if(d===0)throw err("#DIV/0!");return toNum(a)/d;}
        case "^":return Math.pow(toNum(a),toNum(b));
        case "&":return toStr(a)+toStr(b);
        default:{
          var x=a&&a.range?a.vals[0][0]:a,y=b&&b.range?b.vals[0][0]:b,c=cmpVals(x,y);
          return n.o==="="?c===0:n.o==="<>"?c!==0:n.o==="<"?c<0:n.o===">"?c>0:n.o==="<="?c<=0:c>=0;
        }
      }
    }
    case "fn":{
      if(n.n==="IF"){
        if(n.args.length<2)throw err("#VALUE!");
        var cnd=toBool(this.ev(n.args[0],sheet));
        var br=cnd?n.args[1]:n.args[2];
        if(!br)return cnd;if(br.t==="blank")return cnd?0:false;
        return this.ev(br,sheet);
      }
      if(n.n==="IFERROR"){
        try{var v=this.ev(n.args[0],sheet);if(isErr(v))throw v;return v;}
        catch(e){if(isErr(e))return n.args[1]?this.ev(n.args[1],sheet):"";throw e;}
      }
      var fn=F[n.n];if(!fn)throw err("#NAME?");
      var args=n.args.map(function(x){var v=self.ev(x,sheet);return v;});
      args=args.map(function(v){return v;});
      var res=fn(args);
      if(typeof res==="number"&&!isFinite(res))throw err("#NUM!");
      return res;
    }
  }
  throw err("#VALUE!");
};

/* Shift relative references when a formula is copied or filled by (dr,dc). */
function shiftFormula(f,dr,dc){
  return f.replace(/("[^"]*")|((?:'[^']+'|[A-Za-z_][A-Za-z0-9_.]*)!)?(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?![A-Za-z0-9_(])/g,function(m,str,sh,ca,cl,ra,rw){
    if(str)return str;
    var c=colIndex(cl.toUpperCase()),r=parseInt(rw,10)-1;
    if(!ca)c+=dc;if(!ra)r+=dr;
    if(c<0||r<0)return "#REF!";
    return (sh||"")+ca+colName(c)+ra+(r+1);
  });
}

/* Display text for a computed value. */
function show(v){
  if(isErr(v))return v.err;
  if(v==null||v==="")return "";
  if(typeof v==="boolean")return v?"TRUE":"FALSE";
  if(typeof v==="number"){if(!isFinite(v))return "#NUM!";var s=String(Math.round(v*1e10)/1e10);return s;}
  return String(v);
}
/* Typed value from text the user entered. */
function fromInput(s){
  if(typeof s!=="string")return s;
  var t=s.trim();
  if(t==="")return "";
  if(t.charAt(0)==="=")return t;
  if(/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)&&t.replace(/^[-+]/,"").replace(/^0+(?=\d)/,"").length<16&&!/^0\d/.test(t.replace(/^[-+]/,"")))return Number(t);
  if(/^(true|false)$/i.test(t))return t.toUpperCase()==="TRUE";
  return s;
}

OFFICE.Calc=Calc;OFFICE.colName=colName;OFFICE.colIndex=colIndex;OFFICE.addr=addr;OFFICE.parseAddr=parseAddr;
OFFICE.shiftFormula=shiftFormula;OFFICE.showValue=show;OFFICE.fromInput=fromInput;OFFICE.isErr=isErr;
if(typeof module!=="undefined"&&module.exports)module.exports=OFFICE;
})(typeof window!=="undefined"?window:globalThis);
