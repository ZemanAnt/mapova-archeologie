// Kaple Andělů strážných, Zlatá Koruna – parametrický model (metry)
// osy: +z = severovýchod (presbytář), +x = severozápad (věžička), y = výška
(function () {
const T = THREE; T.ColorManagement.legacyMode = false;
const P = {            // hlavní rozměry – změnou se přestaví celý model
  W: 7.43, L: 11.87,   // vnější šířka a délka lodi = vnitřní míry + tloušťky zdí z půdorysu
  a: 2.525,            // polovina vnitřní šířky 5,05 m (Braniš 1907)
  tSW: 1.07, tNE: 1.0, // štítové zdi; mezi nimi vnitřní délka 9,80 m (Braniš 1907)
  floor2: 8.0,         // podlaha horní kaple = kordonová římsa (odhad)
  crown1: 7.3,         // výška dolního prostoru (sekundární údaj)
  crown2: 12.0,        // vrchol horní klenby = podlaha + 4 m (sekundární údaj)
  eave: 12.3, apex: 17.5, // odhad z fotografií
  annexW: 5.95, annexD: 2.7, annexEave: 8.2, annexApex: 13.1,
  bW: .56, bP: .54,    // boční opěráky: šířka a vyložení (Braniš 1907)
  cW: .40, cP: .36     // nárožní opěráky (Braniš 1907)
};
const hx = P.W / 2, hz = P.L / 2, zi0 = -hz + P.tSW, zi1 = hz - P.tNE, bay = (zi1 - zi0) / 3;
const bays = [0, 1, 2].map(i => zi0 + bay * (i + .5));

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- textury ---------- */
function canvasTex(size, metres, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(1 / metres, 1 / metres); t.anisotropy = 8;
  if (srgb) t.encoding = T.sRGBEncoding; return t;
}
const wrap = (g, s, x, y, f) => { for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { g.save(); g.translate(x + dx, y + dy); f(); g.restore(); } };
// skvrna nepravidelného tvaru; kopie přes okraj jen tam, kde jsou potřeba, aby textura navazovala
const skvrna = (g, s, r, op) => { const x = rnd() * s, y = rnd() * s, n = 9, q = [], a0 = rnd() * 6.28, e = .55 + rnd() * .45; for (let i = 0; i < n; i++) { const a = i / n * 6.283, k = r * (.6 + rnd() * .6), u = Math.cos(a) * k, v = Math.sin(a) * k * e; q.push([u * Math.cos(a0) - v * Math.sin(a0), u * Math.sin(a0) + v * Math.cos(a0)]); }
  g.fillStyle = op; const R = r * 1.25; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { const X = x + dx, Y = y + dy; if (X + R < 0 || X - R > s || Y + R < 0 || Y - R > s) continue; g.beginPath(); for (let i = 0; i < n; i++) { const p = q[i], o = q[(i + 1) % n], mx = X + (p[0] + o[0]) / 2, my = Y + (p[1] + o[1]) / 2; i ? g.quadraticCurveTo(X + p[0], Y + p[1], mx, my) : g.moveTo(mx, my); } g.quadraticCurveTo(X + q[0][0], Y + q[0][1], X + (q[0][0] + q[1][0]) / 2, Y + (q[0][1] + q[1][1]) / 2); g.fill(); } };
function plaster(base, spots, n = 2600) {
  return (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s); const c = a => spots[(rnd() * spots.length) | 0] + a;
    for (let i = 0; i < 46; i++) { const x = rnd() * s, y = rnd() * s, r = s * (.06 + rnd() * .13), q = spots[i % spots.length];
      wrap(g, s, x, y, () => { const k = g.createRadialGradient(0, 0, 0, 0, 0, r); k.addColorStop(0, q + '66'); k.addColorStop(1, q + '00'); g.fillStyle = k; g.fillRect(-r, -r, 2 * r, 2 * r); }); }
    for (let i = 0; i < n * .5; i++) skvrna(g, s, s * (.006 + rnd() * rnd() * .035), c('2c'));
    for (let i = 0; i < n * 2.2; i++) skvrna(g, s, s * (.0015 + rnd() * .0035), c('55'));
  };
}
const bumpPl = () => canvasTex(512, 2.6, (g, s) => { g.fillStyle = '#888'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 700; i++) skvrna(g, s, 8 + rnd() * 26, rnd() > .5 ? '#ffffff16' : '#00000016');
  for (let i = 0; i < 5200; i++) skvrna(g, s, 1.2 + rnd() * 3.6, rnd() > .5 ? '#ffffff2c' : '#0000002c'); }, false);
const ashlar = (cols, joint, rows = 5) => (g, s) => { const h = s / rows;
  for (let r = 0; r < rows; r++) { const n = 3; for (let c = -1; c < n + 1; c++) { const w = s / n, x = c * w + (r % 2) * w / 2; g.fillStyle = cols[((c + n) % n + r * 2) % cols.length]; g.fillRect(x, r * h, w, h); } }
  for (let i = 0; i < 2500; i++) { g.fillStyle = rnd() > .5 ? '#ffffff14' : '#3a201014'; g.fillRect(rnd() * s, rnd() * s, 2 + rnd() * 9, 2 + rnd() * 5); }
  g.strokeStyle = joint; g.lineWidth = 3;
  for (let r = 0; r < rows; r++) { g.beginPath(); g.moveTo(0, r * h); g.lineTo(s, r * h); g.stroke(); for (let c = 0; c < 4; c++) { const x = c * s / 3 + (r % 2) * s / 6; g.beginPath(); g.moveTo(x, r * h); g.lineTo(x, r * h + h); g.stroke(); } } };
const tiles = cols => (g, s) => { const nx = 8, ny = 6, w = s / nx, h = s / ny;
  for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) { g.fillStyle = cols[(rnd() * cols.length) | 0]; g.fillRect(c * w, r * h, w + 1, h + 1);
    const k = g.createLinearGradient(c * w, 0, c * w + w, 0); k.addColorStop(0, '#0006'); k.addColorStop(.35, '#fff2'); k.addColorStop(.75, '#0000'); k.addColorStop(1, '#0007'); g.fillStyle = k; g.fillRect(c * w, r * h, w, h);
    const q = g.createLinearGradient(0, r * h, 0, r * h + h); q.addColorStop(0, '#0008'); q.addColorStop(.18, '#0000'); q.addColorStop(1, '#fff1'); g.fillStyle = q; g.fillRect(c * w, r * h, w, h); } };
const tilesBump = (g, s) => { const nx = 8, ny = 6, w = s / nx, h = s / ny; for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) {
  const k = g.createLinearGradient(c * w, 0, c * w + w, 0); k.addColorStop(0, '#222'); k.addColorStop(.4, '#ddd'); k.addColorStop(1, '#222'); g.fillStyle = k; g.fillRect(c * w, r * h, w, h);
  const q = g.createLinearGradient(0, r * h, 0, r * h + h); q.addColorStop(0, '#000b'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(c * w, r * h, w, h); } };
const lattice = (bg, line) => (g, s) => { g.fillStyle = bg; g.fillRect(0, 0, s, s); g.strokeStyle = line; g.lineWidth = s * .07; g.strokeRect(0, 0, s, s); };

const diamond = (bg, line) => (g, s) => { g.fillStyle = bg; g.fillRect(0, 0, s, s); g.strokeStyle = line; g.lineWidth = s * .07; g.beginPath(); g.moveTo(0, 0); g.lineTo(s, s); g.moveTo(s, 0); g.lineTo(0, s); g.stroke(); };
const photo = k => { const t = new T.Texture(KAPLE.IMG[k]); t.encoding = T.sRGBEncoding; t.anisotropy = 8; t.needsUpdate = true; return t; };
const herring = (g, s) => { g.fillStyle = '#6d6258'; g.fillRect(0, 0, s, s); const w = s / 8, c = ['#8f7361', '#9a7d69', '#84695a', '#a1836f', '#8b7468']; for (let y = -2; y < 10; y++) for (let x = -2; x < 10; x++) { const k = ((x + y) % 4 + 4) % 4, f = (a, b, W, H) => { g.fillStyle = c[((x * 7 + y * 13) % 5 + 5) % 5]; g.fillRect(a + 1.5, b + 1.5, W - 3, H - 3); }; if (k === 0) f(x * w, y * w, 2 * w, w); if (k === 2) f(x * w, y * w, w, 2 * w); } };
const planks = (g, s) => { for (let i = 0; i < 8; i++) { g.fillStyle = ['#8d7352', '#7f6647', '#97805e', '#86694a'][i % 4]; g.fillRect(i * s / 8, 0, s / 8, s); for (let k = 0; k < 26; k++) { g.fillStyle = '#3b291822'; g.fillRect(i * s / 8 + rnd() * s / 8, rnd() * s, 1.5, 60 + rnd() * 200); } g.fillStyle = '#2d1f14'; g.fillRect(i * s / 8, 0, 2.5, s); } };

function materials() {
  const bp = bumpPl(), tb = canvasTex(512, 2, tilesBump, false), S = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: .92, metalness: 0 }, o));
  const MM = {
    pink: S({ map: canvasTex(1024, 6, plaster('#c4837b', ['#ab5b56', '#d6a097', '#b86d66', '#dfb5a8', '#be7670'])), bumpMap: bp, bumpScale: .016 }),
    cream: S({ map: canvasTex(512, 5, plaster('#e2dacb', ['#cfc4b2', '#ece6da', '#d6cbbb'], 500)), bumpMap: bp, bumpScale: .012 }),
    white: S({ map: canvasTex(512, 4, ashlar(['#f6f4ee', '#f1eee6', '#f8f6f1'], '#cfcabf', 4)) }),
    stone: S({ map: canvasTex(512, 2, ashlar(['#b9a189', '#b78f7d', '#a8937c', '#c3ab92', '#b08878'], '#7d6a5a')) }),
    grey: S({ color: '#8f8270', bumpMap: bp, bumpScale: .01 }),
    plinth: S({ color: '#857b6a', bumpMap: bp, bumpScale: .05 }),
    portal: S({ color: '#cbb995', bumpMap: bp, bumpScale: .004 }),
    portalDeep: S({ color: '#b39f7d' }),
    ring: S({ color: '#d99c92', bumpMap: bp, bumpScale: .02 }),
    roof: S({ map: canvasTex(512, 2, tiles(['#6b5446', '#5e4a3f', '#765c4c', '#69554a', '#57463d'])), bumpMap: tb, bumpScale: .04, side: T.DoubleSide }),
    orange: S({ map: canvasTex(512, 2, tiles(['#c5582f', '#b94d2a', '#d26a3a', '#b1482c', '#c96036'])), bumpMap: tb, bumpScale: .04, side: T.DoubleSide }),
    shingle: S({ color: '#4d4843', map: canvasTex(256, 2, tiles(['#b5aea6', '#8f8982', '#a59d95'])), side: T.DoubleSide }),
    copper: S({ color: '#5f7a6f', roughness: .7 }),
    metal: S({ color: '#2f3238', roughness: .55, metalness: .4 }),
    door: S({ color: '#4a5058', roughness: .6, metalness: .35 }), dvereD: S({ color: '#55504a', roughness: .85 }), dvereL: S({ color: '#6e675e', roughness: .85 }),
    glass: S({ map: canvasTex(64, .16, lattice('#56636e', '#1b2026')), roughness: .25, metalness: .2 }),
    glow: S({ map: canvasTex(64, .16, lattice('#ffffff', '#8a8f96')), emissive: '#dfeaff', emissiveIntensity: 1.7, emissiveMap: canvasTex(64, .16, lattice('#ffffff', '#222222')) }),
    vault: S({ map: canvasTex(1024, 5, plaster('#a8917a', ['#8d6a56', '#c2ac92', '#97806c', '#b98a70', '#7f7468'], 900)) }),
    rib: S({ color: '#b89c72', roughness: .85 }),
    ribS: S({ color: '#cbbb9d', bumpMap: bp, bumpScale: .003 }),
    corbel: S({ color: '#b4947f', bumpMap: bp, bumpScale: .003 }),
    lime: S({ map: canvasTex(512, 5, plaster('#e9e3d6', ['#d9d0bf', '#f2eee5', '#dfd7c8'], 300)), bumpMap: bp, bumpScale: .01 }),
    fresco: S({ map: photo('freska'), roughness: .95, emissive: '#fff', emissiveMap: photo('freska'), emissiveIntensity: .42 }), frescoN: S({ map: photo('freskaNova'), roughness: .9, emissive: '#fff', emissiveMap: photo('freskaNova'), emissiveIntensity: .34 }),
    oblF: S({ map: photo('oblouk'), roughness: .95 }), archa: S({ map: photo('archa'), emissive: '#fff', emissiveMap: photo('archa'), emissiveIntensity: .38, roughness: .5 }),
    ondrej: S({ map: photo('ondrej'), emissive: '#fff', emissiveMap: photo('ondrej'), emissiveIntensity: .38, roughness: .6 }), deska2: S({ map: photo('deska2'), emissive: '#fff', emissiveMap: photo('deska2'), emissiveIntensity: .38, roughness: .6 }), deska3: S({ map: photo('deska3'), emissive: '#fff', emissiveMap: photo('deska3'), emissiveIntensity: .38, roughness: .6 }), petr: S({ map: photo('petr'), emissive: '#fff', emissiveMap: photo('petr'), emissiveIntensity: .38, roughness: .6 }), jan: S({ map: photo('jan'), emissive: '#fff', emissiveMap: photo('jan'), emissiveIntensity: .38, roughness: .6 }),
    sedy: S({ map: canvasTex(512, 5, plaster('#beb8b0', ['#aaa6a2', '#ccc6bc', '#b4ada3', '#a3a1a2'], 420)), bumpMap: bp, bumpScale: .014 }),
    zazd: S({ color: '#a5605a', bumpMap: bp, bumpScale: .02 }),
    rumelka: S({ color: '#a9705f' }), rokaj: S({ color: '#ece4d2' }), modr: S({ color: '#9ba1a6' }), plam: S({ color: '#fff0c8', emissive: '#ffcf80', emissiveIntensity: 5 }), mosaz: S({ color: '#a8812f', roughness: .35, metalness: .8 }),
    klas: S({ map: canvasTex(512, 1.28, herring), bumpMap: bp, bumpScale: .006 }), prkna: S({ map: canvasTex(512, 1.6, planks) }), kvet: S({ color: '#7b4c86' }), list: S({ color: '#3f5a2c', side: T.DoubleSide }), dvere: S({ color: '#5a3b24', roughness: .7 }), kachle: S({ color: '#66705a', roughness: .35 }),
    glowG: S({ map: canvasTex(64, .13, diamond('#f4f7ea', '#7f847c')), emissive: '#e6efdc', emissiveIntensity: 1.6, emissiveMap: canvasTex(64, .13, diamond('#ffffff', '#222222')) }),
    boss: S({ color: '#f0e9da' }),
    brick: S({ map: canvasTex(512, 1.6, ashlar(['#a2705a', '#94644f', '#ab7a63', '#8b5d4a'], '#6d4a3c', 8)) }),
    wood: S({ color: '#735540', roughness: .65 }),
    gold: S({ color: '#d4a23a', roughness: .35, metalness: .75 }),
    paint: S({ color: '#5a2a24' }),
    flag: S({ color: '#c0392b', side: T.DoubleSide }),
    dialW: S({ color: '#f3eadb' }), dialY: S({ color: '#ecca6c' }), line: S({ color: '#6b4a30' }),
    ghost: S({ map: canvasTex(1024, 6, plaster('#d8b7ae', ['#c99f98', '#e6cdc3', '#cfaaa2'], 1400)), bumpMap: bp, bumpScale: .03 })
  };
  const W = OBRAZ.weather; W(MM.pink, 1); for (const k of ['stone', 'grey', 'plinth', 'portal', 'copper']) W(MM[k], 2); for (const k of ['cream', 'lime', 'sedy', 'brick', 'klas', 'prkna', 'ribS', 'corbel']) W(MM[k], 3); for (const k of ['roof', 'orange', 'shingle']) W(MM[k], 4);
  MM.brick.roughness = .62; MM.wood.roughness = .5; MM.glass.roughness = .12; MM.glass.metalness = .35; MM.pink.side = T.FrontSide; return MM;
}

