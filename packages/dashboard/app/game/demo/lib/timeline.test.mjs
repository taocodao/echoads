// Run with: node packages/dashboard/app/game/demo/lib/timeline.test.mjs
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const ts = require('typescript');
const src = readFileSync(path.join(here, 'timeline.ts'), 'utf8');
const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', js)(mod, mod.exports);
const { cutToSrc, srcToCut, adStateAt } = mod.exports;
const config = JSON.parse(readFileSync(path.join(here, '..', 'demo.config.json'), 'utf8'));
const segs = config.source.segments;

test('segment lengths add up to the cut length', () => {
  const total = segs.reduce((n, s) => n + (s.srcEnd - s.srcStart), 0);
  assert.equal(total, config.totalCutSec);
});

test('boundaries map both ways', () => {
  for (const s of segs) {
    assert.equal(cutToSrc(s.cutStart, segs), s.srcStart);
    assert.equal(srcToCut(s.srcStart, segs), s.cutStart);
  }
  assert.equal(srcToCut(4551, segs), null);
  assert.equal(srcToCut(5100, segs), null);
});

test('ad state at the plan checkpoints', () => {
  const at = t => adStateAt(t, config.ads, config.totalCutSec);
  assert.equal(at(0).ad, null);
  assert.equal(at(29.9).ad, null);
  assert.equal(at(30).ad.id, 'pick-six');
  assert.equal(at(30).phase, 'spot');
  assert.equal(at(44.9).phase, 'spot');
  assert.equal(at(45).phase, 'hold');
  assert.equal(at(269.9).ad.id, 'pick-six');
  assert.equal(at(270).ad.id, 'ou-health');
  assert.equal(at(1200).ad.id, 'state-and-legal');
  assert.equal(at(1200).phase, 'hold');
});
