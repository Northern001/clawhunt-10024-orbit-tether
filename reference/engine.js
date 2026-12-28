
(function (root) {
  'use strict';
  const W = 20, H = 14;
  const DIRS = [[1,0],[0,1],[-1,0],[0,-1]];
  const CFG = {"mode": "tether", "targetSeed": "OT-160", "targetTicks": 130, "obstacles": 12, "foods": 12, "anchors": [[2, 2], [17, 2], [2, 11], [17, 11]]};

  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function key(x, y) { return x + ',' + y; }
  function inside(x, y) { return x >= 0 && x < W && y >= 0 && y < H; }
  function rotCW(x, y) { return [H - 1 - y, x]; }
  function rotDir(d) { return (d + 1) % 4; }

  function tideHeight(mode, tick) {
    if (mode !== 'tide') return 0;
    const period = CFG.tidePeriod || 60;
    return Math.floor((tick % period) / (period / 4));
  }
  function windAt(mode, tick) {
    if (mode !== 'fire') return 0;
    const sched = CFG.windSchedule || [0,1,2,3];
    return sched[Math.floor(tick / 20) % sched.length];
  }
  function fireCells(mode, tick) {
    if (mode !== 'fire') return [];
    const out = [], wd = DIRS[windAt(mode, tick)];
    const front = Math.floor(tick / 5);
    for (let i = 0; i < 3; i++) {
      const base = CFG.fireSeeds[i];
      for (let s = 1; s <= front; s++) {
        const x = base[0] + wd[0] * s, y = base[1] + wd[1] * s;
        if (inside(x, y)) out.push(key(x, y));
      }
    }
    return out;
  }
  function sonarReveal(mode, tick) {
    if (mode !== 'sonar') return [];
    const lastPulse = Math.floor(tick / 30) * 30;
    if (tick - lastPulse >= 12) return [];
    return CFG.sonarCenters.map(c => [c[0], c[1]]);
  }

  function createGame(mode, seed) {
    const rng = mulberry32(hashSeed(String(seed)));
    const occupied = new Set(['9,6','8,6','7,6']);
    const obstacles = [];
    const obstacleCount = CFG.fixedObstacles ? CFG.fixedObstacles.length : (CFG.obstacles || 14);
    const obstaclePool = CFG.fixedObstacles || null;
    for (let i = 0; i < obstacleCount * 20 && obstacles.length < obstacleCount; i++) {
      const x = obstaclePool ? obstaclePool[i][0] : Math.floor(rng() * W);
      const y = obstaclePool ? obstaclePool[i][1] : Math.floor(rng() * H);
      const k = key(x, y);
      if (occupied.has(k)) continue;
      if (mode === 'tether' && Math.abs(x - 10) <= 1 && Math.abs(y - 7) <= 1) continue;
      if (mode === 'sonar' && (x === 18 && y === 12)) continue;
      occupied.add(k); obstacles.push([x, y]);
    }
    const foods = [];
    if (CFG.fixedFoods) {
      for (let i = 0; i < CFG.fixedFoods.length; i++) {
        const f = CFG.fixedFoods[i];
        foods.push({x: f[0], y: f[1], color: f[2] || ['R','G','B'][i % 3]});
      }
    } else {
    const foodCount = CFG.foods || 12;
    for (let i = 0; i < foodCount * 30 && foods.length < foodCount; i++) {
      const x = Math.floor(rng() * W), y = Math.floor(rng() * H);
      const k = key(x, y);
      if (occupied.has(k)) continue;
      if (mode === 'tide' && (CFG.elev[y][x] <= 1)) continue;
      occupied.add(k); foods.push({x, y, color: ['R','G','B'][i % 3]});
    }
    }
    return {
      mode, seed: String(seed), tick: 0, score: 0, status: 'running',
      dir: 0, snake: [{x:9,y:6},{x:8,y:6},{x:7,y:6}],
      obstacles, obstacleSet: new Set(obstacles.map(p => key(p[0], p[1]))),
      foods, foodIdx: 0, eaten: 0,
      carried: 0, snapped: 0, portalsUsed: 0, burns: 0,
      rotations: 0, crystals: [], firebreaks: new Set(), water: 0,
      pulses: 0, failReason: null
    };
  }

  function fail(state, reason) {
    state.status = 'lost';
    state.failReason = reason;
    return state;
  }

  function step(state, input) {
    if (state.status !== 'running') return state;
    const mode = state.mode;
    let d = state.dir;
    if (typeof input === 'number' && input >= 0 && input < 4) {
      if ((input + 2) % 4 !== state.dir) d = input;
    }
    state.dir = d;
    state.tick += 1;

    if (mode === 'tether' && state.tick % 40 === 0) {
      const ns = state.snake.map(p => { const r = rotCW(p.x, p.y); return {x:r[0], y:r[1]}; });
      state.snake = ns;
      state.obstacles = state.obstacles.map(p => rotCW(p[0], p[1]));
      state.obstacleSet = new Set(state.obstacles.map(p => key(p[0], p[1])));
      state.foods = state.foods.map(f => { const r = rotCW(f.x, f.y); return {x:r[0], y:r[1], color:f.color}; });
      state.dir = rotDir(state.dir);
      state.burns += 1;
      state.rotations += 1;
    }

    let hx = state.snake[0].x + DIRS[d][0];
    let hy = state.snake[0].y + DIRS[d][1];
    if (!inside(hx, hy)) return fail(state, 'boundary');

    if (mode === 'portals') {
      for (const pair of CFG.portals) {
        if (hx === pair[0][0] && hy === pair[0][1]) { hx = pair[1][0]; hy = pair[1][1]; state.portalsUsed++; break; }
        if (hx === pair[1][0] && hy === pair[1][1]) { hx = pair[0][0]; hy = pair[0][1]; state.portalsUsed++; break; }
      }
    }
    if (mode === 'zipline') {
      for (const a of CFG.anchors) {
        if (hx === a[0] && hy === a[1] && state.carried > 0) {
          hx += DIRS[a[2]][0] * 2; hy += DIRS[a[2]][1] * 2;
          if (!inside(hx, hy)) return fail(state, 'zipline_out');
        }
      }
    }
    if (mode === 'tether') {
      const vx = 10 - state.snake[0].x, vy = 7 - state.snake[0].y;
      const atAnchor = CFG.anchors.some(a => a[0] === state.snake[0].x && a[1] === state.snake[0].y);
      if (!atAnchor && (vx * DIRS[d][0] + vy * DIRS[d][1]) < 0) return fail(state, 'tether_orientation');
    }
    if (mode === 'tide' && CFG.elev[hy][hx] <= tideHeight(mode, state.tick)) return fail(state, 'flooded');
    if (mode === 'fire' && fireCells(mode, state.tick).includes(key(hx, hy)) && !state.firebreaks.has(key(hx, hy))) {
      return fail(state, 'fire_front');
    }
    if (state.obstacleSet.has(key(hx, hy))) return fail(state, 'obstacle');
    const bodyLimit = state.snake.length - (state.eaten > state.foodIdx ? 1 : 0);
    for (let i = 0; i < bodyLimit; i++) {
      if (state.snake[i].x === hx && state.snake[i].y === hy) return fail(state, 'self');
    }

    const hk = key(hx, hy);
    state.snake.unshift({x: hx, y: hy});
    const food = state.foods[state.foodIdx];
    let growing = false;
    if (food && food.x === hx && food.y === hy) {
      growing = true;
      state.foodIdx += 1;
      state.eaten += 1;
      state.score += 20;
      if (mode === 'zipline') state.carried += 1;
      if (mode === 'fire') state.water = Math.min(CFG.waterCap, state.water + 1);
      if (mode === 'sonar') state.crystals.push(food.color);
    }
    if (!growing) state.snake.pop();

    if (mode === 'zipline') {
      if (CFG.depots.some(p => p[0] === hx && p[1] === hy)) state.carried = 0;
      if (state.carried > CFG.vineCap) {
        state.snake = state.snake.slice(0, Math.max(2, state.snake.length - 2));
        state.snapped += 1;
        state.carried = CFG.vineCap;
      }
    }
    if (mode === 'fire') {
      if (CFG.firebreaks.includes && CFG.firebreaks.some(p => p[0] === hx && p[1] === hy)) state.firebreaks.add(hk);
      if (CFG.refills.some(p => p[0] === hx && p[1] === hy)) state.water = CFG.waterCap;
      if (state.water <= 0 && state.tick % 20 === 0) return fail(state, 'dehydrated');
    }
    if (mode === 'sonar') {
      if (input === 9) state.pulses += 1;
      if (hx === 18 && hy === 12) {
        const seq = CFG.sequence;
        if (state.crystals.length < seq.length || state.crystals.join('') !== seq.join('')) return fail(state, 'resonance_locked');
        state.status = 'won';
      }
    }
    return state;
  }

  function runTrace(mode, seed, trace) {
    const s = createGame(mode, seed);
    for (let i = 0; i < trace.length && s.status === 'running'; i++) step(s, trace[i]);
    return summary(s);
  }
  function summary(s) {
    return {
      mode: s.mode, seed: s.seed, ticks: s.tick, score: s.score,
      length: s.snake.length, head: [s.snake[0].x, s.snake[0].y],
      status: s.status, failReason: s.failReason, eaten: s.eaten,
      carried: s.carried, snapped: s.snapped, portalsUsed: s.portalsUsed,
      burns: s.burns, water: s.water, crystals: s.crystals.join(''), pulses: s.pulses
    };
  }
  const API = {W, H, DIRS, CFG, hashSeed, mulberry32, tideHeight, windAt, fireCells,
               sonarReveal, createGame, step, runTrace, summary};
  root.SnakeEngine = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
