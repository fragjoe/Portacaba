// A bench for Portline's models: every machine and building on the lot under the stage, for close-up stills.
// --config {"cam": {...}, "at": t}. Captures always use the configured camera.
// Live in a browser: drag = orbit, right-drag or shift-drag = pan, wheel = zoom; [ and ] (or the list) jump from model
// to model, 0 = overview, C = back to the configured camera, W = ships on the waterline instead of lifted out.
// window.BENCH (console) still exposes rebuild(entry, hull) to reshape a ship's hull from devtools; the on-screen
// Tweakpane panel for it was removed (it sat over the view and wasn't needed day to day).
import * as THREE from 'three';
import {runSim} from '../kit/runtime.js';
import {TOY, toyMat, createToyStage} from '../airport-shared/style.js';
import {textTex, decalMat} from '../port-shared/kit/parts.js';
import {buildToyForklift} from '../airport-shared/gse.js';
import * as V from '../port-shared/vehicles.js';
import * as PR from '../port-shared/props.js';
import * as I from '../port-shared/infra.js';
import * as S from '../port-shared/ships.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;

// where each model sits on the bench and how far to frame it: {cat, name, x, y, z, d}
const SPOTS = [
  {cat: 'Views', name: 'Overview', x: 0, y: 2, z: 0, d: 420},
  {cat: 'Quay & Gantry Cranes', name: 'Ship-to-Shore (STS) Quay Crane', x: -10, y: 25, z: -50, d: 210},
  {cat: 'Quay & Gantry Cranes', name: 'Quay Crane Lineup (GSU & STS)', x: 520, y: 26, z: -55, d: 340},
  {cat: 'Quay & Gantry Cranes', name: 'Panamax STS Crane (13-15 rows)', x: 550, y: 20, z: -50, d: 135},
  {cat: 'Quay & Gantry Cranes', name: 'Low-Profile STS (Shuttle Boom)', x: 595, y: 22, z: -50, d: 145},
  {cat: 'Quay & Gantry Cranes', name: 'Megamax STS Crane (24+ rows)', x: 645, y: 40, z: -60, d: 230},
  {cat: 'Quay & Gantry Cranes', name: 'Grab Ship Unloader (Rope-Trolley)', x: 385, y: 20, z: -50, d: 135},
  {cat: 'Quay & Gantry Cranes', name: 'Grab Ship Unloader (Machinery-Trolley)', x: 445, y: 22, z: -50, d: 150},
  {cat: 'Quay & Gantry Cranes', name: 'Level-Luffing Crane + Hopper', x: -72, y: 12, z: -48, d: 78},
  {cat: 'Quay & Gantry Cranes', name: 'Bucket-Wheel Stacker-Reclaimer', x: -165, y: 10, z: 4, d: 95},
  {cat: 'Quay & Gantry Cranes', name: 'Mobile Harbour Crane (HMC)', x: 295, y: 18, z: -68, d: 130},
  {cat: 'Quay & Gantry Cranes', name: 'Rubber-Tyred Gantry (RTG) Crane', x: -30, y: 7, z: 8, d: 80},
  {cat: 'Mobile Cranes & Handlers', name: 'Reach Stacker (45 t)', x: 30, y: 4, z: 6, d: 55},
  {cat: 'Mobile Cranes & Handlers', name: 'Straddle Carrier', x: 48, y: 5, z: 10, d: 50},
  {cat: 'Mobile Cranes & Handlers', name: 'Empty Container Handler (ECH)', x: 60, y: 4, z: -12, d: 42},
  {cat: 'Mobile Cranes & Handlers', name: 'Counterbalance Forklift', x: 40, y: 1.5, z: 24, d: 24},
  {cat: 'Mobile Cranes & Handlers', name: 'Crawler Excavator (PC200)', x: -95, y: 2.5, z: -18, d: 20},
  {cat: 'Mobile Cranes & Handlers', name: 'Wheel Loader (Bulk)', x: -115, y: 2.5, z: -18, d: 20},
  {cat: 'Trucks & Trailers', name: 'Bulk Dump Truck (10-Wheeler)', x: -135, y: 2.5, z: -18, d: 22},
  {cat: 'Views', name: 'Scale Ruler (person, terminal class)', x: 13, y: 1.2, z: 6, d: 16},
  {cat: 'Trucks & Trailers', name: 'Terminal Tractor + Yard Chassis', x: 2, y: 2, z: 0, d: 42},
  {cat: 'Trucks & Trailers', name: 'Prime Mover (6x4) + Skeletal', x: 2, y: 2, z: 14, d: 42},
  {cat: 'Trucks & Trailers', name: 'Cab-Over Road Tractor + Skeletal', x: 2, y: 2, z: 28, d: 42},
  {cat: 'Trucks & Trailers', name: 'Highway Patrol Cruiser (479)', x: 18, y: 1, z: -14, d: 18},
  {cat: 'Terminal Infra', name: 'Truck Gate Complex', x: 80, y: 4, z: 20, d: 85},
  {cat: 'Terminal Infra', name: 'Reefer Gantry Rack', x: 80, y: 3, z: -20, d: 45},
  {cat: 'Terminal Infra', name: 'Terminal Office', x: 120, y: 5, z: -20, d: 70},
  {cat: 'Terminal Infra', name: 'High-Mast Lighting Tower', x: -10, y: 12, z: -10, d: 60},
  {cat: 'Terminal Infra', name: 'Industrial Security Fence', x: 120, y: 2, z: 22, d: 34},
  {cat: 'Terminal Infra', name: 'Dry-Bulk Conveyor & Stockpile', x: -120, y: 6, z: -48, d: 110},
  {cat: 'Terminal Infra', name: 'Jetty Dolphin + Loading Arm', x: 145, y: 4, z: -22, d: 48},
  {cat: 'Terminal Infra', name: 'Pneumatic Alumina Silos', x: -165, y: 14, z: 54, d: 88},
  {cat: 'Terminal Infra', name: 'Multipurpose Transit Shed', x: 195, y: 8, z: -68, d: 120},
  {cat: 'Terminal Infra', name: 'Ro-Pax Linkspan + Cruise PBB', x: 185, y: 6, z: 22, d: 55},
  {cat: 'Trucks & Trailers', name: 'Mafi Roll Trailer + SPMT', x: 102, y: 2.5, z: -18, d: 34},
  {cat: 'Landscaping · Trees', name: 'Trees Showcase (All)', x: -60, y: 5, z: 58, d: 105},
  {cat: 'Landscaping · Trees', name: 'Broadleaf Oak', x: -96, y: 5, z: 52, d: 24},
  {cat: 'Landscaping · Trees', name: 'Birch Pair', x: -84, y: 4.5, z: 52, d: 22},
  {cat: 'Landscaping · Trees', name: 'Blossom Tree', x: -72, y: 3.8, z: 52, d: 20},
  {cat: 'Landscaping · Trees', name: 'Cypress Column', x: -60, y: 5.5, z: 52, d: 24},
  {cat: 'Landscaping · Trees', name: 'Tiered Pine', x: -48, y: 5.5, z: 52, d: 25},
  {cat: 'Landscaping · Trees', name: 'Umbrella Pine', x: -36, y: 6, z: 52, d: 28},
  {cat: 'Landscaping · Trees', name: 'Flowering Shrub', x: -24, y: 1.5, z: 52, d: 12},
  {cat: 'Landscaping · Trees', name: 'Mixed Tree Grove', x: -60, y: 5, z: 72, d: 52},
  {cat: 'Harbor Craft', name: 'ASD Tugboat (28 m)', x: 20, y: 4, z: 52, d: 62},
  {cat: 'Harbor Craft', name: 'Pilot Boat 2700 (27 m)', x: 54, y: 3, z: 52, d: 56},
  {cat: 'Harbor Craft', name: 'Barge Tug (27 m)', x: 86, y: 3.5, z: 52, d: 58},
  {cat: 'Container & Cargo', name: 'Container · Gearless (214 m)', x: 0, y: 14, z: -120, d: 280},
];

