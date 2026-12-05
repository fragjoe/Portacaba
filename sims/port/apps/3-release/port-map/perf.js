// A render monitor that can be used as a yardstick, and a scripted benchmark on top of it.
//
// What it measures, per frame: the real interval between frames (not render() time), the CPU time spent submitting the
// frame, the GPU time (EXT_disjoint_timer_query_webgl2, read back a few frames later), the draw calls and triangles the
// frame issued, and whether the shadow map was refreshed in it. A snapshot summarises a window of frames as average,
// p50/p95/p99, 1% low (the mean of the worst 1% of frames) and worst. Counts are averaged over the window: with the shadow
// map cached, one frame's draw calls swing by ~800 between a refresh frame and a normal one, so a single frame misleads.
//
// It also says when it cannot be trusted: a hidden or unfocused window is throttled by the browser (often to 0.5-1 fps) and
// every figure taken then is wrong. Such a snapshot is marked invalid instead of shown as if it were real.
//
// The benchmark moves the camera along a fixed path by wall-clock time (no input, no easing by frame count) with the
// simulation time frozen, so two runs differ only by what the machine and the code did.

const pct = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
const maxOf = (a) => a.reduce((m, x) => (x > m ? x : m), 0);

/**
 * Summarise a list of frame records.
 * @param {{dt:number, cpu:number, gpu:(number|null), calls:number, tris:number, shadow:boolean, hidden:boolean}[]} list
 * @returns {object|null} null when there are fewer than 2 frames
 */
export function summarize(list) {
  const n = list.length;
  if (n < 2) return null;
  const dts = list.map((r) => r.dt).sort((a, b) => a - b);
  const total = dts.reduce((s, x) => s + x, 0);
  const worstN = Math.max(1, Math.ceil(n * 0.01));
  const gpu = list.filter((r) => r.gpu !== null).map((r) => r.gpu);
  const calls = list.map((r) => r.calls);
  const tris = list.map((r) => r.tris);
  return {
    frames: n,
    seconds: total / 1000,
    fps: (n * 1000) / total,
    ms: total / n,
    p50: pct(dts, 0.5),
    p95: pct(dts, 0.95),
    p99: pct(dts, 0.99),
    worst: dts[n - 1],
    low1: 1000 / avg(dts.slice(n - worstN)),
    cpu: avg(list.map((r) => r.cpu)),
    gpu: avg(gpu),
    gpuFrames: gpu.length,
    calls: avg(calls),
    callsMax: maxOf(calls),
    tris: avg(tris),
    trisMax: maxOf(tris),
    shadowPct: (100 * list.filter((r) => r.shadow).length) / n,
    hidden: list.some((r) => r.hidden),
  };
}

/** can these figures be believed? level: 'ok' | 'warn' | 'bad' | 'wait' */
export function validity(s, focused = true) {
  if (!s) return {level: 'wait', msg: 'mengukur…'};
  if (s.hidden || s.worst > 500 || s.fps < 3) return {level: 'bad', msg: 'Tidak valid: halaman di-throttle browser (jendela tersembunyi atau tidak aktif)'};
  if (!focused) return {level: 'warn', msg: 'Jendela tidak fokus: angka bisa lebih rendah dari sebenarnya'};
  return {level: 'ok', msg: ''};
}

/**
 * The frame recorder. Call begin() right before the frame is rendered and end(info) right after.
 * @param {THREE.WebGLRenderer} renderer
 * @returns {{begin: Function, end: Function, snapshot: Function, capture: Function, tag: string, gpuSupported: boolean, gpuName: (string|null)}}
 */
