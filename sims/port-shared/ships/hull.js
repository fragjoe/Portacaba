import * as THREE from 'three';
import {TOY, toyMat} from '../../airport-shared/style.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => k * k * (3 - 2 * k);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);


// ================================================================ the hull form
/** a hull form from its main measures. L, B, T (draft), F (freeboard at the main deck). Shape factors, all 0..1 of L
 *  or B: bow (entry length), stern (run length), rake (stem rake at the keel), bilge (bilge radius), transom (width of
 *  the transom at the deck), rise (how far the stern bottom cuts up toward the transom, of T). flare widens the bow at
 *  deck level; entry sets how fine the waterlines are (2 = fine, 1.3 = full). sheer lifts the deck over the last
 *  sheerLen of the length.
 *  The bulbous bow is a body of its own, sized with Kracht's coefficients and joined to the hull with a soft fillet:
 *  bulb = protruding length past the forward perpendicular (the stem at the waterline) as a part of L (C_LPR, real
 *  ships 0.018-0.031; true: 0.025, false: none), bulbB = its breadth as a part of B (C_BB, 0.17-0.20), bulbZ = the
 *  height of its foremost point above the keel as a part of T (C_ZB, 0.35-0.55). Its section is an upright oval,
 *  round on top and narrowing to a soft V below; its nose is round in plan and in profile, and in profile it sweeps
 *  back up into the stem and down into the forefoot. The top stays well under the waterline. */
