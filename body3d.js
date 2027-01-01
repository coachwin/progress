// 3D body built from a client's own tape measurements (inches).
// The figure is a body scan, female or male: only chest, waist, hip, arm and thigh
// change its shape, true to scale. Nothing is exaggerated.
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const TYPICAL = { female: { chest: 37, waist: 31, hip: 39, arm: 11.5, thigh: 22.5 }, male: { chest: 41, waist: 36, hip: 40, arm: 13.5, thigh: 23 } };
const LEVEL = { chest: 45.6, waist: 39.5, hip: 32.6, thigh: 26.5 };
const SIDE = { chest: 'right', hip: 'right', arm: 'left', waist: 'left', thigh: 'left' };

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const ellipse = (circ, ratio) => {
  const a = circ / (Math.PI * (3 * (1 + ratio) - Math.sqrt((3 + ratio) * (1 + 3 * ratio))));
  return [a, a * ratio];
};
// Smooth curve through [height, a, b] points, with no flat steps between them
function profile(keys) {
  const slope = (i, c) => {
    if (i === 0 || i === keys.length - 1) return 0;
    const d0 = (keys[i][c] - keys[i - 1][c]) / (keys[i][0] - keys[i - 1][0]), d1 = (keys[i + 1][c] - keys[i][c]) / (keys[i + 1][0] - keys[i][0]);
    return d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1);
  };
  const m = keys.map((_, i) => [0, slope(i, 1), slope(i, 2)]), last = keys.length - 1;
  return y => {
    if (y <= keys[0][0]) return keys[0];
    if (y >= keys[last][0]) return keys[last];
    let i = 1; while (y > keys[i][0]) i++;
    const p = keys[i - 1], q = keys[i], h = q[0] - p[0], t = (y - p[0]) / h, t2 = t * t, t3 = t2 * t;
    const at = c => (2 * t3 - 3 * t2 + 1) * p[c] + (t3 - 2 * t2 + t) * h * m[i - 1][c] + (3 * t2 - 2 * t3) * q[c] + (t3 - t2) * h * m[i][c];
    return [y, at(1), at(2)];
  };
}
const ellipsoid = (x, y, z, c, r) => {
  const p = (x - c[0]) / r[0], q = (y - c[1]) / r[1], s = (z - c[2]) / r[2], k = Math.sqrt(p * p + q * q + s * s);
  return (k - 1) * Math.min(r[0], r[1], r[2]);
};
const limb = (x, y, z, a, b, ra, rb) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const t = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2), 0, 1);
  const p = x - a[0] - d[0] * t, q = y - a[1] - d[1] * t, s = z - a[2] - d[2] * t;
  return Math.sqrt(p * p + q * q + s * s) - mix(ra, rb, t);
};

