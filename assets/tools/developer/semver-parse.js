/* Stackpile tool: semver-parse (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("semver-parse",{id:"semver-parse",cat:"Developer",name:"SemVer Parser & Comparator",desc:"Parse a semantic version into its parts, compare two versions, or test a version against a range (^, ~, >=, 1.2.x). Pre-release ordering follows the SemVer spec — alpha < alpha.1 < beta < rc.1 < release.",
 sample:"1.4.0 ^1.2.0",
 run:function(inp){
   var parts=inp.trim().split(/\s+/).filter(Boolean);
   if(!parts.length)throw new Error("Enter a version — e.g. 1.4.0, or a version and a range: 1.4.0 ^1.2.0, or two versions to compare.");
   function parse(v){
     var m=String(v).match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/);
     if(!m)return null;
     return {raw:v,major:+m[1],minor:+m[2],patch:+m[3],pre:m[4]?m[4].split("."):[],build:m[5]||null};
   }
   function cmp(a,b){
     if(a.major!==b.major)return a.major<b.major?-1:1;
     if(a.minor!==b.minor)return a.minor<b.minor?-1:1;
     if(a.patch!==b.patch)return a.patch<b.patch?-1:1;
     if(!a.pre.length&&!b.pre.length)return 0;
     if(!a.pre.length)return 1;if(!b.pre.length)return -1;
     for(var i=0;i<Math.max(a.pre.length,b.pre.length);i++){
       var x=a.pre[i],y=b.pre[i];
       if(x===undefined)return -1;if(y===undefined)return 1;
       var xn=/^\d+$/.test(x),yn=/^\d+$/.test(y);
       if(xn&&yn){if(+x!==+y)return +x<+y?-1:1;}
       else if(xn)return -1;else if(yn)return 1;
       else if(x!==y)return x<y?-1:1;
     }
     return 0;
   }
   var a=parse(parts[0]);
   if(!a)throw new Error("'"+parts[0]+"' is not a valid semantic version (expected MAJOR.MINOR.PATCH).");
   var out=["Version "+a.raw,
   "  major:  "+a.major+"  (breaking changes)",
   "  minor:  "+a.minor+"  (new features, backwards-compatible)",
   "  patch:  "+a.patch+"  (bug fixes)",
   "  pre-release: "+(a.pre.length?a.pre.join("."):"(none)"),
   "  build metadata: "+(a.build||"(none)")+" — ignored in ordering"];
   if(parts.length===1)return out.join("\n");
   var second=parts.slice(1).join(" ");
   var b=parse(second.replace(/^v/,""));
   if(b&&!/^[\^~<>=]/.test(second)&&!/x/.test(second)){
     var c=cmp(a,b);
     out.push("","Comparison with "+b.raw+": "+(c===0?"the two versions are equal in precedence (build metadata ignored).":(c<0?a.raw+" is OLDER than "+b.raw+".":a.raw+" is NEWER than "+b.raw+".")));
     return out.join("\n");
   }
   /* range test */
   var range=second,ok=null,why="";
   var rm=range.match(/^(\^|~|>=|<=|>|<|=)?\s*v?(\d+)(?:\.(\d+|x|\*))?(?:\.(\d+|x|\*))?(?:-([0-9A-Za-z.-]+))?$/);
   if(!rm)throw new Error("'"+second+"' is neither a plain version nor a simple range (^, ~, >=, <=, >, <, 1.2.x). Compound ranges are out of scope for this checker.");
   var op=rm[1]||"=";
   var rMaj=+rm[2],rMin=(rm[3]==="x"||rm[3]==="*"||rm[3]===undefined)?null:+rm[3],rPat=(rm[4]==="x"||rm[4]==="*"||rm[4]===undefined)?null:+rm[4];
   var base={major:rMaj,minor:rMin||0,patch:rPat||0,pre:rm[5]?rm[5].split("."):[],build:null};
   var c2=cmp(a,base);
   if(op==="^"){
     var upper=rMaj>0?{major:rMaj+1,minor:0,patch:0,pre:[],build:null}:(rMin>0?{major:0,minor:rMin+1,patch:0,pre:[],build:null}:{major:0,minor:0,patch:rPat+1,pre:[],build:null});
     ok=c2>=0&&cmp(a,upper)<0;why="^ allows changes below the left-most non-zero part: >="+base.major+"."+base.minor+"."+base.patch+" and <"+upper.major+"."+upper.minor+"."+upper.patch;
   }else if(op==="~"){
     var up2=rMin===null?{major:rMaj+1,minor:0,patch:0,pre:[],build:null}:{major:rMaj,minor:rMin+1,patch:0,pre:[],build:null};
     ok=c2>=0&&cmp(a,up2)<0;why="~ allows patch-level changes: >="+base.major+"."+base.minor+"."+base.patch+" and <"+up2.major+"."+up2.minor+"."+up2.patch;
   }else if(op===">=")ok=c2>=0;
   else if(op==="<=")ok=c2<=0;
   else if(op===">")ok=c2>0;
   else if(op==="<")ok=c2<0;
   else{
     if(rMin===null)ok=a.major===rMaj;
     else if(rPat===null)ok=a.major===rMaj&&a.minor===rMin;
     else ok=c2===0;
     why="exact / wildcard match";
   }
   out.push("","Range test: "+a.raw+" against '"+range+"' → "+(ok?"✓ SATISFIES":"✗ does NOT satisfy")+(why?"\n  ("+why+")":""));
   return out.join("\n");
 }});
