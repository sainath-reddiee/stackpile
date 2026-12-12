/* Stackpile tool: resume-keyword-check (Business & Finance). Loaded on demand.
   Weighted JD match: recognised skills, must/nice tiers, evidenced vs
   skills-list-only. Local only; coverage vs this JD, not an ATS guarantee. */
"use strict";
(function(){
var SKILLS=[["Snowflake"],["dbt","data build tool"],["SQL"],["Python"],["Airflow"],["Spark","pyspark"],["Kafka"],["AWS","amazon web services"],["Azure"],["GCP","google cloud"],["S3"],["Glue","aws glue"],["Athena"],["Redshift"],["BigQuery"],["Databricks"],["Iceberg"],["Data Modelling","data modeling"],["ETL"],["ELT"],["Data Quality"],["CI/CD","ci cd"],["Docker"],["Kubernetes","k8s"],["Terraform"],["Git"],["JavaScript","js"],["TypeScript","ts"],["React"],["Node.js","nodejs"],["Java"],["Scala"],["Go","golang"],["Rust"],["HTML"],["CSS"],["REST","rest api"],["GraphQL"],["PostgreSQL","postgres"],["MySQL"],["MongoDB"],["Redis"],["Tableau"],["Power BI","powerbi"],["Excel"],["Looker"],["Fivetran"],["Informatica"],["Oracle"],["PL/SQL","pl sql"],["Unix"],["Linux"],["Machine Learning","ml"],["NLP"],["LLM"],["GenAI","generative ai"],["Statistics"],["Agile"],["Scrum"],["Jira"],["Communication"],["Leadership"],["Salesforce"],["SAP"],["GST"],["Figma"],["SEO"],["Medical Coding"],["ICD-10","icd10"],["HIPAA"],["Selenium"],["Cybersecurity"],["ServiceNow"],["Shopify"],["WordPress"],["PHP"],["Django"],["FastAPI"],["Angular"],["Vue"],["Pandas"],["Data Analysis"],["Data Engineering"],["Data Science"],["Business Analysis"],["Supply Chain"],["Operations"],["AutoCAD"],["MATLAB"],["Teaching"]];
function norm(t){return " "+String(t||"").toLowerCase().replace(/modelling/g,"modeling").replace(/node\.js/g,"nodejs").replace(/[^a-z0-9+#]+/g," ").replace(/\s+/g," ").trim()+" ";}
function has(n,aliases){return aliases.some(function(a){return n.indexOf(" "+norm(a).trim()+" ")>=0;});}
function match(jd,cv){
  var tier="neutral",found={},order=[];
  String(jd).split(/\n|;/).forEach(function(line){
    var l=line.toLowerCase();
    if(/nice to have|preferred|bonus|desirable/.test(l))tier="nice";
    else if(/requirements|must have|required|essential/.test(l)&&line.length<90)tier="must";
    else if(/\bmust\b|\brequired\b|at least/.test(l))tier="must";
    if(/not required|no .* experience .* needed/.test(l))return;
    var n=norm(line);
    SKILLS.forEach(function(e){if(has(n,e)){if(!found[e[0]]){found[e[0]]={label:e[0],tier:tier,mentions:0};order.push(e[0]);}
      found[e[0]].mentions++;var rank={must:3,neutral:2,nice:1};if(rank[tier]>rank[found[e[0]].tier])found[e[0]].tier=tier;}});
  });
  var cvN=norm(cv),num=0,den=0,mNum=0,mDen=0,hit=[],miss=[];
  order.forEach(function(k){var f=found[k],e=SKILLS.filter(function(x){return x[0]===k;})[0];
    var w={must:3,neutral:1.5,nice:1}[f.tier]*(1+0.25*Math.min(f.mentions-1,3));
    var s=has(cvN,e)?1:0;num+=w*s;den+=w;if(f.tier==="must"){mNum+=w*s;mDen+=w;}
    (s?hit:miss).push(f.label+" ("+f.tier+")");});
  return {score:den?Math.round(num/den*100):0,mustScore:mDen?Math.round(mNum/mDen*100):null,hit:hit,miss:miss,total:order.length};
}
if(typeof window!=="undefined"){window.__resumeKeywordMatch=match;}
__lazyFill("resume-keyword-check",{id:"resume-keyword-check",cat:"Business & Finance",name:"Résumé Keyword Checker (JD match)",
 desc:"Compare a job description with your résumé: weighted skill coverage, must-have vs nice-to-have, missing skills. Paste JD, a line ---, then résumé. Local only; coverage vs this JD, not a guaranteed ATS score. For evidenced-vs-weak analysis, tailoring, cover letter and optional BYOK AI, use Résumé Builder Match & Pipelines.",
 sample:"Requirements: Snowflake, dbt, SQL, Airflow, Python\nNice to have: Kafka, CI/CD\n---\nData engineer with Snowflake, dbt and SQL. Built Airflow pipelines in Python.",
 run:function(inp){var parts=inp.split(/\n---\n/);if(parts.length<2)throw new Error("Paste: job description, then a line --- , then your résumé.");
  var m=match(parts[0],parts[1]);
  if(!m.total)throw new Error("No recognised skills found in that JD — try the full posting text, or use Résumé Builder for a deeper check.");
  return ["Keyword coverage vs this JD: "+m.score+"%"+(m.mustScore!=null?" · must-have coverage "+m.mustScore+"%":""),
   m.hit.length+" of "+m.total+" recognised JD skills found.","","Matched: "+(m.hit.join(", ")||"(none)"),"",
   "Missing — only add these if they are TRUE for you, with evidence:",m.miss.join(", ")||"(none)","",
   "Keyword stuffing you cannot back up in an interview hurts more than a gap. Tailor, cover letter and optional AI: Résumé Builder → Match & Pipelines."].join("\n");}});
})();
