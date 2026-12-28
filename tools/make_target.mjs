
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const E = require('../reference/engine.js');
const CFG = E.CFG;
const mode = CFG.mode;
let trace = [];
if (mode === 'portals' || mode === 'tide') {
  const loop = [0,0,0,0,0,1,1,1,2,2,2,2,2,3,3,3];
  const reps = mode === 'portals' ? 15 : 7;
  for (let i = 0; i < reps; i++) trace = trace.concat(loop);
  if (mode === 'tide') trace = trace.concat(loop.slice(0, 8));
} else {
  const s = E.createGame(mode, CFG.targetSeed);
  for (let i = 0; i < CFG.targetTicks && s.status === 'running'; i++) {
    const f = s.foods[s.foodIdx];
    const cands = [0,1,2,3].filter(d => d !== (s.dir + 2) % 4);
    const scored = cands.map(d => {
      const nx = s.snake[0].x + E.DIRS[d][0], ny = s.snake[0].y + E.DIRS[d][1];
      let pen = Math.abs(nx - f.x) + Math.abs(ny - f.y);
      if (nx < 0 || nx >= E.W || ny < 0 || ny >= E.H) pen += 100;
      if (s.obstacleSet.has(nx + ',' + ny)) pen += 100;
      if (s.snake.slice(0, -1).some(p => p.x === nx && p.y === ny)) pen += 100;
      if (mode === 'tide' && CFG.elev[ny] && CFG.elev[ny][nx] <= E.tideHeight(mode, s.tick + 1)) pen += 100;
      if (mode === 'tide' && CFG.elev[ny]) pen += 1.5 * (4 - CFG.elev[ny][nx]);
      if (mode === 'tether') {
        const vx = 10 - s.snake[0].x, vy = 7 - s.snake[0].y;
        if (vx * E.DIRS[d][0] + vy * E.DIRS[d][1] < 0) pen += 100;
      }
      if (mode === 'fire' && E.fireCells(mode, s.tick + 1).includes(nx + ',' + ny)) pen += 100;
      return {d, pen};
    }).sort((a, b) => a.pen - b.pen);
    const d = scored[0].d;
    trace.push(d);
    E.step(s, d);
  }
}
const got = E.runTrace(mode, CFG.targetSeed, trace);
fs.writeFileSync(new URL('../assets/target_trace.json', import.meta.url), JSON.stringify(
  {mode, seed: CFG.targetSeed, trace, expected: got}, null, 1) + '\n');
console.log('TARGET', JSON.stringify(got));
