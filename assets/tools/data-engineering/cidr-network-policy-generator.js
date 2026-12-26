/* Stackpile tool: cidr-network-policy-generator (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cidr-network-policy-generator",{id:"cidr-network-policy-generator",cat:"Data Engineering",name:"CIDR Network Policy Generator",desc:"Validate IPs/CIDRs and generate a Snowflake network policy plus AWS security-group JSON — with loud flags for 0.0.0.0/0 and overlaps.",
 sample:"office 203.0.113.10\nvpn 198.51.100.0/24\nci-runner 192.0.2.55/32\nblock 45.155.204.0/24",
 run:function(inp){
  var text=String(inp==null?"":inp).trim();
  if(!text)throw new Error("Paste IPs or CIDRs, one per line (a bare IP becomes /32), optionally labelled: 'office 203.0.113.10'. English works too: 'allow office 203.0.113.10 and VPN 198.51.100.0/24 on port 443, block 45.155.204.0/24'.");
  if(/::|[0-9a-fA-F]{1,4}:[0-9a-fA-F:]{2,}/.test(text)&&!/\d{1,3}(\.\d{1,3}){3}/.test(text))
    throw new Error("That looks like IPv6 — this generator is IPv4-only (Snowflake network policies and the SG JSON below are IPv4). Paste IPv4 addresses/CIDRs like 203.0.113.10 or 198.51.100.0/24.");
  var portM=text.match(/\bport\s+(\d{1,6})\b/i);
  var port=443,portAssumed=true;
  if(portM){port=Number(portM[1]);portAssumed=false;
    if(port<1||port>65535)throw new Error("Port "+portM[1]+" is invalid — ports run 1–65535. Fix it or drop the port and 443 is assumed for the AWS rule.");}
  var nameM=text.match(/\b(?:policy\s+name|name(?:d)?)\s*[:=]?\s*([A-Za-z][A-Za-z0-9_]{2,40})\b/i);
  var policyName=nameM?nameM[1].toUpperCase():"INGESTION_ALLOWLIST";
  function parseCidr(tok){
    var m=tok.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,3}))?$/);
    if(!m)return null;
    var oct=[+m[1],+m[2],+m[3],+m[4]];
    for(var i=0;i<4;i++){
      if(oct[i]>255)throw new Error("'"+tok+"' is not a valid IPv4 address — octet "+(i+1)+" is "+oct[i]+", and octets run 0–255. Check for a typo.");
      if(/^0\d+$/.test(m[i+1]))throw new Error("'"+tok+"' has a leading zero in octet "+(i+1)+" ('"+m[i+1]+"') — some parsers read that as octal, so it is ambiguous. Rewrite it without the leading zero.");
    }
    var prefix=m[5]==null?32:Number(m[5]);
    if(prefix>32)throw new Error("'"+tok+"' has prefix /"+prefix+" — IPv4 prefixes run /0 to /32. A single host is /32, a /24 is 256 addresses.");
    var ip=((oct[0]*256+oct[1])*256+oct[2])*256+oct[3];
    var size=Math.pow(2,32-prefix);
    var network=Math.floor(ip/size)*size;
    function dotted(n){return [Math.floor(n/16777216)%256,Math.floor(n/65536)%256,Math.floor(n/256)%256,n%256].join(".");}
    return {raw:tok,ip:ip,prefix:prefix,size:size,network:network,broadcast:network+size-1,
      cidr:dotted(network)+"/"+prefix,hostBits:ip!==network,bare:m[5]==null,
      priv:oct[0]===10||(oct[0]===172&&oct[1]>=16&&oct[1]<=31)||(oct[0]===192&&oct[1]===168),
      loop:oct[0]===127,linkLocal:oct[0]===169&&oct[1]===254};
  }
  if(/\bport\s+(?!\d)/i.test(text))throw new Error("'port' must be followed by a number 1-65535, e.g. 'port 5432' — or drop it and 443 is assumed.");
  var badP=text.match(/\d+\.\d+\.\d+\.\d+\/([^\s,;]+)/g)||[];
  badP.forEach(function(t){var suf=t.split("/")[1];if(!/^\d+$/.test(suf)&&!/^\d+\.\d+\.\d+\.\d+$/.test(suf))throw new Error("'"+t+"' has an invalid prefix '/"+suf+"' — use /0 to /32 (single host /32, /24 = 256 addresses) or a netmask like /255.255.255.0.");});
  function ipNum(a){return a.split(".").reduce(function(n,o){if(+o>255)throw new Error("'"+a+"' is not valid IPv4 — octets run 0-255.");return n*256+ +o;},0);}
  function dotted2(n){return [Math.floor(n/16777216)%256,Math.floor(n/65536)%256,Math.floor(n/256)%256,n%256].join(".");}
  text=text.replace(/(\d+\.\d+\.\d+\.\d+)\/(\d+\.\d+\.\d+\.\d+)/g,function(m,ip,mask){var mv=ipNum(mask),inv=(~mv)>>>0;if(inv&(inv+1))throw new Error("Netmask "+mask+" is not contiguous — it is not a CIDR mask; use a prefix like /24.");var bits=0,x=mv;while(x){bits+=x&1;x>>>=1;}return ip+"/"+bits;});
  text=text.replace(/(\d+\.\d+\.\d+\.\d+)\s*[-–]\s*(\d+\.\d+\.\d+\.\d+)/g,function(m,a,b){var lo=ipNum(a),hi=ipNum(b);if(hi<lo)throw new Error("IP range "+m+" ends before it starts — swap the endpoints.");var out=[];while(lo<=hi){var maxSize=lo===0?4294967296:(lo&-lo)>>>0;while(lo+maxSize-1>hi)maxSize/=2;var pre=32-Math.log2(maxSize);out.push(dotted2(lo)+"/"+pre);lo+=maxSize;}return out.join(", ");});
  var entries=[],english=false;
  var lines=text.split(/\r?\n/).map(function(s){return s.trim();}).filter(Boolean);
  var ipLike=/\d{1,3}(?:\.\d{1,3}){3}(?:\/\d{1,3})?/g;
  lines.forEach(function(line){
    var toks=line.match(ipLike)||[];
    var rest=line.replace(ipLike," ").replace(/\bport\s+\d+\b/i," ").replace(/\b(?:policy\s+name|named?)\s*[:=]?\s*[A-Za-z][A-Za-z0-9_]*/i," ");
    if(!toks.length){
      if(/^\d+\.\d+/.test(line)||/\d+\.\d+\.\d+/.test(line))
        throw new Error("Line '"+line.slice(0,80)+"' looks like a malformed IP — IPv4 is four octets 0–255 with an optional /0–/32, e.g. 203.0.113.10 or 198.51.100.0/24.");
      if(entries.length||lines.length>1&&/\b(allow|block|deny|office|vpn)\b/i.test(line)){english=true;return;}
      throw new Error("No IP address found in '"+line.slice(0,80)+"'. Paste IPv4/CIDR lines like 'office 203.0.113.10' or '198.51.100.0/24', or English: 'allow office 203.0.113.10, block 45.155.204.0/24'.");
    }
    /* allow/block context: keyword before each address in the line */
    var lower=line.toLowerCase(),searchFrom=0;
    toks.forEach(function(tok){
      var idx=lower.indexOf(tok.toLowerCase(),searchFrom);searchFrom=idx+tok.length;
      var before=lower.slice(0,idx);
      var lastBlock=Math.max(before.lastIndexOf("block"),before.lastIndexOf("deny"),before.lastIndexOf("blacklist"));
      var lastAllow=Math.max(before.lastIndexOf("allow"),before.lastIndexOf("whitelist"),before.lastIndexOf("permit"));
      var blocked=lastBlock>lastAllow;
      if(/\b(allow|block|deny|whitelist|blacklist|permit)\b/.test(before))english=true;
      var label=rest.replace(/\b(allow|block|deny|whitelist|blacklist|permit|and|the|from|ips?|addresses?|range|on)\b/gi," ")
        .replace(/[,;:()#\-–—]/g," ").replace(/\s+/g," ").trim();
      if(toks.length>1)label="";
      var e=parseCidr(tok);e.blocked=blocked;e.label=label;
      entries.push(e);
    });
  });
  if(!entries.length)throw new Error("No IPv4 address or CIDR found — paste lines like 'office 203.0.113.10' or '198.51.100.0/24'.");
  var warnings=[],seen={};
  entries.forEach(function(e){
    var key=(e.blocked?"B":"A")+e.cidr;
    if(seen[key])warnings.push("Duplicate: "+e.cidr+" ("+(e.blocked?"blocked":"allowed")+") listed more than once — deduplicated in the policy below.");
    seen[key]=1;
    if(e.hostBits)warnings.push("⚠ "+e.raw+" has host bits set for a /"+e.prefix+" — the network is "+e.cidr+", and that whole range ("+e.size.toLocaleString("en-US")+" addresses) is what the policy will match, not just "+e.raw.split("/")[0]+".");
    if(e.cidr==="0.0.0.0/0"&&!e.blocked)warnings.push("⚠⚠ CRITICAL: 0.0.0.0/0 ALLOWS THE ENTIRE INTERNET — every IPv4 address on Earth. This defeats the network policy completely; it is included below only because you pasted it. Remove it unless this is a deliberate, temporary break-glass.");
    else if(e.prefix===0)warnings.push("⚠ "+e.raw+" is a /0 — it covers all 4,294,967,296 IPv4 addresses"+(e.blocked?" (blocking everything — nothing will connect)":"")+".");
    else if(e.prefix<=8&&!e.blocked)warnings.push("⚠ "+e.cidr+" is very broad (/"+e.prefix+" = "+e.size.toLocaleString("en-US")+" addresses) — that is an ISP/country-sized range, not an office. Narrow it if you can.");
    else if(e.prefix<=16&&!e.blocked)warnings.push("Note: "+e.cidr+" covers "+e.size.toLocaleString("en-US")+" addresses — fine for a corporate NAT range, wide for a single site.");
    if(e.priv)warnings.push("Note: "+e.cidr+" is RFC1918 private space — Snowflake/AWS see your public egress IP, so a private range only matches inside a VPC/private link, never from the public internet.");
    if(e.loop)warnings.push("⚠ "+e.cidr+" is loopback (127.0.0.0/8) — it will never match a remote connection; remove it unless you are testing locally.");
    if(e.linkLocal)warnings.push("⚠ "+e.cidr+" is link-local (169.254.0.0/16) — not routable; it will not match real traffic.");
  });
  for(var i=0;i<entries.length;i++)for(var j=i+1;j<entries.length;j++){
    var a=entries[i],b=entries[j];
    if(a.cidr===b.cidr)continue;
    var overlap=a.network<=b.broadcast&&b.network<=a.broadcast;
    if(overlap){
      var inner=a.size<=b.size?a:b,outer=inner===a?b:a;
      if(a.blocked!==b.blocked)warnings.push("⚠ Overlap across allow/block: "+inner.cidr+" ("+(inner.blocked?"blocked":"allowed")+") sits inside "+outer.cidr+" ("+(outer.blocked?"blocked":"allowed")+") — in Snowflake the blocked list wins; in AWS security groups there is no deny, so the block simply will not exist there.");
      else warnings.push("Overlap: "+inner.cidr+" is already covered by "+outer.cidr+" (both "+(a.blocked?"blocked":"allowed")+") — the narrower entry is redundant.");
    }
  }
  var allow=[],block=[],usedA={},usedB={};
  entries.forEach(function(e){
    var bucket=e.blocked?block:allow,used=e.blocked?usedB:usedA;
    if(!used[e.cidr]){used[e.cidr]=1;bucket.push(e);}
  });
  if(!allow.length)throw new Error("Only blocked ranges were given — a network policy needs at least one allowed IP/CIDR, otherwise nothing can connect. Add the office/VPN range to allow.");
  var out=["Detected: "+entries.length+" IPv4 entr"+(entries.length===1?"y":"ies")+(english?" from English allow/block wording":"")+" — "+allow.length+" allowed, "+block.length+" blocked; bare IPs treated as /32 single hosts; AWS port "+port+(portAssumed?" (assumed — say 'port 5432' in the input to change it)":" (from your input)")+"; policy name "+policyName+".",""];
  out.push("Ranges:");
  entries.forEach(function(e){
    out.push("  "+(e.blocked?"BLOCK ":"ALLOW ")+e.cidr+(e.label?"  ("+e.label+")":"")+" — "+e.size.toLocaleString("en-US")+" address"+(e.size===1?"":"es")+(e.prefix<31?", network "+e.cidr.split("/")[0]+", broadcast "+(function(n){return [Math.floor(n/16777216)%256,Math.floor(n/65536)%256,Math.floor(n/256)%256,n%256].join(".");})(e.broadcast):e.prefix===31?", point-to-point /31 (both addresses usable)":" (single host)"));
  });
  if(warnings.length){out.push("");warnings.forEach(function(w){out.push(w);});}
  out.push("","-- Snowflake network policy (review before applying; attaching it locks out everyone not listed):");
  out.push("CREATE OR REPLACE NETWORK POLICY "+policyName);
  out.push("  ALLOWED_IP_LIST = ("+allow.map(function(e){return "'"+e.cidr+"'";}).join(", ")+")"+(block.length?"":";"));
  if(block.length)out.push("  BLOCKED_IP_LIST = ("+block.map(function(e){return "'"+e.cidr+"'";}).join(", ")+");");
  out.push("-- Attach to one user first, test, then the account:");
  out.push("-- ALTER USER <username> SET NETWORK_POLICY = "+policyName+";");
  out.push("-- ALTER ACCOUNT SET NETWORK_POLICY = "+policyName+";  -- account-wide: keep a break-glass admin IP in the allow list");
  var sg={IpPermissions:[{IpProtocol:"tcp",FromPort:port,ToPort:port,
    IpRanges:allow.map(function(e){var r={CidrIp:e.cidr};if(e.label)r.Description=e.label.slice(0,255);return r;})} ]};
  out.push("","AWS security-group ingress (authorize-security-group-ingress --ip-permissions):",
    JSON.stringify(sg,null,2));
  if(block.length)out.push("Note: security groups have no deny rules — the "+block.length+" blocked range(s) above are NOT in the SG JSON. Enforce blocks with a NACL, WAF, or the Snowflake BLOCKED_IP_LIST.");
  if(allow.some(function(e){return e.cidr==="0.0.0.0/0";}))out.push("⚠ Reminder: the SG JSON above opens port "+port+" to 0.0.0.0/0 because you pasted it — AWS will flag this as unrestricted ingress. Narrow it before applying.");
  return out.join("\n");
 }});
