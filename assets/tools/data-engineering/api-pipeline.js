/* Stackpile tool: api-pipeline (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("api-pipeline",{id:"api-pipeline",cat:"Data Engineering",name:"API → Pipeline Generator (Python)",desc:"Generate a Python API-ingestion script with pagination, retries and a watermark — the production pattern for REST sources, written for you in-house.",
 sample:"https://api.example.com/orders | updated_at",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});
   if(!p[0])throw new Error("Use: https://api.example.com/orders | watermark_field");
   var wm=p[1]||"updated_at";
   if(!/^[A-Za-z_][\w]*$/.test(wm))throw new Error("Watermark field '"+wm+"' must be one plain field name.");
   return "import requests, time, json\n\nBASE = '"+p[0]+"'\nWATERMARK = '2026-01-01T00:00:00Z'  # load from your state store\n\ndef fetch_pages():\n    page, rows = 1, []\n    while True:\n        for attempt in range(3):\n            try:\n                r = requests.get(BASE, params={'page': page, '"+wm+"__gte': WATERMARK}, timeout=30)  # TODO: confirm the API filter name for "+wm+" (since / updated_after / "+wm+"__gte vary by API)\n                r.raise_for_status(); break\n            except requests.RequestException:\n                if attempt == 2: raise\n                time.sleep(2 ** attempt)\n        data = r.json()\n        batch = data if isinstance(data, list) else data.get('results', [])\n        if not batch: break\n        rows.extend(batch); page += 1\n    return rows\n\nif __name__ == '__main__':\n    data = fetch_pages()\n    print(f'{len(data)} rows')\n    if data: print('next watermark:', max(str(r.get('"+wm+"', '')) for r in data if isinstance(r, dict)))  # persist as next WATERMARK\n    # TODO: write rows to your warehouse / lake here";
 }});
