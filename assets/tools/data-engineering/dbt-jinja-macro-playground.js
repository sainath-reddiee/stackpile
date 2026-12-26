/* Stackpile tool: dbt-jinja-macro-playground (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dbt-jinja-macro-playground",{id:"dbt-jinja-macro-playground",cat:"Data Engineering",name:"dbt Jinja Macro Playground",desc:"Render a dbt Jinja template locally — var(), ref(), source(), config(), macros, for/if and filters — with a sandboxed parser, never eval.",
 sample:"vars: start_date=2026-01-01, env=prod, cols=[order_id, customer_id, total]\n---\n{{ config(materialized='table', tags=['daily']) }}\nselect\n{% for c in cols %}  {{ c }}{{ ',' if not loop.last }}\n{% endfor %}from {{ ref('stg_orders') }}\nwhere placed_on >= '{{ var('start_date') }}'\n{% if env == 'prod' %}  and is_test = false{% endif %}",
 run:function(inp){
  /* Syntax:
       vars: name=value, name2=[a, b], flag=true        (optional header)
       ---                                               (separator)
       <dbt Jinja template SQL>
     Naive paste: just the template ({{ ref(...) }}, {% for %} …) — detected,
     unset var()s render as '<unset:name>' placeholders and are listed, never
     silently guessed. Sandboxed subset, parsed by hand: var/ref/source/config,
     {% set %}, {% macro %}/{% endmacro %} + calls, {% for %}/{% endfor %}
     (loop.index/index0/first/last/length), {% if/elif/else/endif %},
     filters upper/lower/title/trim/join/default/length/replace/int/string,
     ~ concatenation, comparisons, and/or/not, in, is defined, {# comments #},
     whitespace control {{- -}} {%- -%}. Anything else is refused loudly.
     Nothing is eval'd; identifiers resolve only against vars/macros/loop. */
  var raw=String(inp==null?"":inp);
  if(!raw.trim())
    throw new Error("Paste a dbt Jinja template, e.g. select * from {{ ref('stg_orders') }} where d >= '{{ var('start_date') }}' — optionally preceded by a vars: name=value header and a --- separator.");
  if(raw.length>100000)throw new Error("Template is "+raw.length+" characters — this playground caps input at 100,000 characters; paste one model/macro at a time.");

  var vars={},varOrder=[],detected,template=raw;
  var sep=raw.match(/^([\s\S]*?)\n[ \t]*---[ \t]*\n([\s\S]*)$/);
  function parseScalar(s){
    s=s.trim();
    if(/^'([^']*)'$/.test(s)||/^"([^"]*)"$/.test(s))return s.slice(1,-1);
    if(/^(true|false)$/i.test(s))return s.toLowerCase()==="true";
    if(/^(none|null)$/i.test(s))return null;
    if(/^-?\d+$/.test(s))return parseInt(s,10);
    if(/^-?\d*\.\d+$/.test(s))return parseFloat(s);
    if(/^\[[\s\S]*\]$/.test(s)){
      var inner=s.slice(1,-1).trim();if(!inner)return[];
      return splitTop(inner).map(parseScalar);
    }
    return s; /* bare word / date / identifier-like value stays a string */
  }
  function splitTop(s){
    var parts=[],depth=0,q=null,cur="";
    for(var i=0;i<s.length;i++){var ch=s[i];
      if(q){cur+=ch;if(ch===q)q=null;continue;}
      if(ch==="'"||ch==='"'){q=ch;cur+=ch;continue;}
      if(ch==="["||ch==="(")depth++;
      if(ch==="]"||ch===")")depth--;
      if(ch===","&&depth===0){parts.push(cur);cur="";}else cur+=ch;}
    if(depth!==0||q)throw new Error("Unbalanced brackets/quotes in vars header: '"+s+"'");
    if(cur.trim())parts.push(cur);
    return parts.map(function(x){return x.trim();}).filter(Boolean);
  }
  function parseVarsHeader(head){
    var lines=head.split("\n").map(function(l){return l.trim();}).filter(Boolean);
    lines.forEach(function(line){
      var m=line.match(/^vars?\s*:\s*([\s\S]*)$/i);
      var body=m?m[1]:line;
      if(/^\{[\s\S]*\}$/.test(body)){ /* JSON vars */
        var obj;try{obj=JSON.parse(body);}catch(e){throw new Error("vars header looks like JSON but does not parse: "+e.message);}
        Object.keys(obj).forEach(function(k){setVar(k,obj[k]);});
        return;
      }
      splitTop(body).forEach(function(pair){
        var pm=pair.match(/^([A-Za-z_]\w*)\s*=\s*([\s\S]+)$/);
        if(!pm)throw new Error("Vars header entry '"+pair+"' is not name=value — use e.g. vars: start_date=2026-01-01, env=prod, cols=[order_id, total].");
        setVar(pm[1],parseScalar(pm[2]));
      });
    });
  }
  function setVar(k,v){
    if(Object.prototype.hasOwnProperty.call(vars,k))throw new Error("Var '"+k+"' is set twice in the header — keep one value.");
    vars[k]=v;varOrder.push(k);
  }
  if(sep&&/^\s*vars?\s*:/im.test(sep[1])){
    parseVarsHeader(sep[1]);template=sep[2];
    detected="vars header ("+varOrder.join(", ")+") + Jinja template";
  }else if(/^\s*vars?\s*:/i.test(raw)){
    throw new Error("Found a vars: header but no template — add a --- line after the vars, then the template SQL below it.");
  }else{
    detected=/\{\{|\{%/.test(raw)?"raw dbt Jinja template pasted (no vars header)":"plain SQL with no Jinja tags";
  }
  if(!/\{\{|\{%|\{#/.test(template)&&!/^\s*(select|with|create|insert|merge|update|delete)\b/im.test(template))
    throw new Error("No Jinja tags ({{ … }} / {% … %}) and no SQL found — paste a dbt model or macro, e.g. select {% for c in ['a','b'] %}{{ c }}, {% endfor %}1 from {{ ref('stg_orders') }}.");

  /* ---------- expression lexer/parser (no eval, ever) ---------- */
  function lexExpr(src){
    var toks=[],i=0;
    while(i<src.length){
      var ch=src[i];
      if(/\s/.test(ch)){i++;continue;}
      if(ch==="'"||ch==='"'){
        var j=i+1,out="";
        while(j<src.length&&src[j]!==ch){if(src[j]==="\\"&&j+1<src.length){out+=src[j+1];j+=2;}else{out+=src[j];j++;}}
        if(j>=src.length)throw new Error("Unterminated string in expression: "+src);
        toks.push({t:"str",v:out});i=j+1;continue;
      }
      if(/[0-9]/.test(ch)||(ch==="."&&/[0-9]/.test(src[i+1]||""))){
        var nm=src.slice(i).match(/^\d*\.?\d+/)[0];
        toks.push({t:"num",v:parseFloat(nm)});i+=nm.length;continue;
      }
      if(/[A-Za-z_]/.test(ch)){
        var wm=src.slice(i).match(/^[A-Za-z_]\w*/)[0];
        toks.push({t:"name",v:wm});i+=wm.length;continue;
      }
      var two=src.slice(i,i+2);
      if(["==","!=","<=",">="].indexOf(two)>=0){toks.push({t:"op",v:two});i+=2;continue;}
      if("<>~+|(),.[]=:%-*".indexOf(ch)>=0){toks.push({t:"op",v:ch});i++;continue;}
      throw new Error("Unsupported character '"+ch+"' in expression '"+src+"' — supported: strings, numbers, lists, var()/ref()/source()/config(), macros, filters (|upper …), ~, comparisons, and/or/not, in, is defined.");
    }
    toks.push({t:"end",v:""});
    return toks;
  }
  var FILTERS={upper:1,lower:1,title:1,trim:1,join:1,default:1,length:1,replace:1,int:1,string:1};
  function parseExpr(src){
    var toks=lexExpr(src),pos=0;
    function peek(){return toks[pos];}
    function next(){return toks[pos++];}
    function expectOp(v){var t=next();if(t.t!=="op"||t.v!==v)throw new Error("Expected '"+v+"' in expression '"+src+"' but found '"+(t.v||"end")+"'.");}
    function parseOr(){
      var l=parseAnd();
      while(peek().t==="name"&&peek().v==="or"){next();l={k:"or",l:l,r:parseAnd()};}
      return l;
    }
    function parseAnd(){
      var l=parseNot();
      while(peek().t==="name"&&peek().v==="and"){next();l={k:"and",l:l,r:parseNot()};}
      return l;
    }
    function parseNot(){
      if(peek().t==="name"&&peek().v==="not"){next();return{k:"not",x:parseNot()};}
      return parseCmp();
    }
    function parseCmp(){
      var l=parseConcat();
      var t=peek();
      if(t.t==="name"&&t.v==="is"){
        next();var neg=false;
        if(peek().t==="name"&&peek().v==="not"){next();neg=true;}
        var d=next();
        if(!(d.t==="name"&&d.v==="defined"))throw new Error("Only 'is defined' / 'is not defined' tests are supported — got 'is "+(neg?"not ":"")+(d.v||"")+"' in '"+src+"'.");
        return{k:"defined",x:l,neg:neg};
      }
      if(t.t==="name"&&t.v==="in"){next();return{k:"in",l:l,r:parseConcat()};}
      if(t.t==="name"&&t.v==="not"&&toks[pos+1]&&toks[pos+1].v==="in"){next();next();return{k:"notin",l:l,r:parseConcat()};}
      if(t.t==="op"&&["==","!=","<",">","<=",">="].indexOf(t.v)>=0){next();return{k:"cmp",op:t.v,l:l,r:parseConcat()};}
      /* inline if:  value if cond  /  value if cond else other */
      if(t.t==="name"&&t.v==="if"){
        next();var cond=parseOr(),els={k:"lit",v:""};
        if(peek().t==="name"&&peek().v==="else"){next();els=parseOr();}
        return{k:"ternary",cond:cond,then:l,els:els};
      }
      return l;
    }
    function parseConcat(){
      var l=parseAdd();
      while(peek().t==="op"&&peek().v==="~"){next();l={k:"concat",l:l,r:parseAdd()};}
      return l;
    }
    function parseAdd(){
      var l=parseUnary();
      while(peek().t==="op"&&(peek().v==="+"||peek().v==="-"||peek().v==="*"||peek().v==="%")){
        var op=next().v;l={k:"arith",op:op,l:l,r:parseUnary()};}
      return l;
    }
    function parseUnary(){
      if(peek().t==="op"&&peek().v==="-"){next();return{k:"neg",x:parseUnary()};}
      return parseFilter();
    }
    function parseFilter(){
      var x=parsePrimary();
      while(peek().t==="op"&&peek().v==="|"){
        next();var f=next();
        if(f.t!=="name")throw new Error("Expected a filter name after '|' in '"+src+"'.");
        if(!FILTERS[f.v])throw new Error("Filter '"+f.v+"' is not supported in this sandbox — supported: upper, lower, title, trim, join(sep), default(value), length, replace(a,b), int, string. Refusing to guess its output.");
        var args=[];
        if(peek().t==="op"&&peek().v==="("){next();args=parseArgs();}
        x={k:"filter",name:f.v,x:x,args:args};
      }
      return x;
    }
    function parseArgs(){
      var args=[];
      if(peek().t==="op"&&peek().v===")"){next();return args;}
      for(;;){
        /* keyword arg name=value (config) */
        if(peek().t==="name"&&toks[pos+1]&&toks[pos+1].t==="op"&&toks[pos+1].v==="="){
          var kn=next().v;next();args.push({kw:kn,node:parseOr()});
        }else args.push({node:parseOr()});
        var t=next();
        if(t.t==="op"&&t.v===")")break;
        if(!(t.t==="op"&&t.v===","))throw new Error("Expected ',' or ')' in argument list of '"+src+"'.");
      }
      return args;
    }
    function parsePrimary(){
      var t=next();
      if(t.t==="str"||t.t==="num")return{k:"lit",v:t.v};
      if(t.t==="op"&&t.v==="("){var e=parseOr();expectOp(")");return e;}
      if(t.t==="op"&&t.v==="["){
        var items=[];
        if(!(peek().t==="op"&&peek().v==="]")){
          for(;;){items.push(parseOr());
            var s=next();
            if(s.t==="op"&&s.v==="]")break;
            if(!(s.t==="op"&&s.v===","))throw new Error("Expected ',' or ']' in list literal in '"+src+"'.");}}
        else next();
        return{k:"list",items:items};
      }
      if(t.t==="name"){
        if(t.v==="true"||t.v==="True")return{k:"lit",v:true};
        if(t.v==="false"||t.v==="False")return{k:"lit",v:false};
        if(t.v==="none"||t.v==="None"||t.v==="null")return{k:"lit",v:null};
        if(peek().t==="op"&&peek().v==="("){
          next();return{k:"call",name:t.v,args:parseArgs()};
        }
        var node={k:"name",v:t.v};
        while(peek().t==="op"&&peek().v==="."){
          next();var attr=next();
          if(attr.t!=="name")throw new Error("Expected attribute name after '.' in '"+src+"'.");
          node={k:"attr",obj:node,attr:attr.v};
        }
        if(peek().t==="op"&&peek().v==="["){
          next();var idx=parseOr();expectOp("]");
          node={k:"index",obj:node,idx:idx};
        }
        return node;
      }
      throw new Error("Cannot parse expression '"+src+"' near '"+(t.v||"end")+"' — supported: literals, lists, names from vars/{% set %}/loop, var()/ref()/source()/config(), macro calls, filters, ~, comparisons, and/or/not.");
    }
    var ast=parseOr();
    if(peek().t!=="end")throw new Error("Trailing tokens in expression '"+src+"' near '"+peek().v+"' — check parentheses/commas; nothing after a complete expression is ignored.");
    return ast;
  }

  /* ---------- template tokenizer + block parser ---------- */
  function tokenizeTemplate(tpl){
    var nodes=[],i=0,trimNextLeft=false;
    var re=/\{\{-?|\{%-?|\{#-?/;
    while(i<tpl.length){
      var rest=tpl.slice(i),m=rest.match(re);
      if(!m){pushText(rest);break;}
      var idx=m.index,open=m[0];
      pushText(rest.slice(0,idx));
      var kind=open[1]==="{"?"expr":open[1]==="%"?"stmt":"comment";
      var close=kind==="expr"?/\-?\}\}/:kind==="stmt"?/\-?%\}/:/\-?#\}/;
      var after=rest.slice(idx+open.length),cm=after.match(close);
      if(!cm)throw new Error("Unclosed "+open+" tag near '"+rest.slice(idx,idx+60).replace(/\n/g," ")+"' — every {{ needs }}, every {% needs %}.");
      var body=after.slice(0,cm.index);
      var trimLeft=open.charAt(open.length-1)==="-";
      var trimRight=cm[0].charAt(0)==="-";
      if(trimLeft&&nodes.length&&nodes[nodes.length-1].k==="text")
        nodes[nodes.length-1].v=nodes[nodes.length-1].v.replace(/\s+$/,"");
      if(kind!=="comment")nodes.push({k:kind,v:body.trim()});
      trimNextLeft=trimRight;
      i=i+idx+open.length+cm.index+cm[0].length;
    }
    function pushText(s){
      if(trimNextLeft){s=s.replace(/^\s+/,"");trimNextLeft=false;}
      if(s)nodes.push({k:"text",v:s});
    }
    return nodes;
  }
  var flat=tokenizeTemplate(template);
  var SUPPORTED_STMT={set:1,for:1,endfor:1,if:1,elif:1,else:1,endif:1,macro:1,endmacro:1};
  function parseBlocks(nodes,start,stops){
    var out=[],i=start;
    while(i<nodes.length){
      var n=nodes[i];
      if(n.k==="stmt"){
        var kw=(n.v.match(/^([A-Za-z_]\w*)/)||[])[1]||"";
        if(stops&&stops.indexOf(kw)>=0)return{nodes:out,next:i,stop:kw};
        if(!SUPPORTED_STMT[kw])
          throw new Error("Statement '{% "+n.v+" %}' is not supported in this sandbox — supported: set, for/endfor, if/elif/else/endif, macro/endmacro. (extends/import/include/do/filter/namespace etc. need a real dbt/Jinja run; refusing to fake them.)");
        if(kw==="for"){
          var fm=n.v.match(/^for\s+([A-Za-z_]\w*)\s+in\s+([\s\S]+)$/);
          if(!fm)throw new Error("Malformed for tag '{% "+n.v+" %}' — use {% for x in [a, b] %} or {% for x in cols %}.");
          var body=parseBlocks(nodes,i+1,["endfor","else"]);
          var elseBody=null,j=body.next;
          if(body.stop==="else"){
            var eb=parseBlocks(nodes,j+1,["endfor"]);elseBody=eb.nodes;j=eb.next;
          }
          if(j>=nodes.length)throw new Error("{% for "+fm[1]+" %} has no {% endfor %}.");
          out.push({k:"for",varName:fm[1],iter:parseExpr(fm[2]),body:body.nodes,elseBody:elseBody});
          i=j+1;continue;
        }
        if(kw==="if"){
          var branches=[],condSrc=n.v.replace(/^if\s+/,"");
          if(condSrc===n.v)throw new Error("Malformed if tag '{% "+n.v+" %}' — use {% if env == 'prod' %}.");
          var cur=parseBlocks(nodes,i+1,["elif","else","endif"]);
          branches.push({cond:parseExpr(condSrc),body:cur.nodes});
          var jj=cur.next,elseB=null;
          while(jj<nodes.length&&cur.stop==="elif"){
            var cs=nodes[jj].v.replace(/^elif\s+/,"");
            cur=parseBlocks(nodes,jj+1,["elif","else","endif"]);
            branches.push({cond:parseExpr(cs),body:cur.nodes});jj=cur.next;
          }
          if(jj<nodes.length&&cur.stop==="else"){
            cur=parseBlocks(nodes,jj+1,["endif"]);elseB=cur.nodes;jj=cur.next;
          }
          if(jj>=nodes.length)throw new Error("{% if %} has no {% endif %}.");
          out.push({k:"if",branches:branches,elseBody:elseB});
          i=jj+1;continue;
        }
        if(kw==="macro"){
          var mm=n.v.match(/^macro\s+([A-Za-z_]\w*)\s*\(([^)]*)\)$/);
          if(!mm)throw new Error("Malformed macro tag '{% "+n.v+" %}' — use {% macro col_list(cols, prefix='') %}.");
          var params=mm[2].trim()?splitTop(mm[2]).map(function(p){
            var pm=p.match(/^([A-Za-z_]\w*)\s*(?:=\s*([\s\S]+))?$/);
            if(!pm)throw new Error("Macro parameter '"+p+"' is not name or name=default.");
            return{name:pm[1],def:pm[2]!==undefined?parseExpr(pm[2]):null};
          }):[];
          var mb=parseBlocks(nodes,i+1,["endmacro"]);
          if(mb.next>=nodes.length)throw new Error("{% macro "+mm[1]+" %} has no {% endmacro %}.");
          out.push({k:"macroDef",name:mm[1],params:params,body:mb.nodes});
          i=mb.next+1;continue;
        }
        if(kw==="set"){
          var sm=n.v.match(/^set\s+([A-Za-z_]\w*)\s*=\s*([\s\S]+)$/);
          if(!sm)throw new Error("Malformed set tag '{% "+n.v+" %}' — use {% set x = expression %}. (Block set {% set x %}…{% endset %} is not supported.)");
          out.push({k:"set",name:sm[1],expr:parseExpr(sm[2])});
          i++;continue;
        }
        throw new Error("Unexpected '{% "+n.v+" %}' with no matching opening tag.");
      }
      if(n.k==="expr"){out.push({k:"output",expr:parseExpr(n.v),src:n.v});i++;continue;}
      out.push(n);i++;
    }
    return{nodes:out,next:i,stop:null};
  }
  var tree=parseBlocks(flat,0,null).nodes;

  /* ---------- evaluator ---------- */
  var macros={},refs=[],sources=[],configs=[],unsetVars=[],usedVars=[];
  var UNSET={__unset:true};
  function truthy(v){return v!==UNSET&&v!==null&&v!==undefined&&v!==false&&v!==""&&v!==0&&!(Array.isArray(v)&&v.length===0);}
  function stringify(v){
    if(v===UNSET)return "";
    if(v===null||v===undefined)return "None";
    if(v===true)return "True";if(v===false)return "False";
    if(Array.isArray(v))return "["+v.map(function(x){return typeof x==="string"?"'"+x+"'":stringify(x);}).join(", ")+"]";
    return String(v);
  }
  function lookup(scope,name){
    for(var s=scope;s;s=s.parent)
      if(Object.prototype.hasOwnProperty.call(s.vars,name))return s.vars[name];
    if(Object.prototype.hasOwnProperty.call(vars,name)){
      if(usedVars.indexOf(name)<0)usedVars.push(name);
      return vars[name];
    }
    return UNSET;
  }
  function evalNode(node,scope){
    var i,a,b;
    switch(node.k){
      case "lit":return node.v;
      case "list":return node.items.map(function(x){return evalNode(x,scope);});
      case "name":
        var v=lookup(scope,node.v);
        if(v===UNSET)throw new Error("Name '"+node.v+"' is not defined — define it in the vars: header, with {% set "+node.v+" = … %}, as a loop variable, or guard it with 'is defined' / |default(…). Undefined names are never rendered as empty silently.");
        return v;
      case "attr":
        if(node.obj.k==="name"&&node.obj.v==="loop"){
          var loop=lookup(scope,"loop");
          if(loop===UNSET)throw new Error("loop."+node.attr+" used outside a {% for %} loop.");
          if(!(node.attr in loop))throw new Error("loop."+node.attr+" is not supported — use loop.index, loop.index0, loop.first, loop.last, loop.length.");
          return loop[node.attr];
        }
        throw new Error("Attribute access is only supported for loop.* in this sandbox — got '."+node.attr+"'. Pass plain values/lists via vars: instead of objects.");
      case "index":
        a=evalNode(node.obj,scope);b=evalNode(node.idx,scope);
        if(Array.isArray(a)||typeof a==="string"){
          var ix=b<0?a.length+b:b;
          if(ix<0||ix>=a.length)throw new Error("Index "+b+" is out of range for a list of length "+a.length+".");
          return a[ix];
        }
        throw new Error("Indexing [...] is only supported on lists/strings in this sandbox.");
      case "defined":
        var defined=true;
        try{var dv=evalNode(node.x,scope);if(dv===UNSET)defined=false;}
        catch(e){if(/is not defined/.test(e.message))defined=false;else throw e;}
        return node.neg?!defined:defined;
      case "not":return !truthy(evalNode(node.x,scope));
      case "and":a=evalNode(node.l,scope);return truthy(a)?evalNode(node.r,scope):a;
      case "or":a=evalNode(node.l,scope);return truthy(a)?a:evalNode(node.r,scope);
      case "ternary":return truthy(evalNode(node.cond,scope))?evalNode(node.then,scope):evalNode(node.els,scope);
      case "neg":a=evalNode(node.x,scope);
        if(typeof a!=="number")throw new Error("Unary minus needs a number, got '"+stringify(a)+"'.");
        return -a;
      case "concat":return stringify(evalNode(node.l,scope))+stringify(evalNode(node.r,scope));
      case "arith":
        a=evalNode(node.l,scope);b=evalNode(node.r,scope);
        if(node.op==="+"&&typeof a==="string"&&typeof b==="string")return a+b;
        if(typeof a!=="number"||typeof b!=="number")
          throw new Error("Operator '"+node.op+"' needs numbers (use ~ to join strings) — got '"+stringify(a)+"' and '"+stringify(b)+"'.");
        if((node.op==="%" )&&b===0)throw new Error("Modulo by zero.");
        return node.op==="+"?a+b:node.op==="-"?a-b:node.op==="*"?a*b:a%b;
      case "cmp":
        a=evalNode(node.l,scope);b=evalNode(node.r,scope);
        if(node.op==="==")return a===b;
        if(node.op==="!=")return a!==b;
        if(typeof a!==typeof b)throw new Error("Cannot compare '"+stringify(a)+"' "+node.op+" '"+stringify(b)+"' — different types.");
        return node.op==="<"?a<b:node.op===">"?a>b:node.op==="<="?a<=b:a>=b;
      case "in":case "notin":
        a=evalNode(node.l,scope);b=evalNode(node.r,scope);
        var found=Array.isArray(b)?b.indexOf(a)>=0:typeof b==="string"&&typeof a==="string"?b.indexOf(a)>=0:null;
        if(found===null)throw new Error("'in' needs a list or string on the right — got '"+stringify(b)+"'.");
        return node.k==="in"?found:!found;
      case "filter":return applyFilter(node,scope);
      case "call":return evalCall(node,scope);
    }
    throw new Error("Internal: unknown expression node "+node.k);
  }
  function applyFilter(node,scope){
    var args=node.args.map(function(a){return evalNode(a.node,scope);});
    if(node.name==="default"){
      var v;
      try{v=evalNode(node.x,scope);}catch(e){
        if(/is not defined/.test(e.message))return args.length?args[0]:"";
        throw e;}
      if(v===UNSET||v===null||v===undefined||v==="")return args.length?args[0]:"";
      return v;
    }
    var x=evalNode(node.x,scope);
    switch(node.name){
      case "upper":return stringify(x).toUpperCase();
      case "lower":return stringify(x).toLowerCase();
      case "trim":return stringify(x).trim();
      case "title":return stringify(x).replace(/\w\S*/g,function(w){return w.charAt(0).toUpperCase()+w.slice(1).toLowerCase();});
      case "length":
        if(Array.isArray(x)||typeof x==="string")return x.length;
        throw new Error("|length needs a list or string, got '"+stringify(x)+"'.");
      case "join":
        if(!Array.isArray(x))throw new Error("|join needs a list — got '"+stringify(x)+"'. Define it as vars: cols=[a, b].");
        return x.map(stringify).join(args.length?stringify(args[0]):"");
      case "replace":
        if(args.length!==2)throw new Error("|replace(old, new) needs exactly two arguments.");
        return stringify(x).split(stringify(args[0])).join(stringify(args[1]));
      case "int":
        var n=parseInt(stringify(x),10);
        if(isNaN(n))throw new Error("|int could not parse '"+stringify(x)+"'.");
        return n;
      case "string":return stringify(x);
    }
    throw new Error("Filter '"+node.name+"' is not supported.");
  }
  function evalCall(node,scope){
    var name=node.name;
    function posArgs(){return node.args.filter(function(a){return!a.kw;}).map(function(a){return evalNode(a.node,scope);});}
    if(name==="var"){
      if(node.args.some(function(a){return a.kw;}))throw new Error("var() takes no keyword arguments — use var('name', default).");
      var args=posArgs();
      if(args.length<1||args.length>2||typeof args[0]!=="string")
        throw new Error("var() takes var('name') or var('name', default) — got "+args.length+" argument(s).");
      if(Object.prototype.hasOwnProperty.call(vars,args[0])){
        if(usedVars.indexOf(args[0])<0)usedVars.push(args[0]);
        return vars[args[0]];
      }
      var setVal=lookup(scope,args[0]);
      if(setVal!==UNSET)return setVal;
      if(args.length===2)return args[1];
      if(unsetVars.indexOf(args[0])<0)unsetVars.push(args[0]);
      return "<unset:"+args[0]+">";
    }
    if(name==="ref"){
      var ra=posArgs(),rkw={};
      node.args.forEach(function(a){if(a.kw)rkw[a.kw]=evalNode(a.node,scope);});
      Object.keys(rkw).forEach(function(k){if(k!=="version")throw new Error("ref() keyword '"+k+"' is not supported — only version= is, e.g. ref('fct_orders', version=2).");});
      if(ra.length<1||ra.length>2||ra.some(function(x){return typeof x!=="string";}))
        throw new Error("ref() takes ref('model') or ref('package','model') with string names.");
      var rel=ra[ra.length-1];
      if(rkw.version!==undefined){
        if(!/^\d+$/.test(String(rkw.version)))throw new Error("ref() version must be a positive integer, got '"+rkw.version+"'.");
        rel=rel+"_v"+rkw.version;
      }
      if(refs.indexOf(rel)<0)refs.push(rel);
      return rel;
    }
    if(name==="source"){
      if(node.args.some(function(a){return a.kw;}))throw new Error("source() takes no keyword arguments — use source('source_name','table_name').");
      var sa=posArgs();
      if(sa.length!==2||sa.some(function(x){return typeof x!=="string";}))
        throw new Error("source() takes source('source_name','table_name') — exactly two strings.");
      var srel=sa[0]+"."+sa[1];
      if(sources.indexOf(srel)<0)sources.push(srel);
      return srel;
    }
    if(name==="config"){
      var parts=node.args.map(function(a){
        return (a.kw?a.kw+"=":"")+stringify(evalNode(a.node,scope));});
      var cfg="config("+parts.join(", ")+")";
      configs.push(cfg);
      return "-- "+cfg+"  (dbt consumes this; it emits no SQL)";
    }
    if(name==="range"){
      if(node.args.some(function(a){return a.kw;}))throw new Error("range() takes no keyword arguments — use range(start, stop[, step]).");
      var ga=posArgs();
      if(ga.length<1||ga.length>3||ga.some(function(x){return typeof x!=="number";}))
        throw new Error("range() takes range(stop) or range(start, stop[, step]) with numbers.");
      var start=ga.length===1?0:ga[0],stop=ga.length===1?ga[0]:ga[1],step=ga.length===3?ga[2]:1;
      if(step===0)throw new Error("range() step cannot be 0.");
      var out=[];
      for(var i=start;step>0?i<stop:i>stop;i+=step){out.push(i);if(out.length>10000)throw new Error("range() would produce over 10,000 items — refusing to render that loop.");}
      return out;
    }
    if(macros[name]){
      var macro=macros[name],margs=posArgs(),kw={};
      node.args.forEach(function(a){if(a.kw)kw[a.kw]=evalNode(a.node,scope);});
      var child={vars:{},parent:scope};
      macro.params.forEach(function(p,idx){
        if(idx<margs.length)child.vars[p.name]=margs[idx];
        else if(p.name in kw)child.vars[p.name]=kw[p.name];
        else if(p.def)child.vars[p.name]=evalNode(p.def,scope);
        else throw new Error("Macro '"+name+"' is missing required argument '"+p.name+"' (parameters: "+macro.params.map(function(q){return q.name;}).join(", ")+").");
      });
      if(margs.length>macro.params.length)
        throw new Error("Macro '"+name+"' takes "+macro.params.length+" argument(s) but got "+margs.length+".");
      Object.keys(kw).forEach(function(k){
        if(!macro.params.some(function(p){return p.name===k;}))
          throw new Error("Macro '"+name+"' has no parameter '"+k+"'.");});
      return renderNodes(macro.body,child).trim();
    }
    throw new Error("Function '"+name+"()' is not supported in this sandbox — supported: var(), ref(), source(), config(), range(), and macros you define with {% macro %}. dbt_utils.* / adapter.* / env_var() etc. need a real dbt run; refusing to fake their output.");
  }
  var renderDepth=0;
  function renderNodes(nodes,scope){
    if(++renderDepth>200)throw new Error("Template nesting/recursion is over 200 levels — a macro is probably calling itself.");
    var out="";
    try{
      nodes.forEach(function(n){
        if(n.k==="text")out+=n.v;
        else if(n.k==="output")out+=stringify(evalNode(n.expr,scope));
        else if(n.k==="set")scope.vars[n.name]=evalNode(n.expr,scope);
        else if(n.k==="macroDef")macros[n.name]={params:n.params,body:n.body};
        else if(n.k==="for"){
          var items=evalNode(n.iter,scope);
          if(typeof items==="string")items=items.split("");
          if(!Array.isArray(items))
            throw new Error("{% for "+n.varName+" in … %} needs a list (or range(n)) — got '"+stringify(items)+"'. Define lists as vars: cols=[a, b] or inline [a, b].");
          if(items.length>10000)throw new Error("Loop would render "+items.length+" iterations — capped at 10,000.");
          if(!items.length&&n.elseBody)out+=renderNodes(n.elseBody,scope);
          items.forEach(function(item,idx){
            var child={vars:{loop:{index:idx+1,index0:idx,first:idx===0,last:idx===items.length-1,length:items.length}},parent:scope};
            child.vars[n.varName]=item;
            out+=renderNodes(n.body,child);
          });
        }
        else if(n.k==="if"){
          var done=false;
          n.branches.forEach(function(br){
            if(!done&&truthy(evalNode(br.cond,scope))){out+=renderNodes(br.body,scope);done=true;}});
          if(!done&&n.elseBody)out+=renderNodes(n.elseBody,scope);
        }
      });
    }finally{renderDepth--;}
    return out;
  }
  var rendered=renderNodes(tree,{vars:{},parent:null});

  var out=[];
  out.push("Detected: "+detected+" — rendered with a sandboxed Jinja subset (hand-written parser, no eval).");
  out.push("Assumptions: ref('x') renders as relation x; source('a','b') as a.b (real dbt resolves database/schema/alias from the project); config() is shown as a comment because dbt consumes it and emits no SQL.");
  if(unsetVars.length)
    out.push("⚠ Unset var(s): "+unsetVars.join(", ")+" — rendered as <unset:name> placeholders. Add them to a vars: header (vars: "+unsetVars.map(function(v){return v+"=…";}).join(", ")+") or give var() a default; in real dbt an unset var without default fails compilation.");
  out.push("","--- rendered SQL ---",rendered.replace(/\n{3,}/g,"\n\n").trim(),"--- end ---","");
  out.push("Vars used: "+(usedVars.length?usedVars.map(function(v){return v+"="+stringify(vars[v]);}).join(", "):"(none)"));
  out.push("Refs: "+(refs.length?refs.join(", "):"(none)")+"   Sources: "+(sources.length?sources.join(", "):"(none)"));
  out.push("Config: "+(configs.length?configs.join(" ; "):"(none)"));
  var macroNames=Object.keys(macros);
  out.push("Macros defined: "+(macroNames.length?macroNames.join(", "):"(none)"));
  out.push("Supported subset: var/ref/source/config/range, set, macro, for (+loop.*), if/elif/else, filters upper/lower/title/trim/join/default/length/replace/int/string, ~, comparisons, and/or/not/in/is defined. Anything else fails loudly above instead of rendering a guess.");
  return out.join("\n");
 }});
