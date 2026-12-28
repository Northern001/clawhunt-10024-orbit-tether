
// Zero-build renderer for Orbit Tether. Uses only Canvas 2D and plain DOM.
(function () {
  const E = window.SnakeEngine;
  const CFG = E.CFG;
  const COLORS = {"bg": "#0f172a", "wall": "#475569", "snake": "#38bdf8", "head": "#f8fafc", "food": "#fbbf24", "portalA": "#c084fc", "portalB": "#38bdf8", "water": "#1d4ed8", "hidden": "#1e293b", "fire": "#ef4444", "anchor": "#a3e635", "depot": "#4ade80", "tether": "#f472b6", "sonar": "#67e8f9"};
  const canvas = document.getElementById('board');
  const ctx = canvas.getContext('2d');
  const CELL = 32;
  canvas.width = E.W * CELL; canvas.height = E.H * CELL;
  let state = null, paused = false, timer = null, inputs = [], seed = document.getElementById('seed').value;

  function init(newSeed) {
    seed = newSeed || seed;
    state = E.createGame(CFG.mode, seed);
    inputs = []; paused = false;
    document.getElementById('status').textContent = 'running';
    document.getElementById('trace').value = '';
    draw();
  }
  function draw() {
    ctx.fillStyle = COLORS.bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const reveal = E.sonarReveal(CFG.mode, state.tick);
    const fire = new Set(E.fireCells(CFG.mode, state.tick));
    const tide = E.tideHeight(CFG.mode, state.tick);
    for (let y = 0; y < E.H; y++) {
      for (let x = 0; x < E.W; x++) {
        const k = x + ',' + y;
        if (CFG.mode === 'tide' && CFG.elev[y][x] <= tide) { ctx.fillStyle = COLORS.water; ctx.fillRect(x*CELL, y*CELL, CELL, CELL); continue; }
        if (state.obstacleSet.has(k)) {
          const hidden = CFG.mode === 'sonar' && !reveal.some(c => Math.abs(c[0]-x)+Math.abs(c[1]-y) <= 4);
          ctx.fillStyle = hidden ? COLORS.hidden : COLORS.wall;
          ctx.fillRect(x*CELL+2, y*CELL+2, CELL-4, CELL-4);
        }
        if (fire.has(k)) { ctx.fillStyle = COLORS.fire; ctx.fillRect(x*CELL+3, y*CELL+3, CELL-6, CELL-6); }
      }
    }
    if (CFG.mode === 'portals') CFG.portals.forEach((p, i) => p.forEach(c => {
      ctx.fillStyle = i === 0 ? COLORS.portalA : COLORS.portalB;
      ctx.beginPath(); ctx.arc(c[0]*CELL+CELL/2, c[1]*CELL+CELL/2, CELL*0.36, 0, Math.PI*2); ctx.fill();
    }));
    if (CFG.mode === 'zipline') {
      CFG.anchors.forEach(a => { ctx.fillStyle = COLORS.anchor; ctx.fillRect(a[0]*CELL+4, a[1]*CELL+4, CELL-8, CELL-8); });
      CFG.depots.forEach(a => { ctx.fillStyle = COLORS.depot; ctx.fillRect(a[0]*CELL+4, a[1]*CELL+4, CELL-8, CELL-8); });
    }
    if (CFG.mode === 'tether') {
      ctx.strokeStyle = COLORS.tether; ctx.beginPath();
      ctx.moveTo(state.snake[0].x*CELL+CELL/2, state.snake[0].y*CELL+CELL/2);
      ctx.lineTo(10*CELL+CELL/2, 7*CELL+CELL/2); ctx.stroke();
      CFG.anchors.forEach(a => { ctx.fillStyle = COLORS.anchor; ctx.fillRect(a[0]*CELL+4, a[1]*CELL+4, CELL-8, CELL-8); });
    }
    if (CFG.mode === 'fire') CFG.refills.forEach(a => { ctx.fillStyle = COLORS.depot; ctx.fillRect(a[0]*CELL+4, a[1]*CELL+4, CELL-8, CELL-8); });
    if (CFG.mode === 'sonar') {
      reveal.forEach(c => { ctx.strokeStyle = COLORS.sonar; ctx.beginPath();
        ctx.arc(c[0]*CELL+CELL/2, c[1]*CELL+CELL/2, 4*CELL, 0, Math.PI*2); ctx.stroke(); });
      ctx.fillStyle = COLORS.depot; ctx.fillRect(18*CELL+4, 12*CELL+4, CELL-8, CELL-8);
    }
    const f = state.foods[state.foodIdx];
    if (f) {
      ctx.fillStyle = COLORS.food;
      ctx.beginPath(); ctx.arc(f.x*CELL+CELL/2, f.y*CELL+CELL/2, CELL*0.28, 0, Math.PI*2); ctx.fill();
    }
    state.snake.forEach((p, i) => {
      ctx.fillStyle = i === 0 ? COLORS.head : COLORS.snake;
      ctx.fillRect(p.x*CELL+2, p.y*CELL+2, CELL-4, CELL-4);
    });
    const s = E.summary(state);
    document.getElementById('hud').textContent =
      'tick=' + s.ticks + ' score=' + s.score + ' len=' + s.length + ' head=(' + s.head[0] + ',' + s.head[1] + ')' +
      ' eaten=' + s.eaten + ' status=' + s.status + (CFG.mode === 'tide' ? ' tide=' + tide : '') +
      (CFG.mode === 'zipline' ? ' carry=' + s.carried + ' snap=' + s.snapped : '') +
      (CFG.mode === 'fire' ? ' water=' + s.water + ' wind=' + E.windAt(CFG.mode, state.tick) : '') +
      (CFG.mode === 'sonar' ? ' crystals=' + s.crystals : '') +
      (s.failReason ? ' reason=' + s.failReason : '');
    document.getElementById('status').textContent = s.status;
  }
  function tick(input) {
    inputs.push(input);
    E.step(state, input);
    document.getElementById('trace').value = inputs.join(',');
    draw();
    if (state.status !== 'running') { clearInterval(timer); timer = null; }
  }
  const KEYMAP = {ArrowRight:0, KeyD:0, ArrowDown:1, KeyS:1, ArrowLeft:2, KeyA:2, ArrowUp:3, KeyW:3};
  window.addEventListener('keydown', e => {
    if (e.code === 'Space') { e.preventDefault(); toggle(); return; }
    if (e.code === 'KeyR') { init(); return; }
    const d = KEYMAP[e.code];
    if (d !== undefined) { e.preventDefault(); tick(d); }
  });
  function toggle() {
    paused = !paused;
    if (paused && timer) { clearInterval(timer); timer = null; }
    else if (!paused && !timer) timer = setInterval(() => tick(state.dir), 250);
  }
  document.getElementById('btn-step').onclick = () => tick(state.dir);
  document.getElementById('btn-pause').onclick = toggle;
  document.getElementById('btn-restart').onclick = () => init();
  document.getElementById('btn-load').onclick = () => {
    const raw = document.getElementById('trace').value.trim();
    const trace = raw ? raw.split(/[\s,]+/).map(Number) : [];
    init(seed);
    for (const v of trace) { if (state.status !== 'running') break; inputs.push(v); E.step(state, v); }
    draw();
  };
  init(seed);
})();
