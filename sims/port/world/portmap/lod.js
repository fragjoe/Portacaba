// Distance level-of-detail for the port map. Only the triangle count of far meshes changes, never a model's builder.
// Each heavy geometry gets coarser copies made by vertex clustering (Rossignac-Borrel): vertices that fall in the same
// grid cell are merged and triangles that collapse are dropped. The cell sizes are in metres and a level is only used
// while its cell projects to about a pixel or less on screen, so what disappears is below what the eye could resolve.
//
// Where the clustering runs (opts.mode), all three produce the same geometry:
//   'sync'   on the main thread inside buildLODs() (blocks the load; the baseline)
//   'lazy'   on the main thread in small slices from update(), a few ms per frame
//   'worker' in a pool of Web Workers, results are swapped in as they arrive (main thread never blocks)
// A mesh keeps its finest available level until a coarser one is ready, so an unfinished build only costs speed.
import * as THREE from 'three';

// geometries a worker may hold at once: deep enough that it does not starve while the main thread is busy elsewhere
const INFLIGHT = 16;

const triCount = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

/**
 * The clustering itself, on plain typed arrays. SELF-CONTAINED ON PURPOSE: a worker is built from this function's
 * source text (fn.toString()), so it must not touch anything outside its own body.
 * @param {{count:number, bbox:number[], attrs:{name:string,size:number,array:Float32Array}[], index:(Uint16Array|Uint32Array|null)}} p
 *   attrs[0] is the position. bbox = [minx, miny, minz, maxx, maxy, maxz].
 * @param {number} cell cell edge, same units as the positions
 * @returns {{attrs:{name:string,size:number,array:Float32Array}[], index:(Uint16Array|Uint32Array), tris:number, transfer:ArrayBuffer[]}}
 */
function simplifyCore(p, cell) {
  const n = p.count;
  const bb = p.bbox;
  const pos = p.attrs[0].array;
  const idx = p.index;
  const inv = 1 / cell;
  const nx = Math.floor((bb[3] - bb[0]) * inv) + 1;
  const ny = Math.floor((bb[4] - bb[1]) * inv) + 1;
  const cellOf = new Int32Array(n);
  const ids = new Map();
  let m = 0;
  for (let i = 0; i < n; i++) {
    const ix = Math.floor((pos[i * 3] - bb[0]) * inv);
    const iy = Math.floor((pos[i * 3 + 1] - bb[1]) * inv);
    const iz = Math.floor((pos[i * 3 + 2] - bb[2]) * inv);
    const k = ix + nx * (iy + ny * iz);
    let c = ids.get(k);
    if (c === undefined) {
      c = m++;
      ids.set(k, c);
    }
    cellOf[i] = c;
  }
  // keep the triangles whose three corners land in three different cells; number the cells that survive
  const tc = (idx ? idx.length : n) / 3;
  const keep = new Uint32Array(tc * 3);
  const used = new Int32Array(m).fill(-1);
  let w = 0;
  let u = 0;
  for (let t = 0; t < tc; t++) {
    const a = idx ? idx[t * 3] : t * 3;
    const b = idx ? idx[t * 3 + 1] : t * 3 + 1;
    const c = idx ? idx[t * 3 + 2] : t * 3 + 2;
    const ca = cellOf[a];
    const cb = cellOf[b];
    const cc = cellOf[c];
    if (ca === cb || cb === cc || ca === cc) continue;
    if (used[ca] < 0) used[ca] = u++;
    keep[w++] = used[ca];
    if (used[cb] < 0) used[cb] = u++;
    keep[w++] = used[cb];
    if (used[cc] < 0) used[cc] = u++;
    keep[w++] = used[cc];
  }
  const cnt = new Float32Array(u);
  for (let i = 0; i < n; i++) {
    const k = used[cellOf[i]];
    if (k >= 0) cnt[k]++;
  }
  const attrs = [];
  const transfer = [];
  for (const a of p.attrs) {
    const s = a.size;
    const src = a.array;
    const sum = new Float32Array(u * s);
    for (let i = 0; i < n; i++) {
      const k = used[cellOf[i]];
      if (k < 0) continue;
      for (let j = 0; j < s; j++) sum[k * s + j] += src[i * s + j];
    }
    for (let k = 0; k < u; k++) for (let j = 0; j < s; j++) sum[k * s + j] /= cnt[k] || 1;
    if (a.name === 'normal') {
      for (let k = 0; k < u; k++) {
        const l = Math.hypot(sum[k * 3], sum[k * 3 + 1], sum[k * 3 + 2]) || 1;
        sum[k * 3] /= l;
        sum[k * 3 + 1] /= l;
        sum[k * 3 + 2] /= l;
      }
    }
    attrs.push({name: a.name, size: s, array: sum});
    transfer.push(sum.buffer);
  }
  const index = u < 65536 ? new Uint16Array(keep.subarray(0, w)) : keep.slice(0, w);
  transfer.push(index.buffer);
  return {attrs, index, tris: w / 3, transfer};
}

