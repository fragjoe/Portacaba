import * as THREE from 'three';
import {TOY, toyMat} from '../../core/style.js';
import {tpl, mats, rb, cylG, canvasTex, decalMat, sphere} from '../../core/parts.js';
import {hullForm, hullKey} from './hull.js';
import {addHull, onHull, fairlead, hullText, sternText} from './fittings.js';
import {funnel, lifeboat, sternRails, sideDeckRails, radarMast} from './deck-fittings.js';
import {SHIP_COLORS} from './colors.js';

const lerp = (a, b, k) => a + (b - a) * k;
const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const SC = SHIP_COLORS;


// ================================================================ 8 · Ro-Ro
/** a pure car and truck carrier: a tall box hull with near-vertical sides and a blunt rounded bow, white above and
 *  blue below, the bridge forward on the top, the funnel aft, a big stern quarter ramp folded down to the quay and a
 *  side door. 200 m. */
/** Ro-Ro PCTC foredeck bulwark, foremast, 2-tier reverse-raked bridge with enclosed wings & monkey island */
function roroBridge(P, H, by) {
  const M = mats();
  const white = paint(SC.white);
  const blue = paint(TOY.blue);
  const steelDark = toyMat('#545f75', {rough: 0.48, metal: 0.35});
  // curved solid bow bulwark following gunwale from x = 64 around to the stem, with interior stiffeners
  const bx0 = H.xb - 10;
  const xTip = H.xf - 0.14;
  const wallT = 0.38;
  const bulH = 1.32;
  const bPts = [];
  for (let x = bx0; x <= xTip - 0.4; x += 1.4) bPts.push([x, Math.max(0.25, H.w(x, by))]);
  const bSh = new THREE.Shape();
  bSh.moveTo(bPts[0][0], bPts[0][1]);
  for (let i = 1; i < bPts.length; i++) bSh.lineTo(bPts[i][0], bPts[i][1]);
  bSh.lineTo(xTip, 0);
  for (let i = bPts.length - 1; i >= 0; i--) bSh.lineTo(bPts[i][0], -bPts[i][1]);
  bSh.lineTo(bPts[0][0], -(bPts[0][1] - wallT));
  for (let i = 1; i < bPts.length; i++) bSh.lineTo(bPts[i][0], -(bPts[i][1] - wallT));
  bSh.lineTo(xTip - wallT * 1.15, 0);
  for (let i = bPts.length - 1; i >= 0; i--) bSh.lineTo(bPts[i][0], bPts[i][1] - wallT);
  bSh.closePath();
  const bulGeo = new THREE.ExtrudeGeometry(bSh, {depth: bulH, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2});
  bulGeo.rotateX(-PI / 2);
  P.add(white, bulGeo, 0, by, 0);
  // top coping cap & interior triangular stiffeners along bow bulwark
  for (let x = bx0 + 3; x <= xTip - 4; x += 4.5) {
    const wB = H.w(x, by);
    if (wB < 1.2) continue;
    const sl = (H.w(x + 0.5, by) - H.w(x - 0.5, by));
    for (const sd of [-1, 1]) {
      const ry = sd > 0 ? -Math.atan(sl) : Math.atan(sl);
      P.add(white, rb(0.18, 1.18, 0.48, 0.04), x, by + 0.59, sd * (wB - 0.55), 0, ry, 0);
    }
  }
  // single small foremast on foredeck
  const fxM = H.xf - 9.5;
  P.cyl(M.white, 0.14, 0.26, 6.2, fxM, by + 3.1, 0, 'y', 10);
  P.ext(M.white, fxM - 0.1, fxM + 0.1, by + 4.75, by + 4.92, -1.6, 1.6, 0.03);
  P.add(toyMat('#fff2c6', {emissive: '#ffd56a', rough: 0.3}), sphere(0.22), fxM, by + 6.32, 0);
  for (const sd of [-1, 1]) P.bar(M.white, [fxM - 1.1, by, sd * 0.9], [fxM, by + 3.2, 0], 0.06);

  // --- Tier 1: narrower officer accommodation block + aft upper garage trunk
  const xBack = 53;
  const xFront = 72;
  const hwLo = 11.4;
  const hLo = 3.45;
  const yMid = by + hLo;
  P.ext(white, xBack, xFront, by, yMid, -hwLo, hwLo, 0.28);
  // aft accommodation trunk extending along weather deck centerline
  P.ext(white, 33, xBack + 0.6, by, by + 2.45, -5.6, 5.6, 0.24);
  for (let xw = 36; xw <= 50; xw += 4.5) {
    for (const sd of [-1, 1]) P.ext(M.glass, xw - 0.55, xw + 0.55, by + 1.0, by + 1.85, sd > 0 ? 5.56 : -5.66, sd > 0 ? 5.66 : -5.56, 0.03);
  }
  for (const sd of [-1, 1]) {
    const gz0 = sd > 0 ? hwLo - 0.05 : -hwLo - 0.07;
    const gz1 = sd > 0 ? hwLo + 0.07 : -hwLo + 0.05;
    for (let xw = xBack + 4.2; xw <= xFront - 2.2; xw += 3.4) P.ext(M.glass, xw - 0.55, xw + 0.55, by + 1.15, by + 2.05, gz0, gz1, 0.03);
    P.ext(steelDark, xBack + 1.1, xBack + 2.1, by + 0.08, by + 2.15, gz0, gz1, 0.03);
  }
  for (let zw = -9.6; zw <= 9.61; zw += 2.4) P.ext(M.glass, xFront - 0.04, xFront + 0.08, by + 1.15, by + 2.05, zw - 0.5, zw + 0.5, 0.03);

  // --- Tier 2: wider reverse-raked wheelhouse + enclosed projecting bridge wings
  const hHi = 3.55;
  const yTop = yMid + hHi;
  const rake = 1.75;
  const xFBot = xFront - 0.1;
  const xFTop = xFBot + rake;
  const rakeSh = new THREE.Shape();
  rakeSh.moveTo(xBack - 0.2, yMid - 0.05);
  rakeSh.lineTo(xFBot, yMid - 0.05);
  rakeSh.lineTo(xFTop, yTop);
  rakeSh.lineTo(xBack - 0.2, yTop);
  rakeSh.closePath();
  const whW = hwLo * 2;
  const whGeo = new THREE.ExtrudeGeometry(rakeSh, {depth: whW, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.18, bevelSegments: 2});
  whGeo.translate(0, 0, -whW / 2);
  P.add(white, whGeo, 0, 0, 0);
  // enclosed bridge wings protruding slightly past beam (z = ±11.4 .. ±16.8) with sloped underside support
  const hwWing = 16.8;
  const wingDepth = hwWing - hwLo;
  const wingSh = new THREE.Shape();
  wingSh.moveTo(xBack + 10.5, yMid + 0.65);
  wingSh.lineTo(xFBot - 0.4, yMid);
  wingSh.lineTo(xFTop - 0.4, yTop);
  wingSh.lineTo(xBack + 8.5, yTop);
  wingSh.closePath();
  for (const sd of [-1, 1]) {
    const wgGeo = new THREE.ExtrudeGeometry(wingSh, {depth: wingDepth, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 2});
    wgGeo.translate(0, 0, sd > 0 ? hwLo - 0.1 : -hwWing + 0.1);
    P.add(white, wgGeo, 0, 0, 0);
    // solid triangular bracket wedges cleanly above lower deck windows (y = by + 2.2 .. yMid + 0.6) supporting wing overhang
    for (const bx of [xBack + 12.0, xFBot - 1.8]) {
      const gSh = new THREE.Shape();
      gSh.moveTo(0, by + 2.25);
      gSh.lineTo(0, yMid + 0.55);
      gSh.lineTo(wingDepth - 0.6, yMid + 0.55);
      gSh.closePath();
      const gGeo = new THREE.ExtrudeGeometry(gSh, {depth: 0.42, bevelEnabled: false});
      gGeo.rotateY(sd > 0 ? -PI / 2 : PI / 2);
      P.add(white, gGeo, bx + (sd > 0 ? 0.21 : -0.21), 0, sd * hwLo);
    }
    // wing side glass & outer front wing glass
    const wz0 = sd > 0 ? hwWing - 0.06 : -hwWing - 0.08;
    const wz1 = sd > 0 ? hwWing + 0.08 : -hwWing + 0.06;
    P.ext(M.glass, xBack + 10.2, xFBot - 0.6, yMid + 1.25, yTop - 0.55, wz0, wz1, 0.03);
    const wzF0 = sd > 0 ? hwLo + 0.8 : -hwWing + 0.8;
    const wzF1 = sd > 0 ? hwWing - 0.8 : -hwLo - 0.8;
    const angRake = Math.atan2(rake, hHi);
    const gxW = lerp(xFBot - 0.4, xFTop - 0.4, 0.58) + 0.15;
    P.add(M.glass, rb(0.14, 1.55, wzF1 - wzF0, 0.02), gxW, yMid + hHi * 0.58, (wzF0 + wzF1) / 2, 0, 0, -angRake);
  }
  // front panoramic reverse-raked wheelhouse glass + crisp vertical mullions
  const angRake = Math.atan2(rake, hHi);
  const gx = lerp(xFBot, xFTop, 0.58) + 0.19;
  const gy = yMid + hHi * 0.58;
  P.add(M.glass, rb(0.16, 1.65, whW - 1.6, 0.03), gx, gy, 0, 0, 0, -angRake);
  for (let zm = -hwLo + 1.4; zm <= hwLo - 1.3; zm += 2.2) {
    P.add(white, rb(0.24, 1.72, 0.22, 0.02), gx + 0.03, gy, zm, 0, 0, -angRake);
  }
  // overhanging visor roof & blue upper trim
  P.ext(blue, xBack - 0.3, xFTop + 0.85, yTop - 0.05, yTop + 0.34, -hwLo - 0.25, hwLo + 0.25, 0.12);
  P.ext(blue, xBack + 8.3, xFTop + 0.45, yTop - 0.05, yTop + 0.32, -hwWing - 0.18, hwWing + 0.18, 0.1);

  // --- Monkey Island: rails, 2 radar masts (different heights), 1 nav light mast, 2 satcoms, whips
  const yM = yTop + 0.34;
  const rH = 1.05;
  const mCorners = [[xBack + 0.3, -hwLo + 0.3], [xFTop + 0.2, -hwLo + 0.3], [xFTop + 0.2, hwLo - 0.3], [xBack + 0.3, hwLo - 0.3]];
  for (let i = 0; i < 4; i++) {
    const a = mCorners[i];
    const b = mCorners[(i + 1) % 4];
    P.rod(M.white, [a[0], yM + rH, a[1]], [b[0], yM + rH, b[1]], 0.05);
    P.rod(M.white, [a[0], yM + rH * 0.5, a[1]], [b[0], yM + rH * 0.5, b[1]], 0.04);
    for (let k = 0; k <= 5; k++) {
      const px = lerp(a[0], b[0], k / 5);
      const pz = lerp(a[1], b[1], k / 5);
      P.rod(M.white, [px, yM, pz], [px, yM + rH, pz], 0.04);
    }
  }
  radarMast(P, xBack + 4.8, yM, 6.6, 3.0); // tall aft main radar mast
  radarMast(P, xBack + 13.5, yM, 4.1, 2.0); // shorter secondary radar mast
  // forward navigation light mast
  const xNav = xFTop - 2.2;
  P.cyl(M.white, 0.11, 0.18, 3.1, xNav, yM + 1.55, 0, 'y', 8);
  P.ext(M.white, xNav - 0.08, xNav + 0.08, yM + 2.35, yM + 2.48, -1.1, 1.1, 0.02);
  P.add(toyMat('#fff2c6', {emissive: '#ffd56a', rough: 0.3}), sphere(0.18), xNav, yM + 3.18, 0);
  // 2 raised satcom radomes + 4 perimeter whip antennas
  for (const sd of [-1, 1]) {
    P.cyl(M.white, 0.22, 0.3, 1.3, xBack + 8.6, yM + 0.65, sd * 6.8, 'y', 10);
    P.add(M.white, sphere(0.76), xBack + 8.6, yM + 1.85, sd * 6.8);
    P.cyl(steelDark, 0.03, 0.055, 3.2, xBack + 1.5, yM + 1.6, sd * (hwLo - 0.45), 'y', 6);
    P.cyl(steelDark, 0.03, 0.05, 2.7, xFTop - 1.2, yM + 1.35, sd * (hwLo - 0.45), 'y', 6);
  }
}

