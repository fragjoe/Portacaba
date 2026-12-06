// Clean, English map HUD for port-map: Area navigator pill, Layers popover, Areas drawer, Shortcuts popover, and collapsible Performance pill.
const FONT = 'Inter,system-ui,sans-serif';

const SVG_HOME = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h5v-5h4v5h5V9.5"/></svg>';
const SVG_LAYERS = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>';

export function createMapUI({
  spots,
  getState,
  onSelectSpot,
  onPrev,
  onNext,
  onResetCam,
  onToggleLayer,
}) {
  const app = document.getElementById('app');

  const styleEl = document.createElement('style');
  styleEl.textContent = `
    .pm-bar{position:absolute;left:14px;right:14px;top:14px;display:flex;align-items:flex-start;gap:8px;z-index:11;pointer-events:none}
    .pm-pill{display:flex;align-items:center;gap:5px;padding:5px 8px;border-radius:11px;background:rgba(255,255,255,.92);color:#1b2550;box-shadow:0 3px 16px rgba(25,35,80,.14);font:600 12px ${FONT};flex-shrink:0;pointer-events:auto;backdrop-filter:blur(6px)}
    .pm-nav{all:unset;cursor:pointer;width:24px;height:24px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;font:700 13px ${FONT};background:#edf1fa;color:#1b2550;transition:background .15s ease,transform .12s cubic-bezier(.22,1,.36,1)}
    .pm-nav:hover{background:#dce4f7}
    .pm-nav:active{transform:scale(.9)}
    .pm-name{all:unset;cursor:pointer;min-width:140px;max-width:220px;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:4px 8px;border-radius:7px;font:600 12px ${FONT};color:#1b2550;transition:background .15s ease}
    .pm-name:hover{background:#edf1fa}
    .pm-chip-ico{all:unset;cursor:pointer;width:26px;height:26px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;background:#edf1fa;color:#27345a;transition:background .16s ease,color .16s ease,transform .12s cubic-bezier(.22,1,.36,1);flex-shrink:0}
    .pm-chip-ico:hover{background:#dce4f7}
    .pm-chip-ico:active{transform:scale(.92)}
    .pm-right{margin-left:auto;display:flex;align-items:center;gap:6px;flex-shrink:0;pointer-events:auto;position:relative}
    .pm-btn{all:unset;cursor:pointer;user-select:none;height:34px;box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;font:600 12px ${FONT};border-radius:10px;padding:0 12px;background:rgba(255,255,255,.92);color:#1b2550;box-shadow:0 3px 14px rgba(25,35,80,.14);transition:background .18s ease,color .18s ease,transform .14s cubic-bezier(.22,1,.36,1),box-shadow .18s ease;white-space:nowrap;backdrop-filter:blur(6px)}
    .pm-btn:hover{box-shadow:0 5px 18px rgba(25,35,80,.18)}
    .pm-btn:active{transform:scale(.96)}
    .pm-btn.on{background:#2f5bea;color:#fff}
    .pm-badge{font:700 10.5px ${FONT};padding:1px 6px;border-radius:999px;background:#edf1fa;color:#2f5bea}
    .pm-btn.on .pm-badge{background:rgba(255,255,255,.22);color:#fff}
    .pm-ico{all:unset;cursor:pointer;user-select:none;width:34px;height:34px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;background:rgba(255,255,255,.92);color:#1b2550;box-shadow:0 3px 14px rgba(25,35,80,.14);font:700 13px ${FONT};transition:background .18s ease,color .18s ease,transform .14s cubic-bezier(.22,1,.36,1);backdrop-filter:blur(6px)}
    .pm-ico:hover{box-shadow:0 5px 18px rgba(25,35,80,.18)}
    .pm-ico:active{transform:scale(.94)}
    .pm-ico.on{background:#2f5bea;color:#fff}
    .pm-pop{position:absolute;top:42px;right:0;border-radius:12px;background:rgba(255,255,255,.96);border:1px solid #e2e8f5;box-shadow:0 12px 34px rgba(15,23,48,.18);padding:7px;display:flex;flex-direction:column;gap:2px;opacity:0;pointer-events:none;transform:translateY(-6px) scale(.97);transition:opacity .16s ease,transform .18s cubic-bezier(.22,1,.36,1);backdrop-filter:blur(8px)}
    .pm-pop.open{opacity:1;pointer-events:auto;transform:translateY(0) scale(1)}
    .pm-area-item{all:unset;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:6px 10px;border-radius:8px;font:600 12px ${FONT};color:#1b2550;white-space:nowrap;transition:background .14s ease,color .14s ease}
    .pm-area-item:hover{background:#eef3ff;color:#2f5bea}
    .pm-area-item.on{background:#2f5bea;color:#fff}
    .pm-area-tag{font:600 10px ui-monospace,SFMono-Regular,Menlo,monospace;opacity:.65}
    .pm-layer-row{all:unset;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:7px 10px;border-radius:8px;font:600 12px ${FONT};color:#1b2550;white-space:nowrap;transition:background .14s ease}
    .pm-layer-row:hover{background:#f2f5fc}
    .pm-sw{width:32px;height:18px;border-radius:999px;background:#cfd8ea;position:relative;transition:background .18s ease;flex-shrink:0}
    .pm-sw::after{content:'';position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:999px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2);transition:transform .18s cubic-bezier(.22,1,.36,1)}
    .pm-layer-row.on .pm-sw{background:#2f5bea}
    .pm-layer-row.on .pm-sw::after{transform:translateX(14px)}
    .pm-help{width:248px;background:rgba(15,23,48,.92);border:1px solid rgba(255,255,255,.12);color:#fff;padding:10px 12px;gap:4px}
    .pm-help-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:2px 0;font:500 11.5px ${FONT};color:#d6e1ff}
    .pm-kbd{display:inline-flex;align-items:center;padding:1px 6px;border-radius:5px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.18);font:600 10.5px ui-monospace,SFMono-Regular,Menlo,monospace;color:#fff}
    .pm-stats{position:absolute;left:14px;bottom:14px;padding:7px 11px;border-radius:11px;background:rgba(15,23,48,.88);border:1px solid rgba(255,255,255,.12);box-shadow:0 8px 26px rgba(15,23,48,.28);color:#fff;font:500 11.5px ${FONT};z-index:10;pointer-events:auto;backdrop-filter:blur(8px);display:none;flex-direction:column;gap:0;user-select:none}
    .pm-stats.open{display:flex}
    .pm-stats.exp{min-width:205px;padding:9px 12px}
    .pm-stats-hdr{all:unset;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px;font:700 11.5px ${FONT};color:#fff}
    .pm-stats-chev{font-size:10px;opacity:.65;transition:transform .18s ease}
    .pm-stats.exp .pm-stats-chev{transform:rotate(180deg)}
    .pm-fps{font:700 12px ui-monospace,SFMono-Regular,Menlo,monospace;color:#4ade80;font-variant-numeric:tabular-nums}
    .pm-fps.warn{color:#fbbf24}
    .pm-fps.bad{color:#f87171}
    .pm-stats-body{display:none;flex-direction:column;gap:3px;margin-top:6px;padding-top:6px;border-top:1px solid rgba(255,255,255,.12)}
    .pm-stats.exp .pm-stats-body{display:flex}
    .pm-stats-row{display:flex;justify-content:space-between;gap:14px;color:#cbd5f5}
    .pm-stats-val{font:600 11px ui-monospace,SFMono-Regular,Menlo,monospace;color:#fff;font-variant-numeric:tabular-nums}
  `;
  document.head.appendChild(styleEl);

  const bar = document.createElement('div');
  bar.className = 'pm-bar';
  app.appendChild(bar);

  // Left: Active Area Pill (< [Area] > + Reset)
  const pill = document.createElement('div');
  pill.className = 'pm-pill';
  bar.appendChild(pill);

  const prevBtn = document.createElement('button');
  prevBtn.className = 'pm-nav';
  prevBtn.textContent = '‹';
  prevBtn.title = 'Previous area ([)';
  prevBtn.addEventListener('click', onPrev);

  const nameBtn = document.createElement('button');
  nameBtn.className = 'pm-name';
  nameBtn.title = 'Select area (M)';

  const nextBtn = document.createElement('button');
  nextBtn.className = 'pm-nav';
  nextBtn.textContent = '›';
  nextBtn.title = 'Next area (])';
  nextBtn.addEventListener('click', onNext);

  const resetBtn = document.createElement('button');
  resetBtn.className = 'pm-chip-ico';
  resetBtn.innerHTML = SVG_HOME;
  resetBtn.title = 'Reset camera (C)';
  resetBtn.addEventListener('click', onResetCam);

  pill.append(prevBtn, nameBtn, nextBtn, resetBtn);

  // Right: [Layers] [Areas] [?]
  const right = document.createElement('div');
  right.className = 'pm-right';
  bar.appendChild(right);

  const layerBtn = document.createElement('button');
  layerBtn.className = 'pm-btn';
  const layerBadge = document.createElement('span');
  layerBadge.className = 'pm-badge';
  layerBtn.innerHTML = `${SVG_LAYERS}<span>Layers</span>`;
  layerBtn.appendChild(layerBadge);

  const areaBtn = document.createElement('button');
  areaBtn.className = 'pm-btn';
  areaBtn.textContent = 'Areas ☰';

  const helpBtn = document.createElement('button');
  helpBtn.className = 'pm-ico';
  helpBtn.textContent = '?';
  helpBtn.title = 'Controls';

  right.append(layerBtn, areaBtn, helpBtn);

  // Popover 1: Layers
  const layerPop = document.createElement('div');
  layerPop.className = 'pm-pop';
  layerPop.style.minWidth = '200px';
  right.appendChild(layerPop);

  const LAYER_DEFS = [
    {key: 'labels', label: 'Labels (L)'},
    {key: 'outlines', label: 'Water Lanes'},
    {key: 'pads', label: 'Zone Colors'},
    {key: 'gtao', label: 'GTAO'},
    {key: 'stats', label: 'FPS Stats (P)'},
  ];
  const layerRows = LAYER_DEFS.map((def) => {
    const row = document.createElement('button');
    row.className = 'pm-layer-row';
    row.innerHTML = `<span>${def.label}</span><span class="pm-sw"></span>`;
    row.addEventListener('click', () => {
      onToggleLayer(def.key);
      sync();
    });
    layerPop.appendChild(row);
    return {key: def.key, row};
  });

  // Popover 2: Area List
  const areaPop = document.createElement('div');
  areaPop.className = 'pm-pop';
  areaPop.style.maxHeight = 'calc(100vh - 76px)';
  areaPop.style.overflowY = 'auto';
  right.appendChild(areaPop);

  const areaItems = spots.map((s, i) => {
    const item = document.createElement('button');
    item.className = 'pm-area-item';
    const tag = i === 0 ? '0' : `${i}`;
    item.innerHTML = `<span>${s.name}</span><span class="pm-area-tag">${tag}</span>`;
    item.addEventListener('click', () => {
      onSelectSpot(i);
      setOpen(null);
    });
    areaPop.appendChild(item);
    return item;
  });

  // Popover 3: Shortcuts
  const helpPop = document.createElement('div');
  helpPop.className = 'pm-pop pm-help';
  const SHORTCUTS = [
    ['Orbit', 'Drag'],
    ['Pan', 'Right-drag / Shift'],
    ['Zoom', 'Scroll'],
    ['Prev / next area', '[  ]'],
    ['Overview', '0'],
    ['Reset camera', 'C'],
    ['Labels', 'L'],
    ['FPS stats', 'P'],
    ['Areas', 'M'],
    ['Pause', 'Space'],
  ];
  helpPop.innerHTML = `<div style="font:700 12px ${FONT};color:#fff;margin-bottom:2px">Controls</div>` +
    SHORTCUTS.map(([lbl, k]) => `<div class="pm-help-row"><span>${lbl}</span><span class="pm-kbd">${k}</span></div>`).join('');
  right.appendChild(helpPop);

  // Bottom-left: Collapsible Performance Widget (defaults to collapsed FPS pill)
  const statsBox = document.createElement('div');
  statsBox.className = 'pm-stats';
  statsBox.innerHTML = `
    <button class="pm-stats-hdr" title="Click to expand/collapse">
      <span class="pm-fps" data-k="fps">-- FPS</span>
      <span class="pm-stats-chev">▲</span>
    </button>
    <div class="pm-stats-body">
      <div class="pm-stats-row"><span>Frame</span><span class="pm-stats-val" data-k="ms">-- ms</span></div>
      <div class="pm-stats-row"><span>Draws</span><span class="pm-stats-val" data-k="calls">--</span></div>
      <div class="pm-stats-row"><span>Tris</span><span class="pm-stats-val" data-k="tris">--</span></div>
      <div class="pm-stats-row"><span>Geo / Tex</span><span class="pm-stats-val" data-k="mem">--</span></div>
      <div class="pm-stats-row"><span>Heap</span><span class="pm-stats-val" data-k="heap">--</span></div>
    </div>
  `;
  app.appendChild(statsBox);
  statsBox.querySelector('.pm-stats-hdr').addEventListener('click', () => {
    statsBox.classList.toggle('exp');
  });
  const statEls = Object.fromEntries([...statsBox.querySelectorAll('[data-k]')].map((el) => [el.dataset.k, el]));

  function updateStats(s, _val, mem = {}) {
    if (!s || !statsBox.classList.contains('open')) return;
    const fps = Math.round(s.fps);
    statEls.fps.textContent = `${fps} FPS`;
    statEls.fps.className = `pm-fps${fps < 30 ? ' bad' : fps < 50 ? ' warn' : ''}`;
    if (!statsBox.classList.contains('exp')) return;
    statEls.ms.textContent = `${s.ms.toFixed(1)} ms`;
    statEls.calls.textContent = Math.round(s.calls).toLocaleString('en-US');
    statEls.tris.textContent = s.tris >= 1e6 ? `${(s.tris / 1e6).toFixed(2)}M` : `${(s.tris / 1e3).toFixed(1)}K`;
    statEls.mem.textContent = `${mem.geometries ?? 0} / ${mem.textures ?? 0}`;
    statEls.heap.textContent = mem.heapMb != null ? `${mem.heapMb} MB` : 'N/A';
  }

  let openPop = null; // 'area' | 'layers' | 'help' | null
  const setOpen = (which) => {
    openPop = openPop === which ? null : which;
    sync();
  };

  nameBtn.addEventListener('click', () => setOpen('area'));
  areaBtn.addEventListener('click', () => setOpen('area'));
  layerBtn.addEventListener('click', () => setOpen('layers'));
  helpBtn.addEventListener('click', () => setOpen('help'));

  document.addEventListener('pointerdown', (e) => {
    if (openPop && !e.target.closest('.pm-right') && !e.target.closest('.pm-pill')) {
      openPop = null;
      sync();
    }
  });

  function sync() {
    const st = getState();
    nameBtn.textContent = st.sel >= 0 ? spots[st.sel].name : 'Free Cam';

    areaPop.classList.toggle('open', openPop === 'area');
    layerPop.classList.toggle('open', openPop === 'layers');
    helpPop.classList.toggle('open', openPop === 'help');

    areaBtn.classList.toggle('on', openPop === 'area');
    areaBtn.textContent = openPop === 'area' ? 'Areas ✕' : 'Areas ☰';
    layerBtn.classList.toggle('on', openPop === 'layers');
    helpBtn.classList.toggle('on', openPop === 'help');

    areaItems.forEach((b, i) => b.classList.toggle('on', i === st.sel));

    let activeCount = 0;
    for (const {key, row} of layerRows) {
      const on = Boolean(st.layers[key]);
      if (on) activeCount++;
      row.classList.toggle('on', on);
    }
    statsBox.classList.toggle('open', Boolean(st.layers.stats));
    layerBadge.textContent = `${activeCount}/${layerRows.length}`;
  }

  sync();
  return {
    sync,
    updateStats,
    setBench: () => {},
    toggleMenu: () => setOpen('area'),
  };
}
