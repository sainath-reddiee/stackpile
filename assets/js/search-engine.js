/* Stackpile smart search.
   Intent-aware, on-device, no network. Scores every tool from its name, id,
   category, tags, description and (when present) its guide text.
   Handles stop words, light stemming, a concept map (smaller = compress),
   prefixes and one or two typos. Exposes window.SmartSearch. */
(function(){
"use strict";
var STOP={};
("a an the to my me i we you your it its this that these those of in on at by for from and or but is are am be was were do does did can could would should will "+
 "make makes want wants need needs how what whats which who whom when where why please help use using get got give show "+"with into onto as so if then than just some any all one more very "+
 "mean means").split(" ").forEach(function(w){STOP[w]=1;});

/* Groups of words that mean the same job. A word can sit in several groups. */
var GROUPS={
shrink:"smaller small shrink reduce compress compressor compression lighter optimize optimise resize resizer downsize",
enlarge:"bigger larger upscale enlarge upsize zoom magnify",
image:"photo photos picture pictures pic pics image images img jpg jpeg png webp photograph snapshot",
merge:"merge combine join concat concatenate append stitch unite together",
split:"split separate divide chunk burst slice cut break",
convert:"convert converter transform switch export change turn",
format:"format beautify prettify pretty indent tidy reformat",
minify:"minify minimize uglify compact",
encode:"encode escape serialize",
decode:"decode unescape decipher deserialize",
encrypt:"encrypt encipher lock protect secure",
decrypt:"decrypt unlock",
hash:"hash checksum digest fingerprint sha md5 crc",
password:"password passphrase passcode credential pin",
generate:"generate generator create produce build random",
compare:"compare diff difference changes versus",
find:"find search grep locate lookup",
replace:"replace substitute swap",
remove:"remove delete erase clean cleanup purge sanitize scrub wipe clear",
dedupe:"duplicate duplicates dupe dedupe unique distinct repeated",
sort:"sort order arrange rank alphabetize reorder",
count:"count tally statistics stats analyze analyse analytics frequency measure length",
date:"date time timestamp epoch clock datetime calendar day unix",
timezone:"timezone tz utc gmt zone",
color:"color colour hex rgb hsl palette shade tint gradient",
calc:"calculate calculator compute math arithmetic sum total",
money:"money price cost tax gst vat invoice bill billing receipt payment finance loan emi interest salary budget currency",
http:"http status response",
token:"token jwt bearer jws claims",
expire:"expire expired expiry exp expiration",
validate:"validate validator check verify valid lint test",
casing:"case uppercase lowercase capitalize camel snake kebab title",
video:"video movie clip mp4 footage mov webm",
audio:"audio sound music mp3 wav song voice recording",
doc:"doc docx word document msword",
sheet:"spreadsheet excel xls xlsx sheet csv tsv table tabular column columns",
database:"database db sql query schema postgres mysql sqlite",
qr:"qr barcode qrcode",
url:"url link uri href slug hyperlink",
email:"email mail mailto",
regex:"regex regexp regular pattern expression match",
schedule:"cron schedule scheduler crontab recurring periodic",
diagram:"diagram flowchart chart graph plot draw sketch whiteboard uml erd",
blur:"blur redact censor hide pixelate mask obscure anonymize anonymise blackout",
crop:"crop trim cut clip cutout",
ocr:"ocr scan scanned recognize recognise transcribe",
translate:"translate translator language localize localise i18n",
summarize:"summarize summarise summary tldr shorten condense",
privacy:"privacy private gdpr pii anonymous",
network:"ip subnet cidr dns ping port network domain whois",
archive:"zip archive unzip unpack tar gz rar",
sign:"sign signature esign autograph initial",
watermark:"watermark stamp overlay",
rotate:"rotate flip mirror orient upside",
ai:"ai gpt llm prompt chatbot agent assistant",
medical:"icd icd10 cpt hcpcs carc rarc 835 era remittance denial denials modifier modifiers drg pcs"
};

var ACTION={shrink:1,enlarge:1,merge:1,split:1,convert:1,format:1,minify:1,encode:1,decode:1,encrypt:1,decrypt:1,compare:1,remove:1,dedupe:1,sort:1,blur:1,crop:1,rotate:1,ocr:1,translate:1,summarize:1,sign:1,watermark:1};
var FIELD_W={name:3,id:2.5,tag:1.5,cat:1.2,desc:1.2,doc:0.5};

function stem(w){
  if(w.length<=3||/^\d+$/.test(w)||!/^[a-z0-9]+$/.test(w))return w;
  w=w.replace(/ies$/,"y");
  if(w.length>4)w=w.replace(/(ing|ed|ers|er|es)$/,function(m,s,off){return off>=3?"":m;});
  w=w.replace(/([^s])s$/,"$1");
  if(w.length>=6)w=w.replace(/or$/,"");
  w=w.replace(/([bdgmnprt])\1$/,"$1");
  if(w.length>3)w=w.replace(/e$/,"");
  return w;
}
function words(text){
  /* Unicode-aware: fold Latin accents (imágenes->imagenes) but keep
     Devanagari/Telugu letters + combining marks + ZWNJ intact, so
     in-language queries tokenise instead of vanishing. */
  return String(text||"").toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g,"")
    .replace(/[^\p{L}\p{M}\p{N}\u200c\u200d]+/gu," ")
    .trim().split(" ").filter(Boolean);
}
function curLang(){try{return (typeof CUR_LANG!=="undefined"&&CUR_LANG)||"en";}catch(e){return "en";}}

var CONCEPTS=Object.create(null);
Object.keys(GROUPS).forEach(function(g){
  GROUPS[g].split(" ").forEach(function(w){
    var s=stem(w);
    (CONCEPTS[s]=CONCEPTS[s]||[]);
    if(CONCEPTS[s].indexOf(g)<0)CONCEPTS[s].push(g);
  });
});

var INDEX=null;
function build(){
  var tools=window.TOOLS||[];
  var post=Object.create(null),lit=[],N=tools.length;
  function add(stemWord,i,w,orig){
    var p=post[stemWord]||(post[stemWord]=Object.create(null));
    if(!p[i]||p[i]<w)p[i]=w;
    if(orig&&lit[i]&&!lit[i][stemWord])lit[i][stemWord]=orig;
  }
  tools.forEach(function(t,i){
    lit[i]=Object.create(null);
    var tagList=[];
    try{tagList=typeof toolTags==="function"?toolTags(t):[];}catch(e){}
    var mini=window.DOCS_MINI&&window.DOCS_MINI[t.id];
    var docText=mini?((mini.lead||"")+" "+(mini.txt||"")):"";
    var parts=[["name",t.name],["id",String(t.id||"").replace(/-/g," ")],["tag",tagList.join(" ")],["cat",t.cat],["desc",t.desc],["doc",docText]];
    if(curLang()!=="en"){
      try{if(typeof tName==="function")parts.push(["name",tName(t)]);}catch(e){}
      try{if(typeof tDesc==="function")parts.push(["desc",tDesc(t)]);}catch(e){}
      try{if(typeof tCat==="function")parts.push(["cat",tCat(t.cat)]);}catch(e){}
    }
    parts.forEach(function(pr){
      var fw=FIELD_W[pr[0]];
      words(pr[1]).forEach(function(w){
        if(STOP[w])return;
        var s=stem(w);
        add(s,i,fw,w);
        var cs=CONCEPTS[s];
        if(cs)cs.forEach(function(c){add("~"+c,i,fw,w);});
      });
    });
  });
  var vocab=Object.keys(post).filter(function(k){return k.charAt(0)!=="~";});
  var df=Object.create(null);
  Object.keys(post).forEach(function(k){df[k]=Object.keys(post[k]).length;});
  INDEX={post:post,lit:lit,vocab:vocab,df:df,N:N,tools:tools,count:tools.length,lang:curLang()};
}
function ensure(){
  if(!INDEX||INDEX.count!==(window.TOOLS||[]).length||INDEX.lang!==curLang()){build();CACHE.q=null;CACHE.res=null;}
  return INDEX;
}
function idf(k){var d=INDEX.df[k]||1;return Math.log(1+INDEX.N/d);}

function dist(a,b,max){
  var la=a.length,lb=b.length;
  if(Math.abs(la-lb)>max)return max+1;
  var prev=null,cur=new Array(lb+1),prev2=null,i,j;
  var d0=[];for(j=0;j<=lb;j++)d0[j]=j;
  prev=d0;
  for(i=1;i<=la;i++){
    cur=[i];
    var rowMin=i;
    for(j=1;j<=lb;j++){
      var cost=a.charAt(i-1)===b.charAt(j-1)?0:1;
      var v=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+cost);
      if(i>1&&j>1&&a.charAt(i-1)===b.charAt(j-2)&&a.charAt(i-2)===b.charAt(j-1))v=Math.min(v,prev2[j-2]+1);
      cur[j]=v;if(v<rowMin)rowMin=v;
    }
    if(rowMin>max)return max+1;
    prev2=prev;prev=cur;
  }
  return prev[lb];
}

