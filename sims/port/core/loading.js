// Smooth loading overlay for Portline live views (disabled automatically in capture mode).
const FONT = 'Inter,system-ui,sans-serif';

export function createLoadingScreen({title = 'Portline', disabled = false} = {}) {
  if (disabled) {
    return {
      step: async () => {},
      done: () => {},
    };
  }

  const t0 = performance.now();
  const app = document.getElementById('app') || document.body;

  const styleEl = document.createElement('style');
  styleEl.textContent = `
    @keyframes plIn{from{opacity:0;transform:translateY(8px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
    @keyframes plShim{0%{background-position:0% 50%}100%{background-position:200% 50%}}
    .pl-load{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 40%,#eef3ff 0%,#dce5f8 100%);color:#1b2550;font-family:${FONT};opacity:1;transition:opacity .42s cubic-bezier(.22,1,.36,1)}
    .pl-load.hide{opacity:0;pointer-events:none}
    .pl-load.hide .pl-load-card{transform:translateY(-6px) scale(.98);opacity:0}
    .pl-load-card{width:min(320px,86vw);padding:18px 20px;border-radius:14px;background:rgba(255,255,255,.94);border:1px solid #e2e8f5;box-shadow:0 16px 44px rgba(25,35,80,.16);display:flex;flex-direction:column;gap:10px;backdrop-filter:blur(8px);animation:plIn .28s cubic-bezier(.22,1,.36,1);transition:transform .38s cubic-bezier(.22,1,.36,1),opacity .38s ease}
    .pl-load-top{display:flex;align-items:center;justify-content:space-between;gap:12px}
    .pl-load-title{font:700 14px ${FONT};letter-spacing:-.01em;color:#1b2550}
    .pl-load-time{font:600 11px ui-monospace,SFMono-Regular,Menlo,monospace;padding:2px 8px;border-radius:999px;background:#edf1fa;color:#2f5bea;font-variant-numeric:tabular-nums}
    .pl-load-track{width:100%;height:6px;border-radius:999px;background:#edf1fa;overflow:hidden}
    .pl-load-fill{height:100%;width:2%;border-radius:999px;background:linear-gradient(90deg,#2f5bea,#5b86ff,#2f5bea);background-size:200% 100%;animation:plShim 1.4s linear infinite;will-change:width}
    .pl-load-foot{display:flex;align-items:center;justify-content:space-between;font:600 11.5px ${FONT};color:#445175}
    .pl-load-pct{font:700 11.5px ui-monospace,SFMono-Regular,Menlo,monospace;color:#2f5bea;font-variant-numeric:tabular-nums}
  `;
  document.head.appendChild(styleEl);

  const root = document.createElement('div');
  root.className = 'pl-load';
  root.innerHTML = `
    <div class="pl-load-card">
      <div class="pl-load-top">
        <div class="pl-load-title">${title}</div>
        <div class="pl-load-time">0.0s</div>
      </div>
      <div class="pl-load-track"><div class="pl-load-fill"></div></div>
      <div class="pl-load-foot">
        <span class="pl-load-step">Loading...</span>
        <span class="pl-load-pct">0%</span>
      </div>
    </div>
  `;
  app.appendChild(root);

  const timeEl = root.querySelector('.pl-load-time');
  const fillEl = root.querySelector('.pl-load-fill');
  const stepEl = root.querySelector('.pl-load-step');
  const pctEl = root.querySelector('.pl-load-pct');

  let finished = false;
  let targetPct = 4;
  let displayPct = 2;
  let rafId = 0;

  const updateHUD = () => {
    const dt = (performance.now() - t0) / 1000;
    timeEl.textContent = `${dt.toFixed(1)}s`;
    displayPct += (targetPct - displayPct) * 0.22;
    if (Math.abs(targetPct - displayPct) < 0.2) displayPct = targetPct;
    fillEl.style.width = `${Math.max(2, Math.min(100, displayPct)).toFixed(1)}%`;
    pctEl.textContent = `${Math.round(displayPct)}%`;
  };

  const tick = () => {
    if (finished) return;
    updateHUD();
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
  const timerId = setInterval(() => {
    if (!finished) timeEl.textContent = `${((performance.now() - t0) / 1000).toFixed(1)}s`;
  }, 100);

  const paintNow = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 16)));

  async function step(pct, label) {
    if (finished) return;
    targetPct = Math.max(targetPct, Math.min(100, pct));
    if (label) stepEl.textContent = `Loading · ${label}`;
    updateHUD();
    await paintNow();
  }

  function done() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(rafId);
    clearInterval(timerId);
    targetPct = 100;
    displayPct = 100;
    timeEl.textContent = `${((performance.now() - t0) / 1000).toFixed(1)}s`;
    fillEl.style.width = '100%';
    pctEl.textContent = '100%';
    stepEl.textContent = 'Ready';
    requestAnimationFrame(() => {
      setTimeout(() => {
        root.classList.add('hide');
        setTimeout(() => {
          root.remove();
          styleEl.remove();
        }, 440);
      }, 120);
    });
  }

  return {step, done};
}