// a float array for an attribute (interleaved, normalised or non-float attributes are flattened)
const flat = (a) => {
  if (!a.isInterleavedBufferAttribute && !a.normalized && a.array instanceof Float32Array) return a.array;
  const s = a.itemSize;
  const out = new Float32Array(a.count * s);
  for (let i = 0; i < a.count; i++) {
    out[i * s] = a.getX(i);
    if (s > 1) out[i * s + 1] = a.getY(i);
    if (s > 2) out[i * s + 2] = a.getZ(i);
    if (s > 3) out[i * s + 3] = a.getW(i);
  }
  return out;
};

const payloadOf = (geo) => {
  if (!geo.boundingBox) geo.computeBoundingBox();
  const b = geo.boundingBox;
  const attrs = [{name: 'position', size: 3, array: flat(geo.attributes.position)}];
  for (const name of Object.keys(geo.attributes)) {
    const a = geo.attributes[name];
    if (name !== 'position' && a.itemSize <= 4) attrs.push({name, size: a.itemSize, array: flat(a)});
  }
  return {count: geo.attributes.position.count, bbox: [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z], attrs, index: geo.index ? geo.index.array : null};
};

const geometryOf = (r) => {
  const out = new THREE.BufferGeometry();
  for (const a of r.attrs) out.setAttribute(a.name, new THREE.BufferAttribute(a.array, a.size));
  out.setIndex(new THREE.BufferAttribute(r.index, 1));
  out.computeBoundingSphere();
  out.userData.tris = r.tris;
  return out;
};

/**
 * Simplify `geo` by merging the vertices that share a grid cell of `cell` metres (synchronously, on this thread).
 * Position, normal, uv and any other float attribute are averaged per cell (normals re-normalised). Winding is kept;
 * unused vertices are dropped.
 * @param {THREE.BufferGeometry} geo
 * @param {number} cell cell edge in the geometry's own units
 * @returns {THREE.BufferGeometry}
 */
export function clusterSimplify(geo, cell) {
  return geometryOf(simplifyCore(payloadOf(geo), cell));
}

// one message per geometry: the worker runs every cell size on the one copy of the data it was sent
const workerSource = () => `const core=${simplifyCore.toString()};self.onmessage=(e)=>{const{id,payload,cells}=e.data;const rs=cells.map((c)=>core(payload,c));const tr=[];for(const r of rs)for(const b of r.transfer)tr.push(b);self.postMessage({id,rs},tr);};`;

/**
 * Build distance LODs for the heavy meshes under `root` and return a controller. Opt-in: call once after the map (and
 * batchStaticMeshes) is built, then `update()` every frame. Works for plain Mesh and InstancedMesh: only
 * `mesh.geometry` is swapped, so instance matrices, materials and shadows stay as they are.
 * Left alone: meshes under `skip`, hidden meshes, multi-material meshes, geometries under `minTris`.
 * @param {THREE.Object3D} root
 * @param {{skip?: THREE.Object3D[], minTris?: number, cells?: number[], targetPx?: number, minGain?: number,
 *          mode?: 'sync'|'lazy'|'worker', budgetMs?: number, workers?: number}} [opts]
 *   cells: cell edge (m) of each coarser level, finest first. targetPx: a level is used while its cell is at most this
 *   many pixels on screen. minGain: a level that keeps more than this share of the triangles is not worth a swap.
 *   mode: where the clustering runs (see the top of the file). budgetMs: main-thread time per frame in 'lazy' mode.
 * @returns {{update: (camDist:number, viewH:number, fovDeg:number)=>void, force: (level:number|null)=>void,
 *            level: () => number, whenReady: () => Promise<void>, stats: object}}
 */
