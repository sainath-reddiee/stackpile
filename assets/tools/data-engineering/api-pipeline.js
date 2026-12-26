/* Stackpile tool: api-pipeline (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("api-pipeline",{id:"api-pipeline",cat:"Data Engineering",name:"API → Pipeline Generator (Python)",desc:"Generate a Python API-ingestion script with pagination, retries and a watermark — the production pattern for REST sources, written for you in-house.",
 sample:"https://api.example.com/orders | updated_at",
 extras:'<div class="row"><div><label class="f" for="apSink">Sink</label><select id="apSink"><option value="jsonl">JSONL file (idempotent append)</option><option value="parquet">Parquet part files (pyarrow)</option><option value="duckdb">DuckDB table (payload JSON)</option><option value="snowflake-stage">Snowflake stage file + PUT/COPY notes</option></select></div></div>',
 run:function(inp){
   function elVal(id){try{var e=(typeof $==="function")?$(id):null;return e&&e.value?String(e.value):"";}catch(err){return "";}}
   var rawInp=String(inp==null?"":inp),detectedNote=null;
   if(rawInp.indexOf("|")<0&&rawInp.trim()&&!/^https?:\/\/\S+$/.test(rawInp.trim())
     &&!(/^https?:\/\//i.test(rawInp.trim())&&!/\b(bearer|api[_ ]key|pagination|sink|watermark)\b/i.test(rawInp))){
     // Naive routes: a curl command, key=value lines, or English around a URL.
     var urlM=rawInp.match(/https?:\/\/[^\s'"<>]+/);
     var kv={},isKv=false;
     rawInp.split(/\n/).forEach(function(l){var m=l.match(/^\s*([a-z_]+)\s*=\s*(.+)$/i);if(m){kv[m[1].toLowerCase()]=m[2].trim();isKv=true;}});
     if(isKv&&kv.url){
       var segs=[kv.url,kv.watermark||kv.watermark_field||"updated_at"];
       ["pagination","auth","sink","rps","timeout","retries","page_size","id_field","since_param","cursor_field","results_field","output"].forEach(function(k){if(kv[k])segs.push(k+"="+kv[k]);});
       rawInp=segs.join(" | ");detectedNote="# Detected: key=value lines — url/watermark/options taken from them.";
     }else if(urlM){
       if(/^(POST|PUT|PATCH|DELETE)\s+https?:/i.test(rawInp.trim())||(/^\s*(?:\$\s*)?curl\b/i.test(rawInp)&&/-X\s*(POST|PUT|PATCH|DELETE)\b/i.test(rawInp)))
         throw new Error("That curl is a write (POST/PUT/PATCH/DELETE) — this generator builds a GET ingestion pipeline. Paste the GET/list endpoint instead.");
       var opts2=[];
       if(/authorization\s*:\s*bearer/i.test(rawInp)||/\bbearer\b/i.test(rawInp))opts2.push("auth=bearer");
       else if(/x-api-key|api[_ ]key/i.test(rawInp))opts2.push("auth=api_key");
       else if(/\s-u\s|basic auth/i.test(rawInp))opts2.push("auth=basic");
       var pagM=rawInp.match(/\b(cursor|offset|link|page)\s+pagination\b/i)||rawInp.match(/pagination\s*[:=]?\s*(cursor|offset|link|page|none)\b/i);
       if(pagM)opts2.push("pagination="+pagM[1].toLowerCase());
       var sinkM=rawInp.match(/sink\s+(?:to\s+)?(snowflake|parquet|duckdb|jsonl)\b/i);
       if(sinkM)opts2.push("sink="+(sinkM[1].toLowerCase()==="snowflake"?"snowflake-stage":sinkM[1].toLowerCase()));
       var wmM=rawInp.match(/watermark\s+(?:field\s+)?([A-Za-z_]\w*)/i);
       var cleanUrl=urlM[0].replace(/[),.;]+$/,"");
       rawInp=[cleanUrl,wmM?wmM[1]:"updated_at"].concat(opts2).join(" | ");
       detectedNote="# Detected: "+(/^\s*(?:\$\s*)?curl\b/i.test(String(inp))?"curl command":"plain-English description")+" — endpoint"+(opts2.length?" and "+opts2.join(", "):"")+" taken from it; any credential in the paste was NOT copied into this script (env vars instead).";
     }
   }
   var p=rawInp.split("|").map(function(x){return x.trim();});
   if(!p[0])throw new Error("Use: https://api.example.com/orders | watermark_field  (options after more | : pagination=page|offset|cursor|link|none, auth=none|bearer|api_key|basic, sink=jsonl|parquet|duckdb|snowflake-stage, rps=5, timeout=30, retries=4, page_size=100, id_field=id, expected_fields=id,updated_at, since_param=updated_after, cursor_field=next_cursor, results_field=results, output=data.jsonl, state_file=state.json)");
   /* ---- URL: parse, never interpolate raw ---- */
   var url;
   try{url=new URL(p[0]);}catch(e){throw new Error("'"+p[0]+"' is not a valid URL — paste the full endpoint, e.g. https://api.example.com/orders.");}
   if(url.protocol!=="https:"&&url.protocol!=="http:")throw new Error("URL scheme '"+url.protocol+"' is not http/https; this generator emits a REST client.");
   if(url.username||url.password)throw new Error("URL contains embedded credentials — never bake secrets into a script. Remove them and use | auth=bearer (token read from the API_TOKEN env var).");
   if(!url.hostname)throw new Error("URL '"+p[0]+"' has no host.");
   var wm=(p[1]===undefined||p[1]==="")?"updated_at":p[1];
   var fullLoad=/^none$/i.test(wm);
   if(!fullLoad&&!/^[A-Za-z_][\w]*$/.test(wm))throw new Error("Watermark field '"+wm+"' must be one plain field name (or 'none' for a full load every run).");
   /* ---- options ---- */
   var opt={pagination:null,auth:"none",page_size:100,since_param:null,cursor_field:"next_cursor",results_field:"results",
     sink:null,rps:5,timeout:30,retries:4,max_pages:10000,id_field:"id",expected_fields:null,
     output:null,state_file:null,api_key_header:"X-API-Key",snowflake_table:null};
   var explicit={};
   function pathOpt(k,v){
     if(!/^[A-Za-z0-9_.\/-]+$/.test(v)||v.indexOf("..")>=0&&/(^|\/)\.\.(\/|$)/.test(v))
       throw new Error(k+"='"+v+"' must be a plain relative path (letters, digits, _ . / -; no '..' segments, quotes or spaces).");
     return v;
   }
   for(var i=2;i<p.length;i++){
     if(!p[i])continue;
     var m=p[i].match(/^([a-z_]+)\s*=\s*(.+)$/);
     if(!m)throw new Error("Option '"+p[i]+"' is not key=value. Supported: pagination, auth, sink, rps, timeout, retries, max_pages, page_size, id_field, expected_fields, since_param, cursor_field, results_field, output, state_file, api_key_header, snowflake_table.");
     var k=m[1],v=m[2].trim();
     if(explicit[k])throw new Error("Option '"+k+"' is given twice — keep one value instead of silently overwriting the first.");
     explicit[k]=1;
     if(k==="pagination"){
       if(["page","offset","cursor","link","none"].indexOf(v)<0)throw new Error("pagination='"+v+"' must be page, offset, cursor, link or none.");
       opt.pagination=v;
     }else if(k==="auth"){
       if(["none","bearer","api_key","basic"].indexOf(v)<0)throw new Error("auth='"+v+"' must be none, bearer, api_key or basic.");
       opt.auth=v;
     }else if(k==="sink"){
       v=v.toLowerCase().replace(/_/g,"-");
       if(["jsonl","parquet","duckdb","snowflake-stage"].indexOf(v)<0)
         throw new Error("sink='"+v+"' must be jsonl, parquet, duckdb or snowflake-stage.");
       opt.sink=v;
     }else if(k==="rps"){
       if(/^(off|none)$/i.test(v))opt.rps=null;
       else if(!/^\d+(\.\d+)?$/.test(v)||+v<=0||+v>1000)
         throw new Error("rps='"+v+"' must be a positive number up to 1000 (requests/second), or rps=off to disable throttling.");
       else opt.rps=+v;
     }else if(k==="timeout"){
       if(!/^\d+(\.\d+)?$/.test(v)||+v<=0||+v>600)
         throw new Error("timeout='"+v+"' must be seconds > 0 and <= 600 — a request with no timeout can hang the pipeline forever.");
       opt.timeout=+v;
     }else if(k==="retries"){
       if(!/^\d+$/.test(v)||+v>10)throw new Error("retries='"+v+"' must be an integer 0-10 (retries after the first attempt).");
       opt.retries=+v;
     }else if(k==="max_pages"){
       if(!/^\d+$/.test(v)||+v<1||+v>100000)throw new Error("max_pages='"+v+"' must be an integer 1-100000 — the runaway-pagination guard.");
       opt.max_pages=+v;
     }else if(k==="page_size"){
       if(!/^\d+$/.test(v)||+v<1||+v>1000)throw new Error("page_size='"+v+"' must be an integer 1-1000 (most APIs cap page size; check yours).");
       opt.page_size=+v;
     }else if(k==="id_field"||k==="cursor_field"||k==="results_field"){
       if(!/^[A-Za-z_][\w]*$/.test(v))throw new Error(k+"='"+v+"' must be one plain field name.");
       opt[k]=v;
     }else if(k==="expected_fields"){
       var flds=v.split(",").map(function(x){return x.trim();}).filter(Boolean),seenF={};
       if(!flds.length)throw new Error("expected_fields needs at least one field, e.g. expected_fields=id,updated_at,total.");
       flds.forEach(function(f){
         if(!/^[A-Za-z_][\w]*$/.test(f))throw new Error("expected_fields part '"+f+"' is not a plain field name.");
         if(seenF[f.toLowerCase()])throw new Error("expected_fields lists '"+f+"' twice.");
         seenF[f.toLowerCase()]=1;});
       opt.expected_fields=flds;
     }else if(k==="since_param"){
       if(!/^[A-Za-z_][\w.-]*$/.test(v))throw new Error("since_param='"+v+"' is not a plain query-parameter name.");
       opt.since_param=v;
     }else if(k==="output"||k==="state_file"){
       opt[k]=pathOpt(k,v);
     }else if(k==="api_key_header"){
       if(!/^[A-Za-z0-9-]+$/.test(v))throw new Error("api_key_header='"+v+"' is not a plain HTTP header name.");
       opt.api_key_header=v;
     }else if(k==="snowflake_table"){
       if(!/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*){0,2}$/.test(v))
         throw new Error("snowflake_table='"+v+"' must be table, schema.table or db.schema.table with plain identifiers.");
       opt.snowflake_table=v;
     }else throw new Error("Unknown option '"+k+"'. Supported: pagination, auth, sink, rps, timeout, retries, max_pages, page_size, id_field, expected_fields, since_param, cursor_field, results_field, output, state_file, api_key_header, snowflake_table.");
   }
   if(!opt.sink){
     var exSink=elVal("apSink").toLowerCase().replace(/_/g,"-");
     if(exSink&&["jsonl","parquet","duckdb","snowflake-stage"].indexOf(exSink)<0)
       throw new Error("Sink select value '"+exSink+"' is not jsonl, parquet, duckdb or snowflake-stage.");
     opt.sink=exSink||"jsonl";
   }
   if(opt.snowflake_table&&opt.sink!=="snowflake-stage")
     throw new Error("snowflake_table only applies with sink=snowflake-stage (current sink="+opt.sink+") — drop it or change the sink.");
   /* ---- pagination: honour an explicit choice, else detect from the URL ---- */
   var notes=[];
   var q=url.searchParams;
   var detected=q.has("cursor")?"cursor":q.has("offset")?"offset":q.has("page")?"page":null;
   if(!opt.pagination){
     opt.pagination=detected||"page";
     if(detected)notes.push("# Detected "+detected+" pagination from the URL query string; override with | pagination=page|offset|cursor|link|none.");
   }else if(detected&&detected!==opt.pagination){
     notes.push("# NOTE: URL query suggests "+detected+" pagination but you asked for "+opt.pagination+" — the generated params follow your choice; stale query params are stripped below.");
   }
   if(fullLoad&&opt.since_param)notes.push("# NOTE: since_param="+opt.since_param+" is ignored — watermark 'none' means a full load every run.");
   if(explicit.cursor_field&&opt.pagination!=="cursor")notes.push("# NOTE: cursor_field only applies to pagination=cursor; ignored for pagination="+opt.pagination+".");
   if(explicit.api_key_header&&opt.auth!=="api_key")notes.push("# NOTE: api_key_header only applies to auth=api_key; ignored for auth="+opt.auth+".");
   if(detectedNote)notes.push(detectedNote);
   /* secret query params: never bake into BASE — send from env via session params */
   var secretQuery=[];
   Array.from(url.searchParams.keys()).forEach(function(k){
     if(/^(api[_-]?key|access[_-]?token|auth|token|password|secret|signature)$/i.test(k)){
       secretQuery.push(k);url.searchParams.delete(k);
     }});
   if(secretQuery.length)notes.push("# NOTE: secret query parameter(s) "+secretQuery.join(", ")+" were removed from the URL and are read from the environment instead — never commit a URL carrying a credential.");
   /* strip pagination/watermark params the script will set itself */
   ["page","offset","cursor","limit","per_page"].forEach(function(x){url.searchParams.delete(x);});
   if(opt.since_param)url.searchParams.delete(opt.since_param);
   var base=url.toString();
   var pyStr=function(s){return JSON.stringify(String(s));};
   var sinceParam=fullLoad?null:(opt.since_param||wm+"__gte");
   var slug=(url.hostname+url.pathname).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")||"api";
   var output=opt.output||({jsonl:"data.jsonl",parquet:"data_parquet",duckdb:"data.duckdb","snowflake-stage":"stage_load.jsonl"})[opt.sink];
   var stateFile=opt.state_file||("."+slug+"-state.json");
   var expected=opt.expected_fields||(fullLoad?[opt.id_field]:[opt.id_field,wm].filter(function(f,ix,a){return a.indexOf(f)===ix;}));
   var strictSchema=!!opt.expected_fields;
   var sfTable=opt.snowflake_table||("RAW_"+slug.replace(/-/g,"_").toUpperCase());
   /* ---- emit ---- */
   var L=[];
   L.push('"""API ingestion: GET '+base);
   L.push("pagination="+opt.pagination+"  auth="+opt.auth+"  sink="+opt.sink+"  watermark="+(fullLoad?"none (full load)":wm));
   L.push("Idempotent: rows are deduped by '"+opt.id_field+"' against everything already in the sink,");
   L.push("so re-runs and crash replays never double-write. Progress (watermark + pagination");
   L.push("token) is checkpointed to "+stateFile+" AFTER each batch lands in the sink, so a");
   L.push("crashed run resumes where it stopped instead of starting over.");
   if(opt.auth==="bearer")L.push("Requires env var API_TOKEN. Never put the token in code.");
   if(opt.auth==="api_key")L.push("Requires env var API_KEY (sent as "+opt.api_key_header+"). Never put the key in code.");
   if(opt.auth==="basic")L.push("Requires env vars API_USER / API_PASSWORD. Never put credentials in code.");
   if(opt.sink==="parquet")L.push("Requires: pip install pyarrow");
   if(opt.sink==="duckdb")L.push("Requires: pip install duckdb");
   L.push('"""');
   L.push("import hashlib, json, logging, os, random, sys, time");
   L.push("from datetime import datetime, timezone");
   L.push("from email.utils import parsedate_to_datetime");
   L.push("from pathlib import Path");
   L.push("");
   L.push("import requests");
   L.push("");
   notes.forEach(function(n){L.push(n);});
   L.push("BASE = "+pyStr(base));
   L.push("PAGINATION = "+pyStr(opt.pagination));
   L.push("PAGE_SIZE = "+opt.page_size);
   L.push("SINCE_PARAM = "+(sinceParam?pyStr(sinceParam)+(opt.since_param?"":"  # TODO: confirm the filter name ("+sinceParam+" vs since/updated_after) — set since_param=<name>"):"None"));
   L.push("WATERMARK_FIELD = "+(fullLoad?"None":pyStr(wm)));
   L.push("DEFAULT_WATERMARK = "+(fullLoad?"None":"'2026-01-01T00:00:00Z'  # first run only; afterwards the state file wins"));
   L.push("CURSOR_FIELD = "+pyStr(opt.cursor_field));
   L.push("RESULTS_FIELD = "+pyStr(opt.results_field));
   L.push("ID_FIELD = "+pyStr(opt.id_field));
   L.push("EXPECTED_FIELDS = ["+expected.map(pyStr).join(", ")+"]  # schema-drift guard: a row missing one aborts the run");
   L.push("STRICT_SCHEMA = "+(strictSchema?"True  # you named expected_fields: unexpected extra fields are logged as drift":"False  # set expected_fields=a,b,c to also flag unexpected extra fields"));
   L.push("SINK = "+pyStr(opt.sink));
   L.push("OUTPUT = Path("+pyStr(output)+")"+(opt.sink==="parquet"?"  # directory of part-*.parquet files":""));
   L.push("STATE_FILE = Path("+pyStr(stateFile)+")");
   L.push("RPS = "+(opt.rps===null?"None  # throttling disabled (rps=off) — respect the API's published limit":opt.rps+"  # requests/second ceiling; tune to the API's published limit"));
   L.push("TIMEOUT = "+opt.timeout+"  # seconds per request; no timeout = a hung pipeline");
   L.push("RETRIES = "+opt.retries+"  # retries after the first attempt, exponential backoff + jitter");
   L.push("MAX_PAGES = "+opt.max_pages+"  # runaway-pagination guard");
   L.push("");
   L.push("logging.basicConfig(level=logging.INFO, stream=sys.stderr, format='%(message)s')");
   L.push("log = logging.getLogger('api_pipeline')");
   L.push("");
   L.push("def log_event(event, **fields):");
   L.push("    # Structured (JSON) logs: one object per line, greppable and shippable.");
   L.push("    log.info(json.dumps({'ts': datetime.now(timezone.utc).isoformat(), 'event': event, **fields}, default=str))");
   L.push("");
   L.push("STATS = {'pages': 0, 'rows_seen': 0, 'rows_written': 0, 'duplicates_skipped': 0, 'retries': 0}");
   L.push("SEEN_EXTRA_FIELDS = set()");
   L.push("");
   L.push("class SchemaDriftError(RuntimeError):");
   L.push("    pass");
   L.push("");
   L.push("class TokenBucket:");
   L.push("    # Client-side rate limiter: bursts up to one second of budget, then paces.");
   L.push("    def __init__(self, rate_per_sec):");
   L.push("        self.rate = rate_per_sec");
   L.push("        self.capacity = max(1.0, rate_per_sec) if rate_per_sec else 0.0");
   L.push("        self.tokens = self.capacity");
   L.push("        self.updated = time.monotonic()");
   L.push("");
   L.push("    def acquire(self):");
   L.push("        if not self.rate:");
   L.push("            return");
   L.push("        while True:");
   L.push("            now = time.monotonic()");
   L.push("            self.tokens = min(self.capacity, self.tokens + (now - self.updated) * self.rate)");
   L.push("            self.updated = now");
   L.push("            if self.tokens >= 1.0:");
   L.push("                self.tokens -= 1.0");
   L.push("                return");
   L.push("            time.sleep((1.0 - self.tokens) / self.rate)");
   L.push("");
   L.push("BUCKET = TokenBucket(RPS)");
   L.push("");
   L.push("def env(name):");
   L.push("    value = os.environ.get(name)");
   L.push("    if not value:");
   L.push("        raise RuntimeError(f'environment variable {name} is not set — export it before running; never hard-code secrets')");
   L.push("    return value");
   L.push("");
   L.push("SESSION = requests.Session()");
   L.push("SESSION.headers.update({'Accept': 'application/json'})");
   if(opt.auth==="bearer")L.push("SESSION.headers.update({'Authorization': 'Bearer ' + env('API_TOKEN')})");
   else if(opt.auth==="api_key")L.push("SESSION.headers.update({"+pyStr(opt.api_key_header)+": env('API_KEY')})");
   else if(opt.auth==="basic")L.push("SESSION.auth = (env('API_USER'), env('API_PASSWORD'))");
   secretQuery.forEach(function(k){
     var envN=k.toUpperCase().replace(/[^A-Z0-9]+/g,"_");
     L.push("SESSION.params.update({"+pyStr(k)+": env('"+envN+"')})  # secret query param from env, not baked into BASE");
   });
   L.push("");
   L.push("def backoff(attempt):");
   L.push("    return min(60.0, 1.0 * 2 ** attempt) + random.uniform(0, 1)  # exponential + jitter, so retries don't thundering-herd");
   L.push("");
   L.push("def retry_after_seconds(resp):");
   L.push("    raw = resp.headers.get('Retry-After')");
   L.push("    if not raw:");
   L.push("        return None");
   L.push("    try:");
   L.push("        return max(0.0, float(raw))");
   L.push("    except ValueError:");
   L.push("        try:  # HTTP-date form");
   L.push("            when = parsedate_to_datetime(raw)");
   L.push("            return max(0.0, (when - datetime.now(timezone.utc)).total_seconds())");
   L.push("        except (TypeError, ValueError):");
   L.push("            return None");
   L.push("");
   L.push("def get(params, url=BASE):");
   L.push("    for attempt in range(RETRIES + 1):");
   L.push("        BUCKET.acquire()  # every attempt, including retries, respects the rate limit");
   L.push("        try:");
   L.push("            r = SESSION.get(url, params=params, timeout=TIMEOUT)");
   L.push("        except (requests.ConnectionError, requests.Timeout) as exc:");
   L.push("            if attempt >= RETRIES:");
   L.push("                raise");
   L.push("            delay = backoff(attempt)");
   L.push("            STATS['retries'] += 1");
   L.push("            log_event('retry', reason=type(exc).__name__, attempt=attempt + 1, delay_s=round(delay, 2))");
   L.push("            time.sleep(delay)");
   L.push("            continue");
   L.push("        if r.status_code in (429, 500, 502, 503, 504) and attempt < RETRIES:");
   L.push("            server_delay = retry_after_seconds(r)  # honour Retry-After when the API sends one");
   L.push("            delay = min(server_delay, 300.0) if server_delay is not None else backoff(attempt)");
   L.push("            STATS['retries'] += 1");
   L.push("            log_event('retry', status=r.status_code, attempt=attempt + 1, delay_s=round(delay, 2),");
   L.push("                      retry_after=server_delay)");
   L.push("            time.sleep(delay)");
   L.push("            continue");
   L.push("        r.raise_for_status()  # 4xx other than 429 is a bug, not a retry");
   L.push("        return r");
   L.push("    raise RuntimeError('unreachable')");
   L.push("");
   L.push("def batch_of(data):");
   L.push("    if isinstance(data, list):");
   L.push("        return data");
   L.push("    if not isinstance(data, dict):");
   L.push("        raise ValueError(f'response is {type(data).__name__}, expected a list or an object with a {RESULTS_FIELD!r} list')");
   L.push("    batch = data.get(RESULTS_FIELD)");
   L.push("    if batch is None:");
   L.push("        raise ValueError('response has no '+RESULTS_FIELD+' list; keys were %s — set results_field=<key>' % sorted(data))");
   L.push("    if not isinstance(batch, list):");
   L.push("        raise ValueError(f'{RESULTS_FIELD!r} is {type(batch).__name__}, expected a list')");
   L.push("    return batch");
   L.push("");
   L.push("def check_schema(batch):");
   L.push("    for row in batch:");
   L.push("        if not isinstance(row, dict):");
   L.push("            raise SchemaDriftError(f'row is {type(row).__name__}, expected an object: {row!r:.120}')");
   L.push("        missing = [f for f in EXPECTED_FIELDS if f not in row]");
   L.push("        if missing:");
   L.push("            raise SchemaDriftError(");
   L.push("                f'row {row.get(ID_FIELD)!r} is missing expected fields {missing} — the API schema drifted; '");
   L.push("                'fix EXPECTED_FIELDS or the source. Refusing a partial/silent load.')");
   L.push("        if STRICT_SCHEMA:");
   L.push("            extra = set(row) - set(EXPECTED_FIELDS)");
   L.push("            new_extra = extra - SEEN_EXTRA_FIELDS");
   L.push("            if new_extra:");
   L.push("                SEEN_EXTRA_FIELDS.update(new_extra)");
   L.push("                log_event('schema_drift_extra_fields', fields=sorted(new_extra),");
   L.push("                          note='kept in the sink; add to EXPECTED_FIELDS if intended')");
   L.push("");
   L.push("def row_key(row):");
   L.push("    # Dedupe identity. Rows without an id fall back to a content hash, so an");
   L.push("    # identical replay is still absorbed instead of double-written.");
   L.push("    if isinstance(row, dict) and row.get(ID_FIELD) is not None:");
   L.push("        return f'id:{row[ID_FIELD]!r}'");
   L.push("    return 'hash:' + hashlib.sha256(json.dumps(row, sort_keys=True, default=str).encode()).hexdigest()");
   L.push("");
   /* ---- state ---- */
   L.push("def load_state():");
   L.push("    if not STATE_FILE.exists():");
   L.push("        return {}");
   L.push("    try:");
   L.push("        return json.loads(STATE_FILE.read_text())");
   L.push("    except json.JSONDecodeError as exc:");
   L.push("        raise RuntimeError(f'state file {STATE_FILE} is corrupt ({exc}); refusing to restart from scratch '");
   L.push("                           'and re-ingest everything — fix it, or delete it deliberately to force a full reload') from exc");
   L.push("");
   L.push("def save_state(state):");
   L.push("    STATE_FILE.parent.mkdir(parents=True, exist_ok=True)");
   L.push("    tmp = Path(str(STATE_FILE) + '.tmp')");
   L.push("    with open(tmp, 'w') as fh:");
   L.push("        json.dump(state, fh, indent=2, sort_keys=True)");
   L.push("        fh.write('\\n')");
   L.push("        fh.flush()");
   L.push("        os.fsync(fh.fileno())");
   L.push("    os.replace(tmp, STATE_FILE)  # atomic on the same filesystem: a crash never leaves half a state file");
   L.push("");
   /* ---- sinks ---- */
   if(opt.sink==="jsonl"||opt.sink==="snowflake-stage"){
     L.push("def load_existing_keys():");
     L.push("    if not OUTPUT.exists():");
     L.push("        return set()");
     L.push("    keys, lines = set(), OUTPUT.read_text().splitlines()");
     L.push("    for n, line in enumerate(lines, 1):");
     L.push("        if not line.strip():");
     L.push("            continue");
     L.push("        try:");
     L.push("            keys.add(row_key(json.loads(line)))");
     L.push("        except json.JSONDecodeError:");
     L.push("            if any(l.strip() for l in lines[n:]):");
     L.push("                raise RuntimeError(f'{OUTPUT} line {n} is corrupt and is not the last line — '");
     L.push("                                   'refusing to guess; inspect the sink before re-running')");
     L.push("            # Torn final line from a crash mid-append: its batch was never");
     L.push("            # checkpointed, so the row is re-fetched on resume. Truncate the tail.");
     L.push("            keep = '\\n'.join(lines[:n - 1])");
     L.push("            OUTPUT.write_text(keep + ('\\n' if keep else ''))");
     L.push("            log_event('sink_torn_tail_truncated', line=n)");
     L.push("            break");
     L.push("    return keys");
     L.push("");
     L.push("def write_batch(rows):");
     L.push("    if not rows:");
     L.push("        return 0");
     L.push("    OUTPUT.parent.mkdir(parents=True, exist_ok=True)");
     L.push("    with open(OUTPUT, 'a') as fh:");
     L.push("        for row in rows:");
     L.push("            fh.write(json.dumps(row, ensure_ascii=False) + '\\n')");
     L.push("        fh.flush()");
     L.push("        os.fsync(fh.fileno())  # durable before the state checkpoint advances past this batch");
     L.push("    return len(rows)");
   }else if(opt.sink==="parquet"){
     L.push("def _pyarrow():");
     L.push("    try:");
     L.push("        import pyarrow, pyarrow.parquet");
     L.push("        return pyarrow, pyarrow.parquet");
     L.push("    except ImportError as exc:");
     L.push("        raise RuntimeError('sink=parquet needs pyarrow: pip install pyarrow') from exc");
     L.push("");
     L.push("def load_existing_keys():");
     L.push("    if not OUTPUT.exists():");
     L.push("        return set()");
     L.push("    _, pq = _pyarrow()");
     L.push("    keys = set()");
     L.push("    for part in sorted(OUTPUT.glob('part-*.parquet')):");
     L.push("        if ID_FIELD in pq.read_schema(part).names:");
     L.push("            values = pq.read_table(part, columns=[ID_FIELD]).column(ID_FIELD).to_pylist()");
     L.push("            if all(v is not None for v in values):");
     L.push("                keys.update(f'id:{v!r}' for v in values)");
     L.push("                continue");
     L.push("        keys.update(row_key(row) for row in pq.read_table(part).to_pylist())");
     L.push("    return keys");
     L.push("");
     L.push("def write_batch(rows):");
     L.push("    if not rows:");
     L.push("        return 0");
     L.push("    pa, pq = _pyarrow()");
     L.push("    OUTPUT.mkdir(parents=True, exist_ok=True)");
     L.push("    # Part name is a hash of the batch's dedupe keys: replaying the same batch");
     L.push("    # after a crash targets the same file instead of writing a duplicate part.");
     L.push("    digest = hashlib.sha256(json.dumps(sorted(row_key(r) for r in rows)).encode()).hexdigest()[:16]");
     L.push("    part = OUTPUT / f'part-{digest}.parquet'");
     L.push("    if part.exists():");
     L.push("        log_event('parquet_part_already_written', part=str(part))");
     L.push("        return 0");
     L.push("    tmp = OUTPUT / f'part-{digest}.parquet.tmp'");
     L.push("    # Schema is inferred per batch; the EXPECTED_FIELDS guard keeps parts compatible.");
     L.push("    # Pin an explicit pyarrow schema here once the API contract is stable.");
     L.push("    pq.write_table(pa.Table.from_pylist(rows), tmp)");
     L.push("    os.replace(tmp, part)");
     L.push("    return len(rows)");
   }else{ /* duckdb */
     L.push("_DUCK = None");
     L.push("");
     L.push("def _duckdb():");
     L.push("    global _DUCK");
     L.push("    if _DUCK is None:");
     L.push("        try:");
     L.push("            import duckdb");
     L.push("        except ImportError as exc:");
     L.push("            raise RuntimeError('sink=duckdb needs duckdb: pip install duckdb') from exc");
     L.push("        OUTPUT.parent.mkdir(parents=True, exist_ok=True)");
     L.push("        _DUCK = duckdb.connect(str(OUTPUT))");
     L.push("        _DUCK.execute('CREATE TABLE IF NOT EXISTS raw_rows ('");
     L.push("                      'dedupe_key VARCHAR PRIMARY KEY, payload JSON, '");
     L.push("                      'ingested_at TIMESTAMP DEFAULT current_timestamp)')");
     L.push("    return _DUCK");
     L.push("");
     L.push("def load_existing_keys():");
     L.push("    if not OUTPUT.exists():");
     L.push("        return set()");
     L.push("    return {r[0] for r in _duckdb().execute('SELECT dedupe_key FROM raw_rows').fetchall()}");
     L.push("");
     L.push("def write_batch(rows):");
     L.push("    if not rows:");
     L.push("        return 0");
     L.push("    # PRIMARY KEY + INSERT OR IGNORE is the second line of defence: even a");
     L.push("    # replay that slips past in-memory dedupe cannot double-insert.");
     L.push("    # Flatten later, e.g. SELECT payload->>'$."+opt.id_field+"' AS "+opt.id_field+" FROM raw_rows");
     L.push("    _duckdb().executemany(");
     L.push("        'INSERT OR IGNORE INTO raw_rows (dedupe_key, payload) VALUES (?, ?)',");
     L.push("        [(row_key(row), json.dumps(row)) for row in rows])");
     L.push("    return len(rows)");
   }
   L.push("");
   /* ---- pagination ---- */
   L.push("def pages(since, resume_token):");
   L.push("    # Yields (batch, next_token). next_token is JSON-serialisable and is");
   L.push("    # checkpointed after the batch is written, so a crash resumes mid-stream.");
   L.push("    token, seen_tokens = resume_token, set()");
   L.push("    while True:");
   L.push("        if STATS['pages'] >= MAX_PAGES:");
   L.push("            raise RuntimeError(f'Hit MAX_PAGES={MAX_PAGES} — pagination is not terminating; '");
   L.push("                               'check the API contract instead of looping forever')");
   var sinceLine="        params = {SINCE_PARAM: since} if SINCE_PARAM and since is not None else {}";
   if(opt.pagination==="page"){
     L.push("        page = token if token is not None else 1");
     L.push(sinceLine);
     L.push("        params.update({'page': page, 'per_page': PAGE_SIZE})");
     L.push("        batch = batch_of(_json(get(params)))");
     L.push("        STATS['pages'] += 1");
     L.push("        next_token = page + 1 if len(batch) == PAGE_SIZE else None  # short page = last page");
     L.push("        yield batch, next_token");
     L.push("        if next_token is None:");
     L.push("            return");
     L.push("        token = next_token");
   }else if(opt.pagination==="offset"){
     L.push("        offset = token if token is not None else 0");
     L.push(sinceLine);
     L.push("        params.update({'offset': offset, 'limit': PAGE_SIZE})");
     L.push("        batch = batch_of(_json(get(params)))");
     L.push("        STATS['pages'] += 1");
     L.push("        # Advance by rows received, not requested; a short page ends the stream.");
     L.push("        next_token = offset + len(batch) if len(batch) == PAGE_SIZE else None");
     L.push("        yield batch, next_token");
     L.push("        if next_token is None:");
     L.push("            return");
     L.push("        token = next_token");
   }else if(opt.pagination==="cursor"){
     L.push(sinceLine);
     L.push("        params['limit'] = PAGE_SIZE");
     L.push("        if token:");
     L.push("            params['cursor'] = token");
     L.push("        data = _json(get(params))");
     L.push("        batch = batch_of(data)");
     L.push("        STATS['pages'] += 1");
     L.push("        next_token = data.get(CURSOR_FIELD) if isinstance(data, dict) else None");
     L.push("        if not batch:");
     L.push("            next_token = None");
     L.push("        if next_token is not None:");
     L.push("            if next_token == token or next_token in seen_tokens:");
     L.push("                raise RuntimeError(f'API repeated cursor {next_token!r}; aborting instead of looping forever')");
     L.push("            seen_tokens.add(next_token)");
     L.push("        yield batch, next_token");
     L.push("        if next_token is None:");
     L.push("            return");
     L.push("        token = next_token");
   }else if(opt.pagination==="link"){
     L.push("        url = token if token is not None else BASE");
     L.push("        # Only the first request carries our params; next URLs carry their own query.");
     L.push("        params = ({SINCE_PARAM: since} if SINCE_PARAM and since is not None else {}) if token is None else {}");
     L.push("        resp = get(params, url=url)");
     L.push("        batch = batch_of(_json(resp))");
     L.push("        STATS['pages'] += 1");
     L.push("        next_token = resp.links.get('next', {}).get('url')  # RFC 5988 Link header");
     L.push("        if next_token is not None:");
     L.push("            if next_token == url or next_token in seen_tokens:");
     L.push("                raise RuntimeError('API Link header cycles back to a visited URL; aborting instead of looping forever')");
     L.push("            seen_tokens.add(next_token)");
     L.push("        yield batch, next_token");
     L.push("        if next_token is None:");
     L.push("            return");
     L.push("        token = next_token");
   }else{ /* none */
     L.push("        params = {SINCE_PARAM: since} if SINCE_PARAM and since is not None else {}");
     L.push("        batch = batch_of(_json(get(params)))  # single response; if it truncates, switch pagination mode");
     L.push("        STATS['pages'] += 1");
     L.push("        yield batch, None");
     L.push("        return");
   }
   L.push("");
   L.push("def _json(resp):");
   L.push("    try:");
   L.push("        return resp.json()");
   L.push("    except ValueError as exc:");
   L.push("        raise RuntimeError(f'non-JSON response from {resp.url} (status {resp.status_code}): {resp.text[:200]!r}') from exc");
   L.push("");
   L.push("def wm_max(current, batch):");
   L.push("    if WATERMARK_FIELD is None:");
   L.push("        return None");
   L.push("    values = [row[WATERMARK_FIELD] for row in batch");
   L.push("              if isinstance(row, dict) and row.get(WATERMARK_FIELD) is not None]");
   L.push("    if current is not None:");
   L.push("        values.append(current)");
   L.push("    if not values:");
   L.push("        return current");
   L.push("    # Numeric watermarks compare as numbers, timestamps/strings as text; nulls ignored.");
   L.push("    # The filter is >=, so boundary rows are re-fetched next run and deduped by id.");
   L.push("    if all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in values):");
   L.push("        return max(values)");
   L.push("    return max(values, key=lambda v: str(v))");
   L.push("");
   /* ---- main ---- */
   L.push("def main():");
   L.push("    started = time.monotonic()");
   L.push("    state = load_state()");
   L.push("    resumed = bool(state.get('in_progress'))");
   L.push("    # On resume, keep the ORIGINAL since filter: advancing it mid-pagination");
   L.push("    # would skip rows the cursor has not reached yet.");
   L.push("    since = state.get('since') if resumed else state.get('watermark', DEFAULT_WATERMARK)");
   L.push("    token = state.get('token') if resumed else None");
   L.push("    candidate = state.get('candidate_watermark', since) if resumed else since");
   L.push("    seen_keys = load_existing_keys()");
   L.push("    log_event('run_start', sink=SINK, pagination=PAGINATION, resumed=resumed,");
   L.push("              since=since, existing_keys=len(seen_keys), output=str(OUTPUT))");
   L.push("    try:");
   L.push("        for batch, next_token in pages(since, token):");
   L.push("            STATS['rows_seen'] += len(batch)");
   L.push("            check_schema(batch)");
   L.push("            fresh = []");
   L.push("            for row in batch:");
   L.push("                key = row_key(row)");
   L.push("                if key in seen_keys:  # boundary overlap, replay, or already loaded");
   L.push("                    STATS['duplicates_skipped'] += 1");
   L.push("                    continue");
   L.push("                seen_keys.add(key)");
   L.push("                fresh.append(row)");
   L.push("            STATS['rows_written'] += write_batch(fresh)");
   L.push("            candidate = wm_max(candidate, batch)");
   L.push("            # Checkpoint AFTER the sink write: crash before this line and the");
   L.push("            # page replays into dedupe; crash after it and we resume past it.");
   L.push("            save_state({'watermark': state.get('watermark', DEFAULT_WATERMARK),");
   L.push("                        'since': since, 'token': next_token,");
   L.push("                        'candidate_watermark': candidate,");
   L.push("                        'in_progress': next_token is not None,");
   L.push("                        'updated_at': datetime.now(timezone.utc).isoformat()})");
   L.push("            log_event('page_checkpoint', page=STATS['pages'], rows=len(batch),");
   L.push("                      written_total=STATS['rows_written'], has_next=next_token is not None)");
   L.push("    except Exception as exc:");
   L.push("        log_event('run_failed', error=f'{type(exc).__name__}: {exc}', **STATS)");
   L.push("        raise  # state still points at the last good checkpoint; just re-run");
   L.push("    save_state({'watermark': candidate, 'since': None, 'token': None,");
   L.push("                'candidate_watermark': candidate, 'in_progress': False,");
   L.push("                'last_run_rows_written': STATS['rows_written'],");
   L.push("                'updated_at': datetime.now(timezone.utc).isoformat()})");
   L.push("    summary = {**STATS, 'sink': SINK, 'output': str(OUTPUT), 'resumed': resumed,");
   L.push("               'watermark_before': since, 'watermark_after': candidate,");
   L.push("               'extra_fields_seen': sorted(SEEN_EXTRA_FIELDS),");
   L.push("               'elapsed_s': round(time.monotonic() - started, 2)}");
   L.push("    log_event('run_summary', **summary)");
   L.push("    print(json.dumps(summary, indent=2, default=str))");
   if(opt.sink==="snowflake-stage"){
     L.push("    # Snowflake load — NOT executed here (no connector/credentials in this script).");
     L.push("    # Run in SnowSQL or your orchestrator after this script succeeds:");
     L.push("    #   PUT file://"+output+" @%"+sfTable+" AUTO_COMPRESS=TRUE OVERWRITE=TRUE;");
     L.push("    #   COPY INTO "+sfTable+" FROM @%"+sfTable);
     L.push("    #     FILE_FORMAT = (TYPE = JSON) MATCH_BY_COLUMN_NAME = CASE_INSENSITIVE");
     L.push("    #     ON_ERROR = ABORT_STATEMENT;");
     L.push("    # COPY remembers loaded files, so re-running it does not reload the same file");
     L.push("    # (unless FORCE = TRUE). Land in a raw table, then MERGE into the target on");
     L.push("    # "+opt.id_field+" — do not COPY straight into a curated table.");
     L.push("    log_event('snowflake_stage_ready', file=str(OUTPUT), table="+pyStr(sfTable)+",");
     L.push("              next_step='PUT + COPY INTO (see comments above); COPY is idempotent per file')");
   }
   L.push("    return summary");
   L.push("");
   L.push("if __name__ == '__main__':");
   L.push("    main()");
   return L.join("\n");
 }});
