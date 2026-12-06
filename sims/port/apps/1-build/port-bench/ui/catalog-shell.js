// Bench UI: the visual catalog overlay's shell (backdrop, header with single/compare switch, search and presets, sidebar and grid).

const FONT = 'Inter,system-ui,sans-serif';

export function buildCatalogShell({app, presets, onSetCompare, setMenu}) {
  const backdrop = document.createElement('div');
  backdrop.className = 'pb-overlay';
  backdrop.style.cssText = `padding:56px 22px 18px;z-index:10`;
  app.appendChild(backdrop);

  const modal = document.createElement('div');
  modal.className = 'pb-dialog';
  modal.style.cssText = `width:min(1040px,94vw);height:min(82vh,700px);background:rgba(255,255,255,.98);border-radius:14px;box-shadow:0 18px 48px rgba(15,23,48,.3);display:flex;flex-direction:column;overflow:hidden;font-family:${FONT}`;
  backdrop.appendChild(modal);

  // 1-row fixed-height Header: [Single | Compare] + Search + Custom Animated Presets + Done
  const header = document.createElement('div');
  header.style.cssText = `height:54px;box-sizing:border-box;padding:0 14px;border-bottom:1px solid #e5eaf5;display:flex;align-items:center;gap:8px;background:#fff;flex-shrink:0`;
  modal.appendChild(header);

  const pickSeg = document.createElement('div');
  pickSeg.className = 'pb-seg';
  const pickThumb = document.createElement('div');
  pickThumb.className = 'pb-seg-thumb';
  const pickSingleBtn = document.createElement('button');
  pickSingleBtn.className = 'pb-seg-btn';
  pickSingleBtn.textContent = 'Single';
  const pickCmpBtn = document.createElement('button');
  pickCmpBtn.className = 'pb-seg-btn';
  pickCmpBtn.textContent = 'Compare';
  pickSeg.append(pickThumb, pickSingleBtn, pickCmpBtn);

  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.placeholder = 'Cari aset (sts, tug, tanker, forklift, tree)...';
  searchInput.style.cssText = `flex:1;min-width:140px;height:34px;box-sizing:border-box;padding:0 11px;border-radius:8px;border:1.5px solid #d5ddf0;font:500 12.5px ${FONT};outline:none;color:#1b2550;background:#f8faff`;

  const presetWrap = document.createElement('div');
  presetWrap.className = 'pb-dd';
  const presetBtn = document.createElement('button');
  presetBtn.className = 'pb-dd-btn';
  presetBtn.innerHTML = `<span>⇄ Presets</span><span class="pb-dd-chev">▾</span>`;
  const presetMenu = document.createElement('div');
  presetMenu.className = 'pb-dd-menu';
  presets.forEach((p) => {
    const item = document.createElement('button');
    item.className = 'pb-dd-item';
    item.innerHTML = `<span>${p.name}</span><span class="pb-dd-cnt">${p.ids.length}</span>`;
    item.addEventListener('click', () => {
      presetWrap.classList.remove('open');
      onSetCompare([...p.ids]);
      setMenu(false);
    });
    presetMenu.appendChild(item);
  });
  presetBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    presetWrap.classList.toggle('open');
  });
  modal.addEventListener('click', (e) => {
    if (!presetWrap.contains(e.target)) presetWrap.classList.remove('open');
  });
  presetWrap.append(presetBtn, presetMenu);

  const closeBtn = document.createElement('button');
  closeBtn.className = 'pb-close';
  closeBtn.textContent = '✕';
  header.append(pickSeg, searchInput, presetWrap, closeBtn);

  // Body: Left slim category list + Right grid
  const body = document.createElement('div');
  body.style.cssText = `flex:1;display:flex;min-height:0`;
  modal.appendChild(body);

  const sidebar = document.createElement('div');
  sidebar.style.cssText = `width:182px;flex-shrink:0;border-right:1px solid #e5eaf5;padding:10px 8px;overflow-y:auto;display:flex;flex-direction:column;gap:2px;background:#fafbfe`;
  body.appendChild(sidebar);

  const gridWrap = document.createElement('div');
  gridWrap.style.cssText = `flex:1;overflow-y:auto;padding:12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(155px,1fr));gap:9px;align-content:start`;
  body.appendChild(gridWrap);
  return {backdrop, pickThumb, pickSingleBtn, pickCmpBtn, searchInput, presetWrap, closeBtn, sidebar, gridWrap};
}
