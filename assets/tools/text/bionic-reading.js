/* Stackpile tool: bionic-reading (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("bionic-reading",{id:"bionic-reading",cat:"Text",name:"Bionic Reading Converter",desc:"Bolds the first part of every word (in Markdown ** markers) so your eye can anchor on each word and skim faster. Paste the result anywhere Markdown renders — or read it raw; the markers are light. Whether it speeds you up is personal; many readers with attention difficulties swear by it.",
 sample:"Reading long documentation is slow when every word looks the same. Bionic reading fixes the first letters of each word in bold, so the eye jumps from anchor to anchor and the brain fills in the rest.",
 run:function(inp){
  return inp.split(/(\s+)/).map(function(tok){
    if(/^\s+$/.test(tok)||!tok)return tok;
    var m=tok.match(/^([^A-Za-z]*)([A-Za-z']+)([^A-Za-z]*)$/);
    if(!m)return tok;
    var w=m[2];var n=w.length<=1?w.length:w.length<=3?1:Math.ceil(w.length/2);
    return m[1]+"**"+w.slice(0,n)+"**"+w.slice(n)+m[3];
  }).join("");
 }});
