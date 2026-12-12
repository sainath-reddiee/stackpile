/* Stackpile tool: ge-generator (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ge-generator",{id:"ge-generator",cat:"Data Engineering",name:"Great Expectations Snippet Generator",desc:"Generate Great Expectations Python expectations for a table — row count, nulls, uniqueness, value ranges.",
 sample:"orders: order_id, total, placed_on",
 run:function(inp){var m=inp.trim().match(/^([^:]+):\s*(.+)$/);if(!m)throw new Error("Use: table: col1, col2, col3");var cols=m[2].split(",").map(function(c){return c.trim();}).filter(Boolean);
if(!/^[A-Za-z_][\w.]*$/.test(m[1].trim()))throw new Error("Table name is not a plain identifier.");
if(!cols.length)throw new Error("List at least one column after the colon.");
cols.forEach(function(c){if(!/^[A-Za-z_][\w]*$/.test(c))throw new Error("Column '"+c+"' is not a plain identifier.");});
cols=cols.filter(function(c,i){return cols.indexOf(c)===i;});
function pyQ(v){return '"'+String(v).replace(/\\/g,"\\\\").replace(/"/g,'\\"')+'"';}var lines=["import great_expectations as gx","","validator = batch.get_validator()  # your batch / datasource here","validator.expect_table_row_count_to_be_between(min_value=1)"];cols.forEach(function(c){lines.push('validator.expect_column_values_to_not_be_null('+pyQ(c)+')');});lines.push('validator.expect_column_values_to_be_unique('+pyQ(cols[0])+')');lines.push("validator.save_expectation_suite(discard_failed_expectations=False)");return lines.join("\n");}});