export function hullForm({L, B, T, F, xa = -L / 2, bow = 0.2, stern = 0.15, rake = 0.05, bilge = 0.1, deadrise = 0, transom = 0.8, rise = 0.6, flare = 1, entry = 2, sheer = 0, sheerLen = 0.14, sternSheer = 0, smoothSheer = false, sternChine = 0, quarter = null, sternRake = !quarter && L >= 100 ? 0.048 : 0, sternCorner = !quarter && L >= 100 ? 0.24 : 0, bulb = true, bulbB = 0.18, bulbZ = 0.45}) {
  const xf = xa + L;
  const D = T + F;
  const hb = B / 2;
  const xb = xf - bow * L;
  const xsb = xa + stern * L;
  // the stem without the bulb, and the forward perpendicular where it cuts the waterline
  const stem0 = (y) => xf - rake * L * Math.pow(1 - clamp((y + T) / D, 0, 1), 1.5);
  const FP = stem0(0);
  // the bulb: tip at (xT, yc), half-breadth ba, cU above the tip and cD reaching flush to the keel (-T).
  // bulbCurve stays C0/C1 past yTop so smax() sculpts a smooth concave throat into stem0() with zero notch;
  // high-power superellipse (u^4.5 below, u^3.6 above) keeps the nose full and vertical and the bottom flush at -T.
  const C_LPR = bulb === false ? 0 : bulb === true ? 0.025 : bulb;
  const LPR = C_LPR * L;
  const yc = -T + bulbZ * T;
  const cU = 0.44 * T;
  const cD = Math.max(0.15 * T, bulbZ * T);
  const ba = (bulbB * B) / 2;
  const xT = FP + LPR;
  const yTop = yc + cU;
  const nU = Math.max(0.5, xT - stem0(yTop));
  const nD = Math.max(0.5, xT - stem0(-T));
  const rN = 1.65 * ba;
  const smax = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.max(a, b) + h * h * k * 0.25;
  };
  /** continuous bulb centerline profile (extends smoothly aft above yTop so smax has no step) */
  const bulbCurve = (y) => {
    if (LPR <= 0) return -Infinity;
    if (y >= yc) {
      const u = (y - yc) / cU;
      return u <= 1 ? xT - nU * Math.pow(u, 3.4) : stem0(yTop) - (y - yTop) * 3.0;
    }
    const u = (yc - y) / cD;
    return u <= 1 ? xT - nD * Math.pow(u, 4.4) : -Infinity;
  };
  const bulbFront = (y) => {
    const bc = bulbCurve(y);
    return bc === -Infinity ? -Infinity : smax(bc, stem0(y), 0.18 * T);
  };
  /** a half-breadth W that starts at x = front and rounds out over its first r metres, in plan */
  const nose = (W, front, x, r) => {
    const d = front - x;
    if (!(d > 0) || W <= 0) return 0;
    const k = 1 - Math.min(d / r, 1);
    return W * Math.sqrt(1 - k * k);
  };
  /** the bulb's half-breadth at (x, y): deep rounded nose, flat-keeled lower fullness, broad fillet neck */
  const bulbW = (x, y) => {
    if (LPR <= 0 || x < xb) return 0;
    const up = y >= yc;
    const u = (y - yc) / (up ? cU : cD);
    const au = Math.abs(u);
    const oval = au >= 1 ? 0 : ba * Math.pow(Math.max(0, 1 - Math.pow(au, up ? 2.6 : 4.2)), 0.46);
    const wn = ba * 0.62 * Math.exp(-Math.max(0, au - 0.72) * (up ? 1.55 : 2.0));
    return Math.max(nose(oval, bulbFront(y), x, rN), nose(wn, stem0(y), x, 2.4 * wn));
  };
  const stemX = (y) => {
    const bc = bulbCurve(y);
    return bc === -Infinity ? stem0(y) : smax(bc, stem0(y), 0.18 * T);
  };
  const sternT = (x) => clamp((xsb - x) / (xsb - xa), 0, 1);
  const bottom = (x) => -T + rise * T * smooth(sternT(x));
  const ybEnd = -T + rise * T;
  const yTopS = F + sternSheer;
  /** curved/raked stern transom contour in side view (slopes gently from deck, then sweeps forward in counter arch) */
  const sternX = (y) => {
    if (!sternRake) return xa;
    const u = clamp((y - ybEnd) / Math.max(0.5, yTopS - ybEnd), 0, 1);
    const upper = 0.08 * (1 - u);
    const arch = Math.pow(clamp((0.48 - u) / 0.48, 0, 1), 1.55);
    return xa + sternRake * L * (upper + 0.92 * arch);
  };
  // the foredeck: a genuine two-level deck, not a ramp or even an eased curve — the main/cargo deck sits flat at F
  // aft of the break, the forecastle deck sits flat at F + sheer forward of it, and the two snap together over a
  // short, almost-vertical run (breakW) right at the break, the way a real forecastle bulkhead is a wall, not a
  // slope. sheerLen now just places that break (as a fraction of L back from the stem); forecastle() puts its own
  // bulkhead plane and ladders at the same breakX so the fittings match the hull exactly.
  const breakX = xf - sheerLen * L;
  const breakW = Math.max(0.3, Math.min(0.8, sheerLen * L * 0.06));
  const deckY = (x) =>
    F +
    (smoothSheer
      ? sheer * Math.pow(clamp((x - breakX) / Math.max(0.01, xf - breakX), 0, 1), 1.75)
      : sheer * smooth(clamp((x - breakX) / breakW + 0.5, 0, 1))) +
    sternSheer * Math.pow(sternT(x), 2);
  const w = (x, y) => {
    const yb = bottom(x);
    if (y < yb - 1e-6) return 0;
    const h = clamp((y + T) / D, 0, 1);
    const r = bilge * B;
    const drLoc = deadrise * T * (1 - 0.5 * sternT(x));
    const d0 = Math.max(0, hb - r);
    const zh = y - yb;
    let ww = hb;
    if (zh < drLoc + r) {
      if (drLoc > 1e-4 && zh < drLoc) ww = d0 * Math.pow(zh / drLoc, 0.85);
      else {
        const zhb = zh - drLoc;
        ww = d0 + Math.sqrt(Math.max(0, r * r - (r - zhb) * (r - zhb)));
      }
    }
    if (x > xb) {
      const t = clamp((x - xb) / Math.max(0.01, stem0(y) - xb), 0, 1);
      const q = lerp(1.22, 0.92, Math.pow(h, 1.45));
      ww *= Math.pow(Math.max(0, 1 - Math.pow(t, lerp(entry, entry + flare * 1.15, Math.pow(h, 1.25)))), q);
    }
    if (x < xsb) {
      const xEnd = sternX(y);
      if (x < xEnd - 1e-4) return 0;
      const t = clamp((xsb - x) / Math.max(0.5, xsb - xEnd), 0, 1);
      const hBot = clamp((rise * T) / D, 0, 0.85);
      const hT = Math.max(0, hBot - 0.06);
      const k = smooth(clamp((h - hT) / Math.max(0.05, 1 - hT), 0, 1));
      const wt = transom * lerp(sternChine, 1, k);
      const taper = 1 - Math.pow(t, 1.75) * (1 - wt);
      const cornerCurve = sternCorner > 0 ? 1 - sternCorner * Math.pow(smooth(clamp((t - 0.58) / 0.42, 0, 1)), 1.35) * lerp(0.55, 1.0, k) : 1;
      ww *= taper * cornerCurve;
    }
    ww = Math.max(0, ww);
    // the bulb joins the hull through a broad smooth naval fillet (2.8-norm union avoids shoulder ripples/creases)
    const wb = bulbW(x, y);
    return wb > 0 ? Math.pow(Math.pow(ww, 2.8) + Math.pow(wb, 2.8), 1 / 2.8) : ww;
  };
  const wR = (x, y) => {
    const ww = w(x, y);
    if (!quarter || x > xa + quarter.xLen) return ww;
    const t = clamp((x - xa) / quarter.xLen, 0, 1);
    return Math.min(ww, lerp(quarter.z0, w(xa + quarter.xLen, y), t));
  };
  // stations: xa..xf, clustered at both ends. In the bow (past xb) a station stretches, height by height, so it ends on
  // the stem line at every height: mx(x, y). The last station is the stem itself, the bulb's nose included, and the
  // skin never splits where the bulb and the bow above it part company.
  const N = 120;
  const xs = Array.from({length: N + 1}, (_, i) => xa + L * (0.5 - 0.5 * Math.cos((PI * i) / N)));
  if (quarter) {
    xs.push(xa + quarter.xLen);
    xs.sort((a, b) => a - b);
    for (let i = xs.length - 1; i > 0; i--) if (Math.abs(xs[i] - xs[i - 1]) < 1e-4) xs.splice(i, 1);
  }
  // with a bulb, the last stretch of the bow gets extra stations: the bulb's shoulder needs them to stay smooth
  if (LPR > 0) {
    const fine = [];
    const lastIdx = xs.length - 1;
    for (let i = 0; i < lastIdx; i++) {
      fine.push(xs[i]);
      if (xs[i] > xb) for (let k = 1; k < 3; k++) fine.push(lerp(xs[i], xs[i + 1], k / 3));
    }
    fine.push(xs[lastIdx]);
    xs.splice(0, xs.length, ...fine);
  }
  const mx = (x, y) => {
    if (x > xb) return xb + ((x - xb) * (stemX(y) - xb)) / (xf - xb);
    if (sternRake && x < xsb) return xsb - ((xsb - x) * (xsb - sternX(y))) / (xsb - xa);
    return x;
  };
  // rows: the heights of the skin's rings, denser where the stem line runs flat (round the bulb's top and bottom) and
  // over the bilge, so the loft follows the bulb's outline instead of cutting across it
  const YN = 800;
  const gy0 = -T - 0.01;
  const gy1 = F + Math.max(0, sheer) + 1;
  const G = new Float64Array(YN + 1);
  for (let i = 1; i <= YN; i++) {
    const ya = gy0 + ((gy1 - gy0) * (i - 1)) / YN;
    const yb2 = gy0 + ((gy1 - gy0) * i) / YN;
    const slope = Math.abs(stemX(yb2) - stemX(ya)) / (yb2 - ya);
    G[i] = G[i - 1] + (1 + Math.min(18, 1.4 * slope) + (yb2 < -T + deadrise * T + bilge * B * 1.4 ? 1.8 : 0)) * (yb2 - ya);
  }
  const gAt = (y) => {
    const f = clamp((y - gy0) / (gy1 - gy0), 0, 1) * YN;
    const i = Math.min(YN - 1, Math.floor(f));
    return lerp(G[i], G[i + 1], f - i);
  };
  const yAt = (g) => {
    let a = 0;
    let b = YN;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (G[m] < g) a = m;
      else b = m;
    }
    const k = G[b] > G[a] ? (g - G[a]) / (G[b] - G[a]) : 0;
    return gy0 + ((gy1 - gy0) * (a + clamp(k, 0, 1))) / YN;
  };
  /** n + 1 ring heights from hi down to lo */
  const rows = (lo, hi, n) => {
    const g0 = gAt(lo);
    const g1 = gAt(hi);
    return Array.from({length: n + 1}, (_, j) => (j === 0 ? hi : j === n ? lo : yAt(g1 - ((g1 - g0) * j) / n)));
  };
  const params = {bow, stern, rake, bulb: C_LPR, bulbB, bulbZ, flare, entry, sheer, sheerLen, bilge, deadrise, transom, rise};
  // return stem0 alongside stemX so the stem bar only traces the upper stem above the bulb (never across the bulb)
  return {L, B, T, F, D, xa, xf, xb, xsb, hb, w, wR, quarter, bottom, deckY, stemX, stem0, sternX, xs, mx, rows, bulb: LPR > 0, bulbTop: yTop, bilgeR: bilge * B, deadrise, FP, sheerLen, breakX, params};
}

