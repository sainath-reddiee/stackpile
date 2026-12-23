"use strict";
/* Medical Coding: revenue integrity tools, part A.
   med-835-reader, med-denial-analyzer, med-appeal-deadlines, med-ri-kpis, med-underpayment-check.
   Everything runs in this tab. Nothing is uploaded and nothing from a file is stored.
   Pure logic lives on OFFICE.medria so it can be unit tested; the widgets are registered through OFFICE.ui.register. */
(function(root){
var OFFICE=root.OFFICE=root.OFFICE||{};
var MR=OFFICE.medria={};

/* ------------------------------------------------------------------ helpers */
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function r2(x){return Math.round((x+(x>=0?1e-9:-1e-9))*100)/100;}
MR.r2=r2;
function num(s){
  if(typeof s==="number")return isFinite(s)?s:null;
  var t=String(s==null?"":s).trim();if(!t)return null;
  var neg=false;
  if(/^\(.*\)$/.test(t)){neg=true;t=t.slice(1,-1);}
  if(/-$/.test(t)){neg=true;t=t.slice(0,-1);}
  t=t.replace(/[$,\s]/g,"");
  if(!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(t))return null;
  var v=parseFloat(t);return neg?-v:v;
}
MR.num=num;
function money(v){
  if(v==null||!isFinite(v))return "";
  var s=Math.abs(v).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  return (v<0?"-$":"$")+s;
}
MR.money=money;
function plain(v){return v==null||!isFinite(v)?"":(Math.round(v*100)/100).toFixed(2);}
function fmtNum(v,d){
  if(v==null||!isFinite(v))return "";
  return v.toLocaleString("en-US",{minimumFractionDigits:d==null?0:d,maximumFractionDigits:d==null?2:d});
}

/* ---- CSV ---- */
MR.detectDelim=function(text){
  var line="",i=0,q=false,c;
  text=String(text||"");
  for(;i<text.length;i++){c=text[i];if(c==='"')q=!q;if(!q&&(c==="\n"||c==="\r")){if(line.trim())break;line="";continue;}line+=c;}
  var best=",",bn=0;
  [",","\t",";","|"].forEach(function(d){
    var n=0,qq=false;
    for(var k=0;k<line.length;k++){var ch=line[k];if(ch==='"')qq=!qq;else if(!qq&&ch===d)n++;}
    if(n>bn){bn=n;best=d;}
  });
  return best;
};
MR.parseCSV=function(text,delim){
  text=String(text||"").replace(/^\uFEFF/,"");
  if(!delim)delim=MR.detectDelim(text);
  var rows=[],row=[],cell="",q=false,i=0,n=text.length,c;
  for(;i<n;i++){
    c=text[i];
    if(q){
      if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else q=false;}
      else cell+=c;
    }else if(c==='"'&&cell===""){q=true;}
    else if(c===delim){row.push(cell);cell="";}
    else if(c==="\n"||c==="\r"){
      if(c==="\r"&&text[i+1]==="\n")i++;
      row.push(cell);cell="";
      if(row.some(function(x){return String(x).trim()!=="";}))rows.push(row);
      row=[];
    }else cell+=c;
  }
  row.push(cell);
  if(row.some(function(x){return String(x).trim()!=="";}))rows.push(row);
  return rows;
};
function csvCell(v){
  if(v==null)return "";
  if(typeof v==="number")return isFinite(v)?String(v):"";
  var s=String(v);
  /* formula guard, including leading-space and +2+2 / -2+2 shapes; plain signed numbers stay numeric */
  if(/^\s*[=+\-@\t\r]/.test(s)&&num(s.trim())===null)s="'"+s;
  if(/[",\r\n]/.test(s))s='"'+s.replace(/"/g,'""')+'"';
  return s;
}
MR.csvCell=csvCell;
/* BOM so Excel reads non-ASCII payer names as UTF-8 */
MR.toCSV=function(rows){return "\uFEFF"+rows.map(function(r){return r.map(csvCell).join(",");}).join("\r\n")+"\r\n";};

/* ---- dates (all UTC midnight milliseconds) ---- */
var MONTHS=["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
function utc(y,m,d){
  if(y<1900||y>2200)return null;
  var t=Date.UTC(y,m-1,d),o=new Date(t);
  return(o.getUTCFullYear()===y&&o.getUTCMonth()===m-1&&o.getUTCDate()===d)?t:null;
}
MR.parseDate=function(s){
  if(s==null)return null;
  if(typeof s==="number")return isFinite(s)?s:null;
  var t=String(s).trim(),m;
  if(!t)return null;
  if((m=/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})(?:[T\s].*)?$/.exec(t)))return utc(+m[1],+m[2],+m[3]);
  if((m=/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4}|\d{2})$/.exec(t))){var y=+m[3];if(m[3].length===2)y+=y<=69?2000:1900;return utc(y,+m[1],+m[2]);}
  if((m=/^(\d{4})(\d{2})(\d{2})$/.exec(t)))return utc(+m[1],+m[2],+m[3]);
  if((m=/^(\d{2})(\d{2})(\d{2})$/.exec(t)))return utc(2000+(+m[1]),+m[2],+m[3]);
  if((m=/^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})$/.exec(t))){var mi=MONTHS.indexOf(m[1].slice(0,3).toLowerCase());if(mi>=0)return utc(+m[3],mi+1,+m[2]);}
  return null;
};
MR.fmtDate=function(ms){if(ms==null)return "";var d=new Date(ms);return d.getUTCFullYear()+"-"+("0"+(d.getUTCMonth()+1)).slice(-2)+"-"+("0"+d.getUTCDate()).slice(-2);};
MR.addDays=function(ms,n){return ms+n*864e5;};
MR.addMonths=function(ms,n){
  var d=new Date(ms),y=d.getUTCFullYear(),m=d.getUTCMonth()+n,day=d.getUTCDate();
  var ty=y+Math.floor(m/12),tm=((m%12)+12)%12;
  var last=new Date(Date.UTC(ty,tm+1,0)).getUTCDate();
  return Date.UTC(ty,tm,Math.min(day,last));
};
MR.daysBetween=function(a,b){return Math.round((b-a)/864e5);};
function todayMs(){var d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());}

/* ------------------------------------------------------------------ 835 parser */
var CLAIM_STATUS={"1":"Processed as primary","2":"Processed as secondary","3":"Processed as tertiary","4":"Denied","19":"Processed as primary, forwarded","20":"Processed as secondary, forwarded","21":"Processed as tertiary, forwarded","22":"Reversal of previous payment","23":"Not our claim, forwarded","25":"Predetermination pricing only, no payment"};
var PLB_REASON={"WO":"Overpayment recovery","FB":"Forwarding balance","L6":"Interest owed","72":"Authorized return","IR":"IRS withholding","90":"Early payment allowance","50":"Late charge","B2":"Rebate","WU":"Unspecified recovery","CS":"Adjustment","J1":"Nonreimbursable","LE":"Levy"};
MR.CLAIM_STATUS=CLAIM_STATUS;MR.PLB_REASON=PLB_REASON;

function el_(e,i){var v=e[i];return v==null?"":String(v).trim();}
function detectSeps(t,res){
  var el="*",sub=":",seg="~",found=false;
  if(t.slice(0,3)==="ISA"&&t.length>10){
    el=t[3];
    var idx=3,k;
    for(k=0;k<15&&idx>=0;k++)idx=t.indexOf(el,idx+1);
    if(idx>0&&idx+2<t.length){sub=t[idx+1];seg=t[idx+2];found=true;}
  }
  if(!found){
    var m=/^\s*(?:GS|ST|BPR)(.)/.exec(t);
    if(m)el=m[1];
    seg=t.indexOf("~")>=0?"~":"\n";
    res.warnings.push("No readable ISA envelope. Assumed element separator '"+el+"', sub-element ':' and segment terminator "+(seg==="\n"?"line break":"'"+seg+"'")+".");
  }
  return{el:el,sub:sub,seg:seg,fromIsa:found};
}

