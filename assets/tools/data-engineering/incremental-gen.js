/* Stackpile tool: incremental-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("incremental-gen",{id:"incremental-gen",cat:"Data Engineering",name:"dbt Incremental Model Generator",desc:"Generate a dbt incremental model with a proper unique_key and watermark filter — no more full refreshes on big tables.",
 sample:"fct_orders | order_id | updated_at | raw.orders",
 run:function(inp){var p=inp.split("|").map(function(x){return x.trim();});if(p.length<4)throw new Error("Use: model | unique_key | watermark_col | source_table");return "{{ config(materialized='incremental', unique_key='"+p[1]+"', incremental_strategy='merge') }}\n\nselect *\nfrom "+p[3]+"\n\n{% if is_incremental() %}\n  where "+p[2]+" > (select coalesce(max("+p[2]+"), '1900-01-01') from {{ this }})\n{% endif %}\n\n-- Model: "+p[0]+" · merge on "+p[1]+" · look back 1–3 days on "+p[2]+" if late data arrives.";}});
