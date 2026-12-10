/* Stackpile tool: json-rust (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-rust",{id:"json-rust",cat:"Developer",name:"JSON → Rust Structs",desc:"Infer serde-ready Rust structs from a JSON sample — nested objects become their own structs, arrays take their element type, and nulls become Option fields. The Rust twin of the JSON → Go / TypeScript converters.",
 sample:'{"order_id":1024,"customer":"Asha","total":249.5,"paid":true,"placed_on":"2026-12-01","tags":["etl","nightly"],"coupon":null}',
 run:function(inp){
  var data=JSON.parse(inp);if(Array.isArray(data))data=data[0];
  if(!data||typeof data!=="object")throw new Error("Paste a JSON object (or an array of objects).");
  function pascal(s){return s.split(/[^A-Za-z0-9]+/).filter(Boolean).map(function(w){return w.charAt(0).toUpperCase()+w.slice(1);}).join("")||"Field";}
  var structs=[],seen={};
  function typeOf(v,key){
    if(v===null)return "Option<serde_json::Value>";
    if(Array.isArray(v))return "Vec<"+(v.length?typeOf(v[0],key):"serde_json::Value")+">";
    switch(typeof v){
      case "boolean":return "bool";
      case "number":return Number.isInteger(v)?"i64":"f64";
      case "string":return /^\d{4}-\d{2}-\d{2}T/.test(v)?"String":"String";
      case "object":var nm=pascal(key);if(!seen[nm]){seen[nm]=1;build(nm,v);}return nm;
      default:return "serde_json::Value";
    }
  }
  function build(name,obj){
    var lines=Object.keys(obj).map(function(k){
      var kw=["type","ref","box","match","loop","move","self","crate","super","where","async","await","dyn","fn","let","mut","pub","struct","enum","impl","trait","const","static","use","mod","in","for","while","if","else","return","break","continue"];
      var clean=k.replace(/[^A-Za-z0-9_]/g,"_").replace(/^([0-9])/,"_$1");
      var field=kw.indexOf(clean)>=0?"r#"+clean:clean;
      return (field!==k?"    #[serde(rename = \""+k+"\")]\n":"")+"    pub "+field+": "+typeOf(obj[k],k)+",";
    });
    structs.push("#[derive(Debug, Clone, Serialize, Deserialize)]\npub struct "+name+" {\n"+lines.join("\n")+"\n}");
  }
  build("Root",data);
  return "use serde::{Serialize, Deserialize};\n\n"+structs.reverse().join("\n\n");
 }});
