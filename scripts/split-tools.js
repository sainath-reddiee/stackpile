#!/usr/bin/env node
/* Split tool definitions out of the big script files into one file per tool.

   node scripts/split-tools.js           split (default)
   node scripts/split-tools.js --dry     report only, write nothing

   For every tool object literal that sits at the top level of a script as
   `var TOOLS=[ {...}, ... ]` or `TOOLS.push({...}, ...)` it
     1. writes assets/tools/<category>/<id>.js holding the exact source text of
        the object, wrapped in __lazyFill("<id>", {...});
     2. replaces the object in place with a stub:
        __lt("<category>/<id>",{id,cat,name,desc},["other","keys"]);
     3. writes assets/tools/manifest.json.
   Tools built by loops, spliced in, or with computed ids stay where they are.
   Safe to re-run: stubs are not object literals, so a second run finds nothing.
   Needs: npm i acorn (dev only, not shipped). */
"use strict";
var fs=require("fs"),path=require("path");
var acorn;
try{acorn=require("acorn");}catch(e){
  try{acorn=require(path.join(process.env.ACORN_DIR||"","node_modules","acorn"));}catch(e2){console.error("acorn not found. Run: npm i acorn (or set ACORN_DIR to a folder whose node_modules has it).");process.exit(1);}
}
var ROOT=path.resolve(__dirname,"..");
var DRY=process.argv.indexOf("--dry")>=0;
var OUT=path.join(ROOT,"assets","tools");
var JS=path.join(ROOT,"assets","js");

function slug(s){return String(s).toLowerCase().replace(/&/g," and ").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");}
function lit(node){return node&&node.type==="Literal"&&typeof node.value==="string"?node.value:null;}
function keyName(p){
  if(p.computed)return null;
  if(p.key.type==="Identifier")return p.key.name;
  if(p.key.type==="Literal")return String(p.key.value);
  return null;
}
function js(s){return JSON.stringify(s).replace(new RegExp("\\u2028","g"),"\\u2028").replace(new RegExp("\\u2029","g"),"\\u2029");}

var units=[];
(function collect(){
  var html=path.join(ROOT,"index.html");
  var h=fs.readFileSync(html,"utf8");
  var at=h.indexOf("var TOOLS=[");
  if(at>=0){
    var start=h.lastIndexOf("<script>",at),bodyStart=start+"<script>".length,end=h.indexOf("</script>",at);
    units.push({file:html,label:"index.html",text:h,from:bodyStart,to:end});
  }
  fs.readdirSync(JS).filter(function(n){return /\.js$/.test(n)&&n!=="search-engine.js"&&n!=="tool-lazy.js";}).forEach(function(n){
    var p=path.join(JS,n),t=fs.readFileSync(p,"utf8");
    if(t.indexOf("TOOLS")>=0)units.push({file:p,label:"assets/js/"+n,text:t,from:0,to:t.length});
  });
})();

var seen=Object.create(null),manifest={},report={split:0,skipped:[],perFile:{}};
var files=[];  /* tool files to write */

units.forEach(function(u){
  var code=u.text.slice(u.from,u.to),ast;
  try{ast=acorn.parse(code,{ecmaVersion:"latest",sourceType:"script",allowHashBang:true});}
  catch(e){report.skipped.push(u.label+": parse error "+e.message);return;}
  var strict=ast.body.length&&ast.body[0].type==="ExpressionStatement"&&ast.body[0].directive==="use strict";
  var edits=[],n=0;
  function consider(node){
    if(!node||node.type!=="ObjectExpression")return;
    var props={},keys=[],ok=true;
    for(var i=0;i<node.properties.length;i++){
      var p=node.properties[i];
      if(p.type!=="Property"||p.kind!=="init"){ok=false;break;}
      var k=keyName(p);
      if(k===null||k==="__proto__"||Object.prototype.hasOwnProperty.call(props,k)){ok=false;break;}
      props[k]=p;keys.push(k);
    }
    if(!ok){report.skipped.push(u.label+": unsupported property shape near offset "+node.start);return;}
    var meta={};
    var need=["id","cat","name","desc"];
    for(var j=0;j<need.length;j++){
      var v=props[need[j]]?lit(props[need[j]].value):null;
      if(v===null){report.skipped.push(u.label+": "+(props.id&&lit(props.id.value)||("offset "+node.start))+" has non-literal "+need[j]);return;}
      meta[need[j]]=v;
    }
    if(!/^[a-z0-9][a-z0-9_-]*$/i.test(meta.id)){report.skipped.push(u.label+": odd id "+meta.id);return;}
    if(seen[meta.id]){report.skipped.push(u.label+": duplicate id "+meta.id);return;}
    seen[meta.id]=u.label;
    var cs=slug(meta.cat)||"misc",rel=cs+"/"+meta.id;
    var objText=code.slice(node.start,node.end);
    var body="/* Stackpile tool: "+meta.id+" ("+meta.cat.replace(/\*\//g,"* /")+"). Loaded on demand by assets/js/tool-lazy.js. */\n"
      +(strict?"\"use strict\";\n":"")+"__lazyFill("+js(meta.id)+","+objText+");\n";
    files.push({rel:rel,body:body});
    var rest=keys.filter(function(x){return x!=="id"&&x!=="cat"&&x!=="name"&&x!=="desc";});
    var stub="__lt("+js(rel)+",{id:"+js(meta.id)+",cat:"+js(meta.cat)+",name:"+js(meta.name)+",desc:"+js(meta.desc)+"},"+js(rest)+")";
    edits.push({start:node.start,end:node.end,text:stub});
    manifest[meta.id]={cat:meta.cat,name:meta.name,file:rel+".js"};
    n++;
  }
  ast.body.forEach(function(st){
    if(st.type==="VariableDeclaration"){
      st.declarations.forEach(function(d){
        if(d.id.type==="Identifier"&&d.id.name==="TOOLS"&&d.init&&d.init.type==="ArrayExpression")d.init.elements.forEach(consider);
      });
    }else if(st.type==="ExpressionStatement"&&st.expression.type==="CallExpression"){
      var c=st.expression.callee;
      if(c.type==="MemberExpression"&&!c.computed&&c.object.type==="Identifier"&&c.object.name==="TOOLS"&&c.property.name==="push")st.expression.arguments.forEach(consider);
    }
  });
  report.perFile[u.label]=n;
  report.split+=n;
  if(!edits.length)return;
  edits.sort(function(a,b){return b.start-a.start;});
  var out=code;
  edits.forEach(function(e){out=out.slice(0,e.start)+e.text+out.slice(e.end);});
  u.newText=u.text.slice(0,u.from)+out+u.text.slice(u.to);
});

console.log("tools split:",report.split);
Object.keys(report.perFile).forEach(function(k){console.log("  "+k+": "+report.perFile[k]);});
console.log("left in place ("+report.skipped.length+" flagged):");
report.skipped.slice(0,40).forEach(function(s){console.log("  - "+s);});
if(DRY){console.log("dry run, nothing written");process.exit(0);}

files.forEach(function(f){
  var p=path.join(OUT,f.rel+".js");
  fs.mkdirSync(path.dirname(p),{recursive:true});
  fs.writeFileSync(p,f.body,"utf8");
});
units.forEach(function(u){if(u.newText!==undefined)fs.writeFileSync(u.file,u.newText,"utf8");});
fs.mkdirSync(OUT,{recursive:true});
fs.writeFileSync(path.join(OUT,"manifest.json"),JSON.stringify(manifest,null,1)+"\n","utf8");
console.log("wrote",files.length,"tool files and manifest.json under assets/tools/");
