// Rasterizado de círculo por aproximación poligonal.
//
// Idea: aproximar el círculo de centro (cx, cy) y radio r mediante un
// polígono regular de N lados inscrito en él. Los vértices se obtienen
// muestreando la circunferencia con un paso angular constante
// theta = 2*PI / N. Cada arista consecutiva se rasteriza con Bresenham.
//
// Pseudocódigo:
//   N <- max(8, round(2*PI*r / paso))     // # de lados, dependiente de r
//   dtheta <- 2*PI / N
//   para i = 0 .. N:
//       x_i <- cx + r * cos(i * dtheta)
//       y_i <- cy + r * sin(i * dtheta)
//   para i = 0 .. N-1:
//       trazar_linea_bresenham(p_i, p_{i+1})

import { bresenham } from './bresenham.js';

export function circuloPoligonal(cx, cy, r, lados) {
  const N = Math.max(8, lados ?? Math.round(2 * Math.PI * r));
  const dtheta = (2 * Math.PI) / N;
  const verts = [];
  for (let i = 0; i <= N; i++) {
    const a = i * dtheta;
    verts.push({
      x: Math.round(cx + r * Math.cos(a)),
      y: Math.round(cy + r * Math.sin(a)),
    });
  }
  const pixels = [];
  for (let i = 0; i < N; i++) {
    const seg = bresenham(verts[i].x, verts[i].y, verts[i + 1].x, verts[i + 1].y);
    for (const p of seg) pixels.push(p);
  }
  return { pixels, vertices: verts, lados: N };
}

// Conveniencia: dado centro y un punto del borde, calcula el radio y dibuja.
export function circuloDesdePuntos(cx, cy, bx, by, lados) {
  const r = Math.round(Math.hypot(bx - cx, by - cy));
  return circuloPoligonal(cx, cy, r, lados);
}