/** Ro-Ro PCTC weather deck: chamfered side vent hoods with louvers, recessed lifeboat bays, green walkway & WINCH ONLY decal */
function roroWeatherDeck(P, H, by) {
  const M = mats();
  const white = paint(SC.white);
  const louverDark = toyMat('#4d5568', {rough: 0.6});
  const hoodSegs = [
    [-74, -27, 4], // aft hood blocks leaving [-27, -11] open for lifeboat bays
    [-9, 32, 3], // mid-to-trunk hood blocks
    [34, 52, 1], // forward hood beside trunk
  ];
  for (const [hx0, hx1, cnt] of hoodSegs) {
    const step = (hx1 - hx0) / cnt;
    const hLen = step - 1.6;
    for (let i = 0; i < cnt; i++) {
      const cx0 = hx0 + i * step + 0.8;
      const cx1 = cx0 + hLen;
      for (const sd of [-1, 1]) {
        const wD = Math.min(sd > 0 ? H.wR(cx0, by) : H.w(cx0, by), sd > 0 ? H.wR(cx1, by) : H.w(cx1, by));
        const zOut = wD - 0.7;
        const zIn = zOut - 1.55;
        const z0 = sd > 0 ? zIn : -zOut;
        const z1 = sd > 0 ? zOut : -zIn;
        P.ext(white, cx0, cx1, by, by + 1.45, z0, z1, 0.14);
        P.ext(toyMat('#d5dcef', {rough: 0.65}), cx0 - 0.1, cx1 + 0.1, by + 1.38, by + 1.58, z0 - 0.08, z1 + 0.08, 0.08);
        // inboard dark vertical louvers facing the deck
        const lz0 = sd > 0 ? zIn - 0.05 : -zIn - 0.02;
        const lz1 = sd > 0 ? zIn + 0.02 : -zIn + 0.05;
        P.ext(louverDark, cx0 + 0.35, cx1 - 0.35, by + 0.25, by + 1.25, lz0, lz1, 0.02);
        for (let xl = cx0 + 0.8; xl < cx1 - 0.5; xl += 1.05) P.ext(white, xl - 0.07, xl + 0.07, by + 0.25, by + 1.25, lz0 - 0.02, lz1 + 0.02, 0.01);
      }
    }
  }
  // recessed open lifeboat bays on port & starboard weather deck (x = -26 .. -10)
  for (const sd of [-1, 1]) {
    const bx = -18;
    const bz = sd * 13.0;
    for (const bxw of [-25.6, -10.4]) P.ext(white, bxw - 0.35, bxw + 0.35, by, by + 2.2, Math.min(sd * 11.4, sd * 15.2), Math.max(sd * 11.4, sd * 15.2), 0.1);
    for (const dx of [-2.18, 2.18]) P.ext(white, bx + dx - 0.22, bx + dx + 0.22, by, by + 2.4, sd * 11.0 - 0.22, sd * 11.0 + 0.22, 0.06);
    P.ext(M.steel, bx - 3.6, bx + 3.6, by, by + 0.18, Math.min(sd * 11.4, sd * 14.6), Math.max(sd * 11.4, sd * 14.6), 0.04);
    lifeboat(P, bx, by + 1.35, bz, {len: 7.8});
    // perimeter guardrails across the outer mouth of the recessed lifeboat bay
    const rz = sd * 15.6;
    for (let x = -25.4; x <= -10.5; x += 2.48) P.rod(M.white, [x, by, rz], [x, by + 1.05, rz], 0.042, 8);
    for (const hr of [0.52, 1.05]) P.rod(M.white, [-25.4, by + hr, rz], [-10.6, by + hr, rz], 0.048, 8);
  }
  // green mint walkway decals connecting fore, mid, winch shelter & aft
  const walkTex = canvasTex('roro-green-walkway', 64, 64, (g, cw, ch) => {
    g.fillStyle = '#3cb371';
    g.fillRect(0, 0, cw, ch);
    g.fillStyle = 'rgba(245,250,245,0.85)';
    g.fillRect(0, 0, cw, 5);
    g.fillRect(0, ch - 5, cw, 5);
  });
  const wMat = decalMat(walkTex);
  for (const [x0, x1, z] of [[-78, 48, 8.2], [-64, 48, -8.2], [-25, -11, 9.35], [-25, -11, -9.35]]) {
    P.add(wMat, new THREE.PlaneGeometry(x1 - x0, 1.15), (x0 + x1) / 2, by + 0.035, z, -PI / 2, 0, 0);
  }
  for (const [x, z0, z1] of [[47, -7.62, 7.62], [-10, -7.62, 7.62], [-66, -7.62, 7.62]]) {
    P.add(wMat, new THREE.PlaneGeometry(Math.abs(z1 - z0), 1.15), x, by + 0.035, (z0 + z1) / 2, -PI / 2, 0, PI / 2);
  }
  // flat faded-yellow circular WINCH ONLY paint decal on midship weather deck
  const winchTex = canvasTex('roro-winch-only', 512, 512, (g, cw, ch) => {
    g.fillStyle = 'rgba(218,178,66,0.16)';
    g.beginPath(); g.arc(cw / 2, ch / 2, 214, 0, PI * 2); g.fill();
    g.strokeStyle = 'rgba(224,186,74,0.92)';
    g.lineWidth = 14;
    g.beginPath(); g.arc(cw / 2, ch / 2, 214, 0, PI * 2); g.stroke();
    g.lineWidth = 8;
    g.setLineDash([28, 16]);
    g.beginPath(); g.arc(cw / 2, ch / 2, 186, 0, PI * 2); g.stroke();
    g.setLineDash([]);
    g.fillStyle = 'rgba(228,192,82,0.94)';
    g.font = 'bold 58px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('WINCH', cw / 2, ch / 2 - 36);
    g.fillText('ONLY', cw / 2, ch / 2 + 36);
  });
  P.add(decalMat(winchTex), new THREE.PlaneGeometry(13.2, 13.2), 2, by + 0.045, 0, -PI / 2, 0, -PI / 2);
}

