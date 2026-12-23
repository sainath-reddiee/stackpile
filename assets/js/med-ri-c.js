"use strict";
/* Medical Coding: revenue integrity tools, part C (all browser-only, nothing uploaded, no file rows stored).
   med-multisheet-lookup, med-charge-capture-audit, med-modifier-check, med-em-level-helper, med-drg-weight-calc,
   med-rev-worklist, med-query-templates, med-code-list-cleaner.
   No clinical or payer reference data is bundled: edit tables, fee schedules, weights and thresholds are supplied by the
   user at run time and kept in memory only. Pure logic lives on OFFICE.medric so it can be unit tested in Node. */
(function(root){
var OFFICE=root.OFFICE=root.OFFICE||{};
var MS=OFFICE.medric={};

/* ------------------------------------------------------------------ helpers */
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function str(v){return v==null?"":String(v);}
function r2(x){return Math.round((x+(x>=0?1e-9:-1e-9))*100)/100;}
MS.r2=r2;
function num(s){
  if(typeof s==="number")return isFinite(s)?s:null;
  var t=str(s).trim();if(!t)return null;
  var neg=false;
  if(/^\(.*\)$/.test(t)){neg=true;t=t.slice(1,-1);}
  if(/-$/.test(t)){neg=true;t=t.slice(0,-1);}
  t=t.replace(/[$,\s]/g,"");
  if(!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(t))return null;
  var v=parseFloat(t);return neg?-v:v;
}
MS.num=num;
function money(v){
  if(v==null||!isFinite(v))return "";
  var s=Math.abs(v).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  return (v<0?"-$":"$")+s;
}
MS.money=money;
function colName(i){var s="";i++;while(i>0){var m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26);}return s;}

/* ---- CSV ---- */
MS.detectDelim=function(text){
  var line="",i=0,q=false,c;
  text=str(text);
  for(;i<text.length;i++){c=text[i];if(c==='"')q=!q;if(!q&&(c==="\n"||c==="\r")){if(line.trim())break;line="";continue;}line+=c;}
  var best=",",bn=0;
  [",","\t",";","|"].forEach(function(d){
    var n=0,qq=false;
    for(var k=0;k<line.length;k++){var ch=line[k];if(ch==='"')qq=!qq;else if(!qq&&ch===d)n++;}
    if(n>bn){bn=n;best=d;}
  });
  return best;
};
/* keepBlank keeps empty lines so spreadsheet row numbers stay true */
MS.parseCSV=function(text,delim,keepBlank){
  text=str(text).replace(/^\uFEFF/,"");
  if(!delim)delim=MS.detectDelim(text);
  var rows=[],row=[],cell="",q=false,i=0,n=text.length,c;
  function endRow(){
    row.push(cell);cell="";
    if(keepBlank||row.some(function(x){return str(x).trim()!=="";}))rows.push(row);
    row=[];
  }
  for(;i<n;i++){
    c=text[i];
    if(q){
      if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else q=false;}
      else cell+=c;
    }else if(c==='"'&&cell===""){q=true;}
    else if(c===delim){row.push(cell);cell="";}
    else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;endRow();}
    else cell+=c;
  }
  if(cell!==""||row.length)endRow();
  return rows;
};
function csvCell(v){
  if(v==null)return "";
  if(typeof v==="number")return isFinite(v)?String(v):"";
  var s=String(v);
  if(/^[=+\-@\t\r]/.test(s)&&num(s)===null)s="'"+s;
  if(/[",\r\n]/.test(s))s='"'+s.replace(/"/g,'""')+'"';
  return s;
}
MS.toCSV=function(rows){return rows.map(function(r){return r.map(csvCell).join(",");}).join("\r\n")+"\r\n";};
function trimRow(r){var n=r.length;while(n>0&&str(r[n-1]).trim()==="")n--;return n===r.length?r:r.slice(0,n);}

/* ---- dates (UTC midnight ms) ---- */
var MONTHS=["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
function utc(y,m,d){
  if(y<1900||y>2200)return null;
  var t=Date.UTC(y,m-1,d),o=new Date(t);
  return(o.getUTCFullYear()===y&&o.getUTCMonth()===m-1&&o.getUTCDate()===d)?t:null;
}
MS.parseDate=function(s){
  if(s==null)return null;
  if(typeof s==="number")return isFinite(s)?s:null;
  var t=str(s).trim(),m;
  if(!t)return null;
  if((m=/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})(?:[T\s].*)?$/.exec(t)))return utc(+m[1],+m[2],+m[3]);
  if((m=/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4}|\d{2})(?:\s.*)?$/.exec(t))){var y=+m[3];if(m[3].length===2)y+=y<=69?2000:1900;return utc(y,+m[1],+m[2]);}
  if((m=/^(\d{4})(\d{2})(\d{2})$/.exec(t)))return utc(+m[1],+m[2],+m[3]);
  if((m=/^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})$/.exec(t))){var mi=MONTHS.indexOf(m[1].slice(0,3).toLowerCase());if(mi>=0)return utc(+m[3],mi+1,+m[2]);}
  if((m=/^(\d{1,2})[-\s]([A-Za-z]{3,9})[-\s,]+(\d{4})$/.exec(t))){var mj=MONTHS.indexOf(m[2].slice(0,3).toLowerCase());if(mj>=0)return utc(+m[3],mj+1,+m[1]);}
  return null;
};
MS.fmtDate=function(ms){if(ms==null)return "";var d=new Date(ms);return d.getUTCFullYear()+"-"+("0"+(d.getUTCMonth()+1)).slice(-2)+"-"+("0"+d.getUTCDate()).slice(-2);};
MS.daysBetween=function(a,b){return Math.round((b-a)/864e5);};
function todayMs(){var d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());}
MS.today=todayMs;

/* ------------------------------------------------------------------ code normalisation and detection */
/* Key used to compare codes from different files: upper case, no spaces, ICD dots removed (E11.9 = E119),
   leading zeros removed from all-digit codes (0123 = 123), trailing .0 removed (99213.0 = 99213). */
