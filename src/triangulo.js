// Rasterizado de triángulo con relleno por gradiente baricéntrico.
//
// Cada vértice tiene un color RGB. Para cada píxel dentro del triángulo
// se calculan sus coordenadas baricéntricas (w0, w1, w2) y el color final
// resulta de la combinación lineal:
//     C(p) = w0*C0 + w1*C1 + w2*C2
//
// El borde se dibuja con Bresenham para mantener consistencia con el resto.

import { bresenham } from './bresenham.js';

function edge(ax, ay, bx, by, cx, cy) {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

export function triangulo(p0, p1, p2) {
  const pixels = []; // {x, y, r, g, b}

  // Bounding box entero
  const minX = Math.min(p0.x, p1.x, p2.x);
  const maxX = Math.max(p0.x, p1.x, p2.x);
  const minY = Math.min(p0.y, p1.y, p2.y);
  const maxY = Math.max(p0.y, p1.y, p2.y);

  const area = edge(p0.x, p0.y, p1.x, p1.y, p2.x, p2.y);
  if (area === 0) return { pixels, edges: [] }; // degenerado

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const w0 = edge(p1.x, p1.y, p2.x, p2.y, x, y);
      const w1 = edge(p2.x, p2.y, p0.x, p0.y, x, y);
      const w2 = edge(p0.x, p0.y, p1.x, p1.y, x, y);
      const inside = area > 0
        ? (w0 >= 0 && w1 >= 0 && w2 >= 0)
        : (w0 <= 0 && w1 <= 0 && w2 <= 0);
      if (!inside) continue;
      const a0 = w0 / area, a1 = w1 / area, a2 = w2 / area;
      pixels.push({
        x, y,
        r: Math.round(a0 * p0.color.r + a1 * p1.color.r + a2 * p2.color.r),
        g: Math.round(a0 * p0.color.g + a1 * p1.color.g + a2 * p2.color.g),
        b: Math.round(a0 * p0.color.b + a1 * p1.color.b + a2 * p2.color.b),
      });
    }
  }

  // Aristas con Bresenham — color por interpolación a lo largo de la arista
  const edges = [];
  const segs = [[p0, p1], [p1, p2], [p2, p0]];
  for (const [a, b] of segs) {
    const seg = bresenham(a.x, a.y, b.x, b.y);
    const n = Math.max(1, seg.length - 1);
    seg.forEach((pt, i) => {
      const t = i / n;
      edges.push({
        x: pt.x, y: pt.y,
        r: Math.round((1 - t) * a.color.r + t * b.color.r),
        g: Math.round((1 - t) * a.color.g + t * b.color.g),
        b: Math.round((1 - t) * a.color.b + t * b.color.b),
      });
    });
  }
  return { pixels, edges };
}
