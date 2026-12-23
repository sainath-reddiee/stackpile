/* Stackpile tool: med-hcpcs-lookup (Medical Coding). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("med-hcpcs-lookup",{id:"med-hcpcs-lookup",cat:"Medical Coding",name:"HCPCS Level II Lookup (Jan 2027)",desc:"Search the 8,929 HCPCS Level II codes (supplies, equipment, drugs, non-physician services) from the CMS January 2027 file — long and short descriptions, added and termination dates on every result. Level II only: CPT (Level I) is AMA-copyrighted and lives in the CPT tool.",
 sample:"A4253",
 extras:'<label class="f" for="medHcpcsDos">Date of service (optional — checked against the code\'s added / termination dates; never stored)</label><input type="date" id="medHcpcsDos">',
 run:function(inp){
  return medLoad(__MEDDATA_6,"MED_HCPCS27").then(function(){
   var data=window.MED_HCPCS27;
   var rows=data.codes.map(function(r){var p=r.split("|");return {c:p[0],l:p[1],s:p[2],add:p[3],term:p[4]};});
   var q=(inp||"").trim();if(!q)throw new Error("Type a HCPCS code (A4253, J3490) or search words (blood glucose test strips).");
   var toks=q.split(/[\s,;]+/).filter(Boolean);
   if(toks.length>1&&toks.every(function(t){return /^[A-Za-z]\d{4}$/.test(t)||/^\d{5}$/.test(t);}))
    throw new Error("That is "+toks.length+" codes (“"+toks.join("”, “")+"”) — this lookup takes ONE HCPCS code or search words. Nothing was joined together or silently dropped; Run again with a single code.");
   var code=q.toUpperCase().replace(/[^A-Z0-9]/g,""),out=[MED_HCPCS_STAMP,""];
   if(/^\d{5}$/.test(code)||/^\d{4}[A-Z]$/.test(code)){
    out.push(code+" is a CPT (Level I) style code — five digits. CPT is AMA-copyrighted, is never bundled here, and is not searched against HCPCS descriptions (a Level II description that merely mentions a CPT number is not that code). Use the CPT tool in this category for the lawful routes to a CPT lookup.");
    out.push("",MED_DISCLAIMER);return out.join("\n");
   }
   var dos=(($("medHcpcsDos")&&$("medHcpcsDos").value)||"").replace(/-/g,"");
   function dosNote(e){
    if(!dos)return "";
    if(e.term&&dos>e.term)return "\n  ⚠ Date of service "+medDate(dos)+" is AFTER this code's termination date ("+medDate(e.term)+") — do not use it for that DOS.";
    if(e.add&&dos<e.add)return "\n  ⚠ Date of service "+medDate(dos)+" is BEFORE this code was added ("+medDate(e.add)+") — it did not exist for that DOS.";
    return "\n  Date of service "+medDate(dos)+": within this code's effective window in the January 2027 file.";
   }
   function fmt(e){return e.c+" — "+e.l+"\n  Short: "+e.s+"\n  Status: "+(e.term?"Terminated "+medDate(e.term)+" — do not use for dates of service after that date":"Active in the January 2027 file")+" · Added: "+(medDate(e.add)||"—");}
   var exact=rows.filter(function(e){return e.c===code;});
   if(exact.length){out.push(fmt(exact[0])+dosNote(exact[0]));}
   else if(/^[A-Z]\d/.test(code)&&code.length>=3){
    var pref=rows.filter(function(e){return e.c.indexOf(code)===0;});
    if(pref.length){out.push(pref.length+" codes begin with "+code+" (first 20):");out.push("");pref.slice(0,20).forEach(function(e){out.push(e.c+" — "+e.s+(e.term?"  [terminated "+medDate(e.term)+"]":""));});}
    else out.push("No January 2027 HCPCS Level II code begins with "+code+". If it is a 5-digit numeric code it is CPT (Level I) — see the CPT tool in this category.");
   }else{
    var words=q.toLowerCase().split(/[^a-z0-9]+/).filter(function(w){return w.length>1;});
    var hits=rows.filter(function(e){var d=(e.l+" "+e.s).toLowerCase();return words.every(function(w){return d.indexOf(w)>=0;});});
    if(!hits.length)out.push("No Level II description contains all those words. Try fewer words.");
    else{out.push(hits.length+" matches (first 20):");out.push("");hits.slice(0,20).forEach(function(e){out.push(fmt(e));out.push("");});}
   }
   out.push("Drug codes (J codes): the dosage in the description (e.g. '1 mg') is the unit size — units billed = dose given ÷ unit size. See the HCPCS Drug Units Calculator in this category.");
   out.push("",MED_DISCLAIMER);return out.join("\n");
  });
 }});
