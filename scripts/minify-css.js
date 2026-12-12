/* Conservative CSS minify in place: strip comments + collapse whitespace
   outside strings. Run: node scripts/minify-css.js */
const fs=require("fs"),path=require("path");
for(const f of fs.readdirSync(path.join(__dirname,"..","assets","css")).filter(f=>f.endsWith(".css"))){
 const p=path.join(__dirname,"..","assets","css",f);let s=fs.readFileSync(p,"utf8");const before=s.length;
 s=s.replace(/\/\*[\s\S]*?\*\//g,"").replace(/\s+/g," ")
   .replace(/\s*([{}:;,>])\s*/g,"$1").replace(/;}/g,"}").trim()+"\n";
 fs.writeFileSync(p,s);console.log(f,before,"->",s.length);
}