/** a cache-key suffix for hull overrides (empty for the ship as designed) */
export const hullKey = (h) => (h && Object.keys(h).length ? '|' + JSON.stringify(h) : '');

/** one horizontal band of the hull's skin, from y0 to y1 (bottom: from the keel; top: up to the deck line) */
export function hullBand(H, y0, y1, {n = 6, bottom = false, top = false} = {}) {
  const pos = [];
  const idx = [];
  const R = (n + 1) * 2 + (bottom ? 1 : 0);
  const ring0 = [];
  for (const [si, x] of H.xs.entries()) {
    const hi = top ? H.deckY(H.mx(x, H.deckY(x))) : y1;
    const lo = Math.min(bottom ? H.bottom(x) : y0, hi);
    const ys = H.rows(lo, hi, n);
    const ring = [];
    for (const y of ys) {
      const xx = H.mx(x, y);
      ring.push([xx, y, H.wR(xx, y)]);
    }
    if (bottom) ring.push([H.mx(x, lo), lo, 0]);
    for (let j = n; j >= 0; j--) {
      const xx = H.mx(x, ys[j]);
      ring.push([xx, ys[j], -H.w(xx, ys[j])]);
    }
    for (const p of ring) pos.push(...p);
    if (si === 0) ring0.push(...ring);
  }
  for (let i = 0; i < H.xs.length - 1; i++) {
    for (let k = 0; k < R - 1; k++) {
      const a = i * R + k;
      idx.push(a, a + 1, a + 1 + R, a, a + 1 + R, a + R);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // the transom: horizontal strip quads matching left & right ring0 heights (note rows run hi -> lo, so wind for -x outward normal)
  const tp = [];
  for (let k = 0; k < n; k++) {
    const s0 = ring0[k];
    const s1 = ring0[k + 1];
    const p0 = ring0[R - 1 - k];
    const p1 = ring0[R - 2 - k];
    tp.push(...s0, ...p0, ...p1, ...s0, ...p1, ...s1);
  }
  if (bottom) {
    tp.push(...ring0[0], ...ring0[n + 1], ...ring0[R - 1]);
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3));
  tg.computeVertexNormals();
  return [g, tg];
}

/** the main deck as a strip over the stations, slightly inset */
export function hullDeck(H, inset = 0.15) {
  const pos = [];
  const idx = [];
  for (const x0 of H.xs) {
    const x = H.mx(x0, H.deckY(x0));
    const y = H.deckY(x);
    const wr = Math.max(0, H.wR(x, y) - inset);
    const wl = Math.max(0, H.w(x, y) - inset);
    pos.push(x, y + 0.02, wr, x, y + 0.02, -wl);
  }
  for (let i = 0; i < H.xs.length - 1; i++) {
    const r = 2 * i;
    const l = r + 1;
    idx.push(r, r + 2, l, l, r + 2, l + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** lowest hull surface height y at (x, z) by stepping up from H.bottom(x) */
export function hullYAt(H, x, z) {
  const az = Math.abs(z);
  const yb = H.bottom(x);
  const wb = H.w(x, yb);
  if (wb > 1e-4 && az <= wb + 0.02) return yb;
  let lo = yb;
  let hi = H.deckY(x);
  if (H.w(x, hi) <= 1e-4 || az >= H.w(x, hi)) return hi;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) * 0.5;
    const wm = H.w(x, mid);
    if (wm > 1e-4 && wm >= az) hi = mid;
    else lo = mid;
  }
  return hi;
}
