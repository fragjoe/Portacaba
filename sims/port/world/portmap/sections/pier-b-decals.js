// Portmap section: pier B's yard decals: RTG runways with tyre wear, slot grid, block codes, berth and bollard numbers.

import * as THREE from 'three';
import {canvasTex} from '../../../core/parts.js';
import {PB, pbBays} from '../pb-layout.js';

const PI = Math.PI;

export function buildPierBDecals({makePrng, roads}) {
  {
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const Y = new THREE.Vector3(0, 1, 0);

    // 1) RTG wheel runways along every RTG block (darker slab + dual tyre-wear streaks + faded yellow safety edges)
    const rtgTex = canvasTex('rtg-runway-tex', 128, 256, (g, cw, ch) => {
      const rnd = makePrng(3109);
      g.fillStyle = '#7c7b75';
      g.fillRect(0, 0, cw, ch);
      for (const tx of [cw * 0.34, cw * 0.66]) {
        g.fillStyle = 'rgba(32,33,35,0.36)';
        g.fillRect(tx - 10, 0, 20, ch);
        g.fillStyle = 'rgba(20,21,23,0.28)';
        g.fillRect(tx - 5, 0, 10, ch);
      }
      g.fillStyle = 'rgba(212,155,39,0.78)';
      g.fillRect(2, 0, 7, ch);
      g.fillRect(cw - 9, 0, 7, ch);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = rnd() > 0.5 ? 'rgba(35,34,32,0.12)' : 'rgba(210,208,200,0.08)';
        g.fillRect(Math.floor(rnd() * cw), Math.floor(rnd() * ch), 1, 2 + Math.floor(rnd() * 6));
      }
    }, {repeat: true});
    const rtgMat = new THREE.MeshStandardMaterial({
      map: rtgTex, roughness: 0.94, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    const runways = [];
    PB.blocks.forEach((bx, bi) => PB.sections.forEach(([z0, z1], si) => {
      if (PB.empty(bi, si) || PB.isSC(bi, si)) return;
      for (const s of [-1, 1]) runways.push({x: bx + s * PB.rtgSpan, z: (z0 + z1) / 2, l: z0 - z1 + 4});
    }));
    if (runways.length) {
      const imRtg = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.2, 1).rotateX(-PI / 2), rtgMat, runways.length);
      runways.forEach((r, i) => imRtg.setMatrixAt(i, m4.compose(new THREE.Vector3(r.x, 0.045, r.z), q, new THREE.Vector3(1, 1, r.l))));
      imRtg.receiveShadow = true;
      roads.add(imRtg);
    }

    // 2) Container slot corner & bay grid decals (5 rows x 17 m per bay, instanced in 1 draw call)
    const slotTex = canvasTex('yard-slot-grid-5r', 256, 256, (g, cw, ch) => {
      g.clearRect(0, 0, cw, ch);
      const rw = cw / 5;
      g.fillStyle = 'rgba(222,218,206,0.52)';
      for (let r = 0; r < 5; r++) {
        const x0 = r * rw;
        const x1 = x0 + rw;
        // corner T/L slot guides at bay ends
        g.fillRect(x0 + 2, 3, 9, 3);
        g.fillRect(x0 + 2, 3, 3, 14);
        g.fillRect(x1 - 11, 3, 9, 3);
        g.fillRect(x1 - 5, 3, 3, 14);
        g.fillRect(x0 + 2, ch - 6, 9, 3);
        g.fillRect(x0 + 2, ch - 17, 3, 14);
        g.fillRect(x1 - 11, ch - 6, 9, 3);
        g.fillRect(x1 - 5, ch - 17, 3, 14);
      }
      g.fillStyle = 'rgba(212,155,39,0.58)';
      g.fillRect(0, 0, cw, 2);
      g.fillRect(0, ch - 2, cw, 2);
    });
    const slotMat = new THREE.MeshStandardMaterial({
      map: slotTex, roughness: 0.94, transparent: true, opacity: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    const slotBays = [];
    PB.blocks.forEach((bx, bi) => PB.sections.forEach((sec, si) => {
      if (PB.empty(bi, si) || PB.isSC(bi, si)) return;
      for (const z of pbBays(sec)) slotBays.push({x: bx + PB.rowsCenter, z});
    }));
    if (slotBays.length) {
      const imSlot = new THREE.InstancedMesh(new THREE.PlaneGeometry(PB.rowsWidth, PB.bay).rotateX(-PI / 2), slotMat, slotBays.length);
      slotBays.forEach((b, i) => imSlot.setMatrixAt(i, m4.compose(new THREE.Vector3(b.x, 0.042, b.z), q, new THREE.Vector3(1, 1, 1))));
      roads.add(imSlot);
    }

    // 3) Large weathered block & bay stencils (A01..A06, B01..B06, C04..C06, SC1..SC3) + Pier B bollard/berth numbers
    const deckStencil = (key, txt, x, z, w, h, ry = 0, fg = 'rgba(224,220,208,0.82)', bg = null) => {
      const tex = canvasTex(`st|${key}|${txt}|${fg}|${bg}`, 256, 128, (g, cw, ch) => {
        const rnd = makePrng(txt.length * 131 + txt.charCodeAt(0));
        if (bg) {
          g.fillStyle = bg;
          g.fillRect(4, 8, cw - 8, ch - 16);
        }
        g.fillStyle = fg;
        g.font = '800 72px Inter, system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(txt, cw / 2, ch / 2);
        g.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 280; i++) {
          g.fillStyle = `rgba(0,0,0,${(0.10 + rnd() * 0.22).toFixed(2)})`;
          g.fillRect(Math.floor(rnd() * cw), Math.floor(rnd() * ch), 2, 2);
        }
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-PI / 2), new THREE.MeshStandardMaterial({
        map: tex, roughness: 0.94, transparent: true, opacity: 0.82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }));
      m.position.set(x, 0.068, z);
      m.rotation.y = ry;
      roads.add(m);
    };
    PB.blocks.forEach((bx, bi) => {
      const num = String(bi + 1).padStart(2, '0');
      deckStencil('blk', `A${num}`, bx - 2, -57, 7.5, 3.6); // box-ok: stencil size
      deckStencil('blk', `B${num}`, bx - 2, -208.5, 7.5, 3.6); // box-ok: stencil size
      deckStencil('blk', bi < 3 ? `SC${bi + 1}` : `C${num}`, bx - 2, -393.5, 7.5, 3.6); // box-ok: stencil size
    });
    // bollard / berth station numbers along west and east quay aprons on Pier B
    let bn = 1;
    for (const sx of [-1, 1]) {
      for (let z = -534; z <= -24; z += 45) {
        deckStencil('brt', `B-${String(bn++).padStart(2, '0')}`, sx * 147.1, z, 3.2, 1.5, sx < 0 ? PI / 2 : -PI / 2, '#d49b27', 'rgba(34,36,40,0.68)');
      }
    }
  }
}
