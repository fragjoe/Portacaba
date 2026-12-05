// Bench UI: the top bar (active pill, compare tray, lot / catalog / help buttons), the lot-mode notice and the info popovers.

const FONT = 'Inter,system-ui,sans-serif';

export function buildTopBar({app, catalog, setMenu, onToggleLot, getState, getActiveMeta}) {
  const topBar = document.createElement('div');
  topBar.style.cssText = `position:absolute;left:14px;right:14px;top:14px;display:flex;align-items:flex-start;gap:8px;z-index:11;pointer-events:none`;
  app.appendChild(topBar);

  const activePill = document.createElement('div');
  activePill.style.cssText = `display:flex;align-items:center;gap:6px;padding:5px 9px;border-radius:11px;background:rgba(255,255,255,.92);color:#1b2550;box-shadow:0 3px 16px rgba(25,35,80,.14);font:600 12px ${FONT};flex-shrink:0;pointer-events:auto`;
  topBar.appendChild(activePill);

  // Inline Compare Tray (wraps cleanly without scrollbar)
  const tray = document.createElement('div');
  tray.className = 'pb-tray';
  topBar.appendChild(tray);

  const topRight = document.createElement('div');
  topRight.style.cssText = `margin-left:auto;display:flex;gap:6px;flex-shrink:0;pointer-events:auto`;
  topBar.appendChild(topRight);

  // Notice Dialog before entering heavy Lot mode
  const noticeBack = document.createElement('div');
  noticeBack.className = 'pb-overlay';
  noticeBack.style.cssText = `background:rgba(15,23,48,.48);padding:20px;z-index:12`;
  app.appendChild(noticeBack);

  const noticeBox = document.createElement('div');
  noticeBox.className = 'pb-dialog';
  noticeBox.style.cssText = `width:min(360px,90vw);background:#fff;border-radius:14px;padding:16px 18px;border:1.5px solid #f5c26b;box-shadow:0 18px 48px rgba(15,23,48,.34);font-family:${FONT};color:#1b2550;display:flex;flex-direction:column;gap:10px`;
  noticeBox.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;font:700 14px ${FONT};color:#9a3412">
      <span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:999px;background:#ffedd5;color:#c2410c;font-weight:800">!</span>
      <span>Heavy Lot Mode</span>
    </div>
    <div style="font:500 12.5px/1.45 ${FONT};color:#445175">
      Loading <b>${catalog.length} models at once</b> may reduce FPS. Use <b>Single</b> or <b>Compare</b> for smoother performance.
    </div>
  `;
  const noticeActions = document.createElement('div');
  noticeActions.style.cssText = `display:flex;justify-content:flex-end;gap:8px;margin-top:2px`;
  const noticeCancel = document.createElement('button');
  noticeCancel.className = 'pb-btn';
  noticeCancel.style.cssText = `background:#edf1fa;box-shadow:none`;
  noticeCancel.textContent = 'Cancel';
  const noticeConfirm = document.createElement('button');
  noticeConfirm.className = 'pb-btn';
  noticeConfirm.style.cssText = `background:#c2410c;color:#fff;box-shadow:none`;
  noticeConfirm.textContent = 'Load All';
  noticeActions.append(noticeCancel, noticeConfirm);
  noticeBox.appendChild(noticeActions);
  noticeBack.appendChild(noticeBox);

  const closeNotice = () => {
    noticeBack.classList.remove('open');
  };
  noticeCancel.addEventListener('click', closeNotice);
  noticeBack.addEventListener('click', (e) => {
    if (e.target === noticeBack) closeNotice();
  });
  noticeConfirm.addEventListener('click', () => {
    closeNotice();
    setMenu(false);
    onToggleLot();
  });

  const requestLot = () => {
    if (getState().mode === 'lot') {
      onToggleLot();
    } else {
      helpPop.classList.remove('open');
      noticeBack.classList.add('open');
    }
  };

  const ICONS = {
    ruler: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21.3 8.7 8.7 21.3a2 2 0 0 1-2.8 0L2.7 18.1a2 2 0 0 1 0-2.8L15.3 2.7a2 2 0 0 1 2.8 0l3.2 3.2a2 2 0 0 1 0 2.8Z"/><path d="m7.5 10.5 2 2"/><path d="m10.5 7.5 2 2"/><path d="m13.5 4.5 2 2"/><path d="m4.5 13.5 2 2"/></svg>`,
    water: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 10c1.5-1.5 3.5-1.5 5 0s3.5 1.5 5 0 3.5-1.5 5 0 3.5 1.5 5 0"/><path d="M2 16c1.5-1.5 3.5-1.5 5 0s3.5 1.5 5 0 3.5-1.5 5 0 3.5 1.5 5 0"/></svg>`,
    lot: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
    catalog: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
    close: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
    help: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 4.8.8c0 1.7-2.3 2.2-2.3 3.7"/><circle cx="12" cy="17.2" r=".7" fill="currentColor"/></svg>`,
  };

  const lotBtn = document.createElement('button');
  lotBtn.className = 'pb-ico';
  lotBtn.innerHTML = ICONS.lot;
  lotBtn.title = 'Lot Overview (0)';
  lotBtn.addEventListener('click', requestLot);

  const toggleBtn = document.createElement('button');
  toggleBtn.className = 'pb-chip-ico';
  toggleBtn.innerHTML = ICONS.catalog;
  toggleBtn.title = 'Catalog (M)';

  const helpBtn = document.createElement('button');
  helpBtn.className = 'pb-ico';
  helpBtn.innerHTML = ICONS.help;
  helpBtn.title = 'Shortcuts';

  topRight.append(lotBtn, helpBtn);

  const helpPop = document.createElement('div');
  helpPop.className = 'pb-pop';
  helpPop.style.cssText = `position:absolute;right:14px;top:52px;min-width:255px;padding:11px 14px;border-radius:12px;background:rgba(15,23,48,.94);color:#eef3ff;box-shadow:0 12px 32px rgba(15,23,48,.34);z-index:12`;
  const helpRows = [
    ['Orbit kamera', 'Drag', `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/></svg>`],
    ['Geser (Pan)', 'Right / Shift+Drag', `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"/></svg>`],
    ['Zoom', 'Scroll Wheel', `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>`],
    ['Prev / Next', '[  ]', `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>`],
    ['Buka Catalog', 'M', ICONS.catalog],
    ['Cari Aset', '/', `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>`],
    ['Scale Ruler', 'R', ICONS.ruler],
    ['Waterline / Lifted', 'W', ICONS.water],
    ['Mode Lot (All)', '0', ICONS.lot],
    ['Reset Kamera', 'C', `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`],
  ];
  helpPop.innerHTML = `<div style="font:700 11px ${FONT};text-transform:uppercase;letter-spacing:.06em;color:#8fa6e8;margin-bottom:6px">Navigasi & Shortcut</div>` +
    helpRows.map(([lbl, key, ico]) =>
      `<div class="pb-help-row"><span class="pb-help-lbl">${ico}<span>${lbl}</span></span><kbd class="pb-kbd">${key}</kbd></div>`
    ).join('');
  app.appendChild(helpPop);

  const infoPop = document.createElement('div');
  infoPop.className = 'pb-pop';
  infoPop.style.cssText = `position:absolute;left:14px;top:52px;min-width:265px;max-width:340px;padding:12px 14px;border-radius:12px;background:rgba(15,23,48,.94);color:#eef3ff;box-shadow:0 12px 32px rgba(15,23,48,.34);z-index:12`;
  app.appendChild(infoPop);

  const renderInfoPop = () => {
    const meta = getActiveMeta?.();
    if (!meta) return;
    const {entry, size, length, beam, draft} = meta;
    const humanH = entry.scaleClass === 'terminal' ? '2.4 m' : entry.scaleClass === 'gse' ? '2.6 m' : '1.75 m';
    const dimText = `${size.x.toFixed(1)} × ${size.z.toFixed(1)} × ${size.y.toFixed(1)} m`;
    const rows = [
      ['Kategori', entry.cat],
      ['ID', `<code>${entry.id}</code>`],
      ['Scale Class', `${entry.scaleClass} (orang ${humanH})`],
      ['Dimensi (P×L×T)', dimText],
      ...(length ? [['Ukuran Kapal', `L ${length}m · B ${beam}m · D ${draft}m`]] : []),
      ['Fitur', [entry.animate ? 'Animasi' : 'Statis', entry.isFloat ? 'Apung / Waterline' : 'Darat'].join(' · ')],
    ];
    infoPop.innerHTML = `
      <div style="font:700 13px ${FONT};color:#fff;margin-bottom:6px">${entry.name}</div>
      ${rows.map(([k, v]) => `<div class="pb-info-row"><span style="color:#95a8db">${k}</span><span style="color:#fff;text-align:right">${v}</span></div>`).join('')}
      ${entry.tags?.length ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:8px">${entry.tags.map((t) => `<span class="pb-kbd" style="font-family:${FONT};font-size:10px">${t}</span>`).join('')}</div>` : ''}
    `;
  };

  helpBtn.addEventListener('click', () => {
    infoPop.classList.remove('open');
    helpPop.classList.toggle('open');
  });
  return {activePill, tray, noticeBack, closeNotice, requestLot, ICONS, lotBtn, toggleBtn, helpPop, infoPop, renderInfoPop};
}