// Distance to the body surface. x is mirrored, so callers pass |x|.
const bell = (v, w) => Math.exp(-(v / w) * (v / w));
const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const band = (v, a, b, soft = 1.2) => ramp(v, a - soft, a + soft) * (1 - ramp(v, b - soft, b + soft));
// Adds anatomy on top of the measured shape: face, hands, knees, collarbones, light muscle lines.
function lifelike(b, m, shoulder, male) {
  const { cA, hA, tR, aR, legX, S, E, U, W } = b;
  const lean = clamp((0.98 - m.waist / m.chest) / 0.14, 0.2, 1), s = lean * (male ? 1 : 0.6);
  const detail = (x, y, z) => {
    if (y < 30 || y > 53) return 0;
    const front = ramp(z, 0.5, 2), back = ramp(-z, 0.5, 2); let q = 0;
    if (front > 0) {
      q += s * 0.3 * bell(x, 0.6) * band(y, 37, 45) + s * 0.17 * (bell(y - 41, 0.45) + bell(y - 43.2, 0.45)) * (1 - ramp(x, 2, 3.2)) + s * 0.2 * bell(x - cA * 0.5, 0.8) * band(y, 37, 43.5);
      q += 0.45 * bell(x, 0.5) * bell(y - 38.2, 0.5);
      if (male) q += (0.12 + s * 0.2) * bell(y - 44 - 0.02 * x * x, 0.6) * (1 - ramp(x, cA * 0.62, cA * 0.85)) + 0.28 * bell(x, 0.8) * band(y, 45, 49.5);
      q -= 0.26 * bell(y - 50.5 - 0.09 * x, 0.5) * band(x, 1.2, shoulder * 0.72, 0.5);
      q *= front;
    }
    if (back > 0) q += back * (0.34 * bell(x, 0.9) * band(y, 34, 49.5) - 0.28 * bell(x - 3.5, 1.4) * bell(y - 47, 2.4));
    return q;
  };
  const core = (x, y, z) => {
    let d = b.core(x, y, z) + detail(x, y, z);
    if (y < 22) {
      d = smin(d, ellipsoid(x, y, z, [mix(3.4, legX, 0.35), 17.4, 1.2], [1.35, 1.7, tR * 0.42]), 1);
      d = smin(d, ellipsoid(x, y, z, [3.45, 12.6, -0.95], [1.05 + tR * 0.22, 3.6, 0.8 + tR * 0.28]), 1.6);
      if (y < 5) d = Math.max(smin(d, limb(x, y, z, [3, 1.25, -1.2], [3.5, 0.95, 3.9], 1.2, 1.15), 1), 0.15 - y);
    }
    return d;
  };
  const arm = (x, y, z) => {
    let d = b.arm0(x, y, z);
    d = smin(d, ellipsoid(x, y, z, [S[0] + 0.5, S[1] - 1.7, S[2]], [aR * 1.1, 3, aR * (male ? 1.2 : 1.06)]), 1.4);
    d = smin(d, ellipsoid(x, y, z, [E[0] + 0.55, E[1] - 1.9, E[2] + 0.2], [0.5 + aR * 0.5, 3, 0.5 + aR * 0.55]), 1);
    d = smin(d, ellipsoid(x, y, z, [W[0] + 0.7, W[1] - 2.7, W[2] + 0.55], [0.58, 2.35, 1.12]), 0.7);
    return smin(d, limb(x, y, z, [W[0] + 0.35, W[1] - 1.2, W[2] + 0.9], [W[0] + 0.35, W[1] - 3.1, W[2] + 2], 0.42, 0.32), 0.45);
  };
  const hair = (x, y, z) => {
    let d = Math.max(ellipsoid(x, y, z, [0, 60.4, -0.35], male ? [3.12, 3.62, 3.72] : [3.2, 3.7, 3.85]), (61.9 - y) * 0.5 + (z - 1.7) * 0.86, (male ? 57.6 : 56.8) - y);
    if (!male) d = Math.min(d, ellipsoid(x, y, z, [0, 62, -4.1], [1.75, 1.7, 1.6]));
    return d;
  };
  const head = (x, y, z) => {
    let d = limb(x, y, z, [0, 50.8, -0.9], [0, 57, -0.3], male ? 2.55 : 1.85, male ? 2.3 : 1.7);
    d = smin(d, limb(x, y, z, [0, 53.8, -1], [shoulder * 0.8, 50.9, -0.5], male ? 1.7 : 1.15, male ? 1.25 : 1), 2.2);
    let h = smin(ellipsoid(x, y, z, [0, 60.2, -0.25], [2.85, 3.3, 3.4]), ellipsoid(x, y, z, [0, 57.9, 0.85], male ? [2.35, 2.8, 2.45] : [2.05, 2.75, 2.3]), 1.6);
    h += 0.36 * bell(x - 1.15, 0.75) * bell(y - 59.5, 0.6) * ramp(z, 1.5, 2.5);
    h = smin(h, limb(x, y, z, [0, 59.6, 2.9], [0, 58.45, 3.5], 0.26, 0.4), 0.45);
    h = smin(h, ellipsoid(x, y, z, [0, 57.1, 2.75], [0.8, 0.32, 0.5]), 0.35);
    h = smin(h, ellipsoid(x, y, z, [2.8, 59, -0.2], [0.35, 0.85, 0.55]), 0.25);
    return smin(d, h, 0.7);
  };
  const all = (x, y, z) => {
    let d = core(x, y, z);
    if (y > 22 && y < 55) d = smin(d, arm(x, y, z), y > 42 ? 1.1 : 0.4);
    if (y > 46) d = smin(d, head(x, y, z), 1.4);
    if (y > 54) d = Math.min(d, hair(x, y, z));
    return d;
  };
  return { ...b, all, core, arm };
}

