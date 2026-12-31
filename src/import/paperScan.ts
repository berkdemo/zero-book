/** Reads the holes on a photo of a real target. Everything runs on this device; the picture goes nowhere. */
export interface Pt {
  x: number;
  y: number;
}

export interface Pixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

/** Row by row 3x3 matrix, last entry 1. */
export type Homography = number[];

/** The map that takes four points of one plane to four of another. Null when three of them lie on a line. */
export function homography(from: Pt[], to: Pt[]): Homography | null {
  const rows: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = from[i];
    const { x: u, y: v } = to[i];
    rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let c = 0; c < 8; c++) {
    let pivot = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(rows[r][c]) > Math.abs(rows[pivot][c])) pivot = r;
    if (Math.abs(rows[pivot][c]) < 1e-10) return null;
    [rows[c], rows[pivot]] = [rows[pivot], rows[c]];
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const f = rows[r][c] / rows[c][c];
      for (let k = c; k < 9; k++) rows[r][k] -= f * rows[c][k];
    }
  }
  return [...rows.map((row, i) => row[8] / row[i]), 1];
}

export function project(h: Homography, p: Pt): Pt {
  const w = h[6] * p.x + h[7] * p.y + h[8];
  return { x: (h[0] * p.x + h[1] * p.y + h[2]) / w, y: (h[3] * p.x + h[4] * p.y + h[5]) / w };
}

/** Where a ring cuts the cross: top, right, bottom, left. Metres from the centre, up and right positive. */
export function ringPoints(diameterM: number): Pt[] {
  const r = diameterM / 2;
  return [{ x: 0, y: r }, { x: r, y: 0 }, { x: 0, y: -r }, { x: -r, y: 0 }];
}

/** Corners of a sheet: top left, top right, bottom right, bottom left. */
export function sheetCorners(widthM: number, heightM: number): Pt[] {
  const [w, h] = [widthM / 2, heightM / 2];
  return [{ x: -w, y: h }, { x: w, y: h }, { x: w, y: -h }, { x: -w, y: -h }];
}

/** Half the side of the square that must be dark, in bullet diameters. */
const CORE = 0.2;

/**
 * Dark spots about the size of a bullet, in metres from the centre. Paper colour does not matter: white and blue both have
 * one bright channel and a hole has none. Thin printed lines fall out because a hole is wider.
 */
export function findHoles(photo: Pixels, toPhoto: Homography, reachM: number, bulletM: number): Pt[] {
  const step = Math.max(bulletM / 9, (2 * reachM) / 1000);
  const n = Math.ceil((2 * reachM) / step);
  const light = new Float32Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const p = project(toPhoto, { x: -reachM + (i + 0.5) * step, y: reachM - (j + 0.5) * step });
      const [px, py] = [Math.round(p.x), Math.round(p.y)];
      const at = (py * photo.width + px) * 4;
      const outside = px < 0 || py < 0 || px >= photo.width || py >= photo.height;
      light[j * n + i] = outside ? 255 : Math.max(photo.data[at], photo.data[at + 1], photo.data[at + 2]);
    }
  }
  // Mean of the wide surroundings, from running sums.
  const sum = new Float64Array((n + 1) * (n + 1));
  for (let j = 0; j < n; j++) for (let i = 0, row = 0; i < n; i++) sum[(j + 1) * (n + 1) + i + 1] = sum[j * (n + 1) + i + 1] + (row += light[j * n + i]);
  const box = (i: number, j: number, r: number) => {
    const [a, b, c, d] = [Math.max(0, i - r), Math.max(0, j - r), Math.min(n, i + r + 1), Math.min(n, j + r + 1)];
    return (sum[d * (n + 1) + c] - sum[b * (n + 1) + c] - sum[d * (n + 1) + a] + sum[b * (n + 1) + a]) / ((c - a) * (d - b));
  };
  const wide = Math.round((bulletM * 3) / step);
  // A hole is dark right across. A printed line, or the crossing of two, is not: it cannot fill a small square.
  const ink = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) ink[j * n + i] = light[j * n + i] < box(i, j, wide) * 0.7 ? 1 : 0;
  const small = Math.max(1, Math.round((bulletM * CORE) / step));
  const full = Math.ceil((2 * small + 1) ** 2 * 0.72);
  const dark = new Uint8Array(n * n);
  for (let j = small; j < n - small; j++) {
    for (let i = small; i < n - small; i++) {
      let count = 0;
      for (let b = -small; b <= small; b++) for (let a = -small; a <= small; a++) count += ink[(j + b) * n + i + a];
      dark[j * n + i] = count >= full ? 1 : 0;
    }
  }
  // Where printed lines meet, three or more arms leave the spot. There it must be dark all over to count as a hole.
  const inked = (x: number, y: number) => {
    const [i, j] = [Math.round(x), Math.round(y)];
    return i >= 0 && j >= 0 && i < n && j < n && ink[j * n + i] === 1;
  };
  const isCrossing = (cx: number, cy: number) => {
    const far = (bulletM * 0.8) / step;
    let arms = 0;
    for (let k = 0; k < 48; k++) {
      const on = (m: number) => inked(cx + Math.cos((m * Math.PI) / 24) * far, cy + Math.sin((m * Math.PI) / 24) * far);
      if (on(k) && !on(k - 1)) arms += 1;
    }
    if (arms < 3) return false;
    const r = (bulletM * 0.42) / step;
    let [all, dark] = [0, 0];
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) (all += 1), (dark += inked(cx + x, cy + y) ? 1 : 0);
    return dark < all * 0.8;
  };
  const found: Pt[] = [];
  const area = (Math.PI / 4) * (bulletM / step) ** 2;
  const least = Math.max(2, area * 0.015);
  const seen = new Uint8Array(n * n);
  for (let start = 0; start < n * n; start++) {
    if (!dark[start] || seen[start]) continue;
    const stack = [start];
    seen[start] = 1;
    let [count, sx, sy, x0, x1, y0, y1] = [0, 0, 0, n, 0, n, 0];
    while (stack.length) {
      const k = stack.pop()!;
      const [x, y] = [k % n, Math.floor(k / n)];
      count += 1;
      sx += x;
      sy += y;
      [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [a, b] = [x + dx, y + dy];
        if (a < 0 || b < 0 || a >= n || b >= n || seen[b * n + a] || !dark[b * n + a]) continue;
        seen[b * n + a] = 1;
        stack.push(b * n + a);
      }
    }
    const long = Math.max(x1 - x0, y1 - y0) + 1;
    if (count < least || count > area * 5 || long * step > bulletM * 4) continue;
    if (isCrossing(sx / count, sy / count)) continue;
    const at = { x: -reachM + (sx / count + 0.5) * step, y: reachM - (sy / count + 0.5) * step };
    if (Math.hypot(at.x, at.y) <= reachM) found.push(at);
  }
  return found;
}
