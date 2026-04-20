import { bresenham } from '../src/bresenham.js';
import { circuloDesdePuntos } from '../src/circulo.js';
import { triangulo } from '../src/triangulo.js';

// ====== Estado ======
const state = {
  mode: 'line',
  cellSize: 24,
  cols: 0, rows: 0,
  shapes: [],
  pending: [],
  hover: null,
  speed: 60,
  busy: false,
  lastDraw: null,   // { type, args } para repetir animación
};

const canvas = document.getElementById('grid');
const ctx = canvas.getContext('2d');
const wrap  = document.querySelector('.canvas-wrap');

// ====== Pseudocódigos ======
const ALGO = {
  line: {
    title: 'Algoritmo · Bresenham',
    note: 'Sólo aritmética entera. O(max(|dx|, |dy|)) por línea.',
    lines: [
`<span class="cm">// Línea entre (x0,y0) y (x1,y1)</span>`,
`<span class="kw">function</span> <span class="fn">bresenham</span>(x0, y0, x1, y1):`,
`  dx ← |x1 − x0|;   dy ← |y1 − y0|`,
`  sx ← <span class="kw">sign</span>(x1 − x0);  sy ← <span class="kw">sign</span>(y1 − y0)`,
`  err ← dx − dy`,
`  <span class="kw">repetir</span>:`,
`    <span class="fn">pintar</span>(x, y)`,
`    <span class="kw">si</span> (x,y) = (x1,y1): <span class="kw">salir</span>`,
`    e2 ← <span class="num">2</span>·err`,
`    <span class="kw">si</span> e2 > −dy: err ← err − dy; x ← x + sx`,
`    <span class="kw">si</span> e2 <  dx: err ← err + dx; y ← y + sy`,
    ],
  },
  circle: {
    title: 'Algoritmo · Círculo poligonal',
    note: 'O(N + r): N evaluaciones cos/sin + Bresenham por cada arista.',
    lines: [
`<span class="cm">// Círculo centro (cx,cy), radio r, N lados</span>`,
`<span class="kw">function</span> <span class="fn">circulo</span>(cx, cy, r, N):`,
`  dθ ← <span class="num">2</span>π / N`,
`  <span class="kw">para</span> i = <span class="num">0</span>..N:`,
`    x_i ← cx + r·<span class="fn">cos</span>(i·dθ)`,
`    y_i ← cy + r·<span class="fn">sin</span>(i·dθ)`,
`  <span class="kw">para</span> i = <span class="num">0</span>..N−<span class="num">1</span>:`,
`    <span class="fn">bresenham</span>(x_i, y_i, x_{i+<span class="num">1</span>}, y_{i+<span class="num">1</span>})`,
    ],
  },
  triangle: {
    title: 'Algoritmo · Triángulo (gradiente baricéntrico)',
    note: 'Para cada (x,y) del bounding box, color = α·C0 + β·C1 + γ·C2.',
    lines: [
`<span class="cm">// Vértices p0,p1,p2 con colores C0,C1,C2</span>`,
`<span class="kw">function</span> <span class="fn">triangulo</span>(p0, p1, p2):`,
`  area ← <span class="fn">edge</span>(p0, p1, p2)`,
`  <span class="kw">para</span> cada (x,y) ∈ <span class="fn">bbox</span>(p0,p1,p2):`,
`    w0 ← <span class="fn">edge</span>(p1, p2, (x,y))`,
`    w1 ← <span class="fn">edge</span>(p2, p0, (x,y))`,
`    w2 ← <span class="fn">edge</span>(p0, p1, (x,y))`,
`    <span class="kw">si</span> w0,w1,w2 ≥ <span class="num">0</span>:`,
`      α ← w0/area;  β ← w1/area;  γ ← w2/area`,
`      <span class="fn">pintar</span>(x, y, α·C0 + β·C1 + γ·C2)`,
    ],
  },
};

