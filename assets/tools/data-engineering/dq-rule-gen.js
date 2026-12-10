/* Stackpile tool: dq-rule-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dq-rule-gen",{id:"dq-rule-gen",cat:"Data Engineering",name:"Data Quality Rule Generator (SodaCL · GX · dbt · SQL)",desc:"Declare rules per column once — unique, not_null, range, accepted values, freshness — and get all four artefacts: SodaCL checks, a Great Expectations validator snippet, dbt schema.yml tests, and plain SQL violation queries. Generation only: running the checks still needs your warehouse connection.",
 sample:"orders | order_id: unique, not_null | total: not_null, range 0..1000000 | status: not_null, values[placed,paid,shipped] | placed_on: not_null, freshness 26h",
 run:function(inp){
   var segs=inp.split("|").map(function(x){return x.trim();}).filter(Boolean);
   if(segs.length<2)throw new Error("Use: table | col: rule, rule | col: rule — rules: unique, not_null, range MIN..MAX, values[a,b,c], freshness 26h");
   var table=segs[0],cols=[];
   function splitRules(s){var out=[],cur="",depth=0;for(var i=0;i<s.length;i++){var ch=s[i];if(ch==="[")depth++;if(ch==="]")depth--;if(ch===","&&depth===0){out.push(cur);cur="";}else cur+=ch;}if(cur.trim())out.push(cur);return out.map(function(x){return x.trim();}).filter(Boolean);}
   segs.slice(1).forEach(function(seg){
     var m=seg.match(/^([\w]+)\s*:\s*(.+)$/);if(!m)throw new Error("Each column segment needs 'column: rule, rule' — got '"+seg+"'");
     var rules=[];
     splitRules(m[2]).forEach(function(tok){
       var low=tok.toLowerCase();
       if(low==="unique")rules.push({k:"unique"});
       else if(low==="not_null"||low==="not null")rules.push({k:"not_null"});
       else if(/^range\s/.test(low)){var rm=low.match(/^range\s+(-?[\d.]+)\.\.(-?[\d.]+)$/);if(!rm)throw new Error("Range must look like 'range 0..100' — got '"+tok+"'");rules.push({k:"range",min:rm[1],max:rm[2]});}
       else if(/^values\[/.test(low)){var vm=tok.match(/^values\[([\s\S]*)\]$/i);if(!vm)throw new Error("Values must look like values[a,b,c] — got '"+tok+"'");rules.push({k:"values",vals:vm[1].split(",").map(function(v){return v.trim();}).filter(Boolean)});}
       else if(/^freshness\s/.test(low)){var fm=low.match(/^freshness\s+(\d+)\s*(h|d)$/);if(!fm)throw new Error("Freshness must look like 'freshness 26h' or 'freshness 2d' — got '"+tok+"'");rules.push({k:"freshness",hours:fm[2]==="d"?String(parseInt(fm[1],10)*24):fm[1]});}
       else throw new Error("Unknown rule '"+tok+"' — rules: unique, not_null, range MIN..MAX, values[a,b,c], freshness 26h");
     });
     cols.push({name:m[1],rules:rules});
   });
   var soda=["checks for "+table+":"],gx=["import great_expectations as gx","","validator = batch.get_validator()  # your batch / datasource here","validator.expect_table_row_count_to_be_between(min_value=1)"],yml=["version: 2","","models:","  - name: "+table,"    columns:"],sql=["-- Run each query: anything it returns is a violation to fix, not a warning to file."];
   cols.forEach(function(c){
     var ytests=[];
     c.rules.forEach(function(r){
       if(r.k==="unique"){soda.push("  - duplicate_count("+c.name+") = 0:","      name: "+c.name+" is unique");gx.push('validator.expect_column_values_to_be_unique("'+c.name+'")');ytests.push("unique");sql.push("","-- "+c.name+" must be unique — duplicated keys:","select "+c.name+", count(*) as copies from "+table+" group by "+c.name+" having count(*) > 1;");}
       if(r.k==="not_null"){soda.push("  - missing_count("+c.name+") = 0:","      name: No nulls in "+c.name);gx.push('validator.expect_column_values_to_not_be_null("'+c.name+'")');ytests.push("not_null");sql.push("","-- "+c.name+" must not be null:","select count(*) as violations from "+table+" where "+c.name+" is null;");}
       if(r.k==="range"){soda.push("  - min("+c.name+") >= "+r.min+":","      name: "+c.name+" never below "+r.min,"  - max("+c.name+") <= "+r.max+":","      name: "+c.name+" never above "+r.max);gx.push('validator.expect_column_values_to_be_between("'+c.name+'", min_value='+r.min+", max_value="+r.max+")");sql.push("","-- "+c.name+" must stay within "+r.min+".."+r.max+":","select count(*) as violations from "+table+" where "+c.name+" < "+r.min+" or "+c.name+" > "+r.max+";");}
       if(r.k==="values"){soda.push("  - invalid_count("+c.name+") = 0:","      name: "+c.name+" holds only known values","      valid values: ["+r.vals.join(", ")+"]");gx.push('validator.expect_column_values_to_be_in_set("'+c.name+'", ['+r.vals.map(function(v){return '"'+v+'"';}).join(", ")+"])");ytests.push({accepted_values:{values:r.vals}});sql.push("","-- "+c.name+" must be one of the accepted values:","select count(*) as violations from "+table+" where "+c.name+" not in ("+r.vals.map(function(v){return "'"+v+"'";}).join(", ")+");");}
       if(r.k==="freshness"){soda.push("  - freshness("+c.name+") < "+r.hours+"h:","      name: Landed within the last "+r.hours+" hours");gx.push("# freshness: assert on max("+c.name+") in your suite — GX has no relative-time expectation;","# the SQL check below is the portable version.");sql.push("","-- "+c.name+" must have landed within "+r.hours+"h (returns STALE when it has not):","select max("+c.name+") as latest_landed,","       case when max("+c.name+") < current_timestamp - interval '"+r.hours+"' hour then 'STALE' else 'FRESH' end as status","from "+table+";");}
     });
     yml.push("      - name: "+c.name);
     if(ytests.length){
       var simple=ytests.filter(function(y){return typeof y==="string";}),complex=ytests.filter(function(y){return typeof y!=="string";});
       if(simple.length&&!complex.length)yml.push("        data_tests: ["+simple.join(", ")+"]");
       else{yml.push("        data_tests:");ytests.forEach(function(y){if(typeof y==="string")yml.push("          - "+y);else if(y.accepted_values)yml.push("          - accepted_values:","              arguments:","                values: ["+y.accepted_values.values.map(function(v){return "'"+v+"'";}).join(", ")+"]");});}
       var hasRange=c.rules.some(function(r){return r.k==="range";}),hasFresh=c.rules.some(function(r){return r.k==="freshness";});
       if(hasRange)yml.push("        # range rule: dbt core has no built-in range test — use the SQL check below as a singular test,","        # or dbt_utils.expression_is_true with expression: '>= min and <= max' on this column.");
       if(hasFresh)yml.push("        # freshness in dbt is a source property (loaded_at_field + warn_after/error_after), not a column test.");
     }
   });
   gx.push("validator.save_expectation_suite(discard_failed_expectations=False)");
   return ["════════ SODACL — checks file (e.g. checks_"+table+".yml) ════════",""].concat(soda,["","════════ GREAT EXPECTATIONS — validator snippet (Python) ════════",""],gx,["","════════ dbt — schema.yml tests ════════",""],yml,["","════════ PLAIN SQL — violation queries (any warehouse) ════════",""],sql,["","One rule set, four artefacts — keep them in the same repo so the contract,","the checks and the tests can never drift apart. Generation only: Soda, GX and","dbt still need your warehouse connection to actually run these."]).join("\n");
 }});
