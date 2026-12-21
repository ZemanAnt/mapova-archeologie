// skutečný terén z DMR 5G (ČÚZK) a ortofoto jako povrch okolí
// TEREN_DATA: mřížka n × n s krokem st metrů v souřadnicích modelu (x, z ∈ ⟨−R, R⟩), výšky v decimetrech vůči podlaze kaple
(function () {
const T = THREE, Q = window.TEREN_DATA;
const dec = s => { const b = atob(s), a = new Int16Array(b.length / 2), v = new DataView(new ArrayBuffer(b.length)); for (let i = 0; i < b.length; i++) v.setUint8(i, b.charCodeAt(i)); for (let i = 0; i < a.length; i++) a[i] = v.getInt16(2 * i, true); return Float32Array.from(a, x => x / 10); };
const { R, st, n } = Q, Hr = dec(Q.H), Dr = dec(Q.D), Vr = Q.V ? Float32Array.from(atob(Q.V), c => c.charCodeAt(0) / 100) : new Float32Array(n * n);
const lin = A => (x, z) => { const fx = Math.min(n - 1.001, Math.max(0, (x + R) / st)), fz = Math.min(n - 1.001, Math.max(0, (z + R) / st)), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * n + i;
  return A[k] * (1 - u) * (1 - v) + A[k + 1] * u * (1 - v) + A[k + n] * (1 - u) * v + A[k + n + 1] * u * v; };
// silně vyhlazený terén pro stavby areálu (σ ≈ 28 m), aby se budovy neprohýbaly; u kaple opět nula
const blur = (A, r) => { let B = Float32Array.from(A); for (let pass = 0; pass < 3; pass++) for (const dir of [1, n]) { const C = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let k = -r; k <= r; k++) { const I = dir === 1 ? i + k : i, J = dir === 1 ? j : j + k; if (I < 0 || J < 0 || I >= n || J >= n) continue; s += B[J * n + I]; c++; } C[j * n + i] = s / c; } B = C; } return B; };
const Sr = blur(Dr, 6); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * st - R, z = j * st - R, r = Math.hypot(x, z), w = Math.min(1, Math.max(0, (r - 15) / 20)); Sr[j * n + i] *= w * w * (3 - 2 * w); }
const h = lin(Hr), d0 = lin(Dr), d = lin(Sr), vo = lin(Vr);   // h: DMR; d: vyhlazený DMR, u kaple stažený na 0 (podle něj stojí budovy)

// velké vodorovné a spodní trojúhelníky rozdělit, aby přilehly k terénu
function deli(g) {
  const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, out = { p: [], n: [], u: [] }, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  const tri = (v, depth) => { const [A, B, C] = v, l = Math.max(Math.hypot(A.p[0] - B.p[0], A.p[2] - B.p[2]), Math.hypot(B.p[0] - C.p[0], B.p[2] - C.p[2]), Math.hypot(C.p[0] - A.p[0], C.p[2] - A.p[2]));
    if (depth < 5 && l > 4 && Math.min(A.p[1], B.p[1], C.p[1]) < .7) { const m = (X, Y) => ({ p: X.p.map((q, i) => (q + Y.p[i]) / 2), n: X.n && X.n.map((q, i) => (q + Y.n[i]) / 2), u: X.u && X.u.map((q, i) => (q + Y.u[i]) / 2) }), ab = m(A, B), bc = m(B, C), ca = m(C, A);
      for (const t of [[A, ab, ca], [ab, B, bc], [ca, bc, C], [ab, bc, ca]]) tri(t, depth + 1); return; }
    for (const q of v) { out.p.push(...q.p); if (q.n) out.n.push(...q.n); if (q.u) out.u.push(...q.u); } };
  const I = g.index, cnt = I ? I.count : P.count, get = k => { const i = I ? I.getX(k) : k; return { p: [P.getX(i), P.getY(i), P.getZ(i)], n: N && [N.getX(i), N.getY(i), N.getZ(i)], u: U && [U.getX(i), U.getY(i)] }; };
  for (let k = 0; k < cnt; k += 3) tri([get(k), get(k + 1), get(k + 2)], 0);
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(out.p, 3)); if (N) o.setAttribute('normal', new T.Float32BufferAttribute(out.n, 3)); if (U) o.setAttribute('uv', new T.Float32BufferAttribute(out.u, 2)); return o;
}