const COMPLEXITY = {
  line: `
    <div class="row"><span class="k">Entrada</span><span class="v">(x0, y0, x1, y1) ∈ ℤ⁴</span></div>
    <div class="row"><span class="k">Salida</span><span class="v">L píxeles, L = max(|dx|, |dy|) + 1</span></div>
    <div class="row"><span class="k">Ops float</span><span class="v">ninguna — sólo enteros</span></div>
    <div class="row"><span class="k">Cuerpo loop</span><span class="v">O(1): 1 pintar + ≤2 sumas + 2 comparaciones</span></div>
    <div class="row"><span class="k">Iteraciones</span><span class="v">L = max(|dx|, |dy|)</span></div>
    <div class="total">T(L) = O(max(|dx|, |dy|))</div>
    <div class="note">El algoritmo es <span class="hl">lineal</span> respecto a la longitud de la línea, sin operaciones en coma flotante: ideal para hardware sin FPU.</div>
  `,
  circle: `
    <div class="row"><span class="k">Entrada</span><span class="v">(cx, cy, r, N) — r ∈ ℤ⁺, N ∈ ℤ⁺</span></div>
    <div class="row"><span class="k">Salida</span><span class="v">≈ 2π·r píxeles a lo largo del borde</span></div>
    <div class="row"><span class="k">Ops float</span><span class="v"><span class="hl">2N evaluaciones</span> de cos/sin + 2N mult. (sólo en el muestreo de vértices)</span></div>
    <div class="row"><span class="k">Bucle 1</span><span class="v">N+1 iteraciones · O(1) cada una → <span class="hl">O(N)</span></span></div>
    <div class="row"><span class="k">Bucle 2</span><span class="v">N llamadas a Bresenham; cada arista tiene long. ≈ 2π·r/N → suma total ≈ 2π·r → <span class="hl">O(r)</span></span></div>
    <div class="total">T(r, N) = O(N + r)</div>
    <div class="note">Si se elige <span class="hl">N ∝ r</span> (un vértice por píxel del perímetro, lo usual), la complejidad colapsa a <span class="hl">O(r)</span>. El rasterizado de aristas es 100 % entero; las únicas operaciones flotantes están en los N puntos del muestreo, dominio de salida acotado por el perímetro discreto del círculo.</div>
  `,
  triangle: `
    <div class="row"><span class="k">Entrada</span><span class="v">3 vértices ∈ ℤ² + 3 colores RGB</span></div>
    <div class="row"><span class="k">Salida</span><span class="v">Hasta W·H píxeles, W·H = ancho·alto del bbox</span></div>
    <div class="row"><span class="k">Ops float</span><span class="v">3 divisiones por píxel interior (α, β, γ); ediciones en enteros</span></div>
    <div class="row"><span class="k">Test interior</span><span class="v">3 funciones edge() · O(1) cada píxel del bbox</span></div>
    <div class="total">T = O(W · H) ≈ O(área del bbox)</div>
    <div class="note">Coste cuadrático respecto al lado del triángulo. La interpolación baricéntrica añade un factor constante por píxel interior.</div>
  `,
};

function renderAlgo() {
  const a = ALGO[state.mode];
  document.getElementById('algo-title').textContent = a.title;
  document.getElementById('algo-note').textContent  = a.note;
  document.getElementById('algo-code').innerHTML = a.lines
    .map((l, i) => `<div class="pl" data-l="${i + 1}">${l}</div>`)
    .join('');
  document.getElementById('complexity').innerHTML = COMPLEXITY[state.mode];
  highlightLine(null);
  setVars({});
}

function highlightLine(n) {
  document.querySelectorAll('#algo-code .pl').forEach(el => {
    el.classList.toggle('active', parseInt(el.dataset.l, 10) === n);
  });
}

const varsEl = document.getElementById('vars');
let prevVars = {};
function setVars(obj) {
  const html = Object.keys(obj).length === 0
    ? `<span style="color:#4b4b53; font-style:italic;">— sin variables —</span>`
    : Object.entries(obj).map(([k, v]) => {
        const flash = prevVars[k] !== v ? ' flash' : '';
        return `<span class="chip${flash}">${k} = <strong>${v}</strong></span>`;
      }).join('');
  varsEl.innerHTML = html;
  prevVars = { ...obj };
}

