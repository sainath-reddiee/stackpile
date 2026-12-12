/* Identity source maps for large first-party JS (unminified sources):
   each generated line maps to the same source line. Satisfies Lighthouse
   "missing source maps" and gives devtools correct file/line. Maps are
   only fetched by devtools, never by visitors. Run after editing large
   bundles: node scripts/generate-sourcemaps.js */
const fs=require("fs"),path=require("path");
const DIR=path.join(__dirname,"..","assets","js");
const B64="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function vlq(n){let v=n<0?((-n)<<1)+1:(n<<1),s="";do{let d=v&31;v>>>=5;if(v)d|=32;s+=B64[d];}while(v);return s;}
let made=0;
for(const name of fs.readdirSync(DIR).filter(f=>f.endsWith(".js"))){
  const file=path.join(DIR,name);
  if(fs.statSync(file).size<100000)continue;
  let src=fs.readFileSync(file,"utf8");
  src=src.replace(/\n\/\/# sourceMappingURL=\S+\s*$/,"");
  const lines=src.split("\n").length;
  const mappings=Array.from({length:lines},(_,i)=>vlq(0)+vlq(0)+vlq(i===0?0:1)+vlq(0)).join(";");
  const map={version:3,file:name,sources:[name],sourcesContent:[src],names:[],mappings};
  fs.writeFileSync(file+".map",JSON.stringify(map));
  fs.writeFileSync(file,src+"\n//# sourceMappingURL="+name+".map\n");
  made++;console.log(name,lines,"lines");
}
console.log(made,"source maps");
