// Procedural rebuild of 3D/optimized/ship-final.glb (140 x 28 m geared container vessel without containers).
// Toy metres, y up, bow toward +x, starboard +z, origin at design waterline.
import * as THREE from 'three';
import {TOY, toyMat} from '../../core/style.js';
import {tpl} from '../../core/parts.js';
import {SHIP_COLORS as SC} from './colors.js';
import {hullForm, hullKey} from './hull.js';
import {addHull, hullText, sternText} from './fittings.js';
import {house} from './superstructure.js';
import {funnel, lifeboat, poopDeckFittings, sternRails, sideDeckRails, radarMast} from './deck-fittings.js';
import {deckCrane} from './crane.js';
import {forecastle} from './forecastle.js';

const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});

/** Transverse brown-red steel lashing bridge frame with 2 walkway tiers & vertical lashing rods */
function lashingBridge(P, x, F, hw = 10.6) {
  const frame = paint('#522420', 0.62);
  const h = 5.6;
  for (let z = -hw; z <= hw + 0.1; z += hw / 2) {
    P.rod(frame, [x, F, z], [x, F + h, z], 0.14, 6);
  }
  for (const ty of [F + 2.6, F + 5.2]) {
    P.ext(frame, x - 0.35, x + 0.35, ty, ty + 0.18, -hw, hw, 0.03);
    P.rod(frame, [x - 0.3, ty + 0.9, -hw], [x - 0.3, ty + 0.9, hw], 0.04, 6);
  }
  for (let z = -hw + 1.2; z < hw; z += 2.4) {
    P.rod(frame, [x, F + 5.3, z], [x, F + 7.4, z], 0.06, 6);
  }
}

/**
 * Procedural rebuild of ship-final.glb: 140 x 28 m geared vessel (no containers), dark hull, red-brown deck,
 * 6 transverse lashing bridges, 6 orange deck boats, 2 yellow cranes, light-grey aft house & funnel, red-brown foremast.
 * @returns {{group: THREE.Group, draft: number, length: number, beam: number, hull: object}}
 */
export function buildToyGlbShip({name = 'KESTREL TEST', port = 'NORTHBAY', hull = {}} = {}) {
  const group = new THREE.Group();
  const L = 140;
  const B = 28;
  const T = 7.5;
  const F = 10;
  const H = hullForm({
    L, B, T, F,
    bow: 0.19, stern: 0.21, rake: 0.08, bilge: 0.12, deadrise: 0.10,
    transom: 0.84, rise: 0.8, flare: 1.35, entry: 1.3, sheer: 2.2, sheerLen: 0.11,
    bulb: 0.03, bulbB: 0.16, ...hull,
  });

  tpl(`glb-ship|${name}${hullKey(hull)}`, (P) => {
    addHull(P, H, {
      bands: [{to: 0.4, color: SC.antifoul}, {color: '#22252b'}],
      deck: '#592c27',
      blades: 5,
    });

    const ax0 = H.xa + 9.0;
    const ax1 = H.xa + 20.5;
    const fdExt = 4.6;
    const fdAft = ax0 - fdExt;
    const hw = B * 0.36;

    // 6 transverse brown-red lashing bridges across the open cargo deck
    for (const bx of [-42, -25, -6, 12, 32, 48]) {
      lashingBridge(P, bx, F, 10.6);
    }

    // 6 orange side lifeboats/rescue craft on deck (3 port, 3 starboard)
    for (const lx of [-38, -10, 18]) {
      for (const sd of [-1, 1]) {
        lifeboat(P, lx, F + 0.9, sd * 10.6, {len: 4.8, freefall: false, ry: 0});
      }
    }

    // twin centerline yellow-orange deck cranes (crane01, crane002)
    for (const cx of [-15.2, 23.6]) {
      deckCrane(P, cx, F, 0, {jib: 18, lift: 0.88, slew: -0.25, color: '#e08e1b', hookH: 3.4});
    }

    // orange lifebuoys spaced along both side deck guard rails
    const buoyMat = paint(TOY.orange, 0.45);
    for (let x = ax1 + 6; x < H.breakX - 6; x += 12) {
      const rz = H.w(x, F) - 0.18;
      for (const sd of [-1, 1]) {
        P.add(buoyMat, new THREE.TorusGeometry(0.38, 0.12, 8, 14), x, F + 0.65, sd * rz, 0, Math.PI / 2, 0);
      }
    }

    forecastle(P, H, {h: 2.3, color: '#22252b', mast: false});
    // brown-red foremast on forecastle
    const fx = H.breakX + 7.5;
    const fy = H.deckY(fx);
    P.cyl(paint('#592c27', 0.5), 0.25, 0.38, 10.5, fx, fy + 5.25, 0, 'y', 10);
    P.ext(paint('#592c27', 0.5), fx - 0.8, fx + 0.8, fy + 6.8, fy + 7.0, -1.1, 1.1, 0.04);

    const miY = house(P, {
      x0: ax0, x1: ax1, y0: F, tiers: 5, th: 2.75, hw, wing: B / 2 + 0.3, aftStep: 0.9,
      funnelDeck: {tiers: 2, aftExt: fdExt}, monkeyIsland: true, color: '#b8bcc4',
    });
    radarMast(P, ax1 - 3.6, miY, 6.2, 2.8);
    funnel(P, {x: (fdAft + ax0) / 2, y: F + 2 * 2.75, h: 10.4, l: 4.8, w: 4.2, color: '#b8bcc4', band: '#9ea4ae', raked: true});
    lifeboat(P, fdAft - 2.0, F + 4.2, 0, {len: 5.8, freefall: true, ry: Math.PI, deckY: F, gantryAft: fdAft});
    poopDeckFittings(P, H, {hw, xWinch: H.xa + 2.8, chuteGap: 2.0, k: 0.82, hatchX: H.xa + 3.0});
    sternRails(P, H, ax1, 2.0, hw);
    sideDeckRails(P, H, ax1, H.breakX - 0.6);
    hullText(P, H, name, H.xf - 18, F - 2.1, 1.4);
    sternText(P, H, name, port);
  }, group);

  return {group, draft: T, length: L, beam: B, hull: H};
}