// ====== Tamaño del lienzo ======
function fitCanvas() {
  const isMobile = window.innerWidth <= 760;
  const padding = isMobile ? 24 : 64;
  // Tamaño de celda adaptativo para móvil
  state.cellSize = isMobile ? (window.innerWidth <= 420 ? 16 : 20) : 24;
  const maxW = wrap.clientWidth  - padding;
  const maxH = wrap.clientHeight - padding;
  const cs = state.cellSize;
  state.cols = Math.max(8, Math.floor(maxW / cs));
  state.rows = Math.max(8, Math.floor(maxH / cs));
  const w = state.cols * cs;
  const h = state.rows * cs;
  const dpr = window.devicePixelRatio || 1;
  canvas.width  = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width  = w + 'px';
  canvas.style.height = h + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}

// ====== Dibujo ======
function drawGrid() {
  const cs = state.cellSize;
  ctx.fillStyle = '#08080b';
  ctx.fillRect(0, 0, state.cols * cs, state.rows * cs);

  ctx.strokeStyle = getCss('--grid-line');
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= state.cols; x++) {
    const px = x * cs + 0.5;
    ctx.moveTo(px, 0); ctx.lineTo(px, state.rows * cs);
  }
  for (let y = 0; y <= state.rows; y++) {
    const py = y * cs + 0.5;
    ctx.moveTo(0, py); ctx.lineTo(state.cols * cs, py);
  }
  ctx.stroke();

  ctx.strokeStyle = getCss('--grid-major');
  ctx.beginPath();
  for (let x = 0; x <= state.cols; x += 5) {
    const px = x * cs + 0.5;
    ctx.moveTo(px, 0); ctx.lineTo(px, state.rows * cs);
  }
  for (let y = 0; y <= state.rows; y += 5) {
    const py = y * cs + 0.5;
    ctx.moveTo(0, py); ctx.lineTo(state.cols * cs, py);
  }
  ctx.stroke();
}

function pixel(x, y, color) {
  const cs = state.cellSize;
  if (x < 0 || y < 0 || x >= state.cols || y >= state.rows) return;
  ctx.fillStyle = color;
  ctx.fillRect(x * cs + 1, y * cs + 1, cs - 1, cs - 1);
}

function drawShape(shape) {
  if (shape.type === 'line') {
    for (const p of shape.pixels) pixel(p.x, p.y, '#ededf0');
  } else if (shape.type === 'circle') {
    for (const p of shape.pixels) pixel(p.x, p.y, '#c4b5fd');
  } else if (shape.type === 'triangle') {
    for (const p of shape.pixels) pixel(p.x, p.y, `rgb(${p.r},${p.g},${p.b})`);
    for (const p of shape.edges)  pixel(p.x, p.y, `rgb(${p.r},${p.g},${p.b})`);
  }
}

