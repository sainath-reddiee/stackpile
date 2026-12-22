import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const code = fs.readFileSync(new URL('../assets/tools/data-engineering/dbt-manifest-lineage.js', import.meta.url), 'utf8');
let registered = null;
const sandbox = { console, window: {}, __lazyFill: (id, full) => { registered = full; } };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const E = sandbox.__mfAcc;
assert.ok(E, 'engine exposed');
assert.equal(registered.widget, 'dbtmanifest-acc');
assert.ok(sandbox.window.__widgetInit['dbtmanifest-acc'], 'widget init registered');

function node(pkg, name, type, deps, extra = {}) {
  return Object.assign({ resource_type: type, name, package_name: pkg,
    unique_id: `${type}.${pkg}.${name}`, depends_on: { nodes: deps },
    config: { enabled: true, tags: [], materialized: 'table' }, columns: {},
    path: `models/${name}.sql`, original_file_path: `models/${name}.sql` }, extra);
}
function manifest(nodes, sources = {}, extra = {}) {
  const parent_map = {}, child_map = {};
  const all = { ...nodes, ...sources, ...(extra.exposures || {}), ...(extra.metrics || {}), ...(extra.semantic_models || {}) };
  for (const uid of Object.keys(all)) { parent_map[uid] = (all[uid].depends_on?.nodes || []).slice(); child_map[uid] = child_map[uid] || []; }
  for (const [uid, ps] of Object.entries(parent_map)) for (const p of ps) (child_map[p] = child_map[p] || []).push(uid);
  return Object.assign({ metadata: { dbt_version: '1.9.0', adapter_type: 'snowflake', project_name: 'analytics' },
    nodes, sources, parent_map, child_map, exposures: {}, metrics: {}, semantic_models: {}, disabled: {} }, extra);
}
const names = (g, set) => [...set].map(u => g.nodes.get(u).display).sort();

test('500+ node chain: exact impact, topo order valid, blast radii exact', () => {
  const nodes = {}, sources = { 'source.analytics.raw.events': { resource_type: 'source', name: 'events', source_name: 'raw', package_name: 'analytics', unique_id: 'source.analytics.raw.events', depends_on: { nodes: [] } } };
  let prev = 'source.analytics.raw.events';
  for (let i = 0; i < 520; i++) { nodes[`model.analytics.m${i}`] = node('analytics', 'm' + i, 'model', [prev]); prev = `model.analytics.m${i}`; }
  const g = E.buildGraph(manifest(nodes, sources));
  assert.equal(g.graph.length, 521);
  assert.equal(E.impact(g, 'source.analytics.raw.events').down.size, 520);
  assert.equal(E.impact(g, 'model.analytics.m519').down.size, 0);
  const pos = new Map(g.order.map((u, i) => [u, i]));
  for (const n of g.graph) for (const d of n.deps) assert.ok(pos.get(d) < pos.get(n.uid), 'topo');
  const radii = E.blastRadii(g);
  assert.equal(radii.get('source.analytics.raw.events'), 520);
  assert.equal(radii.get('model.analytics.m260'), 259);
});

test('cross-package collision: distinct nodes, qualified selection, ambiguous loud', () => {
  const g = E.buildGraph(manifest({
    'model.analytics.orders': node('analytics', 'orders', 'model', []),
    'model.dbt_utils.orders': node('dbt_utils', 'orders', 'model', []),
    'model.analytics.fct': node('analytics', 'fct', 'model', ['model.dbt_utils.orders']),
    'model.dbt_utils.date_spine': node('dbt_utils', 'date_spine', 'model', []),
  }));
  assert.equal(g.graph.length, 4);
  assert.deepEqual(names(g, E.select(g, 'dbt_utils.orders+')), ['analytics.orders', 'dbt_utils.orders', 'fct'].filter(x => x !== 'analytics.orders').sort());
  assert.throws(() => E.select(g, 'orders+'), /ambiguous/);
  assert.equal(E.impact(g, 'model.analytics.orders').down.size, 0);
  assert.equal(E.impact(g, 'model.dbt_utils.orders').down.size, 1);
});

