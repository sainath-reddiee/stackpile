"use strict";
/* Slide model, PPTX reader and writer, Markdown/HTML to slides. Pure functions plus OFFICE.load("pptx") for export.
   Model: { slides:[{bg:"#ffffff", notes:"", items:[...]}], theme:{...} } on a 13.333 x 7.5 inch canvas.
   Item kinds:
     {t:"text", x,y,w,h, text:"line1\nline2", size, bold, italic, color, align, bullets, font}
     {t:"img",  x,y,w,h, src:"data:image/png;base64,..."}
     {t:"shape",shape:"rect"|"ellipse", x,y,w,h, fill, line} */
(function(root){
var OFFICE=root.OFFICE=root.OFFICE||{};
var W=13.333,H=7.5;
var THEMES={
  clean:{name:"Clean",bg:"#ffffff",fg:"#1f2937",accent:"#6d28d9",muted:"#6b7280",font:"Calibri"},
  dark:{name:"Midnight",bg:"#111827",fg:"#f9fafb",accent:"#fbbf24",muted:"#9ca3af",font:"Calibri"},
  warm:{name:"Cream",bg:"#faf1e2",fg:"#26190e",accent:"#e0457b",muted:"#6b5b48",font:"Georgia"},
  ocean:{name:"Ocean",bg:"#0b3954",fg:"#ffffff",accent:"#bfd7ea",muted:"#a9c5d8",font:"Calibri"}
};
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function hex(c,d){c=(c||"").trim();return /^#[0-9a-f]{6}$/i.test(c)?c:(d||"#000000");}

function textItem(o,th){return Object.assign({t:"text",x:.6,y:1.8,w:12.1,h:4.8,text:"",size:24,bold:false,italic:false,color:th.fg,align:"left",bullets:false,font:th.font},o);}
function newSlide(layout,th){
  th=th||THEMES.clean;
  var s={bg:th.bg,notes:"",items:[]};
  if(layout==="title"){
    s.items.push(textItem({x:1.2,y:2.3,w:10.9,h:1.8,text:"Presentation title",size:48,bold:true,align:"center"},th));
    s.items.push(textItem({x:1.2,y:4.3,w:10.9,h:1,text:"Subtitle or presenter",size:24,color:th.muted,align:"center"},th));
  }else if(layout==="section"){
    s.items.push(textItem({x:1,y:2.8,w:11.3,h:1.6,text:"Section title",size:44,bold:true,color:th.accent},th));
  }else if(layout==="two"){
    s.items.push(textItem({x:.6,y:.5,w:12.1,h:1.1,text:"Slide title",size:36,bold:true},th));
    s.items.push(textItem({x:.6,y:1.9,w:5.9,h:4.8,text:"Left point one\nLeft point two",size:22,bullets:true},th));
    s.items.push(textItem({x:6.8,y:1.9,w:5.9,h:4.8,text:"Right point one\nRight point two",size:22,bullets:true},th));
  }else if(layout==="blank"){
    /* nothing */
  }else{
    s.items.push(textItem({x:.6,y:.5,w:12.1,h:1.1,text:"Slide title",size:36,bold:true},th));
    s.items.push(textItem({x:.6,y:1.9,w:12.1,h:4.8,text:"First point\nSecond point\nThird point",size:24,bullets:true},th));
  }
  return s;
}
function applyTheme(model,key){
  var th=THEMES[key]||THEMES.clean;
  model.theme=key;
  model.slides.forEach(function(s){
    s.bg=th.bg;
    s.items.forEach(function(it){
      if(it.t!=="text")return;
      it.color=(it.size>=36&&it.bold&&it.align==="left"&&it.y<2&&false)?th.accent:th.fg;
      it.font=th.font;
    });
  });
  return model;
}
function titleOf(s,i){
  var best=null;
  (s.items||[]).forEach(function(it){if(it.t==="text"&&it.text.trim()&&(!best||it.size>best.size||(it.size===best.size&&it.y<best.y)))best=it;});
  return best?best.text.split("\n")[0].trim():"Slide "+((i||0)+1);
}

/* --------------------------------------------------------------- PPTX read */
var EMU=914400;
function attr(n,k){return n&&n.getAttribute?n.getAttribute(k):null;}
function kids(n,name){var out=[];if(!n)return out;Array.prototype.forEach.call(n.childNodes,function(c){if(c.nodeType===1&&c.nodeName===name)out.push(c);});return out;}
function first(n,name){return n&&n.getElementsByTagName(name)[0]||null;}
function mimeOf(p){var e=(p.split(".").pop()||"").toLowerCase();return {png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",gif:"image/gif",svg:"image/svg+xml",bmp:"image/bmp",webp:"image/webp"}[e]||"";}
function parseRels(xml){
  var d=new DOMParser().parseFromString(xml,"application/xml"),m={};
  Array.prototype.forEach.call(d.getElementsByTagName("Relationship"),function(r){m[r.getAttribute("Id")]={target:r.getAttribute("Target"),type:r.getAttribute("Type")};});
  return m;
}
function resolve(base,target){
  if(/^\//.test(target))return target.slice(1);
  var parts=base.split("/");parts.pop();
  target.split("/").forEach(function(p){if(p==="..")parts.pop();else if(p&&p!==".")parts.push(p);});
  return parts.join("/");
}
function readPptx(arrayBuffer){
  var JSZip=OFFICE.needJSZip(),zip,th=THEMES.clean,warnings=[];
  return JSZip.loadAsync(arrayBuffer).then(function(z){
    zip=z;var pf=zip.file("ppt/presentation.xml");
    if(!pf)throw new Error("This does not look like a .pptx file (ppt/presentation.xml is missing). Old .ppt files must be saved as .pptx first.");
    return Promise.all([pf.async("string"),zip.file("ppt/_rels/presentation.xml.rels").async("string")]);
  }).then(function(r){
    var pd=new DOMParser().parseFromString(r[0],"application/xml"),rels=parseRels(r[1]);
    var sz=first(pd,"p:sldSz"),cx=sz?+sz.getAttribute("cx"):12192000,cy=sz?+sz.getAttribute("cy"):6858000;
    var sc=W/(cx/EMU),inH=cy/EMU*sc;
    var ids=Array.prototype.map.call(pd.getElementsByTagName("p:sldId"),function(n){return n.getAttribute("r:id");});
    var paths=ids.map(function(id){return rels[id]?resolve("ppt/presentation.xml",rels[id].target):null;}).filter(Boolean);
    var model={slides:[],theme:"clean",warnings:warnings};
    var chain=Promise.resolve();
    paths.forEach(function(path,si){
      chain=chain.then(function(){
        var relPath=path.replace(/([^\/]+)$/,"_rels/$1.rels"),rf=zip.file(relPath);
        return Promise.all([zip.file(path).async("string"),rf?rf.async("string"):Promise.resolve("")]);
      }).then(function(pr){
        var d=new DOMParser().parseFromString(pr[0],"application/xml"),srels=pr[1]?parseRels(pr[1]):{};
        var slide={bg:"#ffffff",notes:"",items:[]},tree=first(d,"p:spTree"),jobs=[];
        var bg=first(first(d,"p:bg"),"a:srgbClr");if(bg)slide.bg="#"+bg.getAttribute("val");
        function xf(node){
          var x=first(node,"a:xfrm");if(!x)return null;var off=first(x,"a:off"),ext=first(x,"a:ext");if(!off||!ext)return null;
          return {x:+off.getAttribute("x")/EMU*sc,y:+off.getAttribute("y")/EMU*sc,w:+ext.getAttribute("cx")/EMU*sc,h:+ext.getAttribute("cy")/EMU*sc};
        }
        function walk(parent){
          Array.prototype.forEach.call(parent.childNodes,function(n){
            if(n.nodeType!==1)return;
            if(n.nodeName==="p:grpSp"){walk(n);return;}
            if(n.nodeName==="p:pic"){
              var blip=first(n,"a:blip"),rid=blip&&blip.getAttribute("r:embed"),box=xf(first(n,"p:spPr"))||{x:1,y:1,w:4,h:3};
              var rel=rid&&srels[rid];if(!rel)return;var mp=resolve(path,rel.target),f=zip.file(mp),mime=mimeOf(mp);
              if(!f||!mime){warnings.push("Slide "+(si+1)+": a picture in an unsupported format was skipped.");return;}
              var item=Object.assign({t:"img",src:""},box);slide.items.push(item);
              jobs.push(f.async("base64").then(function(b){item.src="data:"+mime+";base64,"+b;}));
              return;
            }
            if(n.nodeName==="p:graphicFrame"){
              var tblN=first(n,"a:tbl"),fx=first(n,"p:xfrm"),fo=fx&&first(fx,"a:off"),fe=fx&&first(fx,"a:ext");
              if(tblN){
                var trs=kids(tblN,"a:tr").map(function(tr){return kids(tr,"a:tc").map(function(tc){return Array.prototype.map.call(tc.getElementsByTagName("a:t"),function(t){return t.textContent;}).join(" ");}).join("   |   ");});
                var fbox=fo&&fe?{x:+fo.getAttribute("x")/EMU*sc,y:+fo.getAttribute("y")/EMU*sc,w:+fe.getAttribute("cx")/EMU*sc,h:+fe.getAttribute("cy")/EMU*sc}:{x:.6,y:1.8,w:W-1.2,h:3};
                slide.items.push(Object.assign({t:"text",text:trs.join("\n"),size:Math.round(14*sc*10)/10,bold:false,italic:false,color:"#1f2937",align:"left",bullets:false,font:"Calibri"},fbox));
                warnings.push("Slide "+(si+1)+": a table was converted to plain text rows.");
              }else warnings.push("Slide "+(si+1)+": a chart or embedded object was skipped.");
              return;
            }
            if(n.nodeName==="p:sp"){
              var sp=first(n,"p:spPr"),box2=xf(sp),ph=first(first(n,"p:nvPr"),"p:ph"),phType=ph?(ph.getAttribute("type")||"body"):"",tx=first(n,"p:txBody");
              var paras=tx?kids(tx,"a:p"):[],lines=[],size=0,bold=false,italic=false,color="",align="left",bullets=false;
              paras.forEach(function(p,pi){
                var t="";Array.prototype.forEach.call(p.childNodes,function(c){
                  if(c.nodeName==="a:r"){var tt=first(c,"a:t");t+=tt?tt.textContent:"";}
                  else if(c.nodeName==="a:br")t+="\n";else if(c.nodeName==="a:fld"){var ft=first(c,"a:t");t+=ft?ft.textContent:"";}
                });
                lines.push(t);
                var rp=first(p,"a:rPr")||first(p,"a:endParaRPr");
                if(!size&&rp&&rp.getAttribute("sz"))size=+rp.getAttribute("sz")/100;
                if(pi===0||!size){if(rp){if(rp.getAttribute("b")==="1")bold=true;if(rp.getAttribute("i")==="1")italic=true;var c1=first(first(rp,"a:solidFill"),"a:srgbClr");if(c1&&!color)color="#"+c1.getAttribute("val");}}
                var pp=first(p,"a:pPr");if(pp){if(pp.getAttribute("algn")==="ctr")align="center";else if(pp.getAttribute("algn")==="r")align="right";if(first(pp,"a:buChar")||first(pp,"a:buAutoNum"))bullets=true;}
              });
              var text=lines.join("\n").replace(/\n+$/,"");
              if(/^(sldNum|dt|ftr|hdr)$/.test(phType))return;
              if(text.trim()){
                var isTitle=/^(title|ctrTitle)$/.test(phType);
                if(!box2)box2=isTitle?{x:.6,y:.4,w:W-1.2,h:1.2}:phType==="subTitle"?{x:1.2,y:4.2,w:W-2.4,h:1.2}:{x:.6,y:1.8,w:W-1.2,h:inH-2.4};
                if(!size)size=isTitle?36:(phType==="subTitle"?24:20);
                if(isTitle)bold=bold||true;
                if(phType==="body"&&!bullets&&lines.length>1)bullets=true;
                slide.items.push(Object.assign({t:"text",text:text,size:Math.round(size*sc*10)/10,bold:bold,italic:italic,color:color||"#1f2937",align:isTitle&&phType==="ctrTitle"?"center":align,bullets:bullets,font:"Calibri"},box2));
              }else if(box2&&sp){
                var fill=first(first(sp,"a:solidFill"),"a:srgbClr"),geom=first(sp,"a:prstGeom");
                if(fill)slide.items.push(Object.assign({t:"shape",shape:geom&&/ellipse/.test(geom.getAttribute("prst"))?"ellipse":"rect",fill:"#"+fill.getAttribute("val"),line:""},box2));
              }
            }
          });
        }
        if(tree)walk(tree);
        var nrel=Object.keys(srels).filter(function(k){return /notesSlide$/.test(srels[k].type);})[0],notesJob=Promise.resolve();
        if(nrel){var np=resolve(path,srels[nrel].target),nf=zip.file(np);
          if(nf)notesJob=nf.async("string").then(function(x){
            var nd=new DOMParser().parseFromString(x,"application/xml"),out=[];
            Array.prototype.forEach.call(nd.getElementsByTagName("p:sp"),function(sp){
              var ph=first(first(sp,"p:nvPr"),"p:ph");if(!ph||ph.getAttribute("type")!=="body")return;
              kids(first(sp,"p:txBody"),"a:p").forEach(function(p){var t="";Array.prototype.forEach.call(p.getElementsByTagName("a:t"),function(tt){t+=tt.textContent;});out.push(t);});
            });slide.notes=out.join("\n").trim();});}
        return Promise.all(jobs.concat([notesJob])).then(function(){model.slides.push(slide);});
      });
    });
    return chain.then(function(){
      if(!model.slides.length)throw new Error("No slides were found in this file.");
      var bgDark=model.slides[0].bg&&/^#[0-4]/.test(model.slides[0].bg);model.theme=bgDark?"dark":"clean";
      return model;
    });
  });
}

/* -------------------------------------------------------------- PPTX write */
function writePptx(model,title){
  return OFFICE.load("pptx").then(function(){
    var p=new root.PptxGenJS();p.layout="LAYOUT_WIDE";p.title=title||"Presentation";p.author="Stackpile";
    model.slides.forEach(function(s){
      var sl=p.addSlide();sl.background={color:hex(s.bg,"#ffffff").slice(1)};
      s.items.forEach(function(it){
        var pos={x:it.x,y:it.y,w:Math.max(.1,it.w),h:Math.max(.1,it.h)};
        if(it.t==="text"){
          var base={fontSize:Math.max(6,Math.round(it.size||18)),bold:!!it.bold,italic:!!it.italic,color:hex(it.color,"#000000").slice(1),align:it.align||"left",fontFace:it.font||"Calibri",valign:"top",margin:4};
          if(it.bullets){
            var lines=String(it.text||"").split("\n");
            sl.addText(lines.map(function(l,i){return {text:l,options:{bullet:true,breakLine:i<lines.length-1}};}),Object.assign({},pos,base));
          }else sl.addText(String(it.text||""),Object.assign({},pos,base));
        }else if(it.t==="img"){
          if(/^data:image\/(png|jpeg|gif|svg\+xml);base64,/.test(it.src||""))sl.addImage(Object.assign({data:it.src.replace(/^data:/,"")},pos));
        }else if(it.t==="shape"){
          sl.addShape(it.shape==="ellipse"?p.ShapeType.ellipse:p.ShapeType.rect,Object.assign({},pos,{fill:{color:hex(it.fill,"#6d28d9").slice(1)},line:it.line?{color:hex(it.line).slice(1),width:1}:{type:"none"}}));
        }
      });
      if(s.notes)sl.addNotes(s.notes);
    });
    return p.write({outputType:"blob"});
  });
}

/* -------------------------------------------------- text and HTML to slides */
function fitSize(lines,max){var n=lines.length,len=lines.join("").length;return n>9||len>700?16:n>7||len>480?18:n>5||len>320?22:max||26;}
function buildFrom(blocks,th,title){
  /* blocks: [{title, lines:[], bullets:true, notes:"", img:"data:..."}] */
  var model={slides:[],theme:"clean"};
  blocks.forEach(function(b,i){
    var s={bg:th.bg,notes:b.notes||"",items:[]},hasBody=b.lines&&b.lines.length;
    if(i===0&&b.cover){
      s.items.push(textItem({x:1.2,y:2.3,w:10.9,h:1.8,text:b.title,size:48,bold:true,align:"center"},th));
      if(hasBody)s.items.push(textItem({x:1.2,y:4.3,w:10.9,h:1.6,text:b.lines.join("\n"),size:24,color:th.muted,align:"center"},th));
    }else{
      s.items.push(textItem({x:.6,y:.5,w:12.1,h:1.1,text:b.title,size:36,bold:true},th));
      if(hasBody){
        var wBody=b.img?7.2:12.1;
        s.items.push(textItem({x:.6,y:1.9,w:wBody,h:4.9,text:b.lines.join("\n"),size:fitSize(b.lines,26),bullets:b.bullets!==false},th));
      }
      if(b.img)s.items.push({t:"img",x:8.2,y:1.9,w:4.5,h:3.4,src:b.img});
      if(!hasBody&&!b.img)s.items[0]=textItem({x:1,y:2.8,w:11.3,h:1.6,text:b.title,size:44,bold:true,color:th.accent},th);
    }
    model.slides.push(s);
  });
  return model;
}
function mdToSlides(md,themeKey){
  var th=THEMES[themeKey||"clean"]||THEMES.clean,lines=String(md||"").replace(/\r\n?/g,"\n").split("\n"),blocks=[],cur=null;
  function start(t){cur={title:t,lines:[],notes:""};blocks.push(cur);}
  lines.forEach(function(l){
    var m;
    if((m=/^#{1,2}\s+(.*?)\s*#*\s*$/.exec(l))){start(m[1]);if(blocks.length===1&&/^#\s/.test(l))cur.cover=true;return;}
    if(/^\s*---+\s*$/.test(l)){cur=null;return;}
    if(!l.trim())return;
    if(!cur)start("");
    if((m=/^\s*(?:note|notes|speaker notes?):\s*(.*)$/i.exec(l))){cur.notes+=(cur.notes?"\n":"")+m[1];return;}
    if((m=/^#{3,6}\s+(.*)$/.exec(l))){cur.lines.push(m[1]);return;}
    if((m=/^\s*!\[[^\]]*\]\((data:image\/[^)]+)\)/.exec(l))){cur.img=m[1];return;}
    cur.lines.push(l.replace(/^\s*([-*+]|\d+[.)])\s+/,"").replace(/\*\*|__|`/g,"").replace(/!?\[([^\]]*)\]\([^)]*\)/g,"$1").trim());
  });
  blocks=blocks.filter(function(b){return b.title||b.lines.length||b.img;});
  blocks.forEach(function(b,i){if(!b.title)b.title="Slide "+(i+1);});
  if(!blocks.length)blocks=[{title:"Untitled",lines:[],cover:true}];
  return buildFrom(blocks,th);
}
function htmlToSlides(html,themeKey){
  var th=THEMES[themeKey||"clean"]||THEMES.clean,d=new DOMParser().parseFromString("<body>"+html+"</body>","text/html"),blocks=[],cur=null;
  function start(t,lvl){cur={title:t,lines:[],lvl:lvl};blocks.push(cur);}
  (function walk(n){
    n.childNodes.forEach(function(c){
      if(c.nodeType!==1)return;var t=c.tagName.toLowerCase();
      if(/^h[1-3]$/.test(t)){var txt=c.textContent.replace(/\s+/g," ").trim();if(txt){start(txt,+t[1]);if(blocks.length===1&&t==="h1")cur.cover=true;}return;}
      if(!cur&&/^(p|ul|ol|table|img|div|blockquote)$/.test(t))start("",0);
      if(t==="p"){var x=c.textContent.replace(/\s+/g," ").trim();if(x)cur.lines.push(x);var im=c.querySelector("img");if(im&&/^data:image/.test(im.getAttribute("src")||"")&&!cur.img)cur.img=im.getAttribute("src");return;}
      if(t==="ul"||t==="ol"){c.querySelectorAll("li").forEach(function(li){var x="";li.childNodes.forEach(function(k){if(!(k.nodeType===1&&/^(ul|ol)$/i.test(k.tagName)))x+=k.textContent;});x=x.replace(/\s+/g," ").trim();if(x)cur.lines.push(x);});return;}
      if(t==="table"){c.querySelectorAll("tr").forEach(function(tr){var cs=[];tr.querySelectorAll("th,td").forEach(function(td){cs.push(td.textContent.replace(/\s+/g," ").trim());});cur.lines.push(cs.join("  |  "));});return;}
      if(t==="img"){var s=c.getAttribute("src")||"";if(/^data:image/.test(s)&&!cur.img)cur.img=s;return;}
      if(t==="blockquote"||t==="div"||t==="section"){walk(c);return;}
    });
  })(d.body);
  blocks=blocks.filter(function(b){return b.title||b.lines.length||b.img;});
  blocks.forEach(function(b,i){if(!b.title)b.title="Slide "+(i+1);});
  if(!blocks.length)blocks=[{title:"Untitled",lines:[],cover:true}];
  return buildFrom(blocks,th);
}
function slidesToMd(model){
  return model.slides.map(function(s,i){
    var title=titleOf(s,i),out="# "+title+"\n",ti=null;
    s.items.forEach(function(it){if(it.t==="text"&&it.text.split("\n")[0].trim()===title&&ti===null)ti=it;});
    s.items.slice().sort(function(a,b){return a.y-b.y||a.x-b.x;}).forEach(function(it){
      if(it.t!=="text"||it===ti)return;
      var ls=it.text.split("\n").filter(function(x){return x.trim();});
      out+="\n"+ls.map(function(x){return it.bullets?"- "+x:x;}).join(it.bullets?"\n":"\n\n")+"\n";
    });
    if(s.notes)out+="\nNote: "+s.notes.replace(/\n/g," ")+"\n";
    return out;
  }).join("\n---\n\n");
}
function slidesToHtml(model){
  return model.slides.map(function(s,i){
    var title=titleOf(s,i),out="<h1>"+esc(title)+"</h1>",ti=null;
    s.items.forEach(function(it){if(it.t==="text"&&it.text.split("\n")[0].trim()===title&&ti===null)ti=it;});
    s.items.slice().sort(function(a,b){return a.y-b.y||a.x-b.x;}).forEach(function(it){
      if(it.t==="img"&&/^data:image/.test(it.src||""))out+='<p><img src="'+it.src+'" alt=""></p>';
      if(it.t!=="text"||it===ti)return;
      var ls=it.text.split("\n").filter(function(x){return x.trim();});
      out+=it.bullets?"<ul>"+ls.map(function(x){return "<li>"+esc(x)+"</li>";}).join("")+"</ul>":ls.map(function(x){return "<p>"+esc(x)+"</p>";}).join("");
    });
    if(s.notes)out+="<p><em>Notes: "+esc(s.notes)+"</em></p>";
    return out;
  }).join("\n");
}
function slidesToText(model){return slidesToMd(model).replace(/^#+\s+/gm,"").replace(/^- /gm,"• ").replace(/^---$/gm,"");}

OFFICE.THEMES=THEMES;OFFICE.SLIDE_W=W;OFFICE.SLIDE_H=H;OFFICE.newSlide=newSlide;OFFICE.applyTheme=applyTheme;OFFICE.slideTitle=titleOf;
OFFICE.readPptx=readPptx;OFFICE.writePptx=writePptx;OFFICE.mdToSlides=mdToSlides;OFFICE.htmlToSlides=htmlToSlides;
OFFICE.slidesToMd=slidesToMd;OFFICE.slidesToHtml=slidesToHtml;OFFICE.slidesToText=slidesToText;OFFICE.textItem=textItem;
if(typeof module!=="undefined"&&module.exports)module.exports=OFFICE;
})(typeof window!=="undefined"?window:globalThis);
