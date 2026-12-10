/* Stackpile tool: xml-json (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("xml-json",{id:"xml-json",cat:"Data & Formats",name:"XML → JSON Converter",desc:"XML as JSON with explicit conventions: attributes are prefixed with @, repeated tags become arrays, and mixed text lands in #text — no silent data loss.",sample:"<root><a>1</a><a>2</a><b x=\"y\">t</b></root>",
 run:function(inp){
  function decode(s){return s.replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,function(_,n){return String.fromCharCode(+n);}).replace(/&amp;/g,"&");}
  var pos=0,str=inp;
  function err(m){throw new Error("XML parse error near char "+pos+": "+m);}
  function skipMisc(){for(;;){while(pos<str.length&&/\s/.test(str[pos]))pos++;if(str.indexOf("<?",pos)===pos){var e=str.indexOf("?>",pos);pos=e<0?str.length:e+2;continue;}if(str.indexOf("<!--",pos)===pos){var e2=str.indexOf("-->",pos);pos=e2<0?str.length:e2+3;continue;}if(str.indexOf("<!",pos)===pos){var e3=str.indexOf(">",pos);pos=e3<0?str.length:e3+1;continue;}break;}}
  function parseName(){var m=/^[A-Za-z_][\w:.-]*/.exec(str.slice(pos));if(!m)err("expected a tag name");pos+=m[0].length;return m[0];}
  function finish(name,attrs,hasAttrs,children,text){var obj={},k;if(hasAttrs)for(k in attrs)obj[k]=attrs[k];children.forEach(function(c){if(obj[c.name]===undefined)obj[c.name]=c.value;else if(Array.isArray(obj[c.name]))obj[c.name].push(c.value);else obj[c.name]=[obj[c.name],c.value];});var t=text.trim();if(children.length===0&&!hasAttrs)return{name:name,value:t};if(t)obj["#text"]=t;return{name:name,value:obj};}
  function parseElement(){pos++;var name=parseName(),attrs={},hasAttrs=false;
   for(;;){while(pos<str.length&&/\s/.test(str[pos]))pos++;if(str[pos]==="/"&&str[pos+1]===">"){pos+=2;return finish(name,attrs,hasAttrs,[],"");}if(str[pos]===">"){pos++;break;}
    var an=parseName();while(pos<str.length&&/\s/.test(str[pos]))pos++;if(str[pos]!=="=")err("expected = after attribute "+an);pos++;while(pos<str.length&&/\s/.test(str[pos]))pos++;var q=str[pos];if(q!=="\""&&q!=="'")err("attribute values must be quoted");var end=str.indexOf(q,pos+1);if(end<0)err("unterminated attribute value");attrs["@"+an]=decode(str.slice(pos+1,end));hasAttrs=true;pos=end+1;}
   var children=[],text="";
   for(;;){if(pos>=str.length)err("unterminated <"+name+">");
    if(str.indexOf("</",pos)===pos){pos+=2;var cn=parseName();while(pos<str.length&&/\s/.test(str[pos]))pos++;if(str[pos]!==">")err("expected > to close the tag");pos++;if(cn!==name)err("mismatched closing tag for <"+name+">");break;}
    if(str.indexOf("<!--",pos)===pos){var e=str.indexOf("-->",pos);pos=e<0?str.length:e+3;continue;}
    if(str.indexOf("<![CDATA[",pos)===pos){var e2=str.indexOf("]]>",pos);text+=str.slice(pos+9,e2<0?str.length:e2);pos=e2<0?str.length:e2+3;continue;}
    if(str[pos]==="<"){children.push(parseElement());continue;}
    var lt=str.indexOf("<",pos);if(lt<0)lt=str.length;text+=decode(str.slice(pos,lt));pos=lt;}
   return finish(name,attrs,hasAttrs,children,text);}
  skipMisc();if(str[pos]!=="<")err("document must start with an element");var rootEl=parseElement();var out={};out[rootEl.name]=rootEl.value;return JSON.stringify(out,null,2);}});
