/* Stackpile tool: file-checksum-verifier (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("file-checksum-verifier",{id:"file-checksum-verifier",cat:"Data Engineering",name:"File Checksum Verifier",desc:"Verify pipeline file drops against a SHA-256 manifest — paste file contents plus expected hashes and get MATCH/MISMATCH per file, computed locally.",
 sample:"manifest:\norders.csv  ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad\ncustomers.csv  7ab89ee68f05e585abbdf75303e58bbac519161a2fac7f5fc6fa273b8c1b6c22\n---\nfile: orders.csv\nabc\nfile: customers.csv\nid,name\n1,Asha\n2,Ravi",
 run:function(inp){
  /* DE pipeline angle: verify a landed file drop against the manifest the
     producer sent, before loading it. Modes (auto-detected):
       1. Manifest + contents:
            manifest:
            orders.csv  <64-hex>          (or sha256sum order: <64-hex>  orders.csv)
            ---
            file: orders.csv
            <exact file content>
       2. Single file:  expected: <64-hex>  (+ optional file: name) --- <content>
          or a lone "<64-hex>  filename" line, then ---, then content.
       3. Naive paste: just file content -> its SHA-256 + a manifest line.
          Just a manifest -> parsed and listed UNVERIFIED (no contents to hash).
     SHA-256 is implemented here synchronously (no SubtleCrypto async, no
     upload) and checked against the FIPS 180-4 "abc" vector on every run.
     Paste ambiguity is handled openly: each content is hashed as-pasted,
     without one trailing newline, and with CRLF<->LF swapped; a MATCH names
     the exact variant that matched. */
  var raw=String(inp==null?"":inp);
  if(!raw.trim())
    throw new Error("Paste a manifest plus file contents (manifest: / orders.csv  <sha256> / --- / file: orders.csv / <content>), or expected: <sha256> --- <content>, or just file content to hash it.");
  if(raw.length>2000000)throw new Error("Input is "+raw.length+" characters — capped at 2,000,000 here; verify very large files with sha256sum -c in the pipeline instead.");

  /* ---- synchronous SHA-256 (FIPS 180-4) over UTF-8 bytes ---- */
  var K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
   0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
   0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
   0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
   0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
   0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
   0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
   0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  function utf8(str){
    var bytes=[];
    for(var i=0;i<str.length;i++){
      var c=str.charCodeAt(i);
      if(c<0x80)bytes.push(c);
      else if(c<0x800){bytes.push(0xc0|(c>>6),0x80|(c&0x3f));}
      else if(c>=0xd800&&c<=0xdbff&&i+1<str.length){
        var c2=str.charCodeAt(i+1);
        if(c2>=0xdc00&&c2<=0xdfff){
          var cp=0x10000+((c-0xd800)*0x400)+(c2-0xdc00);i++;
          bytes.push(0xf0|(cp>>18),0x80|((cp>>12)&0x3f),0x80|((cp>>6)&0x3f),0x80|(cp&0x3f));
        }else bytes.push(0xef,0xbf,0xbd); /* lone surrogate -> U+FFFD */
      }
      else bytes.push(0xe0|(c>>12),0x80|((c>>6)&0x3f),0x80|(c&0x3f));
    }
    return bytes;
  }
  function rotr(x,n){return (x>>>n)|(x<<(32-n));}
  function sha256(str){
    var bytes=utf8(str),bitLen=bytes.length*8;
    bytes.push(0x80);
    while(bytes.length%64!==56)bytes.push(0);
    /* 64-bit length; inputs here are far below 2^32 bits */
    bytes.push(0,0,0,0,(bitLen>>>24)&0xff,(bitLen>>>16)&0xff,(bitLen>>>8)&0xff,bitLen&0xff);
    var H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    var w=new Array(64);
    for(var block=0;block<bytes.length;block+=64){
      var t;
      for(t=0;t<16;t++)
        w[t]=(bytes[block+t*4]<<24)|(bytes[block+t*4+1]<<16)|(bytes[block+t*4+2]<<8)|bytes[block+t*4+3];
      for(t=16;t<64;t++){
        var s0=rotr(w[t-15],7)^rotr(w[t-15],18)^(w[t-15]>>>3);
        var s1=rotr(w[t-2],17)^rotr(w[t-2],19)^(w[t-2]>>>10);
        w[t]=(w[t-16]+s0+w[t-7]+s1)|0;
      }
      var a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
      for(t=0;t<64;t++){
        var S1=rotr(e,6)^rotr(e,11)^rotr(e,25);
        var ch=(e&f)^(~e&g);
        var temp1=(h+S1+ch+K[t]+w[t])|0;
        var S0=rotr(a,2)^rotr(a,13)^rotr(a,22);
        var maj=(a&b)^(a&c)^(b&c);
        var temp2=(S0+maj)|0;
        h=g;g=f;f=e;e=(d+temp1)|0;d=c;c=b;b=a;a=(temp1+temp2)|0;
      }
      H[0]=(H[0]+a)|0;H[1]=(H[1]+b)|0;H[2]=(H[2]+c)|0;H[3]=(H[3]+d)|0;
      H[4]=(H[4]+e)|0;H[5]=(H[5]+f)|0;H[6]=(H[6]+g)|0;H[7]=(H[7]+h)|0;
    }
    return H.map(function(x){
      var s=(x>>>0).toString(16);while(s.length<8)s="0"+s;return s;}).join("");
  }
  if(sha256("abc")!=="ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")
    throw new Error("Internal SHA-256 self-check failed against the FIPS \"abc\" vector — refusing to report unverified hashes.");

  function variants(content){
    var list=[{label:"as pasted",text:content}];
    if(/\n$/.test(content))list.push({label:"without one trailing newline",text:content.replace(/\r?\n$/,"")});
    else list.push({label:"with one trailing newline added",text:content+"\n"});
    var lf=content.replace(/\r\n/g,"\n");
    if(lf!==content)list.push({label:"CRLF converted to LF",text:lf});
    else if(content.indexOf("\n")>=0)list.push({label:"LF converted to CRLF",text:content.replace(/\n/g,"\r\n")});
    var seen={},out=[];
    list.forEach(function(v){if(!seen[v.text]){seen[v.text]=1;v.hash=sha256(v.text);v.bytes=utf8(v.text).length;out.push(v);}});
    return out;
  }
  function checkHashToken(tok,where){
    tok=tok.trim().toLowerCase();
    if(/^[0-9a-f]{64}$/.test(tok))return tok;
    if(/^[0-9a-f]{32}$/.test(tok))
      throw new Error(where+": '"+tok+"' is 32 hex chars — that is an MD5, not SHA-256 (64 hex). MD5 is collision-broken; ask the producer for SHA-256 instead of verifying against MD5 here.");
    if(/^[0-9a-f]{40}$/.test(tok))
      throw new Error(where+": '"+tok+"' is 40 hex chars — that is SHA-1, not SHA-256 (64 hex). Ask the producer for SHA-256.");
    if(/^[0-9a-f]{128}$/.test(tok))throw new Error(where+": that is SHA-512 (128 hex), not SHA-256 (64 hex) — ask for the SHA-256 manifest or verify with sha512sum -c.");
    throw new Error(where+": '"+tok+"' is not a SHA-256 hash (exactly 64 hex characters). Check for a truncated paste or stray characters.");
  }
  /* Parse one manifest line -> {file,hash} or null if not manifest-shaped.
     Accepts:  file  hash | hash  file | hash *file | file: hash | file,hash | file=hash */
  function parseManifestLine(line){
    var m;
    if(m=line.match(/^SHA256\s*\((.+)\)\s*=\s*([0-9a-fA-F]{64})$/i))return{file:m[1].trim(),hash:m[2].toLowerCase()};
    if(m=line.match(/^(MD5|SHA1|SHA-1|SHA512|SHA-512)\s*\((.+)\)\s*=\s*([0-9a-fA-F]+)$/i))
      throw new Error("That is a "+m[1].toUpperCase()+" checksum for "+m[2]+" — this verifier checks SHA-256 (64 hex). "+(/md5|sha-?1/i.test(m[1])?"MD5/SHA-1 are collision-broken; ask the producer for SHA-256.":"Ask the producer for the SHA-256 manifest, or verify with sha512sum -c in the pipeline."));
    if(m=line.match(/^([0-9a-fA-F]{32}|[0-9a-fA-F]{40}|[0-9a-fA-F]{128})[ \t]+\*?\S/))
      checkHashToken(m[1],"Manifest line '"+line.slice(0,40)+"…'");
    if(m=line.match(/\s([0-9a-fA-F]{32}|[0-9a-fA-F]{40}|[0-9a-fA-F]{128})$/))
      checkHashToken(m[1],"Manifest line '"+line.slice(0,40)+"…'");
    if(m=line.match(/^([0-9a-fA-F]{64})[ \t]+\*?(\S.*)$/))return{file:m[2].trim(),hash:m[1].toLowerCase()};
    if(m=line.match(/^(\S.*?)[ \t]{2,}([0-9a-fA-F]{64})$/))return{file:m[1].trim(),hash:m[2].toLowerCase()};
    if(m=line.match(/^([^\s:,=]+)\s*[:=,]\s*([0-9a-fA-F]{64})$/))return{file:m[1].trim(),hash:m[2].toLowerCase()};
    if(m=line.match(/^(\S+)\s+([0-9a-fA-F]{64})$/))return{file:m[1].trim(),hash:m[2].toLowerCase()};
    return null;
  }

  var sepMatch=raw.match(/^([\s\S]*?)\n[ \t]*---[ \t]*\n([\s\S]*)$/);
  var head=sepMatch?sepMatch[1]:raw;
  var body=sepMatch?sepMatch[2]:null;
  var headLines=head.split("\n").map(function(l){return l.trim();}).filter(function(l){return l&&!/^#/.test(l);});

  var manifest=[],expected=null,singleFile=null,mode=null,detected="";
  var isManifestHead=headLines.length>0&&headLines.every(function(l){
    return /^manifest\s*:?$/i.test(l)||!!parseManifestLine(l);});
  if(isManifestHead){
    mode="manifest";
    headLines.forEach(function(l){
      if(/^manifest\s*:?$/i.test(l))return;
      var p=parseManifestLine(l);
      if(manifest.some(function(x){return x.file===p.file;}))
        throw new Error("Manifest lists '"+p.file+"' twice — a drop manifest must name each file once; resolve which hash is authoritative.");
      manifest.push(p);
    });
    if(!manifest.length)throw new Error("Manifest header found but no 'filename  <sha256>' lines under it.");
    detected="SHA-256 manifest ("+manifest.length+" file"+(manifest.length>1?"s":"")+")"+(body!==null?" + pasted file contents":" with no contents pasted");
  }else if(headLines.length&&headLines.every(function(l){
      return /^(expected|sha256|hash|file|filename)\s*:/i.test(l)||!!parseManifestLine(l);})){
    mode="single";
    headLines.forEach(function(l){
      var m;
      if(m=l.match(/^(?:expected|sha256|hash)\s*:\s*(\S+)$/i)){
        if(expected)throw new Error("Expected hash given twice — keep one.");
        expected=checkHashToken(m[1],"expected:");
      }else if(m=l.match(/^(?:file|filename)\s*:\s*(.+)$/i)){
        singleFile=m[1].trim();
      }else{
        var p=parseManifestLine(l);
        if(expected)throw new Error("Expected hash given twice — keep one.");
        expected=p.hash;singleFile=singleFile||p.file;
      }
    });
    if(body===null)
      throw new Error("Expected hash found but no file content — add a --- line, then paste the file content below it.");
    detected="single-file check"+(singleFile?" for "+singleFile:"")+" (expected SHA-256 + pasted content)";
  }else if(body!==null&&headLines.length&&/^[0-9a-fA-F]{20,}$/.test(headLines.join(""))){
    mode="single";expected=checkHashToken(headLines.join(""),"Header");
    detected="bare expected SHA-256 + pasted content";
  }else{
    /* Naive paste: whole input is file content (or a lone manifest). */
    var loneLines=raw.split("\n").map(function(l){return l.trim();}).filter(Boolean);
    if(loneLines.length>1&&loneLines.every(function(l){return!!parseManifestLine(l);})){
      mode="manifest";
      loneLines.forEach(function(l){manifest.push(parseManifestLine(l));});
      detected="SHA-256 manifest pasted alone ("+manifest.length+" files, no contents)";
      body=null;
    }else if(loneLines.length===1&&parseManifestLine(loneLines[0])){
      mode="manifest";manifest.push(parseManifestLine(loneLines[0]));
      detected="single manifest line pasted alone (no content)";
      body=null;
    }else{
      mode="hash-only";body=raw;
      detected="raw file content pasted (no expected hash) — computing its SHA-256";
    }
  }

  var out=["Detected: "+detected+".",
    "Assumptions: content is hashed as UTF-8 text exactly as pasted; because a paste can gain/lose a final newline or flip CRLF/LF, those variants are hashed too and any MATCH names the variant. Binary files (parquet/zip) cannot be verified from a text paste — use sha256sum -c on the real bytes."];
  var pipelineNote=["","In the pipeline, gate the load on this check, e.g.:",
    "  sha256sum -c manifest.sha256   # exits non-zero on any mismatch — fail the task, quarantine the drop, do not load",
    "  python: hashlib.sha256(open(path,'rb').read()).hexdigest() == expected"];

  if(mode==="hash-only"){
    var vs=variants(body.replace(/\n$/,""));
    out.push("","SHA-256: "+vs[0].hash,
      "Bytes: "+vs[0].bytes+"   Lines: "+body.replace(/\n$/,"").split("\n").length,
      "","Manifest line to send with the drop (rename the file):",
      "  your_file.csv  "+vs[0].hash,
      "  "+vs[0].hash+"  your_file.csv   (sha256sum format)");
    vs.slice(1).forEach(function(v){
      out.push("  variant ("+v.label+"): "+v.hash);});
    out.push("No verdict: nothing to compare against — paste expected: <sha256> --- <content> or a manifest to get MATCH/MISMATCH.");
    return out.concat(pipelineNote).join("\n");
  }

  if(mode==="single"){
    var content=body;
    var sv=variants(content);
    var hit=sv.filter(function(v){return v.hash===expected;})[0];
    out.push("",(hit?"✅ MATCH":"❌ MISMATCH")+(singleFile?" — "+singleFile:""),
      "Expected: "+expected,
      "Computed: "+sv[0].hash+"  ("+sv[0].bytes+" bytes, as pasted)");
    if(hit&&hit!==sv[0])
      out.push("Matched variant: "+hit.label+" ("+hit.bytes+" bytes) — the as-pasted bytes differ only by that paste artifact; the underlying file is intact, but fix the transfer so bytes arrive exactly.");
    if(!hit){
      sv.slice(1).forEach(function(v){out.push("  variant ("+v.label+"): "+v.hash);});
      out.push("No variant matched. Likely causes, in order: truncated/partial file, wrong file paired with this hash, content edited after hashing, or a binary file pasted as text. Do not load it; re-request the drop.");
    }
    return out.concat(pipelineNote).join("\n");
  }

  /* manifest mode */
  var contents={};
  if(body!==null){
    var parts=body.split(/^file\s*:\s*(.+)$/im);
    /* parts: [prelude, name1, content1, name2, content2, …] */
    if(parts.length===1){
      if(manifest.length===1){contents[manifest[0].file]=body;}
      else throw new Error("Manifest has "+manifest.length+" files but the content section has no 'file: <name>' headers — label each pasted file, e.g. file: orders.csv then its content, file: customers.csv then its content.");
    }else{
      if(parts[0].trim())
        throw new Error("Content before the first 'file:' header ('"+parts[0].trim().slice(0,60)+"…') belongs to no file — move it under a file: <name> header or delete it.");
      for(var i=1;i<parts.length;i+=2){
        var fname=parts[i].trim(),fcontent=parts[i+1]||"";
        if(contents[fname]!==undefined)throw new Error("Content for '"+fname+"' pasted twice — keep one copy.");
        contents[fname]=fcontent.replace(/^\r?\n/,"").replace(/\n$/,"");
      }
    }
  }
  var counts={match:0,mismatch:0,missing:0,extra:0};
  out.push("");
  manifest.forEach(function(entry){
    var c=contents[entry.file];
    if(c===undefined){
      counts.missing++;
      out.push("⚠ UNVERIFIED  "+entry.file+"  expected "+entry.hash+" — no content pasted for this file.");
      return;
    }
    var vs2=variants(c);
    var hit2=vs2.filter(function(v){return v.hash===entry.hash;})[0];
    if(hit2){
      counts.match++;
      out.push("✅ MATCH       "+entry.file+"  "+entry.hash+(hit2!==vs2[0]?"  (variant: "+hit2.label+")":"")+"  ("+hit2.bytes+" bytes)");
    }else{
      counts.mismatch++;
      out.push("❌ MISMATCH    "+entry.file,
        "               expected "+entry.hash,
        "               computed "+vs2[0].hash+"  ("+vs2[0].bytes+" bytes, as pasted)");
    }
  });
  Object.keys(contents).forEach(function(fname){
    if(!manifest.some(function(x){return x.file===fname;})){
      counts.extra++;
      out.push("⚠ NOT IN MANIFEST  "+fname+"  sha256 "+sha256(contents[fname])+" — content pasted for a file the producer did not list; an unlisted file in a drop is a red flag, not a bonus.");
    }
  });
  out.push("","Verdict: "+counts.match+" MATCH, "+counts.mismatch+" MISMATCH, "+counts.missing+" UNVERIFIED (no content), "+counts.extra+" not in manifest — out of "+manifest.length+" manifest file(s).");
  if(counts.mismatch)out.push("❌ DO NOT LOAD: at least one file differs from the manifest. Quarantine the drop and re-request it; loading a partial/corrupt file silently poisons downstream tables.");
  else if(counts.missing||counts.extra)out.push("⚠ INCOMPLETE: nothing mismatched, but the drop is not fully verified — paste the missing contents (and explain unlisted files) before loading.");
  else out.push("✅ DROP VERIFIED: every manifest file matches its SHA-256. Safe to load; keep the manifest with the run metadata for lineage.");
  out.push("","Manifest in sha256sum format (save as manifest.sha256 next to the files):");
  manifest.forEach(function(e){out.push("  "+e.hash+"  "+e.file);});
  return out.concat(pipelineNote).join("\n");
 }});