MR.parse835=function(text){
  var res={ok:false,errors:[],warnings:[],seps:null,isa:null,remits:[],claims:[],lines:[],plb:[],totals:null};
  var t=String(text||"").replace(/^\uFEFF/,"").replace(/^\s+/,"");
  if(!t){res.errors.push("The file or pasted text is empty.");return res;}
  var seps=res.seps=detectSeps(t,res);
  var segs=t.split(seps.seg).map(function(s){return s.replace(/^[\s]+|[\s]+$/g,"");}).filter(function(s){return s.length;});
  var cur=null,claim=null,line=null,claimSeq=0,ignoredNdc=0;
  /* DTM value: DTM*472*20261105 (no format) or DTM*472*D8*20261105 / DTM*472*RD8*20261105-20261106 */
  function dtmVal(e){
    var v=el_(e,2),fmt="";
    if(/^(D8|RD8|D6|DT)$/i.test(v)){fmt=v.toUpperCase();v=el_(e,3);}
    if(fmt==="RD8"||/^\d{8}-\d{8}$/.test(v)){var p=v.split("-");return{from:p[0]||"",to:p[1]||""};}
    return{from:v,to:""};
  }
  function newRemit(){
    return{n:res.remits.length+1,stType:"",stControl:"",payer:"",payerId:"",payee:"",payeeId:"",payeeIdQual:"",trn:"",trnOrigId:"",bpr:null,prodDate:"",
      claims:[],plb:[],warnings:[],paid:0,plbTotal:0,expected:0,bprTotal:null,diff:null,reconciled:null,skipped:false};
  }
  function ensure(){if(!cur){cur=newRemit();res.remits.push(cur);}return cur;}
  segs.forEach(function(s){
    var e=s.split(seps.el),id=e[0].trim().toUpperCase(),i,tgt;
    switch(id){
      case "ISA":res.isa={sender:el_(e,6),receiver:el_(e,8),date:el_(e,9),time:el_(e,10),control:el_(e,13),usage:el_(e,15)};break;
      case "ST":cur=newRemit();cur.stType=el_(e,1);cur.stControl=el_(e,2);res.remits.push(cur);claim=null;line=null;
        if(cur.stType&&cur.stType!=="835")res.warnings.push("Transaction set "+cur.stType+" found. This reader expects 835 remittance advice.");
        break;
      case "SE":claim=null;line=null;cur=null;break;
      case "BPR":ensure().bpr={code:el_(e,1),amount:num(el_(e,2)),flag:el_(e,3),method:el_(e,4),format:el_(e,5),date:el_(e,16)};break;
      case "TRN":ensure();cur.trn=el_(e,2);cur.trnOrigId=el_(e,3);break;
      case "N1":
        if(!claim){ensure();
          if(el_(e,1)==="PR"){cur.payer=el_(e,2);cur.payerId=el_(e,4);}
          else if(el_(e,1)==="PE"){cur.payee=el_(e,2);cur.payeeIdQual=el_(e,3);cur.payeeId=el_(e,4);}
        }break;
      case "LX":claim=null;line=null;break;
      case "CLP":
        ensure();line=null;claimSeq++;
        claim={seq:claimSeq,remit:cur.n,pcn:el_(e,1),status:el_(e,2),billed:num(el_(e,3))||0,paid:num(el_(e,4))||0,patResp:num(el_(e,5))||0,
          filing:el_(e,6),payerClaim:el_(e,7),facility:el_(e,8),freq:el_(e,9),drg:el_(e,11),rendNpi:"",from:"",to:"",received:"",
          cas:[],rarcs:[],lines:[],amt:{}};
        claim.statusText=CLAIM_STATUS[claim.status]||(claim.status?"Status "+claim.status:"");
        cur.claims.push(claim);break;
      case "NM1":if(claim&&el_(e,1)==="82")claim.rendNpi=el_(e,9);break;
      case "MOA":if(claim)for(i=3;i<=7;i++)if(el_(e,i))claim.rarcs.push(el_(e,i));break;
      case "MIA":if(claim){if(el_(e,5))claim.rarcs.push(el_(e,5));for(i=20;i<=24;i++)if(el_(e,i))claim.rarcs.push(el_(e,i));}break;
      case "REF":if(line&&el_(e,1)==="6R")line.ctl=el_(e,2);break;
      case "DTM":
        var q=el_(e,1),dv=dtmVal(e);
        if(line){if(q==="472"||(!line.dos&&(q==="150"||q==="151"))){line.dos=dv.from;line.dosTo=dv.to;}}
        else if(claim){if(q==="232"){claim.from=dv.from;if(dv.to&&!claim.to)claim.to=dv.to;}else if(q==="233")claim.to=dv.from;else if(q==="050")claim.received=dv.from;}
        else if(q==="405"){ensure().prodDate=dv.from;}
        break;
      case "LIN":case "CTP":ignoredNdc++;break;
      case "CAS":
        tgt=line||claim;
        if(!tgt){res.warnings.push("CAS segment outside a claim was ignored.");break;}
        for(i=2;i<e.length;i+=3){
          var code=el_(e,i);if(!code)continue;
          tgt.cas.push({level:line?"line":"claim",group:el_(e,1).toUpperCase(),carc:code,amount:num(el_(e,i+1))||0,qty:num(el_(e,i+2))});
        }
        break;
      case "SVC":
        if(!claim){res.warnings.push("SVC segment outside a claim was ignored.");break;}
        var c=el_(e,1).split(seps.sub),oc=el_(e,6).split(seps.sub);
        line={claimSeq:claim.seq,remit:claim.remit,pcn:claim.pcn,payerClaim:claim.payerClaim,qual:(c[0]||"").trim(),code:(c[1]||"").trim(),
          mods:c.slice(2,6).map(function(x){return x.trim();}).filter(Boolean),billed:num(el_(e,2))||0,paid:num(el_(e,3))||0,rev:el_(e,4),
          units:el_(e,5)!==""?num(el_(e,5)):null,origUnits:el_(e,7)!==""?num(el_(e,7)):null,origCode:(oc[1]||"").trim(),
          dos:"",dosTo:"",allowed:null,ctl:"",cas:[],rarcs:[],amt:{}};
        claim.lines.push(line);break;
      case "AMT":
        tgt=line||claim;
        if(tgt){var a=num(el_(e,2));tgt.amt[el_(e,1)]=a;if(line&&el_(e,1)==="B6")line.allowed=a;}
        break;
      case "LQ":if(line&&el_(e,1)==="HE"&&el_(e,2))line.rarcs.push(el_(e,2));break;
      case "PLB":
        ensure();
        for(i=3;i+1<e.length;i+=2){
          var comp=el_(e,i).split(seps.sub),amt=num(el_(e,i+1));
          if(!el_(e,i)&&amt==null)continue;
          cur.plb.push({remit:cur.n,provider:el_(e,1),period:el_(e,2),reason:(comp[0]||"").trim(),ref:(comp[1]||"").trim(),amount:amt||0});
        }
        break;
      default:break;
    }
  });
  /* finalize */
  var T={billed:0,paid:0,patResp:0,adjustments:0,prAdj:0,interest:0,prMismatch:0,claims:0,denied:0,zeroPaid:0,plb:0,bprTotal:0,expected:0,diff:0,unbalanced:0,reconciled:true,hasBpr:false};
  res.remits=res.remits.filter(function(rm){return rm.claims.length||rm.plb.length||rm.bpr;});
  res.remits.forEach(function(rm,ri){
    rm.n=ri+1;
    rm.claims.forEach(function(cl){
      cl.remit=rm.n;
      var all=cl.cas.slice();
      cl.lines.forEach(function(ln){ln.remit=rm.n;all=all.concat(ln.cas);});
      var nonPr=0,pr=0,sum=0;
      all.forEach(function(x){sum+=x.amount;if(x.group==="PR")pr+=x.amount;else nonPr+=x.amount;});
      cl.adjTotal=r2(nonPr);cl.prCas=r2(pr);cl.casTotal=r2(sum);cl.allCas=all;
      /* AMT*I interest: claim-level wins, else sum of line-level (never both, to avoid double counting) */
      cl.interest=cl.amt&&cl.amt.I!=null?r2(cl.amt.I):r2(cl.lines.reduce(function(a,ln){return a+(ln.amt&&ln.amt.I!=null?ln.amt.I:0);},0));
      cl.prMismatch=Math.abs(cl.patResp-cl.prCas)>=0.01&&(cl.prCas!==0||cl.patResp!==0);
      cl.hasCas=all.length>0;
      cl.balanced=!cl.hasCas||Math.abs(cl.billed-sum-cl.paid)<0.01;
      cl.denied=cl.status==="4";
      cl.zeroPaid=!cl.denied&&cl.status!=="22"&&cl.billed>0&&cl.paid===0;
      var rarcs=cl.rarcs.slice();cl.lines.forEach(function(ln){ln.rarcs.forEach(function(r){rarcs.push(r);});});
      cl.allRarcs=rarcs.filter(function(x,i){return rarcs.indexOf(x)===i;});
    });
    rm.paid=r2(rm.claims.reduce(function(a,c){return a+c.paid;},0));
    rm.plbTotal=r2(rm.plb.reduce(function(a,p){return a+p.amount;},0));
    rm.expected=r2(rm.paid-rm.plbTotal);
    if(rm.bpr&&rm.bpr.amount!=null){
      rm.bprTotal=rm.bpr.flag==="D"?-rm.bpr.amount:rm.bpr.amount;
      rm.diff=r2(rm.bprTotal-rm.expected);
      if(rm.bpr.code==="H"){rm.skipped=true;rm.reconciled=null;rm.warnings.push("BPR01 is H (notification only), so the total was not reconciled.");}
      else{
        rm.reconciled=Math.abs(rm.diff)<0.01;
        if(!rm.reconciled)rm.warnings.push("BPR total "+money(rm.bprTotal)+" does not equal the sum of CLP paid "+money(rm.paid)+" minus PLB "+money(rm.plbTotal)+" (expected "+money(rm.expected)+", difference "+money(rm.diff)+").");
      }
    }else{rm.reconciled=null;if(rm.claims.length)rm.warnings.push("No BPR total found, so the payment could not be reconciled.");}
    T.hasBpr=T.hasBpr||rm.bprTotal!=null;
    if(rm.bprTotal!=null)T.bprTotal+=rm.bprTotal;
    T.expected+=rm.expected;T.plb+=rm.plbTotal;
    if(rm.reconciled===false)T.reconciled=false;
    rm.claims.forEach(function(cl){
      res.claims.push(cl);cl.lines.forEach(function(ln){res.lines.push(ln);});
      T.claims++;T.billed+=cl.billed;T.paid+=cl.paid;T.patResp+=cl.patResp;T.adjustments+=cl.adjTotal;T.prAdj+=cl.prCas;T.interest+=cl.interest;
      if(cl.denied)T.denied++;if(cl.zeroPaid)T.zeroPaid++;if(!cl.balanced)T.unbalanced++;if(cl.prMismatch)T.prMismatch++;
    });
    rm.plb.forEach(function(p){res.plb.push(p);});
    rm.warnings.forEach(function(w){res.warnings.push("Remit "+rm.n+": "+w);});
  });
  ["billed","paid","patResp","adjustments","prAdj","interest","plb","bprTotal","expected"].forEach(function(k){T[k]=r2(T[k]);});
  T.diff=r2(T.bprTotal-T.expected);
  if(ignoredNdc)res.warnings.push(ignoredNdc+" LIN/CTP segment(s) (NDC / pricing detail) were present and are not decoded by this reader; the claim and line amounts above do not include that detail.");
  if(T.interest)res.warnings.push("Interest of "+money(T.interest)+" was reported in AMT*I segments. It is shown separately and is not part of the billed-minus-adjustments-equals-paid check.");
  if(T.prMismatch)res.warnings.push(T.prMismatch+" claim(s) where CLP05 patient responsibility does not equal the total PR adjustments. Check those claims before billing the patient.");
  if(T.unbalanced)res.warnings.push(T.unbalanced+" claim(s) where billed minus all adjustments does not equal paid. Check reversals, crossovers and interest on those claims.");
  res.totals=T;
  if(!res.claims.length)res.errors.push("No CLP (claim payment) segments were found. This does not look like an 835 remittance file"+(res.remits.length?"":" or it has no readable segments")+".");
  res.ok=res.errors.length===0;
  return res;
};
MR.adjText=function(list){return list.map(function(x){return x.group+"-"+x.carc+" "+plain(x.amount);}).join("; ");};
MR.claimRows835=function(res){
  var head=["Remit","Payer","Payer ID","Trace / EFT number","Payment date","Patient control no.","Payer claim control no.","Status code","Status","Billed","Paid","Patient responsibility (CLP05)","PR adjustments total","PR matches CLP05","Interest (AMT*I)","Adjustments (non-PR)","Adjustment codes (group-CARC amount)","Remark codes (RARC)","Statement from","Statement to","Rendering NPI","Denied","Zero paid","Balances"];
  var rows=[head];
  var rm={};res.remits.forEach(function(r){rm[r.n]=r;});
  res.claims.forEach(function(c){
    var r=rm[c.remit]||{};
    rows.push([c.remit,r.payer||"",r.payerId||"",r.trn||"",r.bpr?fmtD(r.bpr.date):"",c.pcn,c.payerClaim,c.status,c.statusText,c.billed,c.paid,c.patResp,c.prCas,c.prMismatch?"N":"Y",c.interest||0,c.adjTotal,MR.adjText(c.allCas),c.allRarcs.join("; "),fmtD(c.from),fmtD(c.to),c.rendNpi,c.denied?"Y":"N",c.zeroPaid?"Y":"N",c.balanced?"Y":"N"]);
  });
  return rows;
};
function fmtD(s){var m=MR.parseDate(s);return m==null?(s||""):MR.fmtDate(m);}
MR.lineRows835=function(res){
  var head=["Remit","Payer","Patient control no.","Payer claim control no.","Procedure qualifier","Procedure","Modifiers","Revenue code","Billed","Paid","Allowed","Units","Service date","Service date to","Adjustment codes (group-CARC amount)","Remark codes (RARC)","Line control no."];
  var rows=[head],rm={};res.remits.forEach(function(r){rm[r.n]=r;});
  res.lines.forEach(function(l){
    rows.push([l.remit,(rm[l.remit]||{}).payer||"",l.pcn,l.payerClaim,l.qual,l.code,l.mods.join(" "),l.rev,l.billed,l.paid,l.allowed,l.units!=null?l.units:l.origUnits,fmtD(l.dos),fmtD(l.dosTo||""),MR.adjText(l.cas),l.rarcs.join("; "),l.ctl]);
  });
  return rows;
};
/* One row per adjustment, for the denial analyzer */
MR.adjustmentRows835=function(res){
  var headers=["Claim","Payer","CPT","Group","CARC","RARC","Billed","Paid","Adjustment","DOS","Denial date","Status","Adjustment level"],rows=[],rm={},claimLevel=0;
  res.remits.forEach(function(r){rm[r.n]=r;});
  res.claims.forEach(function(c){
    var r=rm[c.remit]||{},pay=r.bpr?fmtD(r.bpr.date):"";
    /* claim-level CAS has no procedure: label it instead of a blank CPT bucket, and take DOS from the statement dates (or first line) */
    var claimDos=fmtD(c.from||c.to||(c.lines.length?c.lines[0].dos:""));
    c.cas.forEach(function(x){claimLevel++;rows.push([c.pcn,r.payer||"",'(claim level)',x.group,x.carc,c.rarcs.join("; "),plain(c.billed),plain(c.paid),plain(x.amount),claimDos,pay,c.statusText,"claim"]);});
    c.lines.forEach(function(l){
      l.cas.forEach(function(x){rows.push([c.pcn,r.payer||"",l.code+(l.mods.length?"-"+l.mods.join("-"):""),x.group,x.carc,l.rarcs.concat(c.rarcs).join("; "),plain(l.billed),plain(l.paid),plain(x.amount),fmtD(l.dos||c.from),pay,c.statusText,"line"]);});
    });
  });
  return{headers:headers,rows:rows,claimLevelRows:claimLevel};
};
/* A small invented remit: every name, id and number is made up. */
MR.sample835=function(o){
  o=o||{};
  var el=o.el||"*",sub=o.sub||":",seg=o.seg==null?"~\n":o.seg;
  function p(){return Array.prototype.slice.call(arguments).join(el);}
  function pad(s,n){s=String(s);while(s.length<n)s+=" ";return s;}
  var S=[
    p("ISA","00",pad("",10),"00",pad("",10),"ZZ",pad("SAMPLEPLAN",15),"ZZ",pad("DEMOCLINIC",15),"261210","1200","^","00501","000000001","0","T",sub),
    p("GS","HP","SAMPLEPLAN","DEMOCLINIC","20261210","1200","1","X","005010X221A1"),
    p("ST","835","0001"),
    p("BPR","I","285.00","C","ACH","CCP","","","","","","","","","","","20261210"),
    p("TRN","1","EFT000SAMPLE1","1999999999"),
    p("DTM","405","20261210"),
    p("N1","PR","SAMPLE HEALTH PLAN","XV","99999"),
    p("N1","PE","DEMO CLINIC","XX","1000000000"),
    p("LX","1"),
    p("CLP","ACCT-SMP-0001","1","350","210","40","12","PCN-SMP-1","11","1"),
    p("NM1","82","1","TESTER","SAMPLE","","","","XX","1000000001"),
    p("DTM","232","20261105"),
    p("SVC","HC"+sub+"99213"+sub+"25","200","130","","1"),
    p("DTM","472","20261105"),
    p("CAS","CO","45","50"),p("CAS","PR","1","20"),p("AMT","B6","150"),
    p("SVC","HC"+sub+"85025","150","80","","1"),
    p("DTM","472","20261105"),
    p("CAS","CO","45","50"),p("CAS","PR","1","20"),p("AMT","B6","100"),
    p("CLP","ACCT-SMP-0002","4","500","0","0","12","PCN-SMP-2","11","1"),
    p("DTM","232","20261106"),
    p("SVC","HC"+sub+"93000","200","0","","1"),
    p("DTM","472","20261106"),
    p("CAS","CO","97","200"),p("LQ","HE","N20"),
    p("SVC","HC"+sub+"71046"+sub+"26","300","0","","1"),
    p("DTM","472","20261106"),
    p("CAS","CO","97","200"),p("CAS","CO","45","100"),
    p("CLP","ACCT-SMP-0003","2","120","90","0","12","PCN-SMP-3","11","1"),
    p("CAS","CO","45","30"),p("MOA","","","MA01"),
    p("CLP","ACCT-SMP-0004","1","80","0","80","12","PCN-SMP-4","11","1"),
    p("CAS","PR","1","80"),
    p("PLB","1999999990","20261231","WO"+sub+"SMPREF1","15"),
    p("SE","32","0001"),
    p("GE","1","1"),
    p("IEA","1","000000001")
  ];
  return S.join(seg)+seg;
};

/* ------------------------------------------------------------------ denial analyzer logic */
var DCACHE={};
/* unavailable:true means the decoder list could not be loaded/run at all. That is NOT cached,
   so a later retry (once the bundle loads) can succeed, and the UI labels it distinctly from
   a code that is genuinely not in the bundled list. */
MR.decode=function(code){
  code=String(code||"").toUpperCase().trim();
  if(!code)return null;
  if(DCACHE[code])return DCACHE[code];
  var out={known:false,meaning:"",next:"",unavailable:false},tool=null,responded=false;
  try{tool=typeof toolById==="function"?toolById("med-denial-decoder"):null;}catch(e){tool=null;}
  if(tool&&typeof tool.run==="function"){
    try{
      if(/^[A-Z]\d{1,3}$/.test(code)){
        var t=String(tool.run(code)||"");responded=t.trim().length>0;
        var m=new RegExp("^"+code+"\\s+\\S+\\s+(.+)$","m").exec(t);
        if(m){out.known=true;out.meaning=m[1].trim();var n=/^Next step:\s*(.+)$/m.exec(t);if(n)out.next=n[1].trim();}
      }else if(/^\d{1,3}$/.test(code)){
        var a=String(tool.run("CO-"+code)||""),b=String(tool.run("PR-"+code)||"");responded=a.trim().length>0;
        var m2=/^Reason:\s*(.+)$/m.exec(a);
        if(m2){
          out.known=true;out.meaning=m2[1].trim();
          var na=/^Next step:\s*(.+)$/m.exec(a),nb=/^Next step:\s*(.+)$/m.exec(b);
          /* the decoder falls back to a generic group-level step; only keep a step that is the same under CO and PR (code specific) */
          if(na&&nb&&na[1]===nb[1])out.next=na[1].trim();
        }
      }else responded=true; /* not a code shape the decoder knows: genuinely unlisted */
    }catch(e){responded=false;}
  }
  if(!responded){out.unavailable=true;return out;}
  DCACHE[code]=out;return out;
};
MR.decodeLabel=function(code){
  var d=MR.decode(code);
  if(!d)return "";
  if(d.unavailable)return "decoder list could not load";
  return d.known?d.meaning:"not in the bundled list";
};
var GCACHE={};
MR.groupName=function(g){
  g=String(g||"").toUpperCase();if(!g)return "";
  if(GCACHE[g]!==undefined)return GCACHE[g];
  var nm="",responded=false;
  try{
    var tool=typeof toolById==="function"?toolById("med-denial-decoder"):null;
    if(tool&&/^[A-Z]{2}$/.test(g)){var t=String(tool.run(g+"-45")||"");responded=t.trim().length>0;var m=/^Group\s+\S+\s+([^:]+):/m.exec(t);if(m)nm=m[1].trim();}
    else if(tool)responded=true;
  }catch(e){responded=false;}
  if(responded)GCACHE[g]=nm; /* never cache a load failure */
  return nm;
};

function normHdr(h){return String(h||"").toLowerCase().replace(/[^a-z0-9]/g,"");}
/* Scored header mapping: exact header names beat substring hits, a longer matched
   fraction beats a short one (so "Expected Paid" maps to expected, not paid), and a
   spec's `not` regex vetoes a header outright. Greedy by score, spec order breaks ties. */
MR.autoMap=function(headers,specs){
  var map={},used={},norm=headers.map(normHdr),pairs=[];
  specs.forEach(function(sp,si){
    map[sp.k]=-1;
    norm.forEach(function(h,i){
      if(!h)return;
      if(sp.not&&sp.not.test(h))return;
      var score=-1;
      if(sp.exact&&sp.exact.indexOf(h)>=0)score=100;
      else{
        var m=sp.re.exec(h);
        if(m)score=50+(m[0].length/h.length)*20-(h.indexOf(m[0])>0?2:0);
      }
      if(score>=0)pairs.push({k:sp.k,i:i,score:score,si:si});
    });
  });
  pairs.sort(function(a,b){return (b.score-a.score)||(a.si-b.si)||(a.i-b.i);});
  pairs.forEach(function(p){
    if(map[p.k]>=0||used[p.i])return;
    map[p.k]=p.i;used[p.i]=1;
  });
  return map;
};
var DEN_SPECS=[
  {k:"carc",exact:["carc","reasoncode","denialcode"],re:/carc|reasoncode|adjustmentreason|adjreason|denialcode|denialreason|adjcode|^reason$|adjustmentcode|casreason|denialcarc/},
  {k:"rarc",exact:["rarc","remarkcode"],re:/rarc|remark/},
  {k:"group",exact:["group","groupcode"],re:/groupcode|adjgroup|adjustmentgroup|^group$|casgroup|^grp/},
  {k:"date",exact:["denialdate","remitdate"],re:/denialdate|remitdate|paymentdate|checkdate|adjudicat|processed|posted|eradate|paiddate|dateofdenial|remitteddate/},
  {k:"dos",exact:["dos","dateofservice","servicedate"],re:/^dos|dateofservice|servicedate|svcdate|servicefrom|fromdate/},
  {k:"adjustment",exact:["adjustment","adjustmentamount","deniedamount"],re:/adjustmentamount|adjamount|adjamt|^adjustment$|^adj$|deniedamount|denialamount|denied|writeoff|adjustments$/},
  {k:"billed",exact:["billed","billedamount","charges"],re:/billed|charge|gross/,not:/denied|adjustment/},
  {k:"paid",exact:["paid","paidamount","payment"],re:/paid|payment|pmt|remitted/,not:/expected|allowed|contract|fee|date/},
  {k:"cpt",exact:["cpt","hcpcs","procedurecode"],re:/cpt|hcpcs|procedure|proccode|servicecode|^code$|^proc$/},
  {k:"claim",exact:["claim","claimnumber","account"],re:/claim|account|acct|encounter|invoice|pcn|patientcontrol|visit/},
  {k:"payer",exact:["payer","payor","insurance"],re:/payer|payor|insurance|carrier|plan|financialclass/}
];
MR.DEN_SPECS=DEN_SPECS;
function cell(r,i){return i>=0&&i<r.length?String(r[i]==null?"":r[i]).trim():"";}
/* Parse a reason-code cell into CARCs and RARCs.
   - Letter+digit tokens (N20, MA130, M123) are RARCs, never phantom CARCs.
   - Group-prefixed codes (CO-97) are CARCs wherever they appear.
   - Bare numbers are CARCs only when the whole cell is code tokens, so free text
     like "claim 123 denied" invents no code. */
