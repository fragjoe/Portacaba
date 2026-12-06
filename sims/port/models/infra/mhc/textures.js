// Canvas textures of the MHC: warning chevrons and placards.

import {canvasTex} from '../../../core/parts.js';
import {PAL} from './spec.js';

function chevronTex() {
  return canvasTex('mhc-chevron', 256, 64, (g, w, h) => {
    g.fillStyle = PAL.signal;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1d2026';
    for (let x = -h; x < w + h; x += 32) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + 16, h);
      g.lineTo(x + 16 + h, 0);
      g.lineTo(x + h, 0);
      g.closePath();
      g.fill();
    }
  }, {repeat: true});
}

function placardTex(text, bg = '#1d2026', fg = '#f2b33a') {
  return canvasTex(`mhc-placard|${text}|${bg}|${fg}`, 512, 96, (g, w, h) => {
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(0, 0, w, h, 10);
    g.fill();
    g.strokeStyle = fg;
    g.lineWidth = 5;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = fg;
    g.font = '800 42px Inter, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  });
}


export {chevronTex, placardTex};