test('all resource types: seed/snapshot/exposure/metric/semantic in impact', () => {
  const g = E.buildGraph(manifest({
    'seed.analytics.country_codes': node('analytics', 'country_codes', 'seed', []),
    'snapshot.analytics.orders_snap': node('analytics', 'orders_snap', 'snapshot', ['source.analytics.raw.orders']),
    'model.analytics.fct': node('analytics', 'fct', 'model', ['snapshot.analytics.orders_snap', 'seed.analytics.country_codes']),
    'test.analytics.unique_fct_id.abc': node('analytics', 'unique_fct_id', 'test', ['model.analytics.fct']),
  }, { 'source.analytics.raw.orders': { resource_type: 'source', name: 'orders', source_name: 'raw', package_name: 'analytics', unique_id: 'source.analytics.raw.orders', depends_on: { nodes: [] } } },
  { exposures: { 'exposure.analytics.dash': { name: 'dash', resource_type: 'exposure', package_name: 'analytics', unique_id: 'exposure.analytics.dash', depends_on: { nodes: ['model.analytics.fct'] } } },
    metrics: { 'metric.analytics.revenue': { name: 'revenue', resource_type: 'metric', package_name: 'analytics', unique_id: 'metric.analytics.revenue', depends_on: { nodes: ['semantic_model.analytics.orders_sm'] } } },
    semantic_models: { 'semantic_model.analytics.orders_sm': { name: 'orders_sm', resource_type: 'semantic_model', package_name: 'analytics', unique_id: 'semantic_model.analytics.orders_sm', depends_on: { nodes: ['model.analytics.fct'] } } } }));
  const imp = E.impact(g, 'source.analytics.raw.orders');
  assert.deepEqual(names(g, imp.down), ['dash', 'fct', 'orders_sm', 'orders_snap', 'revenue']);
  assert.equal(imp.exposures.length, 1);
  assert.equal(imp.metrics.length, 1);
  assert.equal(imp.testsHit, 1);
  const sum = E.summary(g);
  assert.equal(sum.byType.metric, 1); assert.equal(sum.byType.semantic_model, 1);
});

test('disabled + versioned models', () => {
  const nodes = {
    'model.analytics.orders.v1': node('analytics', 'orders', 'model', [], { version: 1, latest_version: 2 }),
    'model.analytics.orders.v2': node('analytics', 'orders', 'model', [], { version: 2, latest_version: 2 }),
    'model.analytics.fct': node('analytics', 'fct', 'model', ['model.analytics.orders.v2']),
  };
  const m = manifest(nodes);
  m.disabled = { 'model.analytics.old_model': [node('analytics', 'old_model', 'model', [])] };
  const g = E.buildGraph(m);
  assert.deepEqual(names(g, E.select(g, 'orders.v2+')), ['fct', 'orders.v2']);
  assert.deepEqual([...g.disabled], ['model.analytics.old_model']);
});

test('missing parent_map derives from depends_on; inconsistent maps flagged', () => {
  const nodes = { 'model.analytics.a': node('analytics', 'a', 'model', []),
                  'model.analytics.b': node('analytics', 'b', 'model', ['model.analytics.a']) };
  const m1 = manifest(nodes); delete m1.parent_map; delete m1.child_map;
  assert.equal(E.impact(E.buildGraph(m1), 'model.analytics.a').down.size, 1);
  const m2 = manifest({ 'model.analytics.a': node('analytics', 'a', 'model', []),
                        'model.analytics.b': node('analytics', 'b', 'model', []) });
  m2.parent_map['model.analytics.b'] = ['model.analytics.a'];
  const g2 = E.buildGraph(m2);
  assert.ok(g2.mapDiffs.some(d => /parent_map only/.test(d)), g2.mapDiffs.join(';'));
  assert.equal(E.impact(g2, 'model.analytics.a').down.size, 0, 'depends_on wins');
});

