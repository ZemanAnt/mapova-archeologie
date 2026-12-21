// chůze: mřížka překážek a výšek podlah se počítá přímo z geometrie modelu
(function () {
const T = THREE, S = .1, N = 1440, O = -72;                    // buňka 10 cm, plocha 144 × 144 m
const SKIP = /^(dvere|lampa|desky|kytice|zlomky|kartuse|napis|krov|strecha|teren)/;
// schodiště: zastávky [x, z, úroveň podlahy, směr pohledu, popis]
const ven = ['Ven před kapli', .15, -8.05, 0, 0], kr = ['Na kruchtu', 1.35, -4.2, 3.5, 0], by = ['Do bytů', 1.35, -4.2, 3.5, 0], up = ['Do horní kaple', 1.2, -3.9, 8.02, 0];
const SCHODY = { 1300: [['Dolů do kaple', .55, -3.65, 0, 0], ['Do horní kaple', .6, -3.5, 8.02, 0]], 1611: [ven, kr, up], 1773: [ven, kr, up], 1850: [ven, by, up], dnes: [ven, up] };
const cache = {};
function grid(roots, level, key) {
  if (cache[key]) return cache[key];
  const B = new Uint8Array(N * N), H = new Float32Array(N * N).fill(level === 0 ? 0 : -1e4), lo = level + .42, hi = level + 1.72, v = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  const c = q => Math.floor((q - O) / S), put = (x, z) => { const i = c(x), j = c(z); if (i >= 0 && j >= 0 && i < N && j < N) B[j * N + i] = 1; };
  const fill = (p, f) => { let z0 = 1e9, z1 = -1e9; for (const q of p) { z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); } for (let j = Math.max(0, c(z0)); j <= Math.min(N - 1, c(z1)); j++) { const z = O + (j + .5) * S; let a = 1e9, b = -1e9; for (let k = 0; k < p.length; k++) { const A = p[k], E = p[(k + 1) % p.length]; if ((A[1] <= z) !== (E[1] <= z)) { const x = A[0] + (z - A[1]) / (E[1] - A[1]) * (E[0] - A[0]); a = Math.min(a, x); b = Math.max(b, x); } } if (b >= a) for (let i = Math.max(0, Math.ceil((a - O) / S - .5)); i <= Math.min(N - 1, Math.floor((b - O) / S - .5)); i++) f(j * N + i); } };
  const clip = (p, y, s) => { const o = []; for (let k = 0; k < p.length; k++) { const A = p[k], E = p[(k + 1) % p.length], a = (A[2] - y) * s, b = (E[2] - y) * s; if (a >= 0) o.push(A); if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); o.push([A[0] + t * (E[0] - A[0]), A[1] + t * (E[1] - A[1]), y]); } } return o; };
  roots.forEach(root => { root.updateMatrixWorld(true); root.traverseVisible(m => { if (!m.isMesh || m.isInstancedMesh || m.material.vertexColors || SKIP.test(m.userData.part || '')) return;
    const g = m.geometry, P = g.attributes.position, I = g.index, n = I ? I.count : P.count; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox.clone().applyMatrix4(m.matrixWorld); if (bb.max.y < level - .3 || bb.min.y > hi) return;
    for (let t = 0; t < n; t += 3) { for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, I ? I.getX(t + k) : t + k).applyMatrix4(m.matrixWorld); const [a, b, d] = v, y0 = Math.min(a.y, b.y, d.y), y1 = Math.max(a.y, b.y, d.y); if (y1 < level - .3 || y0 > hi) continue;
      const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, wx = d.x - a.x, wy = d.y - a.y, wz = d.z - a.z, nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, L = Math.hypot(nx, ny, nz) || 1, p = [a, b, d].map(q => [q.x, q.z, q.y]);
      if (ny / L > .6 && y1 <= lo) { fill(p, i => { if (y1 > H[i]) H[i] = y1; }); continue; }
      if (y1 < lo) continue; const q = clip(clip(p, lo, 1), hi, -1); if (!q.length) continue; if (Math.abs(ny / L) > .2) fill(q, i => { B[i] = 1; });
      for (let k = 0; k < q.length; k++) { const A = q[k], E = q[(k + 1) % q.length], l = Math.hypot(E[0] - A[0], E[1] - A[1]), s = Math.max(1, Math.ceil(l / .05)); for (let r = 0; r <= s; r++) put(A[0] + (E[0] - A[0]) * r / s, A[1] + (E[1] - A[1]) * r / s); } } }); });
  const W = new Uint8Array(N * N); // průchozí buňky: volno v poloměru 20 cm a pod nohama podlaha
  for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) { const k = j * N + i; if (H[k] < -100) continue; let ok = 1; for (let y = -2; y <= 2 && ok; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= 5 && B[k + y * N + x]) { ok = 0; break; } const X = O + i * S, Z = O + j * S; W[k] = ok && X * X + Z * Z < 4900 && (!window.TEREN || level > 0 || Math.abs(TEREN.d(X, Z)) < .4) ? 1 : 0; }
  return cache[key] = { W, H, at: (x, z) => c(z) * N + c(x), free: (x, z) => { const i = c(x), j = c(z); return i > 0 && j > 0 && i < N && j < N && !!W[j * N + i]; }, h: (x, z) => Math.max(level, H[c(z) * N + c(x)]),
    near(x, z, R = 60) { for (let r = 0; r < R; r++) for (let a = 0; a < Math.max(1, r * 7); a++) { const t = a / Math.max(1, r * 7) * 6.2832, X = x + Math.cos(t) * r * S, Z = z + Math.sin(t) * r * S; if (this.free(X, Z)) return [X, Z]; } return null; },
    reach(x, z) { const s = this.near(x, z), V = new Uint8Array(N * N); if (!s) return V; const Q = [this.at(...s)]; V[Q[0]] = 1; for (let q = 0; q < Q.length; q++) for (const d of [1, -1, N, -N]) { const k = Q[q] + d; if (W[k] && !V[k]) { V[k] = 1; Q.push(k); } } return V; } };
}
window.CHUZE = { grid, SCHODY, S, N, O };
})();