/* ---------- pomocná geometrie ---------- */
const V = (x, y, z) => new T.Vector3(x, y, z);
// rám zdi: počátek na líci, Z = směr dovnitř, Y = nahoru
function frame(x, z, dx, dz) { const Z = V(dx, 0, dz).normalize(), Y = V(0, 1, 0), X = Y.clone().cross(Z); return new T.Matrix4().makeBasis(X, Y, Z).setPosition(x, 0, z); }
const ID = new T.Matrix4();
const circle = (cx, cy, r, n = 48) => Array.from({ length: n }, (_, i) => new T.Vector2(cx + r * Math.cos(i / n * 2 * Math.PI), cy + r * Math.sin(i / n * 2 * Math.PI)));
const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(p => new T.Vector2(...p));
// oblouk: šířka w, pata oblouku v ys, vrchol v yt (yt-ys = w/2 → půlkruh)
function arch(cx, y0, ys, yt, w, n = 14) {
  if (yt - ys < w / 2 - 1e-6) return [[-w / 2, y0], [w / 2, y0], ...Array.from({ length: 2 * n + 1 }, (_, i) => { const t = i / (2 * n) * Math.PI; return [Math.cos(t) * w / 2, ys + Math.sin(t) * (yt - ys)]; })].map(p => new T.Vector2(cx + p[0], p[1]));
  const s = w / 2, r = yt - ys, c = (r * r - s * s) / (2 * s), R = s + c, m = Math.acos(Math.max(-1, Math.min(1, c / R))), o = [[-s, y0], [s, y0]];
  for (let i = 0; i <= n; i++) { const t = m * i / n; o.push([-c + R * Math.cos(t), ys + R * Math.sin(t) - y0 + y0]); }
  for (let i = n - 1; i >= 0; i--) { const t = m * i / n; o.push([c - R * Math.cos(t), ys + R * Math.sin(t)]); }
  return o.map(p => new T.Vector2(cx + p[0], p[1]));
}
function extr(pts, holes, d, z = 0) { const s = new T.Shape(pts); holes.forEach(h => s.holes.push(new T.Path(h))); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, steps: 1 }); g.translate(0, 0, z); return g; }
function tri(list) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(list.flatMap(v => [v.x, v.y, v.z]), 3)); g.computeVertexNormals(); return g; }
const quad = (a, b, c, d) => [a, b, c, a, c, d];
// plný klínový prstenec mezi velkým obrysem na z0 a malým na z1 (špaleta)
function splay(big, small, z0, z1) { const n = big.length, l = [], v = (p, z) => V(p.x, p.y, z);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = v(big[i], z0), B = v(big[j], z0), C = v(small[j], z1), D = v(small[i], z1), E = v(big[i], z1), F = v(big[j], z1);
    l.push(...quad(A, B, C, D), ...quad(D, C, F, E), ...quad(E, F, B, A)); } return tri(l); }
function fixVolume(g) { const p = g.attributes.position.array; let v = 0;
  for (let i = 0; i < p.length; i += 9) { const [a, b, c, d, e, f, h, k, m] = p.slice(i, i + 9); v += a * (e * m - f * k) - b * (d * m - f * h) + c * (d * k - e * h); }
  if (v < 0) flip(g); return g; }
function flip(g) { for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k]; if (!a) continue; const s = a.itemSize, r = a.array; for (let i = 0; i < r.length; i += 3 * s) for (let q = 0; q < s; q++) { const t = r[i + s + q]; r[i + s + q] = r[i + 2 * s + q]; r[i + 2 * s + q] = t; } }
  const n = g.attributes.normal; if (n) for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; return g; }
function worldUV(g) { const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) { let nx = 0, ny = 0, nz = 0; for (let k = 0; k < 3; k++) { nx += n.getX(i + k); ny += n.getY(i + k); nz += n.getZ(i + k); }
    const l = Math.hypot(nx, nz) || 1, up = Math.abs(ny) > 2.1;
    for (let k = 0; k < 3; k++) { const j = i + k, x = p.getX(j), y = p.getY(j), z = p.getZ(j);
      if (up) { uv[2 * j] = x; uv[2 * j + 1] = z; } else { const diag = Math.abs(nx) > .4 * l && Math.abs(nz) > .4 * l; uv[2 * j] = diag ? (x * nz - z * nx) / l : Math.abs(nx) > Math.abs(nz) ? z : x; uv[2 * j + 1] = y; } } }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g; }

// tažení profilu po rovinné křivce; prof = [do strany, hloubka], N = normála roviny křivky
const PEAR = [[-.1, -.02], [-.1, .05], [-.05, .085], [-.07, .13], [-.045, .175], [-.018, .19], [0, .205], [.018, .19], [.045, .175], [.07, .13], [.05, .085], [.1, .05], [.1, -.02]];
function sweep(pts, N, prof, atMid) {
  const n = pts.length, seg = pts.slice(1).map((p, i) => p.clone().sub(pts[i]).normalize()), ring = [], k = atMid ? n >> 1 : 0;
  const tan = i => { const a = seg[Math.max(0, i - 1)], b = seg[Math.min(n - 2, i)]; return [a.clone().add(b).normalize(), 1 / Math.sqrt(Math.max(.3, (1 + a.dot(b)) / 2))]; };
  const sg = tan(k)[0].cross(N).y < 0 ? 1 : -1;
  for (let i = 0; i < n; i++) { const [t, m] = tan(i), D = t.cross(N).multiplyScalar(sg * m); ring.push(prof.map(q => pts[i].clone().addScaledVector(N, q[0]).addScaledVector(D, q[1]))); }
  const l = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < prof.length - 1; j++) l.push(...quad(ring[i][j], ring[i + 1][j], ring[i + 1][j + 1], ring[i][j + 1]));
  const g = tri(l), a = l[0], mid = ring[0].reduce((u, v) => u.add(v), V(0, 0, 0)).multiplyScalar(1 / prof.length), nn = new T.Vector3().fromBufferAttribute(g.attributes.normal, 0);
  if (nn.dot(a.clone().sub(mid)) < 0) flip(g); return g;
}

