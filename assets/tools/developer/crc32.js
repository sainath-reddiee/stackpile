/* Stackpile tool: crc32 (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("crc32",{id:"crc32",cat:"Developer",name:"CRC-32 Checksum",desc:"The CRC-32 (IEEE, as used by ZIP and PNG) of any text — the classic check value for “123456789” is CBF43926.",sample:"123456789",
 run:function(inp){var table=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);table[n]=c>>>0;}var bytes=new TextEncoder().encode(inp);var crc=0xFFFFFFFF;for(var i=0;i<bytes.length;i++)crc=table[(crc^bytes[i])&0xFF]^(crc>>>8);crc=(crc^0xFFFFFFFF)>>>0;return ["CRC-32: "+crc.toString(16).toUpperCase().padStart(8,"0"),"Decimal: "+crc,"Input: "+bytes.length+" bytes (UTF-8)"].join("\n");}});
