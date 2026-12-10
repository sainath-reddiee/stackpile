/* Stackpile tool: vcard-gen (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("vcard-gen",{id:"vcard-gen",cat:"Utilities",name:"vCard Contact Generator",desc:"Turn a name, phone, email and organisation into a vCard (.vcf) — the universal contact format phones import directly. Save the output as a .vcf, or paste it into a QR generator to make a scan-my-contact code.",
 noInput:true,
 extras:'<div class="row"><div><label class="f" for="vcName">Full name</label><input type="text" id="vcName" value="Asha Verma"></div><div><label class="f" for="vcOrg">Organisation</label><input type="text" id="vcOrg" value="Data Platform Team"></div></div><div class="row"><div><label class="f" for="vcPhone">Phone</label><input type="text" id="vcPhone" value="+91 98XXX XXXXX"></div><div><label class="f" for="vcEmail">Email</label><input type="text" id="vcEmail" value="asha@example.com"></div></div><label class="f" for="vcTitle">Job title</label><input type="text" id="vcTitle" value="Lead Data Engineer">',
 run:function(){
  function g(id){var e=$(id);return e?e.value.trim():"";}
  function xe(s){return s.replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,");}
  var name=g("vcName");if(!name)throw new Error("A name is required.");
  var parts=name.split(/\s+/),last=parts.length>1?parts[parts.length-1]:"",first=parts.slice(0,-1).join(" ")||name;
  var out=["BEGIN:VCARD","VERSION:3.0","N:"+xe(last)+";"+xe(first)+";;;","FN:"+xe(name)];
  if(g("vcOrg"))out.push("ORG:"+xe(g("vcOrg")));
  if(g("vcTitle"))out.push("TITLE:"+xe(g("vcTitle")));
  if(g("vcPhone"))out.push("TEL;TYPE=CELL:"+xe(g("vcPhone")));
  if(g("vcEmail"))out.push("EMAIL:"+xe(g("vcEmail")));
  out.push("END:VCARD");
  return out.join("\r\n")+"\n\nSave as contact.vcf and send it — phones and mail apps import it as a contact. Or paste the block above (without this note) into the QR Code tool to print a scan-to-save contact code.";
 }});