MR.parseReasonCell=function(s,groupDefault){
  var carcs=[],rarcs=[],lastGroup=(groupDefault||"").toUpperCase();
  var toks=String(s||"").toUpperCase().split(/[\s,;\/|]+/).filter(function(t){return t&&t!=="-"&&t!==":";});
  var codeOnly=toks.length>0&&toks.every(function(t){
    return /^(CO|PR|OA|PI|CR)[-:]?\d{1,3}$/.test(t)||/^\d{1,3}$/.test(t)||/^[A-Z]{1,2}\d{1,4}$/.test(t)||/^(CO|PR|OA|PI|CR)$/.test(t);
  });
  toks.forEach(function(t){
    var m;
    if((m=/^(CO|PR|OA|PI|CR)[-:]?(\d{1,3})$/.exec(t))){
      lastGroup=m[1];
      carcs.push({group:m[1],code:m[2].replace(/^0+(?=\d)/,"")});
    }else if(/^(CO|PR|OA|PI|CR)$/.test(t)){
      lastGroup=t;
    }else if(/^[A-Z]{1,2}\d{1,4}$/.test(t)){
      if(rarcs.indexOf(t)<0)rarcs.push(t);
    }else if(codeOnly&&(m=/^(\d{1,3})$/.exec(t))){
      carcs.push({group:lastGroup,code:m[1].replace(/^0+(?=\d)/,"")});
    }
  });
  /* group-prefixed codes buried in free text, e.g. "denied CO-50 non-covered" */
  if(!codeOnly){
    var re=/\b(CO|PR|OA|PI|CR)\s*[-:]\s*(\d{1,3})\b/g,m2,seen={};
    carcs.forEach(function(c){seen[c.group+"-"+c.code]=1;});
    while((m2=re.exec(String(s||"").toUpperCase()))){
      var key=m2[1]+"-"+m2[2].replace(/^0+(?=\d)/,"");
      if(!seen[key]){seen[key]=1;carcs.push({group:m2[1],code:key.split("-")[1]});}
    }
  }
  return{carcs:carcs,rarcs:rarcs};
};
MR.parseCarcCell=function(s,groupDefault){return MR.parseReasonCell(s,groupDefault).carcs;};
/* rows: arrays of cells (no header). map: field -> column index or -1.
   opt: {hideCO45, hidePR} */
MR.analyzeRows=function(rows,map,opt){
  opt=opt||{};
  var recs=[],skipped=0,multi=0,rarcExtracted=0;
  var amountBasis=map.adjustment>=0?"adjustment":(map.billed>=0&&map.paid>=0?"billed-paid":"none");
  rows.forEach(function(r){
    if(!r.some(function(x){return String(x).trim()!=="";}))return;
    var grp=cell(r,map.group).toUpperCase().replace(/[^A-Z]/g,"").slice(0,2);
    var parsed=MR.parseReasonCell(cell(r,map.carc),grp),ents=parsed.carcs;
    if(parsed.rarcs.length)rarcExtracted++;
    if(!ents.length)ents=[{group:grp,code:""}];
    var billed=num(cell(r,map.billed)),paid=num(cell(r,map.paid)),adj=num(cell(r,map.adjustment)),amount=0;
    if(adj!=null)amount=Math.abs(adj);
    else if(billed!=null&&paid!=null)amount=Math.max(0,billed-paid);
    var vis=ents.filter(function(x){
      if(opt.hideCO45&&x.code==="45"&&(x.group===""||x.group==="CO"))return false;
      if(opt.hidePR&&x.group==="PR")return false;
      return true;
    });
    if(!vis.length){skipped++;return;}
    if(ents.length>1&&ents[0].code!=="")multi++;
    var rarcCell=cell(r,map.rarc);
    recs.push({payer:cell(r,map.payer)||"(blank)",cpt:cell(r,map.cpt).toUpperCase()||"(blank)",claim:cell(r,map.claim),amount:amount,ents:vis,
      rarc:rarcCell||parsed.rarcs.join("; "),dos:cell(r,map.dos),date:cell(r,map.date)});
  });
  function agg(){return{m:{},add:function(k,cnt,d,extra){var o=this.m[k]||(this.m[k]={key:k,count:0,dollars:0,payers:{},cpts:{},groups:{}});o.count+=cnt;o.dollars+=d;return o;}};}
  var A={carc:agg(),payer:agg(),cpt:agg(),group:agg()},total={rows:recs.length,dollars:0};
  recs.forEach(function(rc){
    total.dollars+=rc.amount;
    var p=A.payer.add(rc.payer,1,rc.amount);void p;
    A.cpt.add(rc.cpt,1,rc.amount);
    rc.ents.forEach(function(x,i){
      var o=A.carc.add(x.code||"(no code)",1,i===0?rc.amount:0);
      o.payers[rc.payer]=(o.payers[rc.payer]||0)+(i===0?rc.amount:0);
      o.cpts[rc.cpt]=(o.cpts[rc.cpt]||0)+(i===0?rc.amount:0);
      o.groups[x.group||"?"]=1;
      A.group.add(x.group||"(none)",1,i===0?rc.amount:0);
    });
  });
  function pareto(a,by){
    var list=Object.keys(a.m).map(function(k){var o=a.m[k];return{key:o.key,count:o.count,dollars:o.dollars,payers:o.payers,cpts:o.cpts,groups:o.groups};});
    list.sort(function(x,y){var d=by==="count"?y.count-x.count:y.dollars-x.dollars;if(d)return d;d=by==="count"?y.dollars-x.dollars:y.count-x.count;if(d)return d;return x.key<y.key?-1:x.key>y.key?1:0;});
    var tot=list.reduce(function(s,o){return s+(by==="count"?o.count:o.dollars);},0),cum=0,vitalDone=false;
    list.forEach(function(o){
      o.dollars=r2(o.dollars);
      var v=by==="count"?o.count:o.dollars;
      o.pct=tot>0?v/tot*100:0;cum+=v;o.cum=tot>0?cum/tot*100:0;
      o.vital=!vitalDone;if(o.cum>=80-1e-9)vitalDone=true;
    });
    return list;
  }
  var out={records:recs.length,skippedRows:skipped,multiCode:multi,rarcExtracted:rarcExtracted,amountBasis:amountBasis,totalDollars:r2(total.dollars),views:{}};
  ["carc","payer","cpt","group"].forEach(function(k){out.views[k]={dollars:pareto(A[k],"dollars"),count:pareto(A[k],"count")};});
  out.top5=out.views.carc.dollars.slice(0,5).map(function(o){
    function top(m){var b="",bv=-1;Object.keys(m).forEach(function(k){if(m[k]>bv){bv=m[k];b=k;}});return b;}
    return{code:o.key,count:o.count,dollars:o.dollars,share:out.totalDollars>0?o.dollars/out.totalDollars*100:0,topPayer:top(o.payers),topCpt:top(o.cpts),groups:Object.keys(o.groups).filter(function(g){return g!=="?";}).sort()};
  });
  return out;
};

/* ------------------------------------------------------------------ deadlines */
/* Default rules are editable starting points, stamped Dec 2026. Only the Medicare
   timely-filing rule is a named programme rule (calendar-year based); the rest are
   examples with no payer source and must be replaced/confirmed per contract. */
MR.RULES_STAMP="Defaults stamped Dec 2026. Confirm every rule against the current payer contract or manual before relying on it.";
MR.DEFAULT_RULES=[
  {name:"Medicare Part B",filingRule:"medicare-timely",filingN:12,filingUnit:"months",appealN:120,appealUnit:"days",rcvDays:5,note:"Medicare timely filing is calendar-year based, not 12 months from service: services Jan 1-Sep 30 must be filed by Dec 31 of the following year; services Oct 1-Dec 31 by Dec 31 of the second following year (CMS Medicare timely-filing rule, default stamped Dec 2026; verify current CMS/MAC guidance). First-level appeal (redetermination) within 120 days of the initial determination, receipt presumed 5 days after the notice date. Editing the filing limit below replaces this rule with your own limit."},
  {name:"Medicare Part A",filingRule:"medicare-timely",filingN:12,filingUnit:"months",appealN:120,appealUnit:"days",rcvDays:5,note:"Medicare timely filing is calendar-year based, not 12 months from service: services Jan 1-Sep 30 must be filed by Dec 31 of the following year; services Oct 1-Dec 31 by Dec 31 of the second following year (CMS Medicare timely-filing rule, default stamped Dec 2026; verify current CMS/MAC guidance). Use the through date as the date of service. Redetermination within 120 days of the initial determination. Editing the filing limit below replaces this rule with your own limit."},
  {name:"Medicaid (varies by state)",filingN:12,filingUnit:"months",appealN:90,appealUnit:"days",rcvDays:0,note:"Example placeholder only, no state source (stamped Dec 2026). Medicaid limits differ by state and plan. Replace with your state or MCO rule."},
  {name:"Commercial (90 day filing)",filingN:90,filingUnit:"days",appealN:180,appealUnit:"days",rcvDays:0,note:"Example only, no payer source (stamped Dec 2026). Confirm in your payer contract."},
  {name:"Commercial (180 day filing)",filingN:180,filingUnit:"days",appealN:180,appealUnit:"days",rcvDays:0,note:"Example only, no payer source (stamped Dec 2026). Confirm in your payer contract."},
  {name:"Custom payer",filingN:365,filingUnit:"days",appealN:60,appealUnit:"days",rcvDays:0,note:"Example only (stamped Dec 2026). Edit to match your contract."}
];
/* Medicare timely filing: Dec 31 of following year, or second following year for Oct-Dec DOS. */
MR.medicareTimelyFiling=function(dosMs){
  var d=new Date(dosMs),y=d.getUTCFullYear()+(d.getUTCMonth()>=9?2:1);
  return Date.UTC(y,11,31);
};
function addPeriod(ms,n,unit){return unit==="months"?MR.addMonths(ms,n):MR.addDays(ms,n);}
MR.trafficLight=function(days,thr){
  thr=thr||{};var red=thr.red==null?7:thr.red,amber=thr.amber==null?30:thr.amber;
  if(days<0)return"expired";
  if(days<=red)return"red";
  if(days<=amber)return"amber";
  return"green";
};
MR.deadline=function(rule,dosMs,remitMs,asOfMs,thr){
  var out={filing:null,appeal:null};
  function mk(date,anchor){var d=MR.daysBetween(asOfMs,date);return{date:date,days:d,status:MR.trafficLight(d,thr),anchor:anchor};}
  if(rule&&dosMs!=null){
    if(rule.filingRule==="medicare-timely")out.filing=mk(MR.medicareTimelyFiling(dosMs),dosMs);
    else if(rule.filingN!=null&&+rule.filingN>0)out.filing=mk(addPeriod(dosMs,+rule.filingN,rule.filingUnit),dosMs);
  }
  if(rule&&remitMs!=null&&rule.appealN!=null&&+rule.appealN>0)out.appeal=mk(addPeriod(MR.addDays(remitMs,+rule.rcvDays||0),+rule.appealN,rule.appealUnit),remitMs);
  return out;
};
/* Exact payer match only (case/space-insensitive). A partial name like "Medicare" or
   "Commercial" must never silently pick Part B or the 90-day rule. */
function normRuleName(s){return String(s||"").trim().toLowerCase().replace(/\s+/g," ");}
MR.findRule=function(rules,name){
  var q=normRuleName(name),i;
  if(!q)return null;
  for(i=0;i<rules.length;i++)if(normRuleName(rules[i].name)===q)return rules[i];
  return null;
};
MR.ruleSuggestions=function(rules,name){
  var q=normRuleName(name);if(!q)return[];
  return rules.filter(function(r){var n=normRuleName(r.name);return n.indexOf(q)===0||q.indexOf(n)===0||n.split(" ")[0]===q.split(" ")[0];}).map(function(r){return r.name;});
};
/* Validate stored/edited rules field by field; migrate the old Medicare 12-month default. */
MR.sanitizeRules=function(arr){
  if(!Array.isArray(arr))return null;
  var out=[];
  arr.forEach(function(x){
    if(!x||typeof x.name!=="string"||!x.name.trim())return;
    var fN=num(x.filingN),aN=num(x.appealN),rcv=num(x.rcvDays);
    if(fN==null||fN<=0||aN==null||aN<=0)return;
    var r={name:x.name.trim(),filingN:fN,filingUnit:x.filingUnit==="months"?"months":"days",
      appealN:aN,appealUnit:x.appealUnit==="months"?"months":"days",rcvDays:rcv!=null&&rcv>0?rcv:0,
      note:typeof x.note==="string"?x.note:""};
    if(x.filingRule==="medicare-timely")r.filingRule="medicare-timely";
    else if(/^medicare part [ab]$/i.test(r.name)&&fN===12&&r.filingUnit==="months")r.filingRule="medicare-timely"; /* pre-fix stored default */
    out.push(r);
  });
  return out.length?out:null;
};
/* mode: "dos" (2 columns: DOS, payer), "remit" (2 columns: remit date, payer). 3 columns are always DOS, remit date, payer. */
MR.batchDeadlines=function(text,rules,mode,asOfMs,thr){
  var rows=MR.parseCSV(text),out=[],bad=[];
  rows.forEach(function(r,idx){
    r=r.map(function(x){return String(x).trim();});
    /* skip only a recognisable header row, never a data row with an invalid date */
    if(idx===0&&MR.parseDate(r[0])==null&&!(r.length>=3&&MR.parseDate(r[1])!=null)&&
       r.some(function(c){return /^(dos|date|service|remit|denial|payer|rule|claim)/i.test(c);}))return;
    var dos=null,remit=null,payer="",notes=[];
    function dateCell(v,label){
      if(v==null||v==="")return null;
      var d=MR.parseDate(v);
      if(d==null){var msg="Row "+(idx+1)+": "+label+" '"+v+"' is not a recognised date, so that deadline was not calculated.";bad.push(msg);notes.push(msg);}
      return d;
    }
    if(r.length>=4&&MR.parseDate(r[0])==null&&MR.parseDate(r[1])!=null&&MR.parseDate(r[2])!=null){
      /* Excel shape: claim, DOS, remit, payer */
      notes.push("First column treated as a claim reference.");
      dos=dateCell(r[1],"date of service");remit=dateCell(r[2],"remit date");payer=r[3];
      if(r.length>4)bad.push("Row "+(idx+1)+": "+r.length+" columns; extra columns after the payer were ignored.");
    }
    else if(r.length>=3){
      dos=dateCell(r[0],"date of service");remit=dateCell(r[1],"remit date");payer=r[2];
      if(r.length>3)bad.push("Row "+(idx+1)+": "+r.length+" columns; expected date of service, remit date, payer. Extra columns were ignored.");
    }
    else if(r.length===2){
      var d=dateCell(r[0],mode==="remit"?"remit date":"date of service");
      if(mode==="remit")remit=d;else dos=d;
      payer=r[1];
    }
    else{bad.push("Row "+(idx+1)+": needs a date and a payer.");return;}
    var rule=MR.findRule(rules,payer);
    var o={row:idx+1,payer:payer,rule:rule?rule.name:"",dos:dos,remit:remit,filing:null,appeal:null,note:""};
    if(!rule){
      var sug=MR.ruleSuggestions(rules,payer);
      notes.push("No exact payer rule match for '"+payer+"'."+(sug.length?" Did you mean: "+sug.join(", ")+"? Use the full rule name.":" Add a rule with that exact name or fix the payer name."));
    }
    else if(dos==null&&remit==null&&!notes.length)notes.push("Date not recognised");
    if(rule){var dl=MR.deadline(rule,dos,remit,asOfMs,thr);o.filing=dl.filing;o.appeal=dl.appeal;}
    o.note=notes.join(" ");
    out.push(o);
  });
  return{rows:out,problems:bad};
};

