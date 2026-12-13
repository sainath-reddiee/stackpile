/* Stackpile tool: bbcode-convert (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("bbcode-convert",{id:"bbcode-convert",cat:"Developer",name:"BBCode ⇄ HTML Converter",desc:"Convert forum BBCode to HTML — [b], [i], [url], [img], [quote], [code], [color], [size], [list] — or turn simple HTML back into BBCode. The BBCode side is escaped first, so markup in the text itself cannot inject HTML into the result.",
 sample:"[b]Release notes[/b]\n[quote=Asha]Ships [i]Friday[/i][/quote]\n[url=https://example.com]Read more[/url]",
 extras:'<label class="check"><input type="checkbox" id="bbRev"> Input is HTML — convert to BBCode instead</label>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some BBCode (or HTML) first.");
   if($("bbRev")&&$("bbRev").checked){
     var doc=new DOMParser().parseFromString(inp,"text/html");
     function conv(node){
       var out="";
       node.childNodes.forEach(function(ch){
         if(ch.nodeType===3){out+=ch.nodeValue;return;}
         if(ch.nodeType!==1){return;}
         var tag=ch.tagName.toLowerCase(),inner=conv(ch);
         if(tag==="b"||tag==="strong")out+="[b]"+inner+"[/b]";
         else if(tag==="i"||tag==="em")out+="[i]"+inner+"[/i]";
         else if(tag==="u")out+="[u]"+inner+"[/u]";
         else if(tag==="s"||tag==="strike"||tag==="del")out+="[s]"+inner+"[/s]";
         else if(tag==="a")out+="[url="+ch.getAttribute("href")+"]"+inner+"[/url]";
         else if(tag==="img")out+="[img]"+ch.getAttribute("src")+"[/img]";
         else if(tag==="blockquote")out+="[quote]"+inner+"[/quote]";
         else if(tag==="code"||tag==="pre")out+="[code]"+inner+"[/code]";
         else if(tag==="li")out+="[*]"+inner+"\n";
         else if(tag==="ul"||tag==="ol")out+="[list]\n"+inner+"[/list]";
         else if(tag==="br")out+="\n";
         else if(tag==="p"||tag==="div")out+=inner+"\n\n";
         else out+=inner;
       });
       return out;
     }
     return conv(doc.body).replace(/\n{3,}/g,"\n\n").trim();
   }
   var s=inp.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
   function safeBbUrl(u,img){var p=String(u).replace(/[\t\r\n]/g,"").replace(/^[\u0000-\u0020]+/,"");
     if(/^\/\//.test(p))return "https:"+p;
     if(img)return /^(https?:\/\/|data:image\/(png|jpe?g|gif|webp|bmp|avif|svg\+xml)\s*;)/i.test(p)?p:null;
     if(/^(https?:\/\/|mailto:|tel:|#|\/(?!\/)|\.\.?\/)/i.test(p))return p;
     return /^[a-z][a-z0-9+.-]*:/i.test(p)?null:p;}
   s=s.replace(/\[b\]([\s\S]*?)\[\/b\]/gi,"<strong>$1</strong>");
   s=s.replace(/\[i\]([\s\S]*?)\[\/i\]/gi,"<em>$1</em>");
   s=s.replace(/\[u\]([\s\S]*?)\[\/u\]/gi,"<u>$1</u>");
   s=s.replace(/\[s\]([\s\S]*?)\[\/s\]/gi,"<s>$1</s>");
   s=s.replace(/\[quote(?:=([^\]]+))?\]([\s\S]*?)\[\/quote\]/gi,function(m,who,body){return "<blockquote>"+(who?"<cite>"+who+":</cite> ":"")+body+"</blockquote>";});
   s=s.replace(/\[code\]([\s\S]*?)\[\/code\]/gi,"<pre><code>$1</code></pre>");
   s=s.replace(/\[url=([^\]]+)\]([\s\S]*?)\[\/url\]/gi,function(m,u,t){var h=safeBbUrl(u);return h?'<a href="'+h+'">'+t+"</a>":t;});
   s=s.replace(/\[url\]([\s\S]*?)\[\/url\]/gi,function(m,u){var h=safeBbUrl(u);return h?'<a href="'+h+'">'+u+"</a>":u;});
   s=s.replace(/\[img\]([\s\S]*?)\[\/img\]/gi,function(m,u){var h=safeBbUrl(u,true);return h?'<img src="'+h+'" alt="">':"";});
   s=s.replace(/\[color=([^\]]+)\]([\s\S]*?)\[\/color\]/gi,function(m,c,t){return /^(#[0-9a-f]{3,8}|[a-z]+|rgba?\([0-9.,%\s]+\))$/i.test(c.trim())?'<span style="color: '+c.trim()+'">'+t+"</span>":t;});
   s=s.replace(/\[size=([^\]]+)\]([\s\S]*?)\[\/size\]/gi,function(m,z,t){return /^\d+(\.\d+)?(px|pt|em|rem|%)?$/.test(z.trim())?'<span style="font-size: '+z.trim()+'">'+t+"</span>":t;});
   s=s.replace(/\[list\]([\s\S]*?)\[\/list\]/gi,function(m,body){
     var items=body.split(/\[\*\]/).map(function(x){return x.trim();}).filter(Boolean).map(function(x){return "<li>"+x+"</li>";}).join("");
     return "<ul>"+items+"</ul>";
   });
   s=s.replace(/\[spoiler\]([\s\S]*?)\[\/spoiler\]/gi,"<details><summary>Spoiler</summary>$1</details>");
   return s.replace(/\n/g,"<br>\n");
 }});