runSim({duration: 10, fps: 60, theme: 'light', hud: {enabled: false, title: 'b', subtitle: ''}, director: {enabled: false}, watermark: '', cam: {tx: 0, ty: 2, tz: 0, az: 38, el: 30, d: 120, fov: 28}}, async ({cfg, canvas, capture}) => {
  const st = createToyStage(canvas, {fov: cfg.cam.fov});
  if (st.scene.fog) {
    st.scene.fog.near = 1200;
    st.scene.fog.far = 2600;
  }
  const root = new THREE.Group();
  st.scene.add(root);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000).rotateX(-Math.PI / 2), toyMat(TOY.ground, {rough: 0.95}));
  g.receiveShadow = true;
  root.add(g);
  const add = (o, x, z, ry = 0, y = 0) => {
    o.position.set(x, y, z);
    o.rotation.y = ry;
    root.add(o);
    return o;
  };
  const addGroundLabel = (text, x, z, {h = 1.15, ry = Math.PI / 2, fg = '#242d42'} = {}) => {
    const tex = textTex(text, {fg, bg: null, weight: 800, px: 72, pad: 12});
    const w = (h * tex.image.width) / tex.image.height;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2),
      decalMat(tex, {rough: 0.92, opaque: false}),
    );
    mesh.receiveShadow = true;
    return add(mesh, x, z, ry, 0.02);
  };
  // row 1: trucks
  const tt = V.buildToyTerminalTractor();
  add(tt.group, 8, 0);
  const ch = V.buildToyTerminalChassis();
  add(ch.group, 8 + -1.6 - ch.kingpin, 0);
  const hero = PR.buildToyContainer({color: TOY.orange, id: 'AURU 482113 9', logo: 'white'});
  add(hero.group, 8 + -1.6 - ch.kingpin + ch.boxX, 0, 0, ch.deckY);
  const pm = V.buildToyPrimeMover();
  add(pm.group, 8, 14);
  const sk = V.buildToySkeletalTrailer();
  add(sk.group, 8 - 2.3 - sk.kingpin, 14);
  const box2 = PR.buildToyContainer({color: TOY.teal, id: 'KSTU 305528 5', logo: 'white', reefer: true});
  add(box2.group, 8 - 2.3 - sk.kingpin + sk.boxX, 14, 0, sk.deckY);
  // the red cab-over road tractor (TRK-8812 in the film) on its own skeletal trailer
  const rc = V.buildToyRedCabTractor();
  add(rc.group, 8, 28);
  const sk2 = V.buildToySkeletalTrailer();
  add(sk2.group, 8 + rc.fifth.x - sk2.kingpin, 28);
  const box3 = PR.buildToyContainer({color: TOY.orange, id: 'AURU 482113 9', logo: 'white'});
  add(box3.group, 8 + rc.fifth.x - sk2.kingpin + sk2.boxX, 28, 0, sk2.deckY);
  const police = V.buildToyPoliceCruiser();
  add(police.group, 18, -14);
  // scale rulers (AGENTS.md 1b): a person of each class beside the tractor, the forklift and the police car (all scaled to their class)
  add(PR.buildToyPerson({cls: 'terminal'}).group, 13, 6, -Math.PI / 2);
  add(PR.buildToyPerson({cls: 'gse'}).group, 36, 24, -Math.PI / 2);
  add(PR.buildToyPerson({cls: 'terminal'}).group, 22, -11, -Math.PI / 2);
  // reach stacker reaching to a box
  const rs = V.buildToyReachStacker();
  add(rs.group, 30, 4, Math.PI / 2);
  rs.reach(11, 5.1);
  const sc = V.buildToyStraddleCarrier();
  add(sc.group, 48, 10);
  sc.setLift(1.4);
  const scBox = PR.buildToyContainer({color: TOY.blue});
  add(scBox.group, 48, 10, 0, 1.4 - PR.BOX.H);
  sc.setLift(5.0);
  scBox.group.position.y = 5.0 - PR.BOX.H;
  const eh = V.buildToyEmptyHandler();
  add(eh.group, 60, -12);
  const fl = buildToyForklift();
  add(fl.group, 40, 24);
  const rtg = V.buildToyRTG();
  add(rtg.group, -30, 10);
  rtg.setTrolley(-4);
  rtg.setHoist(6);
  const field = PR.buildContainerField([
    {x: -30, z: 4, len: 16, color: TOY.blue}, {x: -30, z: 0.4, len: 16, color: TOY.white}, {x: -30, z: 4, y: 3.6, len: 16, color: TOY.teal},
    {x: -30, z: 7.6, len: 16, color: TOY.orange}, {x: -30, z: 11.2, len: 16, color: '#8fb0f7'}, {x: -30, z: 14.8, len: 16, color: '#2c3b6e'},
  ]);
  root.add(field.group);
  // floating things: lifted out of the water by default (keel on the lot, like a ship on a stand); W shows the waterline
  const floats = [];
  const float = (o, x, z, ry = 0) => {
    add(o.group, x, z, ry);
    floats.push(o);
    return o;
  };
  // every vessel registered so the panel can rebuild it in place with another hull: {name, make, o, x, z, extra}
  const SHIPS = [];
  const reg = (name, make, o, x, z, extra = null) => SHIPS.push({name, make, o, x, z, extra});
  const tug = float(S.buildToyTugboat(), 20, 52);
  const pb = float(S.buildToyPilotBoat(), 54, 52);
  const btug = float(S.buildToyTugBarge(), 86, 52);
  reg('ASD Tugboat (28 m)', S.buildToyTugboat, tug, 20, 52);
  reg('Pilot Boat 2700 (27 m)', S.buildToyPilotBoat, pb, 54, 52);
  reg('Barge Tug (27 m)', S.buildToyTugBarge, btug, 86, 52);
  const lm = I.buildToyLightMast();
  add(lm.group, -10, -10);
  const qc = I.buildToyQuayCrane();
  add(qc.group, -10, -50);
  qc.setTrolley(-30);
  qc.setHoist(8);
  const llc = I.buildToyLevelLuffingCrane();
  add(llc.group, -72, -48);
  add(I.buildToyConveyor({length: 48, height: 6.5}).group, -135, -48);
  add(I.buildToyTransferTower({height: 18}).group, -138, -48);
  add(I.buildToyStockpile({length: 56, width: 20, height: 6, material: 'coal'}).group, -165, -24);
  const sr = I.buildToyStackerReclaimer();
  add(sr.group, -165, 4);
  add(V.buildToyExcavator().group, -95, -18);
  add(V.buildToyWheelLoader().group, -115, -18);
  add(V.buildToyDumpTruck().group, -135, -18);
  add(I.buildToyBreastingDolphin().group, 145, -22);
  add(I.buildToyMooringDolphin().group, 165, -22);
  add(I.buildToyCatwalk({length: 20}).group, 145, -22);
  add(I.buildToyLoadingArm().group, 145, -14);
  add(I.buildToyFlexibleHoseManifold().group, 132, -14);
  const hmc = I.buildToyHMC();
  add(hmc.group, 290, -68, 0);
  addGroundLabel('MOBILE HARBOUR CRANE', 303, -68, {h: 1.5});
  add(PR.buildToyPerson({cls: 'real'}).group, 290, -56, 0);
  const hmcCradle = I.buildToyMHCQuayCradle({slots: ['spreader', 'hook', 'clamshell', 'orangePeel']});
  add(hmcCradle.group, 326, -68, 0);
  const cradleSpreader = I.buildSpreaderAttachment();
  cradleSpreader.setMode(20);
  hmcCradle.bays.get('spreader').mount.add(cradleSpreader.group);
  cradleSpreader.group.position.y = 1.15;
  hmcCradle.bays.get('hook').mount.add(I.buildHookAttachment().group);
  hmcCradle.bays.get('hook').mount.children[0].position.y = 3.4;
  hmcCradle.bays.get('clamshell').mount.add(I.buildClamshellAttachment().group);
  hmcCradle.bays.get('clamshell').mount.children[0].position.y = 3.35;
  hmcCradle.bays.get('orangePeel').mount.add(I.buildOrangePeelAttachment().group);
  hmcCradle.bays.get('orangePeel').mount.children[0].position.y = 3.3;
  for (const [kind, label] of [
    ['spreader', 'SPREADER'],
    ['hook', 'HOOK'],
    ['clamshell', 'CLAMSHELL'],
    ['orangePeel', 'ORANGE PEEL'],
  ]) {
    const bay = hmcCradle.bays.get(kind);
    addGroundLabel(label, 326 + 3.8, -68 + bay.localPos.z);
  }
  const gsuRope = I.buildToyGSU({type: 'ropeTrolley', number: '01'});
  add(gsuRope.group, 385, -50);
  addGroundLabel('GSU ROPE-TROLLEY', 385, -34, {h: 1.4, ry: 0});
  add(PR.buildToyPerson({cls: 'real'}).group, 396.5, -36, 0);
  const gsuMach = I.buildToyGSU({type: 'machineryTrolley', number: '02'});
  add(gsuMach.group, 445, -50);
  addGroundLabel('GSU MACHINERY-TROLLEY', 445, -34, {h: 1.4, ry: 0});
  add(PR.buildToyPerson({cls: 'real'}).group, 457.5, -34, 0);
  const qcLineup = I.buildToyQuayCrane({number: '01', railGauge: 30.48});
  add(qcLineup.group, 505, -50);
  addGroundLabel('STS QUAY CRANE (30.48m)', 505, -29, {h: 1.4, ry: 0});
  add(PR.buildToyPerson({cls: 'terminal'}).group, 518, -32, 0);
  const qcPanamax = I.buildToyPanamaxSTS({number: 'P1'});
  add(qcPanamax.group, 550, -50);
  addGroundLabel('PANAMAX STS', 550, -34, {h: 1.4, ry: 0});
  add(PR.buildToyPerson({cls: 'terminal'}).group, 563, -36, 0);
  const qcLowProf = I.buildToyLowProfileSTS({number: 'L1'});
  add(qcLowProf.group, 595, -50);
  addGroundLabel('LOW-PROFILE STS', 595, -34, {h: 1.4, ry: 0});
  add(PR.buildToyPerson({cls: 'terminal'}).group, 608, -36, 0);
  const qcMegamax = I.buildToyMegamaxSTS({number: 'M1'});
  add(qcMegamax.group, 645, -50);
  addGroundLabel('MEGAMAX STS (72m)', 645, -29, {h: 1.4, ry: 0});
  add(PR.buildToyPerson({cls: 'terminal'}).group, 659, -32, 0);
  // Trucks passing underneath GSU hoppers & STS portal to verify live clearance
  const gsuDump1 = V.buildToyDumpTruck();
  add(gsuDump1.group, 385, -51.5);
  const gsuDump2 = V.buildToyDumpTruck();
  add(gsuDump2.group, 445, -52.0);
  const stsRig = new THREE.Group();
  const stsTractor = V.buildToyTerminalTractor();
  const stsChassis = V.buildToyTerminalChassis();
  stsChassis.group.position.x = -11.5;
  const stsBox = PR.buildToyContainer({color: TOY.blue, id: 'KSTU 402190 1', logo: 'white'});
  stsBox.group.position.set(-11.5, stsChassis.deckY, 0);
  stsRig.add(stsTractor.group, stsChassis.group, stsBox.group);
  add(stsRig, 505, -50);
  add(I.buildToyPneumaticSilo().group, -165, 54);
  add(I.buildToyTransitShed().group, 195, -68);
  add(V.buildToyMafiTrailer().group, 102, -18);
  add(V.buildToySPMT().group, 102, -26);
  add(PR.buildToyContainer({len: PR.BOX.L20, type: 'isoTank', color: TOY.blue}).group, 86, -18);
  add(PR.buildToyContainer({len: PR.BOX.L40, type: 'flatRack', color: TOY.orange}).group, 82, -26);
  add(I.buildToyLinkspan().group, 175, 22);
  add(I.buildToyPBB().group, 185, 42);
  const gate = I.buildToyGate({lanes: [{z: -2, dir: 1}, {z: 2, dir: 1}, {z: 8, dir: -1}, {z: 12, dir: -1}]});
  add(gate.group, 80, 20);
  gate.setBarrier(1, 1);
  const rr = I.buildToyReeferRack({bays: 2});
  add(rr.group, 80, -20);
  const off = I.buildToyOffice();
  add(off.group, 120, -20);
  add(I.buildToyIndustrialFence({length: 24}).group, 120, 22);
  // landscaping tree variations showcase + a small mixed cluster behind them
  I.TREE_VARIANTS.forEach((variant, i) => {
    add(I.buildToyTree({variant, seed: i + 1}).group, -96 + i * 12, 52);
  });
  const grove = [
    ['broadleaf', -74, 68, 1.05, 11], ['pine', -67, 73, 0.95, 12], ['birch', -60, 67, 1.0, 13],
    ['umbrella', -53, 73, 1.0, 14], ['cypress', -46, 68, 0.9, 15], ['blossom', -64, 77, 0.88, 16],
    ['pine', -56, 78, 0.82, 17], ['shrub', -69, 67, 1.0, 18], ['shrub', -50, 74, 0.85, 19],
  ];
  for (const [variant, tx, tz, scale, seed] of grove) {
    add(I.buildToyTree({variant, scale, seed}).group, tx, tz, seed * 0.7);
  }
  // the fleet, grouped by ship category and ordered low-to-tall so taller vessels sit at the back without blocking
  const ship = float(S.buildToyShip(), 0, -120);
  const loadUp = (o) => o.group.add(PR.buildContainerField(S.shipLoad(o)).group);
  loadUp(ship);
  reg('Container · Gearless (214 m)', S.buildToyShip, ship, 0, -120, loadUp);
  const FLEET = [
    ['Container & Cargo', 'Feeder 1,000 TEU (140 m)', S.buildToyFeeder1000],
    ['Container & Cargo', 'General Cargo (140 m)', S.buildToyCargoShip],
    ['Container & Cargo', 'Livestock Carrier (120 m)', S.buildToyLivestockCarrier],
    ['Container & Cargo', 'Coal Barge 300 ft (91 m)', S.buildToyCoalBarge],
    ['Container & Cargo', 'Bulk Carrier (190 m)', S.buildToyBulkCarrier],
    ['Tankers', 'CPO Barge 4,500 t (75 m)', S.buildToyCPOBarge],
    ['Tankers', 'Small Tanker 15,000 t (145 m)', S.buildToySmallTanker],
    ['Tankers', 'Crude Oil Tanker (230 m)', S.buildToyOilTanker],
    ['Tankers', 'LNG Carrier · Moss (260 m)', S.buildToyLNGCarrier],
    ['Ro-Ro & Passenger', 'Ro-Pax Ferry (120 m)', S.buildToyFerry],
    ['Ro-Ro & Passenger', 'Cruise Ship (230 m)', S.buildToyPassengerShip],
    ['Ro-Ro & Passenger', 'Ro-Ro Car Carrier (200 m)', S.buildToyRoRo],
  ];
  // two columns side by side behind the main container ship, wider gap so ships are clean to inspect from any angle
  const COL_X = 155;
  const COL_GAP = 42;
  const colZ = [-120 - ship.beam / 2 - 22, -120 - ship.beam / 2 - 22];
  FLEET.forEach(([cat, name, make, extra], i) => {
    const o = make();
    const col = i % 2;
    const x = col === 0 ? -COL_X : COL_X;
    colZ[col] -= COL_GAP + o.beam / 2;
    float(o, x, colZ[col]);
    extra?.(o);
    reg(name, make, o, x, colZ[col], extra);
    SPOTS.push({cat, name, x, y: o.draft * 0.5 + 8, z: colZ[col], d: Math.max(95, o.length * 1.15)});
    colZ[col] -= o.beam / 2;
  });
  SPOTS.splice(1, 0, {cat: 'Views', name: 'Fleet Overview', x: 0, y: 12, z: (Math.min(colZ[0], colZ[1]) - 120) / 2, d: Math.max(740, COL_X * 2 + 300)});
  let lifted = true;
  const lift = () => floats.forEach((o) => (o.group.position.y = lifted ? o.draft : 0));
  lift();
  /** a vessel rebuilt in place with hull overrides ({} = as designed) */
  const rebuild = (e, hull) => {
    root.remove(e.o.group);
    const o = e.make({hull});
    add(o.group, e.x, e.z);
    e.extra?.(o);
    floats[floats.indexOf(e.o)] = o;
    e.o = o;
    lift();
  };
  const D2R = Math.PI / 180;

  // the camera now and where it is easing to: {x, y, z, az, el, d}, angles in degrees
  const home = () => ({x: cfg.cam.tx, y: cfg.cam.ty, z: cfg.cam.tz, az: cfg.cam.az, el: cfg.cam.el, d: cfg.cam.d});
  let cam = home();
  let goal = home();
  let goGlobal = null; // the list's jump, for the panel
  if (!capture) {
    const app = document.getElementById('app');
    const font = 'Inter,system-ui,sans-serif';
    const hint = document.createElement('div');
    hint.style.cssText = `position:absolute;left:16px;top:16px;padding:7px 12px;border-radius:10px;background:rgba(15,23,48,.82);color:#fff;font:600 12.5px ${font};pointer-events:none;white-space:nowrap;z-index:5`;
    hint.textContent = 'Drag orbit · right-drag pan · scroll zoom · [ ] next model · M menu · 0 overview · C reset · W waterline · space pause';
    app.appendChild(hint);
    let menuOpen = false;
    const toggle = document.createElement('button');
    toggle.style.cssText = `all:unset;position:absolute;right:16px;top:16px;cursor:pointer;padding:7px 13px;border-radius:10px;background:rgba(255,255,255,.92);color:#1b2550;box-shadow:0 4px 18px rgba(30,40,90,.16);font:600 12.5px ${font};z-index:6;user-select:none`;
    app.appendChild(toggle);
    const list = document.createElement('div');
    list.style.cssText = `position:absolute;right:16px;top:54px;display:none;flex-direction:column;gap:2px;max-height:calc(100vh - 70px);overflow-y:auto;padding:8px;border-radius:12px;background:rgba(255,255,255,.94);box-shadow:0 6px 24px rgba(30,40,90,.18);font:600 12.5px ${font};z-index:5;min-width:235px`;
    app.appendChild(list);
    const syncMenu = () => {
      list.style.display = menuOpen ? 'flex' : 'none';
      toggle.textContent = menuOpen ? 'Models ✕' : 'Models ☰';
    };
    const setMenu = (v) => {
      menuOpen = v;
      syncMenu();
    };
    toggle.addEventListener('click', () => setMenu(!menuOpen));
    syncMenu();
    let sel = -1;
    let lastCat = null;
    const items = SPOTS.map((s, i) => {
      if (s.cat !== lastCat) {
        lastCat = s.cat;
        const hd = document.createElement('div');
        hd.textContent = s.cat;
        hd.style.cssText = `font:700 10.5px ${font};letter-spacing:.06em;text-transform:uppercase;color:#6c789e;padding:${i ? '8px' : '2px'} 8px 3px;white-space:nowrap`;
        list.appendChild(hd);
      }
      const b = document.createElement('button');
      b.textContent = s.name;
      b.style.cssText = 'all:unset;cursor:pointer;padding:5px 10px;border-radius:8px;color:#1b2550;white-space:nowrap';
      b.addEventListener('click', () => go(i));
      list.appendChild(b);
      return b;
    });
    const mark = () => items.forEach((b, i) => {
      b.style.background = i === sel ? '#2f5bea' : 'transparent';
      b.style.color = i === sel ? '#fff' : '#1b2550';
    });
    // keeps the angle you are looking from, moves the target and the distance
    const go = (i) => {
      sel = (i + SPOTS.length) % SPOTS.length;
      const s = SPOTS[sel];
      goal = {...goal, x: s.x, y: s.y, z: s.z, d: s.d};
      mark();
    };
    goGlobal = go;
    let drag = null;
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      drag = {x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey};
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const s = innerWidth / 1600;
      const dx = (e.clientX - drag.x) / s;
      const dy = (e.clientY - drag.y) / s;
      drag.x = e.clientX;
      drag.y = e.clientY;
      if (drag.pan) {
        const a = goal.az * D2R;
        const k = (0.5 * goal.d) / 900;
        const se = Math.sin(goal.el * D2R);
        goal.x -= (Math.cos(a) * dx + (Math.sin(a) * dy) / se) * k;
        goal.z -= (-Math.sin(a) * dx + (Math.cos(a) * dy) / se) * k;
      } else {
        goal.az -= dx * 0.3;
        goal.el = clamp(goal.el + dy * 0.25, 2, 88);
      }
      cam = {...goal};
    });
    const end = () => (drag = null);
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      goal.d = clamp(goal.d * Math.exp(e.deltaY * 0.0012), 4, 1600);
    }, {passive: false});
    addEventListener('keydown', (e) => {
      if (e.key === ']') go(sel + 1);
      else if (e.key === '[') go(sel < 0 ? -1 : sel - 1);
      else if (e.key === '0') go(0);
      else if (e.key === 'm' || e.key === 'M') setMenu(!menuOpen);
      else if (e.key === 'w' || e.key === 'W') {
        lifted = !lifted;
        lift();
      }
      else if (e.key === 'c' || e.key === 'C') {
        goal = home();
        sel = -1;
        mark();
      }
    });
  }
  window.BENCH = {st, rs, sc, qc, hmc, SPOTS, floats, SHIPS, rebuild, view: (o) => (goal = {...goal, ...o}), go: (i) => goGlobal?.(i)};
  return {
    resize() {
      st.resize(1600, capture ? 900 : Math.round((1600 * innerHeight) / innerWidth) || 900, 1);
    },
    render(t) {
      for (const o of floats) o.bob?.(t);
      // Dummy motion + Quick-Change demo for Mobile Harbor Crane
      const attList = ['spreader', 'hook', 'clamshell', 'orangePeel'];
      const phase = Math.floor(t / 4.0) % 4;
      const subT = (t % 4.0) / 4.0;
      hmc.setAttachment(attList[phase]);
      hmc.setQuickCoupling({
        landed: subT < 0.18 ? 1 : 0,
        locked: subT > 0.12 ? 1 : 0,
        plugged: subT > 0.1 ? 1 : 0,
      });
      hmc.setSlew(Math.sin(t * 0.35) * 0.55);
      hmc.setLuff(0.72 + Math.sin(t * 0.55) * 0.32);
      hmc.setHoist(14 + Math.sin(t * 0.8) * 6.5);
      hmc.setRotator(Math.sin(t * 0.65) * 0.9);
      hmc.setSpreaderMode([20, 40, 45][Math.floor(t / 1.4) % 3]);
      hmc.setGrabOpen(0.5 + 0.5 * Math.sin(t * 2.2));
      hmc.setHookSwivel(t * 1.2);
      hmc.setPendulum(Math.sin(t * 1.6) * 0.05, Math.cos(t * 1.3) * 0.04);
      const outT = 0.5 + 0.5 * Math.cos(t * 0.5);
      hmc.setOutriggers(clamp(outT * 1.4, 0, 1), clamp((outT - 0.35) * 1.6, 0, 1));
      const travelPhase = outT < 0.25;
      hmc.setSteer(travelPhase ? 'crab' : 'straight', travelPhase ? Math.sin(t * 1.4) * 0.55 : 0);
      if (travelPhase) hmc.roll(Math.sin(t * 1.4) * 0.04);
      // Realistic 10s GSU unloading + boom stow cycle & truck clearance demo
      const gsuT = t % 10.0;
      const driveGSU = (gsu, holdZ, hopZ, rimY, girdY) => {
        if (gsuT < 2.0) {
          // Lower into ship hold & close grab
          const k = gsuT / 2.0;
          gsu.setBoom(0);
          gsu.setTrolley(holdZ);
          gsu.setHoist(lerp(14, 3.5, clamp(k * 1.4, 0, 1)));
          gsu.setGrab(clamp(1 - (k - 0.55) * 2.4, 0, 1));
        } else if (gsuT < 4.5) {
          // Hoist & travel trolley to hopper
          const k = (gsuT - 2.0) / 2.5;
          gsu.setBoom(0);
          gsu.setHoist(lerp(3.5, rimY + 3.2, clamp(k * 1.6, 0, 1)));
          gsu.setTrolley(lerp(holdZ, hopZ, clamp((k - 0.2) * 1.25, 0, 1)));
          gsu.setGrab(0);
        } else if (gsuT < 6.0) {
          // Dump into hopper
          const k = (gsuT - 4.5) / 1.5;
          gsu.setBoom(0);
          gsu.setTrolley(hopZ);
          gsu.setHoist(rimY + 3.2);
          gsu.setGrab(Math.sin(k * Math.PI));
        } else if (gsuT < 7.8) {
          // Return trolley to hold
          const k = (gsuT - 6.0) / 1.8;
          gsu.setBoom(0);
          gsu.setTrolley(lerp(hopZ, holdZ, k));
          gsu.setHoist(lerp(rimY + 3.2, 14, k));
          gsu.setGrab(0.4);
        } else {
          // Park grab high at hopper & stow boom cleanly
          const k = (gsuT - 7.8) / 2.2;
          gsu.setTrolley(hopZ);
          gsu.setHoist(girdY - 5.0);
          gsu.setGrab(0.1);
          gsu.setBoom(Math.sin(k * Math.PI) * 0.85);
        }
      };
      driveGSU(gsuRope, -38, -1.5, 15.2, 24.0);
      gsuRope.setCab(-14 + Math.sin(t * 0.7) * 5);
      driveGSU(gsuMach, -44, -2.0, 16.8, 26.5);
      const boomStow = gsuT >= 7.8 ? Math.sin(((gsuT - 7.8) / 2.2) * Math.PI) * 0.85 : 0;
      const spMode = [20, 40, 45][Math.floor(t / 2.0) % 3];
      const spFlip = 0.5 + 0.5 * Math.sin(t * 1.4);
      const spLand = (t % 4.0) > 1.2 && (t % 4.0) < 3.0;
      const spLock = (t % 4.0) > 1.6 && (t % 4.0) < 2.6;
      for (const crane of [qc, qcLineup, qcPanamax, qcLowProf, qcMegamax]) {
        crane.setBoom(boomStow);
        crane.setTrolley(boomStow > 0.03 ? -4 : (crane === qcMegamax ? -46 : -28) + Math.sin(t * 0.8) * 16);
        crane.setHoist(boomStow > 0.03 ? 17 : (crane === qcMegamax ? 22 : 10) + Math.cos(t * 1.05) * 7.0);
        crane.setSpreaderMode(spMode);
        crane.setFlippers(spFlip);
        crane.setTwistlock({landed: spLand, locked: spLock});
      }
      // Trucks driving under GSU hoppers & STS portal
      const dumpDx = Math.sin(t * 0.65) * 10;
      gsuDump1.group.position.x = 385 + dumpDx;
      gsuDump1.roll(dumpDx * 0.02);
      gsuDump2.group.position.x = 445 - dumpDx;
      gsuDump2.roll(-dumpDx * 0.02);
      const stsDx = Math.sin(t * 0.55) * 12;
      stsRig.position.x = 505 + stsDx;
      stsTractor.roll(stsDx * 0.02);
      stsChassis.roll(stsDx * 0.02);
      if (capture) cam = home();
      else for (const k of ['x', 'y', 'z', 'az', 'el', 'd']) cam[k] = lerp(cam[k], goal[k], 0.14);
      st.frame({tx: cam.x, ty: cam.y, tz: cam.z, az: cam.az * D2R, el: cam.el * D2R, d: cam.d, fov: cfg.cam.fov});
      return {};
    },
  };
});