/* ------------------------------------------------------------------ KPIs */
var KPI_IN=[
  {k:"netAR",label:"Net accounts receivable (ending balance)",unit:"$"},
  {k:"netRev",label:"Net patient service revenue for the period",unit:"$"},
  {k:"days",label:"Days in the period",unit:"days"},
  {k:"grossCharges",label:"Gross charges for the period",unit:"$"},
  {k:"contractAdj",label:"Contractual adjustments for the period",unit:"$"},
  {k:"payments",label:"Payments collected in the period",unit:"$"},
  {k:"totalClaims",label:"Claims submitted (count)",unit:"#"},
  {k:"cleanClaims",label:"Clean claims (count, accepted with no edits or touches)",unit:"#"},
  {k:"firstPass",label:"Claims paid on first submission (count)",unit:"#"},
  {k:"deniedClaims",label:"Claims initially denied (count)",unit:"#"},
  {k:"deniedDollars",label:"Charges on initially denied claims",unit:"$"},
  {k:"submittedDollars",label:"Charges submitted (blank = gross charges)",unit:"$"},
  {k:"lagDays",label:"Total days from service or discharge to charge posting",unit:"days"},
  {k:"lagCount",label:"Encounters included in that total",unit:"#"},
  {k:"dnfb",label:"Discharged not final billed balance",unit:"$"},
  {k:"rcCost",label:"Cost of the revenue cycle function",unit:"$"},
  {k:"badDebt",label:"Bad debt write-offs",unit:"$"}
];
var BENCH="Illustrative range only: no source, year or setting (hospital vs pro-fee) is bundled with it. Confirm against a current sourced benchmark for your setting. ";
var KPIS=[
  {key:"daysAR",label:"Days in A/R",unit:"days",d:1,needs:["netAR","netRev","days"],den:function(i){return [i.netRev,i.days];},
    sym:"Net A/R / (Net patient revenue / Days in period)",tpl:"{netAR} / ({netRev} / {days})",
    calc:function(i){return i.netAR/(i.netRev/i.days);},
    def:"How many days of average daily net revenue are tied up in unpaid accounts.",
    bench:BENCH+"Often 30 to 50 days; lower is better."},
  {key:"ncr",label:"Net collection rate",unit:"%",d:1,needs:["payments","grossCharges","contractAdj"],den:function(i){return [i.grossCharges-i.contractAdj];},
    sym:"Payments / (Gross charges - Contractual adjustments) x 100",tpl:"{payments} / ({grossCharges} - {contractAdj}) x 100",
    calc:function(i){return i.payments/(i.grossCharges-i.contractAdj)*100;},
    def:"Share of the collectible amount (what you were entitled to after contract write-offs) that was actually collected.",
    bench:BENCH+"Often 95% or higher."},
  {key:"gcr",label:"Gross collection rate",unit:"%",d:1,needs:["payments","grossCharges"],den:function(i){return [i.grossCharges];},
    sym:"Payments / Gross charges x 100",tpl:"{payments} / {grossCharges} x 100",
    calc:function(i){return i.payments/i.grossCharges*100;},
    def:"Payments as a share of full billed charges, before any contractual write-off.",
    bench:BENCH+"Depends heavily on charge master levels and payer mix; track the trend more than the level."},
  {key:"clean",label:"Clean claim rate",unit:"%",d:1,needs:["cleanClaims","totalClaims"],den:function(i){return [i.totalClaims];},
    sym:"Clean claims / Claims submitted x 100",tpl:"{cleanClaims} / {totalClaims} x 100",
    calc:function(i){return i.cleanClaims/i.totalClaims*100;},
    def:"Share of claims that pass payer and clearinghouse edits with no rework before adjudication.",
    bench:BENCH+"Often 90% to 98%; many teams aim for 95% or higher."},
  {key:"fpr",label:"First pass resolution rate",unit:"%",d:1,needs:["firstPass","totalClaims"],den:function(i){return [i.totalClaims];},
    sym:"Claims paid on first submission / Claims submitted x 100",tpl:"{firstPass} / {totalClaims} x 100",
    calc:function(i){return i.firstPass/i.totalClaims*100;},
    def:"Share of claims paid correctly on the first submission, with no resubmission, appeal or follow-up.",
    bench:BENCH+"Often 85% to 95%."},
  {key:"denialCount",label:"Denial rate (by count)",unit:"%",d:1,needs:["deniedClaims","totalClaims"],den:function(i){return [i.totalClaims];},
    sym:"Initially denied claims / Claims submitted x 100",tpl:"{deniedClaims} / {totalClaims} x 100",
    calc:function(i){return i.deniedClaims/i.totalClaims*100;},
    def:"Share of submitted claims that were denied at first adjudication.",
    bench:BENCH+"Often 5% to 10%; lower is better."},
  {key:"denialDollars",label:"Denial rate (by dollars)",unit:"%",d:1,needs:["deniedDollars","submittedDollars"],den:function(i){return [i.submittedDollars];},
    sym:"Charges on denied claims / Charges submitted x 100",tpl:"{deniedDollars} / {submittedDollars} x 100",
    calc:function(i){return i.deniedDollars/i.submittedDollars*100;},
    def:"Share of submitted charges that sit on initially denied claims. Compare with the count-based rate to see whether denials skew to high-dollar claims.",
    bench:BENCH+"Often tracked alongside the count-based rate; no single standard range."},
  {key:"chargeLag",label:"Charge lag",unit:"days",d:1,needs:["lagDays","lagCount"],den:function(i){return [i.lagCount];},
    sym:"Total days from service to charge posting / Encounters",tpl:"{lagDays} / {lagCount}",
    calc:function(i){return i.lagDays/i.lagCount;},
    def:"Average days between the date of service (or discharge) and the date charges are posted.",
    bench:BENCH+"Often 1 to 3 days for professional billing and a few days for facilities."},
  {key:"dnfb",label:"DNFB days",unit:"days",d:1,needs:["dnfb","grossCharges","days"],den:function(i){return [i.grossCharges,i.days];},
    sym:"DNFB balance / (Gross charges / Days in period)",tpl:"{dnfb} / ({grossCharges} / {days})",
    calc:function(i){return i.dnfb/(i.grossCharges/i.days);},
    def:"Days of average daily gross charges that are discharged but not yet billed.",
    bench:BENCH+"Often 3 to 5 days or fewer."},
  {key:"cost",label:"Cost to collect",unit:"%",d:2,needs:["rcCost","payments"],den:function(i){return [i.payments];},
    sym:"Revenue cycle cost / Payments collected x 100",tpl:"{rcCost} / {payments} x 100",
    calc:function(i){return i.rcCost/i.payments*100;},
    def:"What it costs, in cents per dollar collected, to run billing, coding, follow-up and collections.",
    bench:BENCH+"Often 2% to 4% for hospitals and higher for small practices."},
  {key:"badDebt",label:"Bad debt rate",unit:"%",d:2,needs:["badDebt","netRev"],den:function(i){return [i.netRev];},
    sym:"Bad debt write-offs / Net patient revenue x 100",tpl:"{badDebt} / {netRev} x 100",
    calc:function(i){return i.badDebt/i.netRev*100;},
    def:"Share of net revenue written off as uncollectible. Some organisations use gross charges as the denominator; keep one basis.",
    bench:BENCH+"Often 2% to 4% of net revenue, driven mostly by self-pay balances."}
];
MR.KPI_IN=KPI_IN;MR.KPIS=KPIS;
var KPI_PAIRS={clean:["cleanClaims","totalClaims"],fpr:["firstPass","totalClaims"],denialCount:["deniedClaims","totalClaims"],denialDollars:["deniedDollars","submittedDollars"]};
MR.kpiInputs=function(raw){
  var i={};KPI_IN.forEach(function(f){i[f.k]=num(raw[f.k]);});
  if(i.submittedDollars==null&&i.grossCharges!=null)i.submittedDollars=i.grossCharges;
  return i;
};
MR.kpis=function(raw){
  var i=MR.kpiInputs(raw),out={};
  var labelOf={};KPI_IN.forEach(function(f){labelOf[f.k]=f.label;});
  KPIS.forEach(function(k){
    var missing=k.needs.filter(function(n){return i[n]==null;}),v=null,formula="",flags=[];
    var div0=false;
    if(!missing.length){
      k.needs.forEach(function(n){if(i[n]<0)flags.push("Negative input: "+labelOf[n]+". Check the figures.");});
      if(k.den(i).some(function(x){return x<0;}))flags.push("The denominator is negative (for example contractual adjustments above gross charges). Check the figures.");
      v=k.den(i).some(function(x){return x===0;})?NaN:k.calc(i);
      if(!isFinite(v)){v=null;div0=true;}
      formula=k.tpl.replace(/\{(\w+)\}/g,function(m,n){return fmtNum(i[n]);});
      if(v!=null){
        if(v<0)flags.push("Negative result. This usually means swapped or mismatched inputs, not a real KPI.");
        if(k.unit==="%"&&v>100)flags.push("Over 100%. Check the numerator and denominator; a percent may have been pasted where a count belongs, or the period may not match.");
        var pair=KPI_PAIRS[k.key];
        if(pair&&i[pair[0]]>i[pair[1]])flags.push(labelOf[pair[0]]+" is larger than "+labelOf[pair[1]]+", which cannot be right for the same period.");
        if(k.key==="ncr"&&i.payments>i.grossCharges-i.contractAdj)flags.push("Payments exceed the collectible amount (gross charges minus contractual adjustments). Check the period and figures.");
      }
    }
    out[k.key]={value:v,missing:missing,formula:formula,div0:div0,flags:flags};
  });
  return out;
};
MR.kpiRows=function(raw){
  var res=MR.kpis(raw),rows=[["KPI","Value","Unit","Formula","Flags","Benchmark note"]];
  KPIS.forEach(function(k){
    var r=res[k.key];
    rows.push([k.label,r.value==null?"":Math.round(r.value*100)/100,k.unit,k.sym,(r.flags||[]).join(" "),k.bench]);
  });
  return rows;
};
/* target: a desired value for the KPI. Returns {delta, impact:{label,value}|null} */
MR.whatIf=function(key,raw,target){
  var i=MR.kpiInputs(raw),cur=MR.kpis(raw)[key];
  if(!cur||cur.value==null||target==null||!isFinite(target))return null;
  var out={delta:target-cur.value,impact:null};
  if(key==="daysAR"&&i.netRev!=null&&i.days)out.impact={label:"Cash released from A/R",negLabel:"Additional cash tied up in A/R",value:(cur.value-target)*i.netRev/i.days};
  else if(key==="ncr"&&i.grossCharges!=null&&i.contractAdj!=null)out.impact={label:"Additional cash collected",negLabel:"Less cash collected",value:(target-cur.value)/100*(i.grossCharges-i.contractAdj)};
  else if(key==="denialDollars"&&i.submittedDollars!=null)out.impact={label:"Charges kept out of denial",negLabel:"More charges in denial",value:(cur.value-target)/100*i.submittedDollars};
  else if(key==="denialCount"&&i.totalClaims!=null)out.impact={label:"Fewer denied claims",negLabel:"More denied claims",value:(cur.value-target)/100*i.totalClaims,count:true};
  else if(key==="dnfb"&&i.grossCharges!=null&&i.days)out.impact={label:"Billing released",negLabel:"More billing held in DNFB",value:(cur.value-target)*i.grossCharges/i.days};
  if(out.impact&&out.impact.value<0){out.impact.label=out.impact.negLabel;out.impact.value=Math.abs(out.impact.value);}
  if(out.impact)delete out.impact.negLabel;
  return out;
};

/* ------------------------------------------------------------------ underpayment */
var UP_SPECS=[
  {k:"cpt",exact:["cpt","hcpcs","procedurecode"],re:/cpt|hcpcs|procedure|proccode|servicecode|^code$|^proc$/},
  {k:"units",exact:["units","qty","quantity"],re:/unit|qty|quantity/},
  {k:"billed",exact:["billed","billedamount","charges"],re:/billed|charge/},
  /* "Expected Paid" / "Allowed Amount" must never map to paid */
  {k:"paid",exact:["paid","paidamount","payment","amountpaid"],re:/paid|payment|pmt|remitted/,not:/expected|allowed|contract|fee|schedule|rate/},
  /* a contract "Fee Schedule" column is an expected amount, not a Medicare base rate */
  {k:"medicare",exact:["medicare","medicaterate","cmsrate"],re:/medicare|cms|rvu/,not:/fee|schedule|contract/},
  {k:"expected",exact:["expected","expectedpaid","expectedamount","allowed","allowedamount","contractrate","feeschedule","fee"],re:/expected|allowed|contract|feeschedule|fee|rate/},
  {k:"payer",exact:["payer","payor","insurance"],re:/payer|payor|insurance|carrier|plan/},
  {k:"claim",exact:["claim","claimnumber","account"],re:/claim|account|acct|encounter|invoice|pcn/}
];
MR.UP_SPECS=UP_SPECS;
MR.isHeaderRow=function(row,specs){
  return row.some(function(c){var n=normHdr(c);return n&&num(c)===null&&specs.some(function(s){return s.re.test(n);});});
};
/* rows: arrays of cells. map: field -> column. opt: {mode:"expected"|"pct", pct, perUnit, minDollar, minPct} */
MR.underpay=function(rows,map,opt){
  opt=opt||{};
  var minD=opt.minDollar==null?1:opt.minDollar,minP=opt.minPct==null?0:opt.minPct;
  var res={lines:[],totals:{lines:0,evaluated:0,skipped:0,invalid:0,flagged:0,over:0,expected:0,paid:0,shortfall:0,net:0},byCpt:[],warnings:[]},byc={};
  var belowPaid=0;
  rows.forEach(function(r,idx){
    if(!r.some(function(x){return String(x).trim()!=="";}))return;
    res.totals.lines++;
    var unitsTxt=cell(r,map.units),units=num(unitsTxt),paid=num(cell(r,map.paid)),billed=num(cell(r,map.billed));
    var base=opt.mode==="pct"?num(cell(r,map.medicare)):num(cell(r,map.expected));
    var u=unitsTxt===""?1:units,exp=null,invalid="";
    if(unitsTxt!==""&&(units==null||units<=0))invalid="units must be greater than zero (got '"+unitsTxt+"')";
    else if(paid!=null&&paid<0)invalid="paid amount is negative";
    else if(base!=null&&base<0)invalid=(opt.mode==="pct"?"Medicare/base rate":"expected amount")+" is negative";
    else if(base===0&&paid!=null&&paid>0)invalid="expected amount is $0 while paid is above $0; check the rate or column mapping";
    if(base!=null&&u!=null&&u>0){
      exp=opt.mode==="pct"?base*(num(opt.pct)==null?0:num(opt.pct))/100:base;
      if(opt.perUnit)exp=exp*u;
    }
    var cptRaw=cell(r,map.cpt).toUpperCase();
    var L={row:idx+1,claim:cell(r,map.claim),payer:cell(r,map.payer),cpt:cptRaw,
      cptBase:opt.stripModifiers===false?cptRaw:cptRaw.split("-")[0],
      units:u,billed:billed,paid:paid,expected:exp==null?null:r2(exp),shortfall:null,status:"SKIPPED",reason:""};
    if(invalid){L.status="INVALID";L.reason=invalid;res.totals.invalid++;res.lines.push(L);return;}
    if(paid==null||exp==null||(opt.mode==="pct"&&num(opt.pct)==null)){res.totals.skipped++;res.lines.push(L);return;}
    L.expected=r2(exp);L.shortfall=r2(L.expected-paid);
    res.totals.evaluated++;res.totals.expected+=L.expected;res.totals.paid+=paid;res.totals.net+=L.shortfall;
    if(L.expected<paid-0.004)belowPaid++;
    var need=Math.max(minD,L.expected*minP/100);
    if(L.shortfall>0.004&&L.shortfall+1e-9>=need){
      L.status="UNDER";res.totals.flagged++;res.totals.shortfall+=L.shortfall;
      var k=L.cptBase||"(blank)",o=byc[k]||(byc[k]={cpt:k,lines:0,shortfall:0});o.lines++;o.shortfall+=L.shortfall;
    }else if(-L.shortfall>0.004&&-L.shortfall+1e-9>=need)L.status="OVER",res.totals.over++;
    else L.status="OK";
    res.lines.push(L);
  });
  ["expected","paid","shortfall","net"].forEach(function(k){res.totals[k]=r2(res.totals[k]);});
  res.byCpt=Object.keys(byc).map(function(k){byc[k].shortfall=r2(byc[k].shortfall);return byc[k];}).sort(function(a,b){return b.shortfall-a.shortfall;});
  if(res.totals.evaluated>=3&&belowPaid/res.totals.evaluated>0.8)
    res.warnings.push("Expected is below paid on "+belowPaid+" of "+res.totals.evaluated+" evaluated lines. Check the Paid and Expected columns are not swapped.");
  if(res.totals.invalid)
    res.warnings.push(res.totals.invalid+" line(s) were rejected as invalid (units, negative amounts or $0 expected) and are excluded from every total. See the Status column in Show all lines.");
  return res;
};

