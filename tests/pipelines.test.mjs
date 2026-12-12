import fs from 'fs'; import assert from 'assert';
const p13=fs.readFileSync('assets/js/app-part-13.js','utf8');
const p10=fs.readFileSync('assets/js/app-part-10.js','utf8');
const manifest=fs.readFileSync('assets/tools/manifest.json','utf8');
const boot=fs.readFileSync('assets/js/boot-registry.js','utf8');
for(const id of ['pdf-compress','auto-redact-pii','pdf-protect','pdf-redaction-check','ai-extract-key','pdf-tables','csv-studio','sql-playground','csv-charts','parquet-viewer','json-studio','sheet-studio','workflow-builder'])
  assert(manifest.includes('"'+id+'"')||boot.includes(id)||p10.includes(id), 'missing tool '+id);
assert(p13.includes('Continue with…'));
assert(p13.includes('"pdf-merge":[["pdf-compress"'));
assert(p13.includes('Query with local SQL'));
assert(p13.includes('input[type="file"]')); // widget carry fallback
assert(p13.includes('$("toolInput")')); // text paste carry
assert(p10.includes('"auto-redact-pii","Auto-redact PII"'));
console.log('pipelines PASS');