function makeBody(m, shoulder, male) {
  const [hA, hB] = ellipse(m.hip * 0.97, 0.76), [wA, wB] = ellipse(m.waist, 0.74), [cA, cB] = ellipse(m.chest * (male ? 0.965 : 0.95), male ? 0.69 : 0.72);
  const torsoAt = profile([
    [26.5, hA * 0.55, hB * 0.6], [29.6, hA * 0.93, hB * 0.9], [32.6, hA, hB], [36.2, mix(hA, wA, 0.55), mix(hB, wB, 0.55)], [39.5, wA, wB],
    [42.6, mix(wA, cA, 0.55), mix(wB, cB, 0.6)], [45.6, cA, cB], [49, cA * (male ? 1.03 : 0.99), cB * (male ? 0.9 : 0.86)],
    [51.4, shoulder * 0.86, male ? 3.4 : 2.9], [53.4, male ? 3.3 : 2.5, male ? 2.6 : 2.1],
  ]);
  const tR = m.thigh / (2 * Math.PI), aR = m.arm / (2 * Math.PI);
  const legX = clamp(tR + 0.12, 3.3, Math.max(3.4, hA - tR * 0.82));
  const legAt = profile([
    [2, 1.3, 2.9], [4, 1.42, 3.0], [11.5, 1.2 + tR * 0.32, 3.2], [16.8, 0.95 + tR * 0.4, 3.35], [21.5, tR * 0.86, mix(3.4, legX, 0.6)],
    [26.5, tR, legX], [29.5, tR * 0.9, legX], [33, tR * 0.5, legX], [36, tR * 0.2, legX],
  ]);
  const S = [shoulder - 0.9, 50, -0.2], E = [shoulder + 3, 39.6, -0.5], W = [shoulder + 5.7, 30.6, 0.9], H = [shoulder + 6.7, 26.6, 1.7];
  const U = [mix(S[0], E[0], 0.45), mix(S[1], E[1], 0.45), mix(S[2], E[2], 0.45)];
  const bust = 2.75 * (m.chest / 37);

  const torso = (x, y, z) => {
    const [, a, b] = torsoAt(y);
    let d = (Math.sqrt(x * x / (a * a) + z * z / (b * b)) - 1) * Math.min(a, b);
    d = Math.max(d, y - 53.4, 27.6 - y);
    if (male) { // flat, wide chest and a smaller seat
      d = smin(d, ellipsoid(x, y, z, [cA * 0.42, 46.8, cB * 0.53], [cA * 0.48, 3.4, cB * 0.45]), 2);
      return smin(d, ellipsoid(x, y, z, [hA * 0.42, 31.6, -hB * 0.36], [hA * 0.48, 3.5, hB * 0.65]), 2.2);
    }
    d = smin(d, ellipsoid(x, y, z, [cA * 0.44, 45.4, cB - bust * 0.62], [bust, bust * 0.95, bust * 0.95]), 1.8);
    return smin(d, ellipsoid(x, y, z, [hA * 0.42, 31.4, -hB * 0.36], [hA * 0.52, 4, hB * 0.7]), 2.4);
  };
  const leg = (x, y, z) => {
    const [, r, cx] = legAt(y);
    const zc = y < 17 ? -0.5 * Math.sin((clamp(y, 2, 17) - 2) / 15 * Math.PI) : 0;
    const d = Math.max(Math.hypot(x - cx, z - zc) - r, y - 36, 1.4 - y);
    return smin(d, ellipsoid(x, y, z, [3.1, 1, 1.7], [1.5, 1.1, 3.9]), 1.3);
  };
  const arm = (x, y, z) => {
    let d = limb(x, y, z, S, U, aR * (male ? 1.24 : 1.12), aR);
    d = smin(d, limb(x, y, z, U, E, aR, 0.55 + aR * 0.5), 0.5);
    d = smin(d, limb(x, y, z, E, W, 0.6 + aR * 0.5, 0.95), 0.5);
    return smin(d, limb(x, y, z, W, H, 0.85, 0.75), 0.7);
  };
  const core = (x, y, z) => (y < 40 ? smin(torso(x, y, z), leg(x, y, z), 2.2) : torso(x, y, z));
  const all = (x, y, z) => {
    let d = core(x, y, z);
    if (y > 24 && y < 55) d = smin(d, arm(x, y, z), 1.1);
    if (y > 47) {
      d = smin(d, limb(x, y, z, [0, 51, -0.4], [0, 56.5, 0], male ? 2.75 : 2.1, male ? 2.4 : 1.9), 1.6);
      d = smin(d, ellipsoid(x, y, z, [0, 59.4, 0.35], [male ? 3.1 : 2.95, 4, 3.5]), 0.9);
      if (male) { // squarer jaw, short hair
        d = smin(d, ellipsoid(x, y, z, [0, 57.2, 1], [2.45, 1.7, 2.5]), 0.8);
        d = smin(d, ellipsoid(x, y, z, [0, 60.9, 0.1], [3.14, 2.75, 3.5]), 0.6);
      } else d = smin(d, ellipsoid(x, y, z, [0, 61.6, -3], [1.9, 1.9, 1.9]), 0.5); // hair bun
    }
    return d;
  };
  const base = { all, core, leg, arm, arm0: arm, legX, U, S, E, W, cA, hA, tR, aR, extent: Math.max(H[0] + 2, hA + 2), depth: Math.max(hB, cB, wB) + 4.5 };
  return lifelike(base, m, shoulder, male);
}

