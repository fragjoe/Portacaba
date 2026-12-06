import * as THREE from 'three';
import {TOY, toyMat} from '../../core/style.js';
import {tpl, mats, rb, cylG, canvasTex, sphere} from '../../core/parts.js';
import {hullForm, hullYAt, hullKey} from './hull.js';
import {addPropeller, addHull, onHull, bollard, hullText, sternText} from './fittings.js';
import {SHIP_COLORS} from './colors.js';

const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const SC = SHIP_COLORS;


// ================================================================ harbour craft
/** an ASD harbour tug (28 m): deep blue hull with raised perimeter bulwark, heavy cylindrical bow fender + vertical
 *  ribbed push pad + side tire fenders, smooth sheer belt, white deckhouse with red FiFi monitors, outward-raked
 *  360° panoramic wheelhouse with dark mast, twin exhausts, fore/aft winches, knuckle crane and azimuth thrusters. */
export function buildToyTugboat({name = 'NB TUG 3', hull = {}} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const L = 28;
  const B = 11.4;
  const T = 2.7;
  const F = 2.4;
  const H = hullForm({L, B, T, F, bow: 0.42, stern: 0.24, rake: 0.22, bilge: 0.18, deadrise: 0.14, transom: 0.86, rise: 0.76, flare: 2.0, entry: 1.45, sheer: 1.75, sheerLen: 0.42, smoothSheer: true, bulb: false, ...hull});
  tpl(`tug3|${name}${hullKey(hull)}`, (P) => {
    addHull(P, H, {bands: [{to: 0.35, color: SC.antifoul}, {to: 0.95, color: SC.rubber}, {color: TOY.blue}], deck: '#9ea8bd', prop: 0});
    const rub = toyMat(SC.rubber, {rough: 0.85});
    const hullBlue = paint(TOY.blue, 0.5);
    const fifiRed = paint('#d93b32', 0.48);
    // raised perimeter bulwark following the smooth sheer + white cap rail
    for (const sd of [-1, 1]) {
      const bPts = [];
      for (let i = 0; i < H.xs.length; i += 3) {
        const x = H.xs[i];
        const y = H.deckY(x);
        const z = Math.max(0.25, H.w(x, y) - 0.12);
        bPts.push(V3(x, y + 0.52, sd * z));
      }
      P.add(hullBlue, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bPts), 80, 0.24, 6, false));
      P.add(M.white, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bPts.map((p) => V3(p.x, p.y + 0.22, p.z))), 80, 0.08, 6, false));
    }
    // transom bulwark (gapped at the stern towing notch)
    for (const sd of [-1, 1]) {
      const tz = H.w(H.xa + 0.2, F) - 0.18;
      P.ext(hullBlue, H.xa + 0.1, H.xa + 0.38, F, F + 0.78, sd * 1.4, sd * tz, 0.06);
    }
    // smooth rubber D-fender belt all round the sheer + heavy cylindrical bow fender + vertical ribbed push pad
    const pts = [];
    for (const x of H.xs) pts.push(V3(x, H.deckY(x) - 0.42, H.w(x, H.deckY(x) - 0.42) + 0.14));
    const belt = new THREE.CatmullRomCurve3([...pts, ...pts.slice(0, -1).reverse().map((p) => V3(p.x, p.y, -p.z))]);
    P.add(rub, new THREE.TubeGeometry(belt, 200, 0.36, 8, false));
    const yt = H.deckY(H.xf) - 0.5;
    P.cyl(rub, 0.85, 0.85, B * 0.44, H.stemX(yt) - 0.45, yt, 0, 'z', 18);
    // vertical ribbed rubber push pads on the bow nose
    for (let i = -3; i <= 3; i++) {
      const oz = i * 0.48;
      const dx = -Math.abs(i) * 0.16;
      P.bar(rub, [H.stemX(yt - 0.7) + 0.25 + dx, yt - 0.7, oz], [H.stemX(0.2) + 0.22 + dx, 0.2, oz * 0.78], 0.22);
    }
    // rubber tire fenders along the forward bow shoulders + recessed anchor pocket
    const tireGeo = new THREE.TorusGeometry(0.55, 0.2, 8, 16);
    for (const f of [0.68, 0.77, 0.86, 0.94]) {
      const tx = lerp(H.xa, H.xf, f);
      const ty = H.deckY(tx) - 0.55;
      const {z: tz, yaw: tyaw} = onHull(H, tx, ty);
      for (const sd of [-1, 1]) {
        const ry = sd > 0 ? tyaw : PI - tyaw;
        const p = V3(tx, ty, sd * tz).addScaledVector(V3(Math.sin(ry), 0, Math.cos(ry)), 0.22);
        P.add(rub, tireGeo, p.x, p.y, p.z, 0, ry, 0);
      }
    }
    const ax = H.xf - 3.6;
    const ay = H.deckY(ax) - 1.55;
    const {z: az, yaw: ayaw} = onHull(H, ax, ay);
    for (const sd of [-1, 1]) {
      const ry = sd > 0 ? ayaw : PI - ayaw;
      P.add(M.ink, rb(1.1, 0.9, 0.22, 0.08), ax, ay, sd * (az + 0.04), 0, ry, 0);
    }
    // lower white deckhouse with doors, porthole windows and orange lifebuoys
    const dy = F;
    P.ext(M.white, -6.5, 4.8, dy, dy + 2.55, -3.5, 3.5, 0.35);
    P.ext(toyMat('#cad2e6', {rough: 0.7}), -6.6, 4.9, dy + 2.5, dy + 2.68, -3.6, 3.6, 0.08);
    // forward windows + side portholes + watertight doors
    for (const wz of [-1.8, 0, 1.8]) P.ext(M.glass, 4.74, 4.86, dy + 1.25, dy + 1.95, wz - 0.55, wz + 0.55, 0.04);
    for (const s of [-1, 1]) {
      for (const wx of [-4.2, -1.8, 0.6, 2.8]) P.ext(M.glass, wx - 0.45, wx + 0.45, dy + 1.25, dy + 1.9, s * 3.5 - 0.06, s * 3.5 + 0.06, 0.04);
      P.ext(M.ink, -5.6, -4.9, dy + 0.15, dy + 1.9, s * 3.5 - 0.05, s * 3.5 + 0.05, 0.04);
      P.add(paint(TOY.orange), new THREE.TorusGeometry(0.32, 0.09, 8, 14), -0.5, dy + 1.4, s * 3.56, 0, 0, 0);
    }
    // red FiFi fire-fighting manifolds along the deckhouse sides + 2 monitors forward
    for (const s of [-1, 1]) {
      P.cyl(fifiRed, 0.22, 0.22, 5.2, 2.2, dy + 2.1, s * 3.65, 'x', 10);
      P.cyl(fifiRed, 0.18, 0.18, 1.3, 4.8, dy + 2.6, s * 3.4, 'y', 10);
      P.bar(fifiRed, [4.8, dy + 3.2, s * 3.4], [6.0, dy + 3.7, s * 3.1], 0.14);
    }
    // 360° outward-raked panoramic wheelhouse on top of the deckhouse
    const wy = dy + 2.65;
    const whSh = new THREE.Shape();
    whSh.moveTo(-2.3, 0);
    whSh.lineTo(3.6, 0);
    whSh.lineTo(4.2, 2.75);
    whSh.lineTo(-2.7, 2.75);
    whSh.closePath();
    const whGeo = new THREE.ExtrudeGeometry(whSh, {depth: 6.4, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.18, bevelSegments: 2});
    whGeo.translate(0, 0, -3.2);
    P.add(M.white, whGeo, 0, wy, 0);
    // dark panoramic bridge windows separated by mullions (raked front, angled sides, rear)
    for (const wz of [-2.1, 0, 2.1]) P.add(M.glass, rb(0.14, 1.35, 1.55, 0.04), 4.14, wy + 1.65, wz, 0, 0, -0.21);
    for (const s of [-1, 1]) {
      for (const wx of [-1.2, 0.7, 2.5]) P.add(M.glass, rb(1.4, 1.35, 0.14, 0.04), wx, wy + 1.65, s * 3.36, s * 0.1, 0, 0);
    }
    for (const wz of [-1.6, 1.6]) P.add(M.glass, rb(0.14, 1.25, 1.4, 0.04), -2.72, wy + 1.65, wz, 0, 0, 0.14);
    // blue sun-visor roof + roof perimeter guard rails + twin searchlights
    const ry = wy + 2.95;
    P.ext(paint(TOY.blue, 0.46), -3.0, 4.6, ry - 0.15, ry + 0.2, -3.85, 3.85, 0.12);
    for (const s of [-1, 1]) {
      for (const hr of [0.42, 0.84]) P.rod(M.white, [-2.8, ry + 0.2 + hr, s * 3.65], [4.3, ry + 0.2 + hr, s * 3.65], 0.032);
      for (const rx of [-2.8, 0.7, 4.3]) P.rod(M.white, [rx, ry + 0.2, s * 3.65], [rx, ry + 1.04, s * 3.65], 0.032);
      P.add(M.white, cylG(0.22, 0.18, 0.55, 10).rotateZ(PI / 2), 3.6, ry + 0.55, s * 2.8);
    }
    for (const hr of [0.42, 0.84]) {
      P.rod(M.white, [4.3, ry + 0.2 + hr, -3.65], [4.3, ry + 0.2 + hr, 3.65], 0.032);
      P.rod(M.white, [-2.8, ry + 0.2 + hr, -3.65], [-2.8, ry + 0.2 + hr, 3.65], 0.032);
    }
    // tall dark mast with twin radars, yardarms & masthead lights (as on the reference tug)
    const mastMat = toyMat('#252c3b', {rough: 0.5, metal: 0.25});
    P.cyl(mastMat, 0.14, 0.28, 5.8, 0.9, ry + 3.1, 0, 'y', 10);
    P.ext(mastMat, 0.75, 1.05, ry + 3.6, ry + 3.78, -1.7, 1.7, 0.04);
    P.ext(M.white, 1.0, 1.25, ry + 3.8, ry + 4.02, -1.1, 1.1, 0.04);
    P.ext(mastMat, 0.78, 1.02, ry + 4.9, ry + 5.05, -1.1, 1.1, 0.04);
    P.add(M.white, sphere(0.18), 0.9, ry + 6.1, 0);
    // twin angled blue exhaust casings behind the wheelhouse
    for (const s of [-1, 1]) {
      P.ext(paint(TOY.blue, 0.46), -5.6, -3.8, dy + 2.5, dy + 6.4, s * 2.15 - 0.55, s * 2.15 + 0.55, 0.28);
      P.ext(M.ink, -5.5, -3.9, dy + 6.3, dy + 6.7, s * 2.15 - 0.45, s * 2.15 + 0.45, 0.1);
    }
    // foredeck towing winch (dark frame + red hawser drum) & aft working deck (winch, crane, towing staple)
    const fwY = H.deckY(8.4);
    P.ext(M.ink, 7.4, 9.4, fwY, fwY + 0.38, -2.3, 2.3, 0.08);
    P.cyl(fifiRed, 0.75, 0.75, 3.2, 8.4, fwY + 0.95, 0, 'z', 16);
    P.ext(toyMat('#c8b698', {rough: 0.85}), -12.6, -6.8, F, F + 0.14, -3.8, 3.8, 0.05);
    P.ext(M.ink, -8.8, -7.2, F + 0.12, F + 0.45, -1.9, 1.9, 0.06);
    P.cyl(fifiRed, 0.6, 0.6, 2.4, -8.0, F + 0.85, 0, 'z', 14);
    // blue knuckle-boom deck crane aft-port of deckhouse
    P.cyl(hullBlue, 0.38, 0.42, 2.2, -7.4, F + 1.1, -2.8, 'y', 12);
    P.bar(hullBlue, [-7.4, F + 2.1, -2.8], [-9.2, F + 3.8, -2.8], 0.22);
    P.bar(hullBlue, [-9.2, F + 3.8, -2.8], [-7.8, F + 2.8, -2.8], 0.18);
    // aft towing staple, cruciform H-bitt, stern roller, quarter bollards & transom corner fenders
    P.bar(paint(TOY.yellow), [-10.8, F, -2.6], [-10.8, F + 2.1, -1.4], 0.32);
    P.bar(paint(TOY.yellow), [-10.8, F + 2.1, -1.4], [-10.8, F + 2.1, 1.4], 0.32);
    P.bar(paint(TOY.yellow), [-10.8, F + 2.1, 1.4], [-10.8, F, 2.6], 0.32);
    P.ext(M.ink, -12.55, -11.85, F, F + 0.14, -0.95, 0.95, 0.05);
    for (const sz of [-0.48, 0.48]) P.cyl(M.ink, 0.22, 0.22, 0.95, -12.2, F + 0.55, sz, 'y', 12);
    P.cyl(M.ink, 0.14, 0.14, 1.45, -12.2, F + 0.78, 0, 'z', 10);
    P.cyl(M.steel, 0.24, 0.24, 2.6, H.xa + 0.28, F + 0.24, 0, 'z', 14);
    for (const s of [-1, 1]) {
      bollard(P, -12.4, F, s * 3.6, 0.46);
      P.add(rub, sphere(0.36), H.xa, H.deckY(H.xa) - 0.42, s * (H.w(H.xa, H.deckY(H.xa) - 0.42) + 0.14));
    }
    // forward centerline escort/docking skeg under the hull
    const red = paint(SC.antifoul, 0.55);
    const skegSh = new THREE.Shape();
    skegSh.moveTo(-2.4, -T + 0.2);
    skegSh.lineTo(8.6, -T + 0.2);
    skegSh.quadraticCurveTo(7.4, -T - 0.85, 5.8, -T - 0.85);
    skegSh.lineTo(-0.8, -T - 0.85);
    skegSh.quadraticCurveTo(-2.0, -T - 0.85, -2.4, -T + 0.2);
    skegSh.closePath();
    const skegG = new THREE.ExtrudeGeometry(skegSh, {depth: 0.42, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2});
    skegG.translate(0, 0, -0.21);
    P.add(red, skegG, 0, 0, 0);
    // two ASD Z-drive azimuth thrusters under the stern: strut, torpedo pod, hollow Kort nozzle & 4-blade Kaplan prop
    const brz = toyMat(SC.bronze, {rough: 0.35, metal: 0.4});
    const nozMat = toyMat('#3a4358', {rough: 0.55, metal: 0.2});
    const nozProf = [
      [0.76, -0.82], [0.87, -0.45], [0.89, 0.28], [0.83, 0.74],
      [0.74, 0.82], [0.68, 0.45], [0.68, -0.45], [0.72, -0.82], [0.76, -0.82],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    const nozGeo = new THREE.LatheGeometry(nozProf, 24);
    nozGeo.rotateZ(-PI / 2);
    const tx = -9.4;
    const ty = -T * 0.55 - 1.25;
    for (const s of [-1, 1]) {
      const tz = s * 2.5;
      const topY = hullYAt(H, tx, tz) + 0.32;
      P.rod(M.ink, [tx, ty + 0.65, tz], [tx, topY, tz], 0.3, 12);
      P.add(nozMat, nozGeo, tx, ty, tz);
      P.cyl(M.ink, 0.22, 0.16, 1.35, tx + 0.1, ty, tz, 'x', 14);
      addPropeller(P, brz, tx - 0.15, ty, tz, 0.63, {blades: 4, pitch: 0.5});
    }
    hullText(P, H, name, 2, 1.28, 0.55);
    sternText(P, H, name, 'NORTHBAY');
  }, body);
  const bob = (t) => {
    body.position.y = 0.12 * Math.sin(t * 1.7);
    body.rotation.x = 0.015 * Math.sin(t * 1.3);
    body.rotation.z = 0.01 * Math.sin(t * 1.1 + 1);
  };
  bob(0);
  return {group, bob, draft: T + 2.4, length: L, beam: B, freeboard: F, cls: 'asdTug', hull: H};
}

