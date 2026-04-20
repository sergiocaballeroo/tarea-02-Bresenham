// Algoritmo de Bresenham generalizado para cualquier pendiente.
// Devuelve un arreglo de píxeles {x, y} que aproximan la línea
// entre (x0, y0) y (x1, y1) usando únicamente aritmética entera.
export function bresenham(x0, y0, x1, y1) {
  const pixels = [];
  let x = x0 | 0;
  let y = y0 | 0;
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  while (true) {
    pixels.push({ x, y });
    if (x === (x1 | 0) && y === (y1 | 0)) break;
    const e2 = err << 1;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 <  dx) { err += dx; y += sy; }
  }
  return pixels;
}