function drawPending() {
  if (state.busy) return;
  const cs = state.cellSize;
  for (const p of state.pending) {
    ctx.fillStyle = 'rgba(196, 181, 253, 0.18)';
    ctx.fillRect(p.x * cs + 1, p.y * cs + 1, cs - 1, cs - 1);
    ctx.fillStyle = '#c4b5fd';
    ctx.beginPath();
    ctx.arc(p.x * cs + cs / 2, p.y * cs + cs / 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!state.hover) return;
  const h = state.hover;

  if (state.mode === 'line' && state.pending.length === 1) {
    const a = state.pending[0];
    for (const p of bresenham(a.x, a.y, h.x, h.y))
      pixel(p.x, p.y, 'rgba(237,237,240,0.45)');
  }
  if (state.mode === 'circle' && state.pending.length === 1) {
    const c = state.pending[0];
    const { pixels } = circuloDesdePuntos(c.x, c.y, h.x, h.y);
    for (const p of pixels) pixel(p.x, p.y, 'rgba(196,181,253,0.45)');
  }
  if (state.mode === 'triangle' && state.pending.length === 2) {
    const [a, b] = state.pending;
    for (const [u, v] of [[a, b], [b, h], [h, a]]) {
      for (const p of bresenham(u.x, u.y, v.x, v.y))
        pixel(p.x, p.y, 'rgba(196,181,253,0.5)');
    }
  }

  ctx.fillStyle = 'rgba(196, 181, 253, 0.08)';
  ctx.fillRect(h.x * cs + 1, h.y * cs + 1, cs - 1, cs - 1);
}

function draw() {
  drawGrid();
  for (const s of state.shapes) drawShape(s);
  drawPending();
}

// ====== Generadores de pasos ======
function* stepsLine(x0, y0, x1, y1) {
  let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  yield { line: 3, vars: { dx, dy } };
  let sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  yield { line: 4, vars: { dx, dy, sx, sy } };
  let err = dx - dy;
  yield { line: 5, vars: { dx, dy, sx, sy, err } };
  let x = x0 | 0, y = y0 | 0;
  while (true) {
    yield { line: 7, vars: { x, y, err }, paint: { type: 'line', x, y } };
    if (x === (x1 | 0) && y === (y1 | 0)) break;
    const e2 = err << 1;
    if (e2 > -dy) { err -= dy; x += sx; yield { line: 10, vars: { x, y, err } }; }
    if (e2 <  dx) { err += dx; y += sy; yield { line: 11, vars: { x, y, err } }; }
  }
}

function* stepsCircle(cx, cy, r) {
  const N = Math.max(8, Math.round(2 * Math.PI * r));
  yield { line: 3, vars: { cx, cy, r, N } };
  const verts = [];
  for (let i = 0; i <= N; i++) {
    const a = i * 2 * Math.PI / N;
    const xi = Math.round(cx + r * Math.cos(a));
    const yi = Math.round(cy + r * Math.sin(a));
    verts.push({ x: xi, y: yi });
    yield { line: 5, vars: { i, x_i: xi, y_i: yi } };
  }
  for (let i = 0; i < N; i++) {
    yield { line: 8, vars: { arista: `${i}→${i + 1}` } };
    const a = verts[i], b = verts[i + 1];
    let dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
    let sx = a.x < b.x ? 1 : -1, sy = a.y < b.y ? 1 : -1;
    let err = dx - dy, x = a.x, y = a.y;
    while (true) {
      yield { line: 8, vars: { arista: i, x, y }, paint: { type: 'circle', x, y } };
      if (x === b.x && y === b.y) break;
      const e2 = err << 1;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 <  dx) { err += dx; y += sy; }
    }
  }
}

function edgeFn(ax, ay, bx, by, cx, cy) {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}
function* stepsTriangle(p0, p1, p2) {
  const area = edgeFn(p0.x, p0.y, p1.x, p1.y, p2.x, p2.y);
  yield { line: 3, vars: { area } };
  if (area === 0) return;
  const minX = Math.min(p0.x, p1.x, p2.x), maxX = Math.max(p0.x, p1.x, p2.x);
  const minY = Math.min(p0.y, p1.y, p2.y), maxY = Math.max(p0.y, p1.y, p2.y);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const w0 = edgeFn(p1.x, p1.y, p2.x, p2.y, x, y);
      const w1 = edgeFn(p2.x, p2.y, p0.x, p0.y, x, y);
      const w2 = edgeFn(p0.x, p0.y, p1.x, p1.y, x, y);
      const inside = area > 0
        ? (w0 >= 0 && w1 >= 0 && w2 >= 0)
        : (w0 <= 0 && w1 <= 0 && w2 <= 0);
      if (!inside) continue;
      const a0 = w0 / area, a1 = w1 / area, a2 = w2 / area;
      const r = Math.round(a0 * p0.color.r + a1 * p1.color.r + a2 * p2.color.r);
      const g = Math.round(a0 * p0.color.g + a1 * p1.color.g + a2 * p2.color.g);
      const b = Math.round(a0 * p0.color.b + a1 * p1.color.b + a2 * p2.color.b);
      yield {
        line: 10,
        vars: { x, y, α: a0.toFixed(2), β: a1.toFixed(2), γ: a2.toFixed(2) },
        paint: { type: 'triangle', x, y, r, g, b },
      };
    }
  }
}

// ====== Runner de animación ======
let player = null;
function stopPlayer() {
  if (player) { cancelAnimationFrame(player.raf); player = null; }
  state.busy = false;
}

