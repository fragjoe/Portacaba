// Operator liveries (aurora, kestrel, plain) and the printed side panels and marks that carry them.

import {TOY} from '../style.js';
import {C} from './colors.js';
import {canvasTex} from './textures.js';

const PI = Math.PI;
const FONT = 'Inter, "Segoe UI", system-ui, sans-serif';

const LIVERY = {
  aurora: {accent: TOY.blue, deep: TOY.blueDeep, light: TOY.blueLight, cab: TOY.blue, mark: 'aurora', name: 'Aurora', frame: true},
  kestrel: {accent: TOY.teal, deep: '#178f83', light: C.tealLight, cab: TOY.white, mark: 'kestrel', name: 'Kestrel', frame: false, stripe: TOY.teal},
  plain: {accent: TOY.blue, deep: TOY.blueDeep, light: TOY.blueLight, cab: TOY.blue, mark: null, name: null, frame: true},
};
const liv = (k) => LIVERY[k] ?? LIVERY.aurora;


/** the operator marks: aurora = a rounded square with a white sun over a horizon, kestrel = two wing chevrons */
function drawMark(g, kind, x, y, s, L) {
  g.save();
  if (kind === 'aurora') {
    g.fillStyle = L.accent;
    g.beginPath();
    g.roundRect(x, y, s, s, s * 0.26);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.28)';
    g.beginPath();
    g.roundRect(x + s * 0.5, y, s * 0.5, s, [0, s * 0.26, s * 0.26, 0]);
    g.fill();
    g.strokeStyle = '#ffffff';
    g.lineCap = 'round';
    g.lineWidth = s * 0.1;
    g.beginPath();
    g.arc(x + s * 0.5, y + s * 0.7, s * 0.27, PI * 1.08, PI * 1.92);
    g.stroke();
    g.beginPath();
    g.moveTo(x + s * 0.2, y + s * 0.72);
    g.lineTo(x + s * 0.8, y + s * 0.72);
    g.stroke();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(x + s * 0.5, y + s * 0.7, s * 0.1, PI, 0);
    g.fill();
  } else if (kind === 'kestrel') {
    const wing = (dx, col) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(x + dx, y + s * 0.78);
      g.lineTo(x + dx + s * 0.32, y + s * 0.22);
      g.lineTo(x + dx + s * 0.5, y + s * 0.5);
      g.lineTo(x + dx + s * 0.68, y + s * 0.22);
      g.lineTo(x + dx + s * 1.0, y + s * 0.78);
      g.lineTo(x + dx + s * 0.82, y + s * 0.78);
      g.lineTo(x + dx + s * 0.68, y + s * 0.52);
      g.lineTo(x + dx + s * 0.5, y + s * 0.82);
      g.lineTo(x + dx + s * 0.32, y + s * 0.52);
      g.lineTo(x + dx + s * 0.18, y + s * 0.78);
      g.closePath();
      g.fill();
    };
    wing(0, L.accent);
    wing(s * 0.24, L.deep);
  } else if (kind === 'cube') {
    // an isometric crate: top light, left accent, right deep
    const cx = x + s / 2;
    const q = s * 0.46;
    g.fillStyle = L.light;
    g.beginPath();
    g.moveTo(cx, y + s * 0.04);
    g.lineTo(cx + q, y + s * 0.27);
    g.lineTo(cx, y + s * 0.5);
    g.lineTo(cx - q, y + s * 0.27);
    g.closePath();
    g.fill();
    g.fillStyle = L.accent;
    g.beginPath();
    g.moveTo(cx - q, y + s * 0.27);
    g.lineTo(cx, y + s * 0.5);
    g.lineTo(cx, y + s * 0.98);
    g.lineTo(cx - q, y + s * 0.74);
    g.closePath();
    g.fill();
    g.fillStyle = L.deep;
    g.beginPath();
    g.moveTo(cx + q, y + s * 0.27);
    g.lineTo(cx, y + s * 0.5);
    g.lineTo(cx, y + s * 0.98);
    g.lineTo(cx + q, y + s * 0.74);
    g.closePath();
    g.fill();
  }
  g.restore();
}

/**
 * One side of a box body, the way the reference's trucks are printed: an accent rim along the top and the front edge, a swoosh
 * along the bottom that rises toward the rear with a light stripe over it, the mark + wordmark + tagline near the front.
 * frontLeft: the front of the vehicle is at the canvas's left (the -z side seen from outside).
 */
function drawSide(g, w, h, L, {frontLeft, title, tagline, frame = L.frame, swoosh = true, mark = L.mark, rise = 0.13, base = 0.79}) {
  const X = (u) => (frontLeft ? u * w : (1 - u) * w);
  const top = (u) => h * (base - rise * Math.pow(u, 1.35) + 0.018 * Math.sin(u * PI * 2));
  if (swoosh) {
    const band = (off, th, col) => {
      g.fillStyle = col;
      g.beginPath();
      for (let i = 0; i <= 60; i++) {
        const u = i / 60;
        g.lineTo(X(u), top(u) + off);
      }
      for (let i = 60; i >= 0; i--) {
        const u = i / 60;
        g.lineTo(X(u), th === null ? h : top(u) + off + th);
      }
      g.closePath();
      g.fill();
    };
    band(-h * 0.062, h * 0.034, L.light);
    band(0, null, L.accent);
  }
  if (frame) {
    g.fillStyle = L.accent;
    g.fillRect(0, 0, w, h * 0.048);
    g.fillRect(frontLeft ? 0 : w - h * 0.048, 0, h * 0.048, h);
  }
  if (title) {
    const ms = h * 0.3;
    g.font = `800 ${h * 0.25}px ${FONT}`;
    const tw = g.measureText(title).width;
    g.font = `600 ${h * 0.074}px ${FONT}`;
    const gw = tagline ? g.measureText(tagline).width : 0;
    const bw = (mark ? ms + h * 0.08 : 0) + Math.max(tw, gw);
    const x0 = frontLeft ? w * 0.09 : w * 0.91 - bw;
    const y0 = h * 0.38;
    if (mark) drawMark(g, mark, x0, y0 - ms / 2, ms, L);
    const tx = x0 + (mark ? ms + h * 0.08 : 0);
    g.fillStyle = C.text;
    g.textBaseline = 'alphabetic';
    g.font = `800 ${h * 0.25}px ${FONT}`;
    g.fillText(title, tx, y0 + h * 0.065);
    if (tagline) {
      g.fillStyle = C.tagline;
      g.font = `600 ${h * 0.074}px ${FONT}`;
      g.fillText(tagline, tx + h * 0.012, y0 + h * 0.165);
    }
  }
}
const sideTex = (key, w, h, L, opts) => canvasTex(`side|${key}`, w, h, (g) => drawSide(g, w, h, L, opts));


export {LIVERY, drawMark, sideTex};
