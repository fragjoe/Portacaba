// A bench for Portline's models: isolated single-object preview, side-by-side comparison,
// and optional full-lot overview. Supports ?model=<id>, ?compare=id1,id2, and ?mode=lot.
// Live in a browser: drag = orbit, right-drag or shift-drag = pan, wheel = zoom; [ and ] jump
// between models, M = visual catalog, / = search, R = scale ruler, W = waterline, C = reset camera.
import * as THREE from 'three';
import {runSim} from '../../../../kit/runtime.js';
import {textTex, decalMat} from '../../../core/parts.js';
import {WATER} from '../../../models/infra.js';
import * as PR from '../../../models/props.js';
import {CATALOG, BY_ID, COMPARE_PRESETS} from './catalog.js';
import {createLoadingScreen} from '../../../core/loading.js';
import {createBenchUI} from './ui.js';
import {buildBenchStage} from './stage-setup.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const D2R = Math.PI / 180;

function parseInitialParams(cfg) {
  const q = new URLSearchParams(location.search);
  const h = new URLSearchParams(location.hash.replace(/^#/, ''));
  const rawCmp = cfg.compare ?? q.get('compare') ?? h.get('compare');
  const rawModel = cfg.model ?? q.get('model') ?? h.get('model');
  const rawMode = cfg.mode ?? q.get('mode') ?? h.get('mode');

  const compareIds = (Array.isArray(rawCmp) ? rawCmp : typeof rawCmp === 'string' ? rawCmp.split(',') : [])
    .map((s) => s.trim())
    .filter((id) => BY_ID.has(id));

  if (compareIds.length >= 2) {
    return {mode: 'compare', activeId: compareIds[0], compareIds};
  }
  if (rawMode === 'lot') {
    return {mode: 'lot', activeId: CATALOG[0].id, compareIds: []};
  }
  const activeId = compareIds[0] || (BY_ID.has(rawModel) ? rawModel : CATALOG[0].id);
  return {mode: 'single', activeId, compareIds};
}

runSim(
  {
    duration: 10,
    fps: 60,
    theme: 'light',
    hud: {enabled: false, title: 'b', subtitle: ''},
    director: {enabled: false},
    watermark: '',
    cam: {tx: 0, ty: 2, tz: 0, az: 38, el: 30, d: 120, fov: 28},
  },
  async ({cfg, canvas, capture}) => {
    const loader = createLoadingScreen({
      title: '3D Catalog',
      disabled: capture,
    });
    const {st, ground, water, stageGroup} = await buildBenchStage({loader, canvas, cfg});

    const addGroundLabel = (text, x, z, {h = 1.25, ry = Math.PI / 2, fg = '#242d42'} = {}) => {
      const tex = textTex(text, {fg, bg: null, weight: 800, px: 72, pad: 12});
      const w = (h * tex.image.width) / tex.image.height;
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2),
        decalMat(tex, {rough: 0.92, opaque: false}),
      );
      mesh.position.set(x, 0.02, z);
      mesh.rotation.y = ry;
      mesh.receiveShadow = true;
      stageGroup.add(mesh);
      return mesh;
    };

    const state = {
      ...parseInitialParams(cfg),
      lifted: true,
      showRuler: false,
    };

    let activeItems = []; // [{entry, inst, x, z}]
    let camHome = {x: cfg.cam.tx, y: cfg.cam.ty, z: cfg.cam.tz, az: cfg.cam.az, el: cfg.cam.el, d: cfg.cam.d};
    let cam = {...camHome};
    let goal = {...camHome};

    const hasFloat = () =>
      activeItems.length > 0 &&
      (state.mode === 'lot' ? activeItems.some(({entry}) => entry.isFloat) : activeItems.every(({entry}) => entry.isFloat));

    const applyWaterline = () => {
      const useWater = !state.lifted && hasFloat();
      ground.visible = !useWater;
      water.group.visible = useWater;
      for (const {entry, inst} of activeItems) {
        if (entry.isFloat) inst.group.position.y = useWater ? 0 : (inst.draft ?? 0);
      }
    };

    const syncUrlHash = () => {
      if (capture) return;
      if (state.mode === 'compare' && state.compareIds.length > 0) {
        history.replaceState(null, '', `#compare=${state.compareIds.join(',')}`);
      } else if (state.mode === 'lot') {
        history.replaceState(null, '', '#mode=lot');
      } else {
        history.replaceState(null, '', `#model=${state.activeId}`);
      }
    };

    const frameBox = (box, fallback = {y: 4, d: 80}, azDeg = goal?.az ?? 38, elDeg = goal?.el ?? 30) => {
      if (box.isEmpty()) return {x: 0, y: fallback.y, z: 0, d: fallback.d};
      const c = box.getCenter(new THREE.Vector3());
      const sz = box.getSize(new THREE.Vector3());
      const az = azDeg * D2R;
      const el = elDeg * D2R;
      const projW = sz.x * Math.abs(Math.cos(az)) + sz.z * Math.abs(Math.sin(az));
      const projH =
        sz.x * Math.abs(Math.sin(el) * Math.sin(az)) +
        sz.y * Math.abs(Math.cos(el)) +
        sz.z * Math.abs(Math.sin(el) * Math.cos(az));
      const halfDepth =
        0.5 *
        (sz.x * Math.abs(Math.cos(el) * Math.sin(az)) +
          sz.y * Math.abs(Math.sin(el)) +
          sz.z * Math.abs(Math.cos(el) * Math.cos(az)));
      const tanV = Math.tan(cfg.cam.fov * D2R * 0.5);
      const aspect = innerWidth > 0 && innerHeight > 0 ? innerWidth / innerHeight : 16 / 9;
      const tanH = tanV * aspect;
      const pad = 1.28;
      const d = clamp(Math.max((projH * 0.5 * pad) / tanV, (projW * 0.5 * pad) / tanH) + halfDepth * 0.65, 14, 1100);
      return {x: c.x, y: c.y, z: c.z, d};
    };

    const applyStageBounds = (box) => {
      const c = box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3());
      const sz = box.isEmpty() ? new THREE.Vector3(20, 10, 20) : box.getSize(new THREE.Vector3());
      const span = Math.max(sz.x, sz.z, 20);
      const size = state.mode === 'lot'
        ? clamp(span * 1.45, 1200, 2400)
        : clamp(Math.max(span * 4.5, camHome.d * 2.2), 240, 2400);
      const s = size / 2400;
      ground.scale.set(s, 1, s);
      ground.position.set(c.x, 0, c.z);
      water.group.scale.set(s, 1, s);
      water.group.position.set(c.x, -WATER, c.z);
      if (st.scene.fog) {
        st.scene.fog.near = camHome.d + span * 0.65;
        st.scene.fog.far = camHome.d + size * 0.65;
      }
      const half = state.mode === 'lot' ? clamp(span * 0.65, 180, 600) : clamp(span * 0.9, 24, 320);
      st.sun.target.position.set(c.x, 0, c.z);
      st.sun.target.updateMatrixWorld();
      st.sun.position.set(c.x - half * 0.9, half * 1.4, c.z + half * 0.8);
      const sc = st.sun.shadow.camera;
      sc.left = -half;
      sc.right = half;
      sc.top = half;
      sc.bottom = -half;
      sc.near = 1;
      sc.far = half * 4.5;
      sc.updateProjectionMatrix();
    };

    const rebuildStage = ({resetCam = true} = {}) => {
      stageGroup.clear();
      activeItems = [];
      let stageBox = new THREE.Box3();

      if (state.mode === 'single') {
        const entry = BY_ID.get(state.activeId) || CATALOG[0];
        const inst = entry.build();
        stageGroup.add(inst.group);
        activeItems.push({entry, inst, x: 0, z: 0});
        applyWaterline();

        inst.group.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(inst.group);

        if (state.showRuler) {
          const person = PR.buildToyPerson({cls: entry.scaleClass || 'terminal'});
          person.group.position.set(box.max.x + 2.2, 0, Math.min(box.max.z, 4));
          person.group.rotation.y = -Math.PI / 2;
          stageGroup.add(person.group);
        }

        const f = frameBox(box);
        camHome = {
          ...camHome,
          x: f.x,
          y: f.y,
          z: f.z,
          d: f.d,
        };
        stageBox = box;
      } else if (state.mode === 'compare') {
        const entries = state.compareIds.map((id) => BY_ID.get(id)).filter(Boolean);
        const built = entries.map((entry) => {
          const inst = entry.build();
          inst.group.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(inst.group);
          const sz = box.getSize(new THREE.Vector3());
          return {entry, inst, box, sz};
        });

        const maxLen = built.reduce((m, b) => Math.max(m, b.sz.x), 12);
        const gap = clamp(maxLen * 0.14, 4, 24);
        const totalZ = built.reduce((s, b) => s + b.sz.z, 0) + gap * Math.max(0, built.length - 1);
        let cursorZ = -totalZ * 0.5;
        const combined = new THREE.Box3();

        for (const item of built) {
          const c = item.box.getCenter(new THREE.Vector3());
          const x = -c.x;
          const z = cursorZ - item.box.min.z;
          item.inst.group.position.set(x, 0, z);
          stageGroup.add(item.inst.group);
          activeItems.push({entry: item.entry, inst: item.inst, x, z});

          addGroundLabel(item.entry.name.toUpperCase(), item.box.max.x + x + 3.2, z, {h: 1.35, ry: Math.PI / 2});
          cursorZ += item.sz.z + gap;
        }

        applyWaterline();
        stageGroup.updateMatrixWorld(true);
        for (const {inst} of activeItems) combined.expandByObject(inst.group);

        if (state.showRuler && !combined.isEmpty()) {
          const person = PR.buildToyPerson({cls: built[0]?.entry.scaleClass || 'terminal'});
          person.group.position.set(combined.max.x + 2.5, 0, combined.max.z + 1.5);
          person.group.rotation.y = -Math.PI / 2;
          stageGroup.add(person.group);
        }

        const f = frameBox(combined, {y: 8, d: 140});
        camHome = {...camHome, ...f};
        stageBox = combined;
      } else {
        // 'lot' mode: clean category-grouped grid of all CATALOG items
        const byCat = new Map();
        for (const entry of CATALOG) {
          if (!byCat.has(entry.cat)) byCat.set(entry.cat, []);
          byCat.get(entry.cat).push(entry);
        }
        let rowZ = 0;
        const combined = new THREE.Box3();
        for (const [cat, list] of byCat) {
          let colX = 0;
          let rowDepth = 0;
          addGroundLabel(cat.toUpperCase(), -16, rowZ, {h: 2.4, ry: Math.PI / 2});
          for (const entry of list) {
            const inst = entry.build();
            inst.group.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(inst.group);
            const sz = box.getSize(new THREE.Vector3());
            const x = colX - box.min.x;
            const z = rowZ - box.min.z * 0.5;
            inst.group.position.set(x, 0, z);
            stageGroup.add(inst.group);
            activeItems.push({entry, inst, x, z});
            colX += sz.x + 14;
            rowDepth = Math.max(rowDepth, sz.z);
          }
          rowZ += rowDepth + 24;
        }
        applyWaterline();
        stageGroup.updateMatrixWorld(true);
        for (const {inst} of activeItems) combined.expandByObject(inst.group);
        const f = frameBox(combined, {y: 12, d: 420});
        camHome = {...camHome, ...f};
        stageBox = combined;
      }

      applyStageBounds(stageBox);

      if (resetCam) {
        goal = {...goal, x: camHome.x, y: camHome.y, z: camHome.z, d: camHome.d};
        if (capture) cam = {...goal};
      }
      syncUrlHash();
    };

    let ui = null;
    const selectSingle = (id) => {
      if (!BY_ID.has(id)) return;
      state.mode = 'single';
      state.activeId = id;
      rebuildStage({resetCam: true});
      cam = {...goal};
      ui?.sync();
    };

    const setCompare = (ids) => {
      const valid = ids.filter((id) => BY_ID.has(id));
      state.compareIds = valid;
      if (valid.length >= 2) {
        state.mode = 'compare';
      } else {
        state.mode = 'single';
        if (valid.length === 1) state.activeId = valid[0];
      }
      rebuildStage({resetCam: true});
      ui?.sync();
    };

    const toggleWaterline = () => {
      if (!hasFloat()) return;
      state.lifted = !state.lifted;
      applyWaterline();
      ui?.sync();
    };

    const toggleRuler = () => {
      state.showRuler = !state.showRuler;
      rebuildStage({resetCam: false});
      ui?.sync();
    };

    const toggleLot = () => {
      state.mode = state.mode === 'lot' ? 'single' : 'lot';
      rebuildStage({resetCam: true});
      cam = {...goal};
      ui?.sync();
    };

    const resetCam = () => {
      goal = {...camHome};
    };

    await loader.step(58, 'Models');
    rebuildStage({resetCam: true});
    cam = {...goal};
    await loader.step(84, 'Shaders');
    await st.renderer.compileAsync(st.scene, st.camera);
    await loader.step(94, 'Interface');

    if (capture) {
      const userCam = window.__SIM_CONFIG?.cam || {};
      const explicitCam = {
        x: 'tx' in userCam ? userCam.tx : camHome.x,
        y: 'ty' in userCam ? userCam.ty : camHome.y,
        z: 'tz' in userCam ? userCam.tz : camHome.z,
        az: 'az' in userCam ? userCam.az : camHome.az,
        el: 'el' in userCam ? userCam.el : camHome.el,
        d: 'd' in userCam ? userCam.d : camHome.d,
      };
      cam = explicitCam;
      goal = explicitCam;
    }

    if (!capture) {
      ui = createBenchUI({
        catalog: CATALOG,
        byId: BY_ID,
        presets: COMPARE_PRESETS,
        onSelectSingle: selectSingle,
        onPrev: () => {
          const idx = CATALOG.findIndex((c) => c.id === state.activeId);
          selectSingle(CATALOG[(idx - 1 + CATALOG.length) % CATALOG.length].id);
        },
        onNext: () => {
          const idx = CATALOG.findIndex((c) => c.id === state.activeId);
          selectSingle(CATALOG[(idx + 1) % CATALOG.length].id);
        },
        onSetCompare: setCompare,
        onToggleRuler: toggleRuler,
        onToggleWaterline: toggleWaterline,
        onToggleLot: toggleLot,
        onResetCam: resetCam,
        getState: () => state,
        getActiveMeta: () => {
          const item = activeItems[0];
          if (!item) return null;
          item.inst.group.updateMatrixWorld(true);
          const sz = new THREE.Box3().setFromObject(item.inst.group).getSize(new THREE.Vector3());
          return {
            entry: item.entry,
            size: {x: sz.x, y: sz.y, z: sz.z},
            length: item.inst.length,
            beam: item.inst.beam,
            draft: item.inst.draft,
          };
        },
      });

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
      });
      const end = () => (drag = null);
      canvas.addEventListener('pointerup', end);
      canvas.addEventListener('pointercancel', end);
      canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        goal.d = clamp(goal.d * Math.exp(e.deltaY * 0.0012), 4, 1600);
      }, {passive: false});

      addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        const idx = CATALOG.findIndex((c) => c.id === state.activeId);
        if (e.key === ']' && state.mode === 'single') selectSingle(CATALOG[(idx + 1) % CATALOG.length].id);
        else if (e.key === '[' && state.mode === 'single') selectSingle(CATALOG[(idx - 1 + CATALOG.length) % CATALOG.length].id);
        else if (e.key === '0') ui.requestLot();
        else if (e.key === 'w' || e.key === 'W') toggleWaterline();
        else if (e.key === 'r' || e.key === 'R') toggleRuler();
        else if (e.key === 'c' || e.key === 'C') resetCam();
      });
    }

    /** Rebuild an active vessel in place with hull overrides ({} = as designed) */
    const rebuild = (idOrEntry, hull) => {
      const id = typeof idOrEntry === 'string' ? idOrEntry : idOrEntry?.id;
      const item = activeItems.find((a) => a.entry.id === id);
      if (!item) return;
      stageGroup.remove(item.inst.group);
      const next = item.entry.build({hull});
      next.group.position.set(item.x, 0, item.z);
      stageGroup.add(next.group);
      item.inst = next;
      applyWaterline();
    };

    window.BENCH = {
      st,
      CATALOG,
      BY_ID,
      state,
      go: (idOrIndex) => {
        const e = typeof idOrIndex === 'number' ? CATALOG[idOrIndex] : BY_ID.get(idOrIndex);
        if (e) selectSingle(e.id);
      },
      compare: setCompare,
      rebuild,
      view: (o) => (goal = {...goal, ...o}),
    };

    let lastNow = performance.now();
    let animT = 0;
    let lastSimT = null;
    let firstFrame = true;
    return {
      resize() {
        st.resize(1600, Math.round((1600 * innerHeight) / innerWidth) || 900, 1);
      },
      render(t) {
        const now = performance.now();
        const dt = clamp((now - lastNow) / 1000, 0.001, 0.05);
        lastNow = now;
        if (!capture && (lastSimT === null || Math.abs(t - lastSimT) > 1e-6)) {
          animT += dt;
          lastSimT = t;
        }
        const simT = capture ? t : animT;
        if (water.group.visible) water.tick(simT);
        for (const {entry, inst} of activeItems) {
          entry.animate?.(inst, simT);
        }
        if (!capture) {
          const k = 1 - Math.exp(-12 * dt);
          for (const key of ['x', 'y', 'z', 'az', 'el', 'd']) cam[key] = lerp(cam[key], goal[key], k);
        }
        st.frame({tx: cam.x, ty: cam.y, tz: cam.z, az: cam.az * D2R, el: cam.el * D2R, d: cam.d, fov: cfg.cam.fov});
        if (firstFrame) {
          firstFrame = false;
          loader.done();
        }
        return {};
      },
    };
  },
);
