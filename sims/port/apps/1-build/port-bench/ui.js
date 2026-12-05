// Compact visual asset browser, lazy 3D thumbnail cache, Compare Tray, and HUD for port-bench.
import {thumb} from '../../../core/thumbs.js';
import {buildCatalogView} from './ui/catalog-view.js';
import {buildCatalogShell} from './ui/catalog-shell.js';
import {buildTopBar} from './ui/topbar.js';
import {installBenchStyles} from './ui/styles.js';

const FONT = 'Inter,system-ui,sans-serif';
const thumbCache = new Map();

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

export function createBenchUI({
  catalog,
  byId,
  presets,
  onSelectSingle,
  onPrev,
  onNext,
  onSetCompare,
  onToggleRuler,
  onToggleWaterline,
  onToggleLot,
  getState,
  getActiveMeta,
}) {
  const app = document.getElementById('app');

  installBenchStyles();

  // Single aligned top bar: [Active Pill] [Inline Compare Tray] ... [Lot | Catalog | ?]
  const {activePill, tray, noticeBack, closeNotice, requestLot, ICONS, lotBtn, toggleBtn, helpPop, infoPop, renderInfoPop} = buildTopBar({app, catalog, setMenu: (...a) => setMenu(...a), onToggleLot, getState, getActiveMeta});

  // Compact Visual Catalog Overlay (sits below the aligned top bar)
  const {backdrop, pickThumb, pickSingleBtn, pickCmpBtn, searchInput, presetWrap, closeBtn, sidebar, gridWrap} = buildCatalogShell({app, presets, onSetCompare, setMenu: (...a) => setMenu(...a)});

  const {setMenu, sync, isMenuOpen} = buildCatalogView({pickSingleBtn, pickCmpBtn, catalog, gridWrap, toggleBtn, closeBtn, backdrop, searchInput, getState, pickThumb, presetWrap, sidebar, byId, ICONS, helpPop, infoPop, onSetCompare, onSelectSingle, lotBtn, activePill, tray, renderInfoPop, onPrev, onNext, onToggleRuler, onToggleWaterline});
  addEventListener('keydown', (e) => {
    if (document.activeElement === searchInput) {
      if (e.key === 'Escape') {
        searchInput.blur();
        setMenu(false);
      }
      return;
    }
    if (e.key === 'm' || e.key === 'M') setMenu(!isMenuOpen());
    else if (e.key === 'Escape') {
      if (noticeBack.classList.contains('open')) closeNotice();
      else if (isMenuOpen()) setMenu(false);
      else {
        helpPop.classList.remove('open');
        infoPop.classList.remove('open');
      }
    } else if (e.key === '/') {
      e.preventDefault();
      setMenu(true);
      setTimeout(() => searchInput.focus(), 20);
    }
  });

  setMenu(false);
  sync();
  return {sync, setMenu, requestLot, isMenuOpen};
}
