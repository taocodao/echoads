// Run: node packages/dashboard/scripts/demo/verify-config.mjs
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../app/game/demo');
const cfg = JSON.parse(readFileSync(path.join(root, 'demo.config.json'), 'utf8'));
const errors = [];
const fail = m => errors.push(m);

const sum = cfg.source.segments.reduce((n, s) => n + s.srcEnd - s.srcStart, 0);
if (sum !== cfg.totalCutSec) fail(`segments add up to ${sum}, expected ${cfg.totalCutSec}`);

const ads = cfg.ads;
ads.forEach((a, i) => {
  if (i > 0 && a.startCut <= ads[i - 1].startCut) fail(`startCut not increasing at ${a.id}`);
  const next = i + 1 < ads.length ? ads[i + 1].startCut : cfg.totalCutSec;
  if (a.startCut + a.spot.durationSec > next) fail(`spot for ${a.id} runs past the next start`);
  const [s, e] = a.spot.source.primary;
  if (Math.abs(e - s - a.spot.durationSec) > 0.5) fail(`durationSec for ${a.id} does not match its source range`);
  if (!cfg.hideUnverified) a.buttons.filter(b => b.status === 'verify').forEach(b => fail(`${a.id} has a verify button ${b.type}`));
});

const banned = /\b(beer|wine|whiskey|vodka|draft|drafts|pint|cannabis|casino|bet|win|prize|jackpot|points)\b/i;
function scan(file) {
  const t = readFileSync(file, 'utf8');
  if (/[\u2013\u2014]/.test(t) || /\s--\s/.test(t)) fail(`dash found in ${path.relative(root, file)}`);
  if (/[\u2013\u2014]/.test(t) === false) {
    const m = t.replace(/"[^"]*" *:/g, '').match(banned);
    if (m && file.endsWith('.json')) fail(`banned word "${m[0]}" in ${path.relative(root, file)}`);
  }
}
(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = path.join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|json)$/.test(f)) scan(p);
  }
})(root);

const base = process.env.DEMO_ASSET_DIR;
if (base) {
  for (const f of [cfg.assets.game, cfg.assets.gamePoster, ...ads.flatMap(a => [a.spot.file, a.spot.poster])]) {
    if (!existsSync(path.join(base, f))) fail(`missing asset ${f}`);
  }
}

if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('demo config ok');
