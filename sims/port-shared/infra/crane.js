// Portline's ship-to-shore quay crane: fixed infrastructure on the quay rails.
//
//   buildToyQuayCrane({number}) -> {group, setTrolley(z), setHoist(y), setBoom(k), head()}
//                                  local: legs at x +-9, landside rail z = +10, waterside rail z = -10, boom over -z
import * as THREE from 'three';
import {TOY, toyMat} from '../../airport-shared/style.js';
import {Parts, tpl, part, mats, cylG} from '../../airport-shared/gse.js';
import {spreaderGeo} from '../vehicles/parts.js';
import {BOX} from '../props.js';
import {logoPlate} from '../logos.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});

export const QC = {top: 21, gird: 22.6, apex: 36, outreach: -56, back: 24, legX: 9, rail: 10};
/** the STS crane in the reference's toy finish: white legs and girders on blue sill beams and bogies, an A-frame with
 *  forestays to the boom tip and backstays to the backreach, the machinery house on the backreach, the trolley with the
 *  operator's cab under it, a headblock and a yellow 40 ft spreader on 4 ropes. The outreach boom hinges up at the
 *  waterside leg (setBoom(1) = stowed, nearly vertical). setTrolley(z) in local z, setHoist(y) the spreader's underside. */
export function buildToyQuayCrane({number = '02', lift = 0} = {}) {
  const M = mats();
  const group = new THREE.Group();
  // lift raises the portal, the girders and the A-frame (a taller crane for bigger ships); 0 = the film's crane
  const {outreach, back, legX, rail} = QC;
  const top = QC.top + lift;
  const gird = QC.gird + lift;
  const apex = QC.apex + lift;
  const white = paint('#dcdcd8', 0.54);
  const blue = paint('#2f486d', 0.5);
  const deep = paint('#233754', 0.54);
  tpl(`qc|${number}${lift ? '|' + lift : ''}`, (P) => {
    // the bogies and the sill beams along the rails
    for (const z of [-rail, rail]) {
      P.ext(blue, -legX - 2.6, legX + 2.6, 0.9, 2.3, z - 0.9, z + 0.9, 0.3);
      for (const xs of [-1, 1]) for (const dx of [-1.6, 0, 1.6]) P.cyl(M.ink, 0.5, 0.5, 0.5, xs * legX + dx, 0.55, z, 'z', 16);
      for (const xs of [-1, 1]) P.ext(toyMat('#e5484d', {rough: 0.5}), xs * (legX + 2.62) - 0.06, xs * (legX + 2.62) + 0.06, 1.0, 2.2, z - 0.7, z + 0.7, 0.02);
    }
    // 4 legs, the portal cross ties high up (lanes stay clear underneath), the portal beams at the top
    for (const xs of [-1, 1]) {
      for (const z of [-rail, rail]) P.bar(white, [xs * legX, 2.2, z], [xs * legX, top, z], 1.5);
      P.bar(white, [xs * legX, 14.0, -rail], [xs * legX, 14.0, rail], 0.9);
      if (lift > 6) P.bar(white, [xs * legX, 14.0 + lift * 0.6, -rail], [xs * legX, 14.0 + lift * 0.6, rail], 0.8);
      P.bar(white, [xs * legX, top - 0.6, -rail], [xs * legX, top - 0.6, rail], 1.3);
    }
    for (const z of [-rail, rail]) P.bar(white, [-legX, top - 0.4, z], [legX, top - 0.4, z], 1.2);
    // the backreach girders (the outreach is a separate hinged group)
    for (const s of [-1, 1]) P.ext(white, -2.6 * s - 0.55, -2.6 * s + 0.55, top + 0.2, gird + 0.6, -rail, back, 0.25);
    for (let z = -rail + 4; z < back; z += 6) P.ext(white, -2.6, 2.6, gird - 0.1, gird + 0.3, z - 0.3, z + 0.3, 0.1);
    // the machinery house on the backreach, blue roof band, the brand
    P.ext(white, -4.2, 4.2, gird + 0.6, gird + 5.2, back - 10, back - 0.6, 0.4);
    P.ext(blue, -4.3, 4.3, gird + 4.8, gird + 5.5, back - 10.1, back - 0.5, 0.2);
    for (const s of [-1, 1]) logoPlate(P, 'blue', 1.0, s * 4.22, gird + 3.0, back - 5.3, s * PI / 2);
    P.text(`QC ${number}`, {fg: '#1d2748', px: 120}, 1.0, 0, gird + 3.0, back - 0.58);
    // the A-frame over the waterside legs, backstays down to the backreach end
    for (const xs of [-1, 1]) {
      P.bar(white, [xs * 2.8, gird + 0.4, -rail], [xs * 1.2, apex, -rail + 1.5], 1.0);
      P.bar(white, [xs * 2.8, gird + 0.4, -rail + 7], [xs * 1.2, apex, -rail + 1.5], 0.8);
      P.bar(deep, [xs * 1.2, apex, -rail + 1.5], [xs * 2.6, gird + 0.6, back - 1], 0.32);
    }
    P.ext(white, -1.8, 1.8, apex - 0.6, apex + 0.6, -rail + 0.8, -rail + 2.2, 0.25);
    P.beacon(0, apex + 0.6, -rail + 1.5, 0.22);
    // stairs tower on one landside leg, the electrical room
    P.ext(deep, legX + 1.0, legX + 2.6, 2.4, top - 1, rail - 0.8, rail + 0.8, 0.2);
    P.ext(white, legX - 3.5, legX + 1.0, 14.6, 18.0, rail - 1.4, rail + 1.4, 0.3);
  }, group);
  // the outreach boom on its hinge at the waterside girder end
  const boom = new THREE.Group();
  boom.position.set(0, gird, -rail);
  group.add(boom);
  const Lout = -outreach - rail;
  tpl(`qc-boom`, (P) => {
    for (const s of [-1, 1]) P.ext(white, -2.6 * s - 0.55, -2.6 * s + 0.55, -2.4, 0.6, -Lout, 0.2, 0.25);
    for (let z = -4; z > -Lout; z -= 6) P.ext(white, -2.6, 2.6, -0.1, 0.3, z - 0.3, z + 0.3, 0.1);
    P.ext(blue, -3.2, 3.2, -2.6, 0.7, -Lout - 0.6, -Lout + 0.4, 0.2);
    // the forestays from the tip back up to the apex are drawn in world frame below (they follow the hinge)
    P.beacon(0, 0.7, -Lout + 0.2, 0.18);
  }, boom);
  const stays = [-1, 1].map(() => part(cylG(0.16, 0.16, 1, 8), deep, group));
  // trolley, cab, headblock, spreader, ropes
  const trolley = new THREE.Group();
  trolley.position.y = gird;
  group.add(trolley);
  tpl('qc-trolley', (P) => {
    P.ext(white, -3.4, 3.4, -0.4, 1.2, -2.2, 2.2, 0.3);
    for (const s of [-1, 1]) P.cyl(M.ink, 0.35, 0.35, 0.4, s * 2.6, -0.1, 0, 'x', 14);
    // the operator's cab under the trolley, on the waterside, glass down and front
    P.ext(blue, -2.8, -0.4, -3.6, -0.4, -2.4, 0.4, 0.3);
    P.ext(M.glass, -2.7, -0.5, -3.5, -1.0, -2.46, -1.0, 0.12);
    P.ext(M.glass, -2.7, -0.5, -3.66, -3.5, -2.2, 0.2, 0.06);
  }, trolley);
  const head = new THREE.Group();
  group.add(head);
  tpl('qc-head', (P) => {
    // the box lies along x (parallel to the quay)
    const sub = new Parts();
    spreaderGeo(sub, BOX.L40, {headY: 1.3});
    for (const [mat, list] of sub.map) for (const g of list) P.put(mat, g, new THREE.Matrix4().makeRotationY(PI / 2));
    P.ext(M.ink, -1.4, 1.4, 1.2, 1.9, -0.8, 0.8, 0.2);
  }, head);
  const ropes = [-2.4, 2.4].flatMap((x) => [-0.9, 0.9].map((z) => {
    const c = part(cylG(0.05, 0.05, 1, 6), M.ink, group);
    c.userData = {x, z};
    return c;
  }));
  let tz = -30;
  let hy = 14;
  let bk = 0;
  const tipW = V3();
  const sync = () => {
    boom.rotation.x = bk * (PI * 0.44);
    // the forestays: apex to the boom tip
    const tip = V3(0, 0.4, -Lout).applyAxisAngle(V3(1, 0, 0), boom.rotation.x).add(boom.position);
    tipW.copy(tip);
    stays.forEach((m, i) => {
      const xs = i ? 1 : -1;
      const a = V3(xs * 1.2, apex, -rail + 1.5);
      const b = V3(xs * 2.4, tip.y, tip.z);
      const d = b.clone().sub(a);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
      m.scale.set(1, d.length(), 1);
    });
    const show = bk < 0.02;
    trolley.visible = head.visible = show || tz > -rail;
    trolley.position.z = tz;
    head.position.set(0, hy, tz);
    for (const c of ropes) {
      c.visible = trolley.visible;
      const len = gird - 0.4 - (hy + 1.9);
      c.position.set(c.userData.x, hy + 1.9 + len / 2, tz + c.userData.z);
      c.scale.y = Math.max(0.05, len);
    }
  };
  const setTrolley = (z) => {
    tz = clamp(z, outreach + 2, back - 12);
    sync();
  };
  const setHoist = (y) => {
    hy = clamp(y, 0, gird - 5);
    sync();
  };
  const setBoom = (k) => {
    bk = clamp(k, 0, 1);
    sync();
  };
  sync();
  return {group, setTrolley, setHoist, setBoom, head, tip: () => tipW.clone()};
}