function nk(s){
  var t=str(s).trim().toUpperCase().replace(/^'+/,"").replace(/\s+/g,"");
  if(!t)return "";
  if(/^[A-Z]/.test(t))return t.replace(/\./g,"");
  if(/^\d+(\.0+)?$/.test(t)){t=t.replace(/\.0+$/,"").replace(/^0+(?=\d)/,"");return t;}
  return t;
}
MS.nk=nk;
function codeType(v){
  var t=str(v).trim().toUpperCase().replace(/^'+/,"");
  if(!t||t.length>14)return "";
  var m=/^([A-Z0-9.]{4,})((?:-[A-Z0-9]{2})+)$/.exec(t);
  if(m)t=m[1];
  if(/^\d{5}$/.test(t)||/^\d{4}[FTU]$/.test(t))return "CPT";
  /* Letter + 4 digits (E1165, J1100) fits both a no-decimal ICD-10-CM code and HCPCS Level II.
     Format alone cannot tell them apart, so never assert HCPCS: letters HCPCS does not use
     (D,F,I,N,O,W,X,Y,Z) are ICD-10-CM, the rest are reported as ambiguous. */
  if(/^[A-Z]\d{4}$/.test(t))return "ABCEGHJKLMPQRSTUV".indexOf(t[0])>=0?"ICD/HCPCS":"ICD10";
  if(/^[A-TV-Z]\d[0-9A-Z](\.[0-9A-Z]{1,4}|[0-9A-Z]{1,4})?$/.test(t))return "ICD10";
  if(/^\d{4}$/.test(t))return "REV";
  if(/^\d{3}$/.test(t))return "NUM3";
  return "";
}
MS.codeType=codeType;
/* one cell -> {key, mods} or null. A trailing -XX modifier (99213-25) is split off. */
MS.parseCell=function(v){
  var t=str(v).trim().toUpperCase().replace(/^'+/,""),mods=[],m;
  if(!t||t.length>24)return null;
  m=/^([A-Z0-9.]{4,})((?:-[A-Z0-9]{2})+)$/.exec(t);
  if(m){t=m[1];mods=m[2].slice(1).split("-");}
  if(!/^[A-Z0-9.]+$/.test(t))return null;
  var key=nk(t);
  if(!key||key.length>12)return null;
  return{key:key,mods:mods};
};
var NUMRE=/^[-+$(]?[\d.,]+\)?%?$/;
function hdrHint(h){
  h=str(h);
  if(/desc|name|title/i.test(h))return -1;
  if(/code/i.test(h))return 1;
  if(/price|charge|amount|fee|rate|unit|qty|quantity|weight|\blos\b|rvu|mue|\$|total|cost|date|dept|department|indicator|status|note|comment/i.test(h))return -1;
  if(/cpt|hcpcs|icd|drg|\brev|proc|\bdx\b|diag|^col(umn)?\s*[12]\b|item|service/i.test(h))return 1;
  return 0;
}
/* Work out the header row, data start and code column(s) of one sheet of raw rows (arrays of cells). */
MS.detectSheet=function(rows,forceHeader){
  var maxc=0,i,c;
  for(i=0;i<rows.length;i++)if(rows[i].length>maxc)maxc=rows[i].length;
  var hi=-1,first=-1,lim=Math.min(rows.length,20);
  for(i=0;i<lim;i++){
    var r=rows[i],ne=0,text=0,codes=0;
    for(c=0;c<r.length;c++){var s=str(r[c]).trim();if(!s)continue;ne++;if(codeType(s))codes++;else if(!NUMRE.test(s))text++;}
    if(!ne)continue;
    if(first<0)first=i;
    if(codes===0&&text>=Math.ceil(ne*0.6)&&(ne>=2||maxc<=1)){hi=i;break;}
    if(codes>0)break;
  }
  if(forceHeader===false)hi=-1;
  if(forceHeader===true&&hi<0)hi=first<0?0:first;
  var headers=[],ds;
  if(hi>=0){for(c=0;c<maxc;c++)headers.push(str(rows[hi][c]).trim()||("Column "+colName(c)));ds=hi+1;}
  else{for(c=0;c<maxc;c++)headers.push("Column "+colName(c));ds=first<0?rows.length:first;if(forceHeader===false)ds=first<0?rows.length:first;}
  var info=[],modCol=-1;
  var end=Math.min(rows.length,ds+1000);
  for(c=0;c<maxc;c++){
    var ne2=0,w=0,types={};
    for(i=ds;i<end;i++){
      var v=str(rows[i][c]).trim();if(!v)continue;ne2++;
      var t=codeType(v);if(t){w+=(t==="REV"||t==="NUM3")?0.7:1;types[t]=(types[t]||0)+1;}
    }
    var frac=ne2?w/ne2:0,hint=hdrHint(headers[c]);
    var dom="",mx=0;for(var k in types)if(types[k]>mx){mx=types[k];dom=k;}
    info.push({c:c,name:headers[c],nonEmpty:ne2,frac:frac,hint:hint,score:ne2?frac+(hint>0?0.3:0)-(hint<0?0.6:0):-1,type:dom});
    if(modCol<0&&/^mod(ifier)?s?\s*\d?$/i.test(headers[c]))modCol=c;
  }
  if(modCol>=0){
    var mt=0,mok=0;
    for(i=ds;i<end;i++){var mv=str(rows[i][modCol]).trim();if(!mv)continue;mt++;if(/^[A-Za-z0-9]{2}(?:[-,\s]+[A-Za-z0-9]{2})*$/.test(mv))mok++;}
    if(mt&&mok/mt<0.8)modCol=-1;
  }
  var best=-1;
  info.forEach(function(x,idx){if(x.c!==modCol&&x.frac>=0.5&&x.score>=0.5&&(best<0||x.score>info[best].score))best=idx;});
  var cc=[];
  if(best>=0){
    cc.push(best);
    info.forEach(function(x,idx){if(idx!==best&&idx!==modCol&&x.frac>=0.69&&x.hint>0&&x.score>=0.9)cc.push(idx);});
    cc.sort(function(a,b){return a-b;});
  }
  return{headers:headers,dataStart:ds,hdrIdx:hi,maxc:maxc,info:info,codeCols:cc,modCol:modCol,nRows:Math.max(0,rows.length-ds)};
};

/* ------------------------------------------------------------------ multi-sheet index */
function normText(s){return str(s).toLowerCase().replace(/[^a-z0-9]+/g," ").trim();}
function natCmp(a,b){
  var na=/^\d+$/.test(a),nb=/^\d+$/.test(b);
  if(na&&nb)return(+a)-(+b)||(a<b?-1:a>b?1:0);
  if(na)return -1;if(nb)return 1;
  return a<b?-1:a>b?1:0;
}
function inRange(k,lo,hi){
  if(/^\d+$/.test(lo)&&/^\d+$/.test(hi)){if(!/^\d+$/.test(k))return false;var a=+k;return a>=+lo&&a<=+hi;}
  return k>=lo&&(k<=hi||k.indexOf(hi)===0);
}
function wildRe(pat){
  var p=pat.replace(/^0+(?=\d)/,"");
  return new RegExp("^"+p.replace(/[.+^${}()|[\]\\]/g,"\\$&").replace(/\*/g,".*").replace(/\?/g,".")+"$");
}
var MODRE=/^[A-Z0-9]{2}$/;
/* Turn pasted text into query items: codes, ranges (99213-99215, E11.0-E11.9), wildcards (E11*), modifiers (99213-25). */
MS.parseQuery=function(text){
  var out=[],seen={};
  String(text||"").split(/[\n\r,;\t]+/).forEach(function(p){
    p=p.trim();if(!p)return;
    p=p.replace(/\s*(?:\.\.|\bto\b)\s*/gi,"-").replace(/\s*-\s*/g,"-");
    p.split(/\s+/).forEach(function(tok){
      var t=tok.toUpperCase().replace(/^["']+|["']+$/g,"");if(!t)return;
      var it,parts;
      if(/[*?]/.test(t)){it={kind:"wild",raw:tok,pat:t.replace(/[.\s]/g,""),mods:[]};}
      else{
        parts=t.split("-");
        if(parts.length>1){
          var rest=parts.slice(1),base=parts[0].replace(/\./g,"");
          if(base.length>=4&&rest.every(function(x){return MODRE.test(x);}))it={kind:"code",raw:tok,key:nk(parts[0]),mods:rest};
          else if(parts.length===2&&parts[0]&&parts[1]){var lo=nk(parts[0]),hi=nk(parts[1]);
            if((/^\d+$/.test(lo)&&/^\d+$/.test(hi)&&+lo>+hi)||(!/^\d+$/.test(lo)&&lo>hi))it={kind:"bad",raw:tok,mods:[],note:"Reversed range: "+tok+" ends before it starts. Swap the two codes."};
            else it={kind:"range",raw:tok,lo:lo,hi:hi,mods:[]};}
          else it={kind:"bad",raw:tok,mods:[]};
        }else{var k=nk(t);it=k?{kind:"code",raw:tok,key:k,mods:[]}:{kind:"bad",raw:tok,mods:[]};}
      }
      var sig=it.kind+"|"+(it.key||it.pat||it.lo+"~"+it.hi||it.raw)+"|"+it.mods.join("-");
      if(seen[sig]){seen[sig].dup++;return;}
      it.dup=0;seen[sig]=it;out.push(it);
    });
  });
  return out;
};

function editDist1(a,b){
  if(a===b)return true;
  var la=a.length,lb=b.length;
  if(Math.abs(la-lb)>1)return false;
  var i=0,j=0,diff=0;
  while(i<la&&j<lb){
    if(a[i]===b[j]){i++;j++;continue;}
    if(++diff>1)return false;
    if(la===lb){i++;j++;}else if(la>lb)i++;else j++;
  }
  return diff+(la-i)+(lb-j)<=1;
}
var DESC_RE=/desc|name|title|narrative/i,AMT_RE=/price|charge|fee|rate|amount|allowed|cost|reimb|payment|mue|weight|rvu|gmlos|amlos/i;

MS.newStore=function(){
  var S={sheets:[],index:new Map(),seq:0,keys:null};
  function label(sh){return sh.file+(sh.name?" / "+sh.name:"");}
  function applyDetect(sh,force){
    var d=MS.detectSheet(sh.rows,force);
    sh.det=d;sh.headers=d.headers;sh.dataStart=d.dataStart;sh.hasHeader=d.hdrIdx>=0;sh.modCol=d.modCol;
    sh.codeCols=d.codeCols.slice();sh.auto=true;sh._cc=null;sh._dl=null;sh.descCol=undefined;
  }
  S.addSheet=function(o){
    var rows=(o.rows||[]).map(trimRow);
    var sh={id:++S.seq,file:o.file||"file",name:o.name||"",rows:rows,firstRowNo:o.firstRowNo||1,active:true};
    sh.label=label(sh);
    applyDetect(sh);
    S.sheets.push(sh);
    return sh;
  };
  S.removeFile=function(file){S.sheets=S.sheets.filter(function(s){return s.file!==file;});};
  S.clear=function(){S.sheets=[];S.index=new Map();S.keys=null;};
  S.setHeader=function(sh,flag){applyDetect(sh,!!flag);S.reindex();};
  S.setCodeCols=function(sh,cols){sh.codeCols=cols.slice().sort(function(a,b){return a-b;});sh.auto=false;S.reindex();};
  S.allCodeLikeCols=function(sh){return sh.det.info.filter(function(x){return x.frac>=0.5&&x.c!==sh.modCol;}).map(function(x){return x.c;});};
  S.reindex=function(){
    var m=new Map();
    S.sheets.forEach(function(sh,si){
      sh._cc=null;sh._dl=null;
      if(!sh.active||!sh.codeCols.length)return;
      for(var r=sh.dataStart;r<sh.rows.length;r++){
        var row=sh.rows[r],seen=null;
        for(var ci=0;ci<sh.codeCols.length;ci++){
          var c=sh.codeCols[ci],v=row[c];
          if(v===""||v==null)continue;
          var pc=MS.parseCell(v);if(!pc)continue;
          if(seen&&seen[pc.key])continue;
          (seen=seen||{})[pc.key]=1;
          var mod=pc.mods.length?pc.mods.join("-"):(sh.modCol>=0?nk(row[sh.modCol]):"");
          var arr=m.get(pc.key);if(!arr){arr=[];m.set(pc.key,arr);}
          arr.push([si,r,c,mod]);
        }
      }
    });
    S.index=m;S.keys=null;
  };
  S.stats=function(){
    var rows=0,act=0;S.sheets.forEach(function(sh){rows+=sh.nData=Math.max(0,sh.rows.length-sh.dataStart);if(sh.active&&sh.codeCols.length)act++;});
    return{sheets:S.sheets.length,active:act,rows:rows,codes:S.index.size};
  };
  function allKeys(){if(!S.keys)S.keys=Array.from(S.index.keys());return S.keys;}
  function concepts(sh){
    if(sh._cc)return sh._cc;
    var cc=[];
    sh.headers.forEach(function(h,i){
      if(sh.codeCols.indexOf(i)>=0||i===sh.modCol)return;
      var kind=DESC_RE.test(h)?"description":AMT_RE.test(h)?"amount":"";
      if(kind)cc.push({c:i,h:h,kind:kind,nh:normText(h)});
    });
    return sh._cc=cc;
  }
  function normVal(kind,v){
    if(kind==="amount"){var n=num(v);if(n!=null)return "#"+(Math.round(n*100)/100).toFixed(2);}
    return normText(v);
  }
  function clusterDiffers(kind,vals){
    var reps=[];
    vals.forEach(function(v){
      var n=normVal(kind,v.value),hit=false;
      for(var i=0;i<reps.length;i++){
        var r=reps[i];
        if(r===n||(kind==="description"&&n&&r&&(r.indexOf(n)===0||n.indexOf(r)===0))){hit=true;break;}
      }
      if(!hit)reps.push(n);
    });
    return reps.length>1;
  }
  function disagree(matches,opt){
    var groups={},order=[];
    function add(key,kind,header,m,h,v){
      var g=groups[key];if(!g){g=groups[key]={kind:kind,header:header,mod:m.mod,values:[]};order.push(key);}
      g.values.push({label:m.label,row:m.row,value:v,header:h});
    }
    matches.forEach(function(m){
      var sh=S.sheets[m.si],cc=concepts(sh),gotDesc=false,gotAmt=false;
      cc.forEach(function(c){
        var v=str(sh.rows[m.ri][c.c]).trim();if(v==="")return;
        if(c.kind==="description"){if(gotDesc)return;gotDesc=true;add("d|"+m.mod,"description","Description",m,c.h,v);}
        else{
          add("a|"+c.nh+"|"+m.mod,"amount",c.h,m,c.h,v);
          if(opt&&opt.crossAmount&&!gotAmt){gotAmt=true;add("x|"+m.mod,"amount","Amount (any column)",m,c.h,v);}
        }
      });
    });
    var out=[];
    order.forEach(function(k){var g=groups[k];if(g.values.length>1&&clusterDiffers(g.kind,g.values))out.push(g);});
    return out;
  }
  S.group=function(key,mods,opt){
    var ent=S.index.get(key)||[],matches=[],hitSheets={};
    ent.forEach(function(e){
      var sh=S.sheets[e[0]],row=sh.rows[e[1]];
      hitSheets[e[0]]=1;
      var fields=[];
      sh.headers.forEach(function(h,i){var v=str(row[i]);if(v.trim()!=="")fields.push({h:h,v:v});});
      var note="";
      if(mods&&mods.length){
        var q=mods.join("-");
        note=e[3]===q?"modifier "+q+" matches":e[3]?"row has modifier "+e[3]:"row has no modifier";
      }
      matches.push({si:e[0],ri:e[1],col:e[2],file:sh.file,sheet:sh.name,label:sh.label,row:sh.firstRowNo+e[1],mod:e[3],modNote:note,codeValue:str(row[e[2]]),fields:fields});
    });
    if(mods&&mods.length)matches.sort(function(a,b){return(a.modNote.indexOf("matches")>0?0:1)-(b.modNote.indexOf("matches")>0?0:1)||a.si-b.si||a.ri-b.ri;});
    var missing=[];
    S.sheets.forEach(function(sh,si){if(sh.active&&sh.codeCols.length&&!hitSheets[si])missing.push(sh.label);});
    var g={key:key,matches:matches,found:matches.length>0,missingFrom:matches.length?missing:[],disagreements:matches.length>1?disagree(matches,opt):[]};
    return g;
  };
  S.lookup=function(text,opt){
    opt=opt||{};
    var cap=opt.cap||500,items=MS.parseQuery(text),res={items:items,notFound:[],stats:{queries:items.length,found:0,notFound:0,disagree:0,gaps:0}};
    items.forEach(function(it){
      var keys=[];
      if(it.kind==="code")keys=[it.key];
      else if(it.kind==="wild"){var re=wildRe(it.pat);keys=allKeys().filter(function(k){return re.test(k);}).sort(natCmp);}
      else if(it.kind==="range"){keys=allKeys().filter(function(k){return inRange(k,it.lo,it.hi);}).sort(natCmp);}
      it.total=keys.length;it.truncated=keys.length>cap;
      it.groups=keys.slice(0,cap).map(function(k){return S.group(k,it.mods,opt);});
      it.found=it.groups.some(function(g){return g.found;});
      if(it.found)res.stats.found++;else{res.stats.notFound++;res.notFound.push(it.raw);}
      it.groups.forEach(function(g){if(g.disagreements.length)res.stats.disagree++;if(g.missingFrom.length)res.stats.gaps++;});
    });
    return res;
  };
  S.fuzzy=function(q,opt){
    opt=opt||{};
    var toks=normText(q).split(" ").filter(function(t){return t.length>=2;});
    if(!toks.length)return[];
    var need=Math.max(1,Math.ceil(toks.length*0.6)),out=[];
    S.sheets.forEach(function(sh,si){
      if(!sh.active)return;
      var dc=sh.descCol;
      if(dc===undefined){
        dc=-1;
        var cc=concepts(sh).filter(function(x){return x.kind==="description";});
        if(cc.length)dc=cc[0].c;
        else{
          var bestLen=0;
          for(var c=0;c<sh.headers.length;c++){
            if(sh.codeCols.indexOf(c)>=0||c===sh.modCol)continue;
            var tot=0,n=0;for(var r=sh.dataStart;r<Math.min(sh.rows.length,sh.dataStart+200);r++){var v=str(sh.rows[r][c]);if(v&&num(v)==null){tot+=v.length;n++;}}
            if(n>=3&&tot/n>bestLen&&tot/n>=8){bestLen=tot/n;dc=c;}
          }
        }
        sh.descCol=dc;
      }
      if(dc<0)return;
      if(!sh._dl){sh._dl=new Array(sh.rows.length);}
      for(var r2_=sh.dataStart;r2_<sh.rows.length;r2_++){
        var raw=sh.rows[r2_][dc];if(raw==null||raw==="")continue;
        var lc=sh._dl[r2_];if(lc===undefined)lc=sh._dl[r2_]=str(raw).toLowerCase();
        var words=null,sc=0,hit=0;
        for(var ti=0;ti<toks.length;ti++){
          var t=toks[ti],best=0;
          if(lc.indexOf(t)<0&&t.length<5){
            if(lc.replace(/[^a-z0-9]/g,"").indexOf(t)>=0){sc+=0.6;hit++;}
            continue;
          }
          words=words||lc.split(/[^a-z0-9]+/);
          for(var wi=0;wi<words.length;wi++){
            var wd=words[wi];
            if(wd===t){best=1;break;}
            if(t.length>=3&&wd.indexOf(t)===0&&best<0.85)best=0.85;
            else if(t.length>=5&&best<0.5&&editDist1(wd,t))best=0.5;
          }
          if(!best&&lc.indexOf(t)>=0)best=0.6;
          if(best){sc+=best;hit++;}
        }
        if(hit<need)continue;
        var score=sc/toks.length;
        if(score<0.5)continue;
        var cv="";for(var k2=0;k2<sh.codeCols.length&&!cv;k2++)cv=str(sh.rows[r2_][sh.codeCols[k2]]);
        out.push({score:score,label:sh.label,si:si,row:sh.firstRowNo+r2_,code:cv,desc:str(raw),len:lc.length});
      }
    });
    out.sort(function(a,b){return b.score-a.score||a.len-b.len||a.si-b.si||a.row-b.row;});
    var seenF={},ded=[];out.forEach(function(x){var k=x.si+"|"+nk(x.code);if(x.code&&seenF[k])return;seenF[k]=1;ded.push(x);});
    return ded.slice(0,opt.max||200);
  };
  return S;
};
/* flatten a lookup result into CSV rows: one row per match, plus rows for not found codes */
MS.lookupRows=function(res,store){
  var rows=[["Query","Normalised code","Status","File","Sheet","Row","Row modifier","Description","Amount","All columns","Disagreements","Missing from"]];
  function dtext(g){return g.disagreements.map(function(d){return d.header+(d.mod?" (mod "+d.mod+")":"")+": "+d.values.map(function(v){return v.label+" row "+v.row+"="+v.value;}).join(" | ");}).join(" ## ");}
  res.items.forEach(function(it){
    if(!it.groups.length||!it.found&&it.kind==="code"&&it.groups.length===1){rows.push([it.raw,it.groups.length?it.groups[0].key:"","NOT FOUND","","","","","","","","",""]);return;}
    if(!it.found){rows.push([it.raw,"","NOT FOUND","","","","","","","","",""]);return;}
    it.groups.forEach(function(g){
      if(!g.found)return;
      var dt=dtext(g),mf=g.missingFrom.join("; ");
      g.matches.forEach(function(m){
        var sh=store.sheets[m.si],desc="",amt="";
        sh.headers.forEach(function(h,i){
          if(sh.codeCols.indexOf(i)>=0||i===sh.modCol)return;
          var v=str(sh.rows[m.ri][i]);if(v==="")return;
          if(!desc&&DESC_RE.test(h))desc=v;else if(!amt&&AMT_RE.test(h)&&!DESC_RE.test(h))amt=v;
        });
        rows.push([it.raw,g.key,"FOUND",m.file,m.sheet,m.row,m.mod,desc,amt,m.fields.map(function(f){return f.h+": "+f.v;}).join(" | "),dt,mf]);
      });
    });
  });
  return rows;
};

/* read an uploaded file into [{file,name,rows,firstRowNo}] (xlsx/xls/ods read via the vendored SheetJS, text via CSV) */
MS.readSheetsFromFile=function(file,UI){
  var name=file.name||"file",ext=(/\.([A-Za-z0-9]+)$/.exec(name)||[])[1];ext=(ext||"").toLowerCase();
  if(/^(xlsx|xlsm|xlsb|xls|ods)$/.test(ext)){
    return OFFICE.load("xlsx").then(function(){return UI.readBuffer(file);}).then(function(buf){
      var X=root.XLSX,wb=X.read(buf,{type:"array"}),out=[];
      wb.SheetNames.forEach(function(sn){
        var ws=wb.Sheets[sn];if(!ws||!ws["!ref"])return;
        var rg=X.utils.decode_range(ws["!ref"]);
        var rows=X.utils.sheet_to_json(ws,{header:1,raw:false,defval:"",blankrows:true});
        out.push({file:name,name:sn,rows:rows.map(function(r){return r.map(function(c){return c==null?"":String(c);});}),firstRowNo:rg.s.r+1});
      });
      return out;
    });
  }
  return UI.readText(file).then(function(t){return[{file:name,name:"",rows:MS.parseCSV(t,null,true),firstRowNo:1}];});
};

/* ------------------------------------------------------------------ table helpers (header detection and mapping) */
/* rows -> {headers, rows(data rows)} using the same header detection as the multi-sheet index */
MS.toTable=function(rows){
  rows=rows.map(trimRow).filter(function(r){return r.length;});
  if(!rows.length)return{headers:[],rows:[]};
  var d=MS.detectSheet(rows);
  return{headers:d.headers,rows:rows.slice(d.dataStart).map(function(r){var o=r.slice();while(o.length<d.headers.length)o.push("");return o;}),hasHeader:d.hdrIdx>=0};
};
/* specs: [{k,re,req}] ; returns {k:index or -1}. Each column is used once, most specific spec first. */
MS.autoMap=function(headers,specs){
  var map={},used={};
  specs.forEach(function(s){
    map[s.k]=-1;
    for(var i=0;i<headers.length;i++){
      if(used[i])continue;
      if(s.re.test(str(headers[i]).trim())){map[s.k]=i;used[i]=1;break;}
    }
  });
  return map;
};

/* ------------------------------------------------------------------ charge capture and CDM audit */
var CA_TYPES={
  INVALID_LINE:"Invalid units or charge (excluded from dollar totals)",NOT_IN_CDM:"Charge code not in CDM",PRICE_MISMATCH:"Charge differs from CDM price",ZERO_CHARGE:"Zero or blank charge",
  DUPLICATE:"Possible duplicate charge",UNITS_OUTLIER:"Units outlier",ORPHAN_MODIFIER:"Orphan or malformed modifier",
  NO_REV_CODE:"Missing revenue code",REV_MISMATCH:"Revenue code differs from CDM"
};
MS.CA_TYPES=CA_TYPES;
/* Linear-interpolation percentile. Nearest-rank at p99 returns the maximum itself on small
   samples, so the outlier can never exceed its own threshold and is never flagged. */
function percentileNR(sorted,p){
  var n=sorted.length;if(!n)return null;
  if(n===1)return sorted[0];
  var rank=Math.max(0,Math.min(100,p))/100*(n-1),lo=Math.floor(rank),hi=Math.ceil(rank);
  return sorted[lo]+(sorted[hi]-sorted[lo])*(rank-lo);
}
MS.percentile=percentileNR;
function splitMods(s){return str(s).toUpperCase().split(/[\s,\/;&\-]+/).filter(Boolean);}
/* lines: [{row,enc,code,mod,units,dept,date,charge,rev}] (strings or numbers). cdm: [{code,mod,price,rev,desc}] */
MS.chargeAudit=function(lines,cdm,o){
  o=o||{};
  var tolAbs=o.tolAbs==null?0.01:o.tolAbs,tolPct=o.tolPct||0,perUnit=o.chargeIs==="unit";
  var companion=(o.companionMods||["25","59","XE","XS","XP","XU"]).map(function(x){return str(x).toUpperCase();});
  var cmap=new Map(),cdmDup=0,cdmRows=0;
  (cdm||[]).forEach(function(c){
    var k=nk(c.code);if(!k)return;cdmRows++;
    var price=num(c.price),mods=splitMods(c.mod),mk=mods.length?k+"|"+mods[0]:null;
    var rec={price:price,rev:nk(str(c.rev)),desc:str(c.desc),key:k};
    /* A modifier-specific row prices only that modifier: it must never claim the base key,
       or a plain line is priced from the modifier row whenever that row comes first. */
    var kk=mk||k;
    if(cmap.has(kk)){var old=cmap.get(kk);if(old.price!==price){cdmDup++;old.conflict=true;}}
    else cmap.set(kk,rec);
  });
  var hasCdm=cmap.size>0,hasEnc=false,hasRev=false;
  var L=(lines||[]).map(function(l,i){
    var code=str(l.code).trim(),mods=splitMods(l.mod),pc=MS.parseCell(code);
    var u=num(l.units);
    var o2={i:i,row:l.row==null?i+1:l.row,enc:str(l.enc).trim(),code:code,key:pc?pc.key:nk(code),mods:mods.concat(pc?pc.mods:[]),units:u==null?1:u,unitsBlank:u==null,
      dept:str(l.dept).trim(),dateRaw:str(l.date).trim(),charge:num(l.charge),rev:nk(str(l.rev)),revRaw:str(l.rev).trim(),flags:[]};
    var dt=MS.parseDate(l.date);o2.date=dt==null?o2.dateRaw:MS.fmtDate(dt);
    o2.invalid=(!o2.unitsBlank&&!(o2.units>0))||(o2.charge!=null&&o2.charge<0);
    if(o2.enc)hasEnc=true;if(o2.revRaw)hasRev=true;
    return o2;
  });
  if(o.hasRev!=null)hasRev=!!o.hasRev;
  var findings=[];
  function add(l,type,detail,impact){l.flags.push(type);findings.push({type:type,row:l.row,enc:l.enc,code:l.code,dept:l.dept,date:l.date,units:l.units,charge:l.charge,detail:detail,impact:impact==null?0:r2(impact)});}
  function cdmFor(l){
    if(!hasCdm||!l.key)return null;
    return(l.mods.length&&cmap.get(l.key+"|"+l.mods[0]))||cmap.get(l.key)||null;
  }
  /* percentile thresholds per code */
  var pctThr=null;
  if(o.unitsMode==="pct"){
    pctThr=new Map();var by={};
    L.forEach(function(l){if(l.key&&!l.unitsBlank&&!l.invalid)(by[l.key]=by[l.key]||[]).push(l.units);});
    var minS=o.minSample==null?10:o.minSample;
    Object.keys(by).forEach(function(k){var a=by[k];if(a.length>=minS){a.sort(function(x,y){return x-y;});pctThr.set(k,percentileNR(a,o.pct==null?99:o.pct));}});
  }
  var seenDup={},encCount={};
  L.forEach(function(l){if(l.enc&&l.key)encCount[l.enc]=(encCount[l.enc]||0)+1;});
  var skipped=0;
  L.forEach(function(l){
    if(!l.key&&!l.mods.length){skipped++;return;}
    if(!l.key){add(l,"ORPHAN_MODIFIER","Modifier "+l.mods.join(",")+" with no procedure or charge code on the line",0);return;}
    if(l.invalid){
      var why=[];if(!l.unitsBlank&&!(l.units>0))why.push("units is "+l.units);if(l.charge!=null&&l.charge<0)why.push("charge is "+money(l.charge));
      add(l,"INVALID_LINE","Invalid line ("+why.join(", ")+"): check the source data. This line is excluded from the price, duplicate, outlier and dollar totals.",0);
      return;
    }
    var cd=cdmFor(l),bad=l.mods.filter(function(m){return !MODRE.test(m);});
    if(bad.length)add(l,"ORPHAN_MODIFIER","Modifier "+bad.join(",")+" is not a 2 character modifier",0);
    if(l.enc&&encCount[l.enc]===1){
      var comp=l.mods.filter(function(m){return companion.indexOf(m)>=0;});
      if(comp.length)add(l,"ORPHAN_MODIFIER","Modifier "+comp.join(",")+" has no companion line in this file for this encounter (the companion service may be on another file): confirm it is documented",0);
    }
    var zero=l.charge==null||l.charge===0;
    if(hasCdm&&!cd)add(l,"NOT_IN_CDM","Code "+l.code+" was not found in the CDM list",l.charge||0);
    var expected=null;
    if(cd&&cd.price!=null)expected=perUnit?cd.price:cd.price*l.units;
    if(zero){
      var lost=cd&&cd.price!=null?cd.price*l.units:0;
      add(l,"ZERO_CHARGE","Charge is "+(l.charge==null?"blank":"0")+(cd&&cd.price!=null?"; CDM price "+money(cd.price)+" x "+l.units+" unit(s) = "+money(lost)+" not charged":""),lost);
    }else if(expected!=null){
      var diff=l.charge-expected,thr=Math.max(tolAbs,tolPct/100*Math.abs(expected));
      if(Math.abs(diff)>thr+1e-9){
        var imp=perUnit?diff*l.units:diff;
        add(l,"PRICE_MISMATCH","Charge "+money(l.charge)+" vs expected "+money(expected)+(perUnit?" per unit":"")+" ("+(diff>0?"over ":"under ")+money(Math.abs(diff))+")",imp);
      }
    }
    if(hasEnc&&o.dupCheck!==false){
      var dk=[l.enc,l.key,o.dupWithMod===false?"":l.mods.join("-"),l.date].join("|");
      if(l.enc){
        if(seenDup[dk]){add(l,"DUPLICATE","Same encounter, code"+(o.dupWithMod===false?"":" and modifier")+" and date as row "+seenDup[dk].row,l.charge||0);}
        else seenDup[dk]=l;
      }
    }
    if(o.unitsMode==="max"&&o.maxUnits!=null&&l.units>o.maxUnits){
      var up=cd&&cd.price!=null?cd.price:(l.charge>0&&l.units>0?l.charge/l.units:0);
      add(l,"UNITS_OUTLIER","Units "+l.units+" is above the limit of "+o.maxUnits,(l.units-o.maxUnits)*up);
    }else if(pctThr&&pctThr.has(l.key)&&l.units>pctThr.get(l.key)){
      var t=pctThr.get(l.key),up2=cd&&cd.price!=null?cd.price:(l.charge>0&&l.units>0?l.charge/l.units:0);
      add(l,"UNITS_OUTLIER","Units "+l.units+" is above the "+(o.pct==null?99:o.pct)+"th percentile ("+(Math.round(t*100)/100)+", interpolated) for this code",(l.units-t)*up2);
    }
    if(hasRev&&!l.revRaw)add(l,"NO_REV_CODE","No revenue code on the line",0);
    else if(hasRev&&cd&&cd.rev&&l.rev&&cd.rev!==l.rev)add(l,"REV_MISMATCH","Revenue code "+l.revRaw+" on the line vs "+cd.rev+" in the CDM",0);
  });
  var byType={};
  Object.keys(CA_TYPES).forEach(function(t){byType[t]={count:0,impact:0,over:0,under:0};});
  findings.forEach(function(f){
    var b=byType[f.type];b.count++;b.impact=r2(b.impact+f.impact);
    if(f.type==="PRICE_MISMATCH"){if(f.impact>0)b.over=r2(b.over+f.impact);else b.under=r2(b.under+f.impact);}
  });
  var totalCharges=0,flagged=0;
  var deptMap={};
  L.forEach(function(l){
    if(l.charge!=null&&!l.invalid)totalCharges+=l.charge;
    if(l.flags.length)flagged++;
    var dn=l.dept||"(no dept)",d=deptMap[dn]||(deptMap[dn]={dept:dn,lines:0,flagged:0,findings:0,charges:0});
    d.lines++;if(l.flags.length)d.flagged++;d.findings+=l.flags.length;d.charges=r2(d.charges+(l.invalid?0:(l.charge||0)));
  });
  var sum={
    lines:L.length,skipped:skipped,flaggedLines:flagged,findings:findings.length,totalCharges:r2(totalCharges),cdmRows:cdmRows,cdmConflicts:cdmDup,
    underRecovery:r2(byType.ZERO_CHARGE.impact+Math.abs(byType.PRICE_MISMATCH.under)),
    overExposure:r2(byType.PRICE_MISMATCH.over+byType.DUPLICATE.impact+byType.UNITS_OUTLIER.impact),
    unpriced:r2(byType.NOT_IN_CDM.impact),
    hasEnc:hasEnc,hasRev:hasRev,hasCdm:hasCdm
  };
  return{lines:L,findings:findings,byType:byType,summary:sum,byDept:Object.keys(deptMap).map(function(k){return deptMap[k];}).sort(function(a,b){return b.findings-a.findings;})};
};

/* ------------------------------------------------------------------ modifier and edit checker */
var BYPASS_DEFAULT="25,27,57,58,59,78,79,91,XE,XS,XP,XU,E1,E2,E3,E4,FA,F1,F2,F3,F4,F5,F6,F7,F8,F9,LC,LD,LM,RC,RI,LT,RT,TA,T1,T2,T3,T4,T5,T6,T7,T8,T9,GG,GH";
MS.BYPASS_DEFAULT=BYPASS_DEFAULT;
/* PTP style edit table: column 1 code, column 2 code, modifier indicator (0, 1, 9), optional effective and deletion date */
MS.parsePTP=function(rows){
  rows=rows.map(trimRow).filter(function(r){return r.length;});
  var res={map:new Map(),count:0,skipped:0,cols:null,warn:[]};
  if(!rows.length){res.warn.push("The edit table is empty.");return res;}
  var hdrLine=-1,i,c;
  for(i=0;i<Math.min(rows.length,12);i++){if(/column\s*1/i.test(rows[i].join(" "))&&/column\s*2/i.test(rows[i].join(" "))){hdrLine=i;break;}}
  var ds=0;
  if(hdrLine>=0)ds=hdrLine+1;
  else{
    while(ds<Math.min(rows.length,12)&&!(rows[ds].length>=3&&codeType(str(rows[ds][0]).replace(/^\*+/,""))&&codeType(str(rows[ds][1]).replace(/^\*+/,""))))ds++;
    if(ds>=Math.min(rows.length,12)){ds=0;}
  }
  var hdr=hdrLine>=0?rows[hdrLine]:(ds>0?rows[ds-1]:[]);
  var data=rows.slice(ds);
  var maxc=0;data.forEach(function(r){if(r.length>maxc)maxc=r.length;});
  var c1=0,c2=1,ci=-1,ce=-1,cd=-1;
  for(c=0;c<hdr.length;c++){
    var h=str(hdr[c]);
    if(/column\s*1/i.test(h))c1=c;
    else if(/column\s*2/i.test(h))c2=c;
    else if(/effective/i.test(h))ce=c;else if(/deletion|delete/i.test(h))cd=c;
    else if(/modifier/i.test(h)&&ci<0)ci=c;
  }
  if(ci<0){
    for(c=0;c<maxc;c++){if(c===c1||c===c2)continue;
      var okc=0,tot=0;for(i=0;i<Math.min(data.length,200);i++){var v=str(data[i][c]).trim();if(v==="")continue;tot++;if(/^[019]$/.test(v))okc++;}
      if(tot&&okc/tot>=0.95&&c!==ce&&c!==cd){ci=c;break;}
    }
  }
  if(ci<0){res.warn.push("Could not find the modifier indicator column (values 0, 1 or 9). Edits are treated as indicator unknown.");}
  res.cols={c1:c1,c2:c2,ind:ci,eff:ce,del:cd};
  data.forEach(function(r){
    var a=nk(str(r[c1]).replace(/^\*+/,"")),b=nk(str(r[c2]).replace(/^\*+/,""));
    if(!a||!b||!codeType(str(r[c1]))&&!/^[A-Z0-9]{4,6}$/.test(a)){res.skipped++;return;}
    var rec={ind:ci>=0?str(r[ci]).trim():"",eff:ce>=0?MS.parseDate(r[ce]):null,del:cd>=0?MS.parseDate(r[cd]):null,delRaw:cd>=0?str(r[cd]).trim():""};
    var m=res.map.get(a);if(!m){m=new Map();res.map.set(a,m);}
    if(!m.has(b)){m.set(b,rec);res.count++;}else{
      /* several rows for one pair (history): keep the list so a date of service can pick */
      var old=m.get(b);if(!old.more)old.more=[];old.more.push(rec);
    }
  });
  return res;
};
function ptpActive(rec,dos){
  var all=[rec].concat(rec.more||[]),i;
  if(dos==null){
    /* no date of service given: prefer a row that has no deletion date */
    for(i=0;i<all.length;i++)if(all[i].del==null)return all[i];
    return null;
  }
  for(i=0;i<all.length;i++){
    var r=all[i];
    if(r.eff!=null&&r.eff>dos)continue;
    if(r.del!=null&&r.del<=dos)continue;
    return r;
  }
  return null;
}
MS.parseMUE=function(rows){
  rows=rows.map(trimRow).filter(function(r){return r.length;});
  var res={map:new Map(),count:0,warn:[]};
  if(!rows.length){res.warn.push("The MUE table is empty.");return res;}
  var t=MS.toTable(rows),h=t.headers,c0=0,cm=-1,ca=-1,i;
  var cc=-1;h.forEach(function(x,idx){if(cc<0&&/code|cpt|hcpcs/i.test(x))cc=idx;});
  if(cc>=0)c0=cc;
  h.forEach(function(x,idx){
    if(idx===c0)return;
    if(cm<0&&/mue|value|unit/i.test(x)&&!/indicator|mai|adjud|rationale/i.test(x))cm=idx;
    if(ca<0&&/indicator|mai|adjud/i.test(x))ca=idx;
  });
  if(cm<0)cm=c0===0?1:0;
  if(ca<0&&h.length>cm+1&&cm+1!==c0)ca=cm+1;
  t.rows.forEach(function(r){
    var k=MS.parseCell(r[c0]);if(!k)return;
    var v=num(r[cm]);if(v==null)return;
    if(!res.map.has(k.key)){res.map.set(k.key,{mue:v,mai:ca>=0?str(r[ca]).trim().replace(/^(\d).*$/,"$1"):""});res.count++;}
    else if(res.map.get(k.key).mue!==v)res.warn.push("Duplicate MUE rows for "+k.key+" with different values ("+res.map.get(k.key).mue+" and "+v+"); the first is used.");
  });
  res.cols={code:c0,mue:cm,mai:ca};
  return res;
};
/* encounter lines: "CODE[-MOD[-MOD]] [MOD ...] [xUNITS | units]" per line, separated by spaces or commas */
MS.parseEncounter=function(text){
  var out=[],warn=[];
  String(text||"").split(/\r?\n/).forEach(function(line,idx){
    var t=line.trim();if(!t)return;
    /* "(2 units)" and "2 units" are units, not stray words to drop */
    t=t.replace(/\(\s*(\d+)\s*units?\s*\)/gi," x$1").replace(/\b(\d+)\s*units?\b/gi,"x$1");
    var toks=t.split(/[\s,;]+/).filter(Boolean);
    var first=toks[0].toUpperCase().replace(/^["']|["']$/g,""),pc=MS.parseCell(first);
    if(!pc||!/\d/.test(pc.key)){warn.push("Line "+(idx+1)+": could not read a code from \""+first+"\"");return;}
    if(/^[A-Z]\d{2}\./.test(first))
      warn.push("Line "+(idx+1)+": "+first+" looks like an ICD-10-CM diagnosis code, not a procedure code. Encounter lines here are procedure codes; check this line.");
    var mods=pc.mods.slice(),units=1,unitsSet=false;
    var letterCode=/^[A-Z]/.test(pc.key);
    toks.slice(1).forEach(function(x){
      x=x.toUpperCase().replace(/^\(|\)$/g,"");
      if(/^X\d+$/.test(x)){units=+x.slice(1);unitsSet=true;}
      else if(/^\d{2}$/.test(x)&&letterCode){
        /* "J1100 12" is 12 units of a drug, not modifier 12. A hyphenated J1100-12 still reads as a modifier. */
        units=+x;unitsSet=true;
        warn.push("Line "+(idx+1)+": \""+x+"\" after "+pc.key+" was read as "+x+" units, not as modifier "+x+". Write x"+x+" for units, or "+pc.key+"-"+x+" if a modifier was meant.");
      }
      else if(MODRE.test(x)){mods.push(x);
        if(/^\d{2}$/.test(x))warn.push("Line "+(idx+1)+": \""+x+"\" after "+pc.key+" was read as modifier "+x+". Write x"+x+" if "+x+" units were meant.");
      }
      else if(/^\d+$/.test(x)){units=+x;unitsSet=true;}
      else warn.push("Line "+(idx+1)+": ignored \""+x+"\"");
    });
    if(!(units>0))warn.push("Line "+(idx+1)+": units is "+units+", which is not a positive number of units. Check this line.");
    out.push({n:out.length+1,srcLine:idx+1,raw:line.trim(),code:first.replace(/-.*$/,""),key:pc.key,mods:mods,units:units});
  });
  return{lines:out,warn:warn};
};
var IND_TEXT={"0":"Indicator 0 in your table: a modifier does not bypass this edit (see CMS definition).","1":"Indicator 1 in your table: a modifier may bypass this edit when the documentation supports a separate service (see CMS definition).","9":"Indicator 9 in your table: edit not applicable (see CMS definition)."};
function isEM(k){return /^\d+$/.test(k)&&+k>=99202&&+k<=99499;}
MS.checkEncounter=function(lines,ptp,mue,o){
  o=o||{};lines=lines||[];
  var bypass=(o.bypass||BYPASS_DEFAULT).split(/[\s,;]+/).filter(Boolean).map(function(x){return x.toUpperCase();});
  var res={conflicts:[],mue:[],suggestions:[],dups:[],info:[],warnings:[],counts:{conflict:0,review:0,info:0},error:"",dosNote:"",truncated:false};
  /* A typed-but-unreadable date of service must never silently become today: that would
     add or drop edits for an old encounter with no sign anything was wrong. */
  var dosRaw=str(o.dos).trim(),dos=null;
  if(dosRaw){
    dos=MS.parseDate(dosRaw);
    if(dos==null){
      res.error="Date of service \""+dosRaw+"\" could not be read. Use YYYY-MM-DD (for example 2026-01-15), or clear the field to check edits as of today. Nothing was checked against today's date instead.";
      res.counts.review++;
      return res;
    }
  }else{
    dos=MS.today();
    res.dosNote="No date of service entered: edits are checked as of today ("+MS.fmtDate(dos)+"). Enter the date of service for an older encounter.";
    res.warnings.push(res.dosNote);
  }
  var sugSeen={};
  function sug(t){if(!sugSeen[t]){sugSeen[t]=1;res.suggestions.push(t);}}
  if(ptp&&ptp.map){
    /* Group identical lines (same code and modifiers) before pairing. A pasted month of
       alternating lines is a handful of distinct pairs, not millions of conflict objects. */
    var groups=[],gmap={};
    lines.forEach(function(l){
      var sig=l.key+"|"+l.mods.slice().sort().join("-"),g=gmap[sig];
      if(!g){g={key:l.key,mods:l.mods,n:l.n,count:0,lines:[]};gmap[sig]=g;groups.push(g);}
      g.count++;if(g.lines.length<5)g.lines.push(l.n);
    });
    var MAXC=1000;
    for(var i=0;i<groups.length;i++)for(var j=0;j<groups.length;j++){
      if(i===j||groups[i].key===groups[j].key)continue;
      var m=ptp.map.get(groups[i].key);if(!m)continue;
      var rec0=m.get(groups[j].key);if(!rec0)continue;
      var rec=ptpActive(rec0,dos);
      var li=groups[i],lj=groups[j];
      if(!rec){res.info.push("Edit "+li.key+" / "+lj.key+" is not active on "+MS.fmtDate(dos)+" (effective and deletion dates checked).");continue;}
      var onJ=lj.mods.filter(function(x){return bypass.indexOf(x)>=0;}),onI=li.mods.filter(function(x){return bypass.indexOf(x)>=0;});
      var ind=rec.ind,sev,text;
      if(ind==="0"){sev="conflict";text="Pair "+li.key+" (column 1) with "+lj.key+" (column 2). "+IND_TEXT["0"];}
      else if(ind==="1"){
        if(onJ.length){sev="info";text="Pair "+li.key+" / "+lj.key+". "+IND_TEXT["1"]+" Modifier "+onJ.join(",")+" is on the column 2 line: confirm the documentation supports it.";}
        else if(onI.length){
          /* A bypass modifier only on the column 1 line is not a resolved edit. */
          sev="review";text="Pair "+li.key+" (column 1) with "+lj.key+" (column 2). "+IND_TEXT["1"]+" Modifier "+onI.join(",")+" is only on the column 1 line ("+li.key+"), with no bypass-list modifier on the column 2 line ("+lj.key+"). Bypass modifiers normally belong on the column 2 code: review the placement and the documentation before treating this edit as bypassed.";
        }
        else{
          sev="review";text="Pair "+li.key+" (column 1) with "+lj.key+" (column 2). "+IND_TEXT["1"]+" No bypass-list modifier is on either line.";
          if(isEM(li.key)&&!isEM(lj.key))sug("Line "+li.n+" ("+li.key+") is an E/M code paired with "+lj.key+": review whether the documentation supports a significant, separately identifiable E/M and modifier 25 on the E/M line.");
          else if(isEM(lj.key)&&!isEM(li.key))sug("Line "+lj.n+" ("+lj.key+") is an E/M code paired with "+li.key+": review whether the documentation supports a significant, separately identifiable E/M and modifier 25 on the E/M line.");
          else sug("Lines "+li.n+" and "+lj.n+" ("+li.key+" / "+lj.key+"): review whether the documentation shows a distinct service (different session, site, lesion, or encounter). If it does, a modifier such as 59 or one of XE, XS, XP, XU on the column 2 code ("+lj.key+") may be considered under your payer policy. Do not add a modifier only to clear an edit.");
        }
      }
      else if(ind==="9"){sev="info";text="Pair "+li.key+" / "+lj.key+". "+IND_TEXT["9"];}
      else{sev="review";text="Pair "+li.key+" / "+lj.key+" has indicator \""+ind+"\" in your table, which is not 0, 1 or 9. See CMS definition.";}
      var occ=li.count*lj.count;
      if(occ>1)text+=" This pair occurs "+occ.toLocaleString("en-US")+" times across the pasted lines ("+li.key+" on "+li.count+" line(s), "+lj.key+" on "+lj.count+" line(s)); it is shown once.";
      res.counts[sev==="conflict"?"conflict":sev==="review"?"review":"info"]++;
      if(res.conflicts.length<MAXC)res.conflicts.push({sev:sev,line1:li.n,line2:lj.n,col1:li.key,col2:lj.key,ind:ind,text:text,bypassMods:onJ.concat(onI),occurrences:occ});
      else res.truncated=true;
    }
    if(res.truncated)res.warnings.push("More than "+MAXC+" distinct edit pairs were found; only the first "+MAXC+" are listed. The counts above cover all of them. Narrow the pasted lines to see the rest.");
  }
  if(mue&&mue.map){
    var byKey={},korder=[];
    lines.forEach(function(l){if(!byKey[l.key]){byKey[l.key]=[];korder.push(l.key);}byKey[l.key].push(l);});
    korder.forEach(function(k){
      var rec=mue.map.get(k);if(!rec)return;
      var ls=byKey[k],tot=ls.reduce(function(s,l){return s+l.units;},0),mai=rec.mai;
      var lineEdit=mai==="1"||mai==="";
      if(lineEdit){
        /* group identical exceedances so a month of lines stays one finding per units value */
        var over={};ls.forEach(function(l){if(l.units>rec.mue){var g=over[l.units]||(over[l.units]={n:l.n,count:0});g.count++;}});
        Object.keys(over).forEach(function(u){var g=over[u];
          res.mue.push({sev:"review",line:g.n,code:k,units:+u,mue:rec.mue,mai:mai,count:g.count,text:"Line "+g.n+" ("+k+") reports "+u+" units, above the MUE of "+rec.mue+(mai?" (adjudication indicator "+mai+", see CMS definition)":" (no adjudication indicator in your table, see CMS definition)")+(g.count>1?". "+g.count+" lines report "+u+" units.":".")});
          res.counts.review++;});
        if(mai===""&&ls.length>1&&tot>rec.mue&&!ls.some(function(l){return l.units>rec.mue;})){res.mue.push({sev:"info",line:ls[0].n,code:k,units:tot,mue:rec.mue,mai:mai,text:"Lines for "+k+" total "+tot+" units across "+ls.length+" lines, above the MUE of "+rec.mue+". Whether this applies depends on the adjudication indicator (see CMS definition)."});res.counts.info++;}
      }else if(mai==="2"||mai==="3"){
        if(tot>rec.mue){res.mue.push({sev:"review",line:ls[0].n,code:k,units:tot,mue:rec.mue,mai:mai,text:k+" totals "+tot+" units across "+ls.length+" line(s) for the encounter, above the MUE of "+rec.mue+" (adjudication indicator "+mai+": date of service edit, see CMS definition)."});res.counts.review++;}
      }else{
        if(tot>rec.mue){res.mue.push({sev:"review",line:ls[0].n,code:k,units:tot,mue:rec.mue,mai:mai,text:k+" totals "+tot+" units, above the MUE of "+rec.mue+" (adjudication indicator "+mai+" not recognised, see CMS definition)."});res.counts.review++;}
      }
    });
  }
  var seenD={};
  lines.forEach(function(l){
    var sig=l.key+"|"+l.mods.slice().sort().join("-"),g=seenD[sig];
    if(!g){seenD[sig]={first:l,count:1};return;}
    g.count++;
  });
  Object.keys(seenD).forEach(function(sig){
    var g=seenD[sig];if(g.count<2)return;
    res.dups.push({line:g.first.n,first:g.first.n,count:g.count,text:g.count+" lines repeat the same code "+g.first.key+(g.first.mods.length?" with modifier(s) "+g.first.mods.join(","):" and no modifiers")+" (first on line "+g.first.n+"). Confirm these are separate services, or combine the units."});
    res.counts.review++;
  });
  return res;
};

/* ------------------------------------------------------------------ E/M level helper (office and outpatient, 2021 and later) */
MS.EM_NEW=["99202","99203","99204","99205"];
MS.EM_EST=["99212","99213","99214","99215"];
MS.EM_LEVELS=["Straightforward","Low","Moderate","High"];
MS.EM_TIME_DEFAULT={"99202":15,"99203":30,"99204":45,"99205":60,"99212":10,"99213":20,"99214":30,"99215":40};
/* data element: counts of qualifying items. Returns 0 minimal/none, 1 limited, 2 moderate, 3 extensive */
MS.dataLevel=function(d){
  d=d||{};
  /* Counts are whole items: a fractional count is a typing error, never half an item. */
  function cnt(v){var n=Math.floor(+v);return isFinite(n)&&n>0?n:0;}
  var notes=cnt(d.notes),results=cnt(d.results),orders=cnt(d.orders),hist=d.historian?1:0;
  /* 2021+ Category 1: limited needs any combination of 2 items (external notes, results
     reviewed, tests ordered, independent historian). A historian alone is not limited. */
  var cat1=notes+results+orders+hist;
  var c1mod=cat1>=3,c2=!!d.interp,c3=!!d.discuss;
  var cats=(c1mod?1:0)+(c2?1:0)+(c3?1:0);
  if(cats>=2)return 3;
  if(cats>=1)return 2;
  if(cat1>=2)return 1;
  return 0;
};
MS.mdmLevel=function(p,d,r){
  var a=[p,d,r].sort(function(x,y){return x-y;});
  return a[1];
};
MS.emCode=function(patient,level){return(patient==="new"?MS.EM_NEW:MS.EM_EST)[level];};
/* An edited time table must stay usable: every threshold a positive whole number of
   minutes, strictly increasing with level. Anything else is named, never silently used. */
MS.timeTableErrors=function(patient,table){
  var codes=patient==="new"?MS.EM_NEW:MS.EM_EST,errs=[],prev=0;
  codes.forEach(function(c){
    var t=table?+table[c]:NaN;
    if(!isFinite(t)||t<=0)errs.push(c+" threshold is blank or not a positive number of minutes");
    else if(Math.floor(t)!==t)errs.push(c+" threshold ("+t+") is not a whole number of minutes");
    else if(t<=prev)errs.push(c+" threshold ("+t+" min) is not above the previous level ("+prev+" min): thresholds must increase with level");
    if(isFinite(t)&&t>prev)prev=t;
  });
  return errs;
};
MS.timeCode=function(patient,minutes,table){
  var codes=patient==="new"?MS.EM_NEW:MS.EM_EST,best=-1;
  if(minutes==null||!isFinite(minutes)||minutes<0)return null;
  if(MS.timeTableErrors(patient,table).length)return null;
  codes.forEach(function(c,i){var t=+table[c];if(minutes>=t)best=i;});
  return best<0?null:{level:best,code:codes[best]};
};

/* ------------------------------------------------------------------ DRG weights, expected payment and CMI */
/* table: [{drg,weight,gmlos,amlos}] encs: [{row,id,drg,los,charges,paid}] o: thresholds (blank = off) */
/* "MS-DRG 001", "DRG-001" and "001" are the same DRG on either side of the match. */
MS.drgKey=function(v){return nk(str(v).trim().toUpperCase().replace(/^(MS[-\s]?DRG|DRG)\s*[:#-]?\s*/,""));};
MS.drgCalc=function(encs,table,o){
  o=o||{};
  var base=num(o.baseRate),hasBase=base!=null&&base>0,tm=new Map(),dupDrgs=[],dupSeen={};
  (table||[]).forEach(function(t){
    var k=MS.drgKey(t.drg);if(!k)return;
    if(tm.has(k)){
      var old=tm.get(k);
      if(!dupSeen[k]){dupSeen[k]=1;dupDrgs.push({drg:old.drg,weights:[old.weight]});}
      var dd=dupDrgs.filter(function(x){return MS.drgKey(x.drg)===k;})[0];
      if(dd&&dd.weights.indexOf(num(t.weight))<0)dd.weights.push(num(t.weight));
      return;
    }
    tm.set(k,{drg:str(t.drg).trim(),weight:num(t.weight),gmlos:num(t.gmlos),amlos:num(t.amlos)});
  });
  var out=[],unmatched={},byDrg={};
  var T={n:0,matched:0,sumW:0,exp:0,charges:0,los:0,gmlos:0,losVar:0,paid:0,paidN:0,expPaid:0,flagged:0,matchedCharges:0};
  var lDays=num(o.losDays),lMult=num(o.losMult),cRatio=num(o.chargeRatio),cAbs=num(o.chargeAbs),sMult=num(o.shortMult);
  (encs||[]).forEach(function(e,i){
    var k=MS.drgKey(e.drg),rec=k?tm.get(k):null,los=num(e.los),ch=num(e.charges),paid=num(e.paid);
    var x={row:e.row==null?i+1:e.row,id:str(e.id),drg:str(e.drg).trim(),los:los,charges:ch,paid:paid,matched:!!(rec&&rec.weight!=null),flags:[]};
    T.n++;
    if(ch!=null)T.charges+=ch;
    if(x.matched){
      x.weight=rec.weight;x.gmlos=rec.gmlos;x.expected=hasBase?r2(rec.weight*base):null;
      T.matched++;T.sumW+=rec.weight;if(hasBase)T.exp+=rec.weight*base;
      if(ch!=null)T.matchedCharges+=ch;
      if(los!=null&&rec.gmlos!=null){
        x.losVar=Math.round((los-rec.gmlos)*100)/100;T.los+=los;T.gmlos+=rec.gmlos;T.losVar+=los-rec.gmlos;
        if(lDays!=null&&los-rec.gmlos>lDays)x.flags.push("LOS above GMLOS by more than "+lDays+" days");
        if(lMult!=null&&los>rec.gmlos*lMult)x.flags.push("LOS above "+lMult+" x GMLOS");
        if(sMult!=null&&los<rec.gmlos*sMult)x.flags.push("LOS below "+sMult+" x GMLOS");
      }
      if(ch!=null&&cRatio!=null&&x.expected!=null&&x.expected>0&&ch>cRatio*x.expected)x.flags.push("Charges above "+cRatio+" x expected payment");
      if(ch!=null&&cAbs!=null&&ch>cAbs)x.flags.push("Charges above "+money(cAbs));
      if(paid!=null&&hasBase){T.paid+=paid;T.paidN++;T.expPaid+=rec.weight*base;x.paidVar=r2(paid-x.expected);}
      var b=byDrg[k]||(byDrg[k]={drg:rec.drg||x.drg,weight:rec.weight,gmlos:rec.gmlos,n:0,expected:0,charges:0,los:0,losN:0,losVar:0});
      b.n++;if(hasBase)b.expected+=rec.weight*base;b.charges+=ch||0;
      if(los!=null&&rec.gmlos!=null){b.los+=los;b.losN++;b.losVar+=los-rec.gmlos;}
    }else{
      var uk=x.drg||"(blank)";unmatched[uk]=(unmatched[uk]||0)+1;
    }
    if(x.flags.length)T.flagged++;
    out.push(x);
  });
  var summary={
    encounters:T.n,matched:T.matched,unmatched:T.n-T.matched,unmatchedDrgs:Object.keys(unmatched).map(function(k){return{drg:k,count:unmatched[k]};}),
    sumWeight:Math.round(T.sumW*1e6)/1e6,cmi:T.matched?Math.round(T.sumW/T.matched*10000)/10000:null,
    expectedTotal:hasBase?r2(T.exp):null,chargesTotal:r2(T.charges),matchedCharges:r2(T.matchedCharges),
    expectedToCharges:hasBase&&T.matchedCharges>0?Math.round(T.exp/T.matchedCharges*10000)/10000:null,
    avgLos:null,hasBase:hasBase,dupDrgs:dupDrgs,
    warnings:dupDrgs.map(function(d){return "DRG "+d.drg+" appears more than once in your weight table"+(d.weights.length>1?" with different weights ("+d.weights.join(", ")+")":"")+"; the first row is used. Check the table.";}),
    avgGmlos:null,losVarTotal:Math.round(T.losVar*100)/100,flagged:T.flagged,
    paidTotal:T.paidN?r2(T.paid):null,paidVsExpected:T.paidN?r2(T.paid-T.expPaid):null,paidN:T.paidN
  };
  var nl=out.filter(function(x){return x.matched&&x.losVar!=null;}).length;
  /* Denominator is the case count, so an all-zero LOS average reads 0, not blank. */
  summary.avgLos=nl?Math.round(T.los/nl*100)/100:null;
  summary.avgGmlos=nl?Math.round(T.gmlos/nl*100)/100:null;
  summary.avgLosVar=nl?Math.round(T.losVar/nl*100)/100:null;
  var drgRows=Object.keys(byDrg).map(function(k){var b=byDrg[k];return{drg:b.drg,weight:b.weight,gmlos:b.gmlos,n:b.n,expected:hasBase?r2(b.expected):null,charges:r2(b.charges),avgLos:b.losN?Math.round(b.los/b.losN*100)/100:null,avgLosVar:b.losN?Math.round(b.losVar/b.losN*100)/100:null};}).sort(function(a,b){return (b.expected||0)-(a.expected||0);});
  return{rows:out,summary:summary,byDrg:drgRows};
};

/* ------------------------------------------------------------------ revenue integrity worklist model */
MS.WL_CATS=["Charge capture","Coding query","Denial","Underpayment","Other"];
MS.WL_PRI=["High","Medium","Low"];
MS.WL_STATUS=["Open","In progress","Waiting on payer or provider","Resolved","Closed, no action"];
function isClosedStatus(s){return s==="Resolved"||s==="Closed, no action";}
MS.wlNew=function(){return{cols:[],rows:[],seq:0,dateCol:-1,amber:30,red:60,dirty:false};};
MS.wlAdd=function(S,headers,rows,nowMs,opt){
  opt=opt||{};
  var colsBefore=S.cols.length;
  var now=nowMs==null?todayMs():nowMs,map=headers.map(function(h){
    var idx=-1;for(var i=0;i<S.cols.length;i++)if(S.cols[i].toLowerCase()===str(h).toLowerCase()){idx=i;break;}
    if(idx<0){S.cols.push(str(h));idx=S.cols.length-1;}
    return idx;
  });
  var sig={},added=0,skipped=0;
  /* Dedupe on the columns this file actually carries: a second file with an extra
     column (or reordered columns) must not re-add the same account. */
  var shared=map.filter(function(ti){return ti<colsBefore;});
  if(!shared.length)shared=map;
  function sigOf(cells){return shared.map(function(ti){return cells[ti]==null?"":cells[ti];}).join("\u0001");}
  S.rows.forEach(function(r){sig[sigOf(r.cells)]=1;});
  rows.forEach(function(r){
    var cells=new Array(S.cols.length);for(var i=0;i<cells.length;i++)cells[i]="";
    map.forEach(function(ti,ci){cells[ti]=str(r[ci]).trim();});
    if(cells.every(function(x){return x==="";}))return;
    var s=sigOf(cells);
    if(sig[s]){skipped++;return;}
    sig[s]=1;
    S.rows.push({id:++S.seq,cells:cells,category:opt.category||"",priority:opt.priority||"",owner:opt.owner||"",status:"Open",notes:"",added:MS.fmtDate(now),updated:MS.fmtDate(now),closed:""});
    added++;
  });
  S.rows.forEach(function(r){while(r.cells.length<S.cols.length)r.cells.push("");});
  if(S.dateCol<0){
    for(var j=0;j<S.cols.length;j++){if(/date|dos|discharge|admit|service|bill/i.test(S.cols[j])){S.dateCol=j;break;}}
  }
  S.dirty=true;
  return{added:added,skipped:skipped};
};
MS.wlAge=function(S,r,nowMs){
  var now=nowMs==null?todayMs():nowMs,d=null;
  if(S.dateCol>=0)d=MS.parseDate(r.cells[S.dateCol]);
  if(d==null)d=MS.parseDate(r.added);
  return d==null?null:MS.daysBetween(d,now);
};
MS.wlBand=function(S,r,nowMs){
  if(isClosedStatus(r.status))return "closed";
  var a=MS.wlAge(S,r,nowMs);
  if(a==null)return "none";
  /* A future service date is a data problem to check, never a reassuring green. */
  if(a<0)return "future";
  return a>=S.red?"red":a>=S.amber?"amber":"green";
};
MS.wlFilter=function(S,f,nowMs){
  f=f||{};var q=str(f.text).toLowerCase().trim();
  return S.rows.filter(function(r){
    if(f.category&&(f.category==="(none)"?r.category!=="":r.category!==f.category))return false;
    if(f.priority&&(f.priority==="(none)"?r.priority!=="":r.priority!==f.priority))return false;
    if(f.owner&&(f.owner==="(none)"?r.owner!=="":r.owner!==f.owner))return false;
    if(f.status&&r.status!==f.status)return false;
    if(f.band&&MS.wlBand(S,r,nowMs)!==f.band)return false;
    if(f.openOnly&&isClosedStatus(r.status))return false;
    if(q){var hay=(r.cells.join(" ")+" "+r.category+" "+r.priority+" "+r.owner+" "+r.status+" "+r.notes).toLowerCase();if(hay.indexOf(q)<0)return false;}
    return true;
  });
};
MS.wlSet=function(S,ids,patch,nowMs){
  var set={};ids.forEach(function(i){set[i]=1;});var n=0,now=MS.fmtDate(nowMs==null?todayMs():nowMs);
  S.rows.forEach(function(r){
    if(!set[r.id])return;
    ["category","priority","owner","status","notes"].forEach(function(k){if(patch[k]!==undefined&&patch[k]!==r[k]){r[k]=patch[k];}});
    if(patch.status!==undefined){r.closed=isClosedStatus(r.status)?now:"";}
    r.updated=now;n++;
  });
  if(n)S.dirty=true;
  return n;
};
MS.wlRemove=function(S,ids){var set={};ids.forEach(function(i){set[i]=1;});var b=S.rows.length;S.rows=S.rows.filter(function(r){return !set[r.id];});if(b!==S.rows.length)S.dirty=true;return b-S.rows.length;};
MS.wlCounts=function(S,nowMs){
  var now=nowMs==null?todayMs():nowMs,today=MS.fmtDate(now);
  var c={total:S.rows.length,open:0,byStatus:{},byCategory:{},byPriority:{},byOwner:{},bands:{green:0,amber:0,red:0,none:0,closed:0,future:0},addedToday:0,closedToday:0,days:[]};
  var days={};
  S.rows.forEach(function(r){
    c.byStatus[r.status]=(c.byStatus[r.status]||0)+1;
    var cat=r.category||"(none)",pr=r.priority||"(none)",ow=r.owner||"(none)";
    c.byCategory[cat]=(c.byCategory[cat]||0)+1;c.byPriority[pr]=(c.byPriority[pr]||0)+1;c.byOwner[ow]=(c.byOwner[ow]||0)+1;
    if(!isClosedStatus(r.status))c.open++;
    c.bands[MS.wlBand(S,r,now)]++;
    if(r.added){(days[r.added]=days[r.added]||{date:r.added,added:0,closed:0}).added++;if(r.added===today)c.addedToday++;}
    if(r.closed){(days[r.closed]=days[r.closed]||{date:r.closed,added:0,closed:0}).closed++;if(r.closed===today)c.closedToday++;}
  });
  c.days=Object.keys(days).sort().reverse().map(function(k){return days[k];});
  return c;
};
MS.wlExportRows=function(S,nowMs,subset){
  var rows=[S.cols.concat(["Category","Priority","Owner","Status","Notes","Added","Updated","Closed","Age (days)","Age band"])];
  (subset||S.rows).forEach(function(r){
    var a=MS.wlAge(S,r,nowMs),b=MS.wlBand(S,r,nowMs);
    rows.push(r.cells.concat([r.category,r.priority,r.owner,r.status,r.notes,r.added,r.updated,r.closed,a==null?"":a,b]));
  });
  return rows;
};
MS.wlBackup=function(S){return JSON.stringify({v:1,app:"stackpile-med-rev-worklist",cols:S.cols,rows:S.rows,seq:S.seq,dateCol:S.dateCol,amber:S.amber,red:S.red,savedAt:new Date().toISOString()});};
MS.wlRestore=function(S,text){
  var o;try{o=JSON.parse(text);}catch(e){return{ok:false,error:"That file is not valid JSON."};}
  if(!o||o.app!=="stackpile-med-rev-worklist"||!Array.isArray(o.cols)||!Array.isArray(o.rows))return{ok:false,error:"That file is not a worklist backup from this tool."};
  var warnings=[];
  S.cols=o.cols.map(str);
  var usedIds={},nextId=1;
  S.rows=o.rows.map(function(r){
    var id=+r.id;
    if(!id||id<0||usedIds[id]){while(usedIds[nextId])nextId++;id=nextId;warnings.push("A row had a missing or duplicate id and was renumbered.");}
    usedIds[id]=1;if(id>=nextId)nextId=id+1;
    var cells=(Array.isArray(r.cells)?r.cells:[]).map(str);
    while(cells.length<S.cols.length)cells.push("");
    return{id:id,cells:cells,category:str(r.category),priority:str(r.priority),owner:str(r.owner),status:MS.WL_STATUS.indexOf(r.status)>=0?r.status:"Open",notes:str(r.notes),added:str(r.added),updated:str(r.updated),closed:str(r.closed)};
  });
  S.seq=Math.max(+o.seq||0,S.rows.reduce(function(m,r){return Math.max(m,r.id);},0));
  S.dateCol=(typeof o.dateCol==="number"&&o.dateCol>=0&&o.dateCol<S.cols.length)?o.dateCol:-1;
  if(typeof o.dateCol==="number"&&o.dateCol>=S.cols.length)warnings.push("The backup's aging date column did not exist in its columns, so aging uses the date added.");
  S.amber=+o.amber>0?+o.amber:30;S.red=+o.red>0?+o.red:60;
  if(S.red<=S.amber){S.amber=30;S.red=60;warnings.push("The backup's amber/red day thresholds were not usable, so 30 and 60 days are used.");}
  S.dirty=false;
  return{ok:true,count:S.rows.length,warnings:warnings};
};

/* ------------------------------------------------------------------ physician query templates (original wording) */
MS.QUERY_TEMPLATES=[
 {id:"hf",title:"Heart failure: type and acuity",field:"Condition or documentation being clarified",ph:"e.g. 'heart failure' documented without further detail",
  question:"Based on your clinical judgment and the indicators above, can the type and acuity of the heart failure be further specified?",
  options:["Acute systolic heart failure (reduced ejection fraction)","Chronic systolic heart failure (reduced ejection fraction)","Acute on chronic systolic heart failure","Acute diastolic heart failure (preserved ejection fraction)","Chronic diastolic heart failure (preserved ejection fraction)","Acute on chronic diastolic heart failure","Combined systolic and diastolic heart failure, with acuity: ____"],
  hint:"Examples of indicators: ejection fraction and date of study, symptoms, exam findings, imaging, natriuretic peptide result, treatments given and response."},
 {id:"sepsis",title:"Sepsis: clinical significance of findings",field:"Condition or documentation being clarified",ph:"e.g. 'infection' with abnormal vital signs or labs",
  question:"Based on your clinical judgment, please clarify the diagnosis that best accounts for the indicators above.",
  options:["Sepsis due to ____ (specify source or organism if known)","Localized infection of ____ without sepsis","Systemic inflammatory response due to a non-infectious process (specify): ____","Bacteremia without sepsis","Findings not clinically significant, no related diagnosis"],
  hint:"Examples of indicators: temperature, heart rate, respiratory rate, blood pressure, white cell count, lactate, cultures, suspected source, antibiotics and fluids given."},
 {id:"aki",title:"Acute kidney injury: diagnosis for lab changes",field:"Condition or documentation being clarified",ph:"e.g. creatinine change noted, no related diagnosis documented",
  question:"Based on your clinical judgment, is there a diagnosis that accounts for the renal laboratory changes above?",
  options:["Acute kidney injury, due to ____ (etiology if known)","Acute tubular necrosis","Chronic kidney disease, stage ____, without acute change","Expected or transient change, not clinically significant","Other renal diagnosis: ____"],
  hint:"Examples of indicators: creatinine and BUN values with dates and baseline, urine output, urinalysis, medications, imaging, treatments such as fluids or medication adjustments."},
 {id:"malnutrition",title:"Malnutrition: diagnosis and severity",field:"Condition or documentation being clarified",ph:"e.g. dietitian note describes poor intake and weight loss",
  question:"Based on your clinical judgment, can the nutritional status of the patient be clarified?",
  options:["Mild malnutrition","Moderate malnutrition","Severe malnutrition","Nutritional risk only, no malnutrition diagnosed","No nutritional diagnosis applies"],
  hint:"Examples of indicators: weight history, BMI, intake, physical findings noted by the dietitian or clinician, functional status, nutrition support ordered."},
 {id:"resp",title:"Respiratory failure: acuity and type",field:"Condition or documentation being clarified",ph:"e.g. 'respiratory distress' or 'hypoxia' without a diagnosis",
  question:"Based on your clinical judgment, can the respiratory condition being evaluated and treated be further specified?",
  options:["Acute respiratory failure with hypoxia","Acute respiratory failure with hypercapnia","Acute on chronic respiratory failure, type: ____","Chronic respiratory failure, type: ____","Respiratory distress or hypoxemia without respiratory failure","Other respiratory diagnosis: ____"],
  hint:"Examples of indicators: oxygen saturation and device or flow rate, blood gas values, respiratory rate, work of breathing, imaging, treatments such as oxygen, non-invasive or invasive ventilation."},
 {id:"enceph",title:"Altered mental status: associated diagnosis",field:"Condition or documentation being clarified",ph:"e.g. 'confusion' or 'altered mental status' documented",
  question:"Based on your clinical judgment, can the altered mental status be further clarified with an associated diagnosis and cause, if one applies?",
  options:["Metabolic encephalopathy due to ____","Toxic encephalopathy due to ____","Encephalopathy of another type: ____","Delirium due to ____","Altered mental status without an underlying diagnosis at this time"],
  hint:"Examples of indicators: baseline mental status, onset, orientation and exam findings, relevant labs, medications, imaging, treatments, and how the picture changed over time."},
 {id:"pressure",title:"Pressure ulcer: site and stage",field:"Site and laterality documented",ph:"e.g. sacral wound described by nursing",
  question:"Based on your clinical assessment, can the stage of the pressure ulcer at the site above be documented?",
  options:["Stage 1","Stage 2","Stage 3","Stage 4","Unstageable","Deep tissue injury","Wound is not a pressure ulcer (specify type): ____"],
  hint:"Examples of indicators: nursing or wound care description of depth, tissue involved, size, drainage, date first noted, present on arrival or developed during the stay, treatment ordered."},
 {id:"anemia",title:"Anemia: type and cause",field:"Condition or documentation being clarified",ph:"e.g. 'anemia' or low hemoglobin without a type",
  question:"Based on your clinical judgment, can the type and cause of the anemia be further specified?",
  options:["Acute blood loss anemia","Anemia due to chronic kidney disease","Anemia of chronic disease, due to ____","Iron deficiency anemia","Other type of anemia: ____","Low hemoglobin without a clinically significant anemia"],
  hint:"Examples of indicators: hemoglobin and hematocrit with dates and baseline, iron studies, other labs, blood loss, transfusion or iron therapy, work-up ordered."},
 {id:"pna",title:"Pneumonia: type and causative organism",field:"Condition or documentation being clarified",ph:"e.g. 'pneumonia' documented without type",
  question:"Based on your clinical judgment, can the type of pneumonia and its cause be further specified?",
  options:["Bacterial pneumonia due to ____ (organism)","Viral pneumonia due to ____","Aspiration pneumonia","Pneumonia, organism suspected but not confirmed: ____","Pneumonia, organism not identified"],
  hint:"Examples of indicators: imaging findings, sputum or blood culture results, respiratory viral or antigen testing, aspiration risk, antimicrobial choice and response."},
 {id:"lat",title:"Laterality and specificity",field:"Condition and site documented",ph:"e.g. 'fracture of the ankle' with no side or type",
  question:"Based on your clinical judgment, can the documentation be completed for the items listed below?",
  options:["Laterality: right","Laterality: left","Laterality: bilateral","Type, location or detail: ____","Encounter type (initial, subsequent, sequela, if applicable): ____"],
  hint:"Examples of indicators: imaging or procedure report wording, exam findings, side noted elsewhere in the record, operative or procedure details."},
 {id:"poa",title:"Present on admission",field:"Condition being clarified",ph:"e.g. condition first documented on hospital day 3",
  question:"Based on your clinical judgment, was the condition above present at the time the inpatient admission order was written?",
  options:["Present at the time of the inpatient admission order","Not present at the time of the inpatient order, developed afterward","Clinically unable to determine"],
  hint:"Examples of indicators: emergency or clinic documentation, first mention and date, symptoms on arrival, relevant results timed before or after the order."}
];
MS.QUERY_COMMON={other:"Other (please specify): ____________________",unable:"Unable to determine"};
MS.buildQuery=function(t,v){
  v=v||{};
  var lines=[];
  function ln(s){lines.push(s);}
  ln("DOCUMENTATION CLARIFICATION REQUEST");
  ln("Topic: "+t.title);
  ln("Date: "+(str(v.date).trim()||"____")+"    To: "+(str(v.to).trim()||"____")+"    From: "+(str(v.from).trim()||"____"));
  if(str(v.subject).trim())ln(t.field+": "+str(v.subject).trim());
  ln("");
  ln("Clinical indicators from the health record:");
  var ind=str(v.indicators).split(/\r?\n/).map(function(x){return x.replace(/^\s*[-*\u2022]\s*/,"").trim();}).filter(Boolean);
  if(!ind.length)ind=["[add the finding, value or note, with its date and source]"];
  ind.forEach(function(x){ln("- "+x);});
  ln("");
  ln("Question: "+t.question);
  ln("");
  ln("Please select one, or answer in your own words:");
  var opts=Array.isArray(v.options)?v.options.slice():t.options.slice();
  opts=opts.map(str).map(function(x){return x.trim();}).filter(Boolean);
  var hasOther=opts.some(function(x){return /^other\b/i.test(x);}),hasUnable=opts.some(function(x){return /unable to determine/i.test(x);});
  opts=opts.filter(function(x){return !/^other\b.*\(please specify\)/i.test(x)&&!/^unable to determine$/i.test(x);});
  opts.forEach(function(x){ln("[ ] "+x);});
  ln("[ ] "+MS.QUERY_COMMON.other);
  ln("[ ] "+MS.QUERY_COMMON.unable);
  ln("");
  ln("Please document your response in the health record (for example in a progress note or addendum) according to your organization's policy.");
  ln("This request asks for clarification only. Please use your independent clinical judgment. No particular answer is expected or preferred.");
  return lines.join("\n");
};
/* Words that must never appear in a compliant query. Standalone "CC" (carbon copy) and
   "paid attention" are ordinary English, so they are not banned on their own; the
   complication/comorbidity sense is caught as CC/MCC or MCC. */
MS.QUERY_BANNED=/reimburs|payment|revenue|\bDRG\b|\bMCC\b|\bCC\s*\/\s*MCC\b|severity of illness|financial|quality score|case mix|\bHCC\b|\bRAF\b/i;
/* Identifier-shaped text in a query. Bare clinical dates are legitimate indicators,
   so this looks for labelled identifiers, contact details and long number runs. */
MS.queryPHI=function(t){
  t=str(t);
  return /\b(mrn|ssn|dob|acct|account|claim|member\s*id)\b[^\d]{0,16}\d/i.test(t)
    ||/\b\d{3}-\d{2}-\d{4}\b/.test(t)||/\b\d{7,}\b/.test(t)
    ||/\b\d{3}[-. )]+\d{3}[-. ]+\d{4}/.test(t)||/@[A-Za-z0-9-]+\./.test(t);
};
/* Compliance gate for copy/download: errors block, warnings advise. */
MS.queryCheck=function(t,v){
  v=v||{};var errors=[],warnings=[];
  var ind=str(v.indicators).split(/\r?\n/).map(function(x){return x.trim();}).filter(Boolean);
  if(!ind.length)errors.push("Add the clinical indicators from the record. A query without supporting indicators is not compliant practice.");
  var opts=(Array.isArray(v.options)?v.options:t.options).map(str).map(function(x){return x.trim();}).filter(Boolean)
    .filter(function(x){return !/^other\b/i.test(x)&&!/unable to determine/i.test(x);});
  if(opts.length<2)errors.push("Offer at least two clinically supported options besides Other and Unable to determine. A single leading option is not a compliant multiple-choice query.");
  var all=[v.date,v.to,v.from,v.subject,v.indicators,(v.options||[]).join("\n")].map(str).join("\n");
  if(MS.QUERY_BANNED.test(all))errors.push("Wording that refers to payment, reimbursement, DRG, CC/MCC, quality scores or similar was found in your text. Remove it. A compliant query never mentions financial or severity impact.");
  if(MS.queryPHI(str(v.subject)+"\n"+str(v.indicators)))errors.push("The indicators look like they may contain a patient identifier (MRN, account or claim number, date of birth, phone or email). Remove identifiers and use your facility reference process instead.");
  return{errors:errors,warnings:warnings,ok:!errors.length,optionCount:opts.length,indicatorCount:ind.length};
};

/* ------------------------------------------------------------------ code list cleaner */
MS.cleanCodes=function(text,o){
  o=o||{};
  var split=String(text||"").split(/[\r\n,;\t|]+|\s+/).map(function(x){return x.trim();}).filter(Boolean);
  var items=[],seen={},dups=0,ambiguous=[];
  var icdStyle=o.icd||"dotted";
  /* Letter + 4 digits (E1165, J1100) fits both a no-decimal ICD-10-CM code and HCPCS
     Level II; format alone cannot separate them. Default to the dotted ICD-10-CM form
     and flag every such code as ambiguous, unless the caller says the list is HCPCS
     (o.letterDigit:"hcpcs") or ICD-10-CM ("icd"). Letters HCPCS never uses are ICD. */
  var HCPCS_LETTERS="ABCEGHJKLMPQRSTUV";
  split.forEach(function(raw){
    var t=raw.toUpperCase().replace(/^["'`]+|["'`,.:]+$/g,""),hadDot=/\./.test(t),mods="";
    var mm=/^([A-Z0-9.]{4,})((?:-[A-Z0-9]{2})+)$/.exec(t);
    if(mm){t=mm[1];mods=mm[2];}
    var plain=t.replace(/[.\\-_]/g,"");
    var type="",fam="",valid=true,norm=plain,ambig=false;
    if(/^\d{5}$/.test(plain)){type="CPT";fam=cptFamily(plain);}
    else if(/^\d{4}[FTU]$/.test(plain)){type="CPT";fam=plain.slice(4)==="F"?"CPT Category II":plain.slice(4)==="T"?"CPT Category III":"CPT (U code)";}
    else if(/^[A-Z]\d{4}$/.test(plain)&&!hadDot){
      if(HCPCS_LETTERS.indexOf(plain[0])<0||o.letterDigit==="icd"){
        type="ICD-10-CM";fam="ICD-10-CM, "+plain[0];
        norm=icdStyle==="dotted"?plain.slice(0,3)+"."+plain.slice(3):plain;
      }else if(o.letterDigit==="hcpcs"){
        type="HCPCS II";fam="HCPCS II, letter "+plain[0];norm=plain;
      }else{
        ambig=true;ambiguous.push(plain);
        type="ICD-10-CM";fam="ICD-10-CM, "+plain[0];
        norm=icdStyle==="dotted"?plain.slice(0,3)+"."+plain.slice(3):plain;
      }
    }
    else if(/^[A-TV-Z]\d[0-9A-Z][0-9A-Z]{0,4}$/.test(plain)&&plain.length>=3&&plain.length<=7){
      type="ICD-10-CM";fam="ICD-10-CM, "+plain[0];
      norm=icdStyle==="dotted"&&plain.length>3?plain.slice(0,3)+"."+plain.slice(3):plain;
    }
    /* ICD-10-PCS is 7 characters from its alphabet (no I or O); all-numeric PCS codes
       such as 0016070 are valid format and must not be rejected for having no letter. */
    else if(/^[0-9BCDFGHX][0-9A-HJ-NP-Z]{6}$/.test(plain)){type="ICD-10-PCS";fam="ICD-10-PCS, section "+plain[0];}
    else if(/^\d{4}$/.test(plain)){type="Revenue code (4 digit)";fam="Revenue code";}
    else if(/^\d{3}$/.test(plain)){type="3 digit number (DRG or revenue code)";fam="3 digit numeric";}
    else{valid=false;type="Invalid format";fam="Invalid format";}
    if(type==="CPT"||type==="HCPCS II"||type==="ICD-10-PCS")norm=plain;
    if(/^\d+$/.test(plain)&&(type==="Revenue code (4 digit)"||type==="3 digit number (DRG or revenue code)"))norm=plain;
    /* 0450 and 450 are the same code in two paddings: dedupe on the zero-stripped key,
       keep the first padding for display. */
    var dedupKey=(/^\d+$/.test(plain)?nk(plain):plain)+mods;
    var out=valid?norm+mods:raw;
    var it={raw:raw,norm:out,type:type,family:fam,valid:valid,dup:false,mods:mods,ambiguous:ambig};
    if(valid&&!(o.keepDups)){
      if(seen[dedupKey]){it.dup=true;dups++;}else seen[dedupKey]=1;
    }
    items.push(it);
  });
  var kept=items.filter(function(x){return !x.dup&&(x.valid||o.keepInvalid);});
  var sort=o.sort||"alpha";
  if(sort==="alpha")kept=kept.slice().sort(function(a,b){return natCmp(a.norm.replace(/\./g,""),b.norm.replace(/\./g,""));});
  else if(sort==="family")kept=kept.slice().sort(function(a,b){return a.family<b.family?-1:a.family>b.family?1:natCmp(a.norm.replace(/\./g,""),b.norm.replace(/\./g,""));});
  var counts={},fams={};
  items.forEach(function(x){if(x.dup)return;counts[x.type]=(counts[x.type]||0)+1;fams[x.family]=(fams[x.family]||0)+1;});
  return{items:items,out:kept.map(function(x){return x.norm;}),invalid:items.filter(function(x){return !x.valid;}).map(function(x){return x.raw;}),counts:counts,families:fams,total:items.length,unique:items.filter(function(x){return x.valid&&!x.dup;}).length,dups:dups,ambiguous:ambiguous};
};
function cptFamily(k){
  var n=+k;
  if(n>=99202&&n<=99499)return "CPT E/M (99202-99499)";
  if(n>=100&&n<=1999)return "CPT Anesthesia (00100-01999)";
  if(n>=10004&&n<=69990)return "CPT Surgery (10004-69990)";
  if(n>=70010&&n<=79999)return "CPT Radiology (70010-79999)";
  if(n>=80047&&n<=89398)return "CPT Pathology and laboratory (80047-89398)";
  if(n>=90281&&n<=99607)return "CPT Medicine (90281-99607, other than E/M)";
  return "CPT, other range";
}

/* ================================================================== UI */
if(typeof TOOLS==="undefined"||typeof document==="undefined"||!OFFICE.ui)return;
var UI=OFFICE.ui,CAT="Medical Coding";

function css(){
  if(document.getElementById("medric-css"))return;
  var c=[
    ".mc-priv{font-size:.78rem;font-weight:800;padding:6px 10px;border-radius:9px;background:#fef3c7;border:2px solid #b45309;color:#26190e}",
    "html[data-theme=dark] .mc-priv{background:#3b2f10;color:#fde68a}",
    ".mc-assist{font-size:.78rem;font-weight:800;padding:6px 10px;border-radius:9px;background:#e0f2fe;border:2px solid #0369a1;color:#26190e}",
    "html[data-theme=dark] .mc-assist{background:#10304a;color:#bae6fd}",
    ".mc-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}",
    ".mc-card{border:2px solid var(--ink,#26190e);border-radius:10px;padding:7px 10px;background:var(--panel,#fff);box-shadow:2px 2px 0 var(--ink,#26190e)}",
    ".mc-card b{display:block;font-size:1.15rem;line-height:1.2;word-break:break-word}.mc-card span{font-size:.72rem;font-weight:800;color:var(--ink-2,#6b5b48);text-transform:uppercase;letter-spacing:.03em}",
    ".mc-card.bad{background:#fee2e2}.mc-card.good{background:#ecfccb}.mc-card.warn{background:#fef3c7}",
    "html[data-theme=dark] .mc-card.bad{background:#4a1d1d}html[data-theme=dark] .mc-card.good{background:#1f3a14}html[data-theme=dark] .mc-card.warn{background:#3b2f10}",
    ".mc-msg{font-size:.83rem;font-weight:700;padding:6px 10px;border-radius:9px;background:#fef3c7;border:2px solid #b45309;margin:2px 0}",
    "html[data-theme=dark] .mc-msg{background:#3b2f10;color:#fde68a}",
    ".mc-msg.err{background:#fee2e2;border-color:#b3261e}html[data-theme=dark] .mc-msg.err{background:#4a1d1d;color:#fecaca}",
    ".mc-msg.ok{background:#ecfccb;border-color:#4d7c0f}html[data-theme=dark] .mc-msg.ok{background:#1f3a14;color:#d9f99d}",
    ".mc-grid{overflow:auto;max-height:min(60vh,520px);border:2px solid var(--ink,#26190e);border-radius:10px;background:var(--panel,#fff)}",
    ".mc-tbl{border-collapse:collapse;width:100%;font-size:.8rem}",
    ".mc-tbl th{position:sticky;top:0;background:#f3ead8;color:#26190e;text-align:left;padding:5px 8px;border-bottom:2px solid #cdbf9f;white-space:nowrap;user-select:none}",
    ".mc-grid .mc-tbl th{cursor:pointer}",
    "html[data-theme=dark] .mc-tbl th{background:#3a3226;color:#f5ecdc}",
    ".mc-tbl th.asc:after{content:' \\25B2'}.mc-tbl th.desc:after{content:' \\25BC'}",
    ".mc-tbl td{padding:4px 8px;border-bottom:1px solid rgba(0,0,0,.1);vertical-align:top}.mc-tbl .n{text-align:right;white-space:nowrap}",
    ".mc-tbl tr.r-bad td{background:rgba(220,38,38,.12)}.mc-tbl tr.r-warn td{background:rgba(245,158,11,.14)}.mc-tbl tr.r-good td{background:rgba(77,124,15,.12)}.mc-tbl tr.r-grey td{background:rgba(120,120,120,.12)}",
    ".mc-foot{font-size:.75rem;color:var(--ink-2,#6b5b48);padding:4px 8px}",
    ".mc-row{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end}",
    ".mc-fld{display:flex;flex-direction:column;gap:2px;font-size:.74rem;font-weight:800;color:var(--ink-2,#6b5b48)}",
    ".mc-fld .of-in,.mc-fld .of-sel{min-width:110px}",
    ".mc-ta{width:100%;min-height:90px;font:12px/1.4 Consolas,monospace;border:2px solid var(--ink,#26190e);border-radius:9px;padding:6px;background:var(--panel,#fff);color:var(--ink,#26190e);box-sizing:border-box}",
    ".mc-h{font-size:.95rem;font-weight:900;margin:6px 0 2px}",
    ".mc-res{border:2px solid var(--ink,#26190e);border-radius:10px;padding:8px 10px;background:var(--panel,#fff);margin:6px 0}",
    ".mc-res.bad{border-left:8px solid #dc2626}.mc-res.warn{border-left:8px solid #f59e0b}.mc-res.good{border-left:8px solid #4d7c0f}",
    ".mc-ch{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:4px}.mc-ch b{font-size:1rem}",
    ".mc-b{font-size:.68rem;font-weight:900;padding:2px 7px;border-radius:99px;border:2px solid var(--ink,#26190e);background:#fff;color:#26190e;text-transform:uppercase;letter-spacing:.03em}",
    ".mc-b.bad{background:#fecaca}.mc-b.warn{background:#fde68a}.mc-b.good{background:#d9f99d}.mc-b.info{background:#bae6fd}",
    ".mc-m{border-top:1px dashed rgba(0,0,0,.25);padding:5px 0}.mc-mh{font-size:.78rem;font-weight:900;color:var(--ink-2,#6b5b48)}",
    ".mc-fl{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:.82rem;margin-top:2px}.mc-fl i{font-style:normal;font-size:.68rem;font-weight:800;color:var(--ink-2,#6b5b48);text-transform:uppercase;margin-right:3px}",
    ".mc-fl .mc-dis{background:#fde68a;border-radius:4px;padding:0 4px;color:#26190e}",
    ".mc-dl{font-size:.8rem;background:#fef3c7;border:2px solid #b45309;border-radius:8px;padding:4px 8px;margin:4px 0;color:#26190e}",
    ".mc-pre{white-space:pre-wrap;font:12.5px/1.45 Consolas,monospace;border:2px solid var(--ink,#26190e);border-radius:10px;padding:10px;background:var(--panel,#fff);color:var(--ink,#26190e);min-height:120px}",
    ".mc-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px;align-items:start}",
    ".mc-chk{display:flex;gap:6px;align-items:flex-start;font-size:.82rem;font-weight:700;padding:2px 0}.mc-chk input{margin-top:3px}",
    ".mc-pill{display:inline-block;font-weight:900;font-size:.8rem;padding:2px 10px;border-radius:99px;border:2px solid var(--ink,#26190e);background:#fde68a;color:#26190e}",
    ".mc-age-green td:first-child{box-shadow:inset 5px 0 #22c55e}.mc-age-amber td:first-child{box-shadow:inset 5px 0 #f59e0b}.mc-age-red td:first-child{box-shadow:inset 5px 0 #dc2626}.mc-age-future td:first-child{box-shadow:inset 5px 0 #7c3aed}.mc-age-future td{background:rgba(124,58,237,.10)}",
    ".mc-in{width:100%;min-width:70px;font:inherit;font-size:.78rem;padding:2px 4px;border:1px solid rgba(0,0,0,.35);border-radius:5px;background:#fff;color:#26190e;box-sizing:border-box}",
    "html[data-theme=dark] .mc-in{background:var(--panel);color:var(--ink)}"
  ].join("\n");
  var st=document.createElement("style");st.id="medric-css";st.textContent=c;document.head.appendChild(st);
}
var PRIV='<div class="mc-priv">Do not paste patient identifiers. Everything is processed in this tab only, nothing is uploaded, and no file content is saved.</div>';
function dl(rows,name){UI.download(new Blob([MS.toCSV(rows)],{type:"text/csv;charset=utf-8"}),name);}
function dlText(text,name){UI.download(new Blob([text],{type:"text/plain;charset=utf-8"}),name);}
function cards(host,list){
  host.innerHTML=list.map(function(c){return '<div class="mc-card '+(c[3]||"")+'"><span>'+esc(c[0])+"</span><b>"+esc(c[1])+"</b>"+(c[2]?'<span style="text-transform:none;font-weight:700">'+esc(c[2])+"</span>":"")+"</div>";}).join("");
}
function msg(host,text,kind){host.innerHTML=text?'<div class="mc-msg '+(kind||"")+'">'+esc(text)+"</div>":"";}
function grid(host,cols,opt){
  opt=opt||{};
  var st={rows:[],pred:null,sort:-1,dir:1},max=opt.max||500,vis=[];
  host.classList.add("mc-grid");
  function cv(c,r){return c.val?c.val(r):(c.fmt?c.fmt(r):"");}
  function render(){
    vis=st.pred?st.rows.filter(st.pred):st.rows.slice();
    if(st.sort>=0){
      var c=cols[st.sort],d=st.dir;
      vis.sort(function(a,b){var x=cv(c,a),y=cv(c,b);if(typeof x==="number"&&typeof y==="number")return(x-y)*d;x=String(x).toLowerCase();y=String(y).toLowerCase();return x<y?-d:x>y?d:0;});
    }
    var h='<table class="mc-tbl"><thead><tr>';
    cols.forEach(function(c,i){h+='<th data-i="'+i+'" class="'+(c.num?"n ":"")+(st.sort===i?(st.dir>0?"asc":"desc"):"")+'" tabindex="0">'+esc(c.label)+"</th>";});
    h+="</tr></thead><tbody>";
    vis.slice(0,max).forEach(function(r){
      var rc=opt.rowCls&&opt.rowCls(r);
      h+="<tr"+(rc?' class="'+rc+'"':"")+">";
      cols.forEach(function(c){var v=c.fmt?c.fmt(r):cv(c,r);h+="<td"+(c.num?' class="n"':"")+">"+(c.html?v:esc(v))+"</td>";});
      h+="</tr>";
    });
    h+="</tbody></table>";
    if(!vis.length)h+='<div class="mc-foot">'+esc(opt.empty||"No rows to show.")+"</div>";
    else if(vis.length>max)h+='<div class="mc-foot">Showing the first '+max+" of "+vis.length+" rows. Export the CSV for all of them.</div>";
    host.innerHTML=h;
    if(opt.onRender)opt.onRender(vis.length,st.rows.length);
  }
  host.addEventListener("click",function(e){
    var th=e.target.closest&&e.target.closest("th[data-i]");if(!th)return;
    var i=+th.dataset.i;if(st.sort===i)st.dir=-st.dir;else{st.sort=i;st.dir=1;}render();
  });
  host.addEventListener("keydown",function(e){if(e.key==="Enter"&&e.target.matches&&e.target.matches("th[data-i]"))e.target.click();});
  return{set:function(rows){st.rows=rows||[];render();},filter:function(fn){st.pred=fn;render();},visible:function(){return vis;},all:function(){return st.rows;}};
}
function mapper(host,fields,headers,map,onchange){
  var h="";
  fields.forEach(function(f){
    h+='<label class="mc-fld">'+esc(f.label)+'<select class="of-sel" data-k="'+f.k+'"><option value="-1">(none)</option>'+headers.map(function(x,i){return '<option value="'+i+'"'+(map[f.k]===i?" selected":"")+">"+esc(x||("Column "+(i+1)))+"</option>";}).join("")+"</select></label>";
  });
  host.innerHTML=h;
  Array.prototype.forEach.call(host.querySelectorAll("select"),function(s){s.addEventListener("change",function(){map[s.dataset.k]=parseInt(s.value,10);if(onchange)onchange();});});
}
/* drop zone + paste box that returns a table. o:{label, sample (fn), accept, onData(table,name,rawRows), onClear} */
function tableInput(host,o){
  host.innerHTML='<div class="of-drop" data-r="drop"><b>'+esc(o.label)+'</b><button type="button" class="of-btn pri" data-r="pick">Choose file</button> '+(o.sample?'<button type="button" class="of-btn" data-r="sample">'+esc(o.sampleLabel||"Load synthetic sample")+"</button> ":"")+
    '<input type="file" data-r="file" hidden></div><textarea class="mc-ta" data-r="paste" spellcheck="false" style="min-height:60px" placeholder="Or paste rows here (with a header line)"></textarea>'+
    '<div class="of-bar"><button type="button" class="of-btn pri" data-r="load">Use pasted text</button><button type="button" class="of-btn" data-r="clear">Clear</button><span class="of-note" data-r="fname"></span></div>';
  var q=function(s){return host.querySelector(s);};
  function fromRows(rows,name){
    rows=rows.filter(function(r){return r.some(function(c){return str(c).trim()!=="";});});
    if(!rows.length){q('[data-r="fname"]').textContent="Nothing readable found.";return;}
    q('[data-r="fname"]').textContent=name+" ("+rows.length+" rows)";
    o.onData(MS.toTable(rows),name,rows);
  }
  function fromFile(f){
    return MS.readSheetsFromFile(f,UI).then(function(sheets){
      var sh=sheets.filter(function(s){return s.rows.length;})[0];
      if(!sh){q('[data-r="fname"]').textContent="No rows found in "+f.name;return;}
      fromRows(sh.rows.map(function(r){return r.slice();}),f.name+(sh.name?" / "+sh.name:""));
    }).catch(function(e){q('[data-r="fname"]').textContent="Could not read "+f.name+": "+(e&&e.message||e);});
  }
  var last=null;
  UI.dropzone(q('[data-r="drop"]'),q('[data-r="file"]'),function(files){last=fromFile(files[0]);});
  q('[data-r="pick"]').addEventListener("click",function(){q('[data-r="file"]').click();});
  q('[data-r="load"]').addEventListener("click",function(){fromRows(MS.parseCSV(q('[data-r="paste"]').value),"pasted text");});
  q('[data-r="clear"]').addEventListener("click",function(){q('[data-r="paste"]').value="";q('[data-r="fname"]').textContent="";if(o.onClear)o.onClear();});
  var sb=q('[data-r="sample"]');
  if(sb)sb.addEventListener("click",function(){var t=o.sample();q('[data-r="paste"]').value=t;fromRows(MS.parseCSV(t),"the synthetic sample");});
  return{setText:function(t,name){q('[data-r="paste"]').value=t;fromRows(MS.parseCSV(t),name||"pasted text");},file:function(f){return fromFile(f);}};
}
function numIn(s,def){var v=MS.num(s);return v==null?def:v;}
function field(label,html){return '<label class="mc-fld">'+esc(label)+html+"</label>";}
function copyText(text,fallbackEl){
  try{
    if(typeof navigator!=="undefined"&&navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){UI.toast("Copied");},function(){fb();});return;}
  }catch(e){}
  fb();
  function fb(){try{if(fallbackEl){fallbackEl.select();document.execCommand("copy");UI.toast("Copied");}}catch(e){UI.toast("Select the text and copy it with Ctrl+C");}}
}

/* ================================================================== 1. Multi-sheet lookup */
var SAMPLE_FILES=[
  {name:"sample-cdm-2026.csv",text:"Charge Code,Description,Gross Charge,Dept\n99213,Office visit established level 3 (sample),150.00,Clinic\n99214,Office visit established level 4 (sample),210.00,Clinic\n93000,ECG tracing (sample),45.00,Cardiology\n36415,Venipuncture (sample),12.00,Lab\nJ1100,Dexamethasone injection (sample),20.00,Pharmacy\n"},
  {name:"sample-cdm-2025.csv",text:"Charge Code,Description,Gross Charge,Dept\n99213,Office visit established level 3 (sample),140.00,Clinic\n99214,Office visit established level 4 (sample),210.00,Clinic\n93000,ECG tracing (sample),45.00,Cardiology\n"},
  {name:"sample-fee-schedule.csv",text:"CPT/HCPCS,Short Description,Allowed Amount,Modifier\n99213,Office visit est lvl 3 (sample),95.50,\n99213,Office visit est lvl 3 (sample),99.00,25\n99214,Office visit est lvl 4 (sample),140.25,\n93000,Electrocardiogram complete (sample),18.10,\n71046,Chest x-ray 2 views (sample),30.00,\n"},
  {name:"sample-crosswalk.csv",text:"ICD-10 Code,Internal Category,Note\nE11.9,Diabetes sample category,Synthetic\nE11.65,Diabetes sample category,Synthetic\nI10,Hypertension sample category,Synthetic\n"}
];
function mountMulti(el){
  css();
  var store=MS.newStore(),lastRes=null,busy=null;
  el.innerHTML=PRIV+'<div class="of-note">Drop your own CDM, fee schedules, payer rule lists, NCCI or MUE tables and crosswalks (xlsx, xls, csv). Every sheet is indexed together in this tab. Nothing is bundled and nothing leaves your device.</div>'+
  '<div class="of-drop" data-r="drop"><b>Drop spreadsheets here (several at once)</b><button type="button" class="of-btn pri" data-r="pick">Choose files</button> <button type="button" class="of-btn" data-r="sample">Load synthetic sample</button> <button type="button" class="of-btn" data-r="clear">Remove all</button><input type="file" data-r="file" multiple hidden accept=".xlsx,.xlsm,.xlsb,.xls,.ods,.csv,.tsv,.txt"></div>'+
  '<div data-r="msg"></div><div data-r="stat" class="of-status"></div><div data-r="sheets"></div>'+
  '<div class="mc-h">Look up codes</div>'+
  '<textarea class="mc-ta" data-r="codes" spellcheck="false" placeholder="One per line or separated by commas or spaces. Examples: 99213, E11.9, 99213-25, 99213-99215, E11*, J1?00, 0450"></textarea>'+
  '<div class="of-bar"><button type="button" class="of-btn pri" data-r="go">Look up</button><label class="of-note"><input type="checkbox" data-r="issues"> Only show codes with a problem (not found, disagreement, missing from a sheet)</label><label class="of-note"><input type="checkbox" data-r="xamt"> Also compare differently named price columns</label><button type="button" class="of-btn" data-r="exp">Export results CSV</button></div>'+
  '<div data-r="sum" class="mc-cards"></div><div data-r="nf"></div><div data-r="out"></div>'+
  '<div class="mc-h">Fuzzy description search</div>'+
  '<div class="of-bar"><input class="of-in" data-r="fq" placeholder="e.g. office visit established" style="min-width:260px;flex:1"><button type="button" class="of-btn pri" data-r="fgo">Search descriptions</button></div><div data-r="fout"></div>';
  var $=function(s){return el.querySelector(s);};
  var fgrid=grid($('[data-r="fout"]'),[
    {label:"Match",num:true,val:function(r){return r.score;},fmt:function(r){return Math.round(r.score*100)+"%";}},
    {label:"Code",val:function(r){return r.code;}},{label:"Description",val:function(r){return r.desc;}},
    {label:"File / sheet",val:function(r){return r.label;}},{label:"Row",num:true,val:function(r){return r.row;}},
    {label:"Use",html:true,val:function(){return "";},fmt:function(r){return '<button type="button" class="of-btn" data-add="'+esc(r.code)+'">Add to lookup</button>';}}
  ],{empty:"No description matched. Try fewer or shorter words."});

  function renderSheets(){
    var sheets=store.sheets,host=$('[data-r="sheets"]');
    if(!sheets.length){host.innerHTML="";$('[data-r="stat"]').textContent="No files loaded yet.";return;}
    var h='<div class="mc-grid"><table class="mc-tbl"><thead><tr><th>Use</th><th>File / sheet</th><th>Rows</th><th>First row is header</th><th>Code column(s)</th><th></th></tr></thead><tbody>';
    sheets.forEach(function(sh,i){
      var cur=sh.sel||"auto";
      var opts='<option value="auto"'+(cur==="auto"?" selected":"")+">Auto: "+esc(sh.codeCols.length?sh.codeCols.map(function(c){return sh.headers[c]+" ("+colName(c)+")";}).join(", "):"none found")+"</option>";
      sh.headers.forEach(function(hd,c){opts+='<option value="'+c+'"'+(String(cur)===String(c)?" selected":"")+">"+esc(hd)+" ("+colName(c)+")</option>";});
      opts+='<option value="all"'+(cur==="all"?" selected":"")+'>All code-like columns</option><option value="none"'+(cur==="none"?" selected":"")+">None (skip this sheet)</option>";
      h+='<tr><td><input type="checkbox" data-i="'+i+'" data-k="use"'+(sh.active?" checked":"")+' aria-label="Use this sheet"></td><td>'+esc(sh.label)+'</td><td class="n">'+Math.max(0,sh.rows.length-sh.dataStart)+'</td>'+
        '<td><input type="checkbox" data-i="'+i+'" data-k="hdr"'+(sh.hasHeader?" checked":"")+' aria-label="First row is header"></td>'+
        '<td><select class="of-sel" data-i="'+i+'" data-k="col">'+opts+'</select></td><td><button type="button" class="of-btn" data-i="'+i+'" data-k="rm">Remove</button></td></tr>';
    });
    host.innerHTML=h+"</tbody></table></div>";
    var s=store.stats();
    $('[data-r="stat"]').innerHTML='<span>'+s.sheets+" sheet(s)</span><span>"+s.rows.toLocaleString("en-US")+" data rows</span><span>"+s.codes.toLocaleString("en-US")+" distinct codes indexed</span>"+(s.active<s.sheets?'<span>'+(s.sheets-s.active)+" sheet(s) not indexed</span>":"");
  }
  $('[data-r="sheets"]').addEventListener("change",function(e){
    var t=e.target,i=+t.dataset.i,k=t.dataset.k,sh=store.sheets[i];if(!sh)return;
    if(k==="use"){sh.active=t.checked;store.reindex();}
    else if(k==="hdr"){store.setHeader(sh,t.checked);sh.sel="auto";}
    else if(k==="col"){
      var v=t.value;sh.sel=v;
      if(v==="auto"){var d=MS.detectSheet(sh.rows,sh.hasHeader);sh.codeCols=d.codeCols.slice();sh.auto=true;store.reindex();}
      else if(v==="all")store.setCodeCols(sh,store.allCodeLikeCols(sh));
      else if(v==="none")store.setCodeCols(sh,[]);
      else store.setCodeCols(sh,[+v]);
    }
    renderSheets();if(lastRes)run();
  });
  $('[data-r="sheets"]').addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest('button[data-k="rm"]');if(!b)return;
    store.sheets.splice(+b.dataset.i,1);store.reindex();renderSheets();if(lastRes)run();
  });
  function addSheets(file,sheets){
    store.removeFile(file);
    var n=0;
    sheets.forEach(function(s){if(s.rows.some(function(r){return r.some(function(c){return str(c).trim()!=="";});})){store.addSheet(s);n++;}});
    return n;
  }
  function addFiles(files){
    var msgs=[],p=Promise.resolve();
    files.forEach(function(f){
      p=p.then(function(){msg($('[data-r="msg"]'),"Reading "+f.name+" ...","");return new Promise(function(r){setTimeout(r,0);});}).then(function(){
        return MS.readSheetsFromFile(f,UI).then(function(sheets){var n=addSheets(f.name,sheets);msgs.push({ok:true,t:f.name+": "+n+" sheet(s) read"});},function(e){msgs.push({ok:false,t:f.name+": could not read ("+(e&&e.message||e)+")"});});
      });
    });
    return p.then(function(){
      store.reindex();renderSheets();
      var bad=msgs.filter(function(m){return !m.ok;});
      msg($('[data-r="msg"]'),msgs.map(function(m){return m.t;}).join(". "),bad.length?"err":"ok");
      if(lastRes)run();
    });
  }
  UI.dropzone($('[data-r="drop"]'),$('[data-r="file"]'),function(files){busy=addFiles(files);});
  $('[data-r="pick"]').addEventListener("click",function(){$('[data-r="file"]').click();});
  $('[data-r="clear"]').addEventListener("click",function(){store.clear();lastRes=null;renderSheets();$('[data-r="out"]').innerHTML="";$('[data-r="sum"]').innerHTML="";$('[data-r="nf"]').innerHTML="";msg($('[data-r="msg"]'),"");});
  $('[data-r="sample"]').addEventListener("click",function(){
    SAMPLE_FILES.forEach(function(f){store.removeFile(f.name);store.addSheet({file:f.name,name:"",rows:MS.parseCSV(f.text,null,true),firstRowNo:1});});
    store.reindex();renderSheets();msg($('[data-r="msg"]'),"Loaded 4 synthetic files. The prices and descriptions are made up for practice and are not real.","ok");
    $('[data-r="codes"]').value="99213\n99213-25\n99214\nE11*\n71045-71046\n99999";
  });
  function groupHtml(g,title,it){
    var disSet={};
    g.disagreements.forEach(function(d){d.values.forEach(function(v){disSet[v.label+"|"+v.row+"|"+v.header]=1;});});
    var cls=!g.found?"bad":(g.disagreements.length?"warn":g.missingFrom.length?"warn":"good");
    var h='<div class="mc-res '+cls+'"><div class="mc-ch"><b>'+esc(title)+"</b>";
    if(g.found){
      h+='<span class="mc-b info">'+g.matches.length+" row(s) in "+new Set(g.matches.map(function(m){return m.si;})).size+" sheet(s)</span>";
      if(g.disagreements.length)h+='<span class="mc-b warn">Disagreement</span>';
      if(g.missingFrom.length)h+='<span class="mc-b warn">Missing from '+g.missingFrom.length+" sheet(s)</span>";
      if(!g.disagreements.length&&!g.missingFrom.length)h+='<span class="mc-b good">Consistent</span>';
    }else h+='<span class="mc-b bad">Not found</span>';
    h+="</div>";
    if(it&&it.mods&&it.mods.length)h+='<div class="of-note">Modifier requested: '+esc(it.mods.join("-"))+"</div>";
    g.disagreements.forEach(function(d){
      h+='<div class="mc-dl"><b>'+esc(d.header)+(d.mod?" (modifier "+esc(d.mod)+")":"")+" differs:</b> "+d.values.map(function(v){return esc(v.label)+" row "+v.row+" = <b>"+esc(v.value)+"</b>";}).join("; ")+"</div>";
    });
    if(g.missingFrom.length)h+='<div class="of-note"><b>Not in:</b> '+g.missingFrom.map(esc).join("; ")+"</div>";
    g.matches.forEach(function(m){
      h+='<div class="mc-m"><div class="mc-mh">'+esc(m.label)+" &middot; row "+m.row+(m.modNote?" &middot; "+esc(m.modNote):"")+'</div><div class="mc-fl">'+
        m.fields.map(function(f){return "<span"+(disSet[m.label+"|"+m.row+"|"+f.h]?' class="mc-dis"':"")+"><i>"+esc(f.h)+"</i>"+esc(f.v)+"</span>";}).join("")+"</div></div>";
    });
    return h+"</div>";
  }
  function renderResults(){
    var res=lastRes;if(!res)return;
    var S=res.stats;
    cards($('[data-r="sum"]'),[["Codes asked",String(S.queries)],["Found",String(S.found),"",S.found?"good":""],["Not found",String(S.notFound),"",S.notFound?"bad":"good"],["With disagreement",String(S.disagree),"same code, different value",S.disagree?"warn":"good"],["Missing from a sheet",String(S.gaps),"found elsewhere",S.gaps?"warn":"good"]]);
    $('[data-r="nf"]').innerHTML=res.notFound.length?'<div class="mc-msg err"><b>Not found in any loaded sheet ('+res.notFound.length+'):</b> '+esc(res.notFound.join(", "))+"</div>":"";
    var only=$('[data-r="issues"]').checked,h="",shown=0,CAP=200;
    res.items.forEach(function(it){
      if(it.kind==="bad"){h+='<div class="mc-res bad"><b>'+esc(it.raw)+'</b> <span class="mc-b bad">Could not read</span>'+(it.note?' <span>'+esc(it.note)+'</span>':"")+'</div>';return;}
      if(it.kind==="code"){
        var g=it.groups[0];
        if(only&&g.found&&!g.disagreements.length&&!g.missingFrom.length)return;
        if(shown++<CAP)h+=groupHtml(g,it.raw+(g.key!==it.raw.toUpperCase()?"  (matched as "+g.key+")":""),it);
        return;
      }
      var hdr='<div class="mc-h">'+esc(it.raw)+" ("+it.kind+"): "+it.total+" code(s) found"+(it.truncated?", showing the first "+it.groups.length:"")+"</div>";
      var sub="";
      if(!it.groups.length)sub='<div class="mc-res bad"><span class="mc-b bad">Not found</span> No loaded code matches this '+it.kind+".</div>";
      it.groups.forEach(function(g){
        if(only&&g.found&&!g.disagreements.length&&!g.missingFrom.length)return;
        if(shown++<CAP)sub+=groupHtml(g,g.key,it);
      });
      h+=hdr+sub;
    });
    if(shown>CAP)h+='<div class="mc-msg">Showing the first '+CAP+" cards. Export the CSV for everything.</div>";
    $('[data-r="out"]').innerHTML=h||'<div class="mc-msg ok">Nothing to show with this filter.</div>';
  }
  function run(){
    if(!store.stats().codes){msg($('[data-r="msg"]'),"Load at least one file with a code column first.","err");return;}
    lastRes=store.lookup($('[data-r="codes"]').value,{crossAmount:$('[data-r="xamt"]').checked});
    renderResults();
  }
  $('[data-r="go"]').addEventListener("click",run);
  $('[data-r="issues"]').addEventListener("change",renderResults);
  $('[data-r="xamt"]').addEventListener("change",function(){if(lastRes)run();});
  $('[data-r="exp"]').addEventListener("click",function(){if(!lastRes){msg($('[data-r="msg"]'),"Run a lookup first.","err");return;}dl(MS.lookupRows(lastRes,store),"code-lookup-results.csv");});
  function fuzzy(){fgrid.set(store.fuzzy($('[data-r="fq"]').value));}
  $('[data-r="fgo"]').addEventListener("click",fuzzy);
  $('[data-r="fq"]').addEventListener("keydown",function(e){if(e.key==="Enter")fuzzy();});
  $('[data-r="fout"]').addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-add]");if(!b)return;
    var ta=$('[data-r="codes"]');ta.value=(ta.value?ta.value.replace(/\s+$/,"")+"\n":"")+b.dataset.add;
  });
  el.__ms={store:store,addFiles:function(f){busy=addFiles(f);return busy;},run:run,result:function(){return lastRes;},fuzzy:fuzzy};
}

/* ================================================================== 2. Charge capture and CDM audit */
var CH_LINE_SPECS=[
  {k:"date",label:"Service date",re:/date|dos/i},{k:"rev",label:"Revenue code",re:/rev/i},{k:"code",label:"Charge or CPT code",re:/code|cpt|hcpcs|proc|item|^service/i},{k:"mod",label:"Modifier",re:/^mod/i},
  {k:"units",label:"Units",re:/\bunits?\b|qty|quantity|^count$/i},{k:"dept",label:"Department",re:/dept|department|cost\s*center|location/i},
  {k:"enc",label:"Encounter or account",re:/enc|visit|acct|account|claim|\bfin\b|csn/i},{k:"charge",label:"Charge amount",re:/charge|amount|price|gross|total|\$/i}
];
var CH_CDM_SPECS=[
  {k:"desc",label:"Description",re:/desc|name/i},{k:"rev",label:"Revenue code",re:/rev/i},{k:"code",label:"Code",re:/code|cpt|hcpcs|proc|item|^service/i},{k:"mod",label:"Modifier",re:/^mod/i},{k:"price",label:"CDM price",re:/price|charge|amount|gross|fee|rate|\$/i}
];
var CH_SAMPLE_LINES="Encounter,Service Date,Dept,Charge Code,Modifier,Units,Charge,Revenue Code\nE1001,2026-01-05,Clinic,99213,,1,150.00,0510\nE1001,2026-01-05,Clinic,99213,,1,150.00,0510\nE1002,2026-01-05,Lab,36415,,1,10.00,0300\nE1003,2026-01-06,Cardiology,93000,,1,0,0730\nE1004,2026-01-06,Clinic,99214,25,1,210.00,\nE1005,2026-01-07,Pharmacy,J1100,,12,240.00,0636\nE1006,2026-01-07,Clinic,77777,,1,80.00,0510\nE1007,2026-01-08,Clinic,99213,25,1,150.00,0510\n";
var CH_SAMPLE_CDM="Charge Code,Description,Price,Revenue Code\n99213,Office visit established level 3 (sample),150.00,0510\n99214,Office visit established level 4 (sample),210.00,0510\n93000,ECG tracing (sample),45.00,0730\n36415,Venipuncture (sample),12.00,0300\nJ1100,Dexamethasone injection (sample),20.00,0636\n";
function mountCharge(el){
  css();
  el.innerHTML=PRIV+'<div class="of-note">Compare charge lines to your own CDM or expected-charge list. Both inputs are yours; no price list is bundled.</div>'+
  '<div class="mc-2"><div><div class="mc-h">1. Charge or encounter lines</div><div data-r="inL"></div><div class="mc-row" data-r="mapL"></div></div>'+
  '<div><div class="mc-h">2. CDM or expected charge per service</div><div data-r="inC"></div><div class="mc-row" data-r="mapC"></div></div></div>'+
  '<div class="mc-h">Checks</div><div class="mc-row">'+
  field("Price tolerance $",'<input class="of-in" data-r="tabs" value="0.01" inputmode="decimal">')+field("or tolerance % of expected",'<input class="of-in" data-r="tpct" value="0" inputmode="decimal">')+
  field("The charge column is",'<select class="of-sel" data-r="cis"><option value="total">the line total</option><option value="unit">the price per unit</option></select>')+
  field("Units outliers",'<select class="of-sel" data-r="um"><option value="off">Off</option><option value="max">Above a fixed limit</option><option value="pct">Above a percentile per code</option></select>')+
  field("Fixed limit (units)",'<input class="of-in" data-r="umax" value="10" inputmode="numeric">')+field("Percentile",'<input class="of-in" data-r="upct" value="99" inputmode="decimal">')+field("Min lines per code for percentile",'<input class="of-in" data-r="umin" value="10" inputmode="numeric">')+
  field("Modifiers that need a companion line",'<input class="of-in" data-r="comp" value="25,59,XE,XS,XP,XU" style="min-width:160px">')+
  '<label class="of-note"><input type="checkbox" data-r="dmod" checked> Different modifiers make lines different when checking duplicates</label></div>'+
  '<div class="of-bar"><button type="button" class="of-btn pri" data-r="run">Run audit</button><button type="button" class="of-btn" data-r="exf">Export findings CSV</button><button type="button" class="of-btn" data-r="exa">Export all lines CSV</button></div>'+
  '<div data-r="msg"></div><div class="mc-cards" data-r="cards"></div><div class="mc-h">By finding type</div><div data-r="bytype"></div><div class="mc-h">By department</div><div data-r="bydept"></div>'+
  '<div class="mc-h">Findings</div><div class="of-bar"><select class="of-sel" data-r="ft"><option value="">All finding types</option></select><span class="of-note" data-r="fc"></span></div><div data-r="grid"></div>';
  var $=function(s){return el.querySelector(s);};
  var L=null,C=null,mapL={},mapC={},out=null;
  var types=Object.keys(MS.CA_TYPES);
  $('[data-r="ft"]').innerHTML+=types.map(function(t){return '<option value="'+t+'">'+esc(MS.CA_TYPES[t])+"</option>";}).join("");
  var gr=grid($('[data-r="grid"]'),[
    {label:"Row",num:true,val:function(f){return f.row;}},{label:"Finding",val:function(f){return MS.CA_TYPES[f.type];}},{label:"Encounter",val:function(f){return f.enc;}},{label:"Code",val:function(f){return f.code;}},
    {label:"Dept",val:function(f){return f.dept;}},{label:"Date",val:function(f){return f.date;}},{label:"Units",num:true,val:function(f){return f.units;}},
    {label:"Charge",num:true,val:function(f){return f.charge==null?-1:f.charge;},fmt:function(f){return f.charge==null?"":money(f.charge);}},
    {label:"Impact",num:true,val:function(f){return f.impact;},fmt:function(f){return f.impact?money(f.impact):"";}},{label:"Detail",val:function(f){return f.detail;}}
  ],{rowCls:function(f){return f.type==="ZERO_CHARGE"||f.type==="PRICE_MISMATCH"||f.type==="DUPLICATE"||f.type==="INVALID_LINE"?"r-bad":"r-warn";},onRender:function(a,b){$('[data-r="fc"]').textContent=a+" of "+b+" findings";},empty:"No findings."});
  var gt=grid($('[data-r="bytype"]'),[{label:"Finding",val:function(r){return r.name;}},{label:"Lines",num:true,val:function(r){return r.count;}},{label:"Dollar impact",num:true,val:function(r){return r.impact;},fmt:function(r){return r.note?r.note:money(r.impact);}}],{empty:"Run the audit."});
  var gd=grid($('[data-r="bydept"]'),[{label:"Department",val:function(r){return r.dept;}},{label:"Lines",num:true,val:function(r){return r.lines;}},{label:"Lines flagged",num:true,val:function(r){return r.flagged;}},{label:"Findings",num:true,val:function(r){return r.findings;}},{label:"Charges",num:true,val:function(r){return r.charges;},fmt:function(r){return money(r.charges);}}],{empty:"Run the audit."});
  tableInput($('[data-r="inL"]'),{label:"Drop charge lines (CSV or xlsx)",sample:function(){return CH_SAMPLE_LINES;},onData:function(t){L=t;mapL=MS.autoMap(t.headers,CH_LINE_SPECS);mapper($('[data-r="mapL"]'),CH_LINE_SPECS,t.headers,mapL,run);run();},onClear:function(){L=null;out=null;$('[data-r="mapL"]').innerHTML="";}});
  tableInput($('[data-r="inC"]'),{label:"Drop CDM or price list (CSV or xlsx)",sample:function(){return CH_SAMPLE_CDM;},onData:function(t){C=t;mapC=MS.autoMap(t.headers,CH_CDM_SPECS);mapper($('[data-r="mapC"]'),CH_CDM_SPECS,t.headers,mapC,run);run();},onClear:function(){C=null;$('[data-r="mapC"]').innerHTML="";}});
  function cell(r,i){return i>=0?r[i]:"";}
  function run(){
    if(!L){return;}
    var lines=L.rows.map(function(r,i){return{row:i+2,enc:cell(r,mapL.enc),code:cell(r,mapL.code),mod:cell(r,mapL.mod),units:cell(r,mapL.units),dept:cell(r,mapL.dept),date:cell(r,mapL.date),charge:cell(r,mapL.charge),rev:cell(r,mapL.rev)};});
    var cdm=C?C.rows.map(function(r){return{code:cell(r,mapC.code),mod:cell(r,mapC.mod),price:cell(r,mapC.price),rev:cell(r,mapC.rev),desc:cell(r,mapC.desc)};}):[];
    var o={tolAbs:numIn($('[data-r="tabs"]').value,0.01),tolPct:numIn($('[data-r="tpct"]').value,0),chargeIs:$('[data-r="cis"]').value,unitsMode:$('[data-r="um"]').value,maxUnits:numIn($('[data-r="umax"]').value,null),pct:numIn($('[data-r="upct"]').value,99),minSample:numIn($('[data-r="umin"]').value,10),
      companionMods:$('[data-r="comp"]').value.split(/[\s,;]+/).filter(Boolean),dupWithMod:$('[data-r="dmod"]').checked,hasRev:mapL.rev>=0};
    out=MS.chargeAudit(lines,cdm,o);
    var S=out.summary,w=[];
    if(mapL.code<0)w.push("Map the charge code column.");
    if(mapL.charge<0)w.push("Map the charge amount column.");
    if(!C)w.push("No CDM loaded: the not-in-CDM and price checks are skipped.");
    if(!S.hasEnc)w.push("No encounter column found: the duplicate and companion-modifier checks are skipped.");
    if(S.cdmConflicts)w.push(S.cdmConflicts+" CDM code(s) appear more than once with different prices. The first price is used.");
    if(S.skipped)w.push(S.skipped+" blank line(s) were skipped.");
    $('[data-r="msg"]').innerHTML=w.map(function(x){return '<div class="mc-msg">'+esc(x)+"</div>";}).join("");
    cards($('[data-r="cards"]'),[["Lines",String(S.lines),money(S.totalCharges)+" charged"],["Lines flagged",String(S.flaggedLines),S.findings+" finding(s)",S.flaggedLines?"warn":"good"],
      ["Possible under-recovery",money(S.underRecovery),"zero charges plus undercharges",S.underRecovery>0?"bad":"good"],["Possible over-billing exposure",money(S.overExposure),"overcharges, duplicates, units outliers",S.overExposure>0?"bad":"good"],
      ["Charges not in CDM",money(S.unpriced),out.byType.NOT_IN_CDM.count+" line(s)",S.unpriced>0?"warn":"good"]]);
    gt.set(types.map(function(t){var b=out.byType[t];return{name:MS.CA_TYPES[t],count:b.count,impact:b.impact,note:t==="PRICE_MISMATCH"?"over "+money(b.over)+", under "+money(Math.abs(b.under))+", net "+money(b.impact):""};}));
    gd.set(out.byDept);
    gr.set(out.findings);applyFt();
  }
  function applyFt(){var v=$('[data-r="ft"]').value;gr.filter(v?function(f){return f.type===v;}:null);}
  $('[data-r="ft"]').addEventListener("change",applyFt);
  $('[data-r="run"]').addEventListener("click",function(){if(!L)msg($('[data-r="msg"]'),"Load the charge lines first.","err");else run();});
  ["tabs","tpct","cis","um","umax","upct","umin","comp","dmod"].forEach(function(k){var e=$('[data-r="'+k+'"]');e.addEventListener("change",run);e.addEventListener("input",run);});
  $('[data-r="exf"]').addEventListener("click",function(){
    if(!out)return;
    var rows=[["Row","Finding","Encounter","Code","Dept","Date","Units","Charge","Dollar impact","Detail"]];
    out.findings.forEach(function(f){rows.push([f.row,MS.CA_TYPES[f.type],f.enc,f.code,f.dept,f.date,f.units,f.charge==null?"":f.charge,f.impact,f.detail]);});
    rows.push([]);rows.push(["","Possible under-recovery","","","","","","",out.summary.underRecovery,""]);rows.push(["","Possible over-billing exposure","","","","","","",out.summary.overExposure,""]);rows.push(["","Charges not in CDM","","","","","","",out.summary.unpriced,""]);
    dl(rows,"charge-audit-findings.csv");
  });
  $('[data-r="exa"]').addEventListener("click",function(){
    if(!out)return;
    var rows=[["Row","Encounter","Code","Modifier","Units","Dept","Date","Charge","Revenue code","Flags"]];
    out.lines.forEach(function(l){rows.push([l.row,l.enc,l.code,l.mods.join("-"),l.units,l.dept,l.date,l.charge==null?"":l.charge,l.revRaw,l.flags.map(function(t){return MS.CA_TYPES[t];}).join("; ")]);});
    dl(rows,"charge-audit-all-lines.csv");
  });
  el.__ca={run:run,result:function(){return out;}};
}

/* ================================================================== 3. Modifier and edit checker */
var MC_SAMPLE_PTP="Column 1,Column 2,Effective Date,Deletion Date,Modifier\n99213,36415,20200101,*,1\n99214,93000,20200101,*,1\n93000,36415,20200101,*,0\n11042,97597,20200101,*,1\n71046,71045,20200101,*,9\n";
var MC_SAMPLE_MUE="Code,MUE,MAI\n99213,1,3\n36415,2,1\n93000,1,2\nJ1100,8,1\n";
var MC_SAMPLE_ENC="99214-25\n93000\n36415 x3\n36415\n93000\nJ1100 x12\n";
function mountModCheck(el){
  css();
  el.innerHTML='<div class="mc-assist">Assistive only. This does not replace the CMS NCCI policy manual, payer policy or coder judgment. The tool only applies the edit tables you load. Where a CMS definition matters, it says "see CMS definition".</div>'+PRIV+
  '<div class="mc-2"><div><div class="mc-h">1. Edit table (column 1, column 2, modifier indicator)</div><div data-r="inP"></div><div class="of-note" data-r="pst"></div></div>'+
  '<div><div class="mc-h">2. MUE table (code, MUE, adjudication indicator)</div><div data-r="inM"></div><div class="of-note" data-r="mst"></div></div></div>'+
  '<div class="mc-row">'+field("Date of service (optional, filters edits by effective and deletion date)",'<input class="of-in" data-r="dos" placeholder="2026-01-15" style="min-width:200px">')+field("Modifiers treated as bypass modifiers (editable)",'<input class="of-in" data-r="byp" style="min-width:320px">')+'</div>'+
  '<div class="mc-h">3. Encounter lines</div><div class="of-note">One line per service: code, then any modifiers, then units. Examples: 99214-25, 36415 x3, J1100 x12, 93000 59 2. After a letter code such as J1100, a bare two-digit number is read as units (J1100 12 = 12 units), never as a modifier; hyphenate a modifier (J1100-JW). Use xNN for two-digit units after a numeric code.</div>'+
  '<textarea class="mc-ta" data-r="enc" spellcheck="false" placeholder="99214-25&#10;93000&#10;36415 x3"></textarea>'+
  '<div class="of-bar"><button type="button" class="of-btn pri" data-r="go">Check encounter</button><button type="button" class="of-btn" data-r="fill">Fill synthetic sample lines</button><button type="button" class="of-btn" data-r="exp">Export results CSV</button></div>'+
  '<div data-r="msg"></div><div class="mc-cards" data-r="cards"></div><div data-r="out"></div>';
  var $=function(s){return el.querySelector(s);};
  $('[data-r="byp"]').value=MS.BYPASS_DEFAULT;
  var ptp=null,mue=null,last=null,lastLines=null;
  tableInput($('[data-r="inP"]'),{label:"Drop edit table CSV or xlsx",sampleLabel:"Load synthetic edit table",sample:function(){return MC_SAMPLE_PTP;},
    onData:function(t,name,raw){ptp=MS.parsePTP(raw);$('[data-r="pst"]').textContent=ptp.count.toLocaleString("en-US")+" edit pair(s) loaded"+(ptp.warn.length?". "+ptp.warn.join(" "):"")+(ptp.skipped?". "+ptp.skipped+" row(s) skipped.":"");},onClear:function(){ptp=null;$('[data-r="pst"]').textContent="";}});
  tableInput($('[data-r="inM"]'),{label:"Drop MUE table CSV or xlsx",sampleLabel:"Load synthetic MUE table",sample:function(){return MC_SAMPLE_MUE;},
    onData:function(t,name,raw){mue=MS.parseMUE(raw);$('[data-r="mst"]').textContent=mue.count.toLocaleString("en-US")+" MUE row(s) loaded"+(mue.warn.length?". "+mue.warn.join(" "):"");},onClear:function(){mue=null;$('[data-r="mst"]').textContent="";}});
  function badge(sev){return sev==="conflict"?'<span class="mc-b bad">Conflict</span>':sev==="review"?'<span class="mc-b warn">Review</span>':'<span class="mc-b info">Info</span>';}
  function run(){
    var enc=MS.parseEncounter($('[data-r="enc"]').value);
    if(!enc.lines.length){msg($('[data-r="msg"]'),"Add at least one encounter line.","err");return;}
    if(!ptp&&!mue){msg($('[data-r="msg"]'),"Load an edit table or an MUE table first. Nothing is bundled.","err");return;}
    lastLines=enc.lines;
    last=MS.checkEncounter(enc.lines,ptp,mue,{dos:$('[data-r="dos"]').value,bypass:$('[data-r="byp"]').value});
    if(last.error){msg($('[data-r="msg"]'),last.error,"err");$('[data-r="cards"]').innerHTML="";$('[data-r="out"]').innerHTML="";return;}
    var allWarn=enc.warn.concat(last.warnings||[]);
    msg($('[data-r="msg"]'),allWarn.join(" "),allWarn.length?"":"");
    var C=last.counts;
    cards($('[data-r="cards"]'),[["Lines read",String(enc.lines.length)],["Pair conflicts",String(C.conflict),"indicator 0",C.conflict?"bad":"good"],["To review",String(C.review),"",C.review?"warn":"good"],["Information",String(C.info)]]);
    var h='<div class="mc-h">Edit pairs</div>';
    h+=last.conflicts.length?last.conflicts.map(function(c){return '<div class="mc-res '+(c.sev==="conflict"?"bad":c.sev==="review"?"warn":"good")+'">'+badge(c.sev)+" Lines "+c.line1+" and "+c.line2+": "+esc(c.text)+"</div>";}).join(""):(ptp?'<div class="mc-msg ok">No edit pairs found in the table you loaded for these lines.</div>':'<div class="mc-msg">No edit table loaded.</div>');
    h+='<div class="mc-h">MUE</div>';
    h+=last.mue.length?last.mue.map(function(c){return '<div class="mc-res '+(c.sev==="review"?"warn":"good")+'">'+badge(c.sev)+" "+esc(c.text)+"</div>";}).join(""):(mue?'<div class="mc-msg ok">No MUE exceedance found against the table you loaded.</div>':'<div class="mc-msg">No MUE table loaded.</div>');
    h+='<div class="mc-h">Duplicate lines</div>';
    h+=last.dups.length?last.dups.map(function(c){return '<div class="mc-res warn">'+badge("review")+" "+esc(c.text)+"</div>";}).join(""):'<div class="mc-msg ok">No duplicate lines.</div>';
    if(last.suggestions.length)h+='<div class="mc-h">Modifier candidates to review (suggestions only)</div>'+last.suggestions.map(function(t){return '<div class="mc-res">'+esc(t)+"</div>";}).join("");
    if(last.info.length)h+=last.info.map(function(t){return '<div class="of-note">'+esc(t)+"</div>";}).join("");
    $('[data-r="out"]').innerHTML=h;
  }
  $('[data-r="go"]').addEventListener("click",run);
  $('[data-r="fill"]').addEventListener("click",function(){$('[data-r="enc"]').value=MC_SAMPLE_ENC;});
  $('[data-r="exp"]').addEventListener("click",function(){
    if(!last)return;
    var rows=[["Kind","Severity","Lines","Detail"]];
    last.conflicts.forEach(function(c){rows.push(["Edit pair",c.sev,c.line1+" and "+c.line2,c.text]);});
    last.mue.forEach(function(c){rows.push(["MUE",c.sev,c.line,c.text]);});
    last.dups.forEach(function(c){rows.push(["Duplicate","review",c.line,c.text]);});
    last.suggestions.forEach(function(t){rows.push(["Suggestion (review only)","","",t]);});
    dl(rows,"modifier-check-results.csv");
  });
  el.__mc={run:run,result:function(){return last;},setTables:function(p,m){ptp=p;mue=m;}};
}

/* ================================================================== 4. E/M level helper */
var EM_PROB=[[0,"One self-limited or minor problem"],[1,"Two or more self-limited or minor problems"],[1,"One stable chronic illness"],[1,"One acute, uncomplicated illness or injury"],
  [2,"One or more chronic illnesses with exacerbation, progression or treatment side effects"],[2,"Two or more stable chronic illnesses"],[2,"One undiagnosed new problem with uncertain prognosis"],[2,"One acute illness with systemic symptoms"],[2,"One acute complicated injury"],
  [3,"One or more chronic illnesses with severe exacerbation, progression or side effects"],[3,"One acute or chronic illness or injury that poses a threat to life or bodily function"]];
var EM_RISK=[[0,"Minimal risk of morbidity from additional testing or treatment"],[1,"Low risk of morbidity from additional testing or treatment"],
  [2,"Prescription drug management"],[2,"Decision about minor surgery with identified patient or procedure risk factors"],[2,"Decision about elective major surgery without identified risk factors"],[2,"Diagnosis or treatment significantly limited by social determinants of health"],
  [3,"Drug therapy requiring intensive monitoring for toxicity"],[3,"Decision about elective major surgery with identified risk factors"],[3,"Decision about emergency major surgery"],[3,"Decision about hospitalization or escalation of hospital-level care"],[3,"Decision not to resuscitate, or to de-escalate care because of poor prognosis"],[3,"Parenteral controlled substances"]];
function mountEM(el){
  css();
  var LV=MS.EM_LEVELS;
  function checks(list,k){return list.map(function(x,i){return '<label class="mc-chk"><input type="checkbox" data-k="'+k+'" data-lv="'+x[0]+'"><span>'+esc(x[1])+' <span class="of-note">(reaches '+LV[x[0]].toLowerCase()+")</span></span></label>";}).join("");}
  var tt=MS.EM_TIME_DEFAULT;
  function timeInputs(codes){return codes.map(function(c){return field(c+" minimum minutes",'<input class="of-in" data-t="'+c+'" value="'+tt[c]+'" inputmode="numeric" style="min-width:70px;width:80px">');}).join("");}
  el.innerHTML='<div class="mc-assist">Documentation helper for office and outpatient E/M (2021 and later). Short paraphrase only, not AMA text. Confirm every threshold and rule against the current AMA CPT book and the payer before use.</div>'+PRIV+
  '<div class="mc-row">'+field("Patient type",'<select class="of-sel" data-r="pt"><option value="est">Established patient (99212 to 99215)</option><option value="new">New patient (99202 to 99205)</option></select>')+'</div>'+
  '<div class="mc-2"><div class="mc-res"><div class="mc-h">Problems addressed</div>'+checks(EM_PROB,"p")+'</div>'+
  '<div class="mc-res"><div class="mc-h">Data reviewed and analyzed</div>'+
  '<div class="mc-row">'+field("Unique external notes reviewed (each source once)",'<input class="of-in" type="number" min="0" step="1" value="0" data-d="notes" style="width:90px">')+field("Unique test results reviewed",'<input class="of-in" type="number" min="0" step="1" value="0" data-d="results" style="width:90px">')+field("Unique tests ordered",'<input class="of-in" type="number" min="0" step="1" value="0" data-d="orders" style="width:90px">')+'</div>'+
  '<label class="mc-chk"><input type="checkbox" data-d="historian"><span>Assessment needed an independent historian</span></label>'+
  '<label class="mc-chk"><input type="checkbox" data-d="interp"><span>Independent interpretation of a test performed by another clinician (not separately reported)</span></label>'+
  '<label class="mc-chk"><input type="checkbox" data-d="discuss"><span>Discussion of management or test interpretation with an external clinician or appropriate source</span></label>'+
  '<div class="of-note">Each unique test counts once, whether it is ordered, reviewed or both.</div></div>'+
  '<div class="mc-res"><div class="mc-h">Risk of patient management</div>'+checks(EM_RISK,"r")+'</div></div>'+
  '<div class="mc-h">Result by medical decision making</div><div data-r="res"></div>'+
  '<div class="mc-h">Total time on the date of the encounter</div>'+
  '<div class="of-note">Editable. Defaults are the commonly cited minimums and are labelled: confirm against current AMA CPT. Prolonged service codes follow separate rules and are not calculated here.</div>'+
  '<div class="mc-row">'+field("Total minutes",'<input class="of-in" data-r="mins" inputmode="numeric" style="width:90px">')+timeInputs(MS.EM_EST)+timeInputs(MS.EM_NEW)+'</div><div data-r="tres"></div>';
  var $=function(s){return el.querySelector(s);},$$=function(s){return Array.prototype.slice.call(el.querySelectorAll(s));};
  var last=null;
  function lvl(k){var m=-1,names=[];$$('input[data-k="'+k+'"]').forEach(function(c){if(c.checked){var v=+c.dataset.lv;if(v>m){m=v;}}});return Math.max(0,m);}
  function ticked(k){return $$('input[data-k="'+k+'"]').filter(function(c){return c.checked;}).map(function(c){return c.parentNode.textContent.replace(/\s*\(reaches.*$/,"");});}
  function dvals(){return{notes:+$('[data-d="notes"]').value||0,results:+$('[data-d="results"]').value||0,orders:+$('[data-d="orders"]').value||0,historian:$('[data-d="historian"]').checked,interp:$('[data-d="interp"]').checked,discuss:$('[data-d="discuss"]').checked};}
  function table(){var t={};$$('input[data-t]').forEach(function(i){t[i.dataset.t]=+i.value;});return t;}
  function run(){
    var pt=$('[data-r="pt"]').value,P=lvl("p"),R=lvl("r"),dv=dvals(),D=MS.dataLevel(dv),M=MS.mdmLevel(P,D,R),code=MS.emCode(pt,M);
    var anyInput=ticked("p").length||ticked("r").length||dv.notes||dv.results||dv.orders||dv.historian||dv.interp||dv.discuss;
    var frac=["notes","results","orders"].filter(function(k){return dv[k]&&Math.floor(dv[k])!==dv[k];});
    var met=[["Problems",P],["Data",D],["Risk",R]];
    var atLeast=met.filter(function(x){return x[1]>=M;}).map(function(x){return x[0];});
    var dl_=["None or minimal","Limited","Moderate","Extensive"];
    var h="";
    if(frac.length)h+='<div class="mc-msg err">Data counts must be whole numbers of items. Fractional counts ('+frac.join(", ")+') were rounded down; enter the number of unique items.</div>';
    if(!anyInput)h+='<div class="mc-msg">Nothing ticked yet. Tick the problems, data and risk elements documented for this visit; no MDM code is shown until something is ticked.</div>';
    h+='<div class="mc-cards">'+met.map(function(x,i){var names=i===2?LV[x[1]]:i===1?dl_[x[1]]:LV[x[1]];return '<div class="mc-card'+(anyInput&&x[1]>=M?" good":"")+'"><span>'+x[0]+"</span><b>"+esc(names)+"</b></div>";}).join("")+'<div class="mc-card warn"><span>MDM level</span><b>'+(anyInput?esc(LV[M]):"not yet")+'</b></div><div class="mc-card warn"><span>Code by MDM</span><b>'+(anyInput?code:"none yet")+"</b></div></div>";
    if(anyInput)h+='<div class="mc-res"><b>How it maps.</b> Two of the three elements must reach a level for that level to count. Here, '+atLeast.join(" and ")+" reach "+esc(LV[M].toLowerCase())+" or higher, so the MDM level is "+esc(LV[M].toLowerCase())+" and the code is "+code+".";
    if(anyInput&&M<3){h+=" To reach the next level, at least two elements would need to reach "+esc(LV[M+1].toLowerCase())+" in the documentation.";}
    if(anyInput)h+="</div>";
    var tk=ticked("p");if(tk.length)h+='<div class="of-note"><b>Problems ticked:</b> '+tk.map(esc).join("; ")+"</div>";
    tk=ticked("r");if(tk.length)h+='<div class="of-note"><b>Risk ticked:</b> '+tk.map(esc).join("; ")+"</div>";
    h+='<div class="of-note">Nothing ticked counts as the lowest level for that element. Code 99211 is not chosen by MDM and is not covered here.</div>';
    $('[data-r="res"]').innerHTML=h;
    var mins=MS.num($('[data-r="mins"]').value),tc=null,terr=MS.timeTableErrors(pt,table());
    if(mins!=null&&!terr.length)tc=MS.timeCode(pt,mins,table());
    var th="";
    if(terr.length)th='<div class="mc-msg err"><b>Time table not usable:</b> '+esc(terr.join("; "))+". Fix the thresholds; no time-based code is shown from an invalid table.</div>";
    else if(mins==null)th='<div class="of-note">Enter total minutes to see the time-based code.</div>';
    else if(!tc)th='<div class="mc-res warn">'+mins+" minutes is below the lowest time threshold for this patient type, so time does not support a listed level.</div>";
    else{th='<div class="mc-res good">Time supports <b>'+tc.code+"</b> ("+mins+" minutes, threshold "+table()[tc.code]+").</div>";
      if(tc.level>M)th+='<div class="of-note">Time reaches a higher level than MDM. Either MDM or total time may be used to select the level, if documented and allowed by your payer and the current AMA CPT.</div>';
      else if(tc.level<M)th+='<div class="of-note">MDM reaches a higher level than time. Either may be used, if documented.</div>';}
    $('[data-r="tres"]').innerHTML=th;
    last={patient:pt,problems:P,data:D,risk:R,mdm:anyInput?M:null,code:anyInput?code:null,time:tc&&tc.code};
  }
  el.addEventListener("change",run);el.addEventListener("input",run);
  run();
  el.__em={run:run,result:function(){return last;}};
}

/* ================================================================== 5. DRG weight calculator */
var DRG_T_SPECS=[{k:"weight",label:"Relative weight",re:/weight|relative|\brw\b/i},{k:"amlos",label:"AMLOS (optional)",re:/amlos|arith/i},{k:"gmlos",label:"GMLOS",re:/gmlos|geometric|\blos\b|mean/i},{k:"drg",label:"DRG",re:/drg|code|ms/i}];
var DRG_E_SPECS=[{k:"charges",label:"Charges",re:/charge|billed|gross/i},{k:"paid",label:"Paid (optional)",re:/paid|payment|reimb|actual/i},{k:"los",label:"LOS (days)",re:/\blos\b|length|days/i},{k:"drg",label:"DRG",re:/drg/i},{k:"id",label:"Encounter id (optional)",re:/\b(enc|encounter|acct|account|visit|claim|fin)\b|\bid\b|number/i}];
var DRG_SAMPLE_T="DRG,Weight,GMLOS\n001,5.0000,10.0\n002,2.0000,6.0\n003,1.0000,3.0\n";
var DRG_SAMPLE_E="Encounter,DRG,LOS,Charges\nA1,001,12,100000\nA2,002,4,30000\nA3,003,3,5000\nA4,999,5,20000\n";
function mountDrg(el){
  css();
  el.innerHTML='<div class="mc-assist">Weight times base rate only. No add-ons (teaching, disproportionate share, outlier payments, transfer or post-acute adjustments) are calculated. Nothing is bundled: bring your own weights.</div>'+PRIV+
  '<div class="mc-2"><div><div class="mc-h">1. DRG table (DRG, relative weight, GMLOS)</div><div data-r="inT"></div><div class="mc-row" data-r="mapT"></div></div>'+
  '<div><div class="mc-h">2. Encounters (DRG, LOS, charges)</div><div data-r="inE"></div><div class="mc-row" data-r="mapE"></div></div></div>'+
  '<div class="mc-h">3. Base rate and thresholds</div><div class="mc-row">'+field("Base rate (dollars per 1.0 weight)",'<input class="of-in" data-r="base" inputmode="decimal" placeholder="e.g. 6500">')+
  field("LOS flag: days above GMLOS",'<input class="of-in" data-r="ld" inputmode="decimal" placeholder="blank = off">')+field("LOS flag: multiple of GMLOS",'<input class="of-in" data-r="lm" inputmode="decimal" placeholder="e.g. 2">')+
  field("Short stay: below this multiple of GMLOS",'<input class="of-in" data-r="sm" inputmode="decimal" placeholder="e.g. 0.5">')+field("Charges above N x expected payment",'<input class="of-in" data-r="cr" inputmode="decimal" placeholder="e.g. 4">')+field("Charges above this dollar amount",'<input class="of-in" data-r="ca" inputmode="decimal" placeholder="e.g. 150000">')+'</div>'+
  '<div class="of-bar"><button type="button" class="of-btn pri" data-r="run">Calculate</button><button type="button" class="of-btn" data-r="ex1">Export encounters CSV</button><button type="button" class="of-btn" data-r="ex2">Export by DRG CSV</button><label class="of-note"><input type="checkbox" data-r="fl"> Show flagged only</label></div>'+
  '<div data-r="msg"></div><div class="mc-cards" data-r="cards"></div><div data-r="unm"></div><div class="mc-h">Encounters</div><div data-r="grid"></div><div class="mc-h">By DRG</div><div data-r="bydrg"></div>';
  var $=function(s){return el.querySelector(s);};
  var T=null,E=null,mT={},mE={},out=null;
  var g1=grid($('[data-r="grid"]'),[
    {label:"Row",num:true,val:function(r){return r.row;}},{label:"Encounter",val:function(r){return r.id;}},{label:"DRG",val:function(r){return r.drg;}},
    {label:"Weight",num:true,val:function(r){return r.weight==null?-1:r.weight;},fmt:function(r){return r.weight==null?"":r.weight.toFixed(4);}},
    {label:"Expected payment",num:true,val:function(r){return r.expected==null?-1:r.expected;},fmt:function(r){return r.expected==null?"":money(r.expected);}},
    {label:"LOS",num:true,val:function(r){return r.los==null?-1:r.los;},fmt:function(r){return r.los==null?"":String(r.los);}},{label:"GMLOS",num:true,val:function(r){return r.gmlos==null?-1:r.gmlos;},fmt:function(r){return r.gmlos==null?"":String(r.gmlos);}},
    {label:"LOS minus GMLOS",num:true,val:function(r){return r.losVar==null?-1e9:r.losVar;},fmt:function(r){return r.losVar==null?"":(r.losVar>0?"+":"")+r.losVar;}},
    {label:"Charges",num:true,val:function(r){return r.charges==null?-1:r.charges;},fmt:function(r){return r.charges==null?"":money(r.charges);}},
    {label:"Paid minus expected",num:true,val:function(r){return r.paidVar==null?-1e9:r.paidVar;},fmt:function(r){return r.paidVar==null?"":money(r.paidVar);}},
    {label:"Flags",val:function(r){return r.matched?r.flags.join("; "):"DRG not in your table";}}
  ],{rowCls:function(r){return !r.matched?"r-grey":r.flags.length?"r-warn":"";},empty:"Nothing to show."});
  var g2=grid($('[data-r="bydrg"]'),[{label:"DRG",val:function(r){return r.drg;}},{label:"Cases",num:true,val:function(r){return r.n;}},{label:"Weight",num:true,val:function(r){return r.weight;},fmt:function(r){return r.weight.toFixed(4);}},{label:"Expected payment",num:true,val:function(r){return r.expected==null?-1:r.expected;},fmt:function(r){return r.expected==null?"":money(r.expected);}},{label:"Avg LOS",num:true,val:function(r){return r.avgLos==null?-1:r.avgLos;},fmt:function(r){return r.avgLos==null?"":String(r.avgLos);}},{label:"GMLOS",num:true,val:function(r){return r.gmlos==null?-1:r.gmlos;},fmt:function(r){return r.gmlos==null?"":String(r.gmlos);}},{label:"Avg LOS minus GMLOS",num:true,val:function(r){return r.avgLosVar==null?-1e9:r.avgLosVar;},fmt:function(r){return r.avgLosVar==null?"":(r.avgLosVar>0?"+":"")+r.avgLosVar;}}],{empty:"Run the calculation."});
  tableInput($('[data-r="inT"]'),{label:"Drop your DRG weight table (CSV or xlsx)",sample:function(){return DRG_SAMPLE_T;},onData:function(t){T=t;mT=MS.autoMap(t.headers,DRG_T_SPECS);mapper($('[data-r="mapT"]'),DRG_T_SPECS,t.headers,mT,run);run();},onClear:function(){T=null;$('[data-r="mapT"]').innerHTML="";}});
  tableInput($('[data-r="inE"]'),{label:"Drop encounters (CSV or xlsx)",sample:function(){return DRG_SAMPLE_E;},onData:function(t){E=t;mE=MS.autoMap(t.headers,DRG_E_SPECS);mapper($('[data-r="mapE"]'),DRG_E_SPECS,t.headers,mE,run);run();},onClear:function(){E=null;$('[data-r="mapE"]').innerHTML="";}});
  function c(r,i){return i>=0?r[i]:"";}
  function run(){
    if(!T||!E){return;}
    var base=MS.num($('[data-r="base"]').value);
    var tbl=T.rows.map(function(r){return{drg:c(r,mT.drg),weight:c(r,mT.weight),gmlos:c(r,mT.gmlos),amlos:c(r,mT.amlos)};});
    var encs=E.rows.map(function(r,i){return{row:i+2,id:c(r,mE.id),drg:c(r,mE.drg),los:c(r,mE.los),charges:c(r,mE.charges),paid:c(r,mE.paid)};});
    out=MS.drgCalc(encs,tbl,{baseRate:base,losDays:$('[data-r="ld"]').value,losMult:$('[data-r="lm"]').value,shortMult:$('[data-r="sm"]').value,chargeRatio:$('[data-r="cr"]').value,chargeAbs:$('[data-r="ca"]').value});
    var S=out.summary,w=[];
    if(base==null||base<=0)w.push("Enter your base rate to see expected payments. CMI and LOS results do not need it. Expected payment is left blank, not $0, until a base rate is entered.");
    (S.warnings||[]).forEach(function(x){w.push(x);});
    if(mT.drg<0||mT.weight<0)w.push("Map the DRG and weight columns of the table.");
    if(mE.drg<0)w.push("Map the DRG column of the encounters.");
    msg($('[data-r="msg"]'),w.join(" "),"");
    cards($('[data-r="cards"]'),[["Encounters",String(S.encounters),S.matched+" matched a DRG in your table"],["Case mix index",S.cmi==null?"":S.cmi.toFixed(4),"total weight "+S.sumWeight,S.cmi==null?"":"good"],["Expected payment",S.expectedTotal==null?"":money(S.expectedTotal),S.expectedTotal==null?"enter a base rate":"weight x base rate"],
      ["Charges",money(S.chargesTotal),S.expectedToCharges==null?"":"expected is "+(S.expectedToCharges*100).toFixed(1)+"% of matched charges"],["Average LOS",S.avgLos==null?"":String(S.avgLos),S.avgGmlos==null?"":"GMLOS "+S.avgGmlos],
      ["Total days over or under GMLOS",S.avgLosVar==null?"":String(S.losVarTotal),S.avgLosVar==null?"":"average "+(S.avgLosVar>0?"+":"")+S.avgLosVar+" days",S.losVarTotal>0?"warn":"good"],["Flagged",String(S.flagged),"by your thresholds",S.flagged?"warn":"good"]].concat(S.paidN?[["Paid minus expected",money(S.paidVsExpected),S.paidN+" encounter(s) with paid amounts",S.paidVsExpected<0?"bad":"good"]]:[]));
    $('[data-r="unm"]').innerHTML=S.unmatched?'<div class="mc-msg err"><b>DRG not in your table ('+S.unmatched+" encounter(s)):</b> "+S.unmatchedDrgs.map(function(u){return esc(u.drg)+" ("+u.count+")";}).join(", ")+". They are left out of the CMI and the expected payment.</div>":"";
    g1.set(out.rows);fl();g2.set(out.byDrg);
  }
  function fl(){g1.filter($('[data-r="fl"]').checked?function(r){return r.flags.length>0||!r.matched;}:null);}
  $('[data-r="fl"]').addEventListener("change",fl);
  $('[data-r="run"]').addEventListener("click",function(){if(!T||!E)msg($('[data-r="msg"]'),"Load the DRG table and the encounters first.","err");else run();});
  ["base","ld","lm","sm","cr","ca"].forEach(function(k){var e=$('[data-r="'+k+'"]');e.addEventListener("input",run);});
  $('[data-r="ex1"]').addEventListener("click",function(){
    if(!out)return;
    var rows=[["Row","Encounter","DRG","Weight","Expected payment","LOS","GMLOS","LOS minus GMLOS","Charges","Paid","Paid minus expected","Flags"]];
    out.rows.forEach(function(r){rows.push([r.row,r.id,r.drg,r.weight==null?"":r.weight,r.expected==null?"":r.expected,r.los==null?"":r.los,r.gmlos==null?"":r.gmlos,r.losVar==null?"":r.losVar,r.charges==null?"":r.charges,r.paid==null?"":r.paid,r.paidVar==null?"":r.paidVar,r.matched?r.flags.join("; "):"DRG not in your table"]);});
    var S=out.summary;rows.push([]);rows.push(["Case mix index",S.cmi==null?"":S.cmi]);rows.push(["Expected payment total",S.expectedTotal==null?"":S.expectedTotal]);
    dl(rows,"drg-expected-payment.csv");
  });
  $('[data-r="ex2"]').addEventListener("click",function(){
    if(!out)return;
    var rows=[["DRG","Cases","Weight","Expected payment","Charges","Avg LOS","GMLOS","Avg LOS minus GMLOS"]];
    out.byDrg.forEach(function(r){rows.push([r.drg,r.n,r.weight,r.expected==null?"":r.expected,r.charges,r.avgLos==null?"":r.avgLos,r.gmlos==null?"":r.gmlos,r.avgLosVar==null?"":r.avgLosVar]);});
    dl(rows,"drg-summary.csv");
  });
  el.__drg={run:run,result:function(){return out;}};
}

/* ================================================================== 6. Revenue integrity worklist */
var WL_PAGE=100;
var wlGuard=null;
function mountWorklist(el){
  css();
  var S=MS.wlNew(),page=0,sel={},now=function(){return MS.today();},pending=null;
  var sample="Account,Service Date,Payer,Balance\nA-1001,2026-01-02,Sample Payer A,1200.00\nA-1002,2025-11-15,Sample Payer B,340.50\nA-1003,2025-09-30,Sample Payer A,87.25\n";
  function optList(a,blank){return (blank?'<option value="">'+blank+"</option>":"")+a.map(function(x){return '<option value="'+esc(x)+'">'+esc(x)+"</option>";}).join("");}
  el.innerHTML='<div class="mc-priv"><b>Memory only.</b> This list lives in this browser tab. Closing or reloading the tab loses it. Nothing is saved to your browser and nothing is uploaded. Use Download backup to keep your work, and Export for Zoho or Excel. Do not paste patient identifiers: use account numbers or your own work keys.</div>'+
  '<div class="mc-h">Add accounts</div><div data-r="in"></div>'+
  '<div class="mc-row">'+field("Category for new rows",'<select class="of-sel" data-r="dcat">'+optList(MS.WL_CATS,"(none)")+"</select>")+field("Priority for new rows",'<select class="of-sel" data-r="dpri">'+optList(MS.WL_PRI,"(none)")+"</select>")+field("Owner for new rows",'<input class="of-in" data-r="down">')+
  '<button type="button" class="of-btn pri" data-r="add" disabled>Add to worklist</button><span class="of-note" data-r="pend"></span></div>'+
  '<div class="mc-row">'+field("Aging date column",'<select class="of-sel" data-r="dcol"><option value="-1">(date added)</option></select>')+field("Amber from (days)",'<input class="of-in" data-r="amb" value="30" style="width:80px">')+field("Red from (days)",'<input class="of-in" data-r="red" value="60" style="width:80px">')+
  '<button type="button" class="of-btn" data-r="bk">Download backup</button><button type="button" class="of-btn" data-r="rs">Restore from backup</button><input type="file" accept=".json" data-r="rsf" hidden>'+
  '<button type="button" class="of-btn" data-r="xc">Export CSV</button><button type="button" class="of-btn" data-r="xx">Export XLSX</button><button type="button" class="of-btn" data-r="clr">Clear list</button></div>'+
  '<div data-r="msg"></div><div class="mc-cards" data-r="cards"></div><div class="mc-h">Daily counts</div><div data-r="days"></div>'+
  '<div class="mc-h">Worklist</div><div class="mc-row">'+field("Category",'<select class="of-sel" data-r="fcat">'+optList(MS.WL_CATS.concat(["(none)"]),"All")+"</select>")+field("Priority",'<select class="of-sel" data-r="fpri">'+optList(MS.WL_PRI.concat(["(none)"]),"All")+"</select>")+
  field("Owner",'<select class="of-sel" data-r="fown"><option value="">All</option></select>')+field("Status",'<select class="of-sel" data-r="fsta">'+optList(MS.WL_STATUS,"All")+"</select>")+
  field("Age",'<select class="of-sel" data-r="fage"><option value="">All</option><option value="green">Green</option><option value="amber">Amber</option><option value="red">Red</option><option value="future">Future date (check)</option></select>')+field("Search",'<input class="of-in" data-r="ftx" placeholder="account, payer, note">')+
  '<label class="of-note"><input type="checkbox" data-r="fop"> Open only</label></div>'+
  '<div class="of-bar"><span class="of-note" data-r="selc">0 selected</span><select class="of-sel" data-r="bcat">'+optList(MS.WL_CATS,"Category...")+'</select><select class="of-sel" data-r="bpri">'+optList(MS.WL_PRI,"Priority...")+'</select><input class="of-in" data-r="bown" placeholder="Owner..." style="width:110px"><select class="of-sel" data-r="bsta">'+optList(MS.WL_STATUS,"Status...")+'</select>'+
  '<button type="button" class="of-btn pri" data-r="bsel">Apply to selected</button><button type="button" class="of-btn" data-r="ball">Apply to all filtered</button><button type="button" class="of-btn" data-r="brm">Remove selected</button></div>'+
  '<div data-r="tbl"></div><div class="of-bar"><button type="button" class="of-btn" data-r="pp">Previous</button><span class="of-note" data-r="pg"></span><button type="button" class="of-btn" data-r="pn">Next</button></div>';
  var $=function(s){return el.querySelector(s);};
  var inp=tableInput($('[data-r="in"]'),{label:"Drop an account list (CSV or xlsx) or paste it",sample:function(){return sample;},sampleLabel:"Load synthetic sample",
    onData:function(t){pending=t;$('[data-r="add"]').disabled=false;$('[data-r="pend"]').textContent=t.rows.length+" row(s) ready to add";},onClear:function(){pending=null;$('[data-r="add"]').disabled=true;$('[data-r="pend"]').textContent="";}});
  function filt(){return{category:$('[data-r="fcat"]').value,priority:$('[data-r="fpri"]').value,owner:$('[data-r="fown"]').value,status:$('[data-r="fsta"]').value,band:$('[data-r="fage"]').value,text:$('[data-r="ftx"]').value,openOnly:$('[data-r="fop"]').checked};}
  function owners(){var o={};S.rows.forEach(function(r){if(r.owner)o[r.owner]=1;});return Object.keys(o).sort();}
  function refreshOwners(){var cur=$('[data-r="fown"]').value;$('[data-r="fown"]').innerHTML='<option value="">All</option><option value="(none)">(none)</option>'+owners().map(function(x){return '<option value="'+esc(x)+'">'+esc(x)+"</option>";}).join("");$('[data-r="fown"]').value=cur;}
  function refreshDateCols(){var cur=S.dateCol;$('[data-r="dcol"]').innerHTML='<option value="-1">(date added)</option>'+S.cols.map(function(c,i){return '<option value="'+i+'">'+esc(c)+"</option>";}).join("");$('[data-r="dcol"]').value=String(cur);}
  function counts(){
    var C=MS.wlCounts(S,now());
    cards($('[data-r="cards"]'),[["Accounts",String(C.total),C.open+" open"],["Added today",String(C.addedToday)],["Closed today",String(C.closedToday),"","good"],["Green",String(C.bands.green),"under "+S.amber+" days","good"],["Amber",String(C.bands.amber),S.amber+" to "+(S.red-1)+" days",C.bands.amber?"warn":""],["Red",String(C.bands.red),S.red+" days or more",C.bands.red?"bad":""],["Future date",String(C.bands.future||0),"service date after today: check the date",C.bands.future?"bad":"good"]].concat(MS.WL_CATS.concat(["(none)"]).filter(function(k){return C.byCategory[k];}).map(function(k){return[k==="(none)"?"No category":k,String(C.byCategory[k])];})));
    var h='<div class="mc-grid"><table class="mc-tbl"><thead><tr><th>Date</th><th>Added</th><th>Closed</th></tr></thead><tbody>'+C.days.slice(0,14).map(function(d){return "<tr><td>"+esc(d.date)+'</td><td class="n">'+d.added+'</td><td class="n">'+d.closed+"</td></tr>";}).join("")+"</tbody></table></div>";
    $('[data-r="days"]').innerHTML=C.days.length?h:'<div class="of-note">No accounts yet.</div>';
    return C;
  }
  function render(){
    var rows=MS.wlFilter(S,filt(),now()),pages=Math.max(1,Math.ceil(rows.length/WL_PAGE));
    if(page>=pages)page=pages-1;if(page<0)page=0;
    var vis=rows.slice(page*WL_PAGE,page*WL_PAGE+WL_PAGE),show=S.cols.slice(0,6);
    var h='<div class="mc-grid"><table class="mc-tbl"><thead><tr><th><input type="checkbox" data-a="all" aria-label="Select all on this page"></th><th>#</th>'+show.map(function(c){return "<th>"+esc(c)+"</th>";}).join("")+"<th>Category</th><th>Priority</th><th>Owner</th><th>Status</th><th>Notes</th><th>Age</th></tr></thead><tbody>";
    vis.forEach(function(r){
      var band=MS.wlBand(S,r,now()),age=MS.wlAge(S,r,now());
      h+='<tr class="'+(band==="closed"?"r-grey":"mc-age-"+band)+'" data-id="'+r.id+'"><td><input type="checkbox" data-a="sel"'+(sel[r.id]?" checked":"")+' aria-label="Select row"></td><td>'+r.id+"</td>"+show.map(function(c,i){return "<td>"+esc(r.cells[i])+"</td>";}).join("")+
        '<td><select class="mc-in" data-f="category">'+optList(MS.WL_CATS,"")+"</select></td><td><select class=\"mc-in\" data-f=\"priority\">"+optList(MS.WL_PRI,"")+"</select></td>"+
        '<td><input class="mc-in" data-f="owner" value="'+esc(r.owner)+'"></td><td><select class="mc-in" data-f="status">'+optList(MS.WL_STATUS)+'</select></td><td><input class="mc-in" data-f="notes" value="'+esc(r.notes)+'" style="min-width:140px"></td><td class="n">'+(age==null?"":band==="future"?"future date ("+(-age)+" d ahead)":age+" d")+"</td></tr>";
    });
    h+="</tbody></table></div>"+(S.cols.length>6?'<div class="mc-foot">Showing the first 6 of '+S.cols.length+' columns. The other '+(S.cols.length-6)+' column(s) are in the CSV/XLSX export.</div>':"")+(rows.length?"":'<div class="mc-foot">No accounts match the filters.</div>');
    $('[data-r="tbl"]').innerHTML=h;
    Array.prototype.forEach.call($('[data-r="tbl"]').querySelectorAll("tr[data-id]"),function(tr){
      var r=S.rows.filter(function(x){return x.id===+tr.dataset.id;})[0];
      ["category","priority","status"].forEach(function(k){tr.querySelector('[data-f="'+k+'"]').value=r[k];});
    });
    $('[data-r="pg"]').textContent="Page "+(page+1)+" of "+pages+" ("+rows.length+" account(s))";
    $('[data-r="pp"]').disabled=page<=0;$('[data-r="pn"]').disabled=page>=pages-1;
    $('[data-r="selc"]').textContent=Object.keys(sel).length+" selected";
    refreshOwners();counts();
  }
  function selIds(){return Object.keys(sel).map(Number);}
  $('[data-r="tbl"]').addEventListener("change",function(e){
    var t=e.target,tr=t.closest("tr");
    if(t.dataset.a==="all"){Array.prototype.forEach.call($('[data-r="tbl"]').querySelectorAll('input[data-a="sel"]'),function(c){c.checked=t.checked;var id=+c.closest("tr").dataset.id;if(t.checked)sel[id]=1;else delete sel[id];});$('[data-r="selc"]').textContent=Object.keys(sel).length+" selected";return;}
    if(!tr)return;var id=+tr.dataset.id;
    if(t.dataset.a==="sel"){if(t.checked)sel[id]=1;else delete sel[id];$('[data-r="selc"]').textContent=Object.keys(sel).length+" selected";return;}
    var k=t.dataset.f;if(!k)return;
    var patch={};patch[k]=t.value;MS.wlSet(S,[id],patch,now());
    if(k==="status"||k==="owner"||k==="category"||k==="priority")render();else counts();
  });
  $('[data-r="add"]').addEventListener("click",function(){
    if(!pending)return;
    var r=MS.wlAdd(S,pending.headers,pending.rows,now(),{category:$('[data-r="dcat"]').value,priority:$('[data-r="dpri"]').value,owner:$('[data-r="down"]').value.trim()});
    msg($('[data-r="msg"]'),r.added+" account(s) added"+(r.skipped?", "+r.skipped+" identical row(s) skipped":"")+".","ok");
    pending=null;$('[data-r="add"]').disabled=true;$('[data-r="pend"]').textContent="";
    refreshDateCols();page=0;render();
  });
  ["fcat","fpri","fown","fsta","fage","fop"].forEach(function(k){$('[data-r="'+k+'"]').addEventListener("change",function(){page=0;render();});});
  $('[data-r="ftx"]').addEventListener("input",function(){page=0;render();});
  $('[data-r="dcol"]').addEventListener("change",function(){S.dateCol=+$('[data-r="dcol"]').value;S.dirty=true;render();});
  ["amb","red"].forEach(function(k){$('[data-r="'+k+'"]').addEventListener("input",function(){var a=MS.num($('[data-r="amb"]').value),b=MS.num($('[data-r="red"]').value);if(a!=null&&b!=null&&b>a){S.amber=a;S.red=b;render();}});});
  function apply(ids){
    if(!ids.length){msg($('[data-r="msg"]'),"Nothing selected.","err");return;}
    var p={},c=$('[data-r="bcat"]').value,pr=$('[data-r="bpri"]').value,o=$('[data-r="bown"]').value.trim(),s=$('[data-r="bsta"]').value;
    if(c)p.category=c;if(pr)p.priority=pr;if(o)p.owner=o;if(s)p.status=s;
    if(!Object.keys(p).length){msg($('[data-r="msg"]'),"Choose a category, priority, owner or status to apply.","err");return;}
    var n=MS.wlSet(S,ids,p,now());msg($('[data-r="msg"]'),"Updated "+n+" account(s).","ok");render();
  }
  $('[data-r="bsel"]').addEventListener("click",function(){apply(selIds());});
  $('[data-r="ball"]').addEventListener("click",function(){apply(MS.wlFilter(S,filt(),now()).map(function(r){return r.id;}));});
  $('[data-r="brm"]').addEventListener("click",function(){var n=MS.wlRemove(S,selIds());sel={};msg($('[data-r="msg"]'),"Removed "+n+" account(s).","ok");render();});
  $('[data-r="clr"]').addEventListener("click",function(){S=MS.wlNew();sel={};page=0;msg($('[data-r="msg"]'),"List cleared.","ok");refreshDateCols();render();});
  $('[data-r="pp"]').addEventListener("click",function(){page--;render();});$('[data-r="pn"]').addEventListener("click",function(){page++;render();});
  function stamp(){return MS.fmtDate(now());}
  $('[data-r="bk"]').addEventListener("click",function(){UI.download(new Blob([MS.wlBackup(S)],{type:"application/json"}),"worklist-backup-"+stamp()+".json");S.dirty=false;});
  $('[data-r="rs"]').addEventListener("click",function(){$('[data-r="rsf"]').click();});
  function restore(text){var r=MS.wlRestore(S,text);if(!r.ok){msg($('[data-r="msg"]'),r.error,"err");return;}sel={};page=0;$('[data-r="amb"]').value=S.amber;$('[data-r="red"]').value=S.red;msg($('[data-r="msg"]'),"Restored "+r.count+" account(s) from the backup."+((r.warnings&&r.warnings.length)?" "+r.warnings.join(" "):""),(r.warnings&&r.warnings.length)?"":"ok");refreshDateCols();render();}
  $('[data-r="rsf"]').addEventListener("change",function(){var f=$('[data-r="rsf"]').files[0];if(f)UI.readText(f).then(restore);$('[data-r="rsf"]').value="";});
  $('[data-r="xc"]').addEventListener("click",function(){dl(MS.wlExportRows(S,now(),MS.wlFilter(S,filt(),now())),"revenue-integrity-worklist-"+stamp()+".csv");S.dirty=false;});
  $('[data-r="xx"]').addEventListener("click",function(){
    OFFICE.load("xlsx").then(function(){
      var X=root.XLSX,wb=X.utils.book_new(),aoa=MS.wlExportRows(S,now(),MS.wlFilter(S,filt(),now()));
      X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(aoa),"Worklist");
      var buf=X.write(wb,{bookType:"xlsx",type:"array"});
      UI.download(new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}),"revenue-integrity-worklist-"+stamp()+".xlsx");S.dirty=false;
    }).catch(function(e){msg($('[data-r="msg"]'),"Could not build the XLSX: "+(e&&e.message||e),"err");});
  });
  if(typeof window!=="undefined"){
    if(wlGuard)window.removeEventListener("beforeunload",wlGuard);
    wlGuard=function(e){if(S.dirty&&S.rows.length&&document.body.contains(el)){e.preventDefault();e.returnValue="";return "";}};
    window.addEventListener("beforeunload",wlGuard);
  }
  render();
  el.__wl={state:function(){return S;},render:render,input:inp,select:function(ids){sel={};ids.forEach(function(i){sel[i]=1;});render();},now:function(f){now=f;render();}};
}

/* ================================================================== 7. Physician query templates */
function mountQuery(el){
  css();
  var T=MS.QUERY_TEMPLATES;
  el.innerHTML='<div class="mc-priv">Do not paste patient identifiers. Use only your facility reference process for linking a query to a chart. Nothing is saved or uploaded.</div>'+
  '<div class="mc-assist"><b>Compliant query reminders.</b> Ask open or multiple choice questions supported by clinical indicators in the record. Always offer other and unable to determine. Do not lead toward an answer, and never mention payment, reimbursement, quality scores or the effect on a DRG or severity. Follow your organization query policy and current ACDIS and AHIMA guidance. These templates are original wording to adapt, not a substitute for policy.</div>'+
  '<div class="mc-2"><div>'+
  '<div class="mc-row">'+field("Documentation gap",'<select class="of-sel" data-r="tpl" style="min-width:260px">'+T.map(function(t,i){return '<option value="'+i+'">'+esc(t.title)+"</option>";}).join("")+"</select>")+'</div>'+
  '<div class="mc-row">'+field("Date",'<input class="of-in" data-r="date" style="width:120px">')+field("To (provider)",'<input class="of-in" data-r="to">')+field("From (author)",'<input class="of-in" data-r="from">')+'</div>'+
  field("Item being clarified",'<input class="of-in" data-r="subj" style="width:100%">')+
  '<label class="mc-fld" style="margin-top:6px">Clinical indicators from the record (one per line, with date and source)<textarea class="mc-ta" data-r="ind" spellcheck="false"></textarea></label><div class="of-note" data-r="hint"></div>'+
  '<label class="mc-fld" style="margin-top:6px">Response options (one per line, editable; other and unable to determine are added for you)<textarea class="mc-ta" data-r="opts" spellcheck="false"></textarea></label></div>'+
  '<div><div class="mc-h">Formatted query</div><div data-r="warn"></div><textarea class="mc-pre" data-r="out" readonly style="width:100%;box-sizing:border-box;min-height:380px"></textarea>'+
  '<div class="of-bar"><button type="button" class="of-btn pri" data-r="copy">Copy query</button><button type="button" class="of-btn" data-r="dlt">Download .txt</button></div>'+
  '<label class="of-note"><input type="checkbox" data-r="override"> I have checked this query against our organization policy and want to copy or download it anyway</label></div></div>';
  var $=function(s){return el.querySelector(s);};
  var cur=0,check=null;
  function load(i){cur=i;var t=T[i];$('[data-r="opts"]').value=t.options.join("\n");$('[data-r="hint"]').textContent=t.hint;$('[data-r="subj"]').placeholder=t.ph;render();}
  function render(){
    var t=T[cur],opts=$('[data-r="opts"]').value.split(/\r?\n/);
    var text=MS.buildQuery(t,{date:$('[data-r="date"]').value,to:$('[data-r="to"]').value,from:$('[data-r="from"]').value,subject:$('[data-r="subj"]').value,indicators:$('[data-r="ind"]').value,options:opts});
    $('[data-r="out"]').value=text;
    check=MS.queryCheck(t,{date:$('[data-r="date"]').value,to:$('[data-r="to"]').value,from:$('[data-r="from"]').value,subject:$('[data-r="subj"]').value,indicators:$('[data-r="ind"]').value,options:opts});
    var blocked=check.errors.length&&!el.querySelector('[data-r="override"]').checked;
    $('[data-r="copy"]').disabled=!!blocked;$('[data-r="dlt"]').disabled=!!blocked;
    $('[data-r="warn"]').innerHTML=check.errors.map(function(x){return '<div class="mc-msg err">'+esc(x)+(blocked?" Copy and download are blocked until this is fixed, or tick the policy-check box below.":"")+"</div>";}).join("");
  }
  $('[data-r="tpl"]').addEventListener("change",function(){load(+$('[data-r="tpl"]').value);});
  ["date","to","from","subj","ind","opts"].forEach(function(k){$('[data-r="'+k+'"]').addEventListener("input",render);});
  $('[data-r="override"]').addEventListener("change",render);
  $('[data-r="copy"]').addEventListener("click",function(){copyText($('[data-r="out"]').value,$('[data-r="out"]'));});
  $('[data-r="dlt"]').addEventListener("click",function(){dlText($('[data-r="out"]').value,"physician-query-"+T[cur].id+".txt");});
  load(0);
  el.__q={load:load,render:render,check:function(){return check;},text:function(){return $('[data-r="out"]').value;}};
}

/* ================================================================== 8. Code list cleaner */
function mountCleaner(el){
  css();
  el.innerHTML=PRIV+'<div class="of-note">Paste codes separated by new lines, commas, spaces, semicolons or tabs. The tool normalises, removes duplicates and sorts. It checks format only: it does not know whether a code is valid or current.</div>'+
  '<textarea class="mc-ta" data-r="in" spellcheck="false" style="min-height:120px" placeholder="e11.9, I10 E119&#10;99213-25&#10;E1165"></textarea>'+
  '<div class="mc-row">'+field("ICD-10 format",'<select class="of-sel" data-r="icd"><option value="dotted">With decimal point (E11.9)</option><option value="plain">Without decimal point (E119)</option></select>')+
  field("Letter + 4 digits (E1165 or J1100)",'<select class="of-sel" data-r="ld"><option value="auto">Auto: dotted ICD-10-CM, flagged ambiguous</option><option value="icd">ICD-10-CM (E11.65)</option><option value="hcpcs">HCPCS Level II (J1100)</option></select>')+
  field("Sort",'<select class="of-sel" data-r="sort"><option value="alpha">Code order</option><option value="family">By code family, then code</option><option value="none">As entered</option></select>')+
  field("Output separator",'<select class="of-sel" data-r="sep"><option value="\\n">New line</option><option value=",">Comma</option><option value=", ">Comma and space</option><option value=" ">Space</option><option value=";">Semicolon</option><option value="\\t">Tab</option></select>')+
  '<label class="of-note"><input type="checkbox" data-r="dd" checked> Remove duplicates</label><label class="of-note"><input type="checkbox" data-r="kinv"> Keep invalid entries in the output</label></div>'+
  '<div class="of-bar"><button type="button" class="of-btn pri" data-r="copy">Copy cleaned list</button><button type="button" class="of-btn" data-r="dlt">Download .txt</button><button type="button" class="of-btn" data-r="clr">Clear</button></div>'+
  '<div class="mc-cards" data-r="cards"></div><div class="mc-h">Cleaned list</div><textarea class="mc-ta" data-r="out" readonly style="min-height:100px"></textarea><div data-r="inv"></div><div class="mc-h">Counts by code family</div><div data-r="fam"></div>';
  var $=function(s){return el.querySelector(s);};
  var last=null;
  var gf=grid($('[data-r="fam"]'),[{label:"Code family",val:function(r){return r[0];}},{label:"Count",num:true,val:function(r){return r[1];}}],{empty:"Nothing yet."});
  function sepv(){var v=$('[data-r="sep"]').value;return v==="\\n"?"\n":v==="\\t"?"\t":v;}
  function run(){
    last=MS.cleanCodes($('[data-r="in"]').value,{icd:$('[data-r="icd"]').value,letterDigit:$('[data-r="ld"]').value,sort:$('[data-r="sort"]').value,keepDups:!$('[data-r="dd"]').checked,keepInvalid:$('[data-r="kinv"]').checked});
    $('[data-r="out"]').value=last.out.join(sepv());
    cards($('[data-r="cards"]'),[["Entries read",String(last.total)],["Unique valid",String(last.unique),"",last.unique?"good":""],["Duplicates removed",String(last.dups)],["Invalid format",String(last.invalid.length),"",last.invalid.length?"bad":"good"]]);
    $('[data-r="inv"]').innerHTML=(last.ambiguous&&last.ambiguous.length?'<div class="mc-msg"><b>Ambiguous format:</b> '+last.ambiguous.map(esc).join(", ")+' could be no-decimal ICD-10-CM or HCPCS Level II; format alone cannot tell. They are shown dotted as ICD-10-CM. If this list is HCPCS, change "Letter + 4 digits" above to HCPCS Level II.</div>':"")+(last.invalid.length?'<div class="mc-msg err"><b>Invalid format:</b> '+last.invalid.map(esc).join(", ")+"</div>":"");
    gf.set(Object.keys(last.families).sort().map(function(k){return[k,last.families[k]];}));
  }
  ["in","icd","ld","sort","sep","dd","kinv"].forEach(function(k){var e=$('[data-r="'+k+'"]');e.addEventListener("input",run);e.addEventListener("change",run);});
  $('[data-r="copy"]').addEventListener("click",function(){copyText($('[data-r="out"]').value,$('[data-r="out"]'));});
  $('[data-r="dlt"]').addEventListener("click",function(){dlText($('[data-r="out"]').value,"cleaned-code-list.txt");});
  $('[data-r="clr"]').addEventListener("click",function(){$('[data-r="in"]').value="";run();});
  run();
  el.__cl={run:run,result:function(){return last;}};
}

/* ================================================================== registration */
UI.register({id:"med-multisheet-lookup",cat:CAT,name:"Multi-Sheet Code Lookup",widget:"medmulti",mount:mountMulti,
  desc:"Drop your CDM, fee schedules, payer rules, NCCI or MUE tables and crosswalks (xlsx, xls, csv) into one in-memory index, then paste a list of codes. Each code gets one card with every match across every sheet, disagreements in price or description, missing-from-sheet flags and a not-found list. Handles ranges, wildcards, modifiers and E119 versus E11.9. Fuzzy description search and CSV export included."});
UI.register({id:"med-charge-capture-audit",cat:CAT,name:"Charge Capture and CDM Reconciliation",widget:"medcharge",mount:mountCharge,
  desc:"Compare charge or encounter lines with your own CDM or expected-charge list. Finds charges missing from the CDM, price mismatches, zero charges, duplicate charges, units outliers, orphan modifiers and missing revenue codes, with dollar impact by finding and department and a CSV export. No price list is bundled."});
UI.register({id:"med-modifier-check",cat:CAT,name:"Modifier and Edit Checker (bring your own table)",widget:"medmodcheck",mount:mountModCheck,
  desc:"Load your own NCCI or PTP style edit CSV and MUE CSV, paste an encounter, and see pair conflicts with the modifier indicator, MUE exceedance, duplicate lines and modifier candidates to review (25, 59, XE, XS, XP, XU). Assistive only. No edit data is bundled."});
UI.register({id:"med-em-level-helper",cat:CAT,name:"E/M Level Documentation Helper (2021+)",widget:"medemhelp",mount:mountEM,
  desc:"Tick the problems, data and risk elements documented for an office or outpatient visit and see the MDM level and code from 99202 to 99215, with two of three elements shown, plus an editable time table (defaults to confirm against current AMA CPT). Short paraphrase only, not AMA text."});
UI.register({id:"med-drg-weight-calc",cat:CAT,name:"DRG Expected Payment and CMI Calculator",widget:"meddrgcalc",mount:mountDrg,
  desc:"Bring your own DRG weight table and base rate, paste encounters with DRG, LOS and charges, and get expected payment, case mix index, LOS variance against GMLOS and outlier flags from thresholds you enter. Nothing is bundled and add-on payments are not calculated."});
UI.register({id:"med-rev-worklist",cat:CAT,name:"Revenue Integrity Worklist Builder",widget:"medworklist",mount:mountWorklist,
  desc:"Paste or drop accounts with any columns, tag each with category, priority, owner, status and notes, filter, see daily counts and aging colours, and export to CSV or XLSX for Zoho or Excel. In memory only, with a Download backup button. Nothing is stored in the browser."});
UI.register({id:"med-query-templates",cat:CAT,name:"Compliant Physician Query Templates",widget:"medquery",mount:mountQuery,
  desc:"Non-leading query templates for heart failure, sepsis, AKI, malnutrition, respiratory failure, encephalopathy, pressure ulcer stage, anemia, pneumonia organism, laterality and present on admission. Add the clinical indicators, edit the options, and copy a formatted query. Original wording, no reimbursement language."});
UI.register({id:"med-code-list-cleaner",cat:CAT,name:"Code List Cleaner",widget:"medcodeclean",mount:mountCleaner,
  desc:"Paste a messy list of ICD-10, CPT, HCPCS, revenue or DRG codes in any mix of delimiters. Normalise decimals and case, remove duplicates, sort, validate the format only and see counts by code family."});
})(typeof window!=="undefined"?window:globalThis);

//# sourceMappingURL=med-ri-c.js.map