export function createPerfMonitor(renderer, {maxFrames = 1200} = {}) {
  const gl = renderer.getContext();
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const recs = []; // finished frames, oldest first
  const pending = []; // frames whose GPU query is not readable yet
  let last = 0;
  let cur = null;
  let captured = null;

  const poll = () => {
    if (!pending.length) return;
    let disjoint = false;
    while (pending.length && gl.getQueryParameter(pending[0].q, gl.QUERY_RESULT_AVAILABLE)) {
      const r = pending.shift();
      if (!disjoint) disjoint = !!gl.getParameter(timer.GPU_DISJOINT_EXT);
      r.gpu = disjoint ? null : gl.getQueryParameter(r.q, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(r.q);
      r.q = null;
    }
    while (pending.length > 16) {
      const r = pending.shift();
      gl.deleteQuery(r.q);
      r.q = null;
    }
  };

  const api = {
    tag: '',
    gpuSupported: !!timer,
    gpuName: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : null,
    begin(now = performance.now()) {
      cur = {t: now, dt: last ? now - last : null, tag: api.tag, cpu: 0, gpu: null, calls: 0, tris: 0, shadow: false, hidden: document.hidden, q: null, c0: 0};
      last = now;
      if (timer) {
        cur.q = gl.createQuery();
        gl.beginQuery(timer.TIME_ELAPSED_EXT, cur.q);
      }
      cur.c0 = performance.now();
    },
    /** @param {{calls:number, triangles:number}} info renderer.info.render, reset just before this frame */
    end(info, {shadow = false} = {}) {
      if (!cur) return;
      cur.cpu = performance.now() - cur.c0;
      if (timer) {
        gl.endQuery(timer.TIME_ELAPSED_EXT);
        pending.push(cur);
      }
      cur.calls = info.calls;
      cur.tris = info.triangles;
      cur.shadow = shadow;
      if (cur.dt !== null) {
        recs.push(cur);
        if (captured) captured.push(cur);
        if (recs.length > maxFrames) recs.splice(0, recs.length - maxFrames);
      }
      cur = null;
      if (timer) poll();
    },
    /** summary of the frames of the last `windowMs` milliseconds */
    snapshot(windowMs = 2000, now = performance.now()) {
      const cut = now - windowMs;
      let i = recs.length;
      while (i > 0 && recs[i - 1].t >= cut) i--;
      return summarize(recs.slice(i));
    },
    /** start (true) or stop (false) keeping every frame; stopping returns them. GPU times of the last frames arrive later. */
    capture(on) {
      if (on) {
        captured = [];
        return null;
      }
      const out = captured || [];
      captured = null;
      return out;
    },
  };
  return api;
}

// ------------------------------------------------------------------------------------------------ the benchmark
const CAM = {
  overview: {x: 0, z: -400, az: 20, el: 42, d: 3300},
  pierB: {x: -400, z: -300, az: 20, el: 42, d: 900},
  pierBEnd: {x: 400, z: -300, az: 50, el: 42, d: 900},
  close: {x: 0, z: -300, az: 20, el: 35, d: 300},
  energy: {x: -920, z: -550, az: 20, el: 42, d: 1300},
};

/** the path: 'move' steps are measured apart from the holds, so a hitch while travelling shows up on its own row */
export const BENCH_STEPS = [
  {tag: 'move', secs: 1.2, to: CAM.overview},
  {tag: 'overview', label: 'Overview d=3300', secs: 3},
  {tag: 'move', secs: 1.5, to: CAM.pierB},
  {tag: 'pierB', label: 'Dermaga B d=900', secs: 3},
  {tag: 'pan', label: 'Pan 800 m d=900', secs: 4, kind: 'sweep', to: CAM.pierBEnd},
  {tag: 'move', secs: 1.5, to: CAM.close},
  {tag: 'close', label: 'Zoom dekat d=300', secs: 3},
  {tag: 'move', secs: 1.5, to: CAM.energy},
  {tag: 'energy', label: 'Zona energi d=1300', secs: 3},
  {tag: 'move', secs: 1.5, to: CAM.overview},
  {tag: 'overview2', label: 'Overview kembali', secs: 3},
];

const smooth = (k) => k * k * (3 - 2 * k);
const mixCam = (a, b, k) => ({
  x: a.x + (b.x - a.x) * k,
  z: a.z + (b.z - a.z) * k,
  az: a.az + (b.az - a.az) * k,
  el: a.el + (b.el - a.el) * k,
  d: Math.exp(Math.log(a.d) + (Math.log(b.d) - Math.log(a.d)) * k), // zoom feels even in log space
});

/** the camera along the path by wall-clock time */
export function createBenchmark(steps = BENCH_STEPS) {
  const total = steps.reduce((s, x) => s + x.secs, 0);
  let t0 = 0;
  let from0 = null;
  return {
    total,
    start(camNow, now = performance.now()) {
      t0 = now;
      from0 = {x: camNow.x, z: camNow.z, az: camNow.az, el: camNow.el, d: camNow.d};
    },
    /** @returns {{done:boolean, cam?:object, tag?:string, label?:string, elapsed:number, progress:number}} */
    sample(now = performance.now()) {
      const el = (now - t0) / 1000;
      if (el >= total) return {done: true, elapsed: total, progress: 1};
      let acc = 0;
      let prev = from0;
      for (const s of steps) {
        if (el < acc + s.secs) {
          const k = (el - acc) / s.secs;
          const to = s.to || prev;
          const cam = s.to ? mixCam(prev, to, s.kind === 'sweep' ? k : smooth(k)) : {...prev};
          return {done: false, cam, tag: s.tag, label: s.label || 'Perpindahan', elapsed: el, progress: el / total};
        }
        acc += s.secs;
        prev = s.to || prev;
      }
      return {done: true, elapsed: total, progress: 1};
    },
  };
}

/**
 * Turn the captured frames into the benchmark result.
 * @param {object[]} records frames from createPerfMonitor().capture(false)
 * @param {object} env what the run was on (canvas, gpu, lod mode ...), copied into the result
 */
export function summarizeBench(records, env = {}, steps = BENCH_STEPS) {
  const tags = [];
  const labels = {};
  for (const s of steps) {
    if (s.tag === 'move') continue;
    if (!tags.includes(s.tag)) tags.push(s.tag);
    labels[s.tag] = s.label;
  }
  const segments = tags.map((tag) => ({tag, label: labels[tag], ...summarize(records.filter((r) => r.tag === tag))}));
  const holds = records.filter((r) => r.tag !== 'move');
  const all = summarize(records);
  const notes = [];
  let valid = !!all;
  if (!all) notes.push('terlalu sedikit frame terekam');
  else {
    if (all.hidden) (notes.push('jendela sempat tersembunyi'), (valid = false));
    if (all.worst > 500) (notes.push(`ada frame ${Math.round(all.worst)} ms (kemungkinan throttle)`), (valid = false));
    if (!all.gpuFrames) notes.push('GPU timer tidak tersedia: kolom GPU kosong');
    if (!document.hasFocus()) notes.push('jendela tidak fokus');
  }
  return {version: 1, date: new Date().toISOString(), env, valid, notes, all, hold: summarize(holds), moves: summarize(records.filter((r) => r.tag === 'move')), segments};
}
