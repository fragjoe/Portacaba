// port-map: Portline's own port map (the bay with the headland, three finger piers, the city bay, the water areas)
// built in 3D from the plan drawings, with a free camera. --config {"cam": {...}, "at": t}; captures use the
// configured camera. Kept apart from world.js and port-look (the default scenario) — this is a custom layout.
// Live: drag = orbit, right-drag or shift-drag = pan, wheel = zoom; [ and ] (or the list) jump between areas,
// 0 = overview, C = back to the configured camera, L = labels on/off, space = pause.
// The Tweakpane panel: labels, the dashed lines on the water, the zone colours.
import * as THREE from 'three';
import {runSim} from '../../../../kit/runtime.js';
import {createPortStage} from '../../../core/style.js';
import {buildPortMap, batchStaticMeshes, buildLODs} from '../../../world/portmap.js';
import {createLoadingScreen} from '../../../core/loading.js';
import {createMapUI} from './ui.js';
import {createPerfMonitor, createBenchmark, summarizeBench, validity} from './perf.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;

runSim({duration: 60, fps: 60, theme: 'light', hud: {enabled: false, title: 'l2', subtitle: ''}, director: {enabled: false}, watermark: '', cam: {tx: 0, ty: 0, tz: -700, az: 20, el: 42, d: 4400, fov: 28}, at: null}, async ({cfg, canvas, capture}) => {
  const loader = createLoadingScreen({
    title: 'Port Map',
    disabled: capture,
  });
  await loader.step(12, 'Stage');
  const st = createPortStage(canvas, {fov: cfg.cam.fov});
  // a 3.6 km map: see much further than the film does
  st.camera.near = 4;
  st.camera.far = 24000;
  st.camera.updateProjectionMatrix();
  st.scene.fog.near = 6000;
  st.scene.fog.far = 16000;
  const sc = st.sun.shadow.camera;
  sc.far = 2400;
  const MAP = await buildPortMap((pct, label) => loader.step(pct, label));
  st.scene.add(MAP.root);
  const movables = MAP.movables || [];
  // fold the repeated static models (masts, vehicles, cranes...) into InstancedMeshes: far fewer draw calls, same picture
  const BATCH = batchStaticMeshes(MAP.root, {tick: MAP.tick, skip: [MAP.labels, MAP.outlines, MAP.pads, ...movables]});
  // distance LOD for the heavy meshes (ships, cranes, container stacks). Live view only: captures keep full detail.
  await loader.step(78, 'Level of detail');
  // where the level meshes are made: ?lod=sync | lazy | worker (default worker: the load never waits for them)
  const lodMode = new URLSearchParams(location.search).get('lod') || 'worker';
  const LOD = capture ? null : buildLODs(MAP.root, {skip: [MAP.labels, MAP.outlines, MAP.pads, ...movables], mode: lodMode});
  await loader.step(82, 'Shaders');
  await st.renderer.compileAsync(st.scene, st.camera);
  const D2R = Math.PI / 180;
  if (!capture) {
    // First use of a big geometry (70-140 ms) and of GTAO's shaders (~30 ms) would otherwise land on the user's first zoom:
    // pay for both here, behind the loading screen.
    await LOD.warm(st.renderer, st.camera, (f) => loader.step(84 + 8 * f, 'Warming up'));
    const gtao0 = st.gtao.enabled;
    st.gtao.enabled = true;
    st.renderer.shadowMap.needsUpdate = true;
    st.frame({tx: cfg.cam.tx, ty: 0, tz: cfg.cam.tz, az: cfg.cam.az * D2R, el: cfg.cam.el * D2R, d: cfg.cam.d, fov: cfg.cam.fov});
    st.gtao.enabled = gtao0;
  }
  await loader.step(92, 'Interface');

  const home = () => ({x: cfg.cam.tx, z: cfg.cam.tz, az: cfg.cam.az, el: cfg.cam.el, d: cfg.cam.d});
  let cam = home();
  let goal = home();
  let mapHud = null;
  let ui = null;
  // frame recorder behind the Performance panel and the benchmark (live view only; captures are not timed)
  const perf = capture ? null : createPerfMonitor(st.renderer);
  const benchCtl = createBenchmark();
  let bench = null; // while a benchmark runs: {saved: {cam, goal}}
  let benchUiAt = 0;
  if (!capture) {
    st.gtao.enabled = false;
    ui = {labels: false, outlines: false, pads: false, gtao: false, stats: true};
    MAP.labels.visible = ui.labels;
    MAP.outlines.visible = ui.outlines;
    MAP.pads.visible = ui.pads;

    let sel = -1;
    const go = (i) => {
      sel = (i + MAP.spots.length) % MAP.spots.length;
      const s = MAP.spots[sel];
      goal = {...goal, x: s.x, z: s.z, d: s.d};
      mapHud?.sync();
    };
    const resetCam = () => {
      goal = home();
      sel = -1;
      mapHud?.sync();
    };
    const toggleLayer = (key) => {
      ui[key] = !ui[key];
      if (key === 'labels') MAP.labels.visible = ui.labels;
      else if (key === 'outlines') MAP.outlines.visible = ui.outlines;
      else if (key === 'pads') MAP.pads.visible = ui.pads;
      else if (key === 'gtao') st.gtao.enabled = ui.gtao;
      mapHud?.sync();
    };

    mapHud = createMapUI({
      spots: MAP.spots,
      getState: () => ({sel, layers: ui}),
      onSelectSpot: go,
      onPrev: () => go(sel < 0 ? -1 : sel - 1),
      onNext: () => go(sel + 1),
      onResetCam: resetCam,
      onToggleLayer: toggleLayer,
      onRunBench: () => runBench(),
    });

    let editMode = false;
    let selected = null;
    const editedSet = new Set();
    const raycaster = new THREE.Raycaster();
    const ptrNdc = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPt = new THREE.Vector3();
    const dragOffset = new THREE.Vector3();
    const selBox = new THREE.BoxHelper(new THREE.Object3D(), 0x2f5bea);
    selBox.visible = false;
    st.scene.add(selBox);

    // Compact bottom-center Edit / Drag bar
    const editStyle = document.createElement('style');
    editStyle.textContent = `
      .pm-edit-toggle{position:absolute;left:14px;bottom:14px;z-index:12;all:unset;cursor:pointer;padding:8px 13px;border-radius:10px;background:rgba(255,255,255,.92);color:#1b2550;font:600 12px Inter,system-ui,sans-serif;box-shadow:0 3px 14px rgba(25,35,80,.15);backdrop-filter:blur(6px)}
      .pm-edit-toggle.on{background:#2f5bea;color:#fff}
      .pm-edit-bar{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);z-index:12;display:none;align-items:center;gap:8px;padding:7px 12px;border-radius:12px;background:rgba(255,255,255,.95);color:#1b2550;font:600 12px Inter,system-ui,sans-serif;box-shadow:0 6px 24px rgba(25,35,80,.18);backdrop-filter:blur(8px);white-space:nowrap}
      .pm-edit-bar.open{display:flex}
      .pm-edit-btn{all:unset;cursor:pointer;padding:5px 9px;border-radius:7px;background:#edf1fa;color:#1b2550;font:600 11.5px Inter,system-ui,sans-serif}
      .pm-edit-btn:hover{background:#dce4f7}
      .pm-edit-btn.primary{background:#2f5bea;color:#fff}
      .pm-edit-coords{font:500 11.5px "JetBrains Mono",monospace;color:#41507a}
    `;
    document.head.appendChild(editStyle);
    const appEl = document.getElementById('app');
    const editToggleBtn = document.createElement('button');
    editToggleBtn.className = 'pm-edit-toggle';
    editToggleBtn.textContent = 'Move Mode (E)';
    appEl.appendChild(editToggleBtn);

    const editBar = document.createElement('div');
    editBar.className = 'pm-edit-bar';
    editBar.innerHTML = `<span class="pm-edit-name">Click a Pier C object to drag</span><span class="pm-edit-coords"></span><button class="pm-edit-btn" data-act="rotL">↺ Q</button><button class="pm-edit-btn" data-act="rotR">↻ R</button><button class="pm-edit-btn primary" data-act="copy">Copy Coords</button>`;
    appEl.appendChild(editBar);
    const nameEl = editBar.querySelector('.pm-edit-name');
    const coordsEl = editBar.querySelector('.pm-edit-coords');

    const syncEditUI = () => {
      editToggleBtn.classList.toggle('on', editMode);
      editToggleBtn.textContent = editMode ? 'Move Mode: ON (E)' : 'Move Mode (E)';
      editBar.classList.toggle('open', editMode);
      if (selected) {
        selBox.setFromObject(selected);
        selBox.visible = editMode;
        const deg = Math.round(((selected.rotation.y * 180) / Math.PI) * 10) / 10;
        nameEl.textContent = selected.userData.movableName || 'Object';
        coordsEl.textContent = `x: ${selected.position.x.toFixed(1)}, z: ${selected.position.z.toFixed(1)}, ry: ${deg}°`;
      } else {
        selBox.visible = false;
        nameEl.textContent = 'Click & drag any Pier C object';
        coordsEl.textContent = '';
      }
      canvas.style.cursor = editMode ? 'grab' : '';
    };
    const setEditMode = (on) => {
      editMode = on;
      if (!editMode) selBox.visible = false;
      syncEditUI();
    };
    const rotateSelected = (deg) => {
      if (!selected) return;
      selected.rotation.y += deg * D2R;
      editedSet.add(selected);
      shadowStale = true;
      syncEditUI();
    };
    editToggleBtn.addEventListener('click', () => setEditMode(!editMode));
    editBar.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'rotL') rotateSelected(15);
      else if (act === 'rotR') rotateSelected(-15);
      else if (act === 'copy') {
        const list = (editedSet.size ? [...editedSet] : movables).map((o) => ({
          name: o.userData.movableName,
          x: Math.round(o.position.x * 10) / 10,
          z: Math.round(o.position.z * 10) / 10,
          ryDeg: Math.round(((o.rotation.y * 180) / Math.PI) * 10) / 10,
        }));
        navigator.clipboard?.writeText(JSON.stringify(list, null, 2));
        const btn = editBar.querySelector('[data-act="copy"]');
        btn.textContent = 'Copied!';
        setTimeout(() => (btn.textContent = 'Copy Coords'), 1200);
      }
    });

    const pickMovable = (e) => {
      const rect = canvas.getBoundingClientRect();
      ptrNdc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ptrNdc, st.camera);
      const hits = raycaster.intersectObjects(movables, true);
      if (!hits.length) return null;
      let cur = hits[0].object;
      while (cur && !cur.userData.movableName) cur = cur.parent;
      return cur;
    };

    let drag = null;
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      if (editMode && e.button === 0) {
        const hitObj = pickMovable(e);
        if (hitObj) {
          selected = hitObj;
          dragPlane.constant = -selected.position.y;
          raycaster.ray.intersectPlane(dragPlane, hitPt);
          dragOffset.copy(selected.position).sub(hitPt);
          drag = {mode: 'object'};
          canvas.style.cursor = 'grabbing';
          syncEditUI();
          canvas.setPointerCapture(e.pointerId);
          return;
        }
      }
      drag = {mode: 'cam', x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey};
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) {
        if (editMode) canvas.style.cursor = pickMovable(e) ? 'grab' : '';
        return;
      }
      if (drag.mode === 'object' && selected) {
        const rect = canvas.getBoundingClientRect();
        ptrNdc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
        raycaster.setFromCamera(ptrNdc, st.camera);
        if (raycaster.ray.intersectPlane(dragPlane, hitPt)) {
          selected.position.x = hitPt.x + dragOffset.x;
          selected.position.z = hitPt.z + dragOffset.z;
          editedSet.add(selected);
          shadowStale = true;
          syncEditUI();
        }
        return;
      }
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
    const end = () => {
      drag = null;
      if (editMode) canvas.style.cursor = 'grab';
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      goal.d = clamp(goal.d * Math.exp(e.deltaY * 0.0012), 4, 9000);
    }, {passive: false});
    addEventListener('keydown', (e) => {
      if (e.target.closest?.('.tp-rotv')) return;
      if (e.key === 'e' || e.key === 'E') setEditMode(!editMode);
      else if (editMode && (e.key === 'q' || e.key === 'Q')) rotateSelected(e.shiftKey ? 5 : 15);
      else if (editMode && (e.key === 'r' || e.key === 'R')) rotateSelected(e.shiftKey ? -5 : -15);
      else if (e.key === ']') go(sel + 1);
      else if (e.key === '[') go(sel < 0 ? -1 : sel - 1);
      else if (e.key === '0') go(0);
      else if (e.key === 'm' || e.key === 'M') mapHud.toggleMenu();
      else if (e.key === 'l' || e.key === 'L') toggleLayer('labels');
      else if (e.key === 'p' || e.key === 'P') toggleLayer('stats');
      else if (e.key === 'b' || e.key === 'B') runBench();
      else if (e.key === 'c' || e.key === 'C') resetCam();
    });
  }
  window.LOOK2 = {st, MAP, BATCH, LOD, view: (o) => (goal = {...goal, ...o})};
  st.renderer.info.autoReset = false;
  // The shadow map is re-rendered by every renderer.render of the scene, so GTAO's normal pre-pass redrew it a second
  // time (measured: 6087 wasted draw calls, ~8 ms GPU). It is now refreshed only on demand (see render()): the sun is
  // fixed and the map is nearly static, so while the camera rests the last map is still right.
  st.renderer.shadowMap.autoUpdate = false;
  const SHADOW_MAX_AGE = 90; // frames; the longest a bobbing ship's or buoy's shadow may lag
  const SHADOW_MOVE = 0.12; // refresh when the camera target moved this share of the shadow box
  const shadowAlways = capture || new URLSearchParams(location.search).get('shadow') === 'always';
  const shadowStats = {frames: 0, refreshes: 0};
  window.LOOK2.shadowStats = shadowStats;
  let shadowStale = true;
  let shadowAt = {x: 0, z: 0};
  let shadowLvl = -1;
  let shadowAge = 0;
  // GTAO's 6 m radius is invisible from far out: skip the whole pass (a second full scene render) while zoomed out.
  const GTAO_OFF_D = 2200;
  const GTAO_ON_D = 2000;
  let shadowE = 0;
  let statAt = 0;
  let firstFrame = true;
  window.LOOK2.perf = perf;

  // ---- the benchmark: a fixed camera path by wall-clock time with the simulation time frozen (see perf.js)
  const benchEnv = () => ({
    canvas: `${st.size.w}x${st.size.h}@${st.size.pr}x`,
    viewport: `${innerWidth}x${innerHeight}`,
    dpr: devicePixelRatio,
    gpu: perf.gpuName,
    gpuTimer: perf.gpuSupported,
    cores: navigator.hardwareConcurrency,
    lodMode,
    lodReady: LOD ? LOD.stats.jobsDone === LOD.stats.jobs : null,
    shadowCache: !shadowAlways,
  });
  const stopBench = (finished) => {
    if (!bench) return;
    const frames = perf.capture(false);
    cam = bench.saved.cam;
    goal = bench.saved.goal;
    bench = null;
    perf.tag = '';
    shadowStale = true;
    if (!finished) {
      mapHud?.setBench({state: 'idle'});
      return;
    }
    // the GPU time of the last frames is read back a few frames later: wait for it before summing up
    setTimeout(() => {
      const result = summarizeBench(frames, benchEnv());
      window.LOOK2.benchResult = result;
      console.log('benchmark', result);
      mapHud?.setBench({state: 'done', result});
    }, 700);
  };
  const runBench = () => {
    if (capture) return;
    if (bench) {
      stopBench(false);
      return;
    }
    ui.stats = true;
    mapHud?.sync();
    bench = {saved: {cam: {...cam}, goal: {...goal}}};
    benchCtl.start(cam);
    perf.capture(true);
    shadowStale = true;
    mapHud?.setBench({state: 'running', progress: 0, label: 'memulai…'});
  };
  return {
    resize() {
      st.resize(1600, capture ? 900 : Math.round((1600 * innerHeight) / innerWidth) || 900, 1);
    },
    render(t) {
      let bf = bench ? benchCtl.sample(performance.now()) : null;
      if (bf && bf.done) {
        stopBench(true);
        bf = null;
      }
      MAP.tick(bf ? 5 : cfg.at ?? t);
      if (capture) cam = home();
      else if (bf) {
        // the benchmark drives the camera by wall-clock time, not by frame count: no easing, no input
        cam = bf.cam;
        perf.tag = bf.tag;
        const now = performance.now();
        if (now - benchUiAt > 200) {
          benchUiAt = now;
          mapHud?.setBench({state: 'running', progress: bf.progress, label: bf.label});
        }
      } else for (const k of ['x', 'z', 'az', 'el', 'd']) cam[k] = lerp(cam[k], goal[k], 0.14);
      // the sun's shadow box grows with the view so far views still carry shadows (softer), close ones stay crisp
      const e = clamp(cam.d * 0.55, 230, 2400);
      if (Math.abs(e - shadowE) > 20) {
        shadowE = e;
        shadowStale = true;
        sc.left = sc.bottom = -e;
        sc.right = sc.top = e;
        sc.updateProjectionMatrix();
      }
      // the near plane follows the distance so the flat zone pads keep their depth order from far out
      const near = clamp(cam.d * 0.006, 2, 30);
      if (Math.abs(near - st.camera.near) > 0.5) {
        st.camera.near = near;
        st.camera.updateProjectionMatrix();
      }
      // far out only the big area names, the small ones come in closer
      // labels keep a fixed size on screen, so far out they would cover the map: shrink them as the camera pulls out
      const ls = clamp(Math.pow(1200 / cam.d, 0.6), 0.45, 1);
      for (const sp of MAP.labels.children) {
        sp.visible = sp.userData.major || cam.d < 2600;
        if (sp.userData.base) sp.scale.copy(sp.userData.base).multiplyScalar(ls);
      }
      st.renderer.info.reset();
      LOD?.update(cam.d, st.size.h, cfg.cam.fov);
      // re-render the shadow map only when what it shows may have changed
      const lvl = LOD ? LOD.level() : 0;
      shadowStats.frames++;
      let shadowRefreshed = false;
      if (shadowAlways || shadowStale || lvl !== shadowLvl || ++shadowAge >= SHADOW_MAX_AGE || Math.hypot(cam.x - shadowAt.x, cam.z - shadowAt.z) > SHADOW_MOVE * shadowE) {
        st.renderer.shadowMap.needsUpdate = true;
        shadowStale = false;
        shadowLvl = lvl;
        shadowAge = 0;
        shadowAt = {x: cam.x, z: cam.z};
        shadowStats.refreshes++;
        shadowRefreshed = true;
      }
      // live view only: captures keep GTAO at every distance; the user's layer toggle (ui.gtao) still wins
      if (ui) st.gtao.enabled = ui.gtao && (st.gtao.enabled ? cam.d < GTAO_OFF_D : cam.d < GTAO_ON_D);
      perf?.begin();
      st.frame({tx: cam.x, ty: 0, tz: cam.z, az: cam.az * D2R, el: cam.el * D2R, d: cam.d, fov: cfg.cam.fov});
      perf?.end(st.renderer.info.render, {shadow: shadowRefreshed});
      if (firstFrame) {
        firstFrame = false;
        loader.done();
      }
      if (mapHud && ui?.stats) {
        const now = performance.now();
        if (now - statAt >= 400) {
          statAt = now;
          // averaged over the last 2 s, with 1% low and the validity of the figures (a throttled page is flagged)
          const s = perf.snapshot(2000, now);
          const {memory, programs} = st.renderer.info;
          mapHud.updateStats(s, validity(s, document.hasFocus()), {
            geometries: memory.geometries,
            textures: memory.textures,
            programs: programs ? programs.length : 0,
            heapMb: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
            canvas: `${st.size.w}×${st.size.h} @${st.size.pr}x`,
            lod: LOD ? `L${LOD.level()}` : '—',
            gpuName: perf.gpuName,
          });
        }
      }
      return {};
    },
  };
});