test('cycle named, orphan/missing/self-dep recorded', () => {
  const g = E.buildGraph(manifest({
    'model.analytics.a': node('analytics', 'a', 'model', ['model.analytics.c']),
    'model.analytics.b': node('analytics', 'b', 'model', ['model.analytics.a']),
    'model.analytics.c': node('analytics', 'c', 'model', ['model.analytics.b']),
    'model.analytics.lonely': node('analytics', 'lonely', 'model', []),
    'model.analytics.broken_ref': node('analytics', 'broken_ref', 'model', ['model.ghost.missing']),
    'model.analytics.selfish': node('analytics', 'selfish', 'model', ['model.analytics.selfish']),
  }));
  assert.equal(g.cycles.length, 1);
  assert.deepEqual([...g.cycles[0]].map(u => g.nodes.get(u).display).sort(), ['a', 'a', 'b', 'c']);
  assert.equal(g.missing.length, 1);
  assert.deepEqual([...g.selfDeps], ['model.analytics.selfish']);
  assert.ok(g.inCycle.length >= 3);
});

test('selection syntax: +x, x+, x+2, 2+x, @x, tag/path/source/package/type, union/intersect, glob', () => {
  const daily = { config: { enabled: true, tags: ['daily'], materialized: 'incremental' } };
  const g = E.buildGraph(manifest({
    'model.analytics.stg_orders': node('analytics', 'stg_orders', 'model', ['source.analytics.raw.orders'], daily),
    'model.analytics.stg_customers': node('analytics', 'stg_customers', 'model', ['source.analytics.raw.customers']),
    'model.analytics.fct_orders': node('analytics', 'fct_orders', 'model', ['model.analytics.stg_orders', 'model.analytics.stg_customers'],
      { original_file_path: 'models/marts/fct_orders.sql', path: 'models/marts/fct_orders.sql' }),
    'model.analytics.mart_value': node('analytics', 'mart_value', 'model', ['model.analytics.fct_orders']),
    'model.dbt_utils.date_spine': node('dbt_utils', 'date_spine', 'model', []),
  }, {
    'source.analytics.raw.orders': { resource_type: 'source', name: 'orders', source_name: 'raw', package_name: 'analytics', unique_id: 'source.analytics.raw.orders', depends_on: { nodes: [] } },
    'source.analytics.raw.customers': { resource_type: 'source', name: 'customers', source_name: 'raw', package_name: 'analytics', unique_id: 'source.analytics.raw.customers', depends_on: { nodes: [] } },
  }));
  assert.deepEqual(names(g, E.select(g, '+fct_orders')), ['fct_orders', 'raw.customers', 'raw.orders', 'stg_customers', 'stg_orders']);
  assert.deepEqual(names(g, E.select(g, 'stg_orders+')), ['fct_orders', 'mart_value', 'stg_orders']);
  assert.deepEqual(names(g, E.select(g, 'stg_orders+1')), ['fct_orders', 'stg_orders']);
  assert.deepEqual(names(g, E.select(g, '1+fct_orders')), ['fct_orders', 'stg_customers', 'stg_orders']);
  assert.deepEqual(names(g, E.select(g, '@fct_orders')), ['fct_orders', 'mart_value', 'raw.customers', 'raw.orders', 'stg_customers', 'stg_orders']);
  assert.deepEqual(names(g, E.select(g, 'tag:daily')), ['stg_orders']);
  assert.deepEqual(names(g, E.select(g, 'path:models/marts')), ['fct_orders']);
  assert.deepEqual(names(g, E.select(g, 'source:raw')), ['raw.customers', 'raw.orders']);
  assert.deepEqual(names(g, E.select(g, 'package:dbt_utils')), ['date_spine']);
  assert.deepEqual(names(g, E.select(g, 'resource_type:source')), ['raw.customers', 'raw.orders']);
  assert.deepEqual(names(g, E.select(g, 'config.materialized:incremental')), ['stg_orders']);
  assert.deepEqual(names(g, E.select(g, 'stg_*')), ['stg_customers', 'stg_orders']);
  assert.deepEqual(names(g, E.select(g, 'tag:daily,path:models')), ['stg_orders']);
  assert.equal(E.select(g, 'tag:daily date_spine').size, 2);
  assert.throws(() => E.select(g, 'nope_model'), /No node named/);
  assert.throws(() => E.select(g, 'state:modified'), /Unsupported selector/);
  assert.throws(() => E.select(g, 'tag:missing'), /matched nothing/);
});

