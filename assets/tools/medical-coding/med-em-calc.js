/* Stackpile tool: med-em-calc (Medical Coding). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("med-em-calc",{id:"med-em-calc",cat:"Medical Coding",name:"E/M + MDM Calculator",desc:"Level an office or hospital E/M visit two ways — Medical Decision Making (2 of 3: problems, data, risk) and total time — and get the code for each basis. Code numbers only, per the AMA 2021 office / 2023 hospital guidelines; you pick one basis per encounter, never both.",
 sample:"",noInput:true,
 extras:'<label class="f" for="medEmSetting">Setting</label><select id="medEmSetting"><option value="office">Office / other outpatient</option><option value="hosp">Hospital inpatient / observation</option></select><label class="f" for="medEmPatient">Office: patient type</label><select id="medEmPatient"><option value="new">New patient</option><option value="est">Established patient</option></select><label class="f" for="medEmVisit">Hospital: visit type</label><select id="medEmVisit"><option value="initial">Initial care</option><option value="subsequent">Subsequent care</option></select><label class="f" for="medEmProb">MDM — Problems addressed</label><select id="medEmProb"><option value="0">Straightforward — minimal / self-limited</option><option value="1">Low — stable chronic, or acute uncomplicated</option><option value="2" selected>Moderate — chronic with exacerbation, 2+ stable chronics, or a new undiagnosed problem</option><option value="3">High — chronic with severe exacerbation, or an illness threatening life / function</option></select><label class="f" for="medEmData">MDM — Data reviewed / analysed</label><select id="medEmData"><option value="0">Straightforward — none or minimal</option><option value="1">Low — a couple of tests / records, or an independent historian</option><option value="2" selected>Moderate — a combination of records + tests, an independent interpretation, or a discussion with another clinician</option><option value="3">High — extensive data meeting two moderate-style combinations, incl. discussion / independent interpretation</option></select><label class="f" for="medEmRisk">MDM — Risk of complications / morbidity</label><select id="medEmRisk"><option value="0">Straightforward — minimal</option><option value="1">Low — low-risk treatment (OTC, minor procedure without risk factors)</option><option value="2" selected>Moderate — prescription drug management, or a minor procedure with risk factors</option><option value="3">High — drug therapy needing intensive monitoring, major surgery decisions, hospitalisation decisions</option></select><label class="f" for="medEmTime">Total time on the encounter date, minutes (optional — leave blank to level by MDM only)</label><input type="number" id="medEmTime" min="0" max="600" placeholder="e.g. 45">',
 run:function(){
  function gv(id){var el=$(id);return el?el.value:"";}
  var setting=gv("medEmSetting"),levels=["Straightforward","Low","Moderate","High"];
  var idxs=[+gv("medEmProb")||0,+gv("medEmData")||0,+gv("medEmRisk")||0].sort(function(a,b){return a-b;});
  var mdm=idxs[1];
  var out=["E/M levelling — AMA guidelines: 2021 office/outpatient, 2023 hospital (MDM = the level met by 2 of the 3 elements) · code numbers only, no AMA text · bundled 9 Dec 2026",""];
  out.push("MDM: Problems "+levels[+gv("medEmProb")||0]+" · Data "+levels[+gv("medEmData")||0]+" · Risk "+levels[+gv("medEmRisk")||0]+" → overall "+levels[mdm]);
  var codeMdm="",codeTime="",t=parseInt(gv("medEmTime"),10);
  if(setting==="office"){
   var isNew=gv("medEmPatient")==="new";
   codeMdm=(isNew?["99202","99203","99204","99205"]:["99212","99213","99214","99215"])[mdm];
   out.push("By MDM: "+codeMdm+(isNew?" (new patient)":" (established patient)")+(isNew?"":" — note 99211 (nurse visit) has no MDM level and is not produced here."));
   if(t>0){
    var th=isNew?[[15,"99202"],[30,"99203"],[45,"99204"],[60,"99205"]]:[[10,"99212"],[20,"99213"],[30,"99214"],[40,"99215"]];
    var base=null;th.forEach(function(x){if(t>=x[0])base=x[1];});
    if(!base)codeTime="below the first time threshold ("+th[0][0]+" min) — time alone does not reach a level; use MDM";
    else{var over=isNew?75:55;codeTime=base;if(t>=over){var units=Math.floor((t-over)/15)+1;codeTime+=" + prolonged services 99417 × "+units+" (Medicare pays prolonged office time under G2212 instead of 99417)";}}
    out.push("By total time ("+t+" min): "+codeTime);
   }
  }else{
   var isInit=gv("medEmVisit")==="initial";
   codeMdm=isInit?(mdm<=1?"99221":mdm===2?"99222":"99223"):(mdm<=1?"99231":mdm===2?"99232":"99233");
   out.push("By MDM: "+codeMdm+(isInit?" (initial hospital care)":" (subsequent hospital care)"));
   if(t>0){
    var th2=isInit?[[40,"99221"],[55,"99222"],[75,"99223"]]:[[25,"99231"],[35,"99232"],[50,"99233"]];
    var base2=null;th2.forEach(function(x){if(t>=x[0])base2=x[1];});
    if(!base2)codeTime="below the first time threshold ("+th2[0][0]+" min) — use MDM";
    else{var over2=isInit?90:65;codeTime=base2;if(t>=over2){var u2=Math.floor((t-over2)/15)+1;codeTime+=" + prolonged hospital services 99418 × "+u2;}}
    out.push("By total time ("+t+" min): "+codeTime);
   }
  }
  out.push("","Pick ONE basis for the encounter — MDM or total time — and make sure the documentation supports that basis (time needs the total and what it was spent on; MDM needs the problems, data and risk as documented). Split/shared and critical-care rules are payer- and setting-specific and are not levelled here.");
  out.push("",MED_DISCLAIMER);return out.join("\n");
 }});
