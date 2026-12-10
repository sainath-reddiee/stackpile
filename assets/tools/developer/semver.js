/* Stackpile tool: semver (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("semver",{id:"semver",cat:"Developer",name:"SemVer Calculator",desc:"Bump a semantic version (major / minor / patch) and get the release + tag commands.",
 sample:"1.4.2",
 extras:'<label class="f" for="svBump">Bump</label><select id="svBump"><option value="patch">Patch (bug fix)</option><option value="minor">Minor (feature)</option><option value="major">Major (breaking)</option></select>',
 run:function(inp){
   var m=inp.trim().match(/^v?(\d+)\.(\d+)\.(\d+)$/);if(!m)throw new Error("Enter a version like 1.4.2");
   var a=+m[1],b=+m[2],c=+m[3],bump=($("svBump")&&$("svBump").value)||"patch";
   if(bump==="major"){a++;b=0;c=0;}else if(bump==="minor"){b++;c=0;}else c++;
   var v=a+"."+b+"."+c;
   return ["Next version: "+v,"","git tag v"+v,"npm version "+bump+"   # if it's an npm package","","Rule: MAJOR = breaking, MINOR = backwards-compatible feature, PATCH = bug fix."].join("\n");
 }});
