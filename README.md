# Tarea 2 — Computación Gráfica e Interacción Humano Computadora

Aplicación web (HTML + JS, sin dependencias) que implementa los algoritmos de
rasterizado pedidos en la tarea: **Bresenham para líneas**, **círculos por
aproximación poligonal** y **triángulos rellenados con gradiente baricéntrico**.

## Estructura

```
Tarea2/
├── GUI/
│   ├── index.html      ← interfaz gráfica
│   ├── styles.css
│   └── app.js          ← lógica de la GUI (eventos, render del canvas)
├── src/
│   ├── bresenham.js    ← algoritmo de línea (cualquier pendiente)
│   ├── circulo.js      ← círculo por aproximación poligonal
│   └── triangulo.js    ← triángulo con gradiente RGB en los vértices
├── index.html          ← redirección hacia GUI/ (para GitHub Pages)
└── README.md
```

El folder `GUI/` contiene todo lo necesario para que funcione la interfaz, y
el folder `src/` contiene únicamente la implementación de los algoritmos.

## Cómo ejecutar

La aplicación es **100 % frontend** y no requiere instalación. Como usa
módulos ES6 (`import`), debe servirse desde un servidor HTTP local (no abrir
el archivo con doble clic).

### Opción 1 — Python (cualquier plataforma)

```bash
cd Tarea2
python -m http.server 8000
```

Abrir <http://localhost:8000/GUI/> en el navegador.

### Opción 2 — Node.js

```bash
cd Tarea2
npx serve .
```

### Opción 3 — Visual Studio Code

Instalar la extensión *Live Server* y abrir `GUI/index.html` con
"Open with Live Server".

### Opción 4 — GitHub Pages

Subir el repositorio a GitHub y activar Pages desde la rama `main`. La raíz
incluye un `index.html` que redirige automáticamente a `GUI/`.

## Uso de la interfaz

| Herramienta | Acción                                                       |
|-------------|--------------------------------------------------------------|
| **Línea**   | Click en dos celdas. Se traza con Bresenham.                 |
| **Círculo** | Click en el centro y luego en un punto del borde.            |
| **Triángulo** | Click en tres celdas. Cada vértice toma el color elegido.  |

- **Borrar todo** limpia el lienzo.
- Atajos: `1`/`2`/`3` cambian de herramienta, `C` limpia, `Esc` cancela.
- En modo Círculo se puede ajustar el número de lados del polígono inscrito
  (0 = automático en función del radio).
- En modo Triángulo cada vértice tiene un color RGB independiente y el
  relleno se obtiene por interpolación baricéntrica.

## Sobre los algoritmos (preguntas de la tarea)

### 2a) Rasterizado de círculos por aproximación poligonal

El círculo de centro `(cx, cy)` y radio `r` se aproxima mediante un polígono
regular de `N` lados inscrito en él. Los vértices se obtienen muestreando la
circunferencia con paso angular `dθ = 2π / N`:

```
algoritmo CirculoPoligonal(cx, cy, r, N):
    dθ ← 2π / N
    para i = 0 .. N:
        x_i ← cx + r·cos(i·dθ)
        y_i ← cy + r·sin(i·dθ)
    para i = 0 .. N-1:
        Bresenham(x_i, y_i, x_{i+1}, y_{i+1})
```

A mayor `N`, más fiel es la aproximación pero más coste tiene. Una elección
típica es `N ≈ 2π·r` (un vértice por píxel del perímetro).

### 2c) Complejidad

Sea `r` el radio (entrada) y `N` el número de lados. El primer bucle hace
`N + 1` iteraciones, cada una con dos operaciones en punto flotante
(`cos`, `sin`) y dos multiplicaciones/sumas: **O(N)**.

El segundo bucle invoca Bresenham `N` veces. Cada llamada de Bresenham es
**O(L)** donde `L` es la longitud del segmento (sólo aritmética entera).
Como el perímetro total es ≈ `2π·r`, la suma de las longitudes es
**O(r)**.

Por tanto el coste total es **O(N + r)**. Si se elige `N ∝ r` (lo usual),
queda en **O(r)**. Las únicas operaciones en coma flotante están en el
muestreo de vértices (`N` evaluaciones de `cos`/`sin`); el rasterizado de
las aristas es enteramente en enteros.

### 3) Triángulo con gradiente

Cada píxel `(x, y)` dentro del triángulo se evalúa con coordenadas
baricéntricas `(α, β, γ)` y su color resulta de:

```
C(x, y) = α·C0 + β·C1 + γ·C2
```

donde `C0, C1, C2` son los colores RGB de los tres vértices. El borde se
traza adicionalmente con Bresenham interpolando linealmente el color a lo
largo de cada arista.