// Surface nets: turns the distance function into a smooth mesh.
function buildGeometry(THREE, body, cell) {
  const nx = Math.ceil(body.extent / cell), nz = Math.ceil(body.depth / cell), ny = Math.ceil(65.5 / cell);
  const X = 2 * nx + 1, Y = ny + 1, Z = 2 * nz + 1, y0 = -1;
  const val = new Float32Array(X * Y * Z);
  const id = (i, j, k) => i + X * (j + Y * k);
  // Look at blocks of 4 cells first, and only measure every point in blocks near the surface
  const N = 4, near = N * cell * 0.87 + 0.75;
  for (let kb = 0; kb < Z; kb += N) for (let jb = 0; jb < Y; jb += N) for (let ib = 0; ib <= nx; ib += N) {
    const h = (N - 1) / 2, mid = body.all((ib + h) * cell, y0 + (jb + h) * cell, (kb + h - nz) * cell), far = Math.abs(mid) > near;
    for (let k = kb; k < Math.min(kb + N, Z); k++) for (let j = jb; j < Math.min(jb + N, Y); j++) for (let i = ib; i < Math.min(ib + N, nx + 1); i++) {
      const v = far ? mid : body.all(i * cell, y0 + j * cell, (k - nz) * cell);
      val[id(nx + i, j, k)] = v; val[id(nx - i, j, k)] = v;
    }
  }
  const vert = new Int32Array(X * Y * Z).fill(-1), pos = [], idx = [];
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    const v = C.map(c => val[id(i + c[0], j + c[1], k + c[2])]);
    const inside = v.filter(q => q < 0).length;
    if (!inside || inside === 8) continue;
    let n = 0, sx = 0, sy = 0, sz = 0;
    for (const [a, b] of ED) {
      if ((v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]); n++;
      sx += mix(C[a][0], C[b][0], t); sy += mix(C[a][1], C[b][1], t); sz += mix(C[a][2], C[b][2], t);
    }
    vert[id(i, j, k)] = pos.length / 3;
    pos.push((i + sx / n - nx) * cell, y0 + (j + sy / n) * cell, (k + sz / n - nz) * cell);
  }
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) {
    const s = val[id(i, j, k)] < 0;
    if (s !== val[id(i + 1, j, k)] < 0) quad(vert[id(i, j - 1, k - 1)], vert[id(i, j, k - 1)], vert[id(i, j, k)], vert[id(i, j - 1, k)], !s);
    if (s !== val[id(i, j + 1, k)] < 0) quad(vert[id(i - 1, j, k - 1)], vert[id(i - 1, j, k)], vert[id(i, j, k)], vert[id(i, j, k - 1)], !s);
    if (s !== val[id(i, j, k + 1)] < 0) quad(vert[id(i - 1, j - 1, k)], vert[id(i, j - 1, k)], vert[id(i, j, k)], vert[id(i - 1, j, k)], !s);
  }
  // Normals from the distance function itself: smoother than averaging faces
  const nor = new Float32Array(pos.length), e = 0.25;
  const f = (x, y, z) => body.all(Math.abs(x), y, z);
  for (let q = 0; q < pos.length; q += 3) {
    const x = pos[q], y = pos[q + 1], z = pos[q + 2];
    const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e);
    const l = Math.hypot(a, b, c) || 1; nor[q] = a / l; nor[q + 1] = b / l; nor[q + 2] = c / l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