function build(g, trees, grass) {
  g.updateMatrixWorld(true);
  // jádro: místa, kde stojí modelované stavby a cesty – tam tráva modelu místo ortofota
  const core = new Float32Array(n * n), v = new T.Vector3(), mark = (x, z) => { const i = Math.round((x + R) / st), j = Math.round((z + R) / st); if (i >= 0 && j >= 0 && i < n && j < n) core[j * n + i] = 1; };
  g.traverse(m => { if (!m.isMesh || m.isInstancedMesh || m.userData.teren) return; const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i += 1) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); if (v.y < 2.5) mark(v.x, v.z); } });
  const mx = (A, r, f) => { const B = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = f ? 0 : 1; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { if (x * x + y * y > r * r + r) continue; const I = i + x, J = j + y; const q = I >= 0 && J >= 0 && I < n && J < n ? A[J * n + I] : 0; s = f ? Math.max(s, q) : Math.min(s, q); } B[j * n + i] = s; } return B; };
  let m = mx(mx(core, 5, 1), 3, 0); for (let k = 0; k < 2; k++) m = Float32Array.from(m, (q, i) => { const j = (i / n) | 0, x = i % n; let s = 0, c = 0; for (let y = -1; y <= 1; y++) for (let w = -1; w <= 1; w++) { const J = j + y, X = x + w; if (J >= 0 && X >= 0 && J < n && X < n) { s += m[J * n + X]; c++; } } return s / c; });
  const cm = lin(m);
  // posun staveb, cest a stromů na terén
  const done = new Set(), I4 = new T.Matrix4(), M = new T.Matrix4(), p = new T.Vector3(), qq = new T.Quaternion(), sc = new T.Vector3();
  const walk = o => { for (const c of o.children) {
    if (c.userData.teren) continue;
    if (c.isInstancedMesh) { for (let i = 0; i < c.count; i++) { c.getMatrixAt(i, M); M.decompose(p, qq, sc); if (c.name === 'les' && cm(p.x, p.z) > .15) sc.set(0, 0, 0); p.y += h(p.x, p.z) * (c.name === 'les' ? 1 : 0) + (c.name === 'les' ? 0 : d(p.x, p.z)); M.compose(p, qq, sc); c.setMatrixAt(i, M); } c.instanceMatrix.needsUpdate = true; continue; }
    if (!c.matrix.equals(I4)) { c.getWorldPosition(p); c.position.y += d(p.x, p.z); continue; }
    if (c.isMesh && !done.has(c.geometry)) { let ge = c.geometry; ge.computeBoundingBox(); if (Object.keys(ge.attributes).every(k => ['position', 'normal', 'uv'].includes(k)) && ge.boundingBox.min.y < .7 && Math.max(ge.boundingBox.max.x - ge.boundingBox.min.x, ge.boundingBox.max.z - ge.boundingBox.min.z) > 4) { const o2 = deli(ge); if (o2.attributes.position.count < 4e6) { ge.dispose(); c.geometry = ge = o2; ge.userData.deli = 1; } }
      const P = ge.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + d(P.getX(i), P.getZ(i))); P.needsUpdate = true; if (ge.userData.deli && ge.attributes.normal) ge.computeVertexNormals(); ge.computeBoundingBox(); ge.computeBoundingSphere(); done.add(ge); }
    walk(c); } };
  walk(g); if (trees) for (const t of trees.children) { t.position.y += d(t.position.x, t.position.z); }
  // povrch terénu
  const ge = new T.PlaneGeometry(2 * R, 2 * R, n - 1, n - 1); ge.rotateX(-Math.PI / 2);
  const P = ge.attributes.position, uv = ge.attributes.uv, ou = new Float32Array(P.count * 2), co = new Float32Array(P.count), vd = new Float32Array(P.count);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); const c0 = cm(x, z), t = Math.min(1, c0 / .6); P.setY(i, d(x, z) * t + d0(x, z) * (1 - t) - .03); uv.setXY(i, x, z); ou[2 * i] = (x + R) / (2 * R); ou[2 * i + 1] = (z + R) / (2 * R); co[i] = cm(x, z); vd[i] = vo(x, z); }
  ge.setAttribute('ouv', new T.BufferAttribute(ou, 2)); ge.setAttribute('core', new T.BufferAttribute(co, 1)); ge.setAttribute('vod', new T.BufferAttribute(vd, 1)); ge.computeVertexNormals();
  const img = new Image(); img.src = Q.orto; const ot = new T.Texture(img); img.onload = () => { ot.needsUpdate = true; window.dispatchEvent(new Event('teren')); }; ot.flipY = false; ot.anisotropy = 8; ot.generateMipmaps = true; ot.minFilter = T.LinearMipmapLinearFilter;
  const mat = new T.MeshStandardMaterial({ map: grass.map, roughness: 1 }); OBRAZ.weather(mat, 5); const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = s => { prev(s); s.uniforms.oMap = { value: ot };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 ouv;attribute float core,vod;varying vec2 vOuv;varying float vCore,vVod;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvOuv=ouv;vCore=core;vVod=vod;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D oMap;varying vec2 vOuv;varying float vCore,vVod;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.12,smoothstep(.3,.6,vVod)*(1.-vCore));').replace('#include <color_fragment>', '#include <color_fragment>\n{vec3 oc=pow(texture2D(oMap,vOuv).rgb,vec3(2.2))*.82;float l=dot(oc,vec3(.3,.59,.11));oc=mix(vec3(l),oc,1.15);oc=mix(oc,vec3(.035,.05,.045),smoothstep(.3,.6,vVod)*.75);diffuseColor.rgb=mix(oc,diffuseColor.rgb,smoothstep(.15,.6,vCore));}'); };
  mat.customProgramCacheKey = () => 'teren';
  const mesh = new T.Mesh(ge, mat); mesh.receiveShadow = true; mesh.userData.teren = 1; mesh.userData.part = 'teren'; mesh.userData.far = 1; g.add(mesh); g.children.splice(g.children.indexOf(mesh), 1); g.children.unshift(mesh);
  return mesh;
}
window.TEREN = { h, d, d0, build, R };
})();