/** Ro-Ro PCTC aft equipment (port funnel w/ 5 tilted pipes, winch shelter, king posts w/ sheaves, control cabin) & hull recesses/side ramp/TUG marks */
function roroAftAndHull(P, H, {by, qLen, qZ0, name, port, ramp}) {
  const M = mats();
  const white = paint(SC.white);
  const blue = paint(TOY.blue);
  const steelDark = toyMat('#4d5568', {rough: 0.5, metal: 0.4});
  // port-side rounded rectangular funnel (z < 0) with 5 tilted dark metallic exhaust pipes
  const fx = H.xa + 20;
  const fz = -9.2;
  P.ext(white, fx - 4.2, fx + 4.2, by, by + 4.4, fz - 2.1, fz + 2.1, 0.55);
  P.ext(paint(TOY.teal), fx - 4.25, fx + 4.25, by + 4.35, by + 5.7, fz - 2.12, fz + 2.12, 0.5);
  P.ext(M.ink, fx - 4.15, fx + 4.15, by + 5.65, by + 6.3, fz - 2.02, fz + 2.02, 0.42);
  for (let i = 0; i < 5; i++) {
    const px = fx - 2.4 + i * 1.2;
    const pz = fz + (i % 2 === 0 ? -0.45 : 0.45);
    P.add(steelDark, cylG(0.24, 0.28, 1.5, 10), px, by + 6.75, pz, 0, 0, 0.24);
  }
  // open canopy winch shelter near aft deck housing 2 parallel winch drums + cable tracks aft
  const wx0 = -76;
  const wx1 = -66.5;
  const wz0 = 2.0;
  const wz1 = 10.6;
  P.ext(steelDark, wx0, wx1, by, by + 0.16, wz0, wz1, 0.04);
  for (const cx of [wx0 + 0.35, wx1 - 0.35]) {
    for (const cz of [wz0 + 0.35, wz1 - 0.35]) P.ext(white, cx - 0.18, cx + 0.18, by + 0.1, by + 3.25, cz - 0.18, cz + 0.18, 0.04);
  }
  P.ext(white, wx0 - 0.3, wx1 + 0.3, by + 3.2, by + 3.52, wz0 - 0.3, wz1 + 0.3, 0.12);
  for (const dz of [4.2, 8.2]) {
    P.cyl(blue, 1.15, 1.15, 2.8, -71.2, by + 1.25, dz, 'z', 14);
    for (const oz of [-1.45, 1.45]) P.cyl(steelDark, 1.45, 1.45, 0.22, -71.2, by + 1.25, dz + oz, 'z', 14);
    P.ext(steelDark, -73.0, -69.5, by + 0.15, by + 1.15, dz - 1.9, dz - 1.55, 0.05);
  }
  // windowed control cabin near starboard aft corner clear of winch cables
  P.ext(white, -83.4, -80.2, by, by + 2.75, 11.7, 14.5, 0.14);
  P.ext(blue, -83.55, -80.05, by + 2.7, by + 3.0, 11.55, 14.65, 0.08);
  P.ext(M.glass, -83.48, -83.32, by + 1.25, by + 2.25, 12.1, 14.1, 0.02);
  P.ext(M.glass, -82.8, -80.8, by + 1.25, by + 2.25, 11.62, 11.76, 0.02);
  P.ext(M.glass, -82.8, -80.8, by + 1.25, by + 2.25, 14.44, 14.58, 0.02);

  // stern rails (port full -100..-58, starboard -85.5..-58 clear of king posts) & midship side rails gapped at lifeboat bay
  sternRails(P, H, H.xa + 42, 0, null, null, H.xa + qLen - 0.5);
  sideDeckRails(P, H, H.xa + 42, H.xb - 10, {gate: [-25.5, -10.5]});
  P.cyl(M.white, 0.06, 0.1, 4.2, H.xa + 0.6, by + 2.1, -4.0, 'y', 8);
  P.add(M.white, sphere(0.14), H.xa + 0.6, by + 4.25, -4.0);

  // --- recessed bow & stern mooring cutouts with visible metallic fairlead rollers on bottom sill
  const rollerSteel = toyMat('#8f99ae', {rough: 0.35, metal: 0.65});
  const addRollers = (x0, x1, y, z0, z1, count, axis = 'x') => {
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) : 0.5;
      const rx = axis === 'x' ? lerp(x0, x1, t) : x0;
      const rz = axis === 'z' ? lerp(z0, z1, t) : z0;
      P.cyl(rollerSteel, 0.2, 0.2, 0.68, rx, y + 0.34, rz, 'y', 10);
    }
  };
  // bow port & starboard recessed mooring stations + nose hawse recess
  const bmX = 87.5;
  const {yaw: bmYaw} = onHull(H, bmX, 24.2);
  for (const sd of [-1, 1]) {
    const ry = sd > 0 ? bmYaw : PI - bmYaw;
    const zB = H.w(bmX, 24.2) * sd;
    const out = V3(Math.sin(ry), 0, Math.cos(ry));
    const tan = V3(Math.cos(ry), 0, -Math.sin(ry));
    const fPt = V3(bmX, 24.1, zB).addScaledVector(out, 0.04);
    const rPt = V3(bmX, 24.1, zB).addScaledVector(out, 0.14);
    P.add(white, rb(6.1, 2.55, 0.26, 0.08), fPt.x, fPt.y, fPt.z, 0, ry, 0);
    P.add(M.ink, rb(5.4, 2.05, 0.18, 0.06), rPt.x, rPt.y, rPt.z, 0, ry, 0);
    for (let k = -1.8; k <= 1.81; k += 1.2) {
      const rp = V3(bmX, 23.38, zB).addScaledVector(tan, k).addScaledVector(out, 0.26);
      P.add(rollerSteel, cylG(0.18, 0.18, 0.65, 10), rp.x, rp.y, rp.z, 0, 0, 0);
    }
  }
  const stemNoseX = H.stemX(24.1);
  P.ext(white, stemNoseX - 0.5, stemNoseX + 0.16, 22.8, 25.3, -1.25, 1.25, 0.12);
  P.ext(M.ink, stemNoseX - 0.35, stemNoseX + 0.22, 23.05, 25.05, -0.95, 0.95, 0.08);
  addRollers(stemNoseX + 0.24, stemNoseX + 0.24, 23.08, -0.48, 0.48, 2, 'z');
  // stern transom recessed mooring bay + port quarter vents
  const wPortMoor = H.w(H.xa, 19.8);
  P.ext(white, H.xa - 0.14, H.xa + 0.35, 18.2, 21.4, -wPortMoor * 0.82, -wPortMoor * 0.2, 0.14);
  P.ext(M.ink, H.xa - 0.2, H.xa + 0.3, 18.45, 21.15, -wPortMoor * 0.79, -wPortMoor * 0.23, 0.1);
  addRollers(H.xa - 0.22, H.xa - 0.22, 18.5, -wPortMoor * 0.7, -wPortMoor * 0.32, 4, 'z');
  for (const yv of [13.0, 14.5]) {
    const wl = H.w(H.xa, yv);
    P.ext(M.ink, H.xa - 0.05, H.xa + 0.25, yv, yv + 0.55, -wl * 0.72, -wl * 0.28, 0.05);
  }
  sternText(P, H, name, port, TOY.blue, {z: -wPortMoor * 0.52});

  // --- thick-framed starboard side ramp & hull gangway niches
  const wSideRamp = H.w(38, 6.0);
  P.ext(white, 31.6, 44.4, 2.6, 9.6, wSideRamp - 0.15, wSideRamp + 0.28, 0.12);
  P.ext(M.ink, 32.1, 43.9, 3.05, 9.15, wSideRamp - 0.05, wSideRamp + 0.32, 0.06);
  P.ext(toyMat('#96a0b8', {rough: 0.55}), 32.3, 43.7, 3.25, 8.95, wSideRamp + 0.12, wSideRamp + 0.42, 0.06);
  for (const hx of [33.2, 42.8]) P.ext(steelDark, hx - 0.45, hx + 0.45, 8.75, 9.4, wSideRamp + 0.15, wSideRamp + 0.48, 0.04);
  for (const sd of [-1, 1]) {
    const gz0 = sd > 0 ? wSideRamp - 0.08 : -wSideRamp - 0.2;
    const gz1 = sd > 0 ? wSideRamp + 0.2 : -wSideRamp + 0.08;
    P.ext(white, -8.5, 4.5, 10.4, 12.6, gz0, gz1, 0.08);
    P.ext(M.ink, -8.1, 4.1, 10.75, 12.25, gz0 + (sd > 0 ? 0.04 : -0.04), gz1 + (sd > 0 ? 0.04 : -0.04), 0.04);
    P.bar(M.white, [-7.6, 11.9, sd * (wSideRamp + 0.18)], [3.6, 11.0, sd * (wSideRamp + 0.18)], 0.12);
  }
  // TUG waterline hull decals (bracket mark + white "TUG" lettering) along port & starboard blue hull
  const tugTex = canvasTex('roro-tug-mark', 128, 96, (g, cw, ch) => {
    g.strokeStyle = '#ffffff';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(22, 34);
    g.lineTo(cw / 2, 12);
    g.lineTo(cw - 22, 34);
    g.stroke();
    g.fillStyle = '#ffffff';
    g.font = 'bold 42px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('TUG', cw / 2, 66);
  });
  const tugMat = decalMat(tugTex);
  for (const tx of [56, -34, -76]) {
    const s = (H.w(tx + 1, 4.4) - H.w(tx - 1, 4.4)) / 2;
    const tz = H.w(tx, 4.4) + 0.08;
    const yaw = -Math.atan(s);
    P.add(tugMat, new THREE.PlaneGeometry(3.4, 2.55), tx, 4.4, tz, 0, yaw, 0);
    P.add(tugMat, new THREE.PlaneGeometry(3.4, 2.55), tx, 4.4, -tz, 0, PI - yaw, 0);
  }

  // stern door & quarter ramp flush on the chamfered starboard stern quarter face + blue king posts with sheaves
  const yHinge = 4.2;
  const wCorner = H.w(H.xa + qLen, yHinge);
  const wCornerTop = H.w(H.xa + qLen, by);
  const ang = Math.atan2(qLen, wCorner - qZ0);
  const dir = V3(-Math.cos(ang), 0, Math.sin(ang));
  const perp = V3(Math.sin(ang), 0, Math.cos(ang));
  const rw = 10.6;
  const rl = 24;
  const down = 0.18 + (1 - ramp) * 1.1;
  const mFace = V3(H.xa, yHinge, qZ0).lerp(V3(H.xa + qLen, yHinge, wCorner), 0.52);
  const mTop = V3(H.xa, by, qZ0).lerp(V3(H.xa + qLen, by, wCornerTop), 0.52);
  const rampSteel = toyMat('#8a93ad', {rough: 0.6});
  const c = mFace.clone().addScaledVector(dir, rl / 2);
  c.y = yHinge - Math.sin(down) * rl / 2;
  P.add(rampSteel, rb(rl, 0.55, rw, 0.18), c.x, c.y, c.z, 0, PI + ang, -down);
  const tipC = mFace.clone().addScaledVector(dir, rl + 1.0);
  tipC.y = yHinge - Math.sin(down) * (rl + 1.0) - 0.08;
  P.add(M.yellow, rb(2.2, 0.22, rw * 0.94, 0.06), tipC.x, tipC.y, tipC.z, 0, PI + ang, -down * 1.08);
  for (const sd of [-1, 1]) {
    const curbC = c.clone().addScaledVector(perp, sd * (rw * 0.48));
    P.add(blue, rb(rl, 0.85, 0.45, 0.1), curbC.x, curbC.y + 0.32, curbC.z, 0, PI + ang, -down);
    const pFace = mFace.clone().addScaledVector(perp, sd * (rw * 0.5 + 0.55)).addScaledVector(dir, 0.05);
    P.add(white, rb(0.8, 7.4, 0.85, 0.12), pFace.x, yHinge + 3.7, pFace.z, 0, PI + ang, 0);
    // sturdy blue king post with tapered upper head & exposed dark steel sheave/pulley wheel aligned to cables
    const pTop = mTop.clone().addScaledVector(perp, sd * (rw * 0.5 + 0.55)).addScaledVector(dir, -0.45);
    P.add(blue, rb(1.15, 4.4, 1.05, 0.14), pTop.x, by + 2.0, pTop.z, 0, PI + ang, 0);
    P.add(blue, rb(0.85, 1.7, 0.56, 0.1), pTop.x, by + 4.95, pTop.z, 0, PI + ang, 0);
    for (const dw of [-0.22, 0.22]) {
      const shPt = pTop.clone().addScaledVector(perp, dw).addScaledVector(dir, 0.26);
      P.add(steelDark, cylG(0.58, 0.58, 0.24, 14), shPt.x, by + 5.25, shPt.z, PI / 2, 0, PI / 2 - ang);
    }
    const basePt = pTop.clone().addScaledVector(dir, -0.48);
    P.add(steelDark, cylG(0.32, 0.32, 0.45, 10), basePt.x, by + 0.4, basePt.z, 0, 0, 0);
    P.rod(M.ink, [-72.4, by + 1.15, sd < 0 ? 4.2 : 8.2], [basePt.x, by + 0.4, basePt.z], 0.075, 8);
    const wireEnd = mFace.clone().addScaledVector(dir, rl * 0.72).addScaledVector(perp, sd * (rw * 0.48));
    wireEnd.y = yHinge - Math.sin(down) * rl * 0.72 + 0.45;
    for (const dw of [-0.14, 0.14]) {
      const tPt = pTop.clone().addScaledVector(perp, dw);
      const rPt = wireEnd.clone().addScaledVector(perp, dw);
      P.rod(M.ink, [tPt.x, by + 5.3, tPt.z], [rPt.x, wireEnd.y, rPt.z], 0.065, 8);
    }
  }
  const dIn = mFace.clone().addScaledVector(dir, 0.1);
  const sPt = mFace.clone().addScaledVector(dir, 0.16);
  const lPt = mFace.clone().addScaledVector(dir, 0.15);
  P.add(M.ink, rb(0.45, 6.8, rw, 0.08), dIn.x, yHinge + 3.4, dIn.z, 0, PI + ang, 0);
  P.add(toyMat('#aeb8d4', {rough: 0.7}), rb(0.42, 0.25, rw * 0.96, 0.04), sPt.x, yHinge + 3.38, sPt.z, 0, PI + ang, 0);
  P.add(white, rb(0.9, 0.9, rw + 1.9, 0.14), lPt.x, yHinge + 7.2, lPt.z, 0, PI + ang, 0);
}