// A tape-measure ring that hugs the surface at one measuring point
function ringPoints(body, area) {
  const N = 72, pts = [];
  let centre, u, w, fn;
  if (area === 'arm') {
    const d = [body.E[0] - body.S[0], body.E[1] - body.S[1]], l = Math.hypot(...d);
    centre = body.U; u = [-d[1] / l, d[0] / l, 0]; w = [0, 0, 1]; fn = body.arm;
  } else {
    centre = [area === 'thigh' ? body.legX : 0, LEVEL[area], 0]; u = [1, 0, 0]; w = [0, 0, 1];
    fn = area === 'thigh' ? body.leg : (x, y, z) => body.core(Math.abs(x), y, z);
  }
  for (let i = 0; i < N; i++) {
    const t = i / N * Math.PI * 2, d = u.map((q, k) => q * Math.cos(t) + w[k] * Math.sin(t));
    let lo = 0, hi = 18;
    for (let s = 0; s < 18; s++) {
      const r = (lo + hi) / 2;
      if (fn(centre[0] + d[0] * r, centre[1] + d[1] * r, centre[2] + d[2] * r) < 0) lo = r; else hi = r;
    }
    const p = centre.map((c, k) => c + d[k] * (lo + 0.12));
    if (area === 'arm' || area === 'thigh') p[0] = -p[0]; // the side its label sits on
    pts.push(p);
  }
  return pts;
}

const fill = (m, other, sex) => Object.fromEntries(Object.entries(TYPICAL[sex]).map(([k, v]) => [k, Number(m?.[k]) || Number(other?.[k]) || v]));

// Dark body with glowing slices, and a bright line that sweeps up it like a scanner
function scanSkin(THREE, sweep) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 1 });
  mat.onBeforeCompile = sh => {
    sh.uniforms.sweep = sweep;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH; uniform float sweep;').replace('#include <opaque_fragment>', `
      float edge = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.2);
      float w = fwidth(vH) / 0.85, line = 1.0 - smoothstep(0.07, 0.07 + w * 1.5, abs(fract(vH / 0.85) - 0.5));
      float under = sweep - vH, beam = exp(-under * under * 3.0) + (under > 0.0 ? exp(-under * 0.35) * 0.35 : 0.0);
      outgoingLight = vec3(0.035, 0.038, 0.05) + vec3(1.0, 0.90, 0.72) * (line * 0.42 + edge * 0.75) + vec3(0.92, 0.72, 0.36) * beam * (0.35 + line * 0.8);
      #include <opaque_fragment>`);
  };
  return mat;
}

