// Portmap section: the road meshes (asphalt, ribbon paint, instanced strips and arrows) and the X-ray portal.

import {tpl, canvasTex} from '../../../core/parts.js';
import * as THREE from 'three';
import {PB} from '../pb-layout.js';
import {toyMat, TOY} from '../../../core/style.js';

const PI = Math.PI;
const paint = (c, r = 0.55) => toyMat(c, {paint: true, rough: r});

export function buildRoadMeshes({root, roads, asp, roadMat, pntW, pntY, marks, marksY, makePrng, arrowsW, arrowsY}) {
  {
    const flat = (arr, y, mat) => {
      const pos = new Float32Array((arr.length / 2) * 3);
      const nor = new Float32Array(pos.length);
      const uv = new Float32Array(arr.length);
      for (let i = 0; i < arr.length / 2; i++) {
        pos[i * 3] = arr[i * 2];
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = arr[i * 2 + 1];
        nor[i * 3 + 1] = 1;
        uv[i * 2] = arr[i * 2] * 0.08;
        uv[i * 2 + 1] = arr[i * 2 + 1] * 0.08;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      const m = new THREE.Mesh(g, mat);
      m.receiveShadow = true;
      return m;
    };
    const worn = (color, opacity, tex = null) => new THREE.MeshStandardMaterial({
      color, map: tex, roughness: 0.94, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const wornTex = canvasTex('road-paint-worn', 128, 128, (g, cw, ch) => {
      const rnd = makePrng(7313);
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 650; i++) {
        g.fillStyle = `rgba(0,0,0,${(0.08 + rnd() * 0.22).toFixed(2)})`;
        g.fillRect(Math.floor(rnd() * cw), Math.floor(rnd() * ch), 1 + Math.floor(rnd() * 3), 1 + Math.floor(rnd() * 2));
      }
    }, {repeat: true});
    const paintMat = worn('#e0ded5', 0.78, wornTex);
    const yellowMat = worn('#d49b27', 0.80, wornTex);
    roads.add(flat(asp, 0.04, roadMat), flat(pntW, 0.055, paintMat), flat(pntY, 0.055, yellowMat));
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const Y = new THREE.Vector3(0, 1, 0);
    const strip = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), paintMat, marks.length);
    marks.forEach((k, i) => strip.setMatrixAt(i, m4.compose(new THREE.Vector3(k.x, 0.06, k.z), q.setFromAxisAngle(Y, k.ry), new THREE.Vector3(k.l, 1, k.w))));
    const sh = new THREE.Shape();
    sh.moveTo(-2.6, -0.35);
    sh.lineTo(0.4, -0.35);
    sh.lineTo(0.4, -1.1);
    sh.lineTo(2.6, 0);
    sh.lineTo(0.4, 1.1);
    sh.lineTo(0.4, 0.35);
    sh.lineTo(-2.6, 0.35);
    sh.closePath();
    const arrowGeo = new THREE.ShapeGeometry(sh).rotateX(-PI / 2);
    for (const [list, mat] of [[arrowsW, paintMat], [arrowsY, yellowMat]]) {
      const arrow = new THREE.InstancedMesh(arrowGeo, mat, list.length);
      list.forEach((k, i) => arrow.setMatrixAt(i, m4.compose(new THREE.Vector3(k.x, 0.065, k.z), q.setFromAxisAngle(Y, k.ry), new THREE.Vector3(1, 1, 1))));
      roads.add(arrow);
    }
    roads.add(strip);
    const stripY = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), yellowMat, marksY.length);
    marksY.forEach((k, i) => stripY.setMatrixAt(i, m4.compose(new THREE.Vector3(k.x, 0.06, k.z), q.setFromAxisAngle(Y, k.ry), new THREE.Vector3(k.l, 1, k.w))));
    roads.add(stripY);

    // weathered STOP road markings & gate lane numbers (1, 2)
    const roadDecal = (key, txt, x, z, w, h, ry, fg = '#e0ded5') => {
      const tex = canvasTex(`rd-decal|${key}|${txt}|${fg}`, 256, 128, (g, cw, ch) => {
        const rnd = makePrng(key.length * 97 + txt.charCodeAt(0));
        g.fillStyle = fg;
        g.font = '900 84px Inter, system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(txt, cw / 2, ch / 2);
        g.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 420; i++) {
          g.fillStyle = `rgba(0,0,0,${(0.12 + rnd() * 0.25).toFixed(2)})`;
          g.fillRect(Math.floor(rnd() * cw), Math.floor(rnd() * ch), 2, 2);
        }
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-PI / 2), new THREE.MeshStandardMaterial({
        map: tex, roughness: 0.95, transparent: true, opacity: 0.80, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }));
      m.position.set(x, 0.068, z);
      m.rotation.y = ry;
      roads.add(m);
    };
    const stopMark = (x, z, ry, w = 5.4) => {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.65).rotateX(-PI / 2), paintMat);
      bar.position.set(x, 0.065, z);
      bar.rotation.y = ry;
      roads.add(bar);
      roadDecal('stop', 'STOP', x + Math.sin(ry) * 2.3, z + Math.cos(ry) * 2.3, 4.4, 2.2, ry);
    };
    // STOP markings ahead of gates & key approaches
    stopMark(-100, 622, 0, 10);        // Gerbang Masuk (2 lanes)
    stopMark(300, 578, PI, 10);        // Gerbang Keluar (2 lanes)
    stopMark(-469, 108, 0, 5.2);       // Gate A in
    stopMark(447, 108, 0, 5.2);        // Gate C in
    stopMark(PB.gateIn - 25, PB.laneZ, -PI / 2, 11);   // Gate B Masuk (before OCR gantry)
    stopMark(PB.gateOut - 25, PB.laneZ, -PI / 2, 11);  // Gate B Keluar (before OCR gantry)
    stopMark(624, 215, -PI / 2, 10);                   // Gate Ro-Ro
    stopMark(-883, 268, 0, 5.2);                       // Gerbang Energi
    // gate lane numbers (1, 2) painted on approach asphalt
    for (const [gx, gz] of [[PB.gateIn - 32, PB.laneZ], [PB.gateOut - 32, PB.laneZ]]) {
      roadDecal('ln', '1', gx, gz - 3, 2.2, 2.2, -PI / 2, '#d49b27');
      roadDecal('ln', '2', gx, gz + 3, 2.2, 2.2, -PI / 2, '#d49b27');
    }
    for (const gx of [-100, 300]) {
      const z = gx < 0 ? 627 : 573;
      const ry = gx < 0 ? 0 : PI;
      roadDecal('ln', '1', gx - 3, z, 2.2, 2.2, ry);
      roadDecal('ln', '2', gx + 3, z, 2.2, 2.2, ry);
    }
  }
  // the X-ray portal across the out ramp, its control cabin beside it
  tpl('map-xray', (Pp) => {
    const wall = toyMat('#e9edf8', {rough: 0.8});
    const yel = paint('#f2c230', 0.5);
    const ink = toyMat('#2b3248', {rough: 0.6});
    for (const x of [290.6, 309.4]) Pp.ext(wall, x - 0.8, x + 0.8, 0, 7.5, 478, 502, 0.3);
    Pp.ext(wall, 289, 311, 7.5, 8.9, 477, 503, 0.4);
    for (const z of [478, 502]) Pp.ext(yel, 288.8, 311.2, 7.6, 8.7, z - 0.6, z + 0.6, 0.2);
    for (const x of [290.6, 309.4]) for (let k = 0; k < 4; k++) Pp.ext(ink, x - 0.85, x + 0.85, 0.4 + k * 1.7, 1.2 + k * 1.7, 477.6, 478.4, 0.05);
    Pp.ext(paint(TOY.white, 0.5), 314, 322, 0, 3.4, 486, 494, 0.3); // box-ok: X-ray cabin
    Pp.ext(paint(TOY.blue, 0.46), 313.7, 322.3, 3.4, 3.9, 485.7, 494.3, 0.15); // box-ok: X-ray cabin
  }, root);
}
