/* Stackpile tool: code-format-multi (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("code-format-multi",{id:"code-format-multi",cat:"Developer",name:"Code Formatter — Java · C · C++ · C# · PHP · TypeScript",desc:"Re-indent C-family code: braces onto their own structure, one statement per line, strings and comments respected. One brace engine covers Java, C, C++, C#, PHP and TypeScript. A basic formatter — generics get spaces around < >, and template-literal ${ } expressions are treated as opaque text. Deliberately not covered: Ruby, Perl and Lua (heredocs, sigils and syntax variants need a real per-language parser — a brace counter would corrupt them, so they are deferred rather than faked), JSX (needs an HTML+JS hybrid parser; the HTML Formatter covers markup-only fragments), SVG (it is XML — the XML Formatter covers it) and Avro schemas (they are JSON — the JSON Formatter covers them). For Java and C# with a real formatting engine, see the clang-format tools (Java Formatter, C# Formatter); for PHP, the PHP Formatter (Prettier).",
 sample:"public class Main{public static void main(String[] args){int total=0;for(int i=0;i<10;i++){total+=i;}System.out.println(\"Total: \"+total);}}",
 run:function(inp){
   var s=inp;if(!s.trim())throw new Error("Paste some code first.");
   var prefix="",suffix="";
   var t0=s.trim();
   if(t0.indexOf("<?php")===0){prefix="<?php";s=t0.slice(5);if(/\?>\s*$/.test(s)){suffix="?>";s=s.replace(/\?>\s*$/,"");}}
   var toks=[],i=0,c,n=s.length;
   while(i<n){
     c=s.charAt(i);
     if(/\s/.test(c)){i++;continue;}
     if(c==="/"&&s.charAt(i+1)==="/"){var e1=s.indexOf("\n",i);if(e1<0)e1=n;toks.push({t:"c",v:s.slice(i,e1)});i=e1;continue;}
     if(c==="/"&&s.charAt(i+1)==="*"){var e2=s.indexOf("*/",i+2);if(e2<0)e2=n-2;toks.push({t:"c",v:s.slice(i,e2+2)});i=e2+2;continue;}
     if(c==='"'||c==="'"||c==="`"){var q=c,j=i+1;while(j<n){if(s.charAt(j)==="\\"){j+=2;continue;}if(s.charAt(j)===q)break;j++;}toks.push({t:"s",v:s.slice(i,Math.min(j+1,n))});i=j+1;continue;}
     if(c==="#"&&(i===0||s.charAt(i-1)==="\n")){var e3=s.indexOf("\n",i);if(e3<0)e3=n;toks.push({t:"p",v:s.slice(i,e3).trim()});i=e3;continue;}
     var mo=s.slice(i).match(/^(===|!==|==|!=|<=|>=|&&|\|\||\+\+|--|\+=|-=|\*=|\/=|%=|->|::|=>|<<|>>|\.\.\.)/);
     if(mo){toks.push({t:"o",v:mo[0]});i+=mo[0].length;continue;}
     var mw=s.slice(i).match(/^[A-Za-z_$][\w$]*|^\d[\w.]*/);
     if(mw){toks.push({t:"w",v:mw[0]});i+=mw[0].length;continue;}
     toks.push({t:"y",v:c});i++;
   }
   var out=[],indent=0,par=0,lineStart=true,prev=null;
   var last="";
   function nl(){out.push("\n");lineStart=true;last="";}
   function put(v){if(lineStart)out.push(new Array(indent+1).join("  "));out.push(v);lineStart=false;last=v.slice(-1);}
   function sp(){if(!lineStart&&last!==" ")put(" ");}
   for(var k=0;k<toks.length;k++){
     var tk=toks[k],nx=toks[k+1];
     if(tk.t==="p"){if(!lineStart)nl();put(tk.v);nl();prev=tk;continue;}
     if(tk.v==="{"){sp();put("{");indent++;nl();prev=tk;continue;}
     if(tk.v==="}"){
       indent=Math.max(0,indent-1);if(!lineStart)nl();put("}");
       if(nx&&(nx.v===";"||nx.v===",")){put(nx.v);k++;nl();}
       else if(nx&&nx.t==="w"&&/^(else|catch|finally|while)$/.test(nx.v))sp();
       else nl();
       prev=tk;continue;
     }
     if(tk.v===";"){put(";");if(par>0)sp();else nl();prev=tk;continue;}
     if(tk.v==="("){if(prev&&prev.t==="w"&&/^(if|for|while|switch|catch)$/.test(prev.v))sp();put("(");par++;prev=tk;continue;}
     if(tk.v===")"){par=Math.max(0,par-1);put(")");prev=tk;continue;}
     if(tk.v===","){put(",");sp();prev=tk;continue;}
     if(tk.v==="["){put("[");prev=tk;continue;}
     if(tk.v==="]"){put("]");prev=tk;continue;}
     if(tk.t==="o"){
       if(tk.v==="++"||tk.v==="--"){put(tk.v);}
       else{if(prev&&prev.v!=="(")sp();put(tk.v);sp();}
       prev=tk;continue;
     }
     if(!lineStart&&prev&&tk.v!=="."&&prev.v!=="("&&prev.v!=="."&&prev.v!=="::"&&prev.v!=="->"&&prev.v!=="@"&&prev.v!=="!"&&prev.v!=="~")sp();
     put(tk.v);
     if(tk.t==="c")nl();
     prev=tk;
   }
   var body=out.join("").replace(/\n\s*\n+/g,"\n").trim();
   return (prefix?prefix+"\n":"")+body+(suffix?"\n"+suffix:"");
 }});
