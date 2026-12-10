/* Stackpile tool: dns-lookup (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dns-lookup",{id:"dns-lookup",cat:"Developer",name:"DNS Lookup (over HTTPS)",desc:"Real DNS answers for any domain — A, AAAA, MX, TXT, NS, CNAME, SOA, CAA, SRV — fetched live from a public resolver over HTTPS (DNS-over-HTTPS). This is the one lookup tool in the hub that talks to the network: your query goes to Cloudflare's public resolver (1.1.1.1), with Google's resolver as fallback, exactly as it would from any DNS tool. The rest of Stackpile still makes no network calls with your data.",
 sample:"dataengineerhub.blog",
 extras:'<label class="f" for="dnsType">Record type</label><select id="dnsType"><option value="A">A — IPv4 addresses</option><option value="AAAA">AAAA — IPv6 addresses</option><option value="MX">MX — mail servers</option><option value="TXT">TXT — text / verification records</option><option value="NS">NS — nameservers</option><option value="CNAME">CNAME — alias target</option><option value="SOA">SOA — zone authority</option><option value="CAA">CAA — certificate authorities allowed</option><option value="SRV">SRV — service records</option><option value="ANY">All common types</option></select>',
 run:function(inp){
   var name=(inp||"").trim().replace(/^https?:\/\//,"").replace(/\/.*$/,"").replace(/\.$/,"");
   if(!name||name.indexOf(".")<0)throw new Error("Enter a domain name, e.g. dataengineerhub.blog");
   var type=($("dnsType")&&$("dnsType").value)||"A";
   var TYPES={A:1,AAAA:28,MX:15,TXT:16,NS:2,CNAME:5,SOA:6,CAA:257,SRV:33};
   var TNAMES={1:"A",2:"NS",5:"CNAME",6:"SOA",15:"MX",16:"TXT",28:"AAAA",33:"SRV",257:"CAA"};
   function query(t){
     var url="https://cloudflare-dns.com/dns-query?name="+encodeURIComponent(name)+"&type="+t;
     return fetch(url,{headers:{Accept:"application/dns-json"}}).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.json();})
     .catch(function(){
       return fetch("https://dns.google/resolve?name="+encodeURIComponent(name)+"&type="+t).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.json();});
     });
   }
   function render(res,tlabel){
     var out=[];
     if(res.Status===3){out.push(tlabel+": NXDOMAIN — this name does not exist.");return out;}
     if(res.Status!==0){out.push(tlabel+": resolver status "+res.Status+" (2 = SERVFAIL, 5 = REFUSED).");return out;}
     var ans=res.Answer||[];
     if(!ans.length){out.push(tlabel+": no records of this type — the domain exists but publishes none.");return out;}
     ans.forEach(function(a){out.push("  "+(TNAMES[a.type]||a.type)+"  "+a.data+"   (TTL "+a.TTL+"s)");});
     return out;
   }
   if(type==="ANY"){
     var keys=["A","AAAA","MX","TXT","NS","CNAME","SOA"];
     return Promise.all(keys.map(function(k){return query(k).then(function(r){return [k,r];}).catch(function(e){return [k,null];});})).then(function(all){
       var out=["DNS for "+name+" — live from a public resolver (DNS-over-HTTPS):",""];
       all.forEach(function(pair){out.push(pair[0]+":");if(pair[1])out=out.concat(render(pair[1],pair[0]));else out.push("  lookup failed (network or resolver unreachable)");out.push("");});
       out.push("Answers come from the resolver's cache — after a DNS change, wait for the old TTL to expire before trusting a result.");
       return out.join("\n");
     });
   }
   return query(type).then(function(res){
     var out=["DNS for "+name+" — live from a public resolver (DNS-over-HTTPS):",""];
     out=out.concat(render(res,type));
     if(res.Question&&res.Question.length)out.push("","Queried: "+res.Question[0].name+" type "+type);
     out.push("Answers come from the resolver's cache — after a DNS change, wait for the old TTL to expire before trusting a result.");
     return out.join("\n");
   }).catch(function(e){throw new Error("The lookup failed — both public resolvers were unreachable from this browser ("+(e.message||e)+"). Check your connection and try again.");});
 }});
