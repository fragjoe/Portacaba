// Portline's water: the port's world-frame constants and the layered see-through water with drifting ripples.
// World frame: x along the quay, the quay edge at z = QUAY_Z, water toward -z, the land toward +z. The quay top
// is y = 0, the water surface y = WATER.
//
//   buildToyWater({w, d, cx, cz}) -> {group, tick(t)} the layered see-through water with drifting ripples
import * as THREE from 'three';
import {canvasTex} from '../../airport-shared/gse.js';

const PI = Math.PI;

export const QUAY_Z = -40;
// the water 4.2 m under the quay top (a real container quay stands 3-5 m above the water)
export const WATER = -4.2;
export const PORT_COLORS = {
  water: '#284554',
  waterDeep: '#1f3542',
  waterFloor: '#182934',
  concrete: '#aca9a2',
  cope: '#d49b27',
  rail: '#3d4149',
  hull: '#25354d',
  hullLight: '#2f486d',
  boot: '#dcdcd8',
  rubber: '#1d2026',
};
const PC = PORT_COLORS;

/** the water, w x d centred on (cx, cz): see buildToyQuay. Returns {group, tick(t)} */
export function buildToyWater({w = 2400, d = 900, cx = 0, cz = QUAY_Z - 450} = {}) {
  const group = new THREE.Group();
  // the water, see-through near the top: an opaque deep floor 5 m down, three thin tinted layers between it and the
  // surface so a hull fades bluer the deeper it goes, the surface itself half clear, and a soft swell and glint texture
  // over it that drifts with t
  const plane = (y, mat, shadow = false) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), mat);
    m.position.set(cx, y, cz);
    m.receiveShadow = shadow;
    m.renderOrder = 1;
    group.add(m);
    return m;
  };
  const tint = (color, opacity, rough = 0.28, metal = 0) =>
    new THREE.MeshStandardMaterial({color, roughness: rough, metalness: metal, transparent: true, opacity, depthWrite: false});
  plane(WATER - 5, new THREE.MeshStandardMaterial({color: PC.waterFloor, roughness: 0.92}));
  for (const [i, d] of [3.6, 2.2, 1.0].entries()) plane(WATER - d, tint(PC.waterDeep, 0.36 + i * 0.05, 0.32)).renderOrder = 1 + i;
  plane(WATER, tint(PC.water, 0.62, 0.16, 0.08), true).renderOrder = 5;
  // the surface texture, two tiling layers (every mark is drawn wrapped so the tile has no seam):
  // swell = broad soft patches a little lighter and darker than the water, so it never reads as one flat colour;
  // glints = fine soft highlights of many lengths and strengths, the sun catching the wave crests
  const wrap = (w, h, x, y, r, draw) => {
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
      if (x + ox + r < 0 || x + ox - r > w || y + oy + r < 0 || y + oy - r > h) continue;
      draw(x + ox, y + oy);
    }
  };
  const swellTex = canvasTex('water-swell-ind', 512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    let s = 31;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 46; i++) {
      const x = rnd() * w, y = rnd() * h, r = 40 + rnd() * 110;
      const light = rnd() > 0.5;
      const a = 0.035 + rnd() * 0.05;
      wrap(w, h, x, y, r, (px, py) => {
        const gr = g.createRadialGradient(px, py, 0, px, py, r);
        gr.addColorStop(0, light ? `rgba(155,190,198,${a})` : `rgba(16,32,40,${a})`);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.save();
        g.translate(px, py);
        g.scale(1.8, 1); // stretched along the wind
        g.translate(-px, -py);
        g.beginPath();
        g.arc(px, py, r, 0, PI * 2);
        g.fill();
        g.restore();
      });
    }
  }, {repeat: true});
  const glintTex = (key, seed, n, alpha) => canvasTex(key, 512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    let s = seed;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    g.lineCap = 'round';
    g.filter = 'blur(1.2px)';
    // crests cluster loosely along wave rows; each is a small curved arc that thins out at both ends
    const rows = Array.from({length: 9}, () => rnd() * h);
    for (let i = 0; i < n; i++) {
      const x = rnd() * w;
      const y = rows[Math.floor(rnd() * rows.length)] + (rnd() - 0.5) * 34 + Math.sin(x / 40) * 6;
      const k = rnd();
      const l = 5 + k * k * 22; // mostly short, a few long
      const bend = -l * (0.18 + rnd() * 0.22); // arched like a crest
      const a = alpha * (0.2 + rnd() * 0.75);
      const lw = 0.8 + rnd() * 1.4;
      const col = rnd() > 0.35 ? '210,228,232' : '135,172,184';
      wrap(w, h, x, y, l + 6, (px, py) => {
        // a wide faint stroke and a narrow brighter one shorter in the middle: the arc tapers at its ends
        for (const [f, wd, aa] of [[0, lw, a * 0.5], [0.22, lw * 0.6, a]]) {
          g.lineWidth = wd;
          g.strokeStyle = `rgba(${col},${aa})`;
          g.beginPath();
          g.moveTo(px + l * f, py + bend * f * 1.6);
          g.quadraticCurveTo(px + l / 2, py + bend, px + l * (1 - f), py + bend * f * 1.6);
          g.stroke();
        }
      });
    }
  }, {repeat: true});
  const mats = [];
  const layer = (tex, rw, rd, y, order, opacity) => {
    tex.repeat.set(w / rw, d / rd);
    const mat = new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, opacity});
    mats.push(mat);
    plane(WATER + y, mat).renderOrder = order;
    return tex;
  };
  // the speeds follow the ship foam (buildWaterline runs its foam along the hull at ~0.8 m/s and pulses every ~5 s):
  // the near crests drift at that speed, the second wave train a little slower at an angle, the broad swell at half,
  // and the crests brighten and fade on the foam's beat, the two trains out of step, so the water and foam move as one
  const swell = layer(swellTex, 420, 300, 0.015, 6, 1);
  const g1 = layer(glintTex('water-glint-a-ind', 7, 170, 0.42), 70, 52, 0.025, 7, 0.7);
  const g2 = layer(glintTex('water-glint-b-ind', 19, 120, 0.3), 53, 41, 0.03, 8, 0.55);
  g2.rotation = 0.45; // a second wave train at an angle, so the crests don't all line up
  const v = (mps, tile) => mps / tile; // metres per second -> texture repeats per second
  const tick = (t) => {
    swell.offset.set(t * v(0.4, 420), t * v(0.25, 300));
    g1.offset.set(t * v(0.8, 70), t * v(0.5, 52));
    g2.offset.set(0.37 - t * v(0.6, 53), 0.21 + t * v(0.45, 41));
    mats[1].opacity = 0.85 * (0.8 + 0.2 * Math.sin(t * 1.25));
    mats[2].opacity = 0.7 * (0.8 + 0.2 * Math.sin(t * 1.25 + 2.1));
  };
  tick(0);
  return {group, tick};
}
