/* DE blog reference links: Stackpile tool -> DataEngineer Hub companion.
   Dofollow, rel=noopener, self-canonicals unchanged on both sites.
   Overlap tools beyond the 44 ported are added only when the blog slug is
   verified; none were verified at build time, so map = 44 ported tools. */
(function(root){
"use strict";
var LINKS={
 "access-matrix-auditor": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/access-matrix-auditor/"
 },
 "airflow-connection-uri-builder": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/airflow-connection-uri-builder/"
 },
 "airflow-data-interval-calculator": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/airflow-data-interval-calculator/"
 },
 "airflow-retry-timeout": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/airflow-retry-timeout/"
 },
 "anomaly-threshold-calculator": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/anomaly-threshold-calculator/"
 },
 "azure-fabric-capacity": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/azure-fabric-capacity/"
 },
 "bi-dashboard-query-cost": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/bi-dashboard-query-cost/"
 },
 "bigquery-cost": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/bigquery-cost/"
 },
 "cidr-network-policy-generator": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/cidr-network-policy-generator/"
 },
 "cloud-egress": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/cloud-egress/"
 },
 "csv-delimiter-encoding-detector": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/csv-delimiter-encoding-detector/"
 },
 "curl-to-python-converter": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/curl-to-python-converter/"
 },
 "dag-dependency-visualiser": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/dag-dependency-visualiser/"
 },
 "databricks-cost": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/databricks-cost/"
 },
 "date-format-code-converter": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/date-format-code-converter/"
 },
 "date-spine-generator": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/date-spine-generator/"
 },
 "dbt-cloud-cost": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/dbt-cloud-cost/"
 },
 "dbt-jinja-macro-playground": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/dbt-jinja-macro-playground/"
 },
 "file-checksum-verifier": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/file-checksum-verifier/"
 },
 "grok-log-pattern-builder": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/grok-log-pattern-builder/"
 },
 "ingestion-tool-cost": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/ingestion-tool-cost/"
 },
 "join-visualiser": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/join-visualiser/"
 },
 "kubernetes-pod-operator-calculator": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/kubernetes-pod-operator-calculator/"
 },
 "naming-convention-linter": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/naming-convention-linter/"
 },
 "ndjson-converter": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/ndjson-converter/"
 },
 "openlineage-event-generator": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/openlineage-event-generator/"
 },
 "pandas-to-sql-ddl-generator": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/pandas-to-sql-ddl-generator/"
 },
 "pipeline-cost-per-run": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/pipeline-cost-per-run/"
 },
 "pipeline-sla-freshness-deadline": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/pipeline-sla-freshness-deadline/"
 },
 "redshift-cost": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/redshift-cost/"
 },
 "referential-integrity-checker": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/referential-integrity-checker/"
 },
 "retention-purge-sql-generator": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/retention-purge-sql-generator/"
 },
 "s3-storage-cost": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/s3-storage-cost/"
 },
 "snowflake-auto-suspend": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/snowflake-auto-suspend/"
 },
 "snowflake-cortex-ai-cost": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/snowflake-cortex-ai-cost/"
 },
 "snowflake-credit-cost": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/snowflake-credit-cost/"
 },
 "snowflake-time-travel-cost": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/snowflake-time-travel-cost/"
 },
 "snowpipe-cost": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/snowpipe-cost/"
 },
 "spark-skew-shuffle-estimator": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/spark-skew-shuffle-estimator/"
 },
 "sql-anti-pattern-linter": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/sql-anti-pattern-linter/"
 },
 "sql-case-when-generator": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/sql-case-when-generator/"
 },
 "sql-in-list-builder": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/sql-in-list-builder/"
 },
 "sql-query-explainer": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/sql-query-explainer/"
 },
 "storage-lifecycle-savings": {
  "blogToolUrl": "https://dataengineerhub.blog/tools/storage-lifecycle-savings/"
 }
};
function blogUrl(id){var e=LINKS[id];return e?e.blogToolUrl:null;}
var el=null;
function maybeMount(tool){
  if(!root||!root.document) return false;
  var doc=root.document;
  var url=tool&&blogUrl(tool.id);
  if(!url){ if(el&&el.parentNode)el.parentNode.removeChild(el); return false; }
  if(!el){ el=doc.createElement("p"); el.id="deBlogLink"; el.className="msg"; }
  el.innerHTML='Companion guide on DataEngineer Hub: <a href="'+url+'" rel="noopener" target="_blank">'+url.replace("https://","")+"</a>";
  var anchor=doc.getElementById("deStudio")||doc.getElementById("deAiContext")||doc.getElementById("textUI");
  if(anchor&&anchor.parentNode&&el.parentNode!==anchor.parentNode) anchor.parentNode.insertBefore(el,anchor.nextSibling);
  else if(anchor&&anchor.parentNode&&el.previousSibling!==anchor) anchor.parentNode.insertBefore(el,anchor.nextSibling);
  return true;
}
var api={LINKS:LINKS,blogUrl:blogUrl,maybeMount:maybeMount};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
if(root)root.DeBlogLinks=api;
})(typeof window!=="undefined"?window:null);
