"use strict";
/* Office core: lazy vendor loader, Markdown/HTML/Text converters, a from-scratch DOCX writer, ODT reader and
   spreadsheet helpers. Pure functions where possible so they can be tested in Node with jsdom.
   Everything runs in the browser; nothing is uploaded. Depends on office-formula.js. */
(function(root){
var OFFICE=root.OFFICE=root.OFFICE||{};
var BASE=(function(){try{var s=document.currentScript&&document.currentScript.src;if(s)return new URL("../vendor/",s).href;}catch(e){}return "assets/vendor/";})();
var VENDOR={xlsx:{file:"xlsx.full.min.js",ok:function(){return !!root.XLSX;}},mammoth:{file:"mammoth.browser.min.js",ok:function(){return !!root.mammoth;}},pptx:{file:"pptxgen.min.js",ok:function(){return !!root.PptxGenJS;}}};
var pending={};
OFFICE.load=function(name){
  var v=VENDOR[name];if(!v)return Promise.reject(new Error("Unknown library "+name));
  if(v.ok())return Promise.resolve();
  if(pending[name])return pending[name];
  pending[name]=new Promise(function(res,rej){
    var s=document.createElement("script");s.src=BASE+v.file;s.async=true;
    s.onload=function(){v.ok()?res():rej(new Error(name+" loaded but did not initialise"));};
    s.onerror=function(){delete pending[name];rej(new Error("Could not load "+v.file+". Check your connection and try again."));};
    document.head.appendChild(s);
  });
  return pending[name];
};
OFFICE.needJSZip=function(){if(!root.JSZip)throw new Error("JSZip is not available.");return root.JSZip;};

function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function escX(s){return String(s==null?"":s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
OFFICE.esc=esc;

/* ================================================================ Markdown */
/* URL allowlist for rendered Markdown/ODT links and images. Input here is
   already esc()-escaped (& -> &amp;, " -> &quot;), so a quote cannot break
   out of the attribute; this stops dangerous schemes (data:text/html,
   javascript:, vbscript:, file:, blob:) becoming click targets in a
   preview of a document someone was handed. Images may still be embedded
   data:image/* (what docx/odt import produces); links may not be data:. */
function safeMdUrl(u,img){
  var p=String(u==null?"":u).replace(/[\t\r\n]/g,"").replace(/^[\u0000-\u0020]+/,"");
  if(!p)return null;
  if(/^\/\//.test(p))return "https:"+p;
  if(img)return /^(https?:\/\/|data:image\/(png|jpe?g|gif|webp|bmp|avif|x-icon|svg\+xml)\s*;)/i.test(p)?p:null;
  if(/^(https?:\/\/|mailto:|tel:|#|\/(?!\/)|\.\.?\/)/i.test(p))return p;
  return /^[a-z][a-z0-9+.-]*:/i.test(p)?null:p; /* relative path, no scheme */
}
function inlineMd(s){
  var codes=[];
  s=String(s).replace(/`([^`]+)`/g,function(_,c){codes.push(c);return "\u0000"+(codes.length-1)+"\u0000";});
  s=esc(s);
  s=s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g,function(_,a,u){var h=safeMdUrl(u,true);return h?'<img alt="'+a+'" src="'+h+'">':a;});
  s=s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g,function(_,t,u){var h=safeMdUrl(u);return h?'<a href="'+h+'">'+t+'</a>':t;});
  s=s.replace(/\*\*([^*]+)\*\*|__([^_]+)__/g,function(_,a,b){return "<strong>"+(a||b)+"</strong>";});
  s=s.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\*)/g,"$1<em>$2</em>").replace(/(^|[^_\w])_([^_\s][^_]*?)_(?!\w)/g,"$1<em>$2</em>");
  s=s.replace(/~~([^~]+)~~/g,"<s>$1</s>");
  s=s.replace(/\u0000(\d+)\u0000/g,function(_,i){return "<code>"+esc(codes[+i])+"</code>";});
  return s;
}
function mdToHtml(md){
  var lines=String(md||"").replace(/\r\n?/g,"\n").split("\n"),out=[],i=0;
  function isTableSep(l){return /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(l)&&l.indexOf("-")>=0&&(l.indexOf("|")>=0||/^\s*:?-+:?\s*$/.test(l)&&false);}
  function cells(l){l=l.trim();if(l.charAt(0)==="|")l=l.slice(1);if(l.charAt(l.length-1)==="|")l=l.slice(0,-1);return l.split("|").map(function(c){return c.trim();});}
  function listItems(startIdx){
    /* returns {html, next} for a (possibly nested) list beginning at startIdx */
    var first=lines[startIdx],m0=/^(\s*)([-*+]|\d+[.)])\s+/.exec(first),baseIndent=m0[1].length,ordered=/\d/.test(m0[2]),html="<"+(ordered?"ol":"ul")+">",j=startIdx;
    while(j<lines.length){
      var m=/^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(lines[j]);
      if(!m){break;}
      var ind=m[1].length;
      if(ind<baseIndent)break;
      if(ind>baseIndent){ /* nested list belongs to previous li */
        var sub=listItems(j);html=html.replace(/<\/li>$/,sub.html+"</li>");j=sub.next;continue;}
      if(/\d/.test(m[2])!==ordered)break;
      var txt=m[3],chk=/^\[( |x|X)\]\s+(.*)$/.exec(txt);
      html+="<li>"+(chk?(chk[1]===" "?"☐ ":"☑ ")+inlineMd(chk[2]):inlineMd(txt))+"</li>";j++;
    }
    return {html:html+"</"+(ordered?"ol":"ul")+">",next:j};
  }
  while(i<lines.length){
    var l=lines[i];
    if(!l.trim()){i++;continue;}
    var m;
    if((m=/^\s*(```|~~~)\s*([\w+-]*)\s*$/.exec(l))){
      var buf=[];i++;while(i<lines.length&&!/^\s*(```|~~~)\s*$/.test(lines[i]))buf.push(lines[i++]);i++;
      out.push("<pre><code>"+esc(buf.join("\n"))+"</code></pre>");continue;}
    if((m=/^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(l))){out.push("<h"+m[1].length+">"+inlineMd(m[2])+"</h"+m[1].length+">");i++;continue;}
    if(/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)){out.push("<hr>");i++;continue;}
    if(/^\s*>/.test(l)){var q=[];while(i<lines.length&&/^\s*>/.test(lines[i]))q.push(lines[i++].replace(/^\s*>\s?/,""));out.push("<blockquote>"+mdToHtml(q.join("\n"))+"</blockquote>");continue;}
    if(/^\s*([-*+]|\d+[.)])\s+/.test(l)){var r=listItems(i);out.push(r.html);i=r.next;continue;}
    if(l.indexOf("|")>=0&&i+1<lines.length&&isTableSep(lines[i+1])){
      var head=cells(l),body=[];i+=2;
      while(i<lines.length&&lines[i].trim()&&lines[i].indexOf("|")>=0)body.push(cells(lines[i++]));
      out.push("<table><thead><tr>"+head.map(function(c){return "<th>"+inlineMd(c)+"</th>";}).join("")+"</tr></thead><tbody>"+body.map(function(r){return "<tr>"+head.map(function(_,k){return "<td>"+inlineMd(r[k]||"")+"</td>";}).join("")+"</tr>";}).join("")+"</tbody></table>");continue;}
    var p=[l];i++;
    while(i<lines.length&&lines[i].trim()&&!/^(#{1,6}\s|\s*(```|~~~)|\s*>|\s*([-*+]|\d+[.)])\s+|\s*([-*_])(\s*\4){2,}\s*$)/.test(lines[i]))p.push(lines[i++]);
    out.push("<p>"+inlineMd(p.join("\n")).replace(/ {2,}\n/g,"<br>").replace(/\n/g," ")+"</p>");
  }
  return out.join("\n");
}

function htmlToMd(html){
  var doc=new DOMParser().parseFromString("<body>"+html+"</body>","text/html");
  function inl(n){
    var s="";
    n.childNodes.forEach(function(c){
      if(c.nodeType===3){s+=c.nodeValue.replace(/\s+/g," ").replace(/([*_`\[\]\\])/g,"\\$1");return;}
      if(c.nodeType!==1)return;
      var t=c.tagName.toLowerCase(),inner=function(){return inl(c);};
      if(t==="strong"||t==="b"){var x=inner();s+=x.trim()?"**"+x.trim()+"** ":x;}
      else if(t==="em"||t==="i"){var y=inner();s+=y.trim()?"*"+y.trim()+"* ":y;}
      else if(t==="s"||t==="del"||t==="strike"){s+="~~"+inner()+"~~";}
      else if(t==="u"||t==="span"||t==="font"||t==="mark"||t==="sup"||t==="sub"||t==="small"){s+=inner();}
      else if(t==="code"){s+="`"+c.textContent+"`";}
      else if(t==="br"){s+="  \n";}
      else if(t==="a"){var h=c.getAttribute("href")||"",tx=inner();s+=h?"["+(tx||h)+"]("+h+")":tx;}
      else if(t==="img"){var src=c.getAttribute("src")||"";s+="!["+(c.getAttribute("alt")||"")+"]("+(/^data:/.test(src)?"image":src)+")";}
      else if(/^(ul|ol|table|p|div|h[1-6]|pre|blockquote)$/.test(t)){s+="\n"+blk(c,0)+"\n";}
      else s+=inner();
    });
    return s;
  }
  function list(n,depth){
    var ord=n.tagName.toLowerCase()==="ol",k=0,out="";
    Array.prototype.forEach.call(n.children,function(li){
      if(li.tagName.toLowerCase()!=="li")return;k++;
      var txt="",sub="";
      li.childNodes.forEach(function(c){
        if(c.nodeType===1&&/^(ul|ol)$/i.test(c.tagName))sub+=list(c,depth+1);
        else if(c.nodeType===1&&/^p$/i.test(c.tagName))txt+=inl(c)+" ";
        else if(c.nodeType===3)txt+=c.nodeValue.replace(/\s+/g," ");
        else if(c.nodeType===1)txt+=inl({childNodes:[c]});
      });
      out+=new Array(depth+1).join("  ")+(ord?k+". ":"- ")+txt.replace(/\s+/g," ").trim()+"\n"+sub;
    });
    return out;
  }
  function table(n){
    var rows=[];n.querySelectorAll("tr").forEach(function(tr){var r=[];tr.querySelectorAll("th,td").forEach(function(c){r.push(inl(c).replace(/\s+/g," ").replace(/\|/g,"\\|").trim());});if(r.length)rows.push(r);});
    if(!rows.length)return "";var w=Math.max.apply(null,rows.map(function(r){return r.length;}));
    rows=rows.map(function(r){while(r.length<w)r.push("");return r;});
    var out="| "+rows[0].join(" | ")+" |\n| "+rows[0].map(function(){return "---";}).join(" | ")+" |\n";
    rows.slice(1).forEach(function(r){out+="| "+r.join(" | ")+" |\n";});return out;
  }
  function blk(n,depth){
    var t=n.tagName?n.tagName.toLowerCase():"";
    if(/^h[1-6]$/.test(t))return "\n"+new Array(+t[1]+1).join("#")+" "+inl(n).replace(/\s+/g," ").trim()+"\n";
    if(t==="p")return "\n"+inl(n).replace(/[ \t]+\n/g,"  \n").trim()+"\n";
    if(t==="ul"||t==="ol")return "\n"+list(n,depth);
    if(t==="table")return "\n"+table(n);
    if(t==="pre")return "\n```\n"+n.textContent.replace(/\n$/,"")+"\n```\n";
    if(t==="blockquote")return "\n"+htmlToMd(n.innerHTML).trim().split("\n").map(function(x){return "> "+x;}).join("\n")+"\n";
    if(t==="hr")return "\n---\n";
    var s="";n.childNodes.forEach(function(c){if(c.nodeType===1)s+=blk(c,depth);else if(c.nodeType===3&&c.nodeValue.trim())s+=inl({childNodes:[c]});});return s;
  }
  var res=blk(doc.body,0);
  return res.replace(/[ \t]+$/gm,function(m){return m.length>=2&&false?m:"";}).replace(/\n{3,}/g,"\n\n").trim()+"\n";
}
function htmlToText(html){
  var doc=new DOMParser().parseFromString("<body>"+html+"</body>","text/html"),out=[];
  (function walk(n){
    n.childNodes.forEach(function(c){
      if(c.nodeType===3){out.push(c.nodeValue.replace(/\s+/g," "));return;}
      if(c.nodeType!==1)return;var t=c.tagName.toLowerCase();
      if(t==="br"){out.push("\n");return;}
      if(t==="li"){out.push("\n• ");walk(c);return;}
      if(t==="tr"){out.push("\n");var cs=[];c.querySelectorAll("th,td").forEach(function(x){cs.push(x.textContent.replace(/\s+/g," ").trim());});out.push(cs.join("\t"));return;}
      var blockish=/^(p|div|h[1-6]|ul|ol|table|blockquote|pre|hr)$/.test(t);
      if(blockish)out.push("\n");walk(c);if(blockish)out.push("\n");
    });
  })(doc.body);
  return out.join("").replace(/[ \t]+\n/g,"\n").replace(/\n{3,}/g,"\n\n").trim()+"\n";
}
function textToHtml(t){
  return String(t||"").replace(/\r\n?/g,"\n").split(/\n{2,}/).map(function(p){return p.trim()?"<p>"+esc(p).replace(/\n/g,"<br>")+"</p>":"";}).join("\n");
}
OFFICE.mdToHtml=mdToHtml;OFFICE.htmlToMd=htmlToMd;OFFICE.htmlToText=htmlToText;OFFICE.textToHtml=textToHtml;

/* ==================================================================== DOCX */
function imgInfo(bytes){
  /* returns {w,h,ext,mime} for png, jpeg, gif */
  if(bytes[0]===0x89&&bytes[1]===0x50){return {w:(bytes[16]<<24|bytes[17]<<16|bytes[18]<<8|bytes[19])>>>0,h:(bytes[20]<<24|bytes[21]<<16|bytes[22]<<8|bytes[23])>>>0,ext:"png",mime:"image/png"};}
  if(bytes[0]===0x47&&bytes[1]===0x49){return {w:bytes[6]|bytes[7]<<8,h:bytes[8]|bytes[9]<<8,ext:"gif",mime:"image/gif"};}
  if(bytes[0]===0xFF&&bytes[1]===0xD8){
    var i=2;while(i<bytes.length){if(bytes[i]!==0xFF){i++;continue;}var mk=bytes[i+1];
      if(mk>=0xC0&&mk<=0xCF&&mk!==0xC4&&mk!==0xC8&&mk!==0xCC)return {h:bytes[i+5]<<8|bytes[i+6],w:bytes[i+7]<<8|bytes[i+8],ext:"jpeg",mime:"image/jpeg"};
      i+=2+(bytes[i+2]<<8|bytes[i+3]);}
    return {w:600,h:400,ext:"jpeg",mime:"image/jpeg"};
  }
  return null;
}
function b64ToBytes(b64){var bin=atob(b64),u=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u;}
OFFICE.imgInfo=imgInfo;

function cssVal(style,prop){var m=new RegExp("(?:^|;)\\s*"+prop+"\\s*:\\s*([^;]+)","i").exec(style||"");return m?m[1].trim():"";}
function colorHex(c){
  if(!c)return "";c=c.trim().toLowerCase();var m;
  if((m=/^#([0-9a-f]{6})$/.exec(c)))return m[1].toUpperCase();
  if((m=/^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(c)))return (m[1]+m[1]+m[2]+m[2]+m[3]+m[3]).toUpperCase();
  if((m=/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/.exec(c)))return [m[1],m[2],m[3]].map(function(x){return ("0"+(+x).toString(16)).slice(-2);}).join("").toUpperCase();
  var named={black:"000000",white:"FFFFFF",red:"FF0000",green:"008000",blue:"0000FF",yellow:"FFFF00",orange:"FFA500",purple:"800080",gray:"808080",grey:"808080",pink:"FFC0CB",teal:"008080",cyan:"00FFFF",aqua:"00FFFF",magenta:"FF00FF",fuchsia:"FF00FF",lime:"00FF00",navy:"000080",maroon:"800000",olive:"808000",silver:"C0C0C0",brown:"A52A2A",gold:"FFD700"};
  return named[c]||"";
}
function sizeHalfPts(v){
  if(!v)return 0;var m=/^([\d.]+)(px|pt|em|rem|%)?$/.exec(v.trim());if(!m)return 0;var n=parseFloat(m[1]),u=m[2]||"px";
  var pt=u==="pt"?n:u==="px"?n*0.75:u==="em"||u==="rem"?n*12:u==="%"?n*0.12:0;return pt>0?Math.round(pt*2):0;
}
var HTML_FONT_SIZE={1:10,2:13,3:16,4:18,5:24,6:32,7:48};

function htmlToDocx(html,opts){
  opts=opts||{};
  var JSZip=OFFICE.needJSZip();
  var doc=new DOMParser().parseFromString("<body>"+html+"</body>","text/html");
  var rels=[],media=[],numDefs=[],relId=1,imgN=0,docPrId=1;
  function addRel(type,target,ext){var id="rId"+(100+relId++);rels.push('<Relationship Id="'+id+'" Type="'+type+'" Target="'+escX(target)+'"'+(ext?' TargetMode="External"':"")+"/>");return id;}

  var HL_NAMES={FFFF00:"yellow","00FF00":"green","00FFFF":"cyan",FF00FF:"magenta","0000FF":"blue",FF0000:"red","000080":"darkBlue","008080":"darkCyan","008000":"darkGreen","800080":"darkMagenta","800000":"darkRed","808000":"darkYellow","808080":"darkGray",C0C0C0:"lightGray","000000":"black"};
  function rPr(f){
    var x="";
    if(f.font)x+='<w:rFonts w:ascii="'+escX(f.font)+'" w:hAnsi="'+escX(f.font)+'" w:cs="'+escX(f.font)+'"/>';
    if(f.b)x+="<w:b/>";if(f.i)x+="<w:i/>";if(f.s)x+="<w:strike/>";
    if(f.color)x+='<w:color w:val="'+f.color+'"/>';
    if(f.sz)x+='<w:sz w:val="'+f.sz+'"/><w:szCs w:val="'+f.sz+'"/>';
    if(f.hl&&HL_NAMES[f.hl])x+='<w:highlight w:val="'+HL_NAMES[f.hl]+'"/>';
    if(f.u)x+='<w:u w:val="single"/>';
    if(f.hl&&!HL_NAMES[f.hl])x+='<w:shd w:val="clear" w:color="auto" w:fill="'+f.hl+'"/>';
    if(f.va)x+='<w:vertAlign w:val="'+f.va+'"/>';
    if(f.style)x='<w:rStyle w:val="'+f.style+'"/>'+x;
    return x?"<w:rPr>"+x+"</w:rPr>":"";
  }
  function run(text,f){
    if(!text)return "";
    var parts=text.split("\n"),x="";
    parts.forEach(function(p,i){if(i)x+="<w:r>"+rPr(f)+"<w:br/></w:r>";if(p)x+="<w:r>"+rPr(f)+'<w:t xml:space="preserve">'+escX(p)+"</w:t></w:r>";});
    return x;
  }
  function fmtFrom(el,f){
    var g=Object.assign({},f),t=el.tagName.toLowerCase(),st=el.getAttribute("style")||"";
    if(t==="strong"||t==="b")g.b=1;
    if(t==="em"||t==="i"||t==="cite"||t==="dfn")g.i=1;
    if(t==="u"||t==="ins")g.u=1;
    if(t==="s"||t==="strike"||t==="del")g.s=1;
    if(t==="sup")g.va="superscript";if(t==="sub")g.va="subscript";
    if(t==="code"||t==="kbd"||t==="samp"||t==="tt")g.font="Consolas";
    if(t==="mark")g.hl="FFFF00";
    if(t==="font"){var col=colorHex(el.getAttribute("color"));if(col)g.color=col;var fs=HTML_FONT_SIZE[el.getAttribute("size")];if(fs)g.sz=fs*2;var face=el.getAttribute("face");if(face)g.font=face.split(",")[0].replace(/["']/g,"").trim();}
    var w=cssVal(st,"font-weight");if(w==="bold"||+w>=600)g.b=1;
    if(/italic/i.test(cssVal(st,"font-style")))g.i=1;
    var td=cssVal(st,"text-decoration");if(/underline/.test(td))g.u=1;if(/line-through/.test(td))g.s=1;
    var c=colorHex(cssVal(st,"color"));if(c)g.color=c;
    var bg=colorHex(cssVal(st,"background-color")||cssVal(st,"background"));if(bg&&bg!=="FFFFFF")g.hl=bg;
    var sz=sizeHalfPts(cssVal(st,"font-size"));if(sz)g.sz=sz;
    var ff=cssVal(st,"font-family");if(ff)g.font=ff.split(",")[0].replace(/["']/g,"").trim();
    return g;
  }
  function imageRun(el){
    var src=el.getAttribute("src")||"",m=/^data:image\/[a-z+.-]+;base64,(.*)$/i.exec(src);
    if(!m)return run("["+(el.getAttribute("alt")||"image")+"]",{});
    var bytes;try{bytes=b64ToBytes(m[1]);}catch(e){return "";}
    var info=imgInfo(bytes);if(!info)return run("["+(el.getAttribute("alt")||"image")+"]",{});
    imgN++;var name="image"+imgN+"."+info.ext;media.push({name:name,bytes:bytes,ext:info.ext,mime:info.mime});
    var rid=addRel("http://schemas.openxmlformats.org/officeDocument/2006/relationships/image","media/"+name);
    var w=info.w||600,h=info.h||400,aw=parseInt(el.getAttribute("width")||cssVal(el.getAttribute("style"),"width"),10),ah=parseInt(el.getAttribute("height")||cssVal(el.getAttribute("style"),"height"),10);
    if(aw>0){h=ah>0?ah:Math.round(h*aw/w);w=aw;}
    var maxW=624;if(w>maxW){h=Math.round(h*maxW/w);w=maxW;}
    var cx=Math.round(w*9525),cy=Math.round(h*9525),id=docPrId++;
    return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+id+'" name="Picture '+id+'" descr="'+escX(el.getAttribute("alt")||"")+'"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="'+id+'" name="'+name+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+rid+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  }
  function inline(node,f){
    var x="";
    node.childNodes.forEach(function(c){
      if(c.nodeType===3){var t=c.nodeValue.replace(/[\r\n\t ]+/g," ");x+=run(t,f);return;}
      if(c.nodeType!==1)return;
      var t=c.tagName.toLowerCase();
      if(t==="br"){x+="<w:r><w:br/></w:r>";return;}
      if(t==="img"){x+=imageRun(c);return;}
      if(/^(ul|ol|table|p|div|h[1-6]|pre|blockquote|hr)$/.test(t))return; /* handled by block walker */
      if(t==="a"){
        var href=c.getAttribute("href")||"";var inner=inline(c,Object.assign({},fmtFrom(c,f),{style:"Hyperlink"}));
        if(/^(https?:|mailto:)/i.test(href)){var id=addRel("http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink",href,true);x+='<w:hyperlink r:id="'+id+'" w:history="1">'+inner+"</w:hyperlink>";}
        else x+=inner;return;}
      x+=inline(c,fmtFrom(c,f));
    });
    return x;
  }
  function pPr(o){
    var x="";
    if(o.style)x+='<w:pStyle w:val="'+o.style+'"/>';
    if(o.keepNext)x+="<w:keepNext/>";
    if(o.num)x+='<w:numPr><w:ilvl w:val="'+o.num.lvl+'"/><w:numId w:val="'+o.num.id+'"/></w:numPr>';
    if(o.shade)x+='<w:shd w:val="clear" w:color="auto" w:fill="'+o.shade+'"/>';
    if(o.ind)x+='<w:ind w:left="'+o.ind+'"/>';
    if(o.jc)x+='<w:jc w:val="'+o.jc+'"/>';
    return x?"<w:pPr>"+x+"</w:pPr>":"";
  }
  function align(el){var a=(cssVal(el.getAttribute("style"),"text-align")||el.getAttribute("align")||"").toLowerCase();return a==="center"?"center":a==="right"?"right":a==="justify"?"both":"";}
  function para(el,o,f){
    o=o||{};if(!o.jc)o.jc=align(el);
    var runs=inline(el,fmtFrom(el,f||{}));
    return "<w:p>"+pPr(o)+runs+"</w:p>";
  }
  function newNum(ordered){var id=numDefs.length+1;numDefs.push({id:id,ordered:ordered});return id;}
  function lst(el,lvl,numId,out){
    var ordered=el.tagName.toLowerCase()==="ol";
    if(lvl===0||numId==null)numId=newNum(ordered);
    var useId=numId;
    if(lvl>0){useId=newNum(ordered);} /* each nested list restarts its own numbering */
    Array.prototype.forEach.call(el.children,function(li){
      if(li.tagName.toLowerCase()!=="li")return;
      var holder=doc.createElement("div"),subs=[];
      li.childNodes.forEach(function(c){if(c.nodeType===1&&/^(ul|ol)$/i.test(c.tagName))subs.push(c);else holder.appendChild(c.cloneNode(true));});
      var inlineXml=inline(holder,fmtFrom(li,{}));
      out.push("<w:p>"+pPr({style:"ListParagraph",num:{lvl:Math.min(lvl,8),id:useId},jc:align(li)})+inlineXml+"</w:p>");
      subs.forEach(function(s){lst(s,lvl+1,null,out);});
    });
  }
  function table(el){
    var rows=el.querySelectorAll("tr"),xml='<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="5000" w:type="pct"/><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:left w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:right w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="999999"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="999999"/></w:tblBorders><w:tblLayout w:type="autofit"/></w:tblPr>';
    var maxCols=0;rows.forEach(function(tr){var n=0;tr.querySelectorAll(":scope > th, :scope > td").forEach(function(c){n+=parseInt(c.getAttribute("colspan")||"1",10)||1;});if(n>maxCols)maxCols=n;});
    if(!maxCols)return "";
    var gw=Math.floor(9000/maxCols);xml+="<w:tblGrid>"+new Array(maxCols+1).join('<w:gridCol w:w="'+gw+'"/>')+"</w:tblGrid>";
    rows.forEach(function(tr){
      xml+="<w:tr>";
      tr.querySelectorAll(":scope > th, :scope > td").forEach(function(c){
        var isH=c.tagName.toLowerCase()==="th",span=parseInt(c.getAttribute("colspan")||"1",10)||1,bg=colorHex(cssVal(c.getAttribute("style"),"background-color")||c.getAttribute("bgcolor"));
        xml+='<w:tc><w:tcPr><w:tcW w:w="'+gw*span+'" w:type="dxa"/>'+(span>1?'<w:gridSpan w:val="'+span+'"/>':"")+(isH&&!bg?'<w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/>':bg?'<w:shd w:val="clear" w:color="auto" w:fill="'+bg+'"/>':"")+"</w:tcPr>";
        var inner=blocks(c,0,isH?{b:1}:{},align(c));if(!inner)inner="<w:p/>";xml+=inner+"</w:tc>";
      });
      xml+="</w:tr>";
    });
    return xml+"</w:tbl><w:p/>";
  }
  function blocks(parent,quote,f,cellJc){
    var out=[],buf=null;
    function flush(){if(buf){var xml=inline(buf,f||{});if(xml.replace(/<w:r>(<w:rPr>.*?<\/w:rPr>)?<w:t[^>]*>\s*<\/w:t><\/w:r>/g,"").trim())out.push("<w:p>"+pPr({ind:quote?quote*540:0,jc:cellJc||""})+xml+"</w:p>");buf=null;}}
    parent.childNodes.forEach(function(c){
      if(c.nodeType===3){if(!c.nodeValue.trim()&&!buf)return;if(!buf)buf=doc.createElement("span");buf.appendChild(c.cloneNode(true));return;}
      if(c.nodeType!==1)return;
      var t=c.tagName.toLowerCase();
      if(/^h[1-6]$/.test(t)){flush();out.push(para(c,{style:"Heading"+t[1],keepNext:1,ind:quote?quote*540:0},f));return;}
      if(t==="p"){flush();out.push(para(c,{ind:quote?quote*540:0},f));return;}
      if(t==="ul"||t==="ol"){flush();lst(c,0,null,out);return;}
      if(t==="table"){flush();out.push(table(c));return;}
      if(t==="blockquote"){flush();out.push(blocks(c,(quote||0)+1,f));return;}
      if(t==="pre"){flush();c.textContent.replace(/\n$/,"").split("\n").forEach(function(line){out.push("<w:p>"+pPr({style:"CodeBlock"})+run(line,{font:"Consolas"})+"</w:p>");});return;}
      if(t==="hr"){flush();out.push('<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="999999"/></w:pBdr></w:pPr></w:p>');return;}
      if(t==="div"||t==="section"||t==="article"||t==="header"||t==="footer"||t==="main"||t==="figure"||t==="center"||t==="body"){
        var hasBlock=c.querySelector("p,h1,h2,h3,h4,h5,h6,ul,ol,table,pre,blockquote,hr,div");
        if(hasBlock){flush();out.push(blocks(c,quote,fmtFrom(c,f||{})));return;}
        flush();out.push(para(c,{ind:quote?quote*540:0,jc:align(c)},f));return;}
      if(t==="br"){if(!buf)buf=doc.createElement("span");buf.appendChild(c.cloneNode(true));return;}
      if(!buf)buf=doc.createElement("span");buf.appendChild(c.cloneNode(true));
    });
    flush();return out.join("");
  }
  /* header and footer bands: [{jc:"left|center|right|both", runs:[{t,b,i,u,color,sz,font}]}]; {PAGE} and {NUMPAGES} become real fields */
  function hfXml(paras,tag){
    var x='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:'+tag+" "+NS0+">";
    (paras&&paras.length?paras:[{runs:[]}]).forEach(function(p){
      x+="<w:p><w:pPr>"+(p.jc&&p.jc!=="left"?'<w:jc w:val="'+(/^(center|right|both)$/.test(p.jc)?p.jc:"left")+'"/>':"")+"</w:pPr>";
      (p.runs||[]).forEach(function(r){
        var f={b:r.b,i:r.i,u:r.u,color:r.color&&/^[0-9A-Fa-f]{6}$/.test(r.color)?r.color.toUpperCase():"",sz:+r.sz>0?Math.round(r.sz):0,font:r.font||""},rp=rPr(f);
        String(r.t==null?"":r.t).split(/(\{PAGE\}|\{NUMPAGES\}|\t)/).forEach(function(part){
          if(!part)return;
          if(part==="{PAGE}"||part==="{NUMPAGES}")x+='<w:fldSimple w:instr=" '+part.slice(1,-1)+' ">'+"<w:r>"+rp+"<w:t>1</w:t></w:r></w:fldSimple>";
          else if(part==="\t")x+="<w:r>"+rp+"<w:tab/></w:r>";
          else x+="<w:r>"+rp+'<w:t xml:space="preserve">'+escX(part)+"</w:t></w:r>";
        });
      });
      x+="</w:p>";
    });
    return x+"</w:"+tag+">";
  }
  var NS0='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  function hasHf(a){return a&&a.some(function(p){return (p.runs||[]).some(function(r){return String(r.t||"").trim();});});}
  var hdrRid="",ftrRid="",hdrXml="",ftrXml="";
  if(hasHf(opts.header)){hdrXml=hfXml(opts.header,"hdr");hdrRid=addRel("http://schemas.openxmlformats.org/officeDocument/2006/relationships/header","header1.xml");}
  if(hasHf(opts.footer)){ftrXml=hfXml(opts.footer,"ftr");ftrRid=addRel("http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer","footer1.xml");}
  var bodyXml=blocks(doc.body,0,{});
  if(!bodyXml)bodyXml="<w:p/>";
  var pg=opts.page==="letter"?{w:12240,h:15840}:{w:11906,h:16838};
  var NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  var documentXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document '+NS+"><w:body>"+bodyXml+'<w:sectPr>'+(hdrRid?'<w:headerReference w:type="default" r:id="'+hdrRid+'"/>':"")+(ftrRid?'<w:footerReference w:type="default" r:id="'+ftrRid+'"/>':"")+'<w:pgSz w:w="'+pg.w+'" w:h="'+pg.h+'"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>';
  function headStyle(n,sz,color){return '<w:style w:type="paragraph" w:styleId="Heading'+n+'"><w:name w:val="heading '+n+'"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="9"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="'+(n<3?320:200)+'" w:after="100"/><w:outlineLvl w:val="'+(n-1)+'"/></w:pPr><w:rPr><w:b/><w:color w:val="'+color+'"/><w:sz w:val="'+sz+'"/><w:szCs w:val="'+sz+'"/></w:rPr></w:style>';}
  var styles='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="259" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>'
   +'<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>'
   +headStyle(1,40,"1F3864")+headStyle(2,32,"2F5496")+headStyle(3,28,"2F5496")+headStyle(4,24,"2F5496")+headStyle(5,22,"2F5496")+headStyle(6,22,"595959")
   +'<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="60"/><w:ind w:left="720"/></w:pPr></w:style>'
   +'<w:style w:type="paragraph" w:styleId="CodeBlock"><w:name w:val="Code Block"/><w:basedOn w:val="Normal"/><w:pPr><w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/><w:spacing w:after="0"/></w:pPr><w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/><w:sz w:val="20"/></w:rPr></w:style>'
   +'<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style>'
   +'<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>'
   +'<w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:basedOn w:val="TableNormal"/><w:tblPr><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>';
  var numbering='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">';
  function absNum(id,ordered){
    var x='<w:abstractNum w:abstractNumId="'+id+'"><w:multiLevelType w:val="hybridMultilevel"/>';
    var bullets=["•","o","▪"],fmts=["decimal","lowerLetter","lowerRoman"];
    for(var l=0;l<9;l++){
      x+='<w:lvl w:ilvl="'+l+'"><w:start w:val="1"/><w:numFmt w:val="'+(ordered?fmts[l%3]:"bullet")+'"/><w:lvlText w:val="'+(ordered?"%"+(l+1)+".":bullets[l%3])+'"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="'+(720+l*360)+'" w:hanging="360"/></w:pPr>'+(ordered?"":'<w:rPr><w:rFonts w:ascii="Symbol" w:hAnsi="Symbol" w:hint="default"/></w:rPr>')+"</w:lvl>";
    }
    return x+"</w:abstractNum>";
  }
  numbering+=absNum(0,false)+absNum(1,true);
  numDefs.forEach(function(n){numbering+='<w:num w:numId="'+n.id+'"><w:abstractNumId w:val="'+(n.ordered?1:0)+'"/></w:num>';});
  numbering+="</w:numbering>";
  /* bullet glyph font: use plain bullet char, drop Symbol font so characters render everywhere */
  numbering=numbering.replace(/<w:rPr><w:rFonts w:ascii="Symbol" w:hAnsi="Symbol" w:hint="default"\/><\/w:rPr>/g,"");
  var allRels='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>'+rels.join("")+"</Relationships>";
  var exts={};media.forEach(function(m){exts[m.ext]=m.mime;});
  var ct='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+Object.keys(exts).map(function(e){return '<Default Extension="'+e+'" ContentType="'+exts[e]+'"/>';}).join("")+'<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'+(hdrXml?'<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>':"")+(ftrXml?'<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>':"")+'</Types>';
  var zip=new JSZip();
  zip.file("[Content_Types].xml",ct);
  zip.file("_rels/.rels",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>');
  zip.file("docProps/core.xml",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>'+escX(opts.title||"Document")+'</dc:title><dc:creator>Stackpile</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">'+new Date().toISOString()+"</dcterms:created></cp:coreProperties>");
  zip.file("word/document.xml",documentXml);zip.file("word/styles.xml",styles);zip.file("word/numbering.xml",numbering);zip.file("word/_rels/document.xml.rels",allRels);
  if(hdrXml)zip.file("word/header1.xml",hdrXml);if(ftrXml)zip.file("word/footer1.xml",ftrXml);
  media.forEach(function(m){zip.file("word/media/"+m.name,m.bytes);});
  return zip.generateAsync({type:"blob",mimeType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",compression:"DEFLATE"});
}
OFFICE.htmlToDocx=htmlToDocx;

/* ---- DOCX import, second pass. Mammoth drops alignment, colours, highlights, font sizes and headers/footers, so
   the original XML is read again and its direct formatting is laid onto the Mammoth HTML. Paragraphs are paired by
   order and by matching text, so a block that does not match is left alone and text is never rewritten. */
var WNS="http://schemas.openxmlformats.org/wordprocessingml/2006/main";
var HL_HEX={yellow:"FFFF00",green:"00FF00",cyan:"00FFFF",magenta:"FF00FF",blue:"0000FF",red:"FF0000",darkBlue:"000080",darkCyan:"008080",darkGreen:"008000",darkMagenta:"800080",darkRed:"800000",darkYellow:"808000",darkGray:"808080",lightGray:"C0C0C0",black:"000000",white:"FFFFFF"};
function wKids(n,name){var o=[];if(!n)return o;for(var c=n.firstChild;c;c=c.nextSibling)if(c.nodeType===1&&c.localName===name&&c.namespaceURI===WNS)o.push(c);return o;}
function wKid(n,name){return wKids(n,name)[0]||null;}
function wAttr(n,name){if(!n)return "";var v=n.getAttributeNS(WNS,name);if(v==null||v==="")v=n.getAttribute("w:"+name);return v==null?"":v;}
function wOn(n){if(!n)return false;var v=wAttr(n,"val");return !(v==="0"||v==="false"||v==="off");}
function parseRpr(rp){
  var o={};if(!rp)return o;
  var c=wKid(rp,"color");if(c){var cv=wAttr(c,"val");if(/^[0-9A-Fa-f]{6}$/.test(cv))o.color=cv.toUpperCase();}
  var h=wKid(rp,"highlight");if(h){var hv=wAttr(h,"val");if(HL_HEX[hv])o.hl=HL_HEX[hv];}
  if(!o.hl){var sd=wKid(rp,"shd");if(sd){var fv=wAttr(sd,"fill");if(/^[0-9A-Fa-f]{6}$/.test(fv)&&fv.toUpperCase()!=="FFFFFF")o.hl=fv.toUpperCase();}}
  var sz=wKid(rp,"sz");if(sz){var n=parseInt(wAttr(sz,"val"),10);if(n>0)o.sz=n;}
  var rf=wKid(rp,"rFonts");if(rf){var ff=wAttr(rf,"ascii")||wAttr(rf,"hAnsi");if(ff)o.font=ff;}
  var b=wKid(rp,"b");if(b&&wOn(b))o.b=1;var i=wKid(rp,"i");if(i&&wOn(i))o.i=1;
  var u=wKid(rp,"u");if(u&&wAttr(u,"val")!=="none")o.u=1;
  return o;
}
function jcName(v){return v==="center"?"center":v==="right"||v==="end"?"right":v==="both"||v==="distribute"?"both":"";}
/* flatten a paragraph into text items in order; tokens=true turns PAGE and NUMPAGES fields into {PAGE} markers */
function paraItems(p,tokens){
  var items=[],stack=[];
  function addText(t,rpr){
    if(!t)return;
    if(stack.length&&stack[stack.length-1].skip&&stack[stack.length-1].res)return;
    items.push({t:t,rpr:rpr});
  }
  function runLeaf(r){
    var rpr=parseRpr(wKid(r,"rPr"));
    for(var c=r.firstChild;c;c=c.nextSibling){
      if(c.nodeType!==1||c.namespaceURI!==WNS)continue;
      var n=c.localName;
      if(n==="t")addText(c.textContent,rpr);
      else if(n==="tab")addText("\t",rpr);
      else if(n==="noBreakHyphen")addText("-",rpr);
      else if(n==="fldChar"){
        var ty=wAttr(c,"fldCharType");
        if(ty==="begin")stack.push({instr:"",res:false,skip:false});
        else if(ty==="separate"&&stack.length){var top=stack[stack.length-1];top.res=true;var m=/^\s*(PAGE|NUMPAGES)\b/i.exec(top.instr);if(tokens&&m){top.skip=true;items.push({t:"{"+m[1].toUpperCase()+"}",rpr:rpr});}}
        else if(ty==="end")stack.pop();
      }
      else if(n==="instrText"){if(stack.length&&!stack[stack.length-1].res)stack[stack.length-1].instr+=c.textContent;}
    }
  }
  function walk(n){
    for(var c=n.firstChild;c;c=c.nextSibling){
      if(c.nodeType!==1||c.namespaceURI!==WNS)continue;
      var nm=c.localName;
      if(nm==="r")runLeaf(c);
      else if(nm==="hyperlink"||nm==="ins"||nm==="smartTag"||nm==="sdt"||nm==="sdtContent"||nm==="customXml")walk(c);
      else if(nm==="fldSimple"){
        var m=/^\s*(PAGE|NUMPAGES)\b/i.exec(wAttr(c,"instr")),r0=wKid(c,"r");
        if(tokens&&m)items.push({t:"{"+m[1].toUpperCase()+"}",rpr:parseRpr(r0&&wKid(r0,"rPr"))});else walk(c);
      }
    }
  }
  walk(p);return items;
}
function readStyles(xml){
  var map={},defSz=22,defFont="";
  if(!xml)return {map:map,defSz:defSz,defFont:defFont};
  var d=new DOMParser().parseFromString(xml,"application/xml");
  var dd=d.getElementsByTagNameNS(WNS,"docDefaults")[0];
  if(dd){var rp=wKid(wKid(dd,"rPrDefault"),"rPr");if(rp){var o=parseRpr(rp);if(o.sz)defSz=o.sz;if(o.font)defFont=o.font;}}
  Array.prototype.forEach.call(d.getElementsByTagNameNS(WNS,"style"),function(st){
    var id=wAttr(st,"styleId"),ppr=wKid(st,"pPr"),bo=wKid(st,"basedOn"),jc=ppr&&wKid(ppr,"jc");
    map[id]={jc:jc?jcName(wAttr(jc,"val")):null,based:bo?wAttr(bo,"val"):""};
    if(wAttr(st,"type")==="paragraph"&&wAttr(st,"default")==="1"){var o2=parseRpr(wKid(st,"rPr"));if(o2.sz)defSz=o2.sz;if(o2.font)defFont=o2.font;}
  });
  return {map:map,defSz:defSz,defFont:defFont};
}
function paraJc(p,styles){
  var ppr=wKid(p,"pPr");if(!ppr)return "";
  var jc=wKid(ppr,"jc");if(jc)return jcName(wAttr(jc,"val"));
  var ps=wKid(ppr,"pStyle"),id=ps?wAttr(ps,"val"):"",n=0;
  while(id&&styles.map[id]&&n++<8){if(styles.map[id].jc!==null)return styles.map[id].jc;id=styles.map[id].based;}
  return "";
}
function hfModel(xml,styles){
  var d=new DOMParser().parseFromString(xml,"application/xml"),out=[];
  Array.prototype.forEach.call(d.getElementsByTagNameNS(WNS,"p"),function(p){
    var runs=[];paraItems(p,true).forEach(function(it){
      var r={t:it.t};var rp=it.rpr;if(rp.b)r.b=1;if(rp.i)r.i=1;if(rp.u)r.u=1;if(rp.color)r.color=rp.color;if(rp.sz&&rp.sz!==styles.defSz)r.sz=rp.sz;if(rp.font&&rp.font!==styles.defFont)r.font=rp.font;
      var l=runs[runs.length-1];
      if(l&&["b","i","u","color","sz","font"].every(function(k){return l[k]===r[k];}))l.t+=r.t;else runs.push(r);
    });
    out.push({jc:paraJc(p,styles)||"left",runs:runs});
  });
  while(out.length&&!out[out.length-1].runs.some(function(r){return r.t.trim();}))out.pop();
  while(out.length&&!out[0].runs.some(function(r){return r.t.trim();}))out.shift();
  return out.length?out:null;
}
function enhanceDocx(z,html){
  var res={html:html,header:null,footer:null},get=function(n){var f=z.file(n);return f?f.async("string"):Promise.resolve("");};
  return Promise.all([get("word/document.xml"),get("word/styles.xml"),get("word/_rels/document.xml.rels")]).then(function(parts){
    var docXml=parts[0];if(!docXml)return res;
    var styles=readStyles(parts[1]),rels={};
    if(parts[2]){Array.prototype.forEach.call(new DOMParser().parseFromString(parts[2],"application/xml").getElementsByTagName("Relationship"),function(r){rels[r.getAttribute("Id")]=r.getAttribute("Target");});}
    var xd=new DOMParser().parseFromString(docXml,"application/xml");
    var body=xd.getElementsByTagNameNS(WNS,"body")[0];
    if(body){
      var D=[];
      Array.prototype.forEach.call(body.getElementsByTagNameNS(WNS,"p"),function(p){
        var items=paraItems(p,false),text="",segs=[];
        items.forEach(function(it){
          var st=[];if(it.rpr.color)st.push("color:#"+it.rpr.color);if(it.rpr.hl)st.push("background-color:#"+it.rpr.hl);
          if(it.rpr.sz&&it.rpr.sz!==styles.defSz)st.push("font-size:"+(it.rpr.sz/2)+"pt");
          if(it.rpr.font&&it.rpr.font!==styles.defFont)st.push("font-family:"+(/^[\w -]+$/.test(it.rpr.font)?it.rpr.font:"'"+it.rpr.font.replace(/['"]/g,"")+"'"));
          var sx=st.join(";"),a=text.length;text+=it.t;
          if(sx){var l=segs[segs.length-1];if(l&&l.sx===sx&&l.b===a)l.b=text.length;else segs.push({a:a,b:text.length,sx:sx});}
        });
        if(!text.trim())return;
        D.push({text:text,norm:text.replace(/\s+/g,""),jc:paraJc(p,styles),segs:segs});
      });
      var hd=new DOMParser().parseFromString("<body>"+html+"</body>","text/html");
      var H=htmlBlocks(hd.body),di=0,changed=false;
      H.forEach(function(el){
        var nodes=textNodesOf(el),txt=nodes.map(function(n){return n.nodeValue;}).join(""),norm=txt.replace(/\s+/g,"");
        if(!norm)return;
        for(var k=di;k<Math.min(D.length,di+40);k++){
          var d=D[k],exact=d.text===txt,loose=!exact&&(d.norm===norm||(norm.length>8&&d.norm.length>8&&(d.norm.indexOf(norm)===0||norm.indexOf(d.norm)===0)));
          if(!exact&&!loose)continue;
          if(d.jc&&!/text-align/i.test(el.getAttribute("style")||"")){el.setAttribute("style",((el.getAttribute("style")||"")+";text-align:"+(d.jc==="both"?"justify":d.jc)).replace(/^;/,""));changed=true;}
          if(exact)d.segs.slice().reverse().forEach(function(sg){if(wrapRange(hd,el,sg.a,sg.b,sg.sx))changed=true;});
          di=k+1;return;
        }
      });
      if(changed)res.html=hd.body.innerHTML;
      /* header and footer: the section's default reference, else the first part found */
      var secs=body.getElementsByTagNameNS(WNS,"sectPr"),sect=secs.length?secs[secs.length-1]:null;
      function pick(kind){
        var refs=sect?wKids(sect,kind+"Reference"):[],t=null;
        refs.forEach(function(r){if(!t||wAttr(r,"type")==="default")t=r;});
        var rid=t&&(t.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id")||t.getAttribute("r:id")),target=rid&&rels[rid];
        if(target)return "word/"+String(target).replace(/^\/?(word\/)?/,"");
        var names=Object.keys(z.files).filter(function(n){return new RegExp("^word/"+kind+"\\d*\\.xml$").test(n);}).sort();
        return names[0]||"";
      }
      var hn=pick("header"),fn=pick("footer");
      return Promise.all([hn?get(hn):"",fn?get(fn):""]).then(function(hf){
        if(hf[0])res.header=hfModel(hf[0],styles);if(hf[1])res.footer=hfModel(hf[1],styles);return res;
      });
    }
    return res;
  });
}
function htmlBlocks(root){
  var out=[];
  (function walk(el){
    Array.prototype.forEach.call(el.children,function(c){
      var t=c.tagName.toLowerCase();
      if(/^(p|h[1-6]|li|blockquote|td|th|pre|div)$/.test(t)){if(hasOwnInline(c))out.push(c);walk(c);}
      else if(/^(ul|ol|table|thead|tbody|tfoot|tr)$/.test(t))walk(c);
    });
  })(root);
  return out;
}
var BLOCKISH=/^(p|h[1-6]|li|blockquote|td|th|pre|div|ul|ol|table|thead|tbody|tfoot|tr)$/;
function hasOwnInline(el){
  for(var c=el.firstChild;c;c=c.nextSibling){
    if(c.nodeType===3&&c.nodeValue.trim())return true;
    if(c.nodeType===1&&!BLOCKISH.test(c.tagName.toLowerCase())&&c.textContent.trim())return true;
  }
  return false;
}
function textNodesOf(el){
  var out=[];
  (function walk(n){for(var c=n.firstChild;c;c=c.nextSibling){if(c.nodeType===3)out.push(c);else if(c.nodeType===1&&!BLOCKISH.test(c.tagName.toLowerCase()))walk(c);}})(el);
  return out;
}
function wrapRange(hd,el,start,end,style){
  var nodes=textNodesOf(el),pos=0,did=false;
  nodes.forEach(function(n){
    var len=n.nodeValue.length,ns=pos,ne=pos+len;pos=ne;
    if(ne<=start||ns>=end||!len)return;
    var a=Math.max(start,ns)-ns,b=Math.min(end,ne)-ns,target=n;
    if(a>0)target=n.splitText(a);
    if(b-a<target.nodeValue.length)target.splitText(b-a);
    var sp=hd.createElement("span");sp.setAttribute("style",style);target.parentNode.insertBefore(sp,target);sp.appendChild(target);did=true;
  });
  return did;
}
function docxToHtml(arrayBuffer){
  return OFFICE.load("mammoth").then(function(){
    return root.mammoth.convertToHtml({arrayBuffer:arrayBuffer},{styleMap:["p[style-name='Title'] => h1.doc-title:fresh","p[style-name='Subtitle'] => p.doc-subtitle:fresh","p[style-name='Quote'] => blockquote:fresh","p[style-name='Intense Quote'] => blockquote:fresh","u => u","strike => s"],convertImage:root.mammoth.images.imgElement(function(img){
      return img.read("base64").then(function(d){return {src:"data:"+img.contentType+";base64,"+d};});})});
  }).then(function(r){
    var out={html:r.value,messages:r.messages,header:null,footer:null};
    if(!root.JSZip)return out;
    return root.JSZip.loadAsync(arrayBuffer).then(function(z){return enhanceDocx(z,r.value);}).then(function(e){out.html=e.html;out.header=e.header||null;out.footer=e.footer||null;return out;}).catch(function(){return out;});
  });
}
OFFICE.docxToHtml=docxToHtml;

/* ODT (OpenDocument text): headings, paragraphs, lists, simple tables */
function odtToHtml(arrayBuffer){
  var JSZip=OFFICE.needJSZip();
  return JSZip.loadAsync(arrayBuffer).then(function(z){
    var f=z.file("content.xml");if(!f)throw new Error("This does not look like an ODT file (content.xml is missing).");
    return f.async("string");
  }).then(function(xml){
    var d=new DOMParser().parseFromString(xml,"application/xml");
    var styleB={},styleI={};
    d.querySelectorAll("style\\:style, style").forEach(function(s){
      var name=s.getAttribute("style:name"),tp=s.getElementsByTagName("style:text-properties")[0];
      if(name&&tp){if(tp.getAttribute("fo:font-weight")==="bold")styleB[name]=1;if(tp.getAttribute("fo:font-style")==="italic")styleI[name]=1;}
    });
    function inl(n){
      var s="";
      n.childNodes.forEach(function(c){
        if(c.nodeType===3){s+=esc(c.nodeValue);return;}
        if(c.nodeType!==1)return;var t=c.nodeName;
        if(t==="text:s"){s+=new Array((parseInt(c.getAttribute("text:c")||"1",10))+1).join(" ");}
        else if(t==="text:tab"){s+="\t";}
        else if(t==="text:line-break"){s+="<br>";}
        else if(t==="text:span"){var sn=c.getAttribute("text:style-name"),x=inl(c);if(styleB[sn])x="<strong>"+x+"</strong>";if(styleI[sn])x="<em>"+x+"</em>";s+=x;}
        else if(t==="text:a"){var href=safeMdUrl(c.getAttribute("xlink:href")||"");s+=href?'<a href="'+esc(href)+'">'+inl(c)+"</a>":inl(c);}
        else s+=inl(c);
      });
      return s;
    }
    function blk(n){
      var out="";
      n.childNodes.forEach(function(c){
        if(c.nodeType!==1)return;var t=c.nodeName;
        if(t==="text:h"){var lv=Math.min(6,parseInt(c.getAttribute("text:outline-level")||"1",10)||1);out+="<h"+lv+">"+inl(c)+"</h"+lv+">";}
        else if(t==="text:p"){var x=inl(c);var sn=c.getAttribute("text:style-name");if(styleB[sn])x="<strong>"+x+"</strong>";out+="<p>"+x+"</p>";}
        else if(t==="text:list"){out+="<ul>"+Array.prototype.map.call(c.children,function(li){return "<li>"+blk(li).replace(/^<p>|<\/p>$/g,"")+"</li>";}).join("")+"</ul>";}
        else if(t==="table:table"){out+="<table>"+Array.prototype.map.call(c.getElementsByTagName("table:table-row"),function(tr){return "<tr>"+Array.prototype.map.call(tr.getElementsByTagName("table:table-cell"),function(td){return "<td>"+blk(td).replace(/<\/?p>/g,"")+"</td>";}).join("")+"</tr>";}).join("")+"</table>";}
        else if(t==="text:section"||t==="office:text"||t==="text:list-item"){out+=blk(c);}
      });
      return out;
    }
    var body=d.getElementsByTagName("office:text")[0];
    return body?blk(body):"";
  });
}
OFFICE.odtToHtml=odtToHtml;

/* ============================================================ Excel number formats */
/* A formatter for the common Excel format codes: General, 0 and 0.00, #,##0, percent, scientific, fractions,
   currency literals ("$", [$EUR-407]), negatives in sections, parentheses and [Red], dates and times (yyyy mm dd
   h:mm AM/PM, [h]:mm elapsed) and text (@). formatValue(v,code) returns {t:text,color:css|null} or null when the
   code does not apply (the caller then shows the plain value). Display only: raw values are never changed. */
var MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
var DAYS=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
var FMT_COLORS={black:"#000000",blue:"#1d4ed8",cyan:"#0891b2",green:"#15803d",magenta:"#c026d3",red:"#d11a1a",white:"#ffffff",yellow:"#ca8a04"};
var fmtCache={};
function splitSections(code){
  var out=[],cur="",i=0,q=false,b=false;
  for(;i<code.length;i++){
    var ch=code.charAt(i);
    if(q){cur+=ch;if(ch==='"')q=false;continue;}
    if(b){cur+=ch;if(ch==="]")b=false;continue;}
    if(ch==='"'){q=true;cur+=ch;continue;}
    if(ch==="["){b=true;cur+=ch;continue;}
    if(ch==="\\"){cur+=ch+(code.charAt(i+1)||"");i++;continue;}
    if(ch===";"){out.push(cur);cur="";continue;}
    cur+=ch;
  }
  out.push(cur);return out;
}
function parseSection(str){
  var toks=[],i=0,sec={toks:toks,color:null,cond:null,date:false,sci:false,text:false};
  function lit(s){var l=toks[toks.length-1];if(l&&l.k==="lit")l.s+=s;else toks.push({k:"lit",s:s});}
  while(i<str.length){
    var ch=str.charAt(i),m;
    if(ch==='"'){var j=str.indexOf('"',i+1);if(j<0)j=str.length;lit(str.slice(i+1,j));i=j+1;continue;}
    if(ch==="\\"){lit(str.charAt(i+1));i+=2;continue;}
    if(ch==="_"){lit(" ");i+=2;continue;}
    if(ch==="*"){i+=2;continue;}
    if(ch==="["){
      var e=str.indexOf("]",i);if(e<0)e=str.length;var inner=str.slice(i+1,e);i=e+1;
      if(/^(black|blue|cyan|green|magenta|red|white|yellow)$/i.test(inner)){sec.color=FMT_COLORS[inner.toLowerCase()];continue;}
      if(/^color\s*\d+$/i.test(inner)){sec.color=FMT_COLORS.blue;continue;}
      if((m=/^(<=|>=|<>|<|>|=)\s*(-?[\d.]+)$/.exec(inner))){sec.cond={op:m[1],n:parseFloat(m[2])};continue;}
      if(inner.charAt(0)==="$"){var cur=inner.slice(1).split("-")[0];if(cur)lit(cur);continue;}
      if(/^(h+|m+|s+)$/i.test(inner)){toks.push({k:"el",s:inner.toLowerCase().charAt(0),n:inner.length});sec.date=true;continue;}
      continue;
    }
    if(ch==="0"||ch==="#"||ch==="?"){toks.push({k:"ph",c:ch});i++;continue;}
    if(ch==="."){toks.push({k:"dot"});i++;continue;}
    if(ch===","){toks.push({k:"comma"});i++;continue;}
    if(ch==="%"){toks.push({k:"pct"});i++;continue;}
    if(ch==="@"){toks.push({k:"txt"});sec.text=true;i++;continue;}
    if(ch==="/"){toks.push({k:"slash"});i++;continue;}
    if((ch==="E"||ch==="e")&&(str.charAt(i+1)==="+"||str.charAt(i+1)==="-")){toks.push({k:"exp",plus:str.charAt(i+1)==="+"});sec.sci=true;i+=2;continue;}
    if(/^general/i.test(str.slice(i,i+7))){toks.push({k:"gen"});i+=7;continue;}
    if((m=/^(am\/pm|a\/p)/i.exec(str.slice(i,i+5)))){toks.push({k:"ampm",s:m[1]});sec.date=true;i+=m[1].length;continue;}
    if(/[dmyhsDMYHS]/.test(ch)){
      var lc=ch.toLowerCase(),n=1;while(str.charAt(i+n).toLowerCase()===lc)n++;
      toks.push({k:"d",s:lc,n:n});sec.date=true;i+=n;continue;
    }
    lit(ch);i++;
  }
  return sec;
}
function parseFormat(code){
  if(fmtCache[code])return fmtCache[code];
  var c=code==="m/d/yy"?"m/d/yyyy":code==="m/d/yy h:mm"?"m/d/yyyy h:mm":code; /* Excel builtin ids 14 and 22 show four digit years */
  var f={secs:splitSections(c).map(parseSection),code:code};
  fmtCache[code]=f;return f;
}
function roundTo(a,d){
  var r=Number(Math.round(Number(a+"e"+d))+"e-"+d);
  if(!isFinite(r))r=a;return r;
}
function fixedStr(a,d){ /* toFixed that survives exponent notation for large numbers */
  var r=roundTo(a,d);
  if(r>=1e21)return r.toLocaleString("fullwide",{useGrouping:false,maximumFractionDigits:0});
  return r.toFixed(d);
}
function serialParts(v,wantMs){
  var days=Math.floor(v),fr=v-days,ms=Math.round(fr*86400000);
  if(!wantMs){ms=Math.round(ms/1000)*1000;}
  if(ms>=86400000){days++;ms-=86400000;}
  var y,mo,d,dow;
  if(days===0){y=1900;mo=0;d=0;dow=6;}
  else if(days===60){y=1900;mo=1;d=29;dow=3;}
  else{
    var dt=new Date(days<60?Date.UTC(1899,11,31)+days*86400000:Date.UTC(1899,11,30)+days*86400000);
    y=dt.getUTCFullYear();mo=dt.getUTCMonth();d=dt.getUTCDate();dow=((days-1)%7+7)%7;
  }
  return {y:y,mo:mo,d:d,dow:dow,h:Math.floor(ms/3600000),mi:Math.floor(ms/60000)%60,s:Math.floor(ms/1000)%60,ms:ms%1000,total:v};
}
function pad2(n){return n<10?"0"+n:String(n);}
function renderDate(sec,v){
  if(v<0||v>=2958466)return "########";
  var toks=sec.toks,hasFs=false,ampm=null;
  toks.forEach(function(t,i){if(t.k==="ampm")ampm=t;if(t.k==="dot"&&toks[i+1]&&toks[i+1].k==="ph"&&toks[i-1]&&((toks[i-1].k==="d"&&toks[i-1].s==="s")||toks[i-1].k==="el"))hasFs=true;});
  var p=serialParts(v,hasFs),out="",dt=[];
  toks.forEach(function(t,i){if(t.k==="d"||t.k==="el")dt.push(i);});
  function isMin(i,t){
    if(t.k==="el")return t.s==="m";
    if(t.s!=="m"||t.n>2)return false;
    var pos=dt.indexOf(i),pv=pos>0?toks[dt[pos-1]]:null,nx=pos<dt.length-1?toks[dt[pos+1]]:null;
    return !!((pv&&pv.s==="h")||(nx&&nx.s==="s"));
  }
  var h12=p.h%12===0?12:p.h%12;
  for(var i=0;i<toks.length;i++){
    var t=toks[i];
    if(t.k==="lit")out+=t.s;
    else if(t.k==="el"){
      var tot=t.s==="h"?Math.floor(Math.round(v*86400)/3600):t.s==="m"?Math.floor(Math.round(v*86400)/60):Math.round(v*86400);
      out+=String(tot).length<t.n?("00000"+tot).slice(-t.n):String(tot);
    }
    else if(t.k==="ampm"){var am=p.h<12,txt=t.s.length>3?(am?"AM":"PM"):(am?"A":"P");out+=t.s===t.s.toLowerCase()?txt.toLowerCase():txt;}
    else if(t.k==="d"){
      if(t.s==="y")out+=t.n<=2?pad2(p.y%100):String(p.y);
      else if(t.s==="m"){
        if(isMin(i,t))out+=t.n>=2?pad2(p.mi):String(p.mi);
        else out+=t.n===1?String(p.mo+1):t.n===2?pad2(p.mo+1):t.n===3?MONTHS[p.mo].slice(0,3):t.n===4?MONTHS[p.mo]:MONTHS[p.mo].charAt(0);
      }
      else if(t.s==="d")out+=t.n===1?String(p.d):t.n===2?pad2(p.d):t.n===3?DAYS[p.dow].slice(0,3):DAYS[p.dow];
      else if(t.s==="h"){var hh=ampm?h12:p.h;out+=t.n>=2?pad2(hh):String(hh);}
      else if(t.s==="s")out+=t.n>=2?pad2(p.s):String(p.s);
    }
    else if(t.k==="dot"&&hasFs&&toks[i-1]&&(toks[i-1].s==="s")&&toks[i+1]&&toks[i+1].k==="ph"){
      var nd=0;while(toks[i+1+nd]&&toks[i+1+nd].k==="ph")nd++;
      out+="."+(("00"+p.ms).slice(-3)+"000").slice(0,nd);i+=nd;
    }
    else if(t.k==="dot")out+=".";else if(t.k==="comma")out+=",";else if(t.k==="slash")out+="/";else if(t.k==="pct")out+="%";
    else if(t.k==="ph")out+=t.c;
    else if(t.k==="gen")out+=OFFICE.showValue(v);
  }
  return out;
}
function renderNumber(sec,a,neg,sign){
  var toks=sec.toks.slice(),i;
  var pc=0;toks.forEach(function(t){if(t.k==="pct")pc++;});
  for(i=0;i<pc;i++)a*=100;
  if(toks.some(function(t){return t.k==="gen";})){
    return toks.map(function(t){return t.k==="gen"?OFFICE.showValue(a):t.k==="lit"?t.s:t.k==="pct"?"%":t.k==="dot"?".":t.k==="comma"?",":t.k==="slash"?"/":"";}).join("");
  }
  var phIdx=[];toks.forEach(function(t,k){if(t.k==="ph")phIdx.push(k);});
  var dot=-1;
  for(i=0;i<toks.length;i++){if(toks[i].k==="dot"&&((toks[i+1]&&toks[i+1].k==="ph")||(toks[i-1]&&toks[i-1].k==="ph"))){dot=i;break;}}
  var expI=-1;toks.forEach(function(t,k){if(t.k==="exp"&&expI<0)expI=k;});
  var limit=expI>=0?expI:toks.length;
  /* fraction */
  var sl=-1;for(i=0;i<limit;i++){if(toks[i].k==="slash"&&toks[i-1]&&toks[i-1].k==="ph"&&toks[i+1]&&toks[i+1].k==="ph"){sl=i;break;}}
  if(sl>=0)return renderFraction(toks,sl,a);
  var intPh=[],fracPh=[];
  phIdx.forEach(function(k){if(k>=limit)return;if(dot>=0&&k>dot)fracPh.push(k);else intPh.push(k);});
  /* commas: grouping between int placeholders, scaling after the last one */
  var grouping=false,lastInt=intPh.length?intPh[intPh.length-1]:-1,firstInt=intPh.length?intPh[0]:-1;
  for(i=0;i<limit;i++){
    if(toks[i].k!=="comma")continue;
    if(firstInt>=0&&i>firstInt&&i<lastInt){grouping=true;toks[i]={k:"skip"};}
    else if(lastInt>=0&&i>lastInt&&(dot<0||i<dot||(fracPh.length&&i>fracPh[fracPh.length-1]&&toks.slice(fracPh[fracPh.length-1]+1,i).every(function(x){return x.k==="comma"||x.k==="skip";})))){a/=1000;toks[i]={k:"skip"};}
    else if(lastInt>=0&&i<firstInt){toks[i]={k:"lit",s:","};}
  }
  var nf=fracPh.length,ip,fp="",exp=null;
  if(expI>=0){
    var ec=0;for(i=expI+1;i<toks.length;i++)if(toks[i].k==="ph")ec++;
    var e=a===0?0:Math.floor(Math.log10(a)),ic=intPh.length||1;
    if(ic>1)e=Math.floor(e/ic)*ic;
    var mant=a===0?0:a/Math.pow(10,e);
    var rs=fixedStr(mant,nf);
    if(parseFloat(rs)>=Math.pow(10,ic)){e+=ic>1?ic:1;mant=a/Math.pow(10,e);rs=fixedStr(mant,nf);}
    ip=rs.split(".")[0];fp=rs.split(".")[1]||"";
    var es=String(Math.abs(e));while(es.length<ec)es="0"+es;
    exp=(e<0?"-":expI>=0&&toks[expI].plus?"+":"")+es;
  }else{
    var s=fixedStr(a,nf);ip=s.split(".")[0];fp=s.split(".")[1]||"";
  }
  var hasZeroInt=intPh.some(function(k){return toks[k].c==="0";});
  if(ip==="0"&&!hasZeroInt&&intPh.length)ip="";
  if(!intPh.length&&ip==="0"&&nf>0)ip="";
  var out="",used=false;
  for(i=0;i<toks.length;i++){
    var t=toks[i];
    if(t.k==="lit")out+=t.s;
    else if(t.k==="pct")out+="%";
    else if(t.k==="skip"||t.k==="gen")continue;
    else if(t.k==="comma")out+=",";
    else if(t.k==="slash")out+="/";
    else if(t.k==="txt")out+="";
    else if(t.k==="dot"){if(i===dot)out+=".";else out+=".";}
    else if(t.k==="exp"){out+="E"+exp;}
    else if(t.k==="d"||t.k==="ampm"||t.k==="el")out+="";
    else if(t.k==="ph"){
      if(i>=limit){continue;} /* exponent digits already in exp */
      if(i===firstInt&&!used){
        used=true;
        /* integer region: right to left fill */
        var buf=[],pos=ip.length-1,k=0;
        for(var j=lastInt;j>=firstInt;j--){
          var u=toks[j];
          if(u.k==="ph"){
            if(pos>=0){if(grouping&&k>0&&k%3===0)buf.push(",");buf.push(ip.charAt(pos--));k++;}
            else if(u.c==="0"){if(grouping&&k>0&&k%3===0)buf.push(",");buf.push("0");k++;}
            else if(u.c==="?")buf.push(" ");
          }else if(u.k==="lit")buf.push(u.s.split("").reverse().join(""));
          else if(u.k==="pct")buf.push("%");
        }
        while(pos>=0){if(grouping&&k>0&&k%3===0)buf.push(",");buf.push(ip.charAt(pos--));k++;}
        out+=buf.reverse().join("");
        i=lastInt;
      }else if(fracPh.length&&i===fracPh[0]){
        var fi=0;
        for(var q=fracPh[0];q<=fracPh[fracPh.length-1];q++){
          var w=toks[q];
          if(w.k==="ph"){
            var dg=fp.charAt(fi),rest=fp.slice(fi);fi++;
            if(w.c==="0")out+=dg;
            else if(/^0*$/.test(rest))out+=w.c==="?"?" ":"";
            else out+=dg;
          }else if(w.k==="lit")out+=w.s;
          else if(w.k==="comma")out+=",";
        }
        i=fracPh[fracPh.length-1];
      }
    }
  }
  return out;
}
function renderFraction(toks,sl,a){
  var i,denN=0,numIdx=[],intIdx=[];
  for(i=sl+1;toks[i]&&toks[i].k==="ph";i++)denN++;
  var denEnd=i;
  for(i=sl-1;i>=0&&toks[i].k==="ph";i--)numIdx.unshift(i);
  var gap=i; /* token before numerator, a literal space means an integer part precedes */
  var whole=null;
  if(gap>=0&&toks[gap].k==="lit"&&/\s$/.test(toks[gap].s)){
    for(var j=gap-1;j>=0&&toks[j].k==="ph";j--)intIdx.unshift(j);
    if(intIdx.length)whole=Math.floor(a);
  }
  var f=whole!=null?a-whole:a,maxD=Math.pow(10,denN)-1,bn=0,bd=1,best=Infinity;
  for(var d=1;d<=maxD;d++){var n=Math.round(f*d),er=Math.abs(f-n/d);if(er<best-1e-12){best=er;bn=n;bd=d;if(er<1e-9)break;}}
  if(whole!=null&&bn===bd){whole++;bn=0;bd=1;}
  var numS=String(bn),denS=String(bd);
  var out="",k;
  var startTok=intIdx.length?intIdx[0]:numIdx[0];
  for(k=0;k<startTok;k++){var t0=toks[k];if(t0.k==="lit")out+=t0.s;}
  if(whole!=null){
    var ws=String(whole);
    if(bn===0&&whole===0&&false)ws="";
    out+=ws;
    if(gap>=0&&toks[gap].k==="lit")out+=toks[gap].s;
  }
  if(bn===0&&whole!=null){
    out+=new Array(numIdx.length+1+denN+1).join(" ");
  }else{
    out+=numS.length<numIdx.length?new Array(numIdx.length-numS.length+1).join(toks[numIdx[0]].c==="0"?"0":" ")+numS:numS;
    out+="/";
    out+=denS.length<denN?denS+new Array(denN-denS.length+1).join(toks[sl+1].c==="0"?"0":" "):denS;
  }
  for(k=denEnd;k<toks.length;k++){var t1=toks[k];if(t1.k==="lit")out+=t1.s;else if(t1.k==="pct")out+="%";}
  return out;
}
function condOk(c,v){return c.op==="<"?v<c.n:c.op===">"?v>c.n:c.op==="<="?v<=c.n:c.op===">="?v>=c.n:c.op==="="?v===c.n:v!==c.n;}
function formatValue(v,code){
  if(code==null||code===""||v==null||v===""||typeof v==="boolean"||(typeof v==="object"))return null;
  code=String(code);if(/^general$/i.test(code))return null;
  var f=parseFormat(code),secs=f.secs,n=secs.length,sec=null,neg=false,idx=0,i;
  if(typeof v==="string"){
    if(n>=4)sec=secs[3];else{for(i=0;i<n;i++)if(secs[i].text&&!secs[i].date){sec=secs[i];break;}}
    if(!sec||!sec.text)return null;
    return {t:sec.toks.map(function(t){return t.k==="lit"?t.s:t.k==="txt"?v:"";}).join(""),color:sec.color};
  }
  if(typeof v!=="number"||!isFinite(v))return null;
  var condMode=secs.some(function(s){return s.cond;});
  if(condMode){
    for(i=0;i<n;i++){if(secs[i].cond&&condOk(secs[i].cond,v)){sec=secs[i];idx=i;break;}}
    if(!sec){for(i=0;i<n;i++)if(!secs[i].cond){sec=secs[i];idx=i;break;}}
    if(!sec){sec=secs[n-1];idx=n-1;}
    neg=v<0&&(idx===0||!secs[idx].cond);
  }else if(n===1){sec=secs[0];neg=v<0;}
  else if(n===2){if(v<0){sec=secs[1];}else sec=secs[0];}
  else{if(v>0)sec=secs[0];else if(v<0)sec=secs[1];else sec=secs[2];}
  var a=Math.abs(v);
  if(sec.text&&!sec.date&&!sec.toks.some(function(t){return t.k==="ph"||t.k==="gen";}))return {t:sec.toks.map(function(t){return t.k==="lit"?t.s:t.k==="txt"?OFFICE.showValue(v):"";}).join(""),color:sec.color};
  var text;
  if(sec.date)text=(v<0)?"########":renderDate(sec,v);
  else text=(neg?"-":"")+renderNumber(sec,a);
  /* a second section with the number formatted by an empty section hides the value, as Excel does */
  return {t:text,color:sec.color};
}
function isDateFormat(code){
  if(!code||/^general$/i.test(code)||code==="@")return false;
  var f=parseFormat(String(code)),s=f.secs[0];return !!(s&&s.date);
}
function parseDateInput(s){
  var t=String(s).trim(),m,y,mo,d,serial,tm=0;
  var tp=/(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?)?$/i.exec(t);
  if(tp&&tp[1]){var hh=+tp[1];if(tp[4]){hh=hh%12+(/pm/i.test(tp[4])?12:0);}tm=(hh*3600+(+tp[2])*60+(tp[3]?+tp[3]:0))/86400;t=t.slice(0,tp.index).trim();}
  if((m=/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/.exec(t))){y=+m[1];mo=+m[2];d=+m[3];}
  else if((m=/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(t))){mo=+m[1];d=+m[2];y=+m[3];if(m[3].length===2)y+=y<30?2000:1900;}
  else if((m=/^(\d{1,2})[ -]([A-Za-z]{3,9})[ -,]*(\d{2,4})$/.exec(t))){d=+m[1];mo=MONTHS.map(function(x){return x.slice(0,3).toLowerCase();}).indexOf(m[2].slice(0,3).toLowerCase())+1;y=+m[3];if(m[3].length===2)y+=y<30?2000:1900;if(mo<1)return null;}
  else if(!t&&tm){return tm;}
  else return null;
  if(mo<1||mo>12||d<1||d>31)return null;
  var ms=Date.UTC(y,mo-1,d);var chk=new Date(ms);if(chk.getUTCMonth()!==mo-1)return null;
  serial=Math.round((ms-Date.UTC(1899,11,ms<Date.UTC(1900,2,1)?31:30))/86400000); /* the 1900 leap year quirk */
  return serial+tm;
}
OFFICE.formatValue=formatValue;OFFICE.isDateFormat=isDateFormat;OFFICE.parseDateInput=parseDateInput;

/* ============================================================ spreadsheets */
function sheetToRowsFmt(ws,keepFmt,date1904){
  var X=root.XLSX,fmt={};if(!ws||!ws["!ref"])return {rows:[[""]],fmt:fmt};
  var rng=X.utils.decode_range(ws["!ref"]),rows=[];
  var maxR=Math.min(rng.e.r,rng.s.r+200000),maxC=Math.min(rng.e.c,rng.s.c+500);
  for(var r=rng.s.r;r<=maxR;r++){
    var row=[];
    for(var c=rng.s.c;c<=maxC;c++){
      var cell=ws[X.utils.encode_cell({r:r,c:c})],v="";
      if(cell){
        var z=cell.z!=null?String(cell.z):"",isDt=keepFmt&&z&&OFFICE.isDateFormat(z);
        if(cell.f)v="="+cell.f;
        else if(cell.t==="d"){
          if(keepFmt&&cell.v instanceof Date){var dd=cell.v;v=Math.round((Date.UTC(dd.getFullYear(),dd.getMonth(),dd.getDate(),dd.getHours(),dd.getMinutes(),dd.getSeconds())-Date.UTC(1899,11,30))/864e5*86400)/86400;if(v<61&&v>=0)v-=1;z=z||"yyyy-mm-dd";}
          else v=cell.w||(cell.v instanceof Date?cell.v.toISOString().slice(0,10):String(cell.v));
        }
        else if(!keepFmt&&cell.t==="n"&&cell.w&&cell.z&&/[dmyhs]/i.test(String(cell.z).replace(/"[^"]*"/g,""))&&!/[0#]/.test(String(cell.z)))v=cell.w;
        else if(cell.v!=null){v=cell.v;if(date1904&&isDt&&typeof v==="number")v+=1462;}
        if(cell.t==="e")v=cell.w||"#ERR";
        if(keepFmt&&z&&!/^general$/i.test(z)&&(cell.t==="n"||cell.t==="d"||cell.f||(z==="@"&&cell.t==="s")))fmt["r"+(r-rng.s.r)+"c"+(c-rng.s.c)]=z;
      }
      row.push(v);
    }
    rows.push(row);
  }
  while(rows.length>1&&rows[rows.length-1].every(function(x){return x==="";}))rows.pop();
  if(!rows.length)rows=[[""]];
  return {rows:rows,fmt:fmt};
}
function sheetToRows(ws){return sheetToRowsFmt(ws,false,false).rows;}
/* Files written by openpyxl, pandas and some report tools store formulas with an empty cached value (<v></v>). SheetJS drops those cells, so the formulas vanish. Give them a placeholder value; the sheet engine recalculates from the formula anyway. */
function fixEmptyFormulaValues(buf){
  var u8=new Uint8Array(buf);if(!(u8[0]===0x50&&u8[1]===0x4B)||typeof root.JSZip==="undefined")return Promise.resolve(buf);
  return root.JSZip.loadAsync(buf).then(function(z){
    var names=Object.keys(z.files).filter(function(n){return /^xl\/worksheets\/[^\/]+\.xml$/.test(n);}),changed=false;
    return Promise.all(names.map(function(n){return z.file(n).async("string").then(function(x){
      var y=x.replace(/(<f[^>]*>[^<]*<\/f>|<f[^>]*\/>)\s*(?:<v\s*><\/v>|<v\s*\/>)/g,"$1<v>0</v>");
      if(y!==x){changed=true;z.file(n,y);}
    });})).then(function(){return changed?z.generateAsync({type:"arraybuffer"}):buf;});
  }).catch(function(){return buf;});
}
function readWorkbook(arrayBuffer,name){
  return OFFICE.load("xlsx").then(function(){return /\.(csv|tsv|txt)$/i.test(name||"")?arrayBuffer:fixEmptyFormulaValues(arrayBuffer);}).then(function(arrayBuffer){
    var X=root.XLSX,wb;
    var isText=/\.(csv|tsv|txt)$/i.test(name||"");
    if(isText){
      var txt=new TextDecoder("utf-8").decode(new Uint8Array(arrayBuffer));
      if(txt.charCodeAt(0)===0xFEFF)txt=txt.slice(1);
      wb=X.read(txt,{type:"string",raw:false,FS:/\.tsv$/i.test(name)?"\t":undefined});
    }else wb=X.read(arrayBuffer,{type:"array",cellFormula:true,cellDates:false,cellNF:true,cellText:true});
    var d1904=!!(wb.Workbook&&wb.Workbook.WBProps&&(wb.Workbook.WBProps.date1904===true||/^(1|true)$/i.test(String(wb.Workbook.WBProps.date1904))));
    var sheets=wb.SheetNames.map(function(n){var rf=sheetToRowsFmt(wb.Sheets[n],!isText,d1904);return {name:n,rows:rf.rows,fmt:rf.fmt};});
    if(isText){ /* csv values come back as typed numbers where unambiguous; keep strings otherwise */
      sheets.forEach(function(s){s.rows=s.rows.map(function(r){return r.map(function(v){return typeof v==="string"?OFFICE.fromInput(v):v;});});});
    }
    return {sheets:sheets};
  });
}
function evalSheets(sheets){
  var wbRaw={};sheets.forEach(function(s){wbRaw[s.name]=s.rows;});
  return new OFFICE.Calc(wbRaw);
}
function buildWorkbook(sheets){
  var X=root.XLSX,wb=X.utils.book_new(),calc=evalSheets(sheets);
  sheets.forEach(function(s,si){
    var ws={},maxC=0;
    s.rows.forEach(function(row,r){
      row.forEach(function(raw,c){
        if(raw===""||raw==null)return;
        var ref=X.utils.encode_cell({r:r,c:c}),cell;
        if(typeof raw==="string"&&raw.charAt(0)==="="&&raw.length>1){
          var v=calc.get(s.name,r,c);
          cell={f:raw.slice(1)};
          if(OFFICE.isErr(v)){cell.t="e";cell.v=({"#DIV/0!":7,"#VALUE!":15,"#REF!":23,"#NAME?":29,"#NUM!":36,"#N/A":42})[v.err]||15;}
          else if(typeof v==="number"){cell.t="n";cell.v=v;}
          else if(typeof v==="boolean"){cell.t="b";cell.v=v;}
          else{cell.t="s";cell.v=String(v==null?"":v);}
        }else if(typeof raw==="number")cell={t:"n",v:raw};
        else if(typeof raw==="boolean")cell={t:"b",v:raw};
        else cell={t:"s",v:String(raw)};
        var nf=s.fmt&&s.fmt["r"+r+"c"+c];if(nf&&(cell.t==="n"||(nf==="@"&&cell.t==="s")))cell.z=nf;
        ws[ref]=cell;if(c>maxC)maxC=c;
      });
      if(row.length-1>maxC)maxC=row.length-1;
    });
    ws["!ref"]=X.utils.encode_range({s:{r:0,c:0},e:{r:Math.max(0,s.rows.length-1),c:maxC}});
    var safe=String(s.name||"Sheet"+(si+1)).replace(/[\\\/?*\[\]:]/g,"_").slice(0,31)||"Sheet"+(si+1);
    X.utils.book_append_sheet(wb,ws,safe);
  });
  return wb;
}
/* mode "display": every cell with a number format becomes its formatted text. Default: only dates and times become text, numbers stay numbers. */
function computedRows(sheet,calc,mode){
  var fm=sheet.fmt||{};
  return sheet.rows.map(function(row,r){return row.map(function(raw,c){
    var v=(typeof raw==="string"&&raw.charAt(0)==="=")?calc.get(sheet.name,r,c):raw;if(OFFICE.isErr(v))return v.err;
    var f=fm["r"+r+"c"+c];
    if(f&&typeof v==="number"&&(mode==="display"||OFFICE.isDateFormat(f))){var x=OFFICE.formatValue(v,f);if(x)return x.t;}
    return v;});});
}
function writeWorkbook(sheets,format){
  return OFFICE.load("xlsx").then(function(){
    var X=root.XLSX,wb=buildWorkbook(sheets),type={xlsx:"xlsx",xlsm:"xlsx",xls:"biff8",ods:"ods",csv:"csv",tsv:"csv",html:"html",txt:"txt"}[format]||"xlsx";
    if(format==="csv"||format==="tsv"||format==="txt"){
      var first=wb.Sheets[wb.SheetNames[0]],out=X.utils.sheet_to_csv(first,{FS:format==="csv"?",":"\t",blankrows:true});
      return new Blob(["﻿"+out],{type:"text/csv;charset=utf-8"});
    }
    if(format==="html"){return new Blob([X.write(wb,{bookType:"html",type:"string"})],{type:"text/html"});}
    var data=X.write(wb,{bookType:type==="biff8"?"xls":type,type:"array"});
    var mime={xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",xls:"application/vnd.ms-excel",ods:"application/vnd.oasis.opendocument.spreadsheet"}[format]||"application/octet-stream";
    return new Blob([data],{type:mime});
  });
}
function sheetsToHtml(sheets,onlyFirst){
  var calc=evalSheets(sheets),out="";
  sheets.slice(0,onlyFirst?1:sheets.length).forEach(function(s){
    var rows=computedRows(s,calc,"display");if(sheets.length>1&&!onlyFirst)out+="<h2>"+esc(s.name)+"</h2>";
    out+="<table>"+rows.map(function(r,i){return "<tr>"+r.map(function(v){var t=i===0?"th":"td";return "<"+t+">"+esc(OFFICE.showValue(v))+"</"+t+">";}).join("")+"</tr>";}).join("")+"</table>";
  });
  return out;
}
function sheetsToJson(sheets){
  var calc=evalSheets(sheets),out={};
  sheets.forEach(function(s){
    var rows=computedRows(s,calc),head=(rows[0]||[]).map(function(h,i){return h===""||h==null?"column"+(i+1):String(h);});
    out[s.name]=rows.slice(1).map(function(r){var o={};head.forEach(function(h,i){var v=r[i];o[h]=v===undefined?"":v;});return o;});
  });
  return sheets.length===1?out[sheets[0].name]:out;
}
function jsonToSheets(text){
  var data=JSON.parse(text);
  function toRows(arr){
    if(!Array.isArray(arr))arr=[arr];
    if(arr.length&&arr.every(function(x){return Array.isArray(x);}))return arr.map(function(r){return r.map(function(v){return v==null?"":typeof v==="object"?JSON.stringify(v):v;});});
    var keys=[];arr.forEach(function(o){if(o&&typeof o==="object")Object.keys(o).forEach(function(k){if(keys.indexOf(k)<0)keys.push(k);});});
    if(!keys.length)return [["value"]].concat(arr.map(function(v){return [v];}));
    return [keys].concat(arr.map(function(o){return keys.map(function(k){var v=o&&o[k];return v==null?"":typeof v==="object"?JSON.stringify(v):v;});}));
  }
  if(Array.isArray(data))return [{name:"Sheet1",rows:toRows(data)}];
  if(data&&typeof data==="object"){
    var ks=Object.keys(data);
    if(ks.length&&ks.every(function(k){return Array.isArray(data[k]);}))return ks.map(function(k){return {name:k.slice(0,31),rows:toRows(data[k])};});
    return [{name:"Sheet1",rows:toRows([data])}];
  }
  throw new Error("JSON must be an array of objects, an array of arrays, or an object of arrays.");
}
function sheetsToMd(sheets){
  var calc=evalSheets(sheets),out="";
  sheets.forEach(function(s){
    var rows=computedRows(s,calc,"display").map(function(r){return r.map(function(v){return OFFICE.showValue(v).replace(/\|/g,"\\|").replace(/\n/g," ");});});
    var w=Math.max.apply(null,rows.map(function(r){return r.length;}).concat([1]));
    rows=rows.map(function(r){while(r.length<w)r.push("");return r;});
    if(sheets.length>1)out+="## "+s.name+"\n\n";
    out+="| "+rows[0].join(" | ")+" |\n| "+rows[0].map(function(){return "---";}).join(" | ")+" |\n"+rows.slice(1).map(function(r){return "| "+r.join(" | ")+" |";}).join("\n")+"\n\n";
  });
  return out.trim()+"\n";
}
function tablesToSheets(html){
  var d=new DOMParser().parseFromString("<body>"+html+"</body>","text/html"),sheets=[];
  d.querySelectorAll("table").forEach(function(t,i){
    var rows=[];t.querySelectorAll("tr").forEach(function(tr){var r=[];tr.querySelectorAll(":scope > th, :scope > td").forEach(function(c){var span=parseInt(c.getAttribute("colspan")||"1",10)||1;r.push(OFFICE.fromInput(c.textContent.replace(/\s+/g," ").trim()));for(var k=1;k<span;k++)r.push("");});rows.push(r);});
    if(rows.length)sheets.push({name:"Table "+(i+1),rows:rows});
  });
  return sheets;
}
OFFICE.readWorkbook=readWorkbook;OFFICE.writeWorkbook=writeWorkbook;OFFICE.sheetsToHtml=sheetsToHtml;OFFICE.sheetsToJson=sheetsToJson;
OFFICE.jsonToSheets=jsonToSheets;OFFICE.sheetsToMd=sheetsToMd;OFFICE.tablesToSheets=tablesToSheets;OFFICE.evalSheets=evalSheets;OFFICE.computedRows=computedRows;
OFFICE.sheetToRows=sheetToRows;OFFICE.sheetToRowsFmt=sheetToRowsFmt;

if(typeof module!=="undefined"&&module.exports)module.exports=OFFICE;
})(typeof window!=="undefined"?window:globalThis);