/* ================================================================== UI */
if(typeof document==="undefined"||!OFFICE.ui||typeof OFFICE.ui.register!=="function")return;
var UI=OFFICE.ui;

function css(){
  if(document.getElementById("medria-css"))return;
  var c=[
    ".mr-priv{font-size:.78rem;font-weight:800;padding:6px 10px;border-radius:9px;background:#fef3c7;border:2px solid #b45309;color:#26190e}",
    "html[data-theme=dark] .mr-priv{background:#3b2f10;color:#fde68a;border-color:#b45309}",
    ".mr-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px}",
    ".mr-card{border:2px solid var(--ink,#26190e);border-radius:10px;padding:7px 10px;background:var(--panel,#fff);box-shadow:2px 2px 0 var(--ink,#26190e)}",
    ".mr-card b{display:block;font-size:1.15rem;line-height:1.2;word-break:break-word}.mr-card span{font-size:.72rem;font-weight:800;color:var(--ink-2,#6b5b48);text-transform:uppercase;letter-spacing:.03em}",
    ".mr-card.bad{background:#fee2e2}.mr-card.good{background:#ecfccb}.mr-card.warn{background:#fef3c7}",
    "html[data-theme=dark] .mr-card.bad{background:#4a1d1d}html[data-theme=dark] .mr-card.good{background:#1f3a14}html[data-theme=dark] .mr-card.warn{background:#3b2f10}",
    ".mr-warn{font-size:.83rem;font-weight:700;padding:6px 10px;border-radius:9px;background:#fef3c7;border:2px solid #b45309;margin:2px 0}",
    "html[data-theme=dark] .mr-warn{background:#3b2f10;color:#fde68a}",
    ".mr-warn.err{background:#fee2e2;border-color:#b3261e}html[data-theme=dark] .mr-warn.err{background:#4a1d1d;color:#fecaca}",
    ".mr-warn.ok{background:#ecfccb;border-color:#4d7c0f}html[data-theme=dark] .mr-warn.ok{background:#1f3a14;color:#d9f99d}",
    ".mr-grid{overflow:auto;max-height:min(60vh,520px);border:2px solid var(--ink,#26190e);border-radius:10px;background:var(--panel,#fff)}",
    ".mr-tbl{border-collapse:collapse;width:100%;font-size:.8rem}",
    ".mr-tbl th{position:sticky;top:0;background:#f3ead8;color:#26190e;text-align:left;padding:5px 8px;border-bottom:2px solid #cdbf9f;cursor:pointer;white-space:nowrap;user-select:none}",
    "html[data-theme=dark] .mr-tbl th{background:#3a3226;color:#f5ecdc}",
    ".mr-tbl th.asc:after{content:' \\25B2'}.mr-tbl th.desc:after{content:' \\25BC'}",
    ".mr-tbl td{padding:4px 8px;border-bottom:1px solid rgba(0,0,0,.1);vertical-align:top}.mr-tbl .n{text-align:right;white-space:nowrap}",
    ".mr-tbl tr.r-bad td{background:rgba(220,38,38,.12)}.mr-tbl tr.r-warn td{background:rgba(245,158,11,.14)}.mr-tbl tr.r-good td{background:rgba(77,124,15,.12)}",
    ".mr-foot{font-size:.75rem;color:var(--ink-2,#6b5b48);padding:4px 8px}",
    ".mr-row{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end}",
    ".mr-fld{display:flex;flex-direction:column;gap:2px;font-size:.74rem;font-weight:800;color:var(--ink-2,#6b5b48)}",
    ".mr-fld .of-in,.mr-fld .of-sel{min-width:120px}",
    ".mr-ta{width:100%;min-height:90px;font:12px/1.4 Consolas,monospace;border:2px solid var(--ink,#26190e);border-radius:9px;padding:6px;background:var(--panel,#fff);color:var(--ink,#26190e);box-sizing:border-box}",
    ".mr-h{font-size:.95rem;font-weight:900;margin:6px 0 2px}",
    ".mr-light{display:inline-block;width:14px;height:14px;border-radius:50%;border:2px solid #26190e;vertical-align:-2px;margin-right:6px}",
    ".mr-light.green{background:#22c55e}.mr-light.amber{background:#f59e0b}.mr-light.red,.mr-light.expired{background:#dc2626}",
    ".mr-kpi{border:2px solid var(--ink,#26190e);border-radius:10px;padding:8px 10px;background:var(--panel,#fff);display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:8px}",
    "@media(max-width:760px){.mr-kpi{grid-template-columns:1fr}}",
    ".mr-kpi .big{font-size:1.5rem;font-weight:900}.mr-kpi code{font-size:.74rem;word-break:break-word}",
    ".mr-in{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px}"
  ].join("\n");
  var st=document.createElement("style");st.id="medria-css";st.textContent=c;document.head.appendChild(st);
}
var PRIV='<div class="mr-priv">Do not paste patient identifiers. Everything is processed in this tab only, nothing is uploaded, and no file content is saved.</div>';

