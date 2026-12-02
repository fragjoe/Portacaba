// Portline's port map: the plan-to-world projection and the small geometry/label helpers portmap/index.js builds the map with.
import * as THREE from 'three';
import {canvasTex} from '../../airport-shared/gse.js';
import {WATER} from '../infra.js';

const PI = Math.PI;
export const PX = 6;
/** plan pixels (reports/img drawings) -> world x, z */
export const P = (px, py) => [(px - 332) * PX, (py - 385) * PX];

// ---------------------------------------------------------------- the coastline, as plan pixels
// the headland and the city bay are splines; the finger piers and the south quay are straight
const COAST = [
  ['line', [[-400, 900], [-400, 445], [40, 440]]],
  ['spline', [[110, 420], [140, 360], [150, 290], [170, 220], [200, 165], [235, 135], [258, 145], [240, 190], [225, 250], [215, 320], [210, 375], [215, 385]]],
  ['line', [[245, 385], [245, 290], [275, 290], [275, 385], [307, 385], [307, 290], [357, 290], [357, 385], [389, 385], [389, 290], [427, 290], [427, 385], [500, 385], [500, 305]]],
  ['spline', [[535, 290], [580, 300], [605, 278], [640, 272], [700, 268]]],
  ['line', [[1000, 268], [1000, 900]]],
];

export function landShape() {
  const s = new THREE.Shape();
  const v = (p) => {
    const [x, z] = P(...p);
    return new THREE.Vector2(x, -z);
  };
  let first = true;
  for (const [kind, pts] of COAST) {
    if (kind === 'line') {
      for (const p of pts) {
        const q = v(p);
        if (first) s.moveTo(q.x, q.y), (first = false);
        else s.lineTo(q.x, q.y);
      }
    } else s.splineThru(pts.map(v));
  }
  s.closePath();
  return s;
}

/** a label floating over the map: a white pill with dark text, facing the camera at a constant size on screen */
export function labelSprite(text, {size = 1, color = '#1f2433', bg = 'rgba(255,255,255,0.94)'} = {}) {
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = '700 60px Inter, system-ui, sans-serif';
  const W = Math.ceil(probe.measureText(text).width + 76);
  const H = 104;
  const tex = canvasTex(`map-label|${text}|${color}|${bg}`, W, H, (g, w, h) => {
    g.font = '700 60px Inter, system-ui, sans-serif';
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(4, 4, w - 8, h - 8, (h - 8) / 2);
    g.fill();
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 3);
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, depthTest: false, transparent: true, sizeAttenuation: false, toneMapped: false, fog: false}));
  const k = 0.022 * size;
  sp.scale.set((k * W) / H, k, 1);
  sp.userData.base = sp.scale.clone(); // the page scales labels down from this as the camera pulls out
  sp.renderOrder = 20;
  // GTAO would draw the sprite's box as a solid surface and darken it (it leaves points and lines out)
  sp.isLine2 = true;
  return sp;
}

/** a dashed outline on the water: a closed loop of plan points, or a circle */
export function dashed(points, color = '#3c4a7a', y = WATER + 0.4) {
  const g = new THREE.BufferGeometry().setFromPoints(points.map(([x, z]) => new THREE.Vector3(x, y, z)));
  const line = new THREE.LineLoop(g, new THREE.LineDashedMaterial({color, dashSize: 24, gapSize: 16, transparent: true, opacity: 0.85}));
  line.computeLineDistances();
  return line;
}
export const rectPts = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export const circlePts = (cx, cz, r, n = 72) => Array.from({length: n}, (_, i) => [cx + r * Math.cos((i / n) * PI * 2), cz + r * Math.sin((i / n) * PI * 2)]);
