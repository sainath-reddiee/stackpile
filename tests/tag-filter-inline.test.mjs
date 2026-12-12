import test from 'node:test';import assert from 'node:assert';import fs from 'fs';
const idx=fs.readFileSync('index.html','utf8');
test('no inline home tag results on homepage',()=>{assert.ok(!idx.includes('homeTagResults'));assert.ok(!idx.includes('Filter the pile'));});
