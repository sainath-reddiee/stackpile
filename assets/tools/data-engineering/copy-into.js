/* Stackpile tool: copy-into (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("copy-into",{id:"copy-into",cat:"Data Engineering",name:"Snowflake COPY INTO Generator",desc:"Generate a Snowflake COPY INTO load statement with the right FILE_FORMAT for CSV / JSON / Parquet, an ON_ERROR policy, and the VALIDATE + COPY_HISTORY queries to prove what actually loaded.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="cpTable">Target table</label><input type="text" id="cpTable" value="raw.orders"></div><div><label class="f" for="cpStage">Stage / path</label><input type="text" id="cpStage" value="@my_stage/incoming/"></div></div><div class="row"><div><label class="f" for="cpFormat">File format</label><select id="cpFormat"><option>CSV</option><option>JSON</option><option>PARQUET</option></select></div><div><label class="f" for="cpErr">ON_ERROR</label><select id="cpErr"><option>ABORT_STATEMENT</option><option>SKIP_FILE</option><option>CONTINUE</option></select></div></div>',
 noInput:true,
 run:function(){
   var t=(($("cpTable")&&$("cpTable").value.trim())||"raw.orders"),s=(($("cpStage")&&$("cpStage").value.trim())||"@my_stage/"),f=($("cpFormat")&&$("cpFormat").value)||"CSV",e=($("cpErr")&&$("cpErr").value)||"ABORT_STATEMENT";
   var fmt=f==="CSV"?"TYPE = CSV\nFIELD_OPTIONALLY_ENCLOSED_BY = '\"'\nSKIP_HEADER = 1\nNULL_IF = ('NULL', '')\nEMPTY_FIELD_AS_NULL = TRUE":f==="JSON"?"TYPE = JSON\nSTRIP_OUTER_ARRAY = TRUE":"TYPE = PARQUET\nSNAPPY_COMPRESSION = TRUE";
   var short=t.split(".").pop().toUpperCase();
   return ["COPY INTO "+t,"FROM "+s,"FILE_FORMAT = (",("  "+fmt.replace(/\n/g,"\n  ")),")","ON_ERROR = "+e+";","","-- 1) Verify the last load (rows parsed vs loaded, first error if any):","SELECT * FROM TABLE(VALIDATE("+t+", JOB_ID => '_last'));","","-- 2) Load history, last 24 hours:","SELECT file_name, status, rows_parsed, rows_loaded, errors_seen, first_error","FROM TABLE(INFORMATION_SCHEMA.COPY_HISTORY(","  TABLE_NAME => '"+short+"',","  START_TIME => DATEADD(hours, -24, CURRENT_TIMESTAMP())","));","","-- ON_ERROR guide: ABORT_STATEMENT fails the whole load on the first bad row (default, safest for money data); SKIP_FILE drops bad files but loads the rest; CONTINUE loads what's parseable — use it only when partial data is acceptable, and always check COPY_HISTORY after."].join("\n");
 }});