/** a Besiktas Workboat 2700-series 27 m fast pilot boat (Camarc design): deep-V flared hull with smooth sheer, heavy
 *  black Popsafe D-fender collar + diagonal bow boarding fenders, safety-orange cabin & reverse-raked panoramic
 *  wheelhouse with white roof, aft-raked radar mast, yellow inboard pilot boarding handrails and stern rescue deck. */
export function buildToyPilotBoat({hull = {}} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const L = 26.8;
  const B = 7.4;
  const T = 1.9;
  const F = 2.0;
  const H = hullForm({L, B, T, F, bow: 0.46, stern: 0.18, rake: 0.34, bilge: 0.11, deadrise: 0.28, transom: 0.9, rise: 0.56, sternChine: 0.55, flare: 1.5, entry: 1.45, sheer: 1.25, sheerLen: 0.42, smoothSheer: true, bulb: false, ...hull});
  tpl(`pilot3${hullKey(hull)}`, (P) => {
    addHull(P, H, {bands: [{to: 0.25, color: SC.antifoul}, {to: 0.85, color: SC.navy}, {color: SC.white}], deck: '#9ea8bd', prop: 1, twin: true});
    const rub = toyMat(SC.rubber, {rough: 0.85});
    const org = paint(TOY.orange, 0.46);
    // heavy black Popsafe rubber D-fender collar smoothly following the sheer + diagonal bow boarding fenders
    const pts = [];
    for (const x of H.xs) pts.push(V3(x, H.deckY(x) - 0.38, H.w(x, H.deckY(x) - 0.38) + 0.14));
    const collar = new THREE.CatmullRomCurve3([...pts, ...pts.slice(0, -1).reverse().map((p) => V3(p.x, p.y, -p.z))]);
    P.add(rub, new THREE.TubeGeometry(collar, 180, 0.34, 8, false));
    // diagonal boarding fender ribs on the forward quarters (cushioning against ships during pilot transfer)
    for (const x of [3.2, 5.2, 7.2]) {
      const yTop = H.deckY(x) - 0.4;
      const yBot = 0.55;
      const zTop = H.w(x, yTop) + 0.1;
      const zBot = H.w(x - 0.6, yBot) + 0.08;
      for (const sd of [-1, 1]) P.bar(rub, [x, yTop, sd * zTop], [x - 0.6, yBot, sd * zBot], 0.22);
    }
    // forward cabin trunk stepping into the signature orange Camarc/Besiktas wheelhouse (extruded profile with
    // reverse-raked front windscreen and sloped aft bulkhead — zero floating glass)
    const whSh = new THREE.Shape();
    whSh.moveTo(-6.2, 0);
    whSh.lineTo(5.6, 0);
    whSh.lineTo(5.6, 0.95);
    whSh.lineTo(3.2, 1.05);
    whSh.lineTo(3.8, 2.75);
    whSh.lineTo(-4.8, 2.75);
    whSh.lineTo(-6.2, 1.35);
    whSh.closePath();
    const whGeo = new THREE.ExtrudeGeometry(whSh, {depth: 4.5, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.18, bevelSegments: 2});
    whGeo.translate(0, 0, -2.25);
    P.add(org, whGeo, 0, F, 0);
    // lower cabin trunk port/starboard portholes
    for (const s of [-1, 1]) {
      for (const wx of [3.8, 4.9]) P.ext(M.glass, wx - 0.32, wx + 0.32, F + 0.35, F + 0.72, s * 2.42 - 0.05, s * 2.42 + 0.05, 0.04);
    }
    // reverse-raked front bridge windows (3 panes with orange mullions) & panoramic side windows
    for (const wz of [-1.45, 0, 1.45]) P.add(M.glass, rb(0.14, 1.15, 1.18, 0.04), 3.70, F + 1.90, wz, 0, 0, -0.34);
    for (const s of [-1, 1]) {
      for (const wx of [-2.4, -0.3, 1.8]) P.ext(M.glass, wx - 0.82, wx + 0.82, F + 1.38, F + 2.32, s * 2.42 - 0.06, s * 2.42 + 0.06, 0.04);
      P.text('PILOT', {fg: '#ffffff', px: 120}, 0.62, -1.6, F + 0.72, s * 2.46, s > 0 ? 0 : PI);
      P.add(org, new THREE.TorusGeometry(0.28, 0.08, 8, 14), -4.4, F + 1.0, s * 2.48, 0, 0, 0);
    }
    // crisp white wheelhouse roof with grab rails, searchlights, satcom dome & aft-raked radar mast
    const ry = F + 2.95;
    P.ext(M.white, -5.0, 4.1, ry - 0.12, ry + 0.18, -2.6, 2.6, 0.12);
    for (const s of [-1, 1]) {
      for (const hr of [0.35, 0.7]) P.rod(M.steel, [-4.7, ry + 0.18 + hr, s * 2.4], [3.6, ry + 0.18 + hr, s * 2.4], 0.03);
      for (const rx of [-4.7, -0.5, 3.6]) P.rod(M.steel, [rx, ry + 0.18, s * 2.4], [rx, ry + 0.88, s * 2.4], 0.03);
      P.add(M.white, cylG(0.18, 0.14, 0.45, 10).rotateZ(PI / 2), 3.1, ry + 0.45, s * 1.9);
    }
    P.add(M.white, sphere(0.38), -3.2, ry + 0.5, 0);
    const mastMat = toyMat('#252c3b', {rough: 0.5, metal: 0.25});
    P.bar(mastMat, [-1.2, ry + 0.15, 0], [-2.2, ry + 3.6, 0], 0.14);
    P.ext(mastMat, -1.9, -1.6, ry + 2.2, ry + 2.35, -1.35, 1.35, 0.04);
    P.ext(M.white, -2.0, -1.7, ry + 2.36, ry + 2.55, -0.9, 0.9, 0.04);
    P.add(M.white, sphere(0.15), -2.2, ry + 3.72, 0);
    // Camarc signature yellow inboard pilot boarding handrails + perimeter foredeck & aft deck rails
    const yRail = paint(TOY.yellow);
    for (const s of [-1, 1]) {
      const fPts = [];
      for (let x = 3.2; x <= 12.6; x += 1.6) {
        const y = H.deckY(x);
        const z = Math.max(0.4, Math.min(2.2, H.w(x, y) - 0.9));
        P.rod(yRail, [x, y, s * z], [x, y + 0.98, s * z], 0.04);
        fPts.push(V3(x, y + 0.98, s * z));
      }
      P.add(yRail, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fPts), 24, 0.048, 6, false));
      // perimeter bow & side gunwale rails
      const pPts = [];
      for (let x = -12.6; x <= 12.6; x += 2.1) {
        const y = H.deckY(x);
        const z = Math.max(0.3, H.w(x, y) - 0.24);
        P.rod(M.steel, [x, y, s * z], [x, y + 0.88, s * z], 0.035);
        pPts.push(V3(x, y + 0.88, s * z));
      }
      P.add(M.steel, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pPts), 36, 0.042, 6, false));
    }
    // stern rescue platform, starboard boarding steps, aft deck hatch, bollards, liferafts & transom gate
    P.ext(M.steel, H.xa - 0.7, H.xa + 0.1, 0.35, 0.55, -2.4, 2.4, 0.08);
    for (let i = 1; i <= 4; i++) {
      const sy = lerp(0.55, F, i / 5);
      P.ext(M.steel, H.xa - 0.22, H.xa + 0.02, sy - 0.04, sy + 0.04, 1.35, 2.05, 0.02);
    }
    P.ext(toyMat('#cad2e6', {rough: 0.7}), -11.0, -8.8, F, F + 0.14, -1.1, 1.1, 0.05);
    P.ext(M.ink, -10.9, -8.9, F + 0.12, F + 0.2, -1.0, 1.0, 0.04);
    for (const s of [-1, 1]) {
      const tz = H.w(H.xa + 0.2, F) - 0.25;
      if (s < 0) {
        P.rod(M.steel, [H.xa + 0.2, F + 0.88, -tz], [H.xa + 0.2, F + 0.88, 1.2], 0.035);
        P.rod(M.steel, [H.xa + 0.2, F, 1.2], [H.xa + 0.2, F + 0.88, 1.2], 0.035);
      } else {
        P.rod(M.steel, [H.xa + 0.2, F + 0.88, 2.15], [H.xa + 0.2, F + 0.88, tz], 0.035);
        P.rod(M.steel, [H.xa + 0.2, F, 2.15], [H.xa + 0.2, F + 0.88, 2.15], 0.035);
      }
      bollard(P, H.xa + 1.4, F, s * 2.15, 0.44);
      P.cyl(M.white, 0.32, 0.32, 1.05, -7.6, F + 0.34, s * 2.35, 'x', 10);
      P.add(rub, sphere(0.34), H.xa, H.deckY(H.xa) - 0.38, s * (H.w(H.xa, H.deckY(H.xa) - 0.38) + 0.14));
    }
    sternText(P, H, 'PILOT 27', 'NORTHBAY', SC.navy, {y: 1.56, scale: 0.84});
  }, body);
  const bob = (t) => {
    body.position.y = 0.1 * Math.sin(t * 2.1);
    body.rotation.x = 0.02 * Math.sin(t * 1.6);
  };
  return {group, bob, draft: T + 0.5, length: L, beam: B, freeboard: F, cls: 'pilotBoat', hull: H};
}

// ================================================================ where the hull meets the water
/** blotchy foam as an alpha map (white = foam, black = clear water), tiled along the hull; the fade outward comes
 *  from the vertex alpha */
export const foamTex = (key, seed, streak) => {
  const tex = canvasTex(key, 512, 128, (g, w, h) => {
    g.fillStyle = '#000000';
    g.fillRect(0, 0, w, h);
    let s = seed;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 260; i++) {
      const x = rnd() * w;
      const y = Math.pow(rnd(), 1.4) * h;
      const r = (2 + rnd() * 9) * (1 - (0.6 * y) / h);
      g.fillStyle = `rgba(255,255,255,${0.55 + rnd() * 0.45})`;
      g.beginPath();
      g.ellipse(x, y, r * (streak ? 3.5 : 1.6), r, 0, 0, PI * 2);
      g.fill();
      // wrap the blotches that cross the seam so the tiling doesn't show
      if (x + r * 4 > w) g.ellipse(x - w, y, r * (streak ? 3.5 : 1.6), r, 0, 0, PI * 2), g.fill();
    }
  }, {repeat: true});
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
};