function play(genFactory, finalShape) {
  stopPlayer();
  draw(); // limpiar pending markers
  state.busy = true;
  document.getElementById('replay-btn').disabled = true;
  highlightLine(null);
  setVars({});

  const gen = genFactory();
  const live = { type: finalShape.type, pixels: [], edges: [] };
  let acc = 0, prev = performance.now();

  const tick = (now) => {
    const dt = now - prev; prev = now; acc += dt;
    const stepMs = 1000 / state.speed;
    let safety = 4000; // máx pasos por frame
    while (acc >= stepMs && safety-- > 0) {
      acc -= stepMs;
      const r = gen.next();
      if (r.done) {
        // Commit final shape (uses canonical algorithms from src/)
        state.shapes.push(finalShape);
        draw();
        document.getElementById('replay-btn').disabled = false;
        state.busy = false;
        player = null;
        return;
      }
      const s = r.value;
      if (s.line) highlightLine(s.line);
      if (s.vars) setVars(s.vars);
      if (s.paint) {
        const p = s.paint;
        if (p.type === 'triangle') {
          live.pixels.push({ x: p.x, y: p.y, r: p.r, g: p.g, b: p.b });
          pixel(p.x, p.y, `rgb(${p.r},${p.g},${p.b})`);
        } else if (p.type === 'circle') {
          live.pixels.push({ x: p.x, y: p.y });
          pixel(p.x, p.y, '#c4b5fd');
        } else {
          live.pixels.push({ x: p.x, y: p.y });
          pixel(p.x, p.y, '#ededf0');
        }
      }
    }
    player.raf = requestAnimationFrame(tick);
  };
  player = { raf: requestAnimationFrame(tick) };
}

// ====== Interacción ======
function cellAt(ev) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((ev.clientX - rect.left) / state.cellSize);
  const y = Math.floor((ev.clientY - rect.top)  / state.cellSize);
  if (x < 0 || y < 0 || x >= state.cols || y >= state.rows) return null;
  return { x, y };
}

canvas.addEventListener('mousemove', (ev) => {
  if (state.busy) return;
  const c = cellAt(ev);
  state.hover = c;
  document.getElementById('cx').textContent = c ? c.x : '—';
  document.getElementById('cy').textContent = c ? c.y : '—';
  draw();
});
canvas.addEventListener('mouseleave', () => {
  if (state.busy) return;
  state.hover = null; draw();
});

canvas.addEventListener('click', (ev) => {
  if (state.busy) return;
  const c = cellAt(ev);
  if (!c) return;
  state.pending.push(c);
  if (!commitIfReady()) draw();
  updateHint();
});

function commitIfReady() {
  if (state.mode === 'line' && state.pending.length === 2) {
    const [a, b] = state.pending;
    state.pending = [];
    const finalShape = { type: 'line', pixels: bresenham(a.x, a.y, b.x, b.y) };
    state.lastDraw = { gen: () => stepsLine(a.x, a.y, b.x, b.y), shape: finalShape };
    play(state.lastDraw.gen, finalShape);
    return true;
  }
  if (state.mode === 'circle' && state.pending.length === 2) {
    const [c, p] = state.pending;
    state.pending = [];
    const res = circuloDesdePuntos(c.x, c.y, p.x, p.y);
    const r = Math.round(Math.hypot(p.x - c.x, p.y - c.y));
    const finalShape = { type: 'circle', pixels: res.pixels };
    state.lastDraw = { gen: () => stepsCircle(c.x, c.y, r), shape: finalShape };
    play(state.lastDraw.gen, finalShape);
    return true;
  }
  if (state.mode === 'triangle' && state.pending.length === 3) {
    const colors = [readColor('c0'), readColor('c1'), readColor('c2')];
    const verts = state.pending.map((q, i) => ({ ...q, color: colors[i] }));
    state.pending = [];
    const res = triangulo(verts[0], verts[1], verts[2]);
    const finalShape = { type: 'triangle', pixels: res.pixels, edges: res.edges };
    state.lastDraw = { gen: () => stepsTriangle(verts[0], verts[1], verts[2]), shape: finalShape };
    play(state.lastDraw.gen, finalShape);
    return true;
  }
  return false;
}

function readColor(id) {
  const v = document.getElementById(id).value;
  return {
    r: parseInt(v.slice(1, 3), 16),
    g: parseInt(v.slice(3, 5), 16),
    b: parseInt(v.slice(5, 7), 16),
  };
}

