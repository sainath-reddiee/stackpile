/* Stackpile tool: api-pipeline (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("api-pipeline",{id:"api-pipeline",cat:"Data Engineering",name:"API → Pipeline Generator (Python)",desc:"Generate a Python API-ingestion script with pagination, retries and a watermark — the production pattern for REST sources, written for you in-house.",
 sample:"https://api.example.com/orders | updated_at",
 run:function(inp){
   var p=String(inp).split("|").map(function(x){return x.trim();});
   if(!p[0])throw new Error("Use: https://api.example.com/orders | watermark_field  (options after more | : pagination=page|offset|cursor|link|none, auth=none|bearer|api_key|basic, page_size=100, since_param=updated_after, cursor_field=next_cursor, results_field=results)");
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
   var opt={pagination:null,auth:"none",page_size:100,since_param:null,cursor_field:"next_cursor",results_field:"results"};
   for(var i=2;i<p.length;i++){
     var m=p[i].match(/^([a-z_]+)\s*=\s*(.+)$/);
     if(!m)throw new Error("Option '"+p[i]+"' is not key=value. Supported: pagination, auth, page_size, since_param, cursor_field, results_field.");
     var k=m[1],v=m[2].trim();
     if(k==="pagination"){
       if(["page","offset","cursor","link","none"].indexOf(v)<0)throw new Error("pagination='"+v+"' must be page, offset, cursor, link or none.");
       opt.pagination=v;
     }else if(k==="auth"){
       if(["none","bearer","api_key","basic"].indexOf(v)<0)throw new Error("auth='"+v+"' must be none, bearer, api_key or basic.");
       opt.auth=v;
     }else if(k==="page_size"){
       if(!/^\d+$/.test(v)||+v<1||+v>1000)throw new Error("page_size='"+v+"' must be an integer 1-1000 (most APIs cap page size; check yours).");
       opt.page_size=+v;
     }else if(k==="since_param"){
       if(!/^[A-Za-z_][\w.-]*$/.test(v))throw new Error("since_param='"+v+"' is not a plain query-parameter name.");
       opt.since_param=v;
     }else if(k==="cursor_field"||k==="results_field"){
       if(!/^[A-Za-z_][\w]*$/.test(v))throw new Error(k+"='"+v+"' must be one plain field name.");
       opt[k]=v;
     }else throw new Error("Unknown option '"+k+"'. Supported: pagination, auth, page_size, since_param, cursor_field, results_field.");
   }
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
   /* strip pagination/watermark params the script will set itself */
   ["page","offset","cursor","limit","per_page"].forEach(function(x){url.searchParams.delete(x);});
   if(opt.since_param)url.searchParams.delete(opt.since_param);
   var base=url.toString();
   var pyStr=function(s){return JSON.stringify(String(s));};
   var sinceParam=opt.since_param||(fullLoad?null:wm+"__gte");
   /* ---- emit ---- */
   var L=[];
   L.push("import os, time, json");
   L.push("import requests");
   L.push("");
   notes.forEach(function(n){L.push(n);});
   L.push("BASE = "+pyStr(base));
   if(!fullLoad)L.push("WATERMARK = '2026-01-01T00:00:00Z'  # load from your state store; rows at the boundary are re-fetched and deduped by id below");
   if(opt.auth==="bearer"){
     L.push("HEADERS = {'Authorization': 'Bearer ' + os.environ['API_TOKEN']}  # set API_TOKEN in the environment, never in code");
   }else if(opt.auth==="api_key"){
     L.push("HEADERS = {'X-API-Key': os.environ['API_KEY']}  # rename the header if your API uses another; key from env, never in code");
   }else if(opt.auth==="basic"){
     L.push("AUTH = (os.environ['API_USER'], os.environ['API_PASSWORD'])  # credentials from env, never in code");
   }
   L.push("");
   L.push("def get(params, url=BASE):");
   L.push("    for attempt in range(5):");
   L.push("        r = requests.get(url, params=params, timeout=30"+(opt.auth==="basic"?", auth=AUTH":opt.auth==="none"?"":", headers=HEADERS")+ ")")
   L.push("        if r.status_code in (429, 503) and attempt < 4:  # rate-limited / transient");
   L.push("            time.sleep(float(r.headers.get('Retry-After', 2 ** attempt)))");
   L.push("            continue");
   L.push("        r.raise_for_status()");
   L.push("        return r");
   L.push("    raise RuntimeError('unreachable')");
   L.push("");
   L.push("def batch_of(data):");
   L.push("    if isinstance(data, list):");
   L.push("        return data");
   L.push("    batch = data.get("+pyStr(opt.results_field)+")");
   L.push("    if batch is None:");
   L.push("        raise ValueError('response has no "+opt.results_field+" list; keys were %s — set results_field=<key>' % sorted(data))");
   L.push("    return batch");
   L.push("");
   L.push("def fetch_all():");
   L.push("    rows, seen_ids = [], set()");
   L.push("    def keep(batch):");
   L.push("        for row in batch:");
   L.push("            rid = row.get('id') if isinstance(row, dict) else None");
   L.push("            if rid is not None:");
   L.push("                if rid in seen_ids:  # boundary/overlap duplicate");
   L.push("                    continue");
   L.push("                seen_ids.add(rid)");
   L.push("            rows.append(row)");
   var wmParam=fullLoad?null:pyStr(sinceParam)+": WATERMARK";
   if(opt.pagination==="page"){
     L.push("    page = 1");
     L.push("    while True:");
     L.push("        params = {'page': page, 'per_page': "+opt.page_size+(wmParam?", "+wmParam:"")+"}"+(fullLoad?"":"  # TODO: confirm the filter name ("+sinceParam+" vs since/updated_after)"));
     L.push("        batch = batch_of(get(params).json())");
     L.push("        if not batch:");
     L.push("            break");
     L.push("        keep(batch)");
     L.push("        if len(batch) < "+opt.page_size+":  # short page = last page");
     L.push("            break");
     L.push("        page += 1");
   }else if(opt.pagination==="offset"){
     L.push("    offset = 0");
     L.push("    while True:");
     L.push("        params = {'offset': offset, 'limit': "+opt.page_size+(wmParam?", "+wmParam:"")+"}");
     L.push("        batch = batch_of(get(params).json())");
     L.push("        if not batch:");
     L.push("            break");
     L.push("        keep(batch)");
     L.push("        offset += len(batch)  # advance by rows received, not requested");
     L.push("        if len(batch) < "+opt.page_size+":");
     L.push("            break");
   }else if(opt.pagination==="cursor"){
     L.push("    cursor, seen_cursors = None, set()");
     L.push("    while True:");
     L.push("        params = {'limit': "+opt.page_size+(wmParam?", "+wmParam:"")+"}");
     L.push("        if cursor:");
     L.push("            params['cursor'] = cursor");
     L.push("        data = get(params).json()");
     L.push("        batch = batch_of(data)");
     L.push("        keep(batch)");
     L.push("        cursor = data.get("+pyStr(opt.cursor_field)+") if isinstance(data, dict) else None");
     L.push("        if not cursor or not batch:");
     L.push("            break");
     L.push("        if cursor in seen_cursors:");
     L.push("            raise RuntimeError(f'API repeated cursor {cursor!r}; aborting instead of looping forever')");
     L.push("        seen_cursors.add(cursor)");
   }else if(opt.pagination==="link"){
     L.push("    url, params = BASE, {"+(wmParam||"")+"}");
     L.push("    while url:");
     L.push("        r = get(params, url=url)");
     L.push("        batch = batch_of(r.json())");
     L.push("        keep(batch)");
     L.push("        url = r.links.get('next', {}).get('url')  # RFC 5988 Link header");
     L.push("        params = {}  # the next URL already carries its query string");
   }else{ /* none */
     L.push("    params = {"+(wmParam||"")+"}");
     L.push("    keep(batch_of(get(params).json()))  # single response; if it truncates, switch pagination mode");
   }
   L.push("    return rows");
   L.push("");
   L.push("if __name__ == '__main__':");
   L.push("    data = fetch_all()");
   L.push("    print(f'{len(data)} rows')");
   if(!fullLoad){
     L.push("    vals = [r["+pyStr(wm)+"] for r in data if isinstance(r, dict) and r.get("+pyStr(wm)+") is not None]");
     L.push("    if vals:");
     L.push("        # numeric watermarks compare as numbers, timestamps/strings as text; nulls ignored");
     L.push("        nxt = max(vals) if all(isinstance(v, (int, float)) for v in vals) else max(str(v) for v in vals)");
     L.push("        print('next watermark:', nxt)  # persist as the next WATERMARK");
     L.push("    else:");
     L.push("        print('no watermark values in this batch; keep the previous WATERMARK')");
   }
   L.push("    # TODO: write rows to your warehouse / lake here (merge on id, don't blind-append)");
   return L.join("\n");
 }});
