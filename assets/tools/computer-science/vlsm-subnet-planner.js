/* Stackpile tool: vlsm-subnet-planner (Computer Science). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("vlsm-subnet-planner",{id:"vlsm-subnet-planner",cat:"Computer Science",name:"VLSM Subnet Planner",desc:"Split a base network into variable-length subnets sized to each department's host count, with network/broadcast/usable ranges and waste per subnet.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="vlsmBase">Base network (CIDR)</label><input type="text" id="vlsmBase" value="192.168.1.0/24"></div></div><div class="row"><div><label class="f" for="vlsmNeeds">Subnets needed — one per line: name, hosts required</label><textarea id="vlsmNeeds" rows="5">Sales,50\nEngineering,20\nHR,10\nServers,5</textarea></div></div><p class="mono">Largest subnet is allocated first (that is what makes VLSM pack without gaps). Host counts are usable hosts; network + broadcast addresses are added on top. For a single subnet\u2019s details, use the Subnet Calculator instead.</p>',
 noInput:true,
 run:function(){
  var baseRaw=($("vlsmBase").value||"").trim();
  var m=baseRaw.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
  if(!m)throw new Error("Base network must be CIDR form, e.g. 192.168.1.0/24");
  var octets=[+m[1],+m[2],+m[3],+m[4]],prefix=+m[5];
  if(octets.some(function(o){return o>255;}))throw new Error("Each octet of the base address must be 0-255.");
  if(prefix<8||prefix>30)throw new Error("Base prefix must be /8 to /30 for a VLSM plan (a /31 or /32 has no room to subnet).");
  function toInt(o){return ((o[0]<<24)>>>0)+(o[1]<<16)+(o[2]<<8)+o[3];}
  function toIp(x){return [(x>>>24)&255,(x>>>16)&255,(x>>>8)&255,x&255].join(".");}
  function mask(p){return p===0?0:(0xFFFFFFFF<<(32-p))>>>0;}
  var baseInt=toInt(octets),network=(baseInt&mask(prefix))>>>0,baseSize=Math.pow(2,32-prefix);
  var notes=[];
  if(network!==baseInt)notes.push("Note: "+baseRaw+" is not a network address; normalised to "+toIp(network)+"/"+prefix+".");
  var raw=($("vlsmNeeds").value||"").trim();
  if(!raw)throw new Error("List the subnets you need, one per line: name, hosts. Example: Sales,50");
  var needs=[],seen={};
  raw.split(/\n/).forEach(function(line,i){
    line=line.trim();if(!line)return;
    var p=line.split(/[,\t]+/).map(function(s){return s.trim();}).filter(Boolean);
    if(p.length<2)throw new Error("Line "+(i+1)+" ('"+line+"') must be: name, hosts required.");
    var hosts=Number(p[p.length-1]),name=p.slice(0,-1).join(" ");
    if(seen[name.toLowerCase()])throw new Error("Duplicate subnet name '"+name+"'.");
    seen[name.toLowerCase()]=1;
    if(!isFinite(hosts)||hosts<1||Math.floor(hosts)!==hosts)throw new Error("Subnet '"+name+"': hosts required must be a whole number of at least 1.");
    needs.push({name:name,hosts:hosts,order:needs.length});
  });
  if(needs.length>64)throw new Error("At most 64 subnets in one plan.");
  needs.forEach(function(nd){
    var size=4;
    while(size-2<nd.hosts)size*=2;
    nd.size=size;nd.prefix=32-Math.round(Math.log2(size));nd.usable=size-2;nd.waste=nd.usable-nd.hosts;
  });
  var sorted=needs.slice().sort(function(x,y){return y.size-x.size||x.order-y.order;});
  var totalNeeded=sorted.reduce(function(s,nd){return s+nd.size;},0);
  if(totalNeeded>baseSize){
    throw new Error("Does not fit: subnets need "+totalNeeded+" addresses in total but "+toIp(network)+"/"+prefix+" holds only "+baseSize+". Use a larger base network (smaller prefix) or reduce host counts. Largest single subnet needs a /"+sorted[0].prefix+" ("+sorted[0].size+" addresses).");
  }
  var cursor=network,allocs=[];
  sorted.forEach(function(nd){
    // cursor is always block-aligned because we allocate largest-first from an aligned base
    var net=cursor,bcast=net+nd.size-1;
    allocs.push({name:nd.name,hosts:nd.hosts,prefix:nd.prefix,size:nd.size,usable:nd.usable,waste:nd.waste,
      network:toIp(net),broadcast:toIp(bcast),first:toIp(net+1),last:toIp(bcast-1),
      mask:toIp(mask(nd.prefix)),util:Math.round(nd.hosts/nd.usable*1000)/10});
    cursor=bcast+1;
  });
  var used=cursor-network,free=baseSize-used;
  var out=["VLSM plan for "+toIp(network)+"/"+prefix+" ("+baseSize+" addresses, mask "+toIp(mask(prefix))+")",
    "Allocating largest-first so every block lands on its natural boundary — no gaps between subnets."];
  notes.forEach(function(n){out.push(n);});
  out.push("","Subnet          Hosts  CIDR              Mask             Usable range                      Broadcast        Waste  Used");
  allocs.forEach(function(al){
    out.push((al.name+"                ").slice(0,16)+(String(al.hosts)+"      ").slice(0,7)+
      ((al.network+"/"+al.prefix)+"                  ").slice(0,18)+(al.mask+"                ").slice(0,17)+
      ((al.first+" - "+al.last)+"                                  ").slice(0,34)+(al.broadcast+"                ").slice(0,17)+
      (String(al.waste)+"      ").slice(0,7)+al.util+"%");
  });
  out.push("","How each size was chosen (hosts + network + broadcast, rounded up to a power of two):");
  allocs.forEach(function(al){
    out.push("  "+al.name+": "+al.hosts+" hosts + 2 = "+(al.hosts+2)+" -> block of "+al.size+" = /"+al.prefix+" ("+al.usable+" usable, "+al.waste+" spare)");
  });
  out.push("","Summary:",
    "  Addresses allocated: "+used+" of "+baseSize+" ("+(Math.round(used/baseSize*1000)/10)+"%)",
    "  Addresses free:      "+free+(free>0?"  (next free address "+toIp(cursor)+"; free space is one contiguous tail block because of largest-first allocation)":"  (base network exactly full)"),
    "  Spare usable hosts inside subnets: "+allocs.reduce(function(s,al){return s+al.waste;},0)+" (growth headroom, not waste in the addressing sense)",
    "  Subnets: "+allocs.length);
  if(free>0){
    var freePrefix=32-Math.floor(Math.log2(free));
    out.push("  The free tail could host one more subnet of up to "+(Math.pow(2,32-freePrefix)-2)+" usable hosts (/"+freePrefix+") if aligned, or several smaller ones — re-run with it added to check.");
  }
  out.push("","Routing note: advertise the aggregate "+toIp(network)+"/"+prefix+" upstream if all these subnets sit behind one router; keep the individual /"+allocs.map(function(al){return al.prefix;}).join(", /")+" routes internally.",
    "","Limits: IPv4 only; classic network/broadcast reservation assumed (no /31 point-to-point links per RFC 3021, no /32 host routes). Host counts should include gateways, printers and growth — a subnet that fills up must be renumbered, so the spare capacity above is deliberate.");
  return out.join("\n");
 }});
