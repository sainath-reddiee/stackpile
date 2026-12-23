/* Stackpile tool: date-spine-generator (Data Engineering). */
"use strict";
__lazyFill("date-spine-generator",{id:"date-spine-generator",cat:"Data Engineering",name:"Date Spine / Calendar Generator",desc:"Generate a date spine / calendar dimension SQL for Snowflake, BigQuery, Postgres or DuckDB from a plain-English range.",
 sample:"2026-01-01 to 2026-12-31 daily snowflake",
 extras:'<div class="row"><div><label class="f" for="dsDialect">Dialect</label><select id="dsDialect"><option value="">From input</option><option>snowflake</option><option>bigquery</option><option>postgres</option><option>duckdb</option></select></div></div>',
 run:function(inp){
  function el(id){try{var e=(typeof $==="function")?$(id):null;return e?String(e.value||"").trim():"";}catch(x){return "";}}
  var text=String(inp==null?"":inp).trim().toLowerCase();
  if(!text)throw new Error("Use: 2026-01-01 to 2026-12-31 daily snowflake — or 'last 365 days hourly bigquery'.");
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
  if(start>end)throw new Error("Start "+start+" is after end "+end+".");
  var days=Math.round((Date.parse(end)-Date.parse(start))/864e5)+1;
  var rows=grain==="hour"?days*24:grain==="week"?Math.ceil(days/7):grain==="month"?Math.ceil(days/30):days;
  if(rows>200000)throw new Error("Spine would be ~"+rows+" rows — narrow the range or coarsen grain.");
  var head="-- Detected: "+detected+" "+start+" to "+end+", "+grain+" grain, "+dialect+" (~"+rows+" rows). Calendar columns assume Monday week start — adjust for fiscal calendars.";
  var body;
  if(dialect==="bigquery")body="SELECT d AS date_day,\n  EXTRACT(YEAR FROM d) AS year, EXTRACT(MONTH FROM d) AS month,\n  EXTRACT(DAYOFWEEK FROM d) AS day_of_week, FORMAT_DATE('%Y-%m', d) AS year_month\nFROM UNNEST(GENERATE_DATE_ARRAY(DATE '"+start+"', DATE '"+end+"', INTERVAL 1 "+grain.toUpperCase()+")) AS d";
  else if(dialect==="postgres"||dialect==="duckdb")body="SELECT d::date AS date_day,\n  EXTRACT(YEAR FROM d)::int AS year, EXTRACT(MONTH FROM d)::int AS month,\n  EXTRACT(ISODOW FROM d)::int AS day_of_week, TO_CHAR(d,'YYYY-MM') AS year_month\nFROM generate_series(DATE '"+start+"', DATE '"+end+"', INTERVAL '1 "+grain+"') AS d";
  else body="SELECT DATEADD("+grain+", seq4(), DATE '"+start+"') AS date_day,\n  YEAR(date_day) AS year, MONTH(date_day) AS month,\n  DAYOFWEEKISO(date_day) AS day_of_week, TO_CHAR(date_day,'YYYY-MM') AS year_month\nFROM TABLE(GENERATOR(ROWCOUNT => "+rows+"))\nWHERE date_day <= DATE '"+end+"'";
  return head+"\n"+body;
 }});
