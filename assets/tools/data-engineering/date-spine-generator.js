/* Stackpile tool: date-spine-generator (Data Engineering). */
"use strict";
__lazyFill("date-spine-generator",{id:"date-spine-generator",cat:"Data Engineering",name:"Date Spine / Calendar Generator",desc:"Generate a date spine / calendar dimension SQL for Snowflake, BigQuery, Postgres or DuckDB from a plain-English range.",
 sample:"2026-01-01 to 2026-12-31 daily snowflake",
 extras:'<div class="row"><div><label class="f" for="dsDialect">Dialect</label><select id="dsDialect"><option value="">From input</option><option>snowflake</option><option>bigquery</option><option>postgres</option><option>duckdb</option></select></div></div>',
 run:function(inp){
  function el(id){try{var e=(typeof $==="function")?$(id):null;return e?String(e.value||"").trim():"";}catch(x){return "";}}
  var text=String(inp==null?"":inp).trim().toLowerCase();
  if(!text)throw new Error("Use: 2026-01-01 to 2026-12-31 daily snowflake — or 'last 365 days hourly bigquery'.");
  if(/\b(quarter\w*|yearly|annual\w*|minute\w*|second\w*)\b/.test(text)&&!/last\s+\d+\s+years?/.test(text))throw new Error("Grain not supported — use hourly, daily, weekly or monthly, e.g. '2026-01-01 to 2026-12-31 monthly postgres'.");
  if(/\b(spark|mysql|oracle|sqlserver|redshift|databricks)\b/.test(text)&&!el("dsDialect"))throw new Error("Dialect in input is not supported here — pick snowflake, bigquery, postgres or duckdb (the generated SQL differs per dialect; silently emitting Snowflake would be wrong).");
  var grain=/hour/.test(text)?"hour":/week/.test(text)?"week":/month/.test(text)?"month":"day";
  var dialect=el("dsDialect")||(/bigquery/.test(text)?"bigquery":/postgres/.test(text)?"postgres":/duckdb/.test(text)?"duckdb":"snowflake");
  var dates=text.match(/\d{4}-\d{2}-\d{2}/g)||[];
  var start,end,detected;
  var last=text.match(/last\s+(\d+)\s+(day|week|month|year)s?/);
  function iso(d){return d.toISOString().slice(0,10);}
  if(dates.length>=2){start=dates[0];end=dates[1];detected="explicit range";}
  else if(last){var n=+last[1];if(!(n>0&&n<=36600))throw new Error("Range length must be 1–36600.");
    var mult={day:1,week:7,month:30,year:365}[last[2]];var e=new Date();var s=new Date(Date.now()-n*mult*864e5);
    start=iso(s);end=iso(e);detected="relative range (computed today, "+end+") — pin explicit dates for reproducible builds";}
  else throw new Error("No date range found. Example: 2026-01-01 to 2026-12-31 daily snowflake.");
  [start,end].forEach(function(ds){var q=ds.split("-").map(Number);var dt=new Date(Date.UTC(q[0],q[1]-1,q[2]));if(dt.getUTCFullYear()!==q[0]||dt.getUTCMonth()!==q[1]-1||dt.getUTCDate()!==q[2])throw new Error(ds+" is not a real calendar date — check month/day (leap years: Feb 29 only in leap years). Example: 2024-02-29 to 2024-03-31 daily.");});
  if(start>end)throw new Error("Start "+start+" is after end "+end+".");
  var days=Math.round((Date.parse(end)-Date.parse(start))/864e5)+1;
  var rows;
  if(grain==="hour")rows=(days-1)*24+1;
  else if(grain==="week")rows=Math.floor((days-1)/7)+1;
  else if(grain==="month"){var a=start.split("-").map(Number),b=end.split("-").map(Number);rows=0;var y=a[0],mo=a[1];while(y<b[0]||(y===b[0]&&mo<=b[1])){var dim=new Date(Date.UTC(y,mo,0)).getUTCDate();var cand=y+"-"+String(mo).padStart(2,"0")+"-"+String(Math.min(a[2],dim)).padStart(2,"0");if(cand>=start&&cand<=end)rows++;mo++;if(mo>12){mo=1;y++;}if(rows>100000)break;}}
  else rows=days;
  if(rows>200000)throw new Error("Spine would be ~"+rows+" rows — narrow the range or coarsen grain.");
  var head="-- Detected: "+detected+" "+start+" to "+end+", "+grain+" grain, "+dialect+" ("+rows+" rows). Calendar columns assume Monday week start — adjust for fiscal calendars.";
  var body;
  if(dialect==="bigquery"&&grain==="hour")body="SELECT d AS date_hour,\n  EXTRACT(YEAR FROM d) AS year, EXTRACT(MONTH FROM d) AS month,\n  EXTRACT(DAYOFWEEK FROM d) AS day_of_week, FORMAT_TIMESTAMP('%Y-%m', d) AS year_month\nFROM UNNEST(GENERATE_TIMESTAMP_ARRAY(TIMESTAMP '"+start+"', TIMESTAMP '"+end+"', INTERVAL 1 HOUR)) AS d";
  else if(dialect==="bigquery")body="SELECT d AS date_day,\n  EXTRACT(YEAR FROM d) AS year, EXTRACT(MONTH FROM d) AS month,\n  EXTRACT(DAYOFWEEK FROM d) AS day_of_week, FORMAT_DATE('%Y-%m', d) AS year_month\nFROM UNNEST(GENERATE_DATE_ARRAY(DATE '"+start+"', DATE '"+end+"', INTERVAL 1 "+grain.toUpperCase()+")) AS d";
  else if(dialect==="postgres"||dialect==="duckdb")body=grain==="hour"?"SELECT d AS date_hour,\n  EXTRACT(YEAR FROM d)::int AS year, EXTRACT(MONTH FROM d)::int AS month,\n  EXTRACT(ISODOW FROM d)::int AS day_of_week, TO_CHAR(d,'YYYY-MM') AS year_month\nFROM generate_series(TIMESTAMP '"+start+"', TIMESTAMP '"+end+"', INTERVAL '1 hour') AS d":"SELECT d::date AS date_day,\n  EXTRACT(YEAR FROM d)::int AS year, EXTRACT(MONTH FROM d)::int AS month,\n  EXTRACT(ISODOW FROM d)::int AS day_of_week, TO_CHAR(d,'YYYY-MM') AS year_month\nFROM generate_series(DATE '"+start+"', DATE '"+end+"', INTERVAL '1 "+grain+"') AS d";
  else body="SELECT DATEADD("+grain+", seq4(), DATE '"+start+"') AS date_day,\n  YEAR(date_day) AS year, MONTH(date_day) AS month,\n  DAYOFWEEKISO(date_day) AS day_of_week, TO_CHAR(date_day,'YYYY-MM') AS year_month\nFROM TABLE(GENERATOR(ROWCOUNT => "+rows+"))\nWHERE date_day <= DATE '"+end+"'";
  return head+"\n"+body;
 }});
