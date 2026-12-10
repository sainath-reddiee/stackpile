/* Stackpile tool: dns-deferred (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dns-deferred",{id:"dns-deferred",cat:"Developer",name:"DNS & IP Lookup Tools",desc:"Partly shipped, partly impossible — read carefully. DNS record lookups now WORK: use the DNS Lookup (over HTTPS) tool in this category, the one tool here that talks to a public resolver. What remains impossible in any web page — and is therefore not faked here — is raw port scanning and direct socket checks: browsers expose no such API, so a port 'checker' in a page would be theatre. Offline, this hub offers the Subnet / CIDR Calculator, IP Address Converter, IP Range tools and IPv6 tools.",
 sample:"",noInput:true,
 run:function(){
   return "Deferred, on purpose:\n\n• DNS / MX / Nameserver Lookup — needs a live resolver query.\n• Hostname → IP and Website → IP — needs live DNS.\n• Open Port Checker — browsers cannot open raw TCP probes; any in-page version would be fake.\n• My IP — needs a server to see your address; this page has none.\n\nEverything Stackpile does offer runs 100% on this device. The offline IP tools (Subnet / CIDR, IP Converter, IP Range → CIDR, IPv6) are in this same Developer list.";
 }});