export function buildLODs(root, {skip = [], minTris = 400, cells = [0.35, 1, 2.5], targetPx = 1.5, minGain = 0.85, mode = 'sync', budgetMs = 4, workers = 0, swapPerFrame = 100} = {}) {
  const t0 = performance.now();
  const stats = {mode, meshes: 0, geometries: 0, jobs: 0, jobsDone: 0, buildMs: 0, mainMs: 0, maxMainSliceMs: 0, readyMs: null, trisByLevel: [], cells};
  const timed = (fn) => {
    const s = performance.now();
    const v = fn();
    const d = performance.now() - s;
    stats.mainMs += d;
    if (d > stats.maxMainSliceMs) stats.maxMainSliceMs = d;
    return v;
  };
  const skipSet = new Set(skip);
  const hidden = (o) => {
    for (let n = o; n; n = n.parent) if (!n.visible || skipSet.has(n)) return true;
    return false;
  };

  // one state per distinct geometry: its raw results per cell size, and the resolved level list its meshes share
  const states = new Map();
  const entries = [];
  const jobs = cells.map(() => []); // jobs[k]: still to do for level k + 1
  timed(() => {
    root.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh || Array.isArray(o.material) || hidden(o)) return;
      const g = o.geometry;
      const tc = triCount(g);
      if (tc < minTris) return;
      let st = states.get(g.uuid);
      if (!st) {
        if (!g.boundingBox) g.computeBoundingBox();
        const s = g.boundingBox.getSize(new THREE.Vector3());
        const dims = [s.x, s.y, s.z].filter((d) => d > 0.02);
        // never let a cell swallow a thin part whole (a 0.2 m rail must stay a rail)
        const eff = dims.length ? cells.map((c) => Math.min(c, 0.5 * Math.min(...dims))) : [];
        st = {g, tc, eff, src: eff.map((c, k) => eff.findIndex((e) => e === c) === k ? k : eff.findIndex((e) => e === c)), raw: new Array(cells.length).fill(undefined), levels: [g]};
        states.set(g.uuid, st);
        if (dims.length) eff.forEach((c, k) => { if (st.src[k] === k) jobs[k].push({st, k}); });
        stats.jobs += eff.filter((c, k) => st.src[k] === k).length;
      }
      if (st.eff.length) {
        const e = {mesh: o, st, n: o.isInstancedMesh ? o.count : 1};
        entries.push(e);
        (st.entries ||= []).push(e);
      }
    });
  });
  // heaviest first: a swap to a coarser level then sheds the most triangles early, and a swap back restores the big models first
  entries.sort((a, b) => b.st.tc * b.n - a.st.tc * a.n);
  stats.meshes = entries.length;
  stats.geometries = states.size;
  stats.swapPerFrame = swapPerFrame;

  // finest-first level list from whatever raw results exist; a level still pending falls back to the finer one
  const resolve = (st) => {
    let prev = st.g;
    let ptc = st.tc;
    st.levels.length = 0;
    st.levels.push(st.g);
    for (let k = 0; k < cells.length; k++) {
      const r = st.raw[st.src[k]];
      if (r !== undefined && r.userData.tris > 0 && r.userData.tris <= ptc * minGain) {
        prev = r;
        ptc = r.userData.tris;
      }
      st.levels.push(prev);
    }
  };
  states.forEach(resolve);

  let level = 0;
  let forced = null;
  let wanted = Math.min(2, cells.length);
  const changed = new Set(); // geometries that got a new level since the last update
  const swap = (e, k) => {
    const lv = e.st.levels;
    const g = lv[Math.min(k, lv.length - 1)];
    if (e.mesh.geometry !== g) e.mesh.geometry = g;
  };
  // Changing level is spread over frames: the first draw of a mesh with a new geometry has to set up its buffers and its
  // per-program state (shadow, colour and AO passes), which cost ~60-135 ms when all ~1400 meshes switched in one frame.
  let target = 0;
  let cursor = entries.length; // entries[0 .. cursor) are already on `target`
  const apply = (k) => {
    level = k;
    target = k;
    cursor = 0;
    changed.clear();
  };
  const sweep = () => {
    if (cursor < entries.length) {
      const end = Math.min(entries.length, cursor + swapPerFrame);
      for (let i = cursor; i < end; i++) swap(entries[i], target);
      cursor = end;
    } else if (changed.size) {
      // a geometry that gained a level since the sweep: only its meshes are touched, a few per frame
      for (const st of changed) for (const e of st.entries) swap(e, target);
      changed.clear();
    }
  };
  const trisAt = (k) => entries.reduce((s, e) => s + triCount(e.st.levels[Math.min(k, e.st.levels.length - 1)]) * e.n, 0);

  let readyResolve;
  const ready = new Promise((r) => (readyResolve = r));
  const finish = () => {
    stats.readyMs = Math.round(performance.now() - t0);
    stats.trisByLevel = [];
    for (let k = 0; k <= cells.length; k++) stats.trisByLevel.push(+(trisAt(k) / 1e6).toFixed(2));
    pool.forEach((w) => w.terminate());
    if (workerUrl) URL.revokeObjectURL(workerUrl);
    readyResolve();
  };
  const done = (st, k, r) => {
    if (st.raw[k] !== undefined) return; // already made (a job handed back from a failed worker)
    st.raw[k] = geometryOf(r);
    resolve(st);
    changed.add(st);
    stats.jobsDone++;
    if (stats.jobsDone === stats.jobs) finish();
  };
  // most useful job first: the level the camera wants, then the finer ones, then the coarser ones
  const next = () => {
    const w = Math.max(1, wanted);
    const order = [];
    for (let k = w; k >= 1; k--) order.push(k - 1);
    for (let k = w + 1; k <= cells.length; k++) order.push(k - 1);
    for (const k of order) {
      while (jobs[k].length) {
        const job = jobs[k].pop();
        if (job.st.raw[job.k] === undefined) return job;
      }
    }
    return null;
  };
  const run = (job) => simplifyCore(payloadOf(job.st.g), job.st.eff[job.k]);

  // ---- where the jobs run
  let pool = [];
  let workerUrl = null;
  let pump = () => {};
  const startWorkers = () => {
    const n = workers || Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));
    const url = (workerUrl = URL.createObjectURL(new Blob([workerSource()], {type: 'text/javascript'})));
    const inflight = new Map();
    let nextId = 1;
    // biggest geometries first: they hold the triangles, so the saving shows up early
    const queue = [...states.values()].filter((st) => st.eff.length).sort((a, b) => a.tc - b.tc);
    const send = (w) => {
      let st = queue.pop();
      while (st && st.raw.every((r, k) => st.src[k] !== k || r !== undefined)) st = queue.pop();
      if (!st) return false;
      const ks = st.eff.map((c, k) => k).filter((k) => st.src[k] === k && st.raw[k] === undefined);
      const id = nextId++;
      inflight.set(id, {st, ks});
      timed(() => w.postMessage({id, payload: payloadOf(st.g), cells: ks.map((k) => st.eff[k])}));
      w.busy++;
      return true;
    };
    for (let i = 0; i < n; i++) {
      const w = new Worker(url);
      w.busy = 0;
      w.onmessage = (e) => {
        const job = inflight.get(e.data.id);
        inflight.delete(e.data.id);
        w.busy--;
        timed(() => job.ks.forEach((k, i2) => done(job.st, k, e.data.rs[i2])));
        pump();
      };
      w.onerror = () => {
        // a worker that cannot run: drop it; whatever is left is finished on this thread (the level queues still hold it)
        w.terminate();
        pool = pool.filter((x) => x !== w);
        if (!pool.length) pump = lazyPump;
      };
      pool.push(w);
    }
    pump = () => {
      for (const w of pool) while (w.busy < INFLIGHT && send(w));
    };
  };
  const lazyPump = () => {
    const s = performance.now();
    while (performance.now() - s < budgetMs) {
      const job = next();
      if (!job) return;
      timed(() => done(job.st, job.k, run(job)));
    }
  };
  if (stats.jobs === 0) finish();
  else if (mode === 'sync') {
    for (let job = next(); job; job = next()) timed(() => done(job.st, job.k, run(job)));
  } else if (mode === 'worker' && typeof Worker !== 'undefined') {
    try {
      startWorkers();
      pump();
    } catch (err) {
      console.warn('LOD workers unavailable, falling back to lazy', err);
      pool.forEach((w) => w.terminate());
      pool = [];
      pump = lazyPump;
    }
  } else pump = lazyPump;
  stats.buildMs = Math.round(performance.now() - t0);

  const IDENT = new THREE.Matrix4();
  const WHITE = new THREE.Color();
  return {
    stats,
    entries: () => entries, // read-only view for diagnostics
    level: () => level,
    /**
     * Draw each heavy mesh's full-detail geometry once into a 1x1 target, heaviest first, a few meshes at a time. The first
     * draw of a big geometry after a swap costs 70-140 ms; paid here (behind the loading screen) it is not paid when the
     * user first zooms in. `onProgress(0..1)` may return a promise (it is awaited, so the page can repaint between slices).
     * Uses the real materials and mesh types so the same shader programs are touched. Frame stats are left as they were.
     * @param {THREE.WebGLRenderer} renderer
     * @param {THREE.Camera} camera
     * @param {(f:number)=>any} [onProgress]
     * @param {{slice?: number}} [opts]
     */
    async warm(renderer, camera, onProgress = null, {slice = 16, minTris = 10000} = {}) {
      const rt = new THREE.WebGLRenderTarget(1, 1);
      const scene = new THREE.Scene();
      const prev = renderer.getRenderTarget();
      const calls = renderer.info.render.calls;
      const tris = renderer.info.render.triangles;
      const t = performance.now();
      // measured: only the high-poly meshes pay on first use; the small shared ones (588-triangle boxes) cost nothing
      const list = entries.filter((e) => e.st.tc >= minTris);
      stats.warmed = list.length;
      for (let a = 0; a < list.length; a += slice) {
        const end = Math.min(list.length, a + slice);
        for (let i = a; i < end; i++) {
          const e = list[i];
          const m = e.mesh.isInstancedMesh ? new THREE.InstancedMesh(e.st.g, e.mesh.material, 1) : new THREE.Mesh(e.st.g, e.mesh.material);
          m.frustumCulled = false;
          if (m.isInstancedMesh) {
            m.setMatrixAt(0, IDENT);
            if (e.mesh.instanceColor) m.setColorAt(0, WHITE);
          }
          scene.add(m);
        }
        renderer.setRenderTarget(rt);
        renderer.render(scene, camera);
        renderer.setRenderTarget(prev);
        scene.clear();
        await (onProgress ? onProgress(end / list.length) : new Promise((r) => setTimeout(r)));
      }
      rt.dispose();
      renderer.info.render.calls = calls;
      renderer.info.render.triangles = tris;
      stats.warmMs = Math.round(performance.now() - t);
    },
    whenReady: () => ready,
    // pin a level at once (tests, A/B captures); force(null) hands control back to update()
    force(k) {
      forced = k;
      if (k === null) return;
      level = target = k;
      for (const e of entries) swap(e, k);
      cursor = entries.length;
      changed.clear();
    },
    update(camDist, viewH, fovDeg) {
      if (forced !== null) return;
      // pixels per metre at the orbit target; the hysteresis keeps a level from flickering at its threshold
      const ppm = viewH / (2 * camDist * Math.tan((fovDeg * Math.PI) / 360));
      let k = level;
      while (k < cells.length && cells[k] * ppm <= targetPx * 0.9) k++;
      while (k > 0 && cells[k - 1] * ppm > targetPx * 1.1) k--;
      wanted = k;
      pump();
      if (k !== level) apply(k);
      sweep();
    },
  };
}