/** Pure Car & Truck Carrier / Ro-Ro (200 x 32 m, chamfered stern quarter ramp, 2-tier raked bridge, weather-deck lifeboat bays & hood rows). origin: waterline midships, bow +x */
export function buildToyRoRo({name = 'KESTREL HIGHWAY', port = 'NORTHBAY', ramp = 1, hull = {}} = {}) {
  const group = new THREE.Group();
  const L = 200;
  const B = 32;
  const T = 9;
  const F = 28;
  const qLen = 15;
  const qZ0 = 0.5;
  const H = hullForm({L, B, T, F, bow: 0.13, stern: 0.2, rake: 0.0, bilge: 0.09, deadrise: 0.06, transom: 0.94, sternChine: 0.84, rise: 0.76, flare: 3, entry: 1.25, sheer: 0, quarter: {xLen: qLen, z0: qZ0}, bulb: 0.028, bulbB: 0.17, ...hull});
  tpl(`roro|${name}|${ramp}${hullKey(hull)}`, (P) => {
    addHull(P, H, {bands: [{to: 0.8, color: SC.antifoul}, {to: 8, color: TOY.blue}, {color: SC.white}], deck: '#e2e7f6', blades: 5, stemMinY: 8.1, bowRail: false});
    for (let k = 1; k < 7; k++) {
      const y = 8 + k * 3;
      const wLine = H.w((H.xsb + H.xb) / 2, y);
      P.ext(toyMat('#e3e8f6', {rough: 0.6}), H.xsb + 1, H.xb - 1, y, y + 0.15, wLine - 0.05, wLine + 0.03, 0.02);
      P.ext(toyMat('#e3e8f6', {rough: 0.6}), H.xsb + 1, H.xb - 1, y, y + 0.15, -wLine - 0.03, -wLine + 0.05, 0.02);
    }
    hullText(P, H, 'RO-RO', 10, 17, 7, TOY.blue);
    hullText(P, H, 'KESTREL', -50, 17, 4, TOY.blue);
    hullText(P, H, name, H.xf - 30, 4.2, 1.6);
    roroBridge(P, H, F);
    roroWeatherDeck(P, H, F);
    roroAftAndHull(P, H, {by: F, qLen, qZ0, name, port, ramp});
  }, group);
  return {group, draft: T, length: L, beam: B, freeboard: F, cls: 'pctc', hull: H};
}