/* sortable, filterable table */
function grid(host,cols,opt){
  opt=opt||{};
  var st={rows:[],pred:null,sort:-1,dir:1},max=opt.max||500,vis=[];
  host.classList.add("mr-grid");
  function cv(c,r){return c.val?c.val(r):(c.fmt?c.fmt(r):"");}
  function render(){
    vis=st.pred?st.rows.filter(st.pred):st.rows.slice();
    if(st.sort>=0){
      var c=cols[st.sort],d=st.dir;
      vis.sort(function(a,b){var x=cv(c,a),y=cv(c,b);if(typeof x==="number"&&typeof y==="number")return(x-y)*d;x=String(x).toLowerCase();y=String(y).toLowerCase();return x<y?-d:x>y?d:0;});
    }
    var h='<table class="mr-tbl"><thead><tr>';
    cols.forEach(function(c,i){h+='<th data-i="'+i+'" class="'+(c.num?"n ":"")+(st.sort===i?(st.dir>0?"asc":"desc"):"")+'" tabindex="0">'+esc(c.label)+'</th>';});
    h+="</tr></thead><tbody>";
    vis.slice(0,max).forEach(function(r){
      h+='<tr'+(opt.rowCls&&opt.rowCls(r)?' class="'+opt.rowCls(r)+'"':"")+">";
      cols.forEach(function(c){
        var v=c.fmt?c.fmt(r):cv(c,r);
        h+='<td'+(c.num?' class="n"':"")+">"+(c.html?v:esc(v))+"</td>";
      });
      h+="</tr>";
    });
    h+="</tbody></table>";
    if(!vis.length)h+='<div class="mr-foot">'+esc(opt.empty||"No rows to show.")+"</div>";
    else if(vis.length>max)h+='<div class="mr-foot">Showing the first '+max+" of "+vis.length+" rows. Export the CSV for all of them.</div>";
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
function download(rows,name){UI.download(new Blob([MR.toCSV(rows)],{type:"text/csv;charset=utf-8"}),name);}
function cards(host,list){
  host.innerHTML=list.map(function(c){return '<div class="mr-card '+(c[3]||"")+'"><span>'+esc(c[0])+"</span><b>"+esc(c[1])+"</b>"+(c[2]?'<span style="text-transform:none;font-weight:700">'+esc(c[2])+"</span>":"")+"</div>";}).join("");
}
function mapper(host,fields,headers,map,onchange){
  var h="";
  fields.forEach(function(f){
    h+='<label class="mr-fld">'+esc(f.label)+'<select class="of-sel" data-k="'+f.k+'"><option value="-1">(none)</option>'+headers.map(function(x,i){return '<option value="'+i+'"'+(map[f.k]===i?" selected":"")+">"+esc(x||("Column "+(i+1)))+"</option>";}).join("")+"</select></label>";
  });
  host.innerHTML=h;
  Array.prototype.forEach.call(host.querySelectorAll("select"),function(s){s.addEventListener("change",function(){map[s.dataset.k]=parseInt(s.value,10);if(onchange)onchange();});});
}
function inputBlock(label,sampleBtn){
  return '<div class="of-drop" data-r="drop"><b>'+esc(label)+'</b><button type="button" class="of-btn pri" data-r="pick">Choose file</button> '+(sampleBtn?'<button type="button" class="of-btn" data-r="sample">'+esc(sampleBtn)+"</button> ":"")+
    '<input type="file" data-r="file" hidden></div>'+
    '<textarea class="mr-ta" data-r="paste" spellcheck="false" placeholder="Or paste text here"></textarea>'+
    '<div class="of-bar"><button type="button" class="of-btn pri" data-r="load">Use pasted text</button><button type="button" class="of-btn" data-r="clear">Clear all</button><span class="of-note" data-r="fname"></span></div>';
}
function wireInput(el,onText,onClear,onSample){
  var $=function(s){return el.querySelector(s);};
  UI.dropzone($('[data-r="drop"]'),$('[data-r="file"]'),function(files){
    var f=files[0];
    UI.readText(f).then(function(t){$('[data-r="fname"]').textContent=f.name+" ("+UI.fmtBytes(f.size)+")";onText(t,f.name);}).catch(function(){onText("","");});
  });
  $('[data-r="pick"]').addEventListener("click",function(){$('[data-r="file"]').click();});
  $('[data-r="load"]').addEventListener("click",function(){onText($('[data-r="paste"]').value,"pasted text");});
  $('[data-r="clear"]').addEventListener("click",function(){$('[data-r="paste"]').value="";$('[data-r="fname"]').textContent="";onClear();});
  var sb=$('[data-r="sample"]');if(sb)sb.addEventListener("click",function(){onSample();});
}
function tabs(el,names,onShow){
  var bar=el.querySelector('[data-r="tabs"]'),panels=names.map(function(n){return el.querySelector('[data-p="'+n[0]+'"]');});
  function show(i){
    Array.prototype.forEach.call(bar.querySelectorAll("button"),function(b,j){b.classList.toggle("on",j===i);});
    panels.forEach(function(p,j){if(p)p.hidden=j!==i;});
    if(onShow)onShow(names[i][0]);
  }
  bar.innerHTML=names.map(function(n,i){return '<button type="button" class="of-btn" data-t="'+i+'">'+esc(n[1])+"</button>";}).join("");
  bar.addEventListener("click",function(e){var b=e.target.closest("button[data-t]");if(b)show(+b.dataset.t);});
  show(0);
  return show;
}

/* ------------------------------------------------------------------ tool 1: 835 reader */
function mount835(el){
  css();
  el.innerHTML=PRIV+inputBlock("Drop an 835 file here (.835, .txt, .edi) or paste the raw text","Load synthetic sample")+
  '<div data-r="msg"></div><div data-r="out" hidden>'+
  '<div class="mr-cards" data-r="cards"></div><div data-r="warns"></div><div data-r="remits"></div>'+
  '<div class="of-bar" data-r="tabs"></div>'+
  '<div data-p="claims"><div class="of-bar"><input class="of-in" data-r="q" placeholder="Filter claims: claim no., code, CARC, status" style="min-width:240px">'+
    '<select class="of-sel" data-r="st"><option value="">All claims</option><option value="denied">Denied (status 4)</option><option value="zero">Zero paid</option><option value="paid">Paid</option><option value="unbal">Do not balance</option></select>'+
    '<button type="button" class="of-btn pri" data-r="expc">Export claims CSV</button><button type="button" class="of-btn" data-r="sendden">Send adjustments to Denial Analyzer</button><span class="of-note" data-r="cn"></span></div><div data-r="cg"></div></div>'+
  '<div data-p="lines" hidden><div class="of-bar"><input class="of-in" data-r="lq" placeholder="Filter lines: procedure, modifier, CARC" style="min-width:240px"><button type="button" class="of-btn pri" data-r="expl">Export lines CSV</button><span class="of-note" data-r="ln"></span></div><div data-r="lg"></div></div>'+
  '<div data-p="plb" hidden><div data-r="pg"></div></div>'+
  "</div>";
  var $=function(s){return el.querySelector(s);},res=null,cg,lg,pg;
  var claimCols=[
    {label:"Remit",num:true,val:function(c){return c.remit;}},
    {label:"Patient control no.",val:function(c){return c.pcn;}},
    {label:"Payer claim no.",val:function(c){return c.payerClaim;}},
    {label:"Status",fmt:function(c){return c.status+" "+c.statusText;}},
    {label:"Billed",num:true,val:function(c){return c.billed;},fmt:function(c){return money(c.billed);}},
    {label:"Paid",num:true,val:function(c){return c.paid;},fmt:function(c){return money(c.paid);}},
    {label:"Patient resp.",num:true,val:function(c){return c.patResp;},fmt:function(c){return money(c.patResp);}},
    {label:"Adjustments",num:true,val:function(c){return c.adjTotal;},fmt:function(c){return money(c.adjTotal);}},
    {label:"Adjustment codes",fmt:function(c){return c.allCas.map(function(x){return x.group+"-"+x.carc+" "+money(x.amount);}).join("; ");}},
    {label:"RARC",fmt:function(c){return c.allRarcs.join(", ");}},
    {label:"Flags",fmt:function(c){var f=[];if(c.denied)f.push("Denied");if(c.zeroPaid)f.push("Zero paid");if(!c.balanced)f.push("Does not balance");if(c.prMismatch)f.push("PR \u2260 CLP05");if(c.interest)f.push("Interest "+money(c.interest));return f.join(", ");}}
  ];
  var lineCols=[
    {label:"Patient control no.",val:function(l){return l.pcn;}},
    {label:"Procedure",fmt:function(l){return l.code?(l.qual?l.qual+" ":"")+l.code:"";}},
    {label:"Modifiers",fmt:function(l){return l.mods.join(" ");}},
    {label:"Rev",fmt:function(l){return l.rev;}},
    {label:"Units",num:true,val:function(l){return l.units!=null?l.units:(l.origUnits!=null?l.origUnits:0);}},
    {label:"Billed",num:true,val:function(l){return l.billed;},fmt:function(l){return money(l.billed);}},
    {label:"Paid",num:true,val:function(l){return l.paid;},fmt:function(l){return money(l.paid);}},
    {label:"Allowed",num:true,val:function(l){return l.allowed==null?-1:l.allowed;},fmt:function(l){return l.allowed==null?"":money(l.allowed);}},
    {label:"Service date",fmt:function(l){return fmtD(l.dos)+(l.dosTo?" to "+fmtD(l.dosTo):"");}},
    {label:"Adjustment codes",fmt:function(l){return l.cas.map(function(x){return x.group+"-"+x.carc+" "+money(x.amount);}).join("; ");}},
    {label:"RARC",fmt:function(l){return l.rarcs.join(", ");}}
  ];
  var plbCols=[
    {label:"Remit",num:true,val:function(p){return p.remit;}},
    {label:"Provider",val:function(p){return p.provider;}},
    {label:"Fiscal period",fmt:function(p){return fmtD(p.period);}},
    {label:"Reason",fmt:function(p){return p.reason+(PLB_REASON[p.reason]?" ("+PLB_REASON[p.reason]+")":"");}},
    {label:"Reference",val:function(p){return p.ref;}},
    {label:"Amount (positive reduces payment)",num:true,val:function(p){return p.amount;},fmt:function(p){return money(p.amount);}}
  ];
  cg=grid($('[data-r="cg"]'),claimCols,{rowCls:function(c){return c.denied?"r-bad":(c.zeroPaid||!c.balanced)?"r-warn":"";},onRender:function(a,b){$('[data-r="cn"]').textContent=a+" of "+b+" claims";},empty:"No claims match."});
  lg=grid($('[data-r="lg"]'),lineCols,{onRender:function(a,b){$('[data-r="ln"]').textContent=a+" of "+b+" service lines";},empty:"No service lines (some facility remits carry claim-level data only)."});
  pg=grid($('[data-r="pg"]'),plbCols,{empty:"No provider-level adjustments (PLB) in this file."});
  tabs(el,[["claims","Claims"],["lines","Service lines"],["plb","Provider adjustments (PLB)"]]);
  function applyClaimFilter(){
    var q=$('[data-r="q"]').value.trim().toLowerCase(),s=$('[data-r="st"]').value;
    cg.filter(function(c){
      if(s==="denied"&&!c.denied)return false;
      if(s==="zero"&&!c.zeroPaid)return false;
      if(s==="paid"&&!(c.paid>0))return false;
      if(s==="unbal"&&c.balanced)return false;
      if(!q)return true;
      var hay=[c.pcn,c.payerClaim,c.status,c.statusText,MR.adjText(c.allCas),c.allRarcs.join(" "),c.lines.map(function(l){return l.code+" "+l.mods.join(" ");}).join(" ")].join(" ").toLowerCase();
      return q.split(/\s+/).every(function(w){return hay.indexOf(w)>=0;});
    });
  }
  function applyLineFilter(){
    var q=$('[data-r="lq"]').value.trim().toLowerCase();
    lg.filter(q?function(l){var hay=[l.pcn,l.code,l.mods.join(" "),MR.adjText(l.cas),l.rarcs.join(" ")].join(" ").toLowerCase();return q.split(/\s+/).every(function(w){return hay.indexOf(w)>=0;});}:null);
  }
  $('[data-r="q"]').addEventListener("input",applyClaimFilter);
  $('[data-r="st"]').addEventListener("change",applyClaimFilter);
  $('[data-r="lq"]').addEventListener("input",applyLineFilter);
  function load(text,name){
    if(!String(text||"").trim()){$('[data-r="msg"]').innerHTML='<div class="mr-warn err">Nothing to read. Drop a file or paste the 835 text.</div>';return;}
    var r=MR.parse835(text);
    $('[data-r="msg"]').innerHTML="";
    if(!r.ok){res=null;$('[data-r="out"]').hidden=true;$('[data-r="msg"]').innerHTML='<div class="mr-warn err">'+esc(r.errors.concat(r.warnings).join(" "))+"</div>";return;}
    res=r;show();
  }
  function show(){
    var T=res.totals;
    $('[data-r="out"]').hidden=false;
    cards($('[data-r="cards"]'),[
      ["Claims",String(T.claims)],["Denied (status 4)",String(T.denied),"",T.denied?"bad":"good"],["Zero paid",String(T.zeroPaid),"",T.zeroPaid?"warn":""],
      ["Total billed",money(T.billed)],["Total paid",money(T.paid)],["Adjustments (non-PR)",money(T.adjustments),"CO, OA, PI, CR"],["Patient responsibility",money(T.patResp),"CLP05"],
      ["PLB total",money(T.plb)],["Interest (AMT*I)",money(T.interest||0),"shown separately"],["BPR payment",T.hasBpr?money(T.bprTotal):"none",T.hasBpr?(T.reconciled?"reconciles":"does not reconcile"):"",T.hasBpr?(T.reconciled?"good":"bad"):"warn"]
    ]);
    var w=res.warnings.slice();
    $('[data-r="warns"]').innerHTML=(w.length?w.map(function(x){return '<div class="mr-warn">'+esc(x)+"</div>";}).join(""):"")+
      (T.hasBpr&&T.reconciled&&!w.length?'<div class="mr-warn ok">BPR total matches the sum of CLP paid minus PLB.</div>':"");
    $('[data-r="remits"]').innerHTML=res.remits.map(function(rm){
      return '<div class="of-note"><b>Remit '+rm.n+"</b>: payer "+esc(rm.payer||"not given")+(rm.payerId?" ("+esc(rm.payerId)+")":"")+"; payee "+esc(rm.payee||"not given")+(rm.payeeId?" ("+esc(rm.payeeIdQual+" "+rm.payeeId)+")":"")+
        "; trace "+esc(rm.trn||"none")+"; payment date "+esc(rm.bpr?fmtD(rm.bpr.date):"none")+(rm.bpr?"; method "+esc(rm.bpr.method||"n/a"):"")+
        "; BPR "+(rm.bprTotal!=null?esc(money(rm.bprTotal)):"none")+" vs CLP paid "+esc(money(rm.paid))+" less PLB "+esc(money(rm.plbTotal))+" = "+esc(money(rm.expected))+".</div>";
    }).join("")+'<div class="of-note">Separators detected'+(res.seps.fromIsa?" from the ISA header":" by assumption")+": element "+esc(JSON.stringify(res.seps.el))+", sub-element "+esc(JSON.stringify(res.seps.sub))+", segment "+esc(JSON.stringify(res.seps.seg))+".</div>";
    cg.set(res.claims);lg.set(res.lines);pg.set(res.plb);
    applyClaimFilter();applyLineFilter();
  }
  wireInput(el,load,function(){res=null;$('[data-r="out"]').hidden=true;$('[data-r="msg"]').innerHTML="";cg.set([]);lg.set([]);pg.set([]);},function(){var t=MR.sample835();$('[data-r="paste"]').value=t;load(t,"sample");});
  $('[data-r="expc"]').addEventListener("click",function(){if(res)download(MR.claimRows835(res),"835-claims.csv");});
  $('[data-r="expl"]').addEventListener("click",function(){if(res)download(MR.lineRows835(res),"835-service-lines.csv");});
  $('[data-r="sendden"]').addEventListener("click",function(){
    if(!res)return;
    var d=MR.adjustmentRows835(res);
    if(!d.rows.length){UI.toast("No adjustments in this file to send.");return;}
    if(d.claimLevelRows)UI.toast(d.claimLevelRows+" claim-level adjustment(s) are labelled (claim level) with no procedure; their DOS comes from the statement dates when present.");
    MR.handoff={headers:d.headers,rows:d.rows,source:"835 reader",fromRemit:true};
    if(typeof gotoTool==="function")gotoTool("med-denial-analyzer");
  });
  el.__ri={load:load,state:function(){return res;},claims:cg,lines:lg};
}

/* ------------------------------------------------------------------ tool 2: denial analyzer */
var DEN_FIELDS=[["claim","Claim / account"],["payer","Payer"],["cpt","CPT / HCPCS"],["group","Group code (CO/PR/OA/PI)"],["carc","CARC / reason code"],["rarc","RARC"],["billed","Billed"],["paid","Paid"],["adjustment","Adjustment / denied amount"],["dos","Date of service"],["date","Denial / remit date"]].map(function(x){return{k:x[0],label:x[1]};});
var DEN_SAMPLE="Claim,Payer,CPT,Group,CARC,RARC,Billed,Paid,Adjustment,DOS,Denial Date\nA001,Sample Plan A,99214,CO,50,N115,180,0,180,2026-09-02,2026-09-30\nA002,Sample Plan A,93000,CO,97,N20,60,0,60,2026-09-03,2026-09-30\nA003,Sample Plan B,99213,CO,16,MA130,120,0,120,2026-09-03,2026-10-01\nA004,Sample Plan B,71046,CO,97,,150,0,150,2026-09-05,2026-10-01\nA005,Sample Plan A,99214,CO,50,N115,180,0,180,2026-09-06,2026-10-02\nA006,Sample Plan C,45378,CO,197,,900,0,900,2026-09-07,2026-10-03\nA007,Sample Plan C,45385,CO,197,,1100,0,1100,2026-09-07,2026-10-03\nA008,Sample Plan A,99213,PR,1,,120,70,50,2026-09-08,2026-10-03\nA009,Sample Plan B,99213,CO,45,,120,80,40,2026-09-09,2026-10-04\nA010,Sample Plan B,36415,CO,18,,20,0,20,2026-09-10,2026-10-04\nA011,Sample Plan C,99203,CO,29,,250,0,250,2026-09-11,2026-10-05\nA012,Sample Plan A,99214,CO,4,,180,0,180,2026-09-12,2026-10-06\n";
function mountAnalyzer(el){
  css();
  el.innerHTML=PRIV+inputBlock("Drop a CSV (remit export, denial worklist) here","Load synthetic sample")+
  '<div data-r="msg"></div><div data-r="out" hidden>'+
  '<div class="mr-h">1. Column mapping (auto-detected, change if wrong)</div><div class="mr-row" data-r="map"></div>'+
  '<div class="of-bar"><label class="of-note"><input type="checkbox" data-r="hdr" checked> First row is a header</label><label class="of-note"><input type="checkbox" data-r="h45"> Hide CO-45 contractual adjustments</label><label class="of-note"><input type="checkbox" data-r="hpr"> Hide patient responsibility (PR)</label></div>'+
  '<div class="mr-cards" data-r="cards"></div><div data-r="warns"></div>'+
  '<div class="mr-h">Top 5 root-cause groups (by dollars)</div><div data-r="top"></div>'+
  '<div class="of-bar" data-r="tabs"></div>'+
  '<div class="of-bar"><label class="of-note">Rank by <select class="of-sel" data-r="by"><option value="dollars">Dollars</option><option value="count">Count</option></select></label><button type="button" class="of-btn pri" data-r="exp">Export this view CSV</button><button type="button" class="of-btn" data-r="expall">Export all views CSV</button></div>'+
  '<div data-p="carc"><div data-r="g-carc"></div></div><div data-p="payer" hidden><div data-r="g-payer"></div></div><div data-p="cpt" hidden><div data-r="g-cpt"></div></div><div data-p="group" hidden><div data-r="g-group"></div></div>'+
  '<div class="of-note">The meaning and next step shown for each CARC come from the Denial Decoder list bundled with Stackpile. Codes not in that curated subset are marked as such. The bundled list does not classify codes as avoidable or not avoidable, so no such tag is applied.</div></div>';
  var $=function(s){return el.querySelector(s);},data=null,map={},view="carc",out=null,grids={};
  function doTab(k){view=k;}
  tabs(el,[["carc","By CARC"],["payer","By payer"],["cpt","By CPT"],["group","By group code"]],doTab);
  function cols(kind){
    var lab={carc:"CARC",payer:"Payer",cpt:"CPT / HCPCS",group:"Group code"}[kind];
    var c=[{label:lab,val:function(o){return o.key;}}];
    if(kind==="carc")c.push({label:"Meaning (bundled Denial Decoder list)",fmt:function(o){return MR.decodeLabel(o.key);}});
    if(kind==="group")c.push({label:"Meaning",fmt:function(o){return MR.groupName(o.key)||"";}});
    c.push({label:"Count",num:true,val:function(o){return o.count;}},{label:"Dollars",num:true,val:function(o){return o.dollars;},fmt:function(o){return money(o.dollars);}},
      {label:"% of ranked",num:true,val:function(o){return o.pct;},fmt:function(o){return fmtNum(o.pct,1)+"%";}},{label:"Cumulative %",num:true,val:function(o){return o.cum;},fmt:function(o){return fmtNum(o.cum,1)+"%";}},
      {label:"Top 80%",fmt:function(o){return o.vital?"yes":"";}});
    return c;
  }
  ["carc","payer","cpt","group"].forEach(function(k){grids[k]=grid($('[data-r="g-'+k+'"]'),cols(k),{max:300,rowCls:function(o){return o.vital?"r-warn":"";}});});
  function run(){
    if(!data)return;
    var rows=data.rows;
    out=MR.analyzeRows(rows,map,{hideCO45:$('[data-r="h45"]').checked,hidePR:$('[data-r="hpr"]').checked});
    var by=$('[data-r="by"]').value;
    ["carc","payer","cpt","group"].forEach(function(k){grids[k].set(out.views[k][by]);});
    var basisLbl=out.amountBasis==="billed-paid"?"Dollars (billed \u2212 paid, incl. contractual/PR)":"Dollars";
    cards($('[data-r="cards"]'),[["Rows analyzed",String(out.records)],[basisLbl,money(out.totalDollars),out.amountBasis==="billed-paid"?"not denial dollars alone":""],["Distinct CARCs",String(out.views.carc.dollars.filter(function(o){return o.key!=="(no code)";}).length)],["Payers",String(out.views.payer.dollars.length)],["Rows hidden by filters",String(out.skippedRows)]]);
    var w=[];
    if(map.carc==null||map.carc<0)w.push("No CARC / reason code column is mapped. Everything is grouped under (no code).");
    if(map.adjustment<0&&(map.billed<0||map.paid<0))w.push("No adjustment amount, and billed plus paid are not both mapped, so dollars are zero. Map an amount column.");
    else if(map.adjustment<0)w.push("No adjustment column mapped: dollars are billed minus paid per row, which includes CO-45 contractual and PR patient-responsibility amounts. Cards and rankings are labelled accordingly; CO-45 and PR are hidden by default in this mode (untick above to include them).");
    if(map.adjustment>=0&&data.headers&&/count|qty|quantity|units/i.test(String(data.headers[map.adjustment]||"")))w.push("Check the mapping: the adjustment column header (\""+data.headers[map.adjustment]+"\") looks like a count, not an amount.");
    if(out.rarcExtracted)w.push(out.rarcExtracted+" row(s) had RARC tokens (for example N20, MA130) inside the CARC column. They were treated as remark codes, not denial codes.");
    var decProbe=out.views.carc.dollars.filter(function(o){return o.key!=="(no code)";})[0];
    if(decProbe&&MR.decode(decProbe.key)&&MR.decode(decProbe.key).unavailable)w.push("The bundled Denial Decoder list could not load, so meanings and next steps are unavailable right now. This does not mean the codes are unlisted; reload the tool to retry.");
    if(out.multiCode)w.push(out.multiCode+" row(s) list more than one code. Counts include every code; the row's dollars are credited to its first code so nothing is double counted.");
    $('[data-r="warns"]').innerHTML=w.map(function(x){return '<div class="mr-warn">'+esc(x)+"</div>";}).join("");
    $('[data-r="top"]').innerHTML=out.top5.length?'<div class="mr-grid"><table class="mr-tbl"><thead><tr><th>#</th><th>CARC</th><th>Meaning</th><th class="n">Count</th><th class="n">Dollars</th><th class="n">Share</th><th>Top payer</th><th>Top CPT</th><th>Suggested next step (bundled list)</th></tr></thead><tbody>'+
      out.top5.map(function(t,i){
        var d=MR.decode(t.code)||{known:false};
        return "<tr><td>"+(i+1)+"</td><td>"+esc((t.groups.length?t.groups.join("/")+"-":"")+t.code)+"</td><td>"+esc(MR.decodeLabel(t.code))+'</td><td class="n">'+t.count+'</td><td class="n">'+esc(money(t.dollars))+'</td><td class="n">'+fmtNum(t.share,1)+'%</td><td>'+esc(t.topPayer)+"</td><td>"+esc(t.topCpt)+"</td><td>"+esc(d.next||"")+"</td></tr>";
      }).join("")+"</tbody></table></div>":'<div class="of-note">No rows to rank.</div>';
  }
  function setData(headers,rows,hasHdr,source){
    data={headers:headers,rows:rows,hasHdr:hasHdr};
    map=hasHdr?MR.autoMap(headers,DEN_SPECS):{claim:0,payer:1,cpt:2,group:3,carc:4,rarc:5,billed:6,paid:7,adjustment:8,dos:9,date:10};
    $('[data-r="out"]').hidden=false;$('[data-r="msg"]').innerHTML=source?'<div class="mr-warn ok">Loaded '+rows.length+" rows from "+esc(source)+".</div>":"";
    if(map.adjustment<0&&map.billed>=0&&map.paid>=0){$('[data-r="h45"]').checked=true;$('[data-r="hpr"]').checked=true;}
    mapper($('[data-r="map"]'),DEN_FIELDS,headers.map(function(h,i){return hasHdr?h:"Column "+(i+1);}),map,run);
    run();
  }
  var raw=null;
  function load(text,name){
    var rows=MR.parseCSV(text);
    if(rows.length<2){$('[data-r="msg"]').innerHTML='<div class="mr-warn err">Need a header row and at least one data row.</div>';$('[data-r="out"]').hidden=true;return;}
    raw=rows;$('[data-r="hdr"]').checked=true;
    setData(rows[0],rows.slice(1),true,name);
  }
  $('[data-r="hdr"]').addEventListener("change",function(){
    if(!raw)return;
    var h=$('[data-r="hdr"]').checked;
    if(h)setData(raw[0],raw.slice(1),true);
    else{var n=Math.max.apply(null,raw.map(function(r){return r.length;}));var hd=[];for(var i=0;i<n;i++)hd.push("Column "+(i+1));setData(hd,raw,false);}
  });
  ["h45","hpr","by"].forEach(function(k){$('[data-r="'+k+'"]').addEventListener("change",run);});
  function exportRows(kinds){
    var by=$('[data-r="by"]').value,rows=[["View","Key","Meaning","Count","Dollars","Percent","Cumulative percent","In top 80%"]];
    kinds.forEach(function(k){
      out.views[k][by].forEach(function(o){
        var mean="";if(k==="carc"){mean=MR.decodeLabel(o.key);}else if(k==="group")mean=MR.groupName(o.key);
        rows.push([k,o.key,mean,o.count,o.dollars,Math.round(o.pct*10)/10,Math.round(o.cum*10)/10,o.vital?"yes":""]);
      });
    });
    return rows;
  }
  $('[data-r="exp"]').addEventListener("click",function(){if(out)download(exportRows([view]),"denial-"+view+".csv");});
  $('[data-r="expall"]').addEventListener("click",function(){if(out)download(exportRows(["carc","payer","cpt","group"]),"denial-analysis.csv");});
  wireInput(el,load,function(){data=null;raw=null;out=null;$('[data-r="out"]').hidden=true;$('[data-r="msg"]').innerHTML="";},function(){$('[data-r="paste"]').value=DEN_SAMPLE;load(DEN_SAMPLE,"the synthetic sample");});
  if(MR.handoff){
    var h=MR.handoff;MR.handoff=null;
    raw=[h.headers].concat(h.rows);
    $('[data-r="h45"]').checked=true;$('[data-r="hpr"]').checked=true;
    setData(h.headers,h.rows,true,h.source);
  }
  el.__ri={load:load,result:function(){return out;},map:function(){return map;}};
}

/* ------------------------------------------------------------------ tool 3: deadlines */
var RULE_KEY="stackpile_medria_payer_rules";
function loadRules(){
  try{
    var s=root.localStorage&&root.localStorage.getItem(RULE_KEY);
    if(s){var r=MR.sanitizeRules(JSON.parse(s));if(r)return r;}
  }catch(e){}
  return JSON.parse(JSON.stringify(MR.DEFAULT_RULES));
}
function saveRules(r){
  try{
    if(!root.localStorage)return false;
    root.localStorage.setItem(RULE_KEY,JSON.stringify(r));return true;
  }catch(e){return false;}
}
function mountDeadlines(el){
  css();
  var rules=loadRules();
  el.innerHTML=PRIV+
  '<div class="mr-warn">The payer rules below are editable defaults. '+esc(MR.RULES_STAMP)+' Medicare timely filing uses the calendar-year rule (Dec 31 of the following year, or second following year for Oct-Dec service), not 12 months from service. This is a planning aid, not legal advice.</div><div data-r="savewarn"></div>'+
  '<div class="mr-h">Deadline calculator</div>'+
  '<div class="mr-row"><label class="mr-fld">Payer rule<select class="of-sel" data-r="rule"></select></label>'+
  '<label class="mr-fld">Date of service<input type="date" class="of-in" data-r="dos"></label>'+
  '<label class="mr-fld">Remit or denial date<input type="date" class="of-in" data-r="remit"></label>'+
  '<label class="mr-fld">As of (today)<input type="date" class="of-in" data-r="asof"></label>'+
  '<label class="mr-fld">Red at or under (days)<input type="number" class="of-in" data-r="red" value="7" min="0" style="min-width:90px"></label>'+
  '<label class="mr-fld">Amber at or under (days)<input type="number" class="of-in" data-r="amber" value="30" min="0" style="min-width:90px"></label></div>'+
  '<div class="mr-cards" data-r="res"></div><div class="of-note" data-r="rnote"></div>'+
  '<div class="mr-h">Payer rules (editable)</div><div data-r="rules"></div>'+
  '<div class="of-bar"><button type="button" class="of-btn" data-r="addr">Add payer rule</button><button type="button" class="of-btn" data-r="resetr">Reset to defaults</button><span class="of-note">Rules are saved in this browser only. They contain no patient data.</span></div>'+
  '<div class="mr-h">Batch mode</div><div class="of-note">One row per line: date, payer. Or three columns: date of service, remit date, payer (a leading claim column is also accepted). The payer must match a rule name exactly, for example Medicare Part B, not just Medicare.</div>'+
  '<textarea class="mr-ta" data-r="batch" spellcheck="false" placeholder="2026-03-14, Medicare Part B&#10;2026-05-02, Commercial (90 day filing)"></textarea>'+
  '<div class="of-bar"><label class="of-note">Two-column dates are <select class="of-sel" data-r="bmode"><option value="dos">date of service (filing deadline)</option><option value="remit">remit or denial date (appeal deadline)</option></select></label><button type="button" class="of-btn pri" data-r="bgo">Calculate batch</button><button type="button" class="of-btn" data-r="bexp">Export CSV</button></div>'+
  '<div data-r="bmsg"></div><div data-r="bgrid"></div>';
  var $=function(s){return el.querySelector(s);},bres=null,bgrid;
  function persistRules(){
    var ok=saveRules(rules);
    $('[data-r="savewarn"]').innerHTML=ok?"":'<div class="mr-warn err">Your rule edits could not be saved in this browser (storage full or blocked). They apply until you leave this page.</div>';
  }
  $('[data-r="asof"]').value=MR.fmtDate(todayMs());
  function ruleOpts(){
    var sel=$('[data-r="rule"]'),cur=sel.value;
    sel.innerHTML=rules.map(function(r,i){return '<option value="'+i+'">'+esc(r.name)+"</option>";}).join("");
    if(cur&&+cur<rules.length)sel.value=cur;
  }
  function thr(){return{red:num($('[data-r="red"]').value)==null?7:num($('[data-r="red"]').value),amber:num($('[data-r="amber"]').value)==null?30:num($('[data-r="amber"]').value)};}
  function asOf(){var a=MR.parseDate($('[data-r="asof"]').value);return a==null?todayMs():a;}
  function calc(){
    var rule=rules[+$('[data-r="rule"]').value]||rules[0];
    var dos=MR.parseDate($('[data-r="dos"]').value),rem=MR.parseDate($('[data-r="remit"]').value);
    var d=MR.deadline(rule,dos,rem,asOf(),thr()),h="";
    function card(title,o,rule_txt){
      if(!o)return '<div class="mr-card"><span>'+esc(title)+"</span><b>enter a date</b></div>";
      var lbl={green:"On track",amber:"Due soon",red:"Urgent",expired:"Expired"}[o.status];
      var cls=o.status==="green"?"good":o.status==="amber"?"warn":"bad";
      return '<div class="mr-card '+cls+'"><span>'+esc(title)+"</span><b>"+esc(MR.fmtDate(o.date))+'</b><span style="text-transform:none;font-weight:700"><i class="mr-light '+o.status+'"></i>'+esc(lbl)+": "+(o.days<0?Math.abs(o.days)+" days past":o.days+" days left")+"</span><span style=\"text-transform:none;font-weight:600\">"+esc(rule_txt)+"</span></div>";
    }
    h+=card("Timely filing deadline",d.filing,rule.filingRule==="medicare-timely"?"Medicare calendar-year rule: Dec 31 of the following year (second following year for Oct-Dec service)":rule.filingN+" "+rule.filingUnit+" from date of service");
    h+=card("Appeal deadline",d.appeal,rule.appealN+" "+rule.appealUnit+" from "+(rule.rcvDays?"notice date plus "+rule.rcvDays+" days (presumed receipt)":"remit or denial date"));
    $('[data-r="res"]').innerHTML=h;
    $('[data-r="rnote"]').textContent=rule.note?"Rule note: "+rule.note:"";
    el.__ri.last=d;
  }
  function renderRules(){
    var h='<div class="mr-grid"><table class="mr-tbl"><thead><tr><th>Payer rule name</th><th>Filing limit</th><th>Unit</th><th>Appeal limit</th><th>Unit</th><th>Presumed receipt days (appeal)</th><th>Note</th><th></th></tr></thead><tbody>';
    rules.forEach(function(r,i){
      function inp(f,type,w){return '<input class="of-in" data-i="'+i+'" data-f="'+f+'" type="'+type+'" value="'+esc(r[f])+'" style="'+(w?"width:"+w:"min-width:120px")+'">';}
      function un(f){return '<select class="of-sel" data-i="'+i+'" data-f="'+f+'"><option value="days"'+(r[f]==="days"?" selected":"")+'>days</option><option value="months"'+(r[f]==="months"?" selected":"")+">months</option></select>";}
      h+="<tr><td>"+inp("name","text","200px")+"</td><td>"+inp("filingN","number","80px")+"</td><td>"+un("filingUnit")+"</td><td>"+inp("appealN","number","80px")+"</td><td>"+un("appealUnit")+"</td><td>"+inp("rcvDays","number","80px")+"</td><td>"+inp("note","text","260px")+'</td><td><button type="button" class="of-btn" data-del="'+i+'">Delete</button></td></tr>';
    });
    $('[data-r="rules"]').innerHTML=h+"</tbody></table></div>";
  }
  $('[data-r="rules"]').addEventListener("change",function(e){
    var t=e.target,i=t.dataset.i,f=t.dataset.f;if(i==null||!f)return;
    if(f==="filingN"||f==="appealN"||f==="rcvDays"){
      var v=num(t.value),min=f==="rcvDays"?0:1;
      if(v==null||v<min){$('[data-r="savewarn"]').innerHTML='<div class="mr-warn err">Limits must be positive numbers (presumed-receipt days may be zero). The previous value was kept.</div>';renderRules();calc();return;}
      rules[+i][f]=v;
    }else rules[+i][f]=t.value;
    if((f==="filingN"||f==="filingUnit")&&rules[+i].filingRule)delete rules[+i].filingRule; /* user limit replaces the Medicare rule */
    persistRules();ruleOpts();calc();
  });
  $('[data-r="rules"]').addEventListener("click",function(e){
    var b=e.target.closest("button[data-del]");if(!b||rules.length<2)return;
    rules.splice(+b.dataset.del,1);persistRules();renderRules();ruleOpts();calc();
  });
  $('[data-r="addr"]').addEventListener("click",function(){rules.push({name:"New payer",filingN:180,filingUnit:"days",appealN:60,appealUnit:"days",rcvDays:0,note:""});persistRules();renderRules();ruleOpts();calc();});
  $('[data-r="resetr"]').addEventListener("click",function(){rules=JSON.parse(JSON.stringify(MR.DEFAULT_RULES));persistRules();renderRules();ruleOpts();calc();});
  ["rule","dos","remit","asof","red","amber"].forEach(function(k){$('[data-r="'+k+'"]').addEventListener("input",calc);$('[data-r="'+k+'"]').addEventListener("change",calc);});
  bgrid=grid($('[data-r="bgrid"]'),[
    {label:"Row",num:true,val:function(o){return o.row;}},{label:"Payer",val:function(o){return o.payer;}},{label:"Rule used",val:function(o){return o.rule||o.note;}},
    {label:"Date of service",fmt:function(o){return o.dos==null?"":MR.fmtDate(o.dos);}},{label:"Remit date",fmt:function(o){return o.remit==null?"":MR.fmtDate(o.remit);}},
    {label:"Filing deadline",val:function(o){return o.filing?MR.fmtDate(o.filing.date):"";}},{label:"Filing days left",num:true,val:function(o){return o.filing?o.filing.days:-99999;},fmt:function(o){return o.filing?String(o.filing.days):"";}},
    {label:"Filing status",val:function(o){return o.filing?o.filing.status:"";}},
    {label:"Appeal deadline",val:function(o){return o.appeal?MR.fmtDate(o.appeal.date):"";}},{label:"Appeal days left",num:true,val:function(o){return o.appeal?o.appeal.days:-99999;},fmt:function(o){return o.appeal?String(o.appeal.days):"";}},
    {label:"Appeal status",val:function(o){return o.appeal?o.appeal.status:"";}}
  ],{rowCls:function(o){var s=[o.filing&&o.filing.status,o.appeal&&o.appeal.status];return(s.indexOf("expired")>=0||s.indexOf("red")>=0)?"r-bad":s.indexOf("amber")>=0?"r-warn":(s.indexOf("green")>=0?"r-good":"r-warn");},empty:"Paste rows above and press Calculate batch."});
  $('[data-r="bgo"]').addEventListener("click",function(){
    bres=MR.batchDeadlines($('[data-r="batch"]').value,rules,$('[data-r="bmode"]').value,asOf(),thr());
    $('[data-r="bmsg"]').innerHTML=bres.problems.map(function(x){return '<div class="mr-warn">'+esc(x)+"</div>";}).join("");
    bgrid.set(bres.rows);
  });
  $('[data-r="bexp"]').addEventListener("click",function(){
    if(!bres)return;
    var rows=[["Row","Payer","Rule used","Date of service","Remit date","Filing deadline","Filing days left","Filing status","Appeal deadline","Appeal days left","Appeal status","Note"]];
    bres.rows.forEach(function(o){rows.push([o.row,o.payer,o.rule,o.dos==null?"":MR.fmtDate(o.dos),o.remit==null?"":MR.fmtDate(o.remit),o.filing?MR.fmtDate(o.filing.date):"",o.filing?o.filing.days:"",o.filing?o.filing.status:"",o.appeal?MR.fmtDate(o.appeal.date):"",o.appeal?o.appeal.days:"",o.appeal?o.appeal.status:"",o.note]);});
    download(rows,"deadlines.csv");
  });
  el.__ri={calc:calc,rules:function(){return rules;}};
  ruleOpts();renderRules();calc();
}

/* ------------------------------------------------------------------ tool 4: KPIs */
var KPI_EXAMPLE={netAR:1200000,netRev:900000,days:30,grossCharges:3000000,contractAdj:1800000,payments:1100000,totalClaims:4000,cleanClaims:3700,firstPass:3500,deniedClaims:400,deniedDollars:240000,submittedDollars:"",lagDays:9000,lagCount:3000,dnfb:150000,rcCost:44000,badDebt:27000};
function mountKpis(el){
  css();
  el.innerHTML=PRIV+'<div class="of-note">Enter plain numbers for one period (for example a month). Leave a field blank and the KPIs that need it are skipped. Benchmark ranges are illustrative only, with no bundled source, year or setting. Use figures from the same period for every field.</div>'+
  '<div class="of-bar"><button type="button" class="of-btn pri" data-r="ex">Load example numbers</button><button type="button" class="of-btn" data-r="clr">Clear</button><button type="button" class="of-btn" data-r="exp">Export KPI table CSV</button></div>'+
  '<div class="mr-in" data-r="ins"></div><div class="mr-h">Results</div><div data-r="outs" style="display:flex;flex-direction:column;gap:8px"></div>';
  var $=function(s){return el.querySelector(s);},wi={};
  $('[data-r="ins"]').innerHTML=KPI_IN.map(function(f){return '<label class="mr-fld">'+esc(f.label)+" ("+esc(f.unit)+')<input class="of-in" inputmode="decimal" data-k="'+f.k+'" style="min-width:0;width:100%"></label>';}).join("");
  function vals(){var o={};Array.prototype.forEach.call(el.querySelectorAll('[data-k]'),function(i){o[i.dataset.k]=i.value;});return o;}
  function fmtV(k,v){return v==null?"n/a":fmtNum(v,k.d)+(k.unit==="%"?"%":" "+k.unit);}
  function render(keepFocus){
    var raw=vals(),res=MR.kpis(raw),h="";
    KPIS.forEach(function(k){
      var r=res[k.key],w=wi[k.key]==null?"":wi[k.key],wr=null;
      if(w!==""&&num(w)!=null)wr=MR.whatIf(k.key,raw,num(w));
      var impact=wr&&wr.impact?wr.impact.label+": "+(wr.impact.count?fmtNum(wr.impact.value,0):money(wr.impact.value)):"";
      h+='<div class="mr-kpi"><div><div><b>'+esc(k.label)+'</b></div><div class="big" data-v="'+k.key+'">'+esc(r.value==null?"n/a":fmtV(k,r.value))+"</div>"+
        '<div class="of-note">Formula: '+esc(k.sym)+"</div>"+
        '<div class="of-note"><code>'+esc(r.formula||(r.div0?"Cannot divide by zero":"Needs: "+r.missing.map(function(m){return(KPI_IN.filter(function(f){return f.k===m;})[0]||{label:m}).label;}).join("; ")))+"</code></div>"+
        (r.flags&&r.flags.length?r.flags.map(function(f){return '<div class="mr-warn err">'+esc(f)+"</div>";}).join(""):"")+
        '<div class="of-note">'+esc(k.def)+'</div><div class="of-note"><i>'+esc(k.bench)+"</i></div></div>"+
        '<div><label class="mr-fld">What if: target '+esc(k.label)+' ('+esc(k.unit)+')<input class="of-in" data-w="'+k.key+'" value="'+esc(w)+'" inputmode="decimal" style="min-width:0;width:100%"></label>'+
        '<div class="of-note" data-wr="'+k.key+'">'+(wr?esc("Change from current: "+fmtNum(wr.delta,2)+" "+k.unit+(impact?". "+impact:"")):"")+"</div></div></div>";
    });
    var ae=document.activeElement,id=ae&&ae.dataset&&ae.dataset.w,pos=ae&&ae.selectionStart;
    $('[data-r="outs"]').innerHTML=h;
    if(id){var n=el.querySelector('[data-w="'+id+'"]');if(n){n.focus();try{n.setSelectionRange(pos,pos);}catch(e){}}}
  }
  $('[data-r="ins"]').addEventListener("input",function(){render();});
  $('[data-r="outs"]').addEventListener("input",function(e){var k=e.target.dataset&&e.target.dataset.w;if(k){wi[k]=e.target.value;render();}});
  $('[data-r="ex"]').addEventListener("click",function(){Object.keys(KPI_EXAMPLE).forEach(function(k){var i=el.querySelector('[data-k="'+k+'"]');if(i)i.value=KPI_EXAMPLE[k];});render();});
  $('[data-r="clr"]').addEventListener("click",function(){Array.prototype.forEach.call(el.querySelectorAll("[data-k]"),function(i){i.value="";});wi={};render();});
  $('[data-r="exp"]').addEventListener("click",function(){download(MR.kpiRows(vals()),"revenue-integrity-kpis.csv");});
  el.__ri={render:render};
  render();
}

/* ------------------------------------------------------------------ tool 5: underpayment */
var UP_FIELDS=[["cpt","CPT / HCPCS"],["units","Units"],["billed","Billed"],["paid","Paid"],["expected","Expected / allowed"],["medicare","Medicare (or base) rate"],["payer","Payer"],["claim","Claim / account"]].map(function(x){return{k:x[0],label:x[1]};});
var UP_SAMPLE_E="CPT,Units,Billed,Paid,Expected\n99213,1,150,88.00,92.50\n99214,1,220,130.00,130.00\n85025,1,40,9.50,12.00\n36415,1,25,3.00,3.00\n93000,1,60,14.00,19.75\n71046,1,180,40.00,55.00\n";
var UP_SAMPLE_P="CPT,Units,Billed,Paid,Medicare rate\n99213,1,150,88.00,80.00\n99214,1,220,130.00,115.00\n97110,4,240,95.00,30.00\n36415,1,25,3.00,3.00\n";
function mountUnderpay(el){
  css();
  el.innerHTML=PRIV+'<div class="of-note">Paste or drop rows with a header line. Expected amounts come from you (your contract rates, or a Medicare rate column you supply). No fee schedule is bundled.</div>'+
  inputBlock("Drop a CSV here (cpt, units, billed, paid, expected)","Load synthetic sample")+
  '<div data-r="msg"></div><div data-r="out" hidden>'+
  '<div class="mr-row"><label class="mr-fld">Expected amount comes from<select class="of-sel" data-r="mode"><option value="expected">An expected / allowed column</option><option value="pct">Contract % of a Medicare rate column</option></select></label>'+
  '<label class="mr-fld" data-r="pctw" hidden>Contract percent of Medicare<input class="of-in" data-r="pct" value="100" inputmode="decimal" style="min-width:90px"></label>'+
  '<label class="mr-fld">Rates are<select class="of-sel" data-r="unit"><option value="line">per line (total)</option><option value="unit">per unit (multiply by units)</option></select></label>'+
  '<label class="mr-fld">Flag if short by at least $<input class="of-in" data-r="mind" value="1.00" inputmode="decimal" style="min-width:90px"></label>'+
  '<label class="mr-fld">and at least % of expected<input class="of-in" data-r="minp" value="0" inputmode="decimal" style="min-width:90px"></label>'+
  '<label class="of-note"><input type="checkbox" data-r="hdr" checked> First row is a header</label>'+
  '<label class="of-note"><input type="checkbox" data-r="stripmod" checked> Group CPT modifiers together in Shortfall by CPT (99213-25 counts under 99213)</label></div>'+
  '<div class="mr-h">Column mapping</div><div class="mr-row" data-r="map"></div>'+
  '<div class="mr-cards" data-r="cards"></div><div data-r="warns"></div>'+
  '<div class="of-bar"><select class="of-sel" data-r="show"><option value="flag">Show underpaid lines</option><option value="all">Show all lines</option></select><button type="button" class="of-btn pri" data-r="exp">Export flagged CSV</button><button type="button" class="of-btn" data-r="expall">Export all lines CSV</button><span class="of-note" data-r="cn"></span></div>'+
  '<div data-r="grid"></div><div class="mr-h">Shortfall by CPT</div><div data-r="bycpt"></div></div>';
  var $=function(s){return el.querySelector(s);},raw=null,data=null,map={},out=null,gr,gc;
  gr=grid($('[data-r="grid"]'),[
    {label:"Row",num:true,val:function(l){return l.row;}},{label:"Claim",val:function(l){return l.claim;}},{label:"Payer",val:function(l){return l.payer;}},{label:"CPT",val:function(l){return l.cpt;}},
    {label:"Units",num:true,val:function(l){return l.units;}},{label:"Billed",num:true,val:function(l){return l.billed==null?-1:l.billed;},fmt:function(l){return l.billed==null?"":money(l.billed);}},
    {label:"Paid",num:true,val:function(l){return l.paid==null?-1:l.paid;},fmt:function(l){return l.paid==null?"":money(l.paid);}},
    {label:"Expected",num:true,val:function(l){return l.expected==null?-1:l.expected;},fmt:function(l){return l.expected==null?"":money(l.expected);}},
    {label:"Shortfall",num:true,val:function(l){return l.shortfall==null?-1e12:l.shortfall;},fmt:function(l){return l.shortfall==null?"":money(l.shortfall);}},
    {label:"Status",fmt:function(l){return l.status+(l.reason?" ("+l.reason+")":"");}}
  ],{rowCls:function(l){return l.status==="UNDER"||l.status==="INVALID"?"r-bad":l.status==="SKIPPED"?"r-warn":"";},onRender:function(a,b){$('[data-r="cn"]').textContent=a+" of "+b+" lines";},empty:"Nothing flagged."});
  gc=grid($('[data-r="bycpt"]'),[{label:"CPT",val:function(o){return o.cpt;}},{label:"Underpaid lines",num:true,val:function(o){return o.lines;}},{label:"Shortfall",num:true,val:function(o){return o.shortfall;},fmt:function(o){return money(o.shortfall);}}],{empty:"No underpaid lines."});
  function opts(){return{mode:$('[data-r="mode"]').value,pct:$('[data-r="pct"]').value,stripModifiers:$('[data-r="stripmod"]').checked,perUnit:$('[data-r="unit"]').value==="unit",minDollar:num($('[data-r="mind"]').value)==null?1:num($('[data-r="mind"]').value),minPct:num($('[data-r="minp"]').value)==null?0:num($('[data-r="minp"]').value)};}
  function run(){
    if(!data)return;
    var o=opts();$('[data-r="pctw"]').hidden=o.mode!=="pct";
    out=MR.underpay(data.rows,map,o);var T=out.totals;
    cards($('[data-r="cards"]'),[["Lines",String(T.lines)],["Underpaid",String(T.flagged),"",T.flagged?"bad":"good"],["Total shortfall",money(T.shortfall),"flagged lines only",T.shortfall>0?"bad":"good"],["Expected",money(T.expected)],["Paid",money(T.paid)],["Net variance",money(T.net),"all evaluated lines"],["Overpaid lines",String(T.over)],["Skipped",String(T.skipped),"missing paid or expected",T.skipped?"warn":""],["Invalid",String(T.invalid||0),"rejected, excluded from totals",T.invalid?"bad":""]]);
    var w=[];
    if(o.mode==="pct"&&map.medicare<0)w.push("Map the Medicare (or base) rate column.");
    if(o.mode==="expected"&&map.expected<0)w.push("Map the expected / allowed column.");
    if(map.paid<0)w.push("Map the Paid column.");
    $('[data-r="warns"]').innerHTML=w.map(function(x){return '<div class="mr-warn err">'+esc(x)+"</div>";}).join("")+
      (out.warnings||[]).map(function(x){return '<div class="mr-warn">'+esc(x)+"</div>";}).join("");
    show();gc.set(out.byCpt);
  }
  function show(){if(!out)return;var f=$('[data-r="show"]').value==="flag";gr.set(f?out.lines.filter(function(l){return l.status==="UNDER"||l.status==="INVALID";}):out.lines);}
  function setData(headers,rows,hasHdr,src){
    data={headers:headers,rows:rows};
    map=hasHdr?MR.autoMap(headers,UP_SPECS):{cpt:0,units:1,billed:2,paid:3,expected:4,medicare:4,payer:-1,claim:-1};
    if(hasHdr&&map.medicare>=0&&map.expected<0&&$('[data-r="mode"]').value==="expected")$('[data-r="mode"]').value="pct";
    if(hasHdr&&map.expected>=0&&map.medicare<0&&$('[data-r="mode"]').value==="pct")$('[data-r="mode"]').value="expected";
    $('[data-r="out"]').hidden=false;$('[data-r="msg"]').innerHTML=src?'<div class="mr-warn ok">Loaded '+rows.length+" rows from "+esc(src)+".</div>":"";
    mapper($('[data-r="map"]'),UP_FIELDS,headers.map(function(h,i){return hasHdr?h:"Column "+(i+1);}),map,run);
    run();
  }
  function load(text,name){
    var rows=MR.parseCSV(text);
    if(rows.length<1){$('[data-r="msg"]').innerHTML='<div class="mr-warn err">Nothing to read.</div>';return;}
    raw=rows;var hh=MR.isHeaderRow(rows[0],UP_SPECS);$('[data-r="hdr"]').checked=hh;
    if(hh&&rows.length<2){$('[data-r="msg"]').innerHTML='<div class="mr-warn err">Only a header row found.</div>';return;}
    if(hh)setData(rows[0],rows.slice(1),true,name);
    else{var n=Math.max.apply(null,rows.map(function(r){return r.length;}));var hd=[];for(var i=0;i<n;i++)hd.push("Column "+(i+1));setData(hd,rows,false,name);}
  }
  $('[data-r="hdr"]').addEventListener("change",function(){
    if(!raw)return;
    if($('[data-r="hdr"]').checked)setData(raw[0],raw.slice(1),true);
    else{var n=Math.max.apply(null,raw.map(function(r){return r.length;}));var hd=[];for(var i=0;i<n;i++)hd.push("Column "+(i+1));setData(hd,raw,false);}
  });
  ["mode","pct","unit","mind","minp","stripmod"].forEach(function(k){$('[data-r="'+k+'"]').addEventListener("input",run);$('[data-r="'+k+'"]').addEventListener("change",run);});
  $('[data-r="mode"]').addEventListener("change",function(){$('[data-r="unit"]').value=$('[data-r="mode"]').value==="pct"?"unit":"line";run();});
  $('[data-r="show"]').addEventListener("change",show);
  function exp(all){
    if(!out)return;
    var rows=[["Row","Claim","Payer","CPT","Units","Billed","Paid","Expected","Shortfall","Status"]];
    out.lines.forEach(function(l){if(all||l.status==="UNDER")rows.push([l.row,l.claim,l.payer,l.cpt,l.units,l.billed,l.paid,l.expected,l.shortfall,l.status]);});
    if(!all){rows.push([]);rows.push(["","","","","","","","Total shortfall",out.totals.shortfall,""]);}
    download(rows,all?"underpayment-all-lines.csv":"underpayment-flagged.csv");
  }
  $('[data-r="exp"]').addEventListener("click",function(){exp(false);});
  $('[data-r="expall"]').addEventListener("click",function(){exp(true);});
  wireInput(el,load,function(){raw=null;data=null;out=null;$('[data-r="out"]').hidden=true;$('[data-r="msg"]').innerHTML="";},function(){var t=$('[data-r="mode"]').value==="pct"?UP_SAMPLE_P:UP_SAMPLE_E;$('[data-r="paste"]').value=t;load(t,"the synthetic sample");});
  el.__ri={load:load,result:function(){return out;}};
}

/* ------------------------------------------------------------------ registration */
var CAT="Medical Coding";
UI.register({id:"med-835-reader",cat:CAT,name:"835 ERA Reader (X12 Remittance)",widget:"med835",mount:mount835,
  desc:"Drop or paste an X12 835 electronic remittance and read it as tables: claims with status, billed, paid and patient responsibility, service lines with procedure and modifiers, CARC and RARC adjustments, PLB provider adjustments, check or EFT trace and a BPR reconciliation check. Export claims and lines to CSV. Runs in this tab, nothing is uploaded."});
UI.register({id:"med-denial-analyzer",cat:CAT,name:"Denial Analyzer (Pareto by CARC, payer, CPT)",widget:"meddenial",mount:mountAnalyzer,
  desc:"Drop a remit export or denial worklist CSV, or send adjustments from the 835 reader. Group denials by CARC, payer, CPT and group code, rank them as a Pareto by dollars or count, see the top five root-cause groups with the meaning from the bundled Denial Decoder list, and export CSV."});
UI.register({id:"med-appeal-deadlines",cat:CAT,name:"Timely Filing and Appeal Deadline Calculator",widget:"meddeadline",mount:mountDeadlines,
  desc:"Work out the timely filing deadline from the date of service and the appeal deadline from the remit or denial date, with days left and a traffic-light status. Payer rules are editable defaults (typical, confirm in your payer contract). Includes a batch mode for pasted rows with CSV export."});
UI.register({id:"med-ri-kpis",cat:CAT,name:"Revenue Integrity KPI Calculator",widget:"medkpi",mount:mountKpis,
  desc:"Enter plain numbers and get days in A/R, net and gross collection rate, clean claim rate, first pass resolution, denial rate by count and dollars, charge lag, DNFB days, cost to collect and bad debt rate. Each KPI shows its formula, a plain definition, a commonly cited benchmark note and a what-if row."});
UI.register({id:"med-underpayment-check",cat:CAT,name:"Underpayment Finder",widget:"medunder",mount:mountUnderpay,
  desc:"Paste or drop claim lines with CPT, units, billed, paid and an expected amount, or a contract percent of a Medicare rate column you supply. Lines paid below expected by your threshold are flagged, the shortfall is totaled and by CPT, and results export to CSV. No fee schedule is bundled."});
})(typeof window!=="undefined"?window:globalThis);
