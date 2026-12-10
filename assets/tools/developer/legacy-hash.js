/* Stackpile tool: legacy-hash (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("legacy-hash",{id:"legacy-hash",cat:"Developer",name:"Legacy Hashes — MD5 · MD4 · NTLM · CRC-16",desc:"The older digests other tools still ask for: MD5 (RFC 1321) and MD4 (RFC 1320) implemented here and checked against the RFC test suites, NTLM (MD4 of the UTF-16LE password — the Windows hash), CRC-16 in CCITT-FALSE and MODBUS flavours, Adler-32, and a plain byte-sum checksum. Not included, deliberately: MD2, MD6, Whirlpool and the truncated SHA-512/224 and /256 — no browser crypto API offers them and their constant tables are too easy to get subtly wrong to hand-roll responsibly. MD5 and MD4 are collision-broken: fine for checksums and legacy interop, never for security.",
 sample:"data-engineer-hub",
 run:function(inp){
   var bytes=new TextEncoder().encode(inp);
   function h16(n){return "0x"+n.toString(16).toUpperCase().padStart(4,"0");}
   var sum=0;for(var i=0;i<bytes.length;i++)sum=(sum+bytes[i])&0xffff;
   return ["MD5:        "+SPX.md5Bytes(bytes),
     "MD4:        "+SPX.md4Bytes(bytes),
     "NTLM:       "+SPX.ntlm(inp)+"   (treats the input as a password)",
     "CRC-16 CCITT-FALSE: "+h16(SPX.crc16(bytes,"ccitt")),
     "CRC-16 MODBUS:      "+h16(SPX.crc16(bytes,"modbus")),
     "Adler-32:   0x"+SPX.adler32(bytes).toString(16).toUpperCase().padStart(8,"0"),
     "Byte sum (16-bit): "+h16(sum)].join("\n");
 }});