export async function mountBody(box, { start, now, labels, sex }) {
  const THREE = await import(THREE_URL);
  const male = sex === 'male', kind = male ? 'male' : 'female', from = fill(start, now, kind), to = fill(now, start, kind);
  const shoulder = male ? clamp(8.7 + (from.chest - 41) * 0.11, 8, 10.8) : clamp(7.4 + (from.chest - 37) * 0.1, 6.8, 9.5); // same skeleton for both, so only the shape differs
  const A = makeBody(from, shoulder, male), B = makeBody(to, shoulder, male);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `3D ${kind} body made from your measurements. Drag to turn it.`);
  box.append(canvas);
  const lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  lines.classList.add('b-lines'); box.append(lines);

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 1, 500);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9aea6, 1.7));
  const key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(30, 70, 60); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 0.8); rim.position.set(-50, 40, -40); scene.add(rim);
  const root = new THREE.Group(); scene.add(root);

  const CELL = 0.5, sweep = { value: -99 };
  const nowMesh = new THREE.Mesh(buildGeometry(THREE, B, CELL), scanSkin(THREE, sweep));
  const startSolid = new THREE.Mesh(buildGeometry(THREE, A, CELL), nowMesh.material);
  const ghost = new THREE.Mesh(startSolid.geometry, new THREE.MeshStandardMaterial({ color: 0xc4262b, roughness: 1, side: THREE.BackSide, transparent: true, opacity: 0.6, depthWrite: false, emissive: 0xd02a30, emissiveIntensity: 0.8 }));
  ghost.renderOrder = 2;
  root.add(nowMesh, startSolid, ghost);

  const tape = new THREE.MeshStandardMaterial({ color: 0xe3c684, roughness: 0.5 });
  const ringMesh = (pts, mat, r) => new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), true), 96, r, 6, true), mat);
  const areas = labels.map(l => l.area);
  const nowRings = new THREE.Group(), startRings = new THREE.Group();
  const anchor = {};
  for (const a of areas) {
    const p = ringPoints(B, a);
    nowRings.add(ringMesh(p, tape, 0.2));
    startRings.add(ringMesh(ringPoints(A, a), tape, 0.2));
    anchor[a] = p.map(q => new THREE.Vector3(...q));
  }
  root.add(nowRings, startRings);

  const tags = labels.map(l => {
    const el = document.createElement('div');
    el.className = `b-tag ${SIDE[l.area]}`; el.innerHTML = l.html; box.append(el);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line'); lines.append(line);
    return { el, line, area: l.area };
  });

  let yaw = 0.45, dragging = null, touched = matchMedia('(prefers-reduced-motion: reduce)').matches, raf = 0, dead = false, W = 0, H = 0;
  const v = new THREE.Vector3();
  function size() {
    W = box.clientWidth; H = box.clientHeight;
    if (!W || !H) return;
    renderer.setSize(W, H); cam.aspect = W / H;
    lines.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const dist = Math.max(36 / Math.tan(13 * Math.PI / 180), 23 / Math.tan(13 * Math.PI / 180) / cam.aspect);
    cam.position.set(0, 35, dist); cam.lookAt(0, 31.5, 0); cam.updateProjectionMatrix();
    draw();
  }
  function draw() {
    root.rotation.y = yaw; root.updateMatrixWorld();
    renderer.render(scene, cam);
    const spots = tags.map(t => {
      const left = t.el.classList.contains('left');
      let bx = left ? 1e9 : -1e9, by = 0;
      for (const p of anchor[t.area]) {
        v.copy(p).applyMatrix4(root.matrixWorld).project(cam);
        const sx = (v.x + 1) / 2 * W;
        if (left ? sx < bx : sx > bx) { bx = sx; by = (1 - v.y) / 2 * H; }
      }
      return { t, left, bx, by, y: by };
    }).sort((a, b) => a.by - b.by);
    for (const left of [true, false]) { // keep labels from touching
      const col = spots.filter(q => q.left === left);
      for (let i = 1; i < col.length; i++) {
        const gap = 48 - (col[i].y - col[i - 1].y);
        if (gap > 0) { col[i - 1].y -= gap / 2; col[i].y += gap / 2; }
      }
    }
    for (const { t, left, bx, by, y } of spots) {
      t.el.style.top = `${y}px`;
      t.line.setAttribute('x1', left ? t.el.offsetWidth + 6 : W - t.el.offsetWidth - 6);
      t.line.setAttribute('x2', bx); t.line.setAttribute('y1', y); t.line.setAttribute('y2', by);
    }
  }
  function spin() {
    if (dead || touched) return;
    if (!box.isConnected) return api.dispose();
    yaw = 0.45 + Math.sin(performance.now() / 2600) * 0.55; sweep.value = performance.now() / 1000 * 16 % 95 - 12; draw(); raf = requestAnimationFrame(spin);
  }
  canvas.addEventListener('pointerdown', e => { touched = true; sweep.value = -99; dragging = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (dragging === null) return; yaw += (e.clientX - dragging) * 0.011; dragging = e.clientX; draw(); });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => { dragging = null; });
  const ro = new ResizeObserver(size); ro.observe(box);

  const api = {
    setMode(mode) {
      nowMesh.visible = mode !== 'start'; startSolid.visible = mode === 'start'; ghost.visible = mode === 'compare';
      nowRings.visible = mode !== 'start'; startRings.visible = mode === 'start';
      draw();
    },
    turn(by) { touched = true; sweep.value = -99; yaw += by; draw(); },
    dispose() {
      if (dead) return; dead = true; cancelAnimationFrame(raf); ro.disconnect();
      root.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); renderer.dispose(); renderer.forceContextLoss();
    },
  };
  size(); api.setMode('compare'); spin();
  return api;
}