/* ---------- sestavení ---------- */
function build() {
  const M = materials(), items = [];
  const put = (g, mat, part, o = {}) => { g = g.index ? g.toNonIndexed() : g; if (o.m) g.applyMatrix4(o.m);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (o.solid) fixVolume(g); if (o.flip) flip(g); if (!o.uv) worldUV(g);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    items.push({ g, mat, part, solid: !!o.solid, v: o.v || 'vse' }); };
  const box = (m, x0, x1, y0, y1, z0, z1, mat, part, o = {}) => { const g = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); put(g, mat, part, Object.assign({ m, solid: true }, o)); };
  const bar = (p, q, w, h, mat, part, o = {}) => { const d = q.clone().sub(p), L = d.length(), Z = d.normalize(), X = V(0, 1, 0).cross(Z).normalize(), Y = Z.clone().cross(X); const g = new T.BoxGeometry(w, h, L); g.translate(0, 0, L / 2); put(g, mat, part, Object.assign({ m: new T.Matrix4().makeBasis(X, Y, Z).setPosition(p) }, o)); };
  const tube = (pts, r, mat, part, o = {}) => put(new T.TubeGeometry(new T.CatmullRomCurve3(pts), pts.length * 2, r, 8, false), mat, part, o);
  const cyl = (x, y0, y1, z, r0, r1, mat, part, o = {}) => { const g = new T.CylinderGeometry(r1, r0, y1 - y0, o.n || 20); g.translate(x, (y0 + y1) / 2, z); put(g, mat, part, Object.assign({ solid: true }, o)); };
  // zeď z vrstev s rozevřenými špaletami; holes: {big, small, inner}
  function wall(m, pts, holes, t, outer, part, o = {}) {
    const CR = o.cream || M.cream, got = o.got || o.v === 'gotika', d1 = o.d1 || .5, d3 = o.d3 || .45, gl = o.glass !== false, mx = Math.max(...pts.map(p => p.x)), ins = pts.map(p => new T.Vector2(p.x * (1 - .07 / mx), p.y));
    put(extr(pts, holes.map(h => h.big), d1), outer, part, { m, solid: true, v: o.v });
    put(extr(ins, holes.map(h => h.small), t - d1 - d3, d1), CR, part, { m, solid: true, v: o.v });
    put(extr(ins, holes.map(h => h.inner), d3, t - d3), CR, part, { m, solid: true, v: o.v });
    holes.forEach(h => { const pw = h.part || part; if (!h.pruchod) {
      put(splay(h.big, h.small, 0, d1), outer, pw, { m, solid: true, v: o.v }); put(splay(h.inner, h.small, t, t - d3), CR, pw, { m, solid: true, v: o.v }); }
      const G = got ? M.glowG : M.glow; if (gl && !h.pruchod) { put(new T.ShapeGeometry(new T.Shape(h.small)), M.glass, pw, { m: m.clone().multiply(new T.Matrix4().makeTranslation(0, 0, d1 + .04)), flip: true, v: o.v });
        put(new T.ShapeGeometry(new T.Shape(h.small)), G, pw, { m: m.clone().multiply(new T.Matrix4().makeTranslation(0, 0, got ? d1 + .06 : t - d3 - .04)), v: o.v }); } });
  }
  // okno o dvou lomených dílech se čtyřlistem (hypotéza)
  function tracery(f, x, y0, yS, yT, w, z, d0, part, vv = 'gotika') { const q = []; for (let i = 0; i < 40; i++) { const a = -i / 40 * 2 * Math.PI, R = w * .125 * (1 + .55 * Math.abs(Math.cos(2 * a))); q.push(new T.Vector2(x + R * Math.cos(a), yS + w * .5 + R * Math.sin(a))); }
    const d = w * .255; put(extr(arch(x, y0, yS, yT, w + .04), [arch(x - d, y0 + .05, yS - .28, yS + .02, w * .41, 8), arch(x + d, y0 + .05, yS - .28, yS + .02, w * .41, 8), q], d0, z), M.portal, part, { m: f, v: vv }); }
  const leaf = (x, y, z, an, tilt, k, mat, part, o) => { const g = new T.SphereGeometry(1, 6, 4); g.scale(.42 * k, k, .16 * k); g.translate(0, .75 * k, 0); g.rotateX(tilt); g.rotateY(an); g.translate(x, y, z); put(g, mat, part, o); };
  // pětilistá růžice (břečťan) jako na dochované konzole
  const list5 = (x, y, z, N, rot, k, mat, part, o) => { const st = []; for (let i = 0; i < 30; i++) { const a = i / 30 * 2 * Math.PI, q = k * (.42 + .58 * Math.pow(Math.abs(Math.cos(a * 2.5)), .8)); st.push(new T.Vector2(Math.cos(a + rot) * q, Math.sin(a + rot) * q)); } const g = extr(st, [], k * .3), X = Math.abs(N.y) > .9 ? V(1, 0, 0) : V(0, 1, 0).cross(N).normalize(); const Y = N.clone().cross(X); put(g, mat, part, Object.assign({}, o, { m: new T.Matrix4().makeBasis(X, Y, N).setPosition(x, y, z) })); };
  function konzola(x, z, top, o = {}, p = 'konzola') { const q = Object.assign({ n: 8 }, o);
    cyl(x, top - .98, top + .02, z, .145, .145, M.corbel, p, q); cyl(x, top - 1.04, top - .98, z, .115, .145, M.corbel, p, q); cyl(x, top - 1.09, top - 1.02, z, .155, .15, M.corbel, p, q);
    cyl(x, top - 1.46, top - 1.08, z, .012, .14, M.corbel, p, q); cyl(x, top - .02, top + .05, z, .15, .18, M.corbel, p, q); cyl(x, top + .05, top + .12, z, .18, .16, M.corbel, p, q);
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, n = V(Math.sin(a), -.42, Math.cos(a)).normalize(), low = i % 2, d = low ? .055 : .105; list5(x + Math.sin(a) * d, top - (low ? 1.31 : 1.17), z + Math.cos(a) * d, n, i, low ? .06 : .085, M.corbel, p, o); } }
  // useknutý pahýl přípory, tak vypadají dnes střední a jihozápadní přípory
  const pahyl = (x, z, top, o) => { cyl(x, top - .2, top + .1, z, .09, .15, M.corbel, 'pahyl', Object.assign({ n: 8 }, o)); };
  function svornik(x, y, z, R, part, o) { cyl(x, y - .13, y + .12, z, R * .9, R * .82, M.boss, part, Object.assign({ solid: false, n: 28 }, o)); const dn = V(0, -1, 0);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; list5(x + Math.sin(a) * R * .62, y - .12, z + Math.cos(a) * R * .62, dn, a, R * .36, M.boss, part, o); list5(x + Math.sin(a + .39) * R * .93, y - .06 - .03 * (i % 2), z + Math.cos(a + .39) * R * .93, V(Math.sin(a + .39), -.5, Math.cos(a + .39)).normalize(), i, R * .3, M.boss, part, o); }
    cyl(x, y - .135, y - .128, z, R * .26, R * .26, M.metal, part, Object.assign({ solid: false, n: 10 }, o)); list5(x, y - .135, z, dn, .4, R * .24, M.boss, part, o); }
  const oculus = x => ({ big: circle(x, 6.15, .8), small: circle(x, 6.15, .48), inner: circle(x, 6.15, .7), part: 'kruh' });
  const slit = x => ({ big: arch(x, 9.1, 10.75, 11.07, .6), small: arch(x, 9.3, 10.62, 10.8, .3), inner: arch(x, 9.1, 10.75, 11.07, .6), part: 'okno' });

  /* --- loď: podélné zdi --- */
  const t = hx - P.a, NW = frame(hx, 0, -1, 0), SE = frame(-hx, 0, 1, 0);
  // v rámu NW je místní X = +z, v rámu SE je X = -z
  for (const [f, s, seen] of [[NW, 1, [0, 1, 2]], [SE, -1, [1, 2]]]) {
    const lancet = x => ({ big: arch(x, 2.75, 5.35, 6.45, 1.15), small: arch(x, 3.0, 5.25, 6.05, .62), inner: arch(x, 2.75, 5.35, 6.45, 1.15), part: 'okno1300' }), n14 = 14;
    const dv = { big: arch(bays[0], 0, 2.1, 2.95, 1.7), small: arch(bays[0], 0, 2.1, 2.95, 1.7), inner: arch(bays[0], 0, 2.1, 2.95, 1.7), part: 'mariansky', pruchod: 1 };
    const byt = x => ({ big: arch(x, 4.05, 5.35, 5.52, .95), small: arch(x, 4.05, 5.35, 5.52, .85), inner: arch(x, 3.78, 5.5, 5.85, 1.35), part: 'oknobyt' }), dole = x => ({ big: arch(x, 1.15, 2.1, 2.22, .8), small: arch(x, 1.15, 2.1, 2.22, .72), inner: arch(x, .95, 2.15, 2.4, 1.1), part: 'oknobyt' });
    const W = (h, v, cr, got) => wall(f, rect(-hz + .02, hz - .02, 0, P.floor2), h, t, M.pink, 'lod', { v, cream: cr, got });
    W(seen.map(i => oculus(s * bays[i])), s > 0 ? 'kruhySZ' : 'kruhy', M.sedy); if (s > 0) W([...seen.slice(1).map(i => oculus(bays[i])), oculus(bays[0]), dv], 'kruhySZm', M.lime);
    W(seen.flatMap(i => [byt(s * bays[i]), dole(s * bays[i])]), 'okna1850', M.lime);
    W(seen.map(i => lancet(s * bays[i])), s > 0 ? 'lancetySZ' : 'lancety', M.lime, 1); if (s > 0) W([lancet(bays[1]), lancet(bays[2]), dv], 'lancetySZm', M.lime, 1);
    seen.forEach(i => tracery(f, s * bays[i], 3.0, 5.25, 6.05, .62, .4, .36, 'okno1300', s > 0 && i === 0 ? 'lancetySZ' : 'lancety'));
    wall(f, rect(-hz + .02, hz - .02, P.floor2, 12.15), bays.map(z => slit(s * z)), t, M.pink, 'patro', { cream: M.lime });
    seen.forEach(i => put(extr(circle(s * bays[i], 6.15, 1.0), [circle(s * bays[i], 6.15, .8)], .07, -.05), M.ring, 'kruh', { m: f, solid: true, v: 'kruhy' }));
    box(f, -hz, hz, P.floor2 - .08, P.floor2 + .06, -.09, .05, M.grey, 'rimsa');
    box(f, -hz + .3, hz - .3, 11.78, 12.15, -.16, .05, M.pink, 'rimsa');
    box(f, -hz + .3, hz - .3, 12.0, 12.2, -.3, .05, M.pink, 'rimsa');
    if (s < 0) box(f, -hz, hz, 0, .32, -.1, .05, M.plinth, 'sokl'); else { box(f, -hz, bays[0] - .86, 0, .32, -.1, .05, M.plinth, 'sokl'); box(f, bays[0] + .86, hz, 0, .32, -.1, .05, M.plinth, 'sokl'); box(f, bays[0] - .86, bays[0] + .86, 0, .32, -.1, .05, M.plinth, 'sokl', { v: 'soklSZ' }); }
  }
  // zazděný obdélný otvor na SZ straně
  { const x = bays[0]; put(extr(rect(x - .36, x + .36, 2.95, 5.3), [], .02, -.012), M.zazd, 'zazdeny', { m: NW, v: 'kruhySZ' }); for (const q of [-.4, .36]) box(NW, x + q, x + q + .04, 2.95, 5.2, -.03, .02, M.ring, 'zazdeny', { v: 'kruhySZ', solid: false }); box(NW, x - .46, x + .46, 2.83, 2.95, -.1, .02, M.grey, 'zazdeny', { v: 'kruhySZ' }); }

  /* --- štítové zdi --- */
  const SW = frame(0, -hz, 0, 1), NE = frame(0, hz, 0, -1), px = -.34, PS = .84;
  const body = [[-hx, 0], [hx, 0], [hx, 12.2], [-hx, 12.2]].map(p => new T.Vector2(...p));
  const bodyIn = body.map(p => new T.Vector2(p.x * .98, p.y));
  const gable = [[-hx, 12.2], [hx, 12.2], [0, P.apex]].map(p => new T.Vector2(...p));
  const doorHole = arch(px, 0, 2.35 * PS, 3.68 * PS, 1.5 * PS);
  put(extr(body, [doorHole], .6), M.pink, 'pruceli', { m: SW, solid: true });
  const nika = rect(.92, 2.08, 0, 7.15); put(extr(bodyIn, [doorHole, nika], P.tSW - .6, .6), M.sedy, 'pruceli', { m: SW, solid: true });
  { const l = [], nn = 14, at = (i, y) => { const a = i / nn * Math.PI; return V(1.5 + Math.cos(a) * .58, y, -hz + P.tSW - .005 - Math.sin(a) * .45); }; for (let i = 0; i < nn; i++) l.push(...quad(at(i, 0), at(i, 7.15), at(i + 1, 7.15), at(i + 1, 0))); for (let i = 1; i < nn - 1; i++) l.push(at(0, 7.14), at(i, 7.14), at(i + 1, 7.14)); const g = tri(l); if (g.attributes.normal.getZ(6 * 7) < 0) flip(g); put(g, M.sedy, 'nika', { v: 'vez' });
    for (const [y, a] of [[.35, .5], [.53, .95], [.71, 1.4], [2.1, .4], [2.28, .85], [4.4, 1.9], [4.58, 2.3]]) { const g2 = new T.CylinderGeometry(.5, .5, .16, 5, 1, false, Math.PI / 2 + a, .42); g2.scale(1, 1, .8); g2.translate(1.5, y, -hz + P.tSW - .03); put(g2, M.corbel, 'nika', { v: 'pahyly' }); } }
  { const ok = (w, y0, y1) => [[-w, y0], [w, y0], [w, y1], [-w, y1]].map(p => new T.Vector2(...p)); // malé obdélníkové okénko ve štítu (fotografie dnešního stavu)
    put(extr(gable, [ok(.14, 15.4, 15.9)], .5), M.pink, 'stit', { m: SW, solid: true });
    put(extr(ok(.24, 15.3, 16.0), [ok(.14, 15.4, 15.9)], .06, -.03), M.ring, 'stit', { m: SW, solid: true });
    put(new T.ShapeGeometry(new T.Shape(ok(.15, 15.39, 15.91))), M.metal, 'stit', { m: frame(0, -hz + .3, 0, 1), flip: true }); }
  const tri0 = arch(0, 0, 3.84, 6.1, 3.35, 20);
  put(extr(body, [tri0], P.tNE / 2), M.pink, 'lod', { m: NE, solid: true });
  put(extr(bodyIn, [tri0], P.tNE / 2, P.tNE / 2), M.lime, 'oblouk', { m: NE, solid: true });
  put(extr(gable, [], .5), M.pink, 'stit', { m: NE, solid: true });
  put(extr(tri0, [], .385, .015), M.pink, 'zazdivka', { m: NE, v: 'zazdivka', solid: true }); put(extr(tri0, [], .02, .4), M.cream, 'zazdivka', { m: NE, v: 'zazdivka' });
  // zvlněné ostění vítězného oblouku; profil pokračuje až do soklu
  { const base = arch(0, 0, 3.84, 6.1, 3.35, 20).map(p => V(p.x, p.y, hz - P.tNE / 2)), path = [...base.slice(1), base[0]].filter((p, i, a) => !i || p.distanceTo(a[i - 1]) > 1e-4);
    const wave = e => Array.from({ length: 45 }, (_, i) => { const z = (i / 44 - .5) * 2, d = .2 * (1 - Math.pow(Math.abs(z), 2.6)) + .034 * Math.cos(z * Math.PI * 3.5) - .034 * Math.cos(Math.PI * 3.5); return [z * (.5 + e), d + e - .01]; });
    const up = path.map(p => p.y < .55 ? V(p.x, .55, p.z) : p); put(sweep(up, V(0, 0, 1), wave(.015), true), M.ribS, 'oblouk', { v: 'bily' });
    const foto = g => { const q = g.attributes.position, uv = new Float32Array(q.count * 2); for (let i = 0; i < q.count; i++) { uv[2 * i] = (2.525 - q.getX(i)) / 5.05; uv[2 * i + 1] = (q.getY(i) - 1.62) / 5.68; } g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g; };
    put(foto(sweep(up, V(0, 0, 1), wave(.015), true)), M.oblF, 'oblouk', { v: 'rokoko', uv: true });
    const pl = extr(rect(-2.52, 2.52, 0, 7.3), [tri0], .012).toNonIndexed(); pl.applyMatrix4(new T.Matrix4().makeRotationY(Math.PI).setPosition(0, 0, zi1 + .004)); put(foto(pl), M.oblF, 'oblouk', { v: 'rokoko', uv: true });
    for (const s of [1, -1]) { const w = wave(.05), l = []; const at = (q, y) => V(s * (1.675 - q[1]), y, hz - P.tNE / 2 + q[0]); for (let i = 0; i < 44; i++) l.push(...quad(at(w[i], 0), at(w[i + 1], 0), at(w[i + 1], .56), at(w[i], .56)), at(w[i], .56), at(w[i + 1], .56), V(s * 1.7, .56, hz - P.tNE / 2)); const g = tri(l); if (g.attributes.normal.getX(22 * 9) * s > 0) flip(g); put(g, M.corbel, 'oblouk'); } }
  for (const z of [-hz - .02, hz + .02]) { const s = Math.sign(z), y = P.apex + .12;
    for (const k of [-1, 1]) bar(V(k * (hx + .12), 12.15, z - s * .2), V(0, y, z - s * .2), .6, .16, M.grey, 'stit');
    box(ID, -hx, hx, 12.18, 12.36, Math.min(z, z + s * .14), Math.max(z, z + s * .14), M.grey, 'rimsa');
    box(ID, -.14, .14, P.apex - .05, P.apex + .5, z - s * .2 - .15, z - s * .2 + .15, M.grey, 'stit', { solid: false }); }
  box(SW, -hx, hx, P.floor2 - .08, P.floor2 + .06, -.09, .05, M.grey, 'rimsa');
  box(SW, -hx, px - .8, 0, .32, -.1, .05, M.plinth, 'sokl'); box(SW, px + .8, hx, 0, .32, -.1, .05, M.plinth, 'sokl', { v: 'gotika' }); for (const s of [1, -1]) box(NE, s > 0 ? 1.7 : -hx, s > 0 ? hx : -1.7, 0, .32, -.1, .05, M.plinth, 'sokl');

  /* --- portál --- */
  const i0 = items.length;
  const A = (w, yt, ys = 2.45) => arch(px, 0, ys, yt, w, 18);
  put(extr(A(1.95, 3.98), [A(1.62, 3.76)], .16, -.06), M.portal, 'portal', { m: SW, solid: true });
  put(extr(A(1.66, 3.79), [A(1.4, 3.58)], .36, -.03), M.portalDeep, 'portal', { m: SW, solid: true });
  put(extr(A(1.5, 3.66), [A(1.04, 3.3)], .31, .32), M.portal, 'portal', { m: SW, solid: true });
  put(extr(arch(px, 2.58, 2.6, 3.34, 1.1, 16), [], .16, .4), M.portal, 'portal', { m: SW, solid: true });
  for (let i = 0; i < 34; i++) { const y = 2.66 + rnd() * .56, lim = .42 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 2.6) / .72, 1.6))), x = px + (rnd() * 2 - 1) * lim, r = .075 + rnd() * .03, a0 = rnd() * 6;
    const st = Array.from({ length: 10 }, (_, k) => new T.Vector2(x + Math.cos(a0 + k * .628) * (k % 2 ? r * .45 : r), y + Math.sin(a0 + k * .628) * (k % 2 ? r * .45 : r))); put(extr(st, [], .04 + rnd() * .03, .34), M.portal, 'portal', { m: SW }); }
  for (const s of [-1, 1]) { const x = px + s * .63, z = -hz + .14;
    cyl(x, .5, 2.3, z, .055, .055, M.portal, 'portal'); cyl(x, 2.3, 2.5, z, .06, .12, M.portal, 'portal'); cyl(x, 2.29, 2.33, z, .075, .075, M.portal, 'portal');
    for (let k = 0; k < 8; k++) { const g = new T.SphereGeometry(.035, 6, 5); g.translate(x + Math.cos(k * .785) * .1, 2.42, z + Math.sin(k * .785) * .1); put(g, M.portal, 'portal'); }
    box(ID, x - .13, x + .13, 2.5, 2.57, z - .12, z + .2, M.portal, 'portal'); box(ID, x - .12, x + .12, .12, .5, z - .12, z + .2, M.portal, 'portal');
    const f = new T.SphereGeometry(.09, 8, 6); f.scale(.9, 1.35, 1); f.translate(px + s * .47, 2.47, -hz + .38); put(f, M.portalDeep, 'portal'); }
  box(ID, px - .52, px + .52, .02, 2.6, -hz + .5, -hz + .58, M.dvereD, 'dvereP');
  // dřevěné prkenné dveře se třemi svlaky a klikou (fotografie portálu)
  for (const y of [.62, 1.3, 1.98]) box(ID, px - .5, px + .5, y, y + .09, -hz + .44, -hz + .5, M.dvereL, 'dvereP', { solid: false });
  for (let i = 1; i < 6; i++) box(ID, px - .52 + i * .173 - .004, px - .52 + i * .173 + .004, .02, 2.56, -hz + .497, -hz + .5, M.metal, 'dvereP', { solid: false });
  box(ID, px + .34, px + .42, 1.12, 1.17, -hz + .43, -hz + .49, M.metal, 'dvereP', { solid: false });
  box(ID, px - .75, px + .75, -.02, .1, -hz - .35, -hz + .5, M.portalDeep, 'portal');

  items.slice(i0).forEach(it => it.g.applyMatrix4(new T.Matrix4().makeScale(PS, PS, 1).setPosition(px * (1 - PS), 0, 0)));

  /* --- sluneční hodiny (dnešní stav) --- */
  const i1 = items.length;
  const dial = (w1, w2, y1, y2, y3) => { const o = [[-w1, y1], [-w2, y2]]; for (let i = 1; i < 18; i++) { const k = i / 18 * 2 - 1; o.push([w2 * k, y3 + (y2 - y3) * k * k]); } o.push([w2, y2], [w1, y1]); return o.map(p => new T.Vector2(...p)); };
  put(extr(dial(1.2, 1.72, 14.85, 14.2, 13.35), [], .04, -.04), M.dialW, 'hodiny', { m: SW, solid: true });
  put(extr(dial(1.2, 1.5, 14.85, 14.32, 13.58), [], .03, -.06), M.dialY, 'hodiny', { m: SW, solid: true });
  for (let i = -5; i <= 5; i++) { const an = i * .235, L = .62 + Math.abs(i) * .14; bar(V(Math.sin(an) * .22, 14.85 - Math.cos(an) * .18, -hz - .065), V(Math.sin(an) * (L + .2), 14.85 - Math.cos(an) * (L + .1), -hz - .065), .016, .016, M.line, 'hodiny'); }
  bar(V(0, 14.85, -hz - .05), V(-.16, 14.3, -hz - .62), .03, .03, M.metal, 'hodiny');

  items.slice(i1).forEach(it => { it.v = 'dnes'; it.g.applyMatrix4(new T.Matrix4().makeScale(.86, .86, 1).setPosition(0, P.eave * .14, 0)); });

  /* --- opěráky --- */
  function buttress(x, z, dx, dz, w, p1, v) { const f = frame(x, z, dx, dz), h = w / 2, p2 = p1 - .14, o = { v };
    box(f, -h - .07, h + .07, 0, .38, -.3, p1 + .1, M.plinth, 'operak', o); box(f, -h, h, .38, P.floor2 - .1, -.3, p1, M.stone, 'operak', o);
    box(f, -h - .04, h + .04, P.floor2 - .1, P.floor2 + .05, -.3, p1 + .05, M.grey, 'operak', o);
    const sl = [[-.3, P.floor2 + .05], [p1, P.floor2 + .05], [p2, P.floor2 + .55], [-.3, P.floor2 + .55]].map(p => new T.Vector2(...p));
    const g = extr(sl, [], w, -h); g.applyMatrix4(new T.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0))); put(g, M.grey, 'operak', { m: f, solid: true, v });
    box(f, -h + .04, h - .04, P.floor2 + .5, 13.1, -.3, p2, M.stone, 'operak', o);
    put(extr([[-h - .03, 13.1], [h + .03, 13.1], [0, 13.55]].map(p => new T.Vector2(...p)), [], p2 + .38, -.33), M.grey, 'operak', { m: f, solid: true, v }); }
  for (const s of [1, -1]) { buttress(s * hx, zi0 + bay, s, 0, P.bW, P.bP); buttress(s * hx, zi0 + 2 * bay, s, 0, P.bW, P.bP); for (const k of [1, -1]) buttress(s * (hx - .07), k * (hz - .07), s, k, P.cW, P.cP); }

  /* --- klenby --- */
  const Hg = 3.1, cc = (Hg * Hg - P.a * P.a) / (2 * P.a), RR = P.a + cc, g1 = u => Math.sqrt(Math.max(0, RR * RR - Math.pow(Math.abs(u) * P.a + cc, 2))) / Hg;
  function vault(ys, H, top, part, web, ribM, v, paint, first, ribV) {
    const nx = 40, nz = 40, same = (i, j) => (i < nx / 2) === ((j % nz) < nz / 2), pos = [], idx = [], Nz = nz * 3, hgt = [];
    for (let j = 0; j <= Nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, w = ((j % nz) / nz) * 2 - 1, ww = j === Nz ? 1 : w; const y = ys + H * Math.max(g1(u), g1(ww)); hgt.push(y); pos.push(u * P.a, y, zi0 + j / nz * bay); }
    for (let j = 0; j < Nz; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i; const a = q, b = q + 1, c = q + nx + 2, d = q + nx + 1; same(i, j) ? idx.push(a, b, c, a, c, d) : idx.push(a, b, d, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    if (paint) g.setAttribute('uv', new T.Float32BufferAttribute(Array.from({ length: (Nz + 1) * (nx + 1) }, (_, q) => [(q % (nx + 1)) / nx, 1 - ((q / (nx + 1)) | 0) / Nz]).flat(), 2));
    put(g, web, part, { v, uv: !!paint, flip: g.attributes.normal.getY((nx + 1) * (nz / 2) + nx / 2) > 0 });
    // uzavřené těleso zásypu (jen pro řez)
    const l = [], at = (i, j) => V(pos[3 * (j * (nx + 1) + i)], pos[3 * (j * (nx + 1) + i) + 1] + .015, pos[3 * (j * (nx + 1) + i) + 2]), up = v => V(v.x, top, v.z);
    for (let j = 0; j < Nz; j++) for (let i = 0; i < nx; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); l.push(...(same(i, j) ? quad(a, b, c, d) : quad(b, c, d, a)), ...quad(up(d), up(c), up(b), up(a))); }
    for (let i = 0; i < nx; i++) { let a = at(i, 0), b = at(i + 1, 0); l.push(...quad(up(a), up(b), b, a)); a = at(i, Nz); b = at(i + 1, Nz); l.push(...quad(a, b, up(b), up(a))); }
    for (let j = 0; j < Nz; j++) { let a = at(0, j), b = at(0, j + 1); l.push(...quad(a, b, up(b), up(a))); a = at(nx, j); b = at(nx, j + 1); l.push(...quad(up(a), up(b), b, a)); }
    if (first) put(tri(l), M.cream, part === 'klenba1' ? 'zasyp' : part, { solid: true });
    const N = 24, U = i => Math.sin((i / N * 2 - 1) * Math.PI / 2), Y = u => ys + H * g1(u) + .02;
    for (let b = 0; b < 3; b++) { for (const s of [1, -1]) put(sweep(Array.from({ length: N + 1 }, (_, i) => V(U(i) * P.a, Y(U(i)), bays[b] + s * U(i) * bay / 2)), V(-s * bay / 2, 0, P.a).normalize(), PEAR, true), ribM, 'zebra', { v: ribV || v });
      if (first) svornik(0, ys + H - .09, bays[b], .23, 'svornik'); }
    for (const b of part === 'klenba1' ? [1] : [1, 2]) put(sweep(Array.from({ length: N + 1 }, (_, i) => V(U(i) * P.a, Y(U(i)), zi0 + b * bay)), V(0, 0, 1), PEAR.map(q => [q[0] * 1.15, q[1] * 1.1]), true), ribM, 'zebra', { v: ribV || v });
  }
  const ys1 = P.crown1 - 3.1, ys2 = P.floor2 + .42;
  vault(ys1, 3.1, P.floor2 - .02, 'klenba1', M.fresco, M.rib, 'freskaStara', true, true, 'rokoko'); vault(ys1, 3.1, P.floor2 - .02, 'klenba1', M.frescoN, M.rib, 'freskaNova', true, false, 'nic'); vault(ys1, 3.1, P.floor2 - .02, 'klenba1', M.lime, M.ribS, 'gotika'); vault(ys2, P.crown2 - ys2, 12.2, 'klenba2', M.lime, M.ribS, 'vse', false, true);
  for (const s of [1, -1]) for (let b = 0; b <= 3; b++) { const z = zi0 + b * bay + (b === 0 ? .13 : b === 3 ? -.13 : 0), x = s * (P.a - .1);
    if (b === 3) konzola(x, z, ys1 + .02); else { konzola(x, z, ys1 + .02, { v: 'stare' }, 'konzolaS'); pahyl(x, z, ys1, { v: 'pahyly' }); }
    cyl(x, P.floor2, P.floor2 + .3, z, .24, .22, M.portal, 'konzola', { n: 8 }); cyl(x, P.floor2 + .3, ys2 + .05, z, .17, .13, M.ribS, 'konzola', { n: 8 }); }
  box(ID, -P.a, P.a, -.1, .03, zi0, hz, M.brick, 'podlaha', { v: 'cihly' }); box(ID, -P.a, P.a, -.1, .03, zi0, hz, M.klas, 'podlaha', { v: 'dnes' }); box(ID, -P.a, P.a, P.floor2 - .03, P.floor2 + .02, zi0, zi1, M.brick, 'podlaha');

  box(ID, px - .66, px + .66, -.1, .03, -hz + .1, zi0 + .02, M.grey, 'podlaha'); box(ID, .9, 2.1, -.1, .028, zi0 - .5, zi0 + .02, M.brick, 'podlaha');

  /* --- střecha lodi --- */
  const k = (P.apex - P.eave) / hx, z0 = -hz + .42, z1 = hz - .42;
  for (const s of [1, -1]) { const top = V(0, P.apex - .2, 0), x = s * (hx - .14), y = P.apex - .2 - k * (hx - .14), L = Math.hypot(hx - .14, k * (hx - .14));
    const th = .16, n = V(s * k, 1, 0).normalize().multiplyScalar(-th), p = (X, Yy, z) => V(X, Yy, z), a = p(x, y, z0), b = p(x, y, z1), c = p(0, top.y, z1), d = p(0, top.y, z0), lo = v => v.clone().add(n);
    const g = tri(s > 0 ? quad(a, d, c, b) : quad(a, b, c, d)); const q = s > 0 ? [[0, 0], [0, L], [z1 - z0, L], [0, 0], [z1 - z0, L], [z1 - z0, 0]] : [[0, 0], [z1 - z0, 0], [z1 - z0, L], [0, 0], [z1 - z0, L], [0, L]];
    g.setAttribute('uv', new T.Float32BufferAttribute(q.flat(), 2)); put(g, M.roof, 'strecha', { uv: true });
    const [A1, B1, C1, D1] = [a, b, c, d].map(lo), e = .01, dn = v => v.clone().add(V(0, -e, 0)); const [a2, b2, c2, d2] = [a, b, c, d].map(dn);
    put(tri([...quad(a2, b2, c2, d2), ...quad(D1, C1, B1, A1), ...quad(a2, A1, B1, b2), ...quad(b2, B1, C1, c2), ...quad(c2, C1, D1, d2), ...quad(d2, D1, A1, a2)]), M.wood, 'strecha', { solid: true });
    const cp = [V(s * (hx - .32), y + .28, 0), V(s * (hx + .42), 12.18, 0)]; const at = (v, z) => V(v.x, v.y, z);
    for (const [vv, mm] of [['dnes', M.copper], ['gotika', M.roof]]) put(tri(s > 0 ? quad(at(cp[1], z0), at(cp[0], z0), at(cp[0], z1), at(cp[1], z1)) : quad(at(cp[1], z1), at(cp[0], z1), at(cp[0], z0), at(cp[1], z0))), mm, 'strecha', { v: vv });
    tube([V(s * (hx + .46), 12.16, z0), V(s * (hx + .46), 12.15, 0), V(s * (hx + .46), 12.16, z1)], .07, M.metal, 'strecha', { v: 'dnes' });
    const dz = hz - .62; tube([V(s * (hx + .46), 12.1, dz), V(s * (hx + .2), 11.7, dz), V(s * (hx + .12), 11.2, dz), V(s * (hx + .12), 5, dz), V(s * (hx + .12), .3, dz)], .055, M.metal, 'strecha', { v: 'dnes' }); }
  bar(V(0, P.apex - .16, z0), V(0, P.apex - .16, z1), .26, .14, M.roof, 'strecha');
  { const x = -2.3, y = P.apex - .2 - k * 2.3; // malý pultový vikýř na jihovýchodní straně (fotografie dnešního stavu)
    put(new T.BoxGeometry(1.3, 1.05, 1.0), M.metal, 'strecha', { m: new T.Matrix4().makeTranslation(x + .62, y + .2, .6), v: 'dnes' });
    put(new T.BoxGeometry(.05, .42, .62), M.glass, 'strecha', { m: new T.Matrix4().makeTranslation(x - .05, y + .32, .6), v: 'dnes' });
    put(new T.BoxGeometry(1.6, .08, 1.2), M.roof, 'strecha', { m: new T.Matrix4().makeRotationZ(-.18).setPosition(x + .6, y + .78, .6), v: 'dnes' }); }
  { const x = 2.3, y = P.apex - .2 - k * 2.3, z = -hz + 3.2; // druhý vikýř na severozápadní straně u západního štítu (fotografie od západu)
    put(new T.BoxGeometry(1.3, 1.05, 1.0), M.metal, 'strecha', { m: new T.Matrix4().makeTranslation(x - .62, y + .2, z), v: 'dnes' });
    put(new T.BoxGeometry(.05, .42, .62), M.glass, 'strecha', { m: new T.Matrix4().makeTranslation(x + .05, y + .32, z), v: 'dnes' });
    put(new T.BoxGeometry(1.6, .08, 1.2), M.roof, 'strecha', { m: new T.Matrix4().makeRotationZ(.18).setPosition(x - .6, y + .78, z), v: 'dnes' }); }
  cyl(0, P.apex + .4, P.apex + 1.7, hz - .2, .025, .02, M.metal, 'stit', { solid: false, v: 'dnes' });
  put(tri([V(0, P.apex + 1.65, hz - .2), V(0, P.apex + 1.25, hz - .2), V(.1, P.apex + 1.5, hz + .45)]), M.flag, 'stit', { v: 'dnes' });

  /* --- schodišťová věžička (počátek 17. století) --- */
  const i2 = items.length;
  const tx = 2.15, tz = -hz - .92, ro = 1.5, ri = 1.05, tTop = 11.75;
  { const ringPts = [[ri, 0], [ro, 0], [ro, tTop], [ri, tTop], [ri, 0]].map(p => new T.Vector2(...p)); const g = new T.LatheGeometry(ringPts, 64).toNonIndexed(); g.computeVertexNormals();
    // hladké normály pláště
    const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { if (Math.abs(n.getY(i)) < .5) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), s = x * n.getX(i) + z * n.getZ(i) > 0 ? 1 : -1; n.setXYZ(i, s * x / r, 0, s * z / r); } }
    for (let i = 0; i < p.count; i += 3) { const an = [0, 1, 2].map(q => Math.atan2(p.getX(i + q), p.getZ(i + q))), mx = Math.max(...an); for (let q = 0; q < 3; q++) { let v = an[q]; if (mx - v > 3) v += 2 * Math.PI; uv[2 * (i + q)] = v * ro; uv[2 * (i + q) + 1] = p.getY(i + q); } }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.translate(tx, 0, tz); put(g, M.pink, 'vez', { solid: true, uv: true }); }
  cyl(tx, 0, .34, tz, ro + .09, ro + .05, M.plinth, 'vez', { n: 48, solid: false }); cyl(tx, tTop - .22, tTop, tz, ro + .02, ro + .2, M.pink, 'vez', { n: 48, solid: false });
  { const g = new T.ConeGeometry(ro + .3, 1.2, 48); g.translate(tx, tTop + .6, tz); put(g, M.shingle, 'vez'); } // nízká kuželová šindelová stříška (fotografie od západu)
  cyl(tx, tTop + 1.1, tTop + 1.45, tz, .07, .05, M.metal, 'vez', { solid: false, n: 10 }); { const g = new T.SphereGeometry(.09, 10, 8); g.translate(tx, tTop + 1.5, tz); put(g, M.metal, 'vez'); } cyl(tx, tTop + 1.55, tTop + 1.85, tz, .04, .005, M.metal, 'vez', { solid: false, n: 8 });
  for (const [an, y, b] of [[-.12, 9.9, 1], [-.12, 6.6, 1], [.75, 3.2, 0]]) { const dx = Math.sin(an), dz = -Math.cos(an), f = frame(tx + dx * ro, tz + dz * ro, -dx, -dz);
    if (b) { const c = new T.CylinderGeometry(ro + .012, ro + .012, .95, 14, 1, true, Math.PI - an - .27, .54); c.translate(tx, y + .02, tz); put(c, M.ring, 'vez'); } put(extr(arch(0, y - .28, y + .18, y + .3, .22, 6), [], .05, -.024), M.metal, 'vez', { m: f }); }
  { const an = -1.25, pas = (w, y0, y1, d, mat) => { const c = new T.CylinderGeometry(ro + d, ro + d, y1 - y0, 14, 1, true, Math.PI - an - w / 2, w); c.translate(tx, (y0 + y1) / 2, tz); put(c, mat, 'vez'); }; pas(.6, .34, 2.08, .03, M.portal); pas(.46, .34, 1.98, .045, M.dvere); box(frame(tx + Math.sin(an) * ro, tz - Math.cos(an) * ro, -Math.sin(an), Math.cos(an)), -.5, .5, 0, .33, -.32, .1, M.grey, 'vez', { solid: false }); }
  cyl(tx, 0, tTop - .4, tz, .13, .13, M.portal, 'vez'); for (let i = 0; i < 62; i++) { const a0 = i * .36, g = new T.CylinderGeometry(ri + .02, ri + .02, .17, 6, 1, false, a0, .4); g.translate(tx, .12 + i * .178, tz); put(g, M.portal, 'vez'); }

  items.slice(i2).forEach(it => { it.v = 'dnes'; });
  /* --- původní šnekové schodiště v jihozápadním koutě (schéma podle půdorysu) --- */
  { const v = 'gotika', sx = 1.5, sz = -hz + 1.02, R0 = .75, g = new T.LatheGeometry([[R0, 0], [.95, 0], [.95, 8.02], [R0, 8.02], [R0, 0]].map(q => new T.Vector2(...q)), 40); g.translate(sx, 0, sz); put(g, M.cream, 'snek', { v, solid: true });
    { const an = -2.5, dx = Math.sin(an), dz = -Math.cos(an), f = frame(sx + dx * .95, sz + dz * .95, -dx, -dz); put(extr(arch(0, 0, 1.6, 1.95, .62, 10), [], .03, -.02), M.paint, 'snek', { m: f, v }); put(extr(arch(0, 0, 1.64, 2.06, .8, 10), [arch(0, 0, 1.6, 1.95, .62, 10)], .08, -.05), M.portal, 'snek', { m: f, v }); for (const y of [3.4, 5.6]) box(f, -.05, .05, y, y + .6, -.01, .02, M.metal, 'snek', { v, solid: false }); }
    cyl(sx, 0, 8.0, sz, .09, .09, M.portal, 'snek', { v }); { const d = new T.CircleGeometry(R0, 32); d.rotateX(-Math.PI / 2); d.translate(sx, 8.032, sz); put(d, M.metal, 'snek', { v }); const l = [], n = 22, at = (i, q, y) => { const a = -1.15 + i / n * 4.35; return V(sx + Math.cos(a) * q, y, sz + Math.sin(a) * q); }; for (let i = 0; i < n; i++) { const y0 = 8.0, y1 = 8.95; l.push(...quad(at(i, .95, y0), at(i, .95, y1), at(i + 1, .95, y1), at(i + 1, .95, y0)), ...quad(at(i, .82, y0), at(i + 1, .82, y0), at(i + 1, .82, y1), at(i, .82, y1)), ...quad(at(i, .95, y1), at(i, .82, y1), at(i + 1, .82, y1), at(i + 1, .95, y1))); } for (const i of [0, n]) { const w = quad(at(i, .95, 8), at(i, .82, 8), at(i, .82, 8.95), at(i, .95, 8.95)); l.push(...(i ? w : [w[0], w[2], w[1], w[3], w[5], w[4]])); } put(tri(l), M.lime, 'snek', { v }); } for (let i = 0; i < 43; i++) { const q = new T.CylinderGeometry(R0 + .02, R0 + .02, .17, 6, 1, false, i * .42, .46); q.translate(sx, .12 + i * .186, sz); put(q, M.portal, 'snek', { v }); } }

  /* --- dnešní východní přístavek --- */
  { const v = 'dnes', hw = P.annexW / 2, d = P.annexD, t2 = .6, o = { v, d1: .12, d3: .34 }, E = frame(0, hz + d, 0, -1);
    const win = { big: rect(-.56, .56, 4.35, 6.25), small: rect(-.56, .56, 4.35, 6.25), inner: rect(-.85, .85, 4.1, 6.4), part: 'okno2' };
    wall(E, rect(-hw, hw, 0, P.annexEave), [win], t2, M.pink, 'zaver', o);
    put(extr(rect(-.68, .68, 4.22, 6.37), [rect(-.54, .54, 4.36, 6.23)], .16, -.03), M.ring, 'okno2', { m: E, solid: true, v }); box(E, -.07, .07, 4.35, 6.25, -.02, .3, M.ring, 'okno2', { v });
    for (const s of [1, -1]) { const f = frame(s * hw, hz + d / 2, -s, 0); wall(f, rect(-d / 2, d / 2 - .0, 0, P.annexEave), [], t2, M.pink, 'zaver', o); box(f, -d / 2 - .08, d / 2 + .08, 0, 2.85, -.08, .05, M.pink, 'zaver', { v }); box(f, -d / 2 - .1, d / 2 + .1, 2.85, 2.97, -.11, .05, M.grey, 'zaver', { v }); box(f, -d / 2 - .1, d / 2 + .1, 0, .3, -.13, .05, M.plinth, 'sokl', { v }); box(f, -d / 2 - .15, d / 2 + .15, 7.9, 8.2, -.16, .05, M.pink, 'zaver', { v }); }
    box(E, -hw - .08, hw + .08, 0, 2.85, -.08, .05, M.pink, 'zaver', { v }); box(E, -hw - .11, hw + .11, 2.85, 2.97, -.11, .05, M.grey, 'zaver', { v }); box(E, -hw - .12, hw + .12, 0, .3, -.13, .05, M.plinth, 'sokl', { v }); box(E, -hw - .16, hw + .16, 7.9, 8.2, -.16, .05, M.pink, 'zaver', { v });
    const ey = 8.12, ex = hw + .3, ez = hz + d + .3, ap = V(0, P.annexApex, hz + .03), c = [V(ex, ey, hz), V(ex, ey, ez), V(-ex, ey, ez), V(-ex, ey, hz)];
    const kn = c.map(q => { const m = q.clone().lerp(ap, .24); m.y -= .2; return m; }), pas = (p, q, P1, Q1, v0) => { const w = q.clone().sub(p).normalize(), L = q.distanceTo(p), a = P1.clone().sub(p).dot(w), b = Q1.clone().sub(p).dot(w), h = P1.clone().sub(p).addScaledVector(w, -a).length(); const g = tri(quad(p, q, Q1, P1)); g.setAttribute('uv', new T.Float32BufferAttribute([0, v0, L, v0, b, v0 + h, 0, v0, b, v0 + h, a, v0 + h], 2)); put(g, M.orange, 'strecha2', { uv: true, v }); return [h, a]; };
    for (const [p, q] of [[1, 0], [2, 1], [3, 2]]) { const [h, a] = pas(c[p], c[q], kn[p], kn[q], 0), P1 = kn[p], Q1 = kn[q], w = Q1.clone().sub(P1), L = w.length(); w.normalize(); const u = ap.clone().sub(P1).dot(w), hh = ap.clone().sub(P1).addScaledVector(w, -u).length(), g = tri([P1, Q1, ap]); g.setAttribute('uv', new T.Float32BufferAttribute([a, h, a + L, h, a + u, h + hh], 2)); put(g, M.orange, 'strecha2', { uv: true, v }); }
    for (const i of [1, 2]) tube([c[i], kn[i], kn[i].clone().lerp(ap, .5), ap], .085, M.orange, 'strecha2', { v });
    for (const [p, q] of [[1, 0], [2, 1], [3, 2]]) { const A0 = c[p], d = c[q].clone().sub(A0), n = Math.round(d.length() / .25); for (let i = 0; i < n; i++) { const g = new T.CylinderGeometry(.07, .07, .1, 8); const o = A0.clone().addScaledVector(d, (i + .5) / n); g.rotateX(Math.PI / 2); if (p !== 2) g.rotateY(Math.PI / 2); g.translate(o.x, o.y + .02, o.z); put(g, M.orange, 'strecha2', { v }); } }
    // kvádrový pruh po zdi zbořeného presbytáře vedle opěráku
    for (const [y0, y1, w] of [[2.97, 3.5, .16], [3.5, 4.1, .11], [4.1, 4.8, .17], [4.8, 5.4, .12], [5.4, 6.2, .16]]) box(ID, -hw - .06 - w, -hw - .02, y0, y1 - .015, hz - .02, hz + .05, M.stone, 'lista', { v });
    box(ID, -hw + .5, hw - .5, 7.75, 7.85, hz, hz + d - .5, M.cream, 'zaver', { v }); for (const x of [-1.8, -.6, .6, 1.8]) box(ID, x - .1, x + .1, 7.5, 7.75, hz, hz + d - .5, M.wood, 'zaver', { v });
    box(ID, -hw + .5, hw - .5, -.1, .03, hz, hz + d - .5, M.klas, 'podlaha', { v });
    put(extr(rect(-hw + .6, hw - .6, 0, 7.8), [tri0], .02, -.03), M.cream, 'zaver', { m: NE, v });
  }
  // kamenná krycí lišta – otisk strmé střechy presbytáře ve štítové zdi
  for (const s of [1, -1]) bar(V(s * (P.annexW / 2 + .32), 8.0, hz + .1), V(0, P.annexApex + .22, hz + .1), .34, .16, M.grey, 'otisk'); box(ID, -.15, .15, P.annexApex + .1, P.annexApex + .5, hz - .02, hz + .28, M.grey, 'otisk');

  /* --- gotický presbytář podle půdorysu (hypotéza) --- */
  { const v = 'gotika', pl = [[2.98, 0], [2.98, 3.89], [1.23, 5.64], [-1.23, 5.64], [-2.98, 3.89], [-2.98, 0]].map(p => [p[0], p[1] + hz]), H = 8.0, t2 = .8, RZ = P.annexApex, zc = hz + 2.66;
    for (let i = 0; i < 5; i++) { const [x0, z0] = pl[i], [x1, z1] = pl[i + 1], mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, L = Math.hypot(x1 - x0, z1 - z0), nx = (z1 - z0) / L, nz = -(x1 - x0) / L, f = frame(mx, mz, -nx, -nz), off = i === 0 ? .885 : i === 4 ? -.885 : 0; // boční okna v ose pole
      const hole = { big: arch(off, 2.5, 5.4, 6.45, 1.0), small: arch(off, 2.75, 5.25, 6.05, .62), inner: arch(off, 2.4, 5.4, 6.45, .95), part: 'okno3' };
      wall(f, rect(-L / 2, L / 2, 0, H), [hole], t2, M.pink, 'presbytar', { v, d1: .35, d3: .33 });
      tracery(f, off, 2.75, 5.25, 6.05, .62, .25, .25, 'okno3');
      box(f, -L / 2 - .05, L / 2 + .05, 0, .5, -.12, .05, M.plinth, 'presbytar', { v }); box(f, -L / 2 - .05, L / 2 + .05, H - .25, H + .05, -.18, .05, M.grey, 'presbytar', { v });
      const ap = i === 0 || i === 4 ? null : V(0, RZ, zc + .3), e = .32, p = V(x0 + (x0 > 0 ? e : -e), H, i === 0 ? hz : z0 + e * .6), q = V(x1 + (x1 > 0 ? e : -e), H, i === 4 ? hz : z1 + e * .6), T1 = V(0, RZ, hz), T2 = V(0, RZ, zc + .3);
      const rf = (l, uv) => { const g = tri(l); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); put(g, M.roof, 'krov', { uv: true, v }); }, S = 6.2;
      if (i === 0) rf(quad(q, p, T1, T2).slice(0), [0, 0, 4, 0, 4, S, 0, 0, 4, S, 1, S]); else if (i === 4) rf(quad(q, p, T2, T1), [0, 0, 4, 0, 3, S, 0, 0, 3, S, 0, S]); else { const w = p.distanceTo(q); rf([q, p, T2], [0, 0, w, 0, w / 2, S]); } }
    const op = (x, z, dx, dz) => { const f = frame(x, z, dx, dz); box(f, -.25, .25, 0, 5.2, -.2, .5, M.stone, 'presbytar', { v }); box(f, -.22, .22, 5.2, 7.2, -.2, .34, M.stone, 'presbytar', { v }); };
    for (const s of [1, -1]) { op(s * 2.98, hz + 1.75, s, 0); op(s * 2.93, hz + 3.87, s * .92, .38); op(s * 1.21, hz + 5.6, s * .38, .92); }
    // klenba po polích: výška = žebra + (1 - žebra) × čelní oblouk, takže nad okny vznikají lunety
    function fan(c, poly, ys, H, top, R, part) { const n = poly.length, A = 12, B = 16, sf = [], so = [], pt = (a, b, u, t, e) => { const m = (t + 1) / 2, x = a[0] + (b[0] - a[0]) * m, z = a[1] + (b[1] - a[1]) * m; return V(c[0] + (x - c[0]) * u, ys + H * (g1(u) + (1 - g1(u)) * g1(t)) + e, hz + c[1] + (z - c[1]) * u); }, hi = p => V(p.x, top, p.z);
      for (let k = 0; k < n; k++) { const a = poly[k], b = poly[(k + 1) % n]; for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const u0 = Math.sin(i / A * Math.PI / 2), u1 = Math.sin((i + 1) / A * Math.PI / 2), t0 = Math.sin((j / B * 2 - 1) * Math.PI / 2), t1 = Math.sin(((j + 1) / B * 2 - 1) * Math.PI / 2), Q = e => [pt(a, b, u0, t0, e), pt(a, b, u1, t0, e), pt(a, b, u1, t1, e), pt(a, b, u0, t1, e)], q = Q(0), w = Q(.015), h = w.map(hi);
          if (i) sf.push(...quad(...q)); else sf.push(q[0], q[1], q[2]); so.push(...(i ? quad(...w) : [w[0], w[1], w[2]]), ...(i ? quad(h[3], h[2], h[1], h[0]) : [h[2], h[1], h[0]])); if (i === A - 1) so.push(...quad(w[1], h[1], h[2], w[2])); }
        const N2 = V(a[1] - c[1], 0, -(a[0] - c[0])).normalize(); put(sweep(Array.from({ length: 15 }, (_, i) => { const u = Math.sin(i / 14 * Math.PI / 2); return V(c[0] + (a[0] - c[0]) * u, ys + H * g1(u) + .02, hz + c[1] + (a[1] - c[1]) * u); }), N2, PEAR.map(q => [q[0] * .9, q[1] * .9])), M.ribS, part, { v }); }
      const g = tri(sf); let sy = 0; for (let i = 0; i < g.attributes.normal.count; i++) sy += g.attributes.normal.getY(i); if (sy > 0) flip(g); put(g, M.lime, part, { v }); put(tri(so), M.cream, part, { v, solid: true }); }
    put(extr(rect(-2.4, 2.4, 0, 7.25), [tri0], .02, -.03), M.lime, 'oblouk', { m: NE, v });
    const ysP = 4.1, HP = 2.85, zt = 2.1, h = 2.18;
    fan([0, 1.05], [[h, 0], [h, zt], [-h, zt], [-h, 0]], ysP, HP, 7.3, .17, 'presklenba'); fan([0, 2.78], [[h, zt], [h, 3.56], [.9, 4.84], [-.9, 4.84], [-h, 3.56], [-h, zt]], ysP, HP, 7.3, .24, 'presklenba');
    put(sweep(Array.from({ length: 25 }, (_, i) => { const u = Math.sin((i / 24 * 2 - 1) * Math.PI / 2); return V(u * h, ysP + HP * g1(u) + .02, hz + zt); }), V(0, 0, 1), PEAR, true), M.ribS, 'presklenba', { v });
    svornik(0, ysP + HP - .08, hz + 1.05, .17, 'presklenba', { v });
    // svorník s Beránkem Božím: terč, beránek a křížová korouhev (zjednodušený reliéf)
    { const y = ysP + HP - .12, z = hz + 2.78, q = { v }, p = 'beranek'; cyl(0, y - .08, y + .12, z, .27, .27, M.boss, p, { v, n: 32, solid: false }); const t = new T.TorusGeometry(.25, .028, 8, 36); t.rotateX(Math.PI / 2); t.translate(0, y - .09, z); put(t, M.boss, p, q);
      const e = (x, zz, a, b, c, rot = 0) => { const g = new T.SphereGeometry(1, 12, 8); g.scale(a, c, b); g.rotateY(rot); g.translate(x, y - .09, z + zz); put(g, M.corbel, p, q); }; e(0, 0, .12, .07, .05); e(-.13, .07, .048, .038, .045, .5); for (const x of [-.08, -.04, .05, .09]) e(x, -.09, .013, .05, .03, x * 2); e(.13, .03, .03, .016, .03);
      const halo = new T.TorusGeometry(.066, .01, 6, 20); halo.rotateX(Math.PI / 2); halo.translate(-.13, y - .1, z + .07); put(halo, M.gold, p, q); bar(V(.03, y - .115, z - .1), V(-.03, y - .115, z + .2), .014, .014, M.corbel, p, q); bar(V(-.06, y - .115, z + .14), V(.02, y - .115, z + .155), .014, .014, M.corbel, p, q); }
    for (const s of [1, -1]) for (const [x, z] of [[h - .09, .12], [h - .09, zt], [h - .1, 3.52], [.86, 4.74]]) konzola(s * x, hz + z, ysP - .03, { v }, 'konzolaP');
    // podokenní římsa, oltářní stupeň a prostá mensa
    { const wl = [[h, 0], [h, 3.56], [.9, 4.84], [-.9, 4.84], [-h, 3.56], [-h, 0]]; for (let i = 0; i < 5; i++) bar(V(wl[i][0], 2.28, hz + wl[i][1]), V(wl[i + 1][0], 2.28, hz + wl[i + 1][1]), .16, .1, M.ribS, 'presbytar', { v });
      const st = (k, y0, y1, zz) => put(extr([[2.2, zz], [2.2, 3.57], [.9, 4.86], [-.9, 4.86], [-2.2, 3.57], [-2.2, zz]].map(q => new T.Vector2(q[0] * k, q[1])), [], y1 - y0), M.grey, 'stupen', { m: new T.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, 1), V(0, -1, 0)).setPosition(0, y1, hz), v, solid: true });
      st(1, .0, .17, 2.45); box(ID, -1.25, 1.25, .17, .32, hz + 2.95, hz + 4.35, M.grey, 'stupen', { v });
      box(ID, -.82, .82, .32, 1.22, hz + 3.5, hz + 4.2, M.ribS, 'mensa', { v }); box(ID, -.95, .95, 1.22, 1.36, hz + 3.4, hz + 4.28, M.ribS, 'mensa', { v }); for (const [x, z] of [[0, 3.84], [-.82, 3.5], [.82, 3.5], [-.82, 4.18], [.82, 4.18]]) { box(ID, x - .05, x + .05, 1.36, 1.364, hz + z - .01, hz + z + .01, M.grey, 'mensa', { v, solid: false }); box(ID, x - .01, x + .01, 1.36, 1.364, hz + z - .05, hz + z + .05, M.grey, 'mensa', { v, solid: false }); } }
    put(extr([[2.25, 0], [2.25, 3.6], [.95, 4.9], [-.95, 4.9], [-2.25, 3.6], [-2.25, 0]].map(p => new T.Vector2(p[0], p[1])), [], .12), M.brick, 'podlaha', { m: new T.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, 1), V(0, -1, 0)).setPosition(0, .03, hz), v, solid: true });
  }

  /* --- mobiliář dnes: Němčická archa, desky s apoštoly, svítidla --- */
  { const z = hz + 1.5, v = 'dnes', o = { v }, plane = (k, w, h, m, part) => { const g = new T.PlaneGeometry(w, h); put(g, M[k], part, { v, uv: true, m }); }, face = (x, y, zz, N) => { const Y = V(0, 1, 0), X = Y.clone().cross(N).normalize(); return new T.Matrix4().makeBasis(X, Y, N).setPosition(x, y, zz); };
    box(ID, -1.5, 1.5, .02, .17, z - 1.15, z + .55, M.wood, 'oltar', o); box(ID, -.82, .82, .17, 1.08, z - .28, z + .4, M.ribS, 'oltar', o); box(ID, -.88, .88, 1.08, 1.14, z - .34, z + .42, M.ribS, 'oltar', o); box(ID, -.97, .97, 1.14, 1.24, z - .42, z + .44, M.ribS, 'oltar', o);
    put(extr([[-.62, 1.24], [.62, 1.24], [.62, 1.28], [.5, 1.36], [.56, 1.46], [.76, 1.55], [.76, 1.6], [-.76, 1.6], [-.76, 1.55], [-.56, 1.46], [-.5, 1.36], [-.62, 1.28]].map(p => new T.Vector2(...p)), [], .26, z + .05), M.paint, 'oltar', o);
    box(ID, -.95, .95, 1.6, 3.1, z + .1, z + .28, M.gold, 'oltar', o); plane('archa', 1.9, 1.5, face(0, 2.35, z + .095, V(0, 0, -1)), 'oltar');
    for (const x of [-.6, -.22, .22, .6]) { cyl(x, 1.24, 1.28, z - .22, .07, .04, M.mosaz, 'oltar', { v, solid: false }); cyl(x, 1.28, 1.44, z - .22, .018, .022, M.mosaz, 'oltar', { v, solid: false }); cyl(x, 1.44, 1.46, z - .22, .045, .05, M.mosaz, 'oltar', { v, solid: false }); cyl(x, 1.46, 1.64, z - .22, .028, .028, M.boss, 'oltar', { v, solid: false }); }
    for (const s of [1, -1]) { const x = s * 1.22, zz = z - .75; cyl(x, .17, .5, zz, .07, .1, M.glass, 'kytice', { v, solid: false }); for (let i = 0; i < 110; i++) { const a = rnd() * 6.28, q = .04 + rnd() * .34, y = .62 + rnd() * .5, g = new T.CircleGeometry(.028 + rnd() * .026, 6); g.rotateX(rnd() * 3); g.rotateY(a); g.translate(x + Math.cos(a) * q * .8, y, zz + Math.sin(a) * q * .7); put(g, i % 4 ? M.list : M.kvet, 'kytice', o); } }
    // deskové obrazy ze souboru Dvanácti apoštolů; jen desky, které jsou na volných fotografiích
    const obraz = (k, s, zz) => { const x = s * (P.a - .03), N = V(-s, 0, 0); box(ID, Math.min(x, x + s * .03), Math.max(x, x + s * .03), 1.6, 2.62, zz - .37, zz + .37, M.wood, 'desky', o); plane(k, .7, .98, face(x - s * .004, 2.11, zz, N), 'desky'); };
    obraz('ondrej', -1, 3.1); obraz('deska2', -1, 1.75); obraz('deska3', -1, .35); obraz('petr', 1, 2.9); obraz('jan', 1, 1.5);
    const lampa = (s, zz) => { const x = s * (P.a - .16); tube([V(s * P.a, 2.1, zz), V(x + s * .02, 1.98, zz), V(x, 2.12, zz), V(x, 2.32, zz)], .014, M.mosaz, 'lampa', o); cyl(x, 2.32, 2.36, zz, .03, .075, M.mosaz, 'lampa', { v, solid: false }); cyl(x, 2.36, 2.46, zz, .02, .02, M.boss, 'lampa', { v, solid: false }); const g = new T.SphereGeometry(.028, 8, 6); g.scale(1, 1.8, 1); g.translate(x, 2.51, zz); put(g, M.plam, 'lampa', o); };
    for (const s of [1, -1]) for (const zz of s > 0 ? [3.65, .75] : [3.85, 1.05]) lampa(s, zz);
    // zlomky starších maleb na stěnách
    const skvrna = (s, y, zz, w, h, mat, n = 11) => { const pts = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, q = .55 + rnd() * .5; return new T.Vector2(Math.cos(a) * w * q, Math.sin(a) * h * q); }); put(new T.ShapeGeometry(new T.Shape(pts)), mat, 'zlomky', { v, m: face(s * (P.a - .006 - rnd() * .006), y, zz, V(-s, 0, 0)) }); };
    skvrna(1, 3.15, 2.3, .16, .42, M.modr); skvrna(1, 2.85, 2.15, .12, .2, M.rumelka); skvrna(1, 3.6, 4.2, .13, .62, M.rumelka); skvrna(1, 3.3, 3.2, .06, .3, M.corbel); skvrna(-1, 3.05, 3.9, .13, .1, M.rumelka);
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const pz = -3.4 + i * 1.12, x0 = s > 0 ? .5 : -2.2, x1 = s > 0 ? 2.2 : -.5; box(ID, x0, x1, .44, .49, pz, pz + .4, M.wood, 'lavice', o); box(ID, x0, x1, .49, .98, pz - .05, pz - .01, M.wood, 'lavice', o); box(ID, x0, x1, .98, 1.02, pz - .08, pz + .03, M.wood, 'lavice', o);
      const bok = extr([[-.1, .03], [.42, .03], [.42, .4], [.46, .5], [.4, .6], [.3, .62], [.12, .72], [.05, .95], [0, 1.06], [-.08, 1.08], [-.12, 1.0]].map(p => new T.Vector2(...p)), [], .06); for (const x of [x0 - .03, x1 - .03]) put(bok.clone(), M.wood, 'lavice', { v, m: new T.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)).setPosition(x + .06, 0, pz) }); } }
  // rokoková kartuše ve špaletách kruhových oken
  for (const s of [1, -1]) for (const i of s > 0 ? [0, 1, 2] : [1, 2]) for (const k of [1, -1]) { const pt = (a, q, d) => V(s * (P.a - .012 + d), 6.15 + Math.sin(a) * q, bays[i] + Math.cos(a) * q), srp = (r0, r1, a0, a1, d, mat) => { const l = []; for (let j = 0; j < 10; j++) { const A = a0 + (a1 - a0) * j / 10, B = a0 + (a1 - a0) * (j + 1) / 10, w = Math.sin(j / 10 * Math.PI), w2 = Math.sin((j + 1) / 10 * Math.PI); l.push(...quad(pt(A, r0, d), pt(B, r0, d), pt(B, r0 + (r1 - r0) * w2, d), pt(A, r0 + (r1 - r0) * w, d))); } const g = tri(l); if (g.attributes.normal.getX(0) * s > 0) flip(g); put(g, mat, 'kartuse', { v: 'rokokoOkna' }); }, c = k > 0 ? 0 : Math.PI;
    srp(.72, .98, c - .62, c + .62, 0, M.rumelka); srp(.7, .78, c - .7, c + .7, -.004, M.rokaj); srp(.82, .9, c - .28, c + .28, -.006, M.mosaz); for (const t of [-.5, .5]) srp(.8, .93, c + t - .12, c + t + .12, -.005, M.rokaj); }

  /* --- kruchta s varhanami, počátek 17. století (do 1910–1913) --- */
  { const v = 'kruchta', o = { v }, z0 = zi0, z1 = zi0 + 2.75, y = 3.45;
    // segmentové klenutí pod kruchtou
    const seg = (x0, x1, h) => { const n = 16, c = [[x0, y], [x1, y]]; for (let i = 0; i <= n; i++) { const u = 1 - 2 * i / n; c.push([(x0 + x1) / 2 + u * (x1 - x0) / 2, 2.75 + h * Math.sqrt(1 - u * u * .98)]); } return c.map(p => new T.Vector2(...p)); };
    put(extr(seg(-P.a, P.a, .52), [], z1 - z0, z0), M.lime, 'kruchta', { v, solid: true }); box(ID, -P.a, P.a, y, y + .05, z0, z1, M.prkna, 'kruchta', o);
    for (const x of [-1.25, 1.25]) { cyl(x, .03, .28, z1 - .2, .24, .22, M.ribS, 'kruchta', { v, n: 20 }); cyl(x, .28, 2.72, z1 - .2, .17, .145, M.ribS, 'kruchta', { v, n: 20 }); cyl(x, 2.72, 2.8, z1 - .2, .16, .22, M.ribS, 'kruchta', { v, n: 20 }); box(ID, x - .24, x + .24, 2.8, 3.1, z1 - .44, z1 + .02, M.ribS, 'kruchta', o); }
    box(ID, -P.a, P.a, y + .05, y + .98, z1 - .16, z1, M.lime, 'kruchta', { v: 'zabradli' }); box(ID, -P.a, P.a, y + .98, y + 1.08, z1 - .22, z1 + .06, M.ribS, 'kruchta', { v: 'zabradli' }); box(ID, -P.a, P.a, y - .06, y + .08, z1 - .05, z1 + .06, M.ribS, 'kruchta', { v: 'zabradli' });
    for (let i = 0; i < 7; i++) { const x = -2.16 + i * .72; put(extr(arch(x, y + .2, y + .62, y + .82, .42, 8), [arch(x, y + .25, y + .61, y + .76, .32, 8)], .035, z1), M.ribS, 'kruchta', { v: 'zabradli' }); if (i < 6) box(ID, x + .32, x + .4, y + .08, y + .98, z1, z1 + .04, M.ribS, 'kruchta', { v: 'zabradli' }); }
    // varhanní pozitiv
    const vz = z1 - .95; box(ID, -.75, .75, y + .05, y + 1.05, vz - .35, vz + .25, M.wood, 'varhany', { v: 'varhany' }); box(ID, -.82, .82, y + 1.05, y + 1.13, vz - .4, vz + .3, M.wood, 'varhany', { v: 'varhany' }); box(ID, -.78, .78, y + 1.13, y + 2.35, vz - .3, vz - .2, M.wood, 'varhany', { v: 'varhany' }); for (const x of [-.78, .7]) box(ID, x, x + .08, y + 1.13, y + 2.4, vz - .3, vz + .2, M.wood, 'varhany', { v: 'varhany' });
    put(extr([[-.86, y + 2.35], [.86, y + 2.35], [.86, y + 2.42], [0, y + 2.75], [-.86, y + 2.42]].map(p => new T.Vector2(...p)), [], .55, vz - .32), M.wood, 'varhany', { v: 'varhany' }); for (let i = 0; i < 15; i++) { const x = -.63 + i * .09, h = .62 + .5 * Math.abs(i - 7) / 7; cyl(x, y + 1.13, y + 1.17 + h, vz + .12, .034, .034, M.metal, 'varhany', { v: 'varhany', solid: false, n: 10 }); }
    box(ID, 1.15, 1.95, y + .05, y + 2.0, z0 - .02, z0 + .04, M.dvere, 'kruchta', { v, solid: false }); }

  /* --- mariánská kaple na SZ straně podle Matzova plánu (poloha a délka z plánu, výška a klenba odhad) --- */
  { const v = 'mariansky', o = { v }, zc = bays[0], x0 = hx - .02, x1 = hx + 6.9, h = 1.85, t0 = hx - P.a, t = .5, e = 3.5;
    put(extr(arch(zc, 0, 2.1, 2.95, 1.72), [arch(zc, .001, 2.08, 2.91, 1.64)], t0 + .02, -.01), M.lime, 'mariansky', { v, m: NW });
    for (const s of [1, -1]) { const f = frame((x0 + x1) / 2, zc + s * h, 0, -s), L = (x1 - x0) / 2, w = q => ({ big: arch(q, 1.35, 2.2, 2.62, .8), small: arch(q, 1.45, 2.15, 2.48, .6), inner: arch(q, 1.3, 2.2, 2.62, .9), part: 'mariansky' }); wall(f, rect(-L, L, 0, e), s > 0 ? [w(-.6), w(1.7)] : [], t, M.lime, 'mariansky', { v, d1: .12, d3: .25, cream: M.lime }); }
    box(ID, x1 - t, x1, 0, e, zc - h, zc + h, M.lime, 'mariansky', o); box(ID, x1 - t - .02, x1 - t, 0, e, zc - h + t, zc + h - t, M.lime, 'mariansky', { v, solid: false });
    put(extr(rect(zc - h + t - .02, zc + h - t + .02, 0, e), [arch(zc, .001, 2.08, 2.91, 1.65)], .03, -.135), M.lime, 'mariansky', { v, m: NW });
    const b = h - t, cr = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI; cr.push([Math.cos(a) * b, 2.35 + Math.sin(a) * .95]); } put(extr([[-b, e], [-b, 2.35], ...cr.slice(1, -1).reverse(), [b, 2.35], [b, e]].map(p => new T.Vector2(...p)), [], x1 - x0 - t), M.lime, 'mariansky', { v, solid: true, m: new T.Matrix4().makeBasis(V(0, 0, -1), V(0, 1, 0), V(1, 0, 0)).setPosition(x0, 0, zc) });
    box(ID, hx - t - .7, x1 - t, -.1, .03, zc - b, zc + b, M.brick, 'mariansky', o);
    box(ID, x1 - 2.6, x1 - 1.75, .03, .2, zc - 1.0, zc + 1.0, M.grey, 'mariansky', o); box(ID, x1 - 2.35, x1 - 1.75, .2, 1.1, zc - .65, zc + .65, M.ribS, 'mariansky', o); box(ID, x1 - 2.45, x1 - 1.7, 1.1, 1.22, zc - .75, zc + .75, M.ribS, 'mariansky', o);
    const E = e, q = [V(x0, E, zc - h - .3), V(x1 + .3, E, zc - h - .3), V(x1 + .3, E, zc + h + .3), V(x0, E, zc + h + .3)], r0 = V(x0, 5.05, zc), r1 = V(x1 - 1.7, 5.05, zc), rf = (l, uv) => { const g = tri(l); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); put(g, M.roof, 'mariansky', { v, uv: true }); }, S1 = 2.65;
    rf(quad(q[2], q[3], r0, r1).slice(0), [0, 0, 7.2, 0, 7.2, S1, 0, 0, 7.2, S1, 2, S1]); rf(quad(q[0], q[1], r1, r0), [0, 0, 7.2, 0, 5.2, S1, 0, 0, 5.2, S1, 0, S1]); rf([q[1], q[2], r1], [0, 0, 4.3, 0, 2.1, S1]); }

  // dveře ke starší sakristii na JV straně (poloha podle půdorysu)
  { const f = frame(-P.a, bays[0], -1, 0); put(extr(arch(0, 0, 1.75, 2.15, 1.25, 10), [arch(0, 0, 1.68, 2.0, 1.0, 10)], .07, -.06), M.portal, 'sakristie', { m: f }); put(extr(arch(0, .02, 1.68, 2.0, 1.0, 10), [], .03, -.03), M.dvere, 'sakristie', { m: f }); for (const y of [.45, 1.45]) box(f, -.46, .3, y, y + .05, -.045, -.02, M.metal, 'sakristie', { solid: false }); }

  /* --- 19. století: vestavěná klenba a byty (Braniš 1910); členění je odhad --- */
  { const v = 'vestavba', o = { v }, y = 3.62, z0 = zi0 + 2.75, z1 = zi1; const c = [[-P.a, y], [P.a, y]]; for (let i = 0; i <= 18; i++) { const u = 1 - i / 9; c.push([u * P.a, 2.72 + .62 * Math.sqrt(1 - u * u * .99)]); }
    put(extr(c.map(p => new T.Vector2(...p)), [], z1 - z0, z0), M.lime, 'vestavba', { v, solid: true }); box(ID, -P.a, P.a, y, y + .05, z0, z1, M.prkna, 'vestavba', o);
    for (const [zz, dn] of [[zi0 + 2 * bay - .06, 'dvereB1'], [z0 - .12, 'dvereB2']]) { const f = frame(0, zz, 0, 1); put(extr([[-P.a, y], [P.a, y], ...Array.from({ length: 21 }, (_, i) => { const u = 1 - i / 10; return [u * P.a, ys1 + 3.1 * Math.max(g1(u), zz > 0 ? 0 : 0) - .02]; })].map(p => new T.Vector2(...p)), [rect(.55, 1.4, y + .06, y + 2.0)], .12), M.lime, 'vestavba', { m: f, v, solid: true }); box(f, .55, 1.4, y + .05, y + 2.0, .04, .08, M.dvere, dn, o); for (const x of [.47, 1.4]) box(f, x, x + .08, y + .05, y + 2.08, -.03, .15, M.wood, 'vestavba', o); box(f, .47, 1.48, y + 2.0, y + 2.08, -.03, .15, M.wood, 'vestavba', o); }
    box(ID, -2.45, -1.75, y + .05, y + .25, 1.85, 2.5, M.grey, 'vestavba', o); box(ID, -2.4, -1.8, y + .25, y + 1.25, 1.9, 2.45, M.kachle, 'vestavba', o); box(ID, -2.45, -1.75, y + 1.25, y + 1.33, 1.85, 2.5, M.kachle, 'vestavba', o); box(ID, -2.3, -1.9, y + 1.33, y + 1.9, 1.95, 2.4, M.kachle, 'vestavba', o); cyl(-2.1, y + 1.9, y + 2.5, 2.1, .07, .07, M.metal, 'vestavba', { v, solid: false, n: 12 }); bar(V(-2.1, y + 2.45, 2.1), V(-2.1, y + 2.45, 1.7), .13, .13, M.metal, 'vestavba', o);
    box(ID, -.2, 1.0, y + .75, y + .8, 3.1, 3.8, M.wood, 'vestavba', o); for (const [x, zz] of [[-.14, 3.16], [.9, 3.16], [-.14, 3.7], [.9, 3.7]]) box(ID, x, x + .05, y + .05, y + .75, zz, zz + .05, M.wood, 'vestavba', o);
    for (const s of [1, -1]) box(ID, s > 0 ? 1.58 : -2.52, s > 0 ? 2.52 : -1.58, 0, 3.36, zi1 - .03, hz - .42, M.lime, 'vestavba', o); } // spodní část oblouku pod vloženou klenbou přelíčená

  /* --- sloučení --- */
  const root = new T.Group(); root.name = 'Kaple Andelu straznych'; const groups = {}, solids = {};
  const tag = it => it.v === 'dnes' ? ({ vez: 'vez', lod: 'kruhy' }[it.part] || 'dnes') : it.v === 'gotika' ? ({ klenba1: 'vapno', zebra: 'vapno', snek: 'snek', sokl: 'snek', strecha: 'minule' }[it.part] || 'presbytar') : it.v;
  items.forEach(it => { it.v = tag(it); });
  for (const v of new Set(['vse', ...items.map(i => i.v)])) { groups[v] = new T.Group(); groups[v].name = v; root.add(groups[v]); solids[v] = []; }
  const names = new Map(Object.entries(M).map(([a, b]) => [b, a])), by = new Map();
  for (const it of items) { const key = it.v + '|' + it.part + '|' + names.get(it.mat); if (!by.has(key)) by.set(key, []); by.get(key).push(it); if (it.solid) { const g = new T.BufferGeometry(); g.setAttribute('position', it.g.attributes.position); solids[it.v].push(g); } }
  for (const [key, l] of by) { const [v, part, mat] = key.split('|'); M[mat].name = mat; const m = new T.Mesh(THREE.BufferGeometryUtils.mergeBufferGeometries(l.map(i => i.g)), M[mat]); m.name = part + '_' + mat; m.userData.part = part; m.castShadow = !/^(glass|glow|glowG|inscr)$/.test(mat); m.receiveShadow = true; groups[v].add(m); }
  for (const v in solids) solids[v] = solids[v].length ? THREE.BufferGeometryUtils.mergeBufferGeometries(solids[v]) : null;
  return { root, groups, solids, materials: M, bays };
}

