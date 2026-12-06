// Canvas textures of the quay crane's machinery house: louvres and cladding.

import {canvasTex} from '../../../core/parts.js';
import {PAL} from './spec.js';

function louverTex() {
  return canvasTex('sts-mh-louver', 128, 128, (g, w, h) => {
    g.fillStyle = '#3a414c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f242c';
    for (let y = 8; y < h; y += 14) g.fillRect(6, y, w - 12, 6);
    g.strokeStyle = '#656e7b';
    g.lineWidth = 6;
    g.strokeRect(3, 3, w - 6, h - 6);
  });
}

function claddingTex() {
  return canvasTex('sts-corrugated-clad', 128, 128, (g, w, h) => {
    g.fillStyle = PAL.body;
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      g.fillStyle = 'rgba(40,48,60,0.08)';
      g.fillRect(x, 0, 6, h);
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(x + 6, 0, 3, h);
    }
  }, {repeat: true});
}


export {claddingTex, louverTex};