test('column lineage from compiled_code, star + missing labelled', () => {
  const g = E.buildGraph(manifest({
    'model.analytics.fct': node('analytics', 'fct', 'model', [], {
      compiled_code: 'select o.order_id, o.total, c.email as customer_email, sum(o.total) as revenue from analytics.stg_orders o join analytics.stg_customers c on c.customer_id = o.customer_id group by 1,2,3' }),
    'model.analytics.star_m': node('analytics', 'star_m', 'model', [], { compiled_code: 'select * from analytics.fct' }),
    'model.analytics.plain': node('analytics', 'plain', 'model', []),
  }));
  const cl = E.columnLineage(g, 'model.analytics.fct');
  assert.deepEqual([...cl.cols.order_id], ['stg_orders.order_id']);
  assert.deepEqual([...cl.cols.customer_email], ['stg_customers.email']);
  assert.ok(cl.cols.revenue[0].includes('stg_orders.total'));
  assert.equal(E.columnLineage(g, 'model.analytics.star_m').status, 'star');
  assert.equal(E.columnLineage(g, 'model.analytics.plain').status, 'no-compiled');
});

test('exports: mermaid/dot/json/csv-shape, selection-scoped', () => {
  const g = E.buildGraph(manifest({
    'model.analytics.a': node('analytics', 'a', 'model', []),
    'model.analytics.b': node('analytics', 'b', 'model', ['model.analytics.a']),
    'model.analytics.c': node('analytics', 'c', 'model', []),
  }));
  assert.match(E.exportMermaid(g), /graph LR[\s\S]*-->/);
  assert.match(E.exportDot(g), /digraph dbt_lineage/);
  const j = JSON.parse(E.exportJson(g, E.select(g, 'a+')));
  assert.equal(j.nodes.length, 2); assert.equal(j.edges, 1);
});

test('invalid/truncated/wrong-shape JSON loud with position', () => {
  assert.throws(() => E.parseManifestText('{"nodes":{'), /not valid JSON[\s\S]*character/);
  assert.throws(() => E.parseManifestText('{"nodes":[]}'), /wrong shape/);
  assert.throws(() => E.parseManifestText('{}'), /No nodes or sources/);
  assert.throws(() => E.parseManifestText('{"nodes":{},"sources":{}}'), /empty/);
  assert.throws(() => E.parseManifestText(''), /Paste a manifest/);
});

test('huge manifest: 3000 nodes ~11MB, exact impact, fast', () => {
  const nodes = {};
  for (let i = 0; i < 3000; i++) {
    const n = 'model_' + i;
    nodes[`model.analytics.${n}`] = node('analytics', n, 'model', i ? [`model.analytics.model_${i - 1}`] : [],
      { compiled_code: 'select ' + Array.from({ length: 60 }, (_, j) => 'col_' + j).join(', ') + ' from analytics.model_' + (i - 1),
        columns: Object.fromEntries(Array.from({ length: 60 }, (_, j) => ['col_' + j, { name: 'col_' + j }])) });
  }
  const text = JSON.stringify(manifest(nodes));
  assert.ok(text.length > 5 * 1048576, (text.length / 1048576).toFixed(1) + 'MB');
  const t0 = Date.now();
  const g = E.parseManifestText(text);
  const radii = E.blastRadii(g);
  const ms = Date.now() - t0;
  assert.equal(g.graph.length, 3000);
  assert.equal(E.impact(g, 'model.analytics.model_0').down.size, 2999);
  assert.equal(radii.get('model.analytics.model_0'), 2999);
  assert.ok(ms < 5000, ms + 'ms');
});