/* ---------- okolí ---------- */
function context(M) {
  const g = new T.Group(), trees = new T.Group(), S = o => new T.MeshStandardMaterial(Object.assign({ roughness: 1 }, o)), add = (geo, mat, gr = g) => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; gr.add(m); return m; };
  const grass = S({ map: canvasTex(512, 5, (c, s) => { c.fillStyle = '#667040'; c.fillRect(0, 0, s, s); for (let i = 0; i < 9000; i++) { c.fillStyle = ['#535f33', '#7d854e', '#616b3d', '#70794a'][(rnd() * 4) | 0] + '99'; c.fillRect(rnd() * s, rnd() * s, 2, 3 + rnd() * 5); } }) });
  const cob = S({ map: canvasTex(512, 2, (c, s) => { c.fillStyle = '#7d776c'; c.fillRect(0, 0, s, s); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { c.fillStyle = ['#a9a294', '#9b9486', '#b3ac9f', '#a19a90'][(rnd() * 4) | 0]; const q = s / 16; const w = q * (.8 + rnd() * .1), h = q * (.8 + rnd() * .1), r = q * .2, X = x * q + (q - w) / 2 + (y % 2) * q / 2 - (x === 15 && y % 2 ? s : 0), Y = y * q + (q - h) / 2; for (const U of x === 15 && y % 2 ? [X, X + s] : [X]) { c.beginPath(); c.moveTo(U + r, Y); c.arcTo(U + w, Y, U + w, Y + h, r); c.arcTo(U + w, Y + h, U, Y + h, r); c.arcTo(U, Y + h, U, Y, r); c.arcTo(U, Y, U + w, Y, r); c.fill(); } } }) });
  OBRAZ.weather(grass, 5);
  const flat = (pts, y, mat) => { const ge = new T.ShapeGeometry(new T.Shape(pts.map(p => new T.Vector2(p[0], -p[1]))), 24); ge.rotateX(-Math.PI / 2); ge.translate(0, y, 0); const m = add(ge, mat); m.castShadow = false; return m; };
  // zem: skutečný terén (teren.js) se vytvoří na konci, až stojí všechny stavby
  const w = AREAL.build(M, S, grass, cob, canvasTex, plaster, worldUV); g.add(w); w.userData.areal = 1; w.userData.les.userData.far = 1; w.userData.les.userData.les = 1; g.add(w.userData.les); g.add(w.userData.got, w.userData.hist, w.userData.nov, w.userData.h1611, w.userData.h1773, w.userData.mark, w.userData.markt, w.userData.markd);
  { const N0 = [-3.2, -1.55], N1 = AREAL.P(777, 381), kx = N1[0] - N0[0], kz = N1[1] - N0[1], kl = Math.hypot(kx, kz), vz = (x, z) => Math.abs((x - N0[0]) * kz - (z - N0[1]) * kx) / kl, sh = N2 => new T.ExtrudeGeometry(new T.Shape(N2.map(p => new T.Vector2(p[0], -p[1]))), { depth: 1, bevelEnabled: false }).rotateX(-Math.PI / 2), S1 = [-.43 * 4.4 + N1[0] - .3, -.9 * 4.4 + N1[1] + .15]; N1[0] -= .3; N1[1] += .14; // napojení malého konventu na stěnu kaple
    const sik = (geo, f, mat) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, f(p.getY(i), p.getX(i), p.getZ(i))); geo.computeVertexNormals(); worldUV(geo); add(geo, mat.clone(), w).material.clippingPlanes = null; return geo; };
    sik(sh([N0, N1, S1, [-3.2, -5.2]]), (y, x, z) => y * (7.2 + .72 * vz(x, z)), w.userData.sgraf); sik(sh([[-3.2, -1.2], [N1[0] + .05, N1[1] + .42], [S1[0], S1[1] - .15], [-3.2, -5.4]]), (y, x, z) => 7.1 + .72 * vz(x, z) * (z > N0[1] + (x - N0[0]) * kz / kx ? -1 : 1) + y * .14, M.roof); }
  // ohradní zídka u věžičky
  const zw = add(new T.BoxGeometry(9, 2.1, .4), S({ color: '#ece9e1' })); zw.position.set(8.9, 1.05, -3.4); { const q = new T.Shape([new T.Vector2(-.33, 0), new T.Vector2(.33, 0), new T.Vector2(.33, .05), new T.Vector2(0, .25), new T.Vector2(-.33, .05)]), ge = new T.ExtrudeGeometry(q, { depth: 9.1, bevelEnabled: false }); ge.rotateY(Math.PI / 2); ge.translate(4.35, 2.08, -3.4); worldUV(ge); add(ge, M.orange.clone()).material.clippingPlanes = null; }
  // živé ploty podél cesty a dva tisy u zídky (dnes)
  { const jadro = S({ color: '#22301a', roughness: 1 }), L = [], B = [], lc = new T.Color(); // živý plot a tisy: tmavé jádro obalené lístky
    const list = (x, y, z, nx, ny, nz, r, tis) => { const n = V(nx + (rnd() - .5) * 1.1, ny + (rnd() - .5) * 1.1, nz + (rnd() - .5) * 1.1).normalize(), u = V(rnd() - .5, rnd() - .5, rnd() - .5).cross(n).normalize(), w = u.clone().cross(n), o = V(x, y, z), a = o.clone().addScaledVector(u, r), b = o.clone().addScaledVector(w, r * (tis ? .3 : .6)), c = o.clone().addScaledVector(u, -r), d = o.clone().addScaledVector(w, -r * (tis ? .3 : .6)); lc.setHSL(.24 + rnd() * .05, .42 + rnd() * .12, (tis ? .1 : .13) + rnd() * .12); for (const q of [a, b, c, a, c, d]) { L.push(q.x, q.y, q.z); B.push(lc.r, lc.g, lc.b); } };
    const bx = (x0, x1, z0, z1, h) => { const ge = new T.BoxGeometry(x1 - x0 - .05, h - .03, z1 - z0 - .05); ge.translate((x0 + x1) / 2, h / 2 - .015, (z0 + z1) / 2); add(ge, jadro); const dz = z1 - z0, dx = x1 - x0, n = Math.round(dz * 420); for (let i = 0; i < n; i++) { const t = rnd() * (dx + 2 * h), z = z0 + rnd() * dz; t < dx ? list(x0 + t, h, z, 0, 1, 0, .035 + rnd() * .025) : t < dx + h ? list(x0, t - dx, z, -1, 0, 0, .035 + rnd() * .025) : list(x1, t - dx - h, z, 1, 0, 0, .035 + rnd() * .025); } for (const [z, s] of [[z0, -1], [z1, 1]]) for (let i = 0; i < 80; i++) list(x0 + rnd() * dx, rnd() * h, z, 0, 0, s, .04); };
    bx(-2.3, -1.85, -13.5, -7.2, .42); bx(1.15, 1.55, -13.5, -9.8, .42);
    for (const [x, z, h] of [[5.4, -4.4, 1.5], [6.9, -4.5, 1.25], [4.6, -5.1, .7]]) { const R = y => h * .3 * Math.pow(1 - y, .8) * (y < .08 ? .7 + y * 3.75 : 1), ge = new T.LatheGeometry(Array.from({ length: 12 }, (_, i) => new T.Vector2(Math.max(.001, R(i / 11) * .86), i / 11 * h * .96)), 14); ge.translate(x, .03, z); add(ge, jadro); const n = Math.round(1500 * h); for (let i = 0; i < n; i++) { const y = 1 - Math.sqrt(rnd()), a = rnd() * 6.283, r = R(y) * (.9 + rnd() * .16); list(x + Math.cos(a) * r, .04 + y * h, z + Math.sin(a) * r, Math.cos(a), .6, Math.sin(a), .035 + rnd() * .035, 1); } }
    const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(L, 3)); ge.setAttribute('color', new T.Float32BufferAttribute(B, 3)); ge.computeVertexNormals(); add(ge, S({ vertexColors: true, side: T.DoubleSide })); }
  // lavičky
  const bm = S({ color: '#e9e6df' }); for (const [x, z, r] of [[5.7, 3, Math.PI / 2], [5.7, .4, Math.PI / 2], [-6.3, 7.5, Math.PI], [-8.3, 7.5, Math.PI], [-10.3, 7.5, Math.PI]]) { const b = new T.Group(); for (const [y, zz, h, d] of [[.45, 0, .05, .42], [.72, -.22, .12, .04], [.88, -.25, .12, .04]]) { const m = new T.Mesh(new T.BoxGeometry(1.7, h, d), bm); m.position.set(0, y, zz); m.castShadow = true; b.add(m); } for (const q of [-.7, .7]) { const m = new T.Mesh(new T.BoxGeometry(.05, .9, .4), M.metal.clone()); m.material.clippingPlanes = null; m.position.set(q, .45, -.04); b.add(m); } b.position.set(x, 0, z); b.rotation.y = r; g.add(b); }
  // zeleň: listové trsy s průhledností, normály míří ven z koruny
  const bark = S({ color: '#54443a' });
  const cardTex = (blade) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); if (blade) for (let i = 0; i < 34; i++) { const a = 14 + rnd() * 228, h = 110 + rnd() * 135, b = (rnd() - .5) * 90; x.fillStyle = ['#5d7a35', '#7c9747', '#4d6a2c', '#8fa556'][i % 4]; x.beginPath(); x.moveTo(a - 5, 256); x.quadraticCurveTo(a + b * .2, 256 - h * .6, a + b, 256 - h); x.quadraticCurveTo(a + 5 + b * .2, 256 - h * .55, a + 5, 256); x.fill(); }
    else for (let i = 0; i < 90; i++) { const a = rnd() * 6.28, q = Math.sqrt(rnd()) * 104; x.save(); x.translate(128 + Math.cos(a) * q, 128 + Math.sin(a) * q); x.rotate(rnd() * 6.28); x.fillStyle = ['#56742f', '#6d8c3c', '#48652a', '#7f9c48', '#5f8034'][i % 5]; x.beginPath(); x.ellipse(0, 0, 16, 9.5, 0, 0, 7); x.fill(); x.strokeStyle = '#ffffff18'; x.beginPath(); x.moveTo(-14, 0); x.lineTo(14, 0); x.stroke(); x.restore(); }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
  const soft = m => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; return m; };
  const leafM = soft(S({ map: cardTex(0), alphaTest: .5, side: T.DoubleSide, vertexColors: true }));
  function cards(list, mat, size) { const n = list.length, P = new Float32Array(n * 12), N = new Float32Array(n * 12), U = new Float32Array(n * 8), C = new Float32Array(n * 12), I = [], q = new T.Vector3(), e = new T.Euler();
    list.forEach((o, i) => { e.set(o.r[0], o.r[1], o.r[2]); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((k, v) => { q.set(k[0] * size * o.s, k[1] * size * o.s + (o.up ? size * o.s : 0), 0).applyEuler(e); const a = i * 12 + v * 3; P.set([o.p[0] + q.x, o.p[1] + q.y, o.p[2] + q.z], a); N.set(o.n, a); C.set(o.c, a); U.set([(k[0] + 1) / 2, (k[1] + 1) / 2], i * 8 + v * 2); }); I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(P, 3)); ge.setAttribute('normal', new T.BufferAttribute(N, 3)); ge.setAttribute('uv', new T.BufferAttribute(U, 2)); ge.setAttribute('color', new T.BufferAttribute(C, 3)); ge.setIndex(I); return new T.Mesh(ge, mat); }
  function tree(x, z, h, R, n, sz) { const t = new T.Group(), tr = new T.Mesh(new T.CylinderGeometry(h * .016, h * .036, h * .6, 10), bark); tr.position.y = h * .3; tr.castShadow = tr.receiveShadow = true; t.add(tr);
    const cen = Array.from({ length: 24 }, (_, i) => { const a = i * 2.4, e = -.7 + 2.0 * ((i * .618) % 1), q = .62 + .2 * rnd(); return [Math.cos(a) * Math.cos(e) * R * q, h * .6 + Math.sin(e) * h * .36 * q, Math.sin(a) * Math.cos(e) * R * q]; });
    cen.forEach(c => { const a = V(0, h * (.3 + .28 * rnd()), 0), b = V(c[0] * .85, c[1], c[2] * .85), d = b.clone().sub(a), m = new T.Mesh(new T.CylinderGeometry(h * .003, h * .0075, d.length(), 5), bark); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); m.castShadow = true; t.add(m); });
    const L = []; for (let i = 0; i < n; i++) { const c = cen[i % 24], a = rnd() * 6.28, e = Math.asin(rnd() * 2 - 1), q = R * .44 * (.55 + .5 * rnd()), p = [c[0] + Math.cos(a) * Math.cos(e) * q, c[1] + Math.sin(e) * q * .8, c[2] + Math.sin(a) * Math.cos(e) * q], o = V(p[0], (p[1] - h * .55) * 1.1, p[2]).normalize().lerp(V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), .5).normalize(), k = .62 + .5 * rnd() + .18 * Math.sin(e); L.push({ p, r: [rnd() * 3, rnd() * 6, rnd() * 3], s: .7 + rnd() * .6, n: [o.x, o.y, o.z], c: [k * (1 + .15 * rnd()), k, k * .85] }); }
    const m = cards(L, leafM, sz); m.castShadow = m.receiveShadow = true; t.add(m); t.position.set(x, 0, z); trees.add(t); return t; }
  { const at = (a, b, ...q) => tree(...AREAL.P(a, b), ...q); for (const [a, b] of [[709, 307], [758, 300]]) at(a, b, 18, 6.2, 4200, .56).userData.faze = ['1773', '1850', 'dnes']; at(868, 358, 11, 4.4, 1500, .5).userData.faze = ['1850', 'dnes']; at(938, 454, 8, 3.2, 900, .4); at(672, 300, 14, 5.4, 1500, .6); at(655, 285, 15, 5.5, 1500, .6); at(640, 318, 12, 4.6, 1100, .55);  at(545, 345, 14, 5, 1100, .6); at(880, 640, 7, 3, 600, .4); at(1060, 640, 16, 6, 1200, .7); at(1000, 740, 18, 7, 1300, .75); at(930, 830, 15, 6, 1100, .7); }
  // travní trsy kolem kaple
  { const L = [], seg = [[566, 311, 622, 369, 2], [622, 369, 692, 430, 2], [692, 430, 787, 523, 2], [666, 232, 718, 271, 2], [718, 271, 622, 369, 2], [622, 369, 540, 442, 2], [668, 229, 700, 151, 1.4], [700, 151, 765, 152, 1.4], [765, 152, 850, 178, 1.4], [850, 178, 985, 214, 1.4], [692, 430, 706, 392, 1.6], [706, 392, 737, 376, 1.4], [718, 274, 915, 322, 3.2], [915, 322, 902, 398, 3], [902, 398, 861, 413, 3], [861, 413, 806, 305, 3], [771, 400, 875, 497, 7], [734, 221, 985, 279, 8]].map(q => [...AREAL.P(q[0], q[1]), ...AREAL.P(q[2], q[3]), q[4]]), wing = () => false, path = (x, z) => (Math.abs(x) < 5 && z > -9 && z < 13) || (x > 2 && x < 11.5 && z > -6.2 && z < -.8) || seg.some(([a, b, c, d, w]) => { const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); return Math.hypot(x - a - t * (c - a), z - b - t * (d - b)) < w; });
    for (let i = 0; i < 9000; i++) { const a = rnd() * 6.28, d = 4 + 22 * Math.sqrt(rnd()), x = Math.cos(a) * d, z = Math.sin(a) * d; if (path(x, z) || wing(x, z)) continue; const k = .6 + .5 * rnd(); L.push({ p: [x, 0, z], r: [0, rnd() * 6, 0], s: .55 + rnd() * .8, n: [0, 1, 0], c: [k, k, k * .8], up: 1 }); }
    const gm = cards(L, soft(S({ map: cardTex(1), alphaTest: .5, side: T.DoubleSide, vertexColors: true })), .13); gm.receiveShadow = true; trees.add(gm); }
  // obzor: skutečné svahy údolí jsou v terénu z DMR 5G
  TEREN.build(g, trees, grass); g.add(trees); return { group: g, trees };
}
const ETAPY = { // ze kterých skupin se skládá která podoba
  1300: ['vse', 'soklSZ', 'stare', 'cihly', 'bily', 'lancety', 'lancetySZ', 'vapno', 'snek', 'presbytar', 'minule'],
  1611: ['vse', 'stare', 'cihly', 'bily', 'lancety', 'lancetySZm', 'vapno', 'vez', 'kruchta', 'zabradli', 'varhany', 'mariansky', 'presbytar', 'minule'],
  1773: ['vse', 'stare', 'cihly', 'rokoko', 'freskaNova', 'rokokoOkna', 'kruhy', 'kruhySZm', 'vez', 'kruchta', 'zabradli', 'varhany', 'mariansky', 'presbytar', 'minule'],
  1850: ['vse', 'soklSZ', 'pahyly', 'cihly', 'rokoko', 'freskaStara', 'okna1850', 'vez', 'kruchta', 'vestavba', 'zazdivka', 'minule'],
  dnes: ['vse', 'soklSZ', 'pahyly', 'rokoko', 'freskaStara', 'rokokoOkna', 'kruhy', 'kruhySZ', 'vez', 'dnes'] };
const nacti = () => Promise.all(Object.entries(OBRAZY).map(([k, u]) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { KAPLE.IMG[k] = i; ok(); }; i.onerror = no; i.src = u; })));
window.KAPLE = { P, build, context, hz, ETAPY, nacti, IMG: {} };
})();
