/* Stackpile tool: acronym (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("acronym",{id:"acronym",cat:"Text",name:"Acronym Generator",desc:"The initials of a phrase as an acronym — common stopwords (of, the, and, by…) are skipped by default, which is how LASER and NASA got their names.",sample:"light amplification by stimulated emission of radiation",
 extras:'<label class="check"><input type="checkbox" id="acStop" checked> Skip stopwords (of, the, and, by, for, to, in, on, a, an)</label>',
 run:function(inp){var stop={of:1,the:1,and:1,by:1,for:1,to:1,in:1,on:1,a:1,an:1};var skip=!($("acStop")&&!$("acStop").checked);var words=inp.trim().split(/[\s\-]+/).filter(Boolean);if(!words.length)throw new Error("Enter a phrase.");var used=words.filter(function(w){return !(skip&&stop[w.toLowerCase()]);});var ac=used.map(function(w){return w[0].toUpperCase();}).join("");return [ac,"","From: "+used.join(" ")].join("\n");}});
