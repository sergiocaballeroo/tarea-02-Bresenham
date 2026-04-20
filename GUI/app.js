import { bresenham } from '../src/bresenham.js';
import { circuloDesdePuntos } from '../src/circulo.js';
import { triangulo } from '../src/triangulo.js';

// ====== Estado ======
const state = {
  mode: 'line',          // 'line' | 'circle' | 'triangle'
  cellSize: 24,
  cols: 0,
  rows: 0,
  shapes: [],            // figuras ya rasterizadas
  pending: [],           // puntos pendientes de la figura actual
  hover: null,           // {x, y} en celdas
  sides: 0,              // 0 = automático
};

const canvas = document.getElementById('grid');
const ctx = canvas.getContext('2d');
const stage = document.querySelector('.canvas-stage');
const wrap  = document.querySelector('.canvas-wrap');

// ====== Tamaño del lienzo ======
function fitCanvas() {
  const padding = 64;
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

  // Líneas mayores cada 5 celdas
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
  // Marcadores de puntos pendientes
  const cs = state.cellSize;
  for (const p of state.pending) {
    ctx.fillStyle = 'rgba(196, 181, 253, 0.18)';
    ctx.fillRect(p.x * cs + 1, p.y * cs + 1, cs - 1, cs - 1);
    ctx.fillStyle = '#c4b5fd';
    ctx.beginPath();
    ctx.arc(p.x * cs + cs / 2, p.y * cs + cs / 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Vista previa de la figura en construcción
  if (!state.hover) return;
  const h = state.hover;

  if (state.mode === 'line' && state.pending.length === 1) {
    const a = state.pending[0];
    const px = bresenham(a.x, a.y, h.x, h.y);
    for (const p of px) pixel(p.x, p.y, 'rgba(237,237,240,0.45)');
  }
  if (state.mode === 'circle' && state.pending.length === 1) {
    const c = state.pending[0];
    const { pixels } = circuloDesdePuntos(c.x, c.y, h.x, h.y, state.sides || undefined);
    for (const p of pixels) pixel(p.x, p.y, 'rgba(196,181,253,0.45)');
  }
  if (state.mode === 'triangle' && state.pending.length === 2) {
    const [a, b] = state.pending;
    const previewSegs = [[a, b], [b, h], [h, a]];
    for (const [u, v] of previewSegs) {
      const px = bresenham(u.x, u.y, v.x, v.y);
      for (const p of px) pixel(p.x, p.y, 'rgba(196,181,253,0.5)');
    }
  }

  // Hover ligero
  ctx.fillStyle = 'rgba(196, 181, 253, 0.08)';
  ctx.fillRect(h.x * cs + 1, h.y * cs + 1, cs - 1, cs - 1);
}

function draw() {
  drawGrid();
  for (const s of state.shapes) drawShape(s);
  drawPending();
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
  const c = cellAt(ev);
  state.hover = c;
  document.getElementById('cx').textContent = c ? c.x : '—';
  document.getElementById('cy').textContent = c ? c.y : '—';
  draw();
});
canvas.addEventListener('mouseleave', () => { state.hover = null; draw(); });

canvas.addEventListener('click', (ev) => {
  const c = cellAt(ev);
  if (!c) return;
  state.pending.push(c);
  commitIfReady();
  draw();
  updateHint();
});

function commitIfReady() {
  if (state.mode === 'line' && state.pending.length === 2) {
    const [a, b] = state.pending;
    state.shapes.push({ type: 'line', pixels: bresenham(a.x, a.y, b.x, b.y) });
    state.pending = [];
    flash(`Línea trazada (${a.x},${a.y}) → (${b.x},${b.y})`);
  }
  if (state.mode === 'circle' && state.pending.length === 2) {
    const [c, p] = state.pending;
    const res = circuloDesdePuntos(c.x, c.y, p.x, p.y, state.sides || undefined);
    state.shapes.push({ type: 'circle', pixels: res.pixels });
    state.pending = [];
    flash(`Círculo r=${Math.round(Math.hypot(p.x - c.x, p.y - c.y))} · ${res.lados} lados`);
  }
  if (state.mode === 'triangle' && state.pending.length === 3) {
    const colors = [readColor('c0'), readColor('c1'), readColor('c2')];
    const verts = state.pending.map((p, i) => ({ ...p, color: colors[i] }));
    const res = triangulo(verts[0], verts[1], verts[2]);
    state.shapes.push({ type: 'triangle', pixels: res.pixels, edges: res.edges });
    state.pending = [];
    flash('Triángulo rasterizado con gradiente baricéntrico');
  }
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
  state.mode = mode;
  state.pending = [];
  document.querySelectorAll('.mode-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.mode === mode);
  });
  document.getElementById('panel-circle').hidden   = mode !== 'circle';
  document.getElementById('panel-triangle').hidden = mode !== 'triangle';
  updateHint();
  draw();
}

function updateHint() {
  const h = document.getElementById('hint');
  const n = state.pending.length;
  if (state.mode === 'line') {
    h.textContent = n === 0
      ? 'Selecciona el primer punto'
      : 'Selecciona el punto final';
  } else if (state.mode === 'circle') {
    h.textContent = n === 0
      ? 'Selecciona el centro del círculo'
      : 'Selecciona un punto del borde';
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
  state.shapes = []; state.pending = []; draw();
  flash('Lienzo limpio');
});

document.getElementById('sides').addEventListener('input', (e) => {
  const v = parseInt(e.target.value, 10);
  state.sides = v;
  document.getElementById('sides-value').textContent = v === 0 ? 'auto' : v;
});

// Sync color swatches con su input
document.querySelectorAll('.swatch input[type=color]').forEach(inp => {
  inp.addEventListener('input', () => {
    inp.parentElement.querySelector('.swatch-fill').style.background = inp.value;
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === '1') setMode('line');
  if (e.key === '2') setMode('circle');
  if (e.key === '3') setMode('triangle');
  if (e.key.toLowerCase() === 'c') { state.shapes = []; state.pending = []; draw(); }
  if (e.key === 'Escape') { state.pending = []; draw(); updateHint(); }
});

window.addEventListener('resize', fitCanvas);

// Helpers
function getCss(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
let toastTimer;
function flash(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

// Init
fitCanvas();
updateHint();
