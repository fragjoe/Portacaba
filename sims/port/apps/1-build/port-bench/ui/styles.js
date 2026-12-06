// Bench UI: the stylesheet (top bar, pills, popovers, catalog overlay, cards).

const FONT = 'Inter,system-ui,sans-serif';

export function installBenchStyles() {
  const styleEl = document.createElement('style');
  styleEl.textContent = `
    @keyframes pbPop{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:scale(1)}}
    .pb-btn{all:unset;cursor:pointer;user-select:none;font:600 12px ${FONT};border-radius:9px;padding:6px 11px;background:rgba(255,255,255,.92);color:#1b2550;box-shadow:0 3px 14px rgba(25,35,80,.14);transition:background .18s ease,color .18s ease,transform .14s cubic-bezier(.22,1,.36,1),box-shadow .18s ease;white-space:nowrap}
    .pb-btn:hover{box-shadow:0 5px 18px rgba(25,35,80,.18)}
    .pb-btn:active{transform:scale(.95)}
    .pb-btn.on{background:#2f5bea;color:#fff}
    .pb-ico{all:unset;cursor:pointer;user-select:none;width:32px;height:32px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;background:rgba(255,255,255,.92);color:#1b2550;box-shadow:0 3px 14px rgba(25,35,80,.14);transition:background .18s ease,color .18s ease,transform .14s cubic-bezier(.22,1,.36,1),box-shadow .18s ease;flex-shrink:0}
    .pb-ico:hover{box-shadow:0 5px 18px rgba(25,35,80,.18)}
    .pb-ico:active{transform:scale(.93)}
    .pb-ico.on{background:#2f5bea;color:#fff}
    .pb-chip-ico{all:unset;cursor:pointer;width:26px;height:26px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;background:#edf1fa;color:#27345a;transition:background .16s ease,color .16s ease,transform .12s cubic-bezier(.22,1,.36,1);flex-shrink:0}
    .pb-chip-ico:hover{background:#e1e7f6}
    .pb-chip-ico:active{transform:scale(.92)}
    .pb-chip-ico.on{background:#2f5bea;color:#fff}
    .pb-chip-ico:disabled{opacity:.35;cursor:not-allowed;transform:none}
    .pb-chip{all:unset;cursor:pointer;padding:4px 9px;border-radius:999px;font:600 11px ${FONT};background:#edf1fa;color:#27345a;white-space:nowrap;transition:background .16s ease,color .16s ease,transform .12s cubic-bezier(.22,1,.36,1)}
    .pb-chip:hover{background:#e1e7f6}
    .pb-chip:active{transform:scale(.94)}
    .pb-chip.on{background:#2f5bea;color:#fff}
    .pb-nav{all:unset;cursor:pointer;width:22px;height:22px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;font:700 13px ${FONT};background:#edf1fa;color:#1b2550;transition:background .15s ease,transform .12s cubic-bezier(.22,1,.36,1)}
    .pb-nav:hover{background:#dce4f7}
    .pb-nav:active{transform:scale(.9)}
    .pb-cat{all:unset;cursor:pointer;display:flex;justify-content:space-between;align-items:center;padding:6px 9px;border-radius:8px;font:600 11.5px ${FONT};color:#334066;gap:6px;transition:background .15s ease,color .15s ease,transform .12s ease}
    .pb-cat:hover{background:#eef2fb}
    .pb-cat:active{transform:scale(.97)}
    .pb-cat.on{background:#2f5bea;color:#fff}
    .pb-cat span{font:600 10.5px ${FONT};opacity:.72}
    .pb-card{display:flex;flex-direction:column;gap:5px;padding:6px;border-radius:10px;background:#f7f9ff;border:1.5px solid #e4e9f5;cursor:pointer;transition:border-color .16s ease,box-shadow .18s ease,background .16s ease,transform .16s cubic-bezier(.22,1,.36,1);position:relative}
    .pb-card:hover{border-color:#8aa6f8;background:#fff;box-shadow:0 7px 18px rgba(30,45,95,.12);transform:translateY(-2px)}
    .pb-card:active{transform:scale(.97)}
    .pb-card.active{border-color:#2f5bea;background:#eef3ff}
    .pb-thumb{width:100%;aspect-ratio:16/10;border-radius:7px;background:linear-gradient(180deg,#edf1fb,#dfe6f7);position:relative;overflow:hidden}
    .pb-thumb img{width:100%;height:100%;object-fit:contain;opacity:0;transition:opacity .24s ease,transform .24s cubic-bezier(.22,1,.36,1)}
    .pb-card:hover .pb-thumb img{transform:scale(1.04)}
    .pb-scale{position:absolute;left:5px;bottom:5px;padding:1px 5px;border-radius:4px;font:600 9.5px ${FONT};background:rgba(255,255,255,.84);color:#3a476d;pointer-events:none}
    .pb-add-cmp{all:unset;position:absolute;top:5px;right:5px;width:22px;height:22px;border-radius:999px;display:flex;align-items:center;justify-content:center;font:700 12px ${FONT};background:rgba(255,255,255,.92);color:#1b2550;border:1px solid #cbd5ee;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.08);transition:background .16s ease,color .16s ease,border-color .16s ease,transform .14s cubic-bezier(.22,1,.36,1)}
    .pb-add-cmp:hover{transform:scale(1.1)}
    .pb-add-cmp:active{transform:scale(.9)}
    .pb-add-cmp.on{background:#2f5bea;color:#fff;border-color:#2f5bea}
    .pb-title{font:600 11.5px ${FONT};color:#1b2550;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
    .pb-tray{display:none;align-items:flex-start;gap:6px;padding:5px 8px;border-radius:11px;background:rgba(15,23,48,.88);color:#fff;box-shadow:0 3px 16px rgba(15,23,48,.22);font:600 11.5px ${FONT};min-width:0;max-width:100%;pointer-events:auto;animation:pbPop .18s cubic-bezier(.22,1,.36,1)}
    .pb-tray-chips{display:flex;flex-wrap:wrap;align-items:center;gap:5px;flex:1;min-width:0}
    .pb-tray-chip{align-items:center;gap:5px;padding:3px 8px;border-radius:999px;background:rgba(255,255,255,.14);white-space:nowrap;animation:pbPop .16s cubic-bezier(.22,1,.36,1)}
    .pb-tray .pb-extra{display:none}
    .pb-tray:hover .pb-extra{display:inline-flex}
    .pb-tray:hover .pb-more{display:none}
    .pb-clear{all:unset;cursor:pointer;flex-shrink:0;display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;background:#532934;color:#ffd4dc;font:600 11px ${FONT};white-space:nowrap;transition:background .15s ease,transform .12s cubic-bezier(.22,1,.36,1)}
    .pb-clear:hover{background:#6d3342}
    .pb-clear:active{transform:scale(.94)}
    .pb-close{all:unset;cursor:pointer;user-select:none;width:82px;height:34px;line-height:34px;text-align:center;box-sizing:border-box;padding:0 8px;border-radius:8px;font:600 12px ${FONT};background:#edf1fa;color:#1b2550;white-space:nowrap;flex-shrink:0;transition:background .16s ease,color .16s ease,transform .12s cubic-bezier(.22,1,.36,1)}
    .pb-close:active{transform:scale(.95)}
    .pb-close.on{background:#2f5bea;color:#fff}
    .pb-overlay{position:absolute;inset:0;background:rgba(15,23,48,.38);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;opacity:0;pointer-events:none;transition:opacity .2s ease}
    .pb-overlay.open{opacity:1;pointer-events:auto}
    .pb-overlay .pb-dialog{transform:translateY(10px) scale(.97);transition:transform .22s cubic-bezier(.22,1,.36,1)}
    .pb-overlay.open .pb-dialog{transform:translateY(0) scale(1)}
    .pb-pop{opacity:0;pointer-events:none;transform:translateY(-6px) scale(.97);transition:opacity .16s ease,transform .18s cubic-bezier(.22,1,.36,1)}
    .pb-pop.open{opacity:1;pointer-events:auto;transform:translateY(0) scale(1)}
    .pb-seg{position:relative;display:grid;grid-template-columns:1fr 1fr;width:196px;height:34px;padding:3px;border-radius:9px;background:#edf1fa;flex-shrink:0;box-sizing:border-box}
    .pb-seg-thumb{position:absolute;top:3px;bottom:3px;left:3px;width:calc(50% - 3px);border-radius:6.5px;background:#2f5bea;box-shadow:0 2px 8px rgba(47,91,234,.28);transition:transform .22s cubic-bezier(.22,1,.36,1);z-index:0}
    .pb-seg-btn{all:unset;cursor:pointer;position:relative;z-index:1;display:flex;align-items:center;justify-content:center;font:600 11px ${FONT};border-radius:6.5px;white-space:nowrap;transition:color .18s ease,opacity .18s ease}
    .pb-seg-btn:disabled{opacity:.38;cursor:not-allowed}
    .pb-dd{position:relative;flex-shrink:0}
    .pb-dd-btn{all:unset;cursor:pointer;user-select:none;height:34px;box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;padding:0 11px;border-radius:8px;border:1.5px solid #cde4df;background:#eef7f5;color:#14524a;font:600 12px ${FONT};white-space:nowrap;transition:background .15s ease,border-color .15s ease,transform .12s cubic-bezier(.22,1,.36,1)}
    .pb-dd-btn:hover{background:#e2f2ee;border-color:#9fd1c7}
    .pb-dd-btn:active{transform:scale(.96)}
    .pb-dd-chev{transition:transform .18s cubic-bezier(.22,1,.36,1);font-size:10px}
    .pb-dd.open .pb-dd-chev{transform:rotate(180deg)}
    .pb-dd-menu{position:absolute;right:0;top:calc(100% + 6px);min-width:225px;padding:6px;border-radius:11px;background:#fff;border:1px solid #e2e8f5;box-shadow:0 12px 32px rgba(15,23,48,.18);display:flex;flex-direction:column;gap:2px;z-index:20;opacity:0;pointer-events:none;transform:translateY(-6px) scale(.97);transition:opacity .16s ease,transform .18s cubic-bezier(.22,1,.36,1)}
    .pb-dd.open .pb-dd-menu{opacity:1;pointer-events:auto;transform:translateY(0) scale(1)}
    .pb-dd-item{all:unset;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 10px;border-radius:8px;font:600 12px ${FONT};color:#1b2550;transition:background .14s ease,color .14s ease,transform .1s ease}
    .pb-dd-item:hover{background:#eef3ff;color:#2f5bea}
    .pb-dd-item:active{transform:scale(.98)}
    .pb-dd-cnt{font:600 10.5px ${FONT};padding:1px 6px;border-radius:999px;background:#edf1fa;color:#526089}
    .pb-kbd{display:inline-flex;align-items:center;padding:1px 6px;border-radius:5px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.18);font:600 10.5px ui-monospace,SFMono-Regular,Menlo,monospace;color:#fff}
    .pb-help-row{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:3px 0}
    .pb-help-lbl{display:inline-flex;align-items:center;gap:7px;color:#d6e1ff;font:500 11.5px ${FONT}}
    .pb-name-btn{all:unset;cursor:pointer;width:210px;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:3px 6px;border-radius:6px;transition:background .15s ease}
    .pb-name-btn:hover{background:#edf1fa}
    .pb-info-row{display:flex;justify-content:space-between;gap:14px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,.07);font:500 11.5px ${FONT}}
    .pb-info-row:last-child{border-bottom:none}
  `;
  document.head.appendChild(styleEl);
}
