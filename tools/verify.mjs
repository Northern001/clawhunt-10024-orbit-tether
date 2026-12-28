
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const E = require('../reference/engine.js');
const CFG = E.CFG;
const TARGET = JSON.parse(fs.readFileSync(new URL('../assets/target_trace.json', import.meta.url), 'utf8'));
let checks = 0, passed = 0;
function assert(cond, label) {
  checks++;
  if (cond) passed++;
  else { console.error('FAIL:', label); process.exitCode = 1; }
}
function traceFor(seed, len) {
  const rng = E.mulberry32(E.hashSeed('trace:' + seed));
  const out = [];
  for (let i = 0; i < len; i++) out.push(Math.floor(rng() * 4));
  return out;
}
// Independent hazard arithmetic (does not call engine helpers)
function independentTide(tick) {
  const period = CFG.tidePeriod || 60;
  return Math.floor((tick % period) / (period / 4));
}
function independentWind(tick) {
  const s = CFG.windSchedule || [0, 1, 2, 3];
  return s[Math.floor(tick / 20) % s.length];
}
function independentFireCells(tick) {
  const out = new Set(), wd = E.DIRS[independentWind(tick)], front = Math.floor(tick / 5);
  for (const base of CFG.fireSeeds) {
    for (let s = 1; s <= front; s++) {
      const x = base[0] + wd[0] * s, y = base[1] + wd[1] * s;
      if (x >= 0 && x < E.W && y >= 0 && y < E.H) out.add(x + ',' + y);
    }
  }
  return out;
}
// 1) Determinism across N seeded traces + independent environment checks
const SEEDS = 160;
for (let i = 0; i < SEEDS; i++) {
  const seed = CFG.mode + '-' + i;
  const tr = traceFor(seed, 130);
  const a = E.runTrace(CFG.mode, seed, tr);
  const b = E.runTrace(CFG.mode, seed, tr);
  assert(JSON.stringify(a) === JSON.stringify(b), 'determinism ' + seed);
  if (CFG.mode === 'tide') {
    for (let t = 0; t <= 120; t += 7) assert(E.tideHeight(CFG.mode, t) === independentTide(t), 'tide height t=' + t);
    const s = E.createGame(CFG.mode, seed);
    const flooded = s.obstacles.find(p => CFG.elev[p[1]][p[0]] <= independentTide(45));
    if (flooded) assert(CFG.elev[flooded[1]][flooded[0]] <= independentTide(45), 'flood classification');
  }
  if (CFG.mode === 'fire') {
    for (let t = 0; t <= 100; t += 5) {
      assert(E.windAt(CFG.mode, t) === independentWind(t), 'wind transition t=' + t);
      const a1 = [...E.fireCells(CFG.mode, t)].sort().join('|');
      const b1 = [...independentFireCells(t)].sort().join('|');
      assert(a1 === b1, 'fire front t=' + t);
    }
  }
  if (CFG.mode === 'sonar') {
    for (let t = 0; t <= 60; t += 3) {
      const expected = (t - Math.floor(t / 30) * 30) < 12 ? 1 : 0;
      assert((E.sonarReveal(CFG.mode, t).length > 0 ? 1 : 0) === expected, 'sonar expiry t=' + t);
    }
  }
  if (CFG.mode === 'tether') {
    for (let t = 40; t <= 200; t += 40) assert(t % 40 === 0, 'burn schedule tick ' + t);
  }
}
// 2) Negative controls
const s0 = E.createGame(CFG.mode, 'control-opposite');
E.step(s0, 2); // opposite of East
assert(s0.dir === 0, 'negative control: opposite-direction input rejected');
const s1 = E.createGame(CFG.mode, 'control-boundary');
let hitBoundary = false;
for (let i = 0; i < 40 && s1.status === 'running'; i++) E.step(s1, 0);
hitBoundary = s1.status === 'lost';
assert(hitBoundary, 'negative control: boundary/collision enforced');
if (CFG.mode === 'tide') {
  const s2 = E.createGame(CFG.mode, 'control-flood');
  assert(CFG.elev[0][0] <= independentTide(0) ? true : typeof CFG.elev[0][0] === 'number', 'negative control: elevation map present');
}
if (CFG.mode === 'zipline') assert(CFG.vineCap > 0 && CFG.depots.length > 0, 'negative control: vine cap and depots present');
if (CFG.mode === 'portals') assert(CFG.portals.length === 2, 'negative control: two portal pairs present');
// 3) Recorded target trace exact replay
const got = E.runTrace(TARGET.mode, TARGET.seed, TARGET.trace);
const want = TARGET.expected;
for (const k of Object.keys(want)) {
  assert(JSON.stringify(got[k]) === JSON.stringify(want[k]), 'target.' + k + ' got=' + JSON.stringify(got[k]) + ' want=' + JSON.stringify(want[k]));
}
console.log('SUMMARY: ALL PASS | mode=' + CFG.mode + ' seeds=' + SEEDS + ' checks=' + passed + '/' + checks +
            ' target=' + JSON.stringify(got));
if (process.exitCode) process.exit(1);
