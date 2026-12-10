/* Stackpile tool: html-minify (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("html-minify",{id:"html-minify",cat:"Developer",name:"HTML Minifier",desc:"Shrink HTML for email templates, embeds and static pages: comments removed (conditional comments kept), whitespace between tags and inside text collapsed. <pre>, <textarea>, <script> and <style> contents are left byte-for-byte alone.",
 sample:"<!-- header -->\n<div class=\"card\">\n  <h1>  Hello   world </h1>\n  <p>Some   spaced   text</p>\n</div>",
 run:function(inp){
   var s=inp;if(!s.trim())throw new Error("Paste some HTML first.");
   var keep=[];
   s=s.replace(/<(pre|textarea|script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,function(m){keep.push(m);return "\u0001"+(keep.length-1)+"\u0002";});
   s=s.replace(/<!--(?!\[if)[\s\S]*?-->/g,"");
   s=s.replace(/>\s+</g,"><");
   s=s.replace(/\s+/g," ");
   s=s.replace(/\s+>/g,">").replace(/<\s+/g,"<");
   s=s.trim();
   s=s.replace(/\u0001(\d+)\u0002/g,function(m,i){return keep[+i];});
   return s+"\n\n-- "+inp.length.toLocaleString()+" → "+s.length.toLocaleString()+" characters ("+Math.max(0,Math.round((1-s.length/inp.length)*100))+"% smaller). Basic minifier: inline-element spacing is collapsed too, so eyeball the rendered page once before shipping.";
 }});
