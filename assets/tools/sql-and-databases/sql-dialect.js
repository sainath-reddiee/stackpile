/* Stackpile tool: sql-dialect (SQL & Databases). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sql-dialect",{id:"sql-dialect",cat:"SQL & Databases",name:"SQL Dialect Converter",desc:"Translate common constructs between Snowflake, BigQuery and Postgres: DATEADD and DATEDIFF (TIMESTAMP or DATE variants), TOP and FETCH to LIMIT, NVL/ISNULL/IFF, ILIKE, :: casts, type names and current-time functions, with a change log. Strings, comments and quoted identifiers are never touched.",
 sample:"SELECT TOP 10 customer_id, SUM(total) FROM orders WHERE name ILIKE 'a%' AND placed_on >= DATEADD(day, -7, CURRENT_TIMESTAMP)",
 extras:'<label class="f" for="sdDir">Direction</label><select id="sdDir"><option value="sf-bq">Snowflake → BigQuery</option><option value="bq-sf">BigQuery → Snowflake</option><option value="sf-pg">Snowflake → Postgres</option></select>',
 run:(function(){
   /* ---------- masking: strings, quoted identifiers and comments never reach the rewrite rules ---------- */
   function mask(sql){
     var store=[];
     var re=/(--[^\n]*|\/\*[\s\S]*?\*\/)|(\$\$[\s\S]*?\$\$|'(?:[^']|'')*'|"(?:[^"]|"")*"|`[^`]*`)/g;
     var out=sql.replace(re,function(m,c){var k=store.push(m)-1;return "\u0001"+(c?"C":"S")+k+"\u0002";});
     return {s:out,store:store};
   }
   function unmask(s,store){return s.replace(/\u0001[CS](\d+)\u0002/g,function(m,k){return store[+k];});}
   /* ---------- small parsing helpers on the masked text ---------- */
   function matchFwd(s,i){var d=0;for(var k=i;k<s.length;k++){if(s[k]==="(")d++;else if(s[k]===")"){d--;if(d===0)return k;}}return -1;}
   function matchBack(s,i){var d=0;for(var k=i;k>=0;k--){if(s[k]===")")d++;else if(s[k]==="("){d--;if(d===0)return k;}}return -1;}
   function splitArgs(str){
     var out=[],d=0,cur="";
     for(var i=0;i<str.length;i++){var c=str[i];
       if(c==="("||c==="[")d++;else if(c===")"||c==="]")d--;
       if(c===","&&d===0){out.push(cur.trim());cur="";}else cur+=c;}
     out.push(cur.trim());return out;
   }
   /* start index of the operand that ends at `end` (identifier chain, call, parenthesised group or masked literal); -1 if none */
   function operandBack(s,end){
     var k=end;while(k>0&&/\s/.test(s[k-1]))k--;
     if(k===0)return -1;
     for(;;){
       if(s[k-1]===")"){var o=matchBack(s,k-1);if(o<0)return -1;k=o;while(k>0&&/[\w$]/.test(s[k-1]))k--;}
       else if(s[k-1]==="\u0002"){var q=s.lastIndexOf("\u0001",k-1);if(q<0)return -1;k=q;}
       else if(/[\w$]/.test(s[k-1])){while(k>0&&/[\w$]/.test(s[k-1]))k--;}
       else return -1;
       if(k>0&&(s[k-1]==="."||s[k-1]===":"))k--;else break;
     }
     return k;
   }
   function operandFwd(s,start){
     var k=start;while(k<s.length&&/\s/.test(s[k]))k++;
     if(s[k]==="-"||s[k]==="+")k++;
     if(s[k]==="\u0001"){var e=s.indexOf("\u0002",k);return e<0?-1:e+1;}
     if(s[k]==="("){var c=matchFwd(s,k);return c<0?-1:c+1;}
     var m=/^[\w$.]+/.exec(s.slice(k));if(!m)return -1;k+=m[0].length;
     var k2=k;while(k2<s.length&&/\s/.test(s[k2]))k2++;
     if(s[k2]==="("){var c2=matchFwd(s,k2);return c2<0?-1:c2+1;}
     return k;
   }
   function trimEnd(s,e){for(;;){var m=s.slice(0,e).match(/(\s+|\u0001C\d+\u0002)$/);if(!m)return e;e-=m[0].length;}}
   function paren(x){
     if(/^[\w$.]+$/.test(x)||/^\u0001S\d+\u0002$/.test(x))return x;
     var o=x.indexOf("(");
     if(/^[\w$.]+\(/.test(x)&&o>0&&matchFwd(x,o)===x.length-1)return x;
     return "("+x+")";
   }
   /* ---------- unit and type tables ---------- */
   var UNITS={year:"YEAR",years:"YEAR",yy:"YEAR",yyyy:"YEAR",y:"YEAR",yr:"YEAR",yrs:"YEAR",quarter:"QUARTER",quarters:"QUARTER",qq:"QUARTER",q:"QUARTER",month:"MONTH",months:"MONTH",mm:"MONTH",mon:"MONTH",mons:"MONTH",week:"WEEK",weeks:"WEEK",wk:"WEEK",ww:"WEEK",w:"WEEK",day:"DAY",days:"DAY",dd:"DAY",d:"DAY",hour:"HOUR",hours:"HOUR",hh:"HOUR",h:"HOUR",hr:"HOUR",hrs:"HOUR",minute:"MINUTE",minutes:"MINUTE",mi:"MINUTE",min:"MINUTE",mins:"MINUTE",n:"MINUTE",second:"SECOND",seconds:"SECOND",ss:"SECOND",s:"SECOND",sec:"SECOND",secs:"SECOND",millisecond:"MILLISECOND",milliseconds:"MILLISECOND",ms:"MILLISECOND",microsecond:"MICROSECOND",microseconds:"MICROSECOND",us:"MICROSECOND"};
   var TIME_UNITS={HOUR:1,MINUTE:1,SECOND:1,MILLISECOND:1,MICROSECOND:1};
   var DATE_UNITS={YEAR:1,QUARTER:1,MONTH:1,WEEK:1,DAY:1};
   var BQ_TYPES={VARCHAR:"STRING",CHAR:"STRING",CHARACTER:"STRING",TEXT:"STRING",STRING:"STRING",NVARCHAR:"STRING",INT:"INT64",INTEGER:"INT64",BIGINT:"INT64",SMALLINT:"INT64",TINYINT:"INT64",BYTEINT:"INT64",FLOAT:"FLOAT64",FLOAT4:"FLOAT64",FLOAT8:"FLOAT64",DOUBLE:"FLOAT64","DOUBLE PRECISION":"FLOAT64",REAL:"FLOAT64",NUMBER:"NUMERIC",NUMERIC:"NUMERIC",DECIMAL:"NUMERIC",BOOLEAN:"BOOL",TIMESTAMP_NTZ:"DATETIME",TIMESTAMP_LTZ:"TIMESTAMP",TIMESTAMP_TZ:"TIMESTAMP",BINARY:"BYTES",VARBINARY:"BYTES"};
   var SF_TYPES={STRING:"VARCHAR",INT64:"BIGINT",FLOAT64:"FLOAT",BOOL:"BOOLEAN",BYTES:"BINARY",DATETIME:"TIMESTAMP_NTZ",NUMERIC:"NUMBER(38, 9)"};
   var TYPE_TAIL="([A-Za-z_]\\w*(?:\\s+(?:PRECISION|VARYING))?)(\\s*\\(\\s*\\d+(?:\\s*,\\s*\\d+)?\\s*\\))?";
   function mapType(name,args,table,dropArgs){
     var base=name.replace(/\s+/g," ").toUpperCase(),t=table[base];
     if(!t)return name.toUpperCase()+(args||"");
     var keep="";
     if(!dropArgs&&args&&t==="NUMERIC"){var pm=/\d+/.exec(args);if(pm&&parseInt(pm[0],10)<=29)keep=args.replace(/\s+/g,"").replace(",",", ");}
     return t+keep;
   }
   /* classify an expression as "ts", "date" or "?" (unknowable, e.g. a bare column) */
   function kindOf(e){
     e=e.trim();var u=e.toUpperCase();
     while(/^\(/.test(u)&&matchFwd(u,0)===u.length-1){u=u.slice(1,-1).trim();}
     if(/^(CURRENT_TIMESTAMP|NOW|SYSDATE|GETDATE|SYSDATETIME|LOCALTIMESTAMP|SYSTIMESTAMP|CURRENT_DATETIME)(\s*\(\s*\d*\s*\))?$/.test(u))return "ts";
     if(/^(CURRENT_DATE|CURDATE|TODAY)(\s*\(\s*\))?$/.test(u))return "date";
     if(/^(TRY_|SAFE_)?CAST\s*\([^]*\bAS\s+DATE\s*\)$/.test(u)||/::\s*DATE$/.test(u))return "date";
     if(/^(TRY_|SAFE_)?CAST\s*\([^]*\bAS\s+(TIMESTAMP\w*|DATETIME)\s*(\([^)]*\))?\s*\)$/.test(u)||/::\s*(TIMESTAMP\w*|DATETIME)$/.test(u))return "ts";
     if(/^(TO_DATE|TRY_TO_DATE|DATE|DATE_ADD|DATE_SUB|DATE_TRUNC)\s*\(/.test(u)&&!/^DATE_TRUNC\s*\(\s*\u0001S/.test(u))return "date";
     if(/^(TO_TIMESTAMP\w*|TRY_TO_TIMESTAMP\w*|TIMESTAMP|TIMESTAMP_ADD|TIMESTAMP_SUB|TIMESTAMP_TRUNC|DATETIME_ADD|DATETIME)\s*\(/.test(u))return "ts";
     if(/^DATE\s+\u0001S/.test(u))return "date";
     if(/^(TIMESTAMP|DATETIME)\s+\u0001S/.test(u))return "ts";
     var last=u.split(".").pop();
     if(/^[A-Z_][A-Z0-9_]*$/.test(last)&&/(^|_)(TS|AT|TIME|TIMESTAMP|DATETIME)$/.test(last))return "ts";
     return "?";
   }
   function intervalN(n){return /^[+-]?\d+$/.test(n)||/^[\w$.]+$/.test(n)?n:"("+n+")";}
   function negate(n){
     n=n.trim();
     if(/^-\s*\d+$/.test(n))return n.replace(/^-\s*/,"");
     if(/^\+?\s*\d+$/.test(n))return "-"+n.replace(/^\+\s*/,"");
     if(/^[\w$.]+$/.test(n))return "-"+n;
     return "-("+n+")";
   }

   return function(inp){
     if(!inp||!inp.trim())throw new Error("Paste SQL to convert first.");
     if(!/\b(select|insert|update|delete|merge|create|with|copy|grant)\b/i.test(inp))throw new Error("That does not look like SQL (no SELECT / INSERT / UPDATE / DELETE / MERGE / CREATE / WITH) — nothing to convert.");
     var dir=($("sdDir")&&$("sdDir").value)||"sf-bq";
     var M=mask(inp),s=M.s,store=M.store,notes=[],checks=[];
     function note(label,n){if(n)notes.push(label+(n>1?" ×"+n:""));}
     function check(msg){if(checks.indexOf(msg)<0)checks.push(msg);}
     function rep(re,to,label){var n=(s.match(re)||[]).length;if(n){s=s.replace(re,to);note(label,n);}}
     function unitOf(a){
       var t=a.trim();
       var m=/^\u0001S(\d+)\u0002$/.exec(t);if(m)t=store[+m[1]].replace(/^'|'$/g,"");
       return UNITS[t.toLowerCase()]||null;
     }
     /* replace every call NAME(...) (innermost first); fn(args,name) returns the replacement or null to leave it */
     function calls(names,fn,label){
       var re=new RegExp("\\b("+names+")\\s*\\(","gi"),ms=[],m,n=0;
       while((m=re.exec(s))){if(m.index>0&&s[m.index-1]===".")continue;ms.push({i:m.index,name:m[1],open:m.index+m[0].length-1});}
       for(var q=ms.length-1;q>=0;q--){
         var o=ms[q],close=matchFwd(s,o.open);if(close<0)continue;
         var r=fn(splitArgs(s.slice(o.open+1,close)),o.name.toUpperCase());
         if(r==null)continue;
         s=s.slice(0,o.i)+r+s.slice(close+1);n++;
       }
       if(label)note(label,n);
       return n;
     }
     function topToLimit(){
       var re=/\bSELECT\s+(DISTINCT\s+|ALL\s+)?TOP\s+(\(\s*\d+\s*\)|\d+)(\s+PERCENT)?(\s+WITH\s+TIES)?/gi,ms=[],m,n=0;
       while((m=re.exec(s)))ms.push({i:m.index,len:m[0].length,dist:(m[1]||"").trim(),n:m[2].replace(/[()\s]/g,""),pct:m[3],ties:m[4]});
       for(var q=ms.length-1;q>=0;q--){
         var o=ms[q];
         if(o.pct||o.ties){check("TOP ... PERCENT / WITH TIES has no LIMIT equivalent; rewrite it by hand.");continue;}
         var d=0,k=o.i+o.len,end=s.length;
         for(;k<s.length;k++){var c=s[k];if(c==="(")d++;else if(c===")"){if(d===0){end=k;break;}d--;}else if(c===";"&&d===0){end=k;break;}}
         var e=trimEnd(s,end);
         s=s.slice(0,e)+" LIMIT "+o.n+s.slice(e);
         s=s.slice(0,o.i)+"SELECT"+(o.dist?" "+o.dist:"")+s.slice(o.i+o.len);
         n++;
       }
       if(n){note("TOP n → LIMIT n (moved after ORDER BY, at the end of its query)",n);if(/\b(UNION|INTERSECT|EXCEPT|MINUS)\b/i.test(s))check("TOP inside a UNION/INTERSECT/EXCEPT: LIMIT now applies to the whole set operation; check the result.");}
     }
     function castsToFn(typeMap){
       var n=0,guard=0;
       for(;;){
         var i=s.indexOf("::");if(i<0||guard++>500)break;
         var st=operandBack(s,i),tm=new RegExp("^\\s*"+TYPE_TAIL,"i").exec(s.slice(i+2));
         if(st<0||!tm){s=s.slice(0,i)+"\u0005"+s.slice(i+2);continue;}
         var operand=s.slice(st,i),ty=mapType(tm[1],tm[2],typeMap);
         s=s.slice(0,st)+"CAST("+operand+" AS "+ty+")"+s.slice(i+2+tm[0].length);n++;
       }
       s=s.replace(/\u0005/g,"::");
       note(":: cast → CAST(... AS type)",n);
     }
     function castTypes(table,label,toSafe){
       return calls("TRY_CAST|SAFE_CAST|CAST",function(a,name){
         var m=new RegExp("^([^]*)\\bAS\\s+"+TYPE_TAIL+"\\s*$","i").exec(a.join(", "));
         if(!m)return null;
         var ty=mapType(m[2],m[3],table,table===SF_TYPES);
         var fname=toSafe==="safe_if_try"?(name==="TRY_CAST"?"SAFE_CAST":name):(name==="SAFE_CAST"?"TRY_CAST":name);
         var base=m[1].replace(/\s+$/,"");
         var changed=(ty!==m[2]+(m[3]||""))||fname!==name;
         return changed?fname+"("+base+" AS "+ty+")":null;
       },label);
     }
     function nowFns(target){
       if(target==="bq"){
         rep(/\b(GETDATE|SYSDATE|NOW|SYSDATETIME|LOCALTIMESTAMP)\s*\(\s*\)/gi,"CURRENT_TIMESTAMP()","GETDATE / NOW / SYSDATE → CURRENT_TIMESTAMP()");
         rep(/\b(SYSDATE|LOCALTIMESTAMP)\b(?!\s*\()/gi,"CURRENT_TIMESTAMP()","SYSDATE → CURRENT_TIMESTAMP() (BigQuery timestamps are UTC)");
         rep(/\bCURRENT_TIMESTAMP\b(?!\s*\()/gi,"CURRENT_TIMESTAMP()","CURRENT_TIMESTAMP → CURRENT_TIMESTAMP()");
       }else if(target==="pg"){
         rep(/\b(GETDATE|SYSDATETIME)\s*\(\s*\)/gi,"NOW()","GETDATE → NOW()");
         rep(/\bSYSDATE\b(\s*\(\s*\))?/gi,"(NOW() AT TIME ZONE 'UTC')","SYSDATE → NOW() AT TIME ZONE 'UTC'");
         rep(/\b(CURRENT_TIMESTAMP|CURRENT_DATE|LOCALTIMESTAMP|CURRENT_TIME)\s*\(\s*\)/gi,"$1","CURRENT_TIMESTAMP() → CURRENT_TIMESTAMP (Postgres has no parentheses there)");
       }
     }
     function limitForms(){
       rep(/\bOFFSET\s+(\w+)\s+ROWS?\s+FETCH\s+(?:NEXT|FIRST)\s+(\w+)\s+ROWS?\s+ONLY\b/gi,"LIMIT $2 OFFSET $1","OFFSET n ROWS FETCH NEXT m ROWS ONLY → LIMIT m OFFSET n");
       rep(/\bFETCH\s+(?:NEXT|FIRST)\s+(\w+)\s+ROWS?\s+ONLY\b/gi,"LIMIT $1","FETCH FIRST n ROWS ONLY → LIMIT n");
       rep(/\bOFFSET\s+(\w+)\s+ROWS?\b/gi,"OFFSET $1","OFFSET n ROWS → OFFSET n");
     }

     if(dir==="sf-bq"){
       topToLimit();
       limitForms();
       castsToFn(BQ_TYPES);
       castTypes(BQ_TYPES,"type names → BigQuery types (VARCHAR → STRING, INT → INT64, FLOAT → FLOAT64 ...)","safe_if_try");
       calls("DATEADD|TIMESTAMPADD",function(a){
         if(a.length!==3)return null;
         var u=unitOf(a[0]);if(!u)return null;
         var n=a[1],e=a[2],k=kindOf(e),iv=intervalN(n);
         if(k==="ts"){
           if(u==="WEEK"){var wn=/^[+-]?\d+$/.test(n)?String(parseInt(n,10)*7):"("+n+" * 7)";return "TIMESTAMP_ADD("+e+", INTERVAL "+wn+" DAY)";}
           if(u==="YEAR"||u==="QUARTER"||u==="MONTH"){check("TIMESTAMP_ADD does not accept "+u+"; the result goes through DATETIME_ADD (UTC).");return "TIMESTAMP(DATETIME_ADD(DATETIME("+e+"), INTERVAL "+iv+" "+u+"))";}
           return "TIMESTAMP_ADD("+e+", INTERVAL "+iv+" "+u+")";
         }
         if(k==="date"){
           if(TIME_UNITS[u]){return "DATETIME_ADD(DATETIME("+e+"), INTERVAL "+iv+" "+u+")";}
           return "DATE_ADD("+e+", INTERVAL "+iv+" "+u+")";
         }
         if(TIME_UNITS[u])return "TIMESTAMP_ADD("+e+", INTERVAL "+iv+" "+u+")";
         if(u==="WEEK"||DATE_UNITS[u]){check("DATEADD on an expression whose type is unknown became DATE_ADD; use TIMESTAMP_ADD if it is a TIMESTAMP column (BigQuery does not mix them).");return "DATE_ADD("+e+", INTERVAL "+iv+" "+u+")";}
         return null;
       },"DATEADD → TIMESTAMP_ADD / DATE_ADD (by argument type) with INTERVAL");
       calls("DATEDIFF|TIMESTAMPDIFF",function(a){
         if(a.length!==3)return null;
         var u=unitOf(a[0]);if(!u)return null;
         var st=a[1],en=a[2],ks=kindOf(st),ke=kindOf(en),anyTs=ks==="ts"||ke==="ts",anyDate=ks==="date"||ke==="date";
         if(TIME_UNITS[u]){
           if(anyDate&&!anyTs)return "DATETIME_DIFF(DATETIME("+en+"), DATETIME("+st+"), "+u+")";
           return "TIMESTAMP_DIFF("+en+", "+st+", "+u+")";
         }
         if(anyTs&&u==="DAY")return "TIMESTAMP_DIFF("+en+", "+st+", DAY)";
         if(anyTs){
           check("DATEDIFF on timestamps with "+u+": the arguments were cast with DATE(), so the time part is ignored.");
           return "DATE_DIFF(DATE("+en+"), DATE("+st+"), "+u+")";
         }
         if(ks==="?"&&ke==="?")check("DATEDIFF on expressions of unknown type became DATE_DIFF; use TIMESTAMP_DIFF if they are TIMESTAMP columns.");
         return "DATE_DIFF("+en+", "+st+", "+u+")";
       },"DATEDIFF(unit, start, end) → DATE_DIFF / TIMESTAMP_DIFF(end, start, unit)");
       calls("DATE_TRUNC",function(a){
         if(a.length!==2)return null;
         var u=unitOf(a[0]);if(!u||!/^\u0001S/.test(a[0].trim()))return null;
         var k=kindOf(a[1]);
         if(k==="ts"&&(DATE_UNITS[u]&&u!=="DAY"||u==="DAY"||TIME_UNITS[u]))return "TIMESTAMP_TRUNC("+a[1]+", "+u+")";
         return "DATE_TRUNC("+a[1]+", "+u+")";
       },"DATE_TRUNC('unit', x) → DATE_TRUNC(x, UNIT) / TIMESTAMP_TRUNC");
       calls("NVL2",function(a){return a.length===3?"IF("+a[0]+" IS NOT NULL, "+a[1]+", "+a[2]+")":null;},"NVL2 → IF(x IS NOT NULL, a, b)");
       calls("NVL|ISNULL",function(a){return a.length===2?"IFNULL("+a[0]+", "+a[1]+")":null;},"NVL / ISNULL → IFNULL");
       calls("IFF",function(a){return a.length===3?"IF("+a.join(", ")+")":null;},"IFF → IF");
       calls("ZEROIFNULL",function(a){return a.length===1?"IFNULL("+a[0]+", 0)":null;},"ZEROIFNULL → IFNULL(x, 0)");
       calls("NULLIFZERO",function(a){return a.length===1?"NULLIF("+a[0]+", 0)":null;},"NULLIFZERO → NULLIF(x, 0)");
       /* ILIKE */
       (function(){
         var re=/\b(NOT\s+)?ILIKE\b/gi,ms=[],m,n=0;
         while((m=re.exec(s)))ms.push({i:m.index,len:m[0].length,neg:!!m[1]});
         for(var q=ms.length-1;q>=0;q--){
           var o=ms[q],st=operandBack(s,o.i),en=operandFwd(s,o.i+o.len);
           if(st<0||en<0)continue;
           var lhs=s.slice(st,o.i).trim(),rhs=s.slice(o.i+o.len,en).trim();
           if(/^ANY\b|^ALL\b/i.test(rhs)){check("ILIKE ANY / ALL has no direct BigQuery form; expand it by hand.");continue;}
           var lit=/^\u0001S(\d+)\u0002$/.exec(rhs);
           if(lit&&store[+lit[1]][0]==="'")store[+lit[1]]=store[+lit[1]].toLowerCase();else rhs="LOWER("+rhs+")";
           s=s.slice(0,st)+"LOWER("+lhs+")"+(o.neg?" NOT":"")+" LIKE "+rhs+s.slice(en);n++;
         }
         note("ILIKE → LOWER(x) LIKE LOWER(pattern) (BigQuery LIKE is case-sensitive)",n);
       })();
       if(/\bFLATTEN\s*\(/i.test(s))check("FLATTEN has no direct BigQuery form; rewrite with UNNEST over the array column (and check the VALUE/INDEX columns you use).");
      if(/(?<![\w:])\w+(?:\.\w+)*:(?![\s:=])/.test(s))check("Semi-structured variant access (col:path) was left as-is; BigQuery needs JSON_VALUE / JSON_QUERY or a typed STRUCT field instead.");
      if(/\bPIVOT\s*\(/i.test(s))check("PIVOT syntax and output aliases differ in BigQuery; check the pivot column list and generated column names by hand.");
      if(/\bMERGE\s+INTO\b/i.test(s))check("MERGE was left as-is; BigQuery MERGE syntax differs (no alias-only WHEN clauses in some forms) — verify against BigQuery docs.");
      nowFns("bq");
       if(/\|\|/.test(s))check("BigQuery || needs STRING (or BYTES) operands on both sides; wrap numbers and dates in CAST(... AS STRING).");
       if(/\bQUALIFY\b/i.test(s))check("QUALIFY is supported in BigQuery only together with a WHERE, GROUP BY or HAVING clause (add WHERE TRUE if there is none).");
     }else if(dir==="bq-sf"){
       /* backticked names: keep unquoted when every part is a plain identifier (Snowflake quoting would make them case-sensitive) */
       var bt=0;
       store.forEach(function(v,i){
         if(v[0]!=="`")return;
         var inner=v.slice(1,-1),parts=inner.split(".");
         store[i]=parts.every(function(p){return /^[A-Za-z_]\w*$/.test(p);})?parts.join("."):parts.map(function(p){return /^[A-Za-z_]\w*$/.test(p)?p:'"'+p.replace(/"/g,'""')+'"';}).join(".");
         bt++;
       });
       note("backticked names → plain identifiers (double-quoted only when needed)",bt);
       function ivParts(x){var m=/^INTERVAL\s+([^]+?)\s+([A-Za-z]+)(?:\s*\([^)]*\))?$/i.exec(x.trim());return m?{n:m[1].trim(),u:UNITS[m[2].toLowerCase()]||null}:null;}
       calls("DATE_ADD|DATE_SUB|TIMESTAMP_ADD|TIMESTAMP_SUB|DATETIME_ADD|DATETIME_SUB",function(a,name){
         if(a.length!==2)return null;var iv=ivParts(a[1]);if(!iv||!iv.u)return null;
         var n=/_SUB$/.test(name)?negate(iv.n):iv.n;
         return "DATEADD("+iv.u+", "+n+", "+a[0]+")";
       },"DATE_ADD / DATE_SUB / TIMESTAMP_ADD ... INTERVAL → DATEADD(unit, n, expr)");
       calls("DATE_DIFF|TIMESTAMP_DIFF|DATETIME_DIFF",function(a){
         if(a.length!==3)return null;var u=unitOf(a[2]);if(!u)return null;
         return "DATEDIFF("+u+", "+a[1]+", "+a[0]+")";
       },"DATE_DIFF / TIMESTAMP_DIFF(end, start, unit) → DATEDIFF(unit, start, end)");
       calls("DATE_TRUNC|TIMESTAMP_TRUNC|DATETIME_TRUNC",function(a){
         if(a.length!==2)return null;var u=unitOf(a[1]);if(!u||/^\u0001S/.test(a[1].trim()))return null;
         return "DATE_TRUNC('"+u+"', "+a[0]+")";
       },"DATE_TRUNC(x, UNIT) → DATE_TRUNC('UNIT', x)");
       castTypes(SF_TYPES,"type names → Snowflake types (STRING → VARCHAR, INT64 → BIGINT, FLOAT64 → FLOAT ...)","safe_to_try");
       calls("SAFE_DIVIDE",function(a){return a.length===2?"("+paren(a[0])+" / NULLIF("+a[1]+", 0))":null;},"SAFE_DIVIDE → x / NULLIF(y, 0)");
       calls("COUNTIF",function(a){return a.length===1?"COUNT_IF("+a[0]+")":null;},"COUNTIF → COUNT_IF");
       calls("GENERATE_UUID",function(a){return a.length===1&&a[0]===""?"UUID_STRING()":null;},"GENERATE_UUID() → UUID_STRING()");
       calls("IF",function(a){return a.length===3?"IFF("+a.join(", ")+")":null;},"IF(cond, a, b) → IFF");
       if(/\bUNNEST\b/i.test(s))check("UNNEST has no one-to-one rewrite; use LATERAL FLATTEN(input => array_col).");
       if(/\bSTRUCT\b/i.test(s))check("STRUCT constructors need OBJECT_CONSTRUCT in Snowflake.");
       if(/\bSAFE\./i.test(s))check("SAFE. prefixed functions have no Snowflake equivalent; use TRY_ variants where they exist.");
     }else{
       topToLimit();
       calls("DATEADD|TIMESTAMPADD",function(a){
         if(a.length!==3)return null;var u=unitOf(a[0]);if(!u||u==="MICROSECOND")return null;
         var n=a[1],e=a[2],mult=1,pu=u.toLowerCase();
         if(u==="QUARTER"){mult=3;pu="month";}
         var lit=/^[+-]?\d+$/.test(n);
         if(lit)return "("+e+" + INTERVAL '"+(parseInt(n,10)*mult)+" "+pu+"')";
         return "("+e+" + "+paren(n)+" * "+(mult>1?mult+" * ":"")+"INTERVAL '1 "+pu+"')";
       },"DATEADD → interval arithmetic");
       calls("DATEDIFF|TIMESTAMPDIFF",function(a){
         if(a.length!==3)return null;var u=unitOf(a[0]);if(!u)return null;
         var st=a[1],en=a[2];
         var D=function(x){return "CAST("+x+" AS DATE)";},T=function(x){return "CAST("+x+" AS TIMESTAMP)";};
         var ey=function(p,x){return "EXTRACT("+p+" FROM "+x+")";};
         if(u==="DAY")return "("+D(en)+" - "+D(st)+")";
         if(u==="WEEK"){check("DATEDIFF in weeks: Snowflake counts week boundaries, the Postgres form divides whole days by 7.");return "(("+D(en)+" - "+D(st)+") / 7)";}
         if(u==="MONTH")return "(("+ey("YEAR",en)+" - "+ey("YEAR",st)+") * 12 + ("+ey("MONTH",en)+" - "+ey("MONTH",st)+"))";
         if(u==="QUARTER")return "(("+ey("YEAR",en)+" - "+ey("YEAR",st)+") * 4 + ("+ey("QUARTER",en)+" - "+ey("QUARTER",st)+"))";
         if(u==="YEAR")return "("+ey("YEAR",en)+" - "+ey("YEAR",st)+")";
         var div={HOUR:"3600",MINUTE:"60",SECOND:"1",MILLISECOND:"0.001"}[u];
         if(!div)return null;
         check("DATEDIFF in "+u.toLowerCase()+"s: Snowflake counts unit boundaries, the Postgres form counts whole elapsed units.");
         return "FLOOR(EXTRACT(EPOCH FROM ("+T(en)+" - "+T(st)+")) / "+div+")";
       },"DATEDIFF → date subtraction / EXTRACT");
       calls("NVL2",function(a){return a.length===3?"CASE WHEN "+a[0]+" IS NOT NULL THEN "+a[1]+" ELSE "+a[2]+" END":null;},"NVL2 → CASE WHEN x IS NOT NULL");
       calls("NVL|IFNULL|ISNULL",function(a){return a.length===2?"COALESCE("+a[0]+", "+a[1]+")":null;},"NVL / IFNULL / ISNULL → COALESCE");
       calls("IFF",function(a){return a.length===3?"CASE WHEN "+a[0]+" THEN "+a[1]+" ELSE "+a[2]+" END":null;},"IFF → CASE WHEN");
       calls("ZEROIFNULL",function(a){return a.length===1?"COALESCE("+a[0]+", 0)":null;},"ZEROIFNULL → COALESCE(x, 0)");
       calls("NULLIFZERO",function(a){return a.length===1?"NULLIF("+a[0]+", 0)":null;},"NULLIFZERO → NULLIF(x, 0)");
       calls("CONCAT",function(a){
         if(a.length<2||a.some(function(x){return x==="";}))return null;
         return "("+a.map(paren).join(" || ")+")";
       },"CONCAT(a, b) → (a || b) (keeps Snowflake NULL handling: any NULL gives NULL)");
       calls("TRY_CAST",function(a){check("TRY_CAST has no Postgres equivalent; validate the value first or write a CASE with a regex test.");return null;});
       nowFns("pg");
       if(/\bQUALIFY\b/i.test(s))check("Postgres has no QUALIFY; move the window function into a subquery or CTE and filter it with WHERE.");
       if(/\bLISTAGG\s*\(/i.test(s))check("LISTAGG(x, sep) WITHIN GROUP (ORDER BY y) is STRING_AGG(x, sep ORDER BY y) in Postgres.");
      if(/\bFLATTEN\s*\(/i.test(s))check("FLATTEN has no Postgres form; rewrite with jsonb_array_elements / LATERAL joins over the JSON column.");
      if(/(?<![\w:])\w+(?:\.\w+)*:(?![\s:=])/.test(s))check("Semi-structured variant access (col:path) was left as-is; Postgres needs -> / ->> JSON operators instead.");
      if(/\bPIVOT\s*\(/i.test(s))check("Postgres has no PIVOT; rewrite with FILTER (WHERE ...) aggregates or crosstab.");
      if(/\bMERGE\s+INTO\b/i.test(s))check("MERGE was left as-is; Postgres 15+ MERGE syntax differs from Snowflake's — verify each WHEN clause.");
     }
     var out=unmask(s,store);
     if(!notes.length)notes.push("No known constructs found. The SQL may already be compatible, or it uses constructs this starter does not cover.");
     var tail="\n\n-- Converted ("+dir+"). Always test before running:\n-- • "+notes.join("\n-- • ");
     if(checks.length)tail+="\n-- Check by hand:\n-- • "+checks.join("\n-- • ");
     return out.replace(/\s+$/,"")+tail+"\n-- Dialect conversion is heuristic: data types, QUALIFY, window functions and UDFs need a human pass.";
   };
 })()});