// ====== UI ======
function setMode(mode) {
  if (state.busy) return;
  state.mode = mode;
  state.pending = [];
  document.querySelectorAll('.mode-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.mode === mode);
  });
  document.getElementById('panel-triangle').hidden = mode !== 'triangle';
  renderAlgo();
  updateHint();
  draw();
}

function updateHint() {
  const h = document.getElementById('hint');
  const n = state.pending.length;
  if (state.mode === 'line') {
    h.textContent = n === 0 ? 'Selecciona el primer punto' : 'Selecciona el punto final';
  } else if (state.mode === 'circle') {
    h.textContent = n === 0 ? 'Selecciona el centro del círculo' : 'Selecciona un punto del borde';
  } else {
    h.textContent = ['Selecciona el primer vértice',
                     'Selecciona el segundo vértice',
                     'Selecciona el tercer vértice'][n] || '';
  }
}

document.querySelectorAll('.mode-btn').forEach(b => {
  b.addEventListener('click', () => setMode(b.dataset.mode));
});

document.getElementById('clear-btn').addEventListener('click', () => {
  stopPlayer();
  state.shapes = []; state.pending = []; state.lastDraw = null;
  document.getElementById('replay-btn').disabled = true;
  highlightLine(null);
  setVars({});
  draw();
});

document.getElementById('speed').addEventListener('input', (e) => {
  state.speed = parseInt(e.target.value, 10);
  document.getElementById('speed-value').textContent = state.speed;
});

document.getElementById('replay-btn').addEventListener('click', () => {
  if (!state.lastDraw || state.busy) return;
  // remove last shape and replay
  state.shapes.pop();
  draw();
  play(state.lastDraw.gen, state.lastDraw.shape);
});

document.querySelectorAll('.swatch input[type=color]').forEach(inp => {
  inp.addEventListener('input', () => {
    inp.parentElement.querySelector('.swatch-fill').style.background = inp.value;
  });
});

document.addEventListener('keydown', (e) => {
  if (state.busy && e.key !== 'Escape') return;
  if (e.key === '1') setMode('line');
  if (e.key === '2') setMode('circle');
  if (e.key === '3') setMode('triangle');
  if (e.key.toLowerCase() === 'c') {
    state.shapes = []; state.pending = []; state.lastDraw = null;
    document.getElementById('replay-btn').disabled = true;
    highlightLine(null); setVars({}); draw();
  }
  if (e.key === 'Escape') {
    stopPlayer(); state.pending = []; draw(); updateHint();
  }
});

window.addEventListener('resize', fitCanvas);

// ====== Drawers móviles ======
const sidebarEl = document.getElementById('sidebar');
const inspectorEl = document.getElementById('inspector');
const backdropEl = document.getElementById('backdrop');

function openDrawer(which) {
  if (which === 'sidebar')   { sidebarEl.classList.add('open'); inspectorEl.classList.remove('open'); }
  if (which === 'inspector') { inspectorEl.classList.add('open'); sidebarEl.classList.remove('open'); }
  backdropEl.classList.add('show');
}
function closeDrawers() {
  sidebarEl.classList.remove('open');
  inspectorEl.classList.remove('open');
  backdropEl.classList.remove('show');
}
document.getElementById('open-tools').addEventListener('click', () => openDrawer('sidebar'));
document.getElementById('open-inspector').addEventListener('click', () => openDrawer('inspector'));
backdropEl.addEventListener('click', closeDrawers);
// Cerrar al pulsar un modo en móvil
document.querySelectorAll('.mode-btn').forEach(b => {
  b.addEventListener('click', () => { if (window.innerWidth <= 760) closeDrawers(); });
});

// Soporte táctil: tratar touchstart como click para hover preview rápido
canvas.addEventListener('touchstart', (ev) => {
  if (ev.touches.length !== 1) return;
  const t = ev.touches[0];
  const rect = canvas.getBoundingClientRect();
  state.hover = {
    x: Math.floor((t.clientX - rect.left) / state.cellSize),
    y: Math.floor((t.clientY - rect.top)  / state.cellSize),
  };
  draw();
}, { passive: true });

function getCss(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// Init
renderAlgo();
fitCanvas();
updateHint();
