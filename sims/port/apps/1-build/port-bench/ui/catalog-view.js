// Bench UI: the visual catalog's state and behaviour: categories, search, cards with thumbnails, the grid, picking and syncing the bench.

import {thumb} from '../../../../core/thumbs.js';

function ensureThumb(entry, imgEl) {
  if (thumbCache.has(entry.id)) {
    imgEl.src = thumbCache.get(entry.id);
    imgEl.style.opacity = '1';
    return;
  }
  try {
    const built = entry.build();
    const url = thumb(built.group, {size: 160, az: 38, el: 24, pad: 1.2});
    thumbCache.set(entry.id, url);
    imgEl.src = url;
    imgEl.style.opacity = '1';
  } catch (err) {
    console.warn('thumb failed for', entry.id, err);
  }
}
const FONT = 'Inter,system-ui,sans-serif';
const thumbCache = new Map();

export function buildCatalogView({pickSingleBtn, pickCmpBtn, catalog, gridWrap, toggleBtn, closeBtn, backdrop, searchInput, getState, pickThumb, presetWrap, sidebar, byId, ICONS, helpPop, infoPop, onSetCompare, onSelectSingle, lotBtn, activePill, tray, renderInfoPop, onPrev, onNext, onToggleRuler, onToggleWaterline}) {
  let menuOpen = false;
  let pickMode = 'single'; // 'single' | 'compare'
  let activeCat = 'All';
  let query = '';
  const cards = new Map();

  const syncPickSeg = () => {
    const {mode, compareIds} = getState();
    const lockedCmp = mode === 'compare';
    if (lockedCmp) pickMode = 'compare';
    const isCmp = pickMode === 'compare';
    pickSingleBtn.disabled = lockedCmp;
    pickSingleBtn.title = lockedCmp ? 'Clear Compare to switch back to Single' : '';
    pickThumb.style.transform = isCmp ? 'translateX(100%)' : 'translateX(0)';
    pickSingleBtn.style.color = isCmp ? '#27345a' : '#fff';
    pickCmpBtn.style.color = isCmp ? '#fff' : '#27345a';
    pickCmpBtn.textContent = compareIds.length ? `Compare (${compareIds.length})` : 'Compare';
    presetWrap.style.display = isCmp ? '' : 'none';
    if (!isCmp) presetWrap.classList.remove('open');
    closeBtn.style.display = isCmp && compareIds.length >= 2 ? '' : 'none';
    closeBtn.textContent = `Done (${compareIds.length})`;
    closeBtn.classList.toggle('on', isCmp && compareIds.length >= 2);
  };
  pickSingleBtn.addEventListener('click', () => {
    if (getState().mode === 'compare') return;
    pickMode = 'single';
    syncPickSeg();
    renderGrid();
  });
  pickCmpBtn.addEventListener('click', () => {
    pickMode = 'compare';
    syncPickSeg();
    renderGrid();
  });

  const catCounts = new Map([['All', catalog.length]]);
  for (const e of catalog) catCounts.set(e.cat, (catCounts.get(e.cat) || 0) + 1);
  const cats = [...catCounts.keys()];

  const catButtons = cats.map((c) => {
    const b = document.createElement('button');
    b.className = 'pb-cat';
    const label = document.createElement('span');
    label.style.opacity = '1';
    label.style.overflow = 'hidden';
    label.style.textOverflow = 'ellipsis';
    label.style.whiteSpace = 'nowrap';
    label.textContent = c;
    const count = document.createElement('span');
    count.textContent = catCounts.get(c);
    b.append(label, count);
    b.addEventListener('click', () => {
      activeCat = c;
      syncCatButtons();
      renderGrid();
    });
    sidebar.appendChild(b);
    return {cat: c, el: b};
  });

  const syncCatButtons = () => {
    for (const {cat, el} of catButtons) el.classList.toggle('on', cat === activeCat);
  };
  syncCatButtons();

  const observer = new IntersectionObserver(
    (entries) => {
      for (const io of entries) {
        if (!io.isIntersecting) continue;
        const entry = byId.get(io.target.dataset.id);
        const img = io.target.querySelector('img');
        if (entry && img) ensureThumb(entry, img);
        observer.unobserve(io.target);
      }
    },
    {root: gridWrap, rootMargin: '120px'},
  );

  const setMenu = (open, nextPickMode = null) => {
    menuOpen = open;
    if (nextPickMode) pickMode = nextPickMode;
    else if (open) pickMode = getState().mode === 'compare' ? 'compare' : 'single';
    backdrop.classList.toggle('open', menuOpen);
    toggleBtn.innerHTML = menuOpen ? ICONS.close : ICONS.catalog;
    toggleBtn.title = menuOpen ? 'Close (Esc)' : 'Catalog (M)';
    toggleBtn.classList.toggle('on', menuOpen);
    if (menuOpen) {
      helpPop.classList.remove('open');
      infoPop.classList.remove('open');
      syncPickSeg();
      renderGrid();
    }
    sync();
  };

  toggleBtn.addEventListener('click', () => setMenu(!menuOpen));
  closeBtn.addEventListener('click', () => setMenu(false));
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) setMenu(false);
  });

  searchInput.addEventListener('input', () => {
    query = searchInput.value.trim().toLowerCase();
    renderGrid();
  });

  function buildCard(entry) {
    const card = document.createElement('div');
    card.className = 'pb-card';
    card.dataset.id = entry.id;

    const thumbBox = document.createElement('div');
    thumbBox.className = 'pb-thumb';
    const img = document.createElement('img');
    img.alt = entry.name;

    const scaleTag = document.createElement('span');
    scaleTag.className = 'pb-scale';
    scaleTag.textContent = entry.scaleClass;

    const cmpBtn = document.createElement('button');
    cmpBtn.className = 'pb-add-cmp';
    cmpBtn.title = 'Tambah / lepas dari Compare';
    const toggleInCompare = () => {
      const {compareIds} = getState();
      const next = compareIds.includes(entry.id)
        ? compareIds.filter((x) => x !== entry.id)
        : [...compareIds, entry.id];
      onSetCompare(next);
    };

    cmpBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleInCompare();
    });

    thumbBox.append(img, scaleTag, cmpBtn);

    const title = document.createElement('div');
    title.className = 'pb-title';
    title.textContent = entry.name;

    card.append(thumbBox, title);
    card.addEventListener('click', () => {
      if (pickMode === 'compare') {
        toggleInCompare();
      } else {
        onSelectSingle(entry.id);
        setMenu(false);
      }
    });
    observer.observe(card);
    return {card, cmpBtn};
  }

  function renderGrid() {
    const {mode, activeId, compareIds} = getState();
    gridWrap.innerHTML = '';
    const filtered = catalog.filter((e) => {
      if (activeCat !== 'All' && e.cat !== activeCat) return false;
      if (!query) return true;
      const hay = `${e.name} ${e.cat} ${e.id} ${(e.tags || []).join(' ')}`.toLowerCase();
      return hay.includes(query);
    });
    for (const entry of filtered) {
      let rec = cards.get(entry.id);
      if (!rec) {
        rec = buildCard(entry);
        cards.set(entry.id, rec);
      }
      const inCmp = compareIds.includes(entry.id);
      rec.card.classList.toggle('active', mode === 'single' && activeId === entry.id);
      rec.cmpBtn.style.display = pickMode === 'compare' ? 'flex' : 'none';
      rec.cmpBtn.classList.toggle('on', inCmp);
      rec.cmpBtn.textContent = inCmp ? '✓' : '+';
      gridWrap.appendChild(rec.card);
    }
  }

  function sync() {
    const {mode, activeId, compareIds, showRuler, lifted} = getState();
    lotBtn.classList.toggle('on', mode === 'lot');

    // Compact 1-bar active HUD
    activePill.innerHTML = '';
    if (mode === 'single') {
      const prevBtn = document.createElement('button');
      prevBtn.className = 'pb-nav';
      prevBtn.textContent = '‹';
      prevBtn.title = 'Previous ([)';
      prevBtn.addEventListener('click', () => onPrev?.());

      const nextBtn = document.createElement('button');
      nextBtn.className = 'pb-nav';
      nextBtn.textContent = '›';
      nextBtn.title = 'Next (])';
      nextBtn.addEventListener('click', () => onNext?.());

      const e = byId.get(activeId);
      const label = document.createElement('button');
      label.className = 'pb-name-btn';
      label.textContent = e ? e.name : activeId;
      label.title = 'Click for model details';
      label.addEventListener('click', () => {
        helpPop.classList.remove('open');
        if (infoPop.classList.contains('open')) {
          infoPop.classList.remove('open');
        } else {
          renderInfoPop();
          infoPop.classList.add('open');
        }
      });

      activePill.append(prevBtn, label, nextBtn);
      if (infoPop.classList.contains('open')) renderInfoPop();
    } else if (mode === 'compare') {
      infoPop.classList.remove('open');
      const label = document.createElement('span');
      label.textContent = `Compare (${compareIds.length})`;
      label.style.cssText = `padding:0 4px;white-space:nowrap`;
      activePill.appendChild(label);
    } else {
      const label = document.createElement('span');
      label.textContent = `Lot (${catalog.length})`;
      activePill.appendChild(label);
    }

    const rulerBtn = document.createElement('button');
    rulerBtn.className = `pb-chip-ico ${showRuler ? 'on' : ''}`;
    rulerBtn.innerHTML = ICONS.ruler;
    rulerBtn.title = 'Scale Ruler (R)';
    rulerBtn.addEventListener('click', () => onToggleRuler());

    const hasFloat = mode === 'lot'
      ? true
      : mode === 'compare'
        ? compareIds.length > 0 && compareIds.every((id) => byId.get(id)?.isFloat)
        : !!byId.get(activeId)?.isFloat;

    const waterBtn = document.createElement('button');
    waterBtn.className = `pb-chip-ico ${hasFloat && !lifted ? 'on' : ''}`;
    waterBtn.disabled = !hasFloat;
    waterBtn.innerHTML = ICONS.water;
    waterBtn.title = !hasFloat
      ? 'Waterline only applies to floating vessels'
      : lifted ? 'Lifted — click for Waterline (W)' : 'Waterline — click for Lifted (W)';
    waterBtn.addEventListener('click', () => {
      if (hasFloat) onToggleWaterline();
    });

    activePill.append(rulerBtn, waterBtn, toggleBtn);

    // Compare Tray: hidden while Catalog is open or when < 2 items; 1 row (+N more) when idle
    tray.innerHTML = '';
    if (!menuOpen && compareIds.length >= 2) {
      tray.style.display = 'flex';
      const chipsWrap = document.createElement('div');
      chipsWrap.className = 'pb-tray-chips';
      const MAX_IDLE = 3;

      compareIds.forEach((id, idx) => {
        const e = byId.get(id);
        const chip = document.createElement('span');
        chip.className = idx >= MAX_IDLE ? 'pb-tray-chip pb-extra' : 'pb-tray-chip';
        chip.style.display = idx >= MAX_IDLE ? '' : 'inline-flex';
        const txt = document.createElement('span');
        txt.textContent = e ? e.name : id;
        txt.title = txt.textContent;
        txt.style.cssText = `max-width:120px;overflow:hidden;text-overflow:ellipsis`;
        const x = document.createElement('button');
        x.textContent = '✕';
        x.style.cssText = `all:unset;cursor:pointer;color:#ffb4b4;font-weight:700`;
        x.addEventListener('click', () => onSetCompare(compareIds.filter((v) => v !== id)));
        chip.append(txt, x);
        chipsWrap.appendChild(chip);
      });

      if (compareIds.length > MAX_IDLE) {
        const more = document.createElement('span');
        more.className = 'pb-more';
        more.textContent = `+${compareIds.length - MAX_IDLE} more`;
        more.style.cssText = `padding:3px 8px;border-radius:999px;background:rgba(47,91,234,.55);color:#dce6ff;font:600 11px ${FONT};white-space:nowrap`;
        chipsWrap.appendChild(more);
      }

      const clearBtn = document.createElement('button');
      clearBtn.className = 'pb-clear';
      clearBtn.title = 'Clear all compare items';
      clearBtn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg><span>Clear</span>`;
      clearBtn.addEventListener('click', () => {
        const firstId = compareIds[0];
        onSetCompare([]);
        if (firstId) onSelectSingle(firstId);
      });

      tray.append(chipsWrap, clearBtn);
    } else {
      tray.style.display = 'none';
    }

    if (menuOpen) {
      syncPickSeg();
      renderGrid();
    }
  }

  const isMenuOpen = () => menuOpen;
  return {setMenu, sync, isMenuOpen};
}