var DIR_ALIAS={excel:["xlsx","xls"],xlsx:["excel"],xls:["excel"],word:["docx","doc"],docx:["word"],photo:["image","img","jpg","png"],picture:["image"],image:["photo","picture"]};
function expand(list){
  var out=list.slice();
  list.forEach(function(x){(DIR_ALIAS[x]||[]).forEach(function(a){out.push(stem(a));});});
  return out;
}
var CACHE={q:null,res:null};
function queryTokens(q){
  var QALIAS={tiny:"smaller",little:"smaller",mini:"smaller",lighter:"smaller",bigger:"larger"};
  var toks=words(q).map(function(w){return QALIAS[w]||w;}),keep=toks.filter(function(w){return !STOP[w];});
  if(!keep.length)keep=toks;
  var extra=[];
  keep.forEach(function(w){if(/^[1-5]\d\d$/.test(w)&&q.split(/\s+/).length>=1){extra.push("http","status");}});
  return keep.concat(extra);
}

/* PDF intent: the jobs people actually type "pdf" for, in order.
   One defined PDF count: tools in the PDF category (including the two
   honestly deferred pages, badged and ranked last). A bare "pdf" query
   is a browse of that category, so it returns exactly that set. */
var PDF_POP=["pdf-merge","pdf-compress","scan-pdf","pdf-split","pdf-word","jpg-pdf","pdf-jpg","docx-pdf","pdf-sign","pdf-rotate","pdf-protect","pdf-unlock","pdf-text","pdf-editor","pdf-studio","pdf-delete","pdf-reorder","pdf-watermark","pdf-pagenum","pdf-crop","pdf-resize","pdf-redact","pdf-secure-redact","pdf-annotator","pdf-formfill","pdf-add-image","pdf-stamp","pdf-header-footer","pdf-insert-pages"];
function pdfPopScore(id){
  var i=PDF_POP.indexOf(id);
  return i<0?0:(PDF_POP.length-i)*4;
}
function isDeferred(t){return /deferred$/.test(t.id);}
function search(raw,limit){
  var q=String(raw||"").trim().toLowerCase();
  if(!q)return [];
  ensure();
  if(CACHE.q===q&&CACHE.res)return limit?CACHE.res.slice(0,limit):CACHE.res;
  if(q==="pdf"){
    var pdfTools=INDEX.tools.filter(function(t){return t.cat==="PDF";});
    var pdfOut=pdfTools.map(function(t){
      var base=isDeferred(t)?-1000:pdfPopScore(t.id);
      return {tool:t,score:1000+base,why:[],covered:true,_ord:INDEX.tools.indexOf(t)};
    });
    pdfOut.sort(function(a,b){return b.score-a.score||a._ord-b._ord;});
    pdfOut.forEach(function(x){delete x._ord;});
    CACHE.q=q;CACHE.res=pdfOut;
    return limit?pdfOut.slice(0,limit):pdfOut;
  }
  var toks=queryTokens(q),n=toks.length;
  if(!n)return [];
  var per=Object.create(null);
  toks.forEach(function(raw1,ti){
    var s=stem(raw1);
    var best=Object.create(null);
    function route(key,rw,kind,matchWord){
      var p=INDEX.post[key];if(!p)return false;
      var wi=idf(key)*rw;
      Object.keys(p).forEach(function(i){
        var v=p[i]*wi;
        if(!best[i]||best[i].v<v)best[i]={v:v,kind:kind,word:matchWord||(INDEX.lit[i]&&INDEX.lit[i][key.replace(/^~/,"")])||key};
      });
      return true;
    }
    var hit=route(s,1,"exact");
    var cs=CONCEPTS[s];
    if(cs)cs.forEach(function(c){
      var p=INDEX.post["~"+c];
      if(!p)return;
      var wi=idf("~"+c)*0.75;
      Object.keys(p).forEach(function(i){
        /* An action word ("reduce", "combine") that hits a tool's NAME is
           stronger evidence than the same word hitting a description. */
        var v=p[i]*wi*(ACTION[c]&&p[i]>=FIELD_W.name?1.9:1);
        if(!best[i]||best[i].v<v)best[i]={v:v,kind:"concept",word:INDEX.lit[i]&&conceptWord(i,c)||c};
      });
      hit=true;
    });
    var prefixHit=false;
    if(s.length>=3){
      for(var k=0;k<INDEX.vocab.length;k++){
        var vw=INDEX.vocab[k];
        if(vw!==s&&vw.length<=s.length+7&&vw.indexOf(s)===0){route(vw,0.6,"prefix");prefixHit=true;}
      }
    }
    if(!hit&&!prefixHit&&s.length>=4){
      var max=s.length<=7?1:2;
      for(var m=0;m<INDEX.vocab.length;m++){
        var cand=INDEX.vocab[m];
        if(cand.charAt(0)!==s.charAt(0))continue;
        if(dist(s,cand,max)<=max)route(cand,0.5,"typo");
      }
    }
    Object.keys(best).forEach(function(i){
      var o=per[i]||(per[i]={total:0,m:0,why:[]});
      o.total+=best[i].v;o.m++;
      if(best[i].kind!=="exact")o.why.push({q:raw1,word:best[i].word,kind:best[i].kind});
    });
  });
  var out=[];
  var dirm=q.match(/^(.+?)\s+(?:to|into|2|->|→)\s+(.+)$/),dl=null,dr=null;
  if(dirm){
    dl=expand(words(dirm[1]).filter(function(w){return !STOP[w];}).map(stem));
    dr=expand(words(dirm[2]).filter(function(w){return !STOP[w];}).map(stem));
    if(!dl.length||!dr.length)dl=dr=null;
  }
  Object.keys(per).forEach(function(i){
    var o=per[i],t=INDEX.tools[i];
    /* Image UX B6: multi-word queries must narrow. A tool matching only
       one word of "convert image" is noise, not a result. */
    var score=o.total*(o.m===n?1:0.16*(o.m/n));
    if(dl){
      var parts=String(t.name||"").toLowerCase().split(/\s*(?:→|⇄|->| to )\s*/);
      if(parts.length>=2){
        var ls=expand(words(parts[0]).map(stem)),rs=expand(words(parts[parts.length-1]).map(stem));
        var inL=dl.some(function(x){return ls.indexOf(x)>=0;}),inR=dr.some(function(x){return rs.indexOf(x)>=0;});
        if(inL&&inR)score+=8;
        else{
          var rl=dr.some(function(x){return ls.indexOf(x)>=0;}),rr=dl.some(function(x){return rs.indexOf(x)>=0;});
          if(rl&&rr)score*=0.6;
        }
      }
    }
    var hasMedTok=function(w){return toks.indexOf(w)>=0;};
    var nm=String(t.name||"").toLowerCase();
    var tnm="";try{if(typeof tName==="function")tnm=String(tName(t)||"").toLowerCase();}catch(e){}
    if(nm===q||tnm===q)score+=12;
    else if(nm.indexOf(q)===0||(tnm&&tnm.indexOf(q)===0))score+=7;
    else if(nm.indexOf(q)>=0||(tnm&&tnm.indexOf(q)>=0))score+=4;
    /* PDF intent boosts: a query naming PDF (or the Word/redact jobs)
       should surface the PDF tools for that job first. */
    if(toks.indexOf("pdf")>=0&&t.cat==="PDF")score+=pdfPopScore(t.id)/10;
    if(toks.indexOf("word")>=0&&(t.id==="pdf-word"||t.id==="docx-pdf"||t.id==="pdf-to-docx"))score+=t.id==="pdf-word"?9:6;
    if(toks.indexOf("redact")>=0&&(t.id==="pdf-secure-redact"||t.id==="pdf-redact"||t.id==="pdf-studio"))score+=t.id==="pdf-secure-redact"?12:t.id==="pdf-redact"?10:5;
    if(toks.indexOf("sign")>=0&&t.id==="pdf-sign")score+=8;
    /* Featured revamp: "scan" means Scan to PDF first (the everyday
       job), not the scan cleaner; "workflow / all in one" means the
       Workflow Builder. Same pins page and palette (shared engine). */
    if(toks.indexOf("scan")>=0||toks.indexOf("scanner")>=0||toks.indexOf("scanning")>=0){
      if(t.id==="scan-pdf")score+=16;
      else if(t.id==="ocr-search-pdf")score+=6;
      else if(t.id==="pdf-scanclean")score+=4;
    }
    if(toks.indexOf("workflow")>=0||q.indexOf("all in one")>=0||q.indexOf("all-in-one")>=0){
      if(t.id==="workflow-builder")score+=16;
    }
    /* Medical Coding intent pins, same pattern: the code-set / remit
       words coders actually type land on the flagship tool for that job
       first, with the nearest sibling second. */
    if(hasMedTok("835")||hasMedTok("era")||hasMedTok("remittance")){
      if(t.id==="med-835-reader")score+=16;
      else if(t.id==="med-denial-analyzer")score+=6;
    }
    if(hasMedTok("carc")||hasMedTok("rarc")){
      if(t.id==="med-denial-decoder")score+=16;
      else if(t.id==="med-denial-code-map")score+=8;
    }else if(hasMedTok("denial")||hasMedTok("denials")){
      if(t.id==="med-denial-decoder")score+=12;
      else if(t.id==="med-denial-analyzer")score+=8;
    }
    if(hasMedTok("pcs")){
      if(t.id==="med-pcs-builder")score+=16;
    }else if(hasMedTok("icd")||hasMedTok("icd10")){
      if(t.id==="med-cm-lookup")score+=12;
      else if(t.id==="med-validator")score+=6;
    }
    if(hasMedTok("cpt")){
      if(t.id==="med-cpt")score+=14;
      else if(t.id==="med-modifier-guide")score+=5;
    }
    if(hasMedTok("hcpcs")&&t.id==="med-hcpcs-lookup")score+=16;
    if(hasMedTok("modifier")||hasMedTok("modifiers")){
      if(t.id==="med-modifier-guide")score+=14;
      else if(t.id==="med-modifier-check")score+=8;
    }
    if(hasMedTok("drg")){
      if(t.id==="med-drg-weight-calc")score+=16;
      else if(t.id==="med-cc-mcc-lookup")score+=6;
    }
    /* Image UX B6: image intent, mirroring the PDF pin above. A bare
       "image" is a browse of the everyday image jobs — compress, resize,
       convert, crop first — not an alphabetical accident. "crop" means
       the general cropper first. Favicon/background agree with the
       command palette because both engines read this score. */
    var IMG_POP=["image-compress","image-resize","image-convert","img-crop","photo-editor","img-bgremove","passport-photo","image-watermark","batch-image","img-dimensions","img-viewer","image-rotate","favicon-set","meme-generator","img-stripmeta","img-compare","print-size"];
    var imgPopIdx=IMG_POP.indexOf(t.id);
    var imgPop=imgPopIdx<0?0:(IMG_POP.length-imgPopIdx);
    var hasTok=function(w){return toks.indexOf(w)>=0;};
    if(q==="image"||q==="images"||q==="picture"||q==="pictures"||q==="pic"){
      if(imgPop)score+=imgPop*1.35;
      if(t.cat==="Images")score+=2.5;
    }
    if(q==="photo"||q==="photos"){
      if(t.id==="photo-editor")score+=16;
      else if(t.id==="passport-photo")score+=9;
      else if(imgPop)score+=imgPop*0.7;
    }
    if(hasTok("crop")||hasTok("crops")||hasTok("cropping")){
      if(t.id==="img-crop")score+=16;
      else if(t.id==="image-cropsquare")score+=7;
      else if(t.id==="img-circle")score+=6;
      else if(t.id==="photo-editor")score+=5;
      else if(t.id==="batch-transform")score+=4;
      else if(q==="crop"&&(t.id==="pdf-crop"||t.id==="video-crop"))score*=0.55;
    }
    if(hasTok("favicon")){
      if(t.id==="favicon-set")score+=12;
      else if(t.id==="app-icon-gen")score+=4;
      else if(t.id==="favicon-svg")score+=2;
    }
    if(hasTok("background")){
      if(t.id==="ai-bgremove")score+=14;
      else if(t.id==="img-bgremove")score+=10;
      else if(t.id==="ai-personseg")score+=5;
      else if(t.id==="wallpaper-gen")score+=3;
      else if(t.id==="thumbnail-outline")score*=0.6;
    }
    if((hasTok("compress")||hasTok("shrink")||hasTok("reduce")||hasTok("smaller"))&&(hasTok("image")||hasTok("photo")||hasTok("picture"))){
      if(t.id==="image-compress")score+=14;
      else if(t.id==="batch-image")score+=7;
      else if(t.id==="image-resize")score+=6;
      else if(t.id==="image-convert")score+=5;
      else if(t.id==="image-blur"||t.id==="img-compare"||t.id==="image-ascii")score*=0.3;
    }
    if(hasTok("resize")&&(hasTok("image")||hasTok("photo")||hasTok("picture"))){
      if(t.id==="image-resize")score+=14;
      else if(t.id==="batch-image")score+=6;
      else if(t.id==="image-compress")score+=5;
      else if(t.id==="image-blur"||t.id==="img-compare"||t.id==="image-ascii")score*=0.3;
    }
    if((hasTok("convert")||hasTok("converter"))&&(hasTok("image")||hasTok("photo")||hasTok("picture"))){
      if(t.id==="image-convert")score+=14;
      else if(t.id==="batch-image")score+=6;
      else if(t.id==="svg-png")score+=5;
      else if(t.id==="image-to-bmp")score+=4;
    }
    if((hasTok("jpg")||hasTok("jpeg")||hasTok("png")||hasTok("webp"))&&!hasTok("pdf")){
      if(t.id==="image-convert")score+=7;
      else if(t.id==="image-compress")score+=6;
      else if(t.id==="image-resize")score+=5;
      else if(t.id==="img-caption"||t.id==="img-stripmeta")score*=0.55;
    }
    if(hasTok("exif")){
      if(t.id==="exif-viewer")score+=12;
      else if(t.id==="img-stripmeta")score+=9;
      else if(t.id==="img-dimensions")score+=5;
    }
    /* Deferred pages are honest status pages, not tools: keep them
       findable by their own keywords, never near the top otherwise. */
    if(isDeferred(t)&&!/deskew|psd|xps|mobi|djvu|ocg|layer/.test(q))score*=0.04;
    if(window.recentIds&&recentIds.indexOf(t.id)>=0)score+=0.6;
    out.push({tool:t,score:score*10,why:o.why.slice(0,2),covered:o.m===n});
  });
  out.sort(function(a,b){return b.score-a.score||String(a.tool.name).localeCompare(String(b.tool.name));});
  if(out.length){
    var cut=out[0].score*(n>=2?0.3:0.25);
    out=out.filter(function(x){return x.score>=cut;}).slice(0,400);
  }
  CACHE.q=q;CACHE.res=out;
  return limit?out.slice(0,limit):out;
}
function conceptWord(i,c){
  var lit=INDEX.lit[i],hit=null;
  Object.keys(lit).forEach(function(stemKey){
    if(hit)return;
    var cs=CONCEPTS[stemKey];
    if(cs&&cs.indexOf(c)>=0)hit=lit[stemKey];
  });
  return hit||c;
}
function rank(t,q){
  var qq=String(q||"").trim().toLowerCase();
  if(!qq)return 1;
  var res=search(qq);
  for(var k=0;k<res.length;k++){if(res[k].tool===t||res[k].tool.id===t.id)return Math.max(1,Math.round(res[k].score));}
  return 0;
}
/* fresh(): true when the index is already built for the current tool
   list and language, so cosmetic callers (the search-box demo) can skip
   instead of forcing a ~300 ms rebuild on the main thread. */
function fresh(){return !!INDEX&&INDEX.count===(window.TOOLS||[]).length&&INDEX.lang===curLang();}
window.SmartSearch={search:search,rank:rank,stem:stem,tokens:queryTokens,ready:ensure,fresh:fresh};
if(typeof window.toolSearchRank==="function"){window.toolSearchRank=function(t,q){return rank(t,q);};}
})();
