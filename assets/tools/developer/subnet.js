/* Stackpile tool: subnet (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("subnet",{id:"subnet",cat:"Developer",name:"Subnet / CIDR Calculator",desc:"Network, broadcast, netmask, usable hosts and first/last address for an IPv4 CIDR block.",
 sample:"192.168.1.0/24",
 run:function(inp){
   var m=inp.trim().match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)\/(\d{1,2})$/);if(!m)throw new Error("Use CIDR form, e.g. 192.168.1.0/24");
   var ip=m.slice(1,5).map(Number),bits=parseInt(m[5],10);if(bits<0||bits>32||ip.some(function(o){return o>255;}))throw new Error("Invalid IP or prefix length.");
   var ipNum=((ip[0]*256+ip[1])*256+ip[2])*256+ip[3],size=Math.pow(2,32-bits),net=Math.floor(ipNum/size)*size;
   function fmt(n){return [Math.floor(n/16777216)%256,Math.floor(n/65536)%256,Math.floor(n/256)%256,n%256].join(".");}
   var mask=bits===0?0:(4294967295<<(32-bits))>>>0;
   return ["Network:    "+fmt(net)+"/"+bits,"Broadcast:  "+fmt(net+size-1),"Netmask:    "+fmt(mask),"Total addresses: "+size.toLocaleString(),"Usable hosts:    "+Math.max(0,size-2).toLocaleString(),"First usable: "+fmt(net+1),"Last usable:  "+fmt(net+size-2)].join("\n");
 }});
