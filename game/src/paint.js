// BLINK — object painters. Every object in a room is drawn from five traits:
// kind, colour, size, facing (flip) and marks (a count of dots, stripes,
// petals, windows...). A blink mutates exactly one trait of one object, so
// every change is a visible physical difference: recoloured, grown, shrunk,
// turned around, gained or lost a mark, vanished, or appeared.
'use strict';

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function blob(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function tri(ctx, x1, y1, x2, y2, x3, y3) {
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3);
  ctx.closePath(); ctx.fill();
}

// Each painter draws centred on (0,0) inside a box of half-size 1, scaled by
// the caller. `c` is the object's colour, `m` its mark count (1..5).
const PAINTERS = {
  book(ctx, c, m) {
    ctx.fillStyle = c; rr(ctx, -0.55, -0.85, 1.1, 1.7, 0.12); ctx.fill();
    ctx.fillStyle = shade(c, -45); rr(ctx, -0.55, -0.85, 0.3, 1.7, 0.1); ctx.fill();
    ctx.fillStyle = '#f6ecd9'; rr(ctx, -0.05, -0.6, 0.42, 0.5, 0.05); ctx.fill();
    ctx.fillStyle = shade(c, 40);
    for (let i = 0; i < m; i++) ctx.fillRect(-0.05, 0.08 + i * 0.22, 0.42, 0.1);
  },
  cup(ctx, c, m) {
    ctx.fillStyle = c; rr(ctx, -0.62, -0.45, 1.1, 1.05, 0.16); ctx.fill();
    ctx.strokeStyle = c; ctx.lineWidth = 0.18;
    ctx.beginPath(); ctx.arc(0.62, 0.05, 0.34, -1.2, 1.2); ctx.stroke();
    ctx.fillStyle = '#5a3a22'; blob(ctx, -0.07, -0.45, 0.52, 0.13);
    ctx.fillStyle = '#fff8ea';
    for (let i = 0; i < m; i++) blob(ctx, -0.38 + i * 0.3, 0.12, 0.09, 0.09);
  },
  jar(ctx, c, m) {
    ctx.fillStyle = c; rr(ctx, -0.55, -0.55, 1.1, 1.35, 0.22); ctx.fill();
    ctx.fillStyle = shade(c, -50); rr(ctx, -0.42, -0.88, 0.84, 0.36, 0.1); ctx.fill();
    ctx.fillStyle = '#ffffff88'; rr(ctx, -0.38, -0.3, 0.24, 0.85, 0.1); ctx.fill();
    ctx.fillStyle = '#fff8ea';
    for (let i = 0; i < m; i++) blob(ctx, -0.3 + (i % 3) * 0.3, 0.28 + Math.floor(i / 3) * 0.32, 0.1, 0.1);
  },
  plant(ctx, c, m) {
    ctx.fillStyle = '#a85f38'; tri(ctx, -0.55, 0.15, 0.55, 0.15, 0.38, 0.85);
    ctx.fillRect(-0.38, 0.15, 0.76, 0.7);
    ctx.fillStyle = '#8a4a28'; ctx.fillRect(-0.6, 0.02, 1.2, 0.2);
    ctx.strokeStyle = '#3f7a34'; ctx.lineWidth = 0.13;
    for (let i = 0; i < m + 2; i++) {
      const a = -Math.PI / 2 + (i - (m + 1) / 2) * 0.42;
      ctx.beginPath(); ctx.moveTo(0, 0.05);
      ctx.quadraticCurveTo(Math.cos(a) * 0.5, Math.sin(a) * 0.55, Math.cos(a) * 0.85, Math.sin(a) * 0.9);
      ctx.stroke();
      ctx.fillStyle = i % 2 ? c : shade(c, 35);
      blob(ctx, Math.cos(a) * 0.85, Math.sin(a) * 0.9, 0.2, 0.13);
    }
  },
  lamp(ctx, c, m) {
    ctx.strokeStyle = '#37474f'; ctx.lineWidth = 0.12;
    ctx.beginPath(); ctx.moveTo(0, -0.1); ctx.lineTo(0, 0.8); ctx.stroke();
    ctx.fillStyle = '#37474f'; blob(ctx, 0, 0.85, 0.42, 0.1);
    ctx.fillStyle = c; tri(ctx, -0.72, -0.05, 0.72, -0.05, 0.38, -0.85);
    ctx.fillRect(-0.38, -0.85, 0.76, 0.05);
    ctx.fillStyle = '#ffe9a8'; blob(ctx, 0, 0.02, 0.3, 0.1);
    ctx.fillStyle = '#fff8ea';
    for (let i = 0; i < m; i++) blob(ctx, -0.36 + i * 0.24, -0.42, 0.07, 0.07);
  },
  clock(ctx, c, m) {
    ctx.fillStyle = c; blob(ctx, 0, 0, 0.85, 0.85);
    ctx.fillStyle = '#fff8ea'; blob(ctx, 0, 0, 0.68, 0.68);
    ctx.strokeStyle = '#1d1830'; ctx.lineWidth = 0.09; ctx.lineCap = 'round';
    const ha = -Math.PI / 2 + m * 1.05, ma = -Math.PI / 2 + m * 2.6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ha) * 0.38, Math.sin(ha) * 0.38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ma) * 0.56, Math.sin(ma) * 0.56); ctx.stroke();
    ctx.fillStyle = c; blob(ctx, 0, 0, 0.09, 0.09);
  },
  chair(ctx, c, m) {
    ctx.fillStyle = c; rr(ctx, -0.6, -0.9, 1.2, 0.95, 0.14); ctx.fill();
    ctx.fillStyle = shade(c, -35); rr(ctx, -0.66, 0.02, 1.32, 0.3, 0.1); ctx.fill();
    ctx.fillStyle = '#6b4a2c';
    ctx.fillRect(-0.58, 0.3, 0.16, 0.6); ctx.fillRect(0.42, 0.3, 0.16, 0.6);
    ctx.fillStyle = '#fff8ea';
    for (let i = 0; i < m; i++) blob(ctx, -0.36 + i * 0.24, -0.45, 0.08, 0.08);
  },
  picture(ctx, c, m) {
    ctx.fillStyle = '#8a5a33'; rr(ctx, -0.85, -0.7, 1.7, 1.4, 0.06); ctx.fill();
    ctx.fillStyle = shade(c, 55); rr(ctx, -0.68, -0.53, 1.36, 1.06, 0.04); ctx.fill();
    ctx.fillStyle = '#f2c14e'; blob(ctx, 0.34, -0.28, 0.2, 0.2);
    ctx.fillStyle = c;
    for (let i = 0; i < m; i++) {
      const bx = -0.62 + i * 0.34;
      tri(ctx, bx, 0.53, bx + 0.2, 0.02 - (i % 2) * 0.22, bx + 0.42, 0.53);
    }
  },
  bottle(ctx, c, m) {
    ctx.fillStyle = c;
    rr(ctx, -0.42, -0.15, 0.84, 1.0, 0.18); ctx.fill();
    ctx.fillRect(-0.16, -0.78, 0.32, 0.68);
    ctx.fillStyle = shade(c, -55); ctx.fillRect(-0.19, -0.95, 0.38, 0.2);
    ctx.fillStyle = '#f6ecd9'; rr(ctx, -0.3, 0.08, 0.6, 0.52, 0.05); ctx.fill();
    ctx.fillStyle = c;
    for (let i = 0; i < m; i++) ctx.fillRect(-0.2, 0.18 + i * 0.14, 0.4, 0.07);
  },
  cat(ctx, c, m) {
    ctx.fillStyle = c;
    blob(ctx, 0, 0.35, 0.72, 0.48);
    blob(ctx, -0.42, -0.28, 0.42, 0.4);
    tri(ctx, -0.78, -0.5, -0.66, -0.95, -0.38, -0.62);
    tri(ctx, -0.34, -0.64, -0.12, -0.95, -0.02, -0.5);
    ctx.strokeStyle = c; ctx.lineWidth = 0.17; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0.62, 0.55);
    ctx.quadraticCurveTo(1.05, 0.35, 0.92, -0.25 - m * 0.08); ctx.stroke();
    ctx.fillStyle = '#1d1830';
    blob(ctx, -0.56, -0.3, 0.06, 0.09); blob(ctx, -0.28, -0.3, 0.06, 0.09);
    ctx.fillStyle = shade(c, -45);
    for (let i = 0; i < m; i++) ctx.fillRect(-0.05 + i * 0.22, 0.02, 0.1, 0.42);
  },
  fish(ctx, c, m) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(-0.1, 0, 0.72, 0.42, 0, 0, Math.PI * 2); ctx.fill();
    tri(ctx, 0.5, 0, 1.0, -0.48, 1.0, 0.48);
    ctx.fillStyle = shade(c, -40); tri(ctx, -0.25, -0.3, 0.12, -0.72, 0.3, -0.28);
    ctx.fillStyle = '#fff'; blob(ctx, -0.55, -0.1, 0.13, 0.13);
    ctx.fillStyle = '#1d1830'; blob(ctx, -0.58, -0.1, 0.07, 0.07);
    ctx.strokeStyle = shade(c, -50); ctx.lineWidth = 0.08;
    for (let i = 0; i < m; i++) {
      ctx.beginPath(); ctx.arc(-0.18 + i * 0.24, 0, 0.3, -1.1, 1.1); ctx.stroke();
    }
  },
  star(ctx, c, m) {
    ctx.fillStyle = c;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const rad = i % 2 ? 0.42 : 0.9;
      const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff8ea';
    for (let i = 0; i < m; i++) blob(ctx, -0.3 + i * 0.2, 0.05, 0.06, 0.06);
  },
  moon(ctx, c, m) {
    // crescent as a single path: outer arc, then the inner arc back
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(0, 0, 0.82, Math.PI * 0.32, Math.PI * 1.68);
    ctx.arc(0.44, -0.1, 0.68, Math.PI * 1.52, Math.PI * 0.48, true);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(c, -35);
    for (let i = 0; i < m; i++) blob(ctx, -0.52 + (i % 2) * 0.22, -0.38 + i * 0.3, 0.09, 0.09);
  },
  boat(ctx, c, m) {
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath(); ctx.moveTo(-0.9, 0.35); ctx.lineTo(0.9, 0.35);
    ctx.lineTo(0.6, 0.85); ctx.lineTo(-0.6, 0.85); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 0.1;
    ctx.beginPath(); ctx.moveTo(0, 0.35); ctx.lineTo(0, -0.9); ctx.stroke();
    ctx.fillStyle = c; tri(ctx, 0.06, -0.88, 0.06, 0.28, 0.78, 0.28);
    ctx.fillStyle = shade(c, 45); tri(ctx, -0.06, -0.7, -0.06, 0.28, -0.62, 0.28);
    ctx.fillStyle = '#fff8ea';
    for (let i = 0; i < m; i++) blob(ctx, -0.45 + i * 0.3, 0.58, 0.08, 0.08);
  },
  house(ctx, c, m) {
    ctx.fillStyle = shade(c, 40); ctx.fillRect(-0.62, -0.05, 1.24, 0.9);
    ctx.fillStyle = c; tri(ctx, -0.85, -0.02, 0, -0.85, 0.85, -0.02);
    ctx.fillStyle = '#6b4a2c'; rr(ctx, -0.18, 0.28, 0.36, 0.57, 0.05); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    for (let i = 0; i < m; i++) ctx.fillRect(-0.52 + (i % 3) * 0.42, 0.08 + Math.floor(i / 3) * 0.36, 0.24, 0.24);
  },
  tree(ctx, c, m) {
    ctx.fillStyle = '#6b4a2c'; ctx.fillRect(-0.13, 0.25, 0.26, 0.65);
    ctx.fillStyle = c;
    blob(ctx, 0, -0.35, 0.72, 0.62);
    blob(ctx, -0.5, 0.02, 0.45, 0.4); blob(ctx, 0.5, 0.02, 0.45, 0.4);
    ctx.fillStyle = '#c8433c';
    const spots = [[-0.4, -0.5], [0.25, -0.7], [0.5, -0.15], [-0.15, -0.15], [0.05, -0.42]];
    for (let i = 0; i < m; i++) blob(ctx, spots[i][0], spots[i][1], 0.11, 0.11);
  },
  cake(ctx, c, m) {
    ctx.fillStyle = shade(c, 30); rr(ctx, -0.8, 0.18, 1.6, 0.62, 0.1); ctx.fill();
    ctx.fillStyle = c; rr(ctx, -0.62, -0.32, 1.24, 0.55, 0.1); ctx.fill();
    ctx.fillStyle = '#fff8ea'; rr(ctx, -0.62, -0.32, 1.24, 0.2, 0.09); ctx.fill();
    for (let i = 0; i < m; i++) {
      const x = -0.45 + i * (0.9 / Math.max(1, m - 1 || 1));
      ctx.fillStyle = '#f2c14e'; ctx.fillRect(x - 0.045, -0.72, 0.09, 0.4);
      ctx.fillStyle = '#ff9a3d'; blob(ctx, x, -0.82, 0.09, 0.14);
    }
  },
  key(ctx, c, m) {
    ctx.strokeStyle = c; ctx.lineWidth = 0.2;
    ctx.beginPath(); ctx.arc(-0.5, 0, 0.38, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.14, 0); ctx.lineTo(0.85, 0); ctx.stroke();
    ctx.lineWidth = 0.16;
    for (let i = 0; i < m; i++) {
      ctx.beginPath();
      ctx.moveTo(0.3 + i * 0.24, 0); ctx.lineTo(0.3 + i * 0.24, 0.38);
      ctx.stroke();
    }
  },
  umbrella(ctx, c, m) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(0, 0.12, 0.92, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(c, 45);
    for (let i = 0; i < m; i++) {
      const a = Math.PI + (i + 0.5) * Math.PI / Math.max(2, m);
      tri(ctx, 0, 0.12, Math.cos(a - 0.32) * 0.92, 0.12 + Math.sin(a - 0.32) * 0.92,
          Math.cos(a + 0.32) * 0.92, 0.12 + Math.sin(a + 0.32) * 0.92);
    }
    ctx.strokeStyle = '#37474f'; ctx.lineWidth = 0.11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -0.8); ctx.lineTo(0, 0.72);
    ctx.arc(0.18, 0.72, 0.18, Math.PI, 0, true); ctx.stroke();
  },
  rocket(ctx, c, m) {
    ctx.fillStyle = shade(c, 55);
    ctx.beginPath(); ctx.ellipse(0, -0.08, 0.42, 0.82, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c;
    tri(ctx, -0.4, 0.25, -0.85, 0.85, -0.3, 0.7);
    tri(ctx, 0.4, 0.25, 0.85, 0.85, 0.3, 0.7);
    ctx.beginPath(); ctx.ellipse(0, -0.72, 0.42, 0.3, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#bfe3ea'; blob(ctx, 0, -0.25, 0.2, 0.2);
    ctx.strokeStyle = c; ctx.lineWidth = 0.07;
    ctx.beginPath(); ctx.arc(0, -0.25, 0.27, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ff9a3d';
    for (let i = 0; i < m; i++) tri(ctx, -0.22 + i * 0.16, 0.72, -0.14 + i * 0.16, 1.0, -0.06 + i * 0.16, 0.72);
  },
  flower(ctx, c, m) {
    ctx.strokeStyle = '#3f7a34'; ctx.lineWidth = 0.11;
    ctx.beginPath(); ctx.moveTo(0, 0.9); ctx.quadraticCurveTo(0.14, 0.4, 0, -0.05); ctx.stroke();
    ctx.fillStyle = '#5d9e46'; blob(ctx, -0.26, 0.48, 0.26, 0.12);
    ctx.fillStyle = c;
    const petals = m + 3;
    for (let i = 0; i < petals; i++) {
      const a = i * Math.PI * 2 / petals;
      blob(ctx, Math.cos(a) * 0.42, -0.32 + Math.sin(a) * 0.42, 0.27, 0.2);
    }
    ctx.fillStyle = '#f2c14e'; blob(ctx, 0, -0.32, 0.24, 0.24);
  },
  teapot(ctx, c, m) {
    ctx.fillStyle = c; blob(ctx, 0, 0.18, 0.78, 0.62);
    tri(ctx, -0.68, 0.05, -1.05, -0.42, -0.5, -0.28);
    ctx.strokeStyle = c; ctx.lineWidth = 0.17;
    ctx.beginPath(); ctx.arc(0.78, 0.1, 0.36, -1.25, 1.25); ctx.stroke();
    ctx.fillStyle = shade(c, -45); blob(ctx, 0, -0.42, 0.34, 0.14);
    blob(ctx, 0, -0.6, 0.12, 0.12);
    ctx.fillStyle = '#fff8ea';
    for (let i = 0; i < m; i++) blob(ctx, -0.4 + i * 0.27, 0.3, 0.09, 0.09);
  },
  guitar(ctx, c, m) {
    ctx.save(); ctx.rotate(-0.6);
    ctx.fillStyle = c;
    blob(ctx, 0, 0.42, 0.58, 0.52); blob(ctx, 0, -0.05, 0.44, 0.4);
    ctx.fillStyle = '#3a2415'; blob(ctx, 0, 0.12, 0.2, 0.2);
    ctx.fillStyle = '#6b4a2c'; ctx.fillRect(-0.11, -1.05, 0.22, 0.85);
    ctx.strokeStyle = '#e4d7b8'; ctx.lineWidth = 0.035;
    for (let i = 0; i < m; i++) {
      ctx.beginPath(); ctx.moveTo(-0.09 + i * 0.045, -1.0); ctx.lineTo(-0.09 + i * 0.045, 0.55); ctx.stroke();
    }
    ctx.restore();
  },
  balloon(ctx, c, m) {
    ctx.fillStyle = c; blob(ctx, 0, -0.32, 0.62, 0.72);
    ctx.fillStyle = '#ffffff66'; blob(ctx, -0.24, -0.58, 0.16, 0.26);
    tri(ctx, -0.12, 0.42, 0.12, 0.42, 0, 0.6);
    ctx.strokeStyle = '#e4d7b8'; ctx.lineWidth = 0.05;
    ctx.beginPath(); ctx.moveTo(0, 0.6);
    ctx.quadraticCurveTo(0.22, 0.8, 0, 1.0); ctx.stroke();
    ctx.fillStyle = '#fff8ea';
    for (let i = 0; i < m; i++) blob(ctx, -0.3 + (i % 3) * 0.3, -0.45 + Math.floor(i / 3) * 0.4, 0.08, 0.08);
  },
  crown(ctx, c, m) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(-0.85, 0.55); ctx.lineTo(-0.85, -0.35); ctx.lineTo(-0.42, 0.05);
    ctx.lineTo(0, -0.62); ctx.lineTo(0.42, 0.05); ctx.lineTo(0.85, -0.35);
    ctx.lineTo(0.85, 0.55); ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(c, -40); ctx.fillRect(-0.85, 0.42, 1.7, 0.2);
    const gems = ['#c8433c', '#2e7f7a', '#3d6bc8', '#d96c9e', '#5d9e46'];
    for (let i = 0; i < m; i++) {
      ctx.fillStyle = gems[i % gems.length];
      blob(ctx, -0.56 + i * 0.28, 0.24, 0.1, 0.12);
    }
    ctx.fillStyle = '#fff8ea';
    blob(ctx, -0.85, -0.48, 0.11, 0.11); blob(ctx, 0, -0.76, 0.12, 0.12); blob(ctx, 0.85, -0.48, 0.11, 0.11);
  },
  gem(ctx, c, m) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(-0.8, -0.35); ctx.lineTo(-0.35, -0.8); ctx.lineTo(0.35, -0.8);
    ctx.lineTo(0.8, -0.35); ctx.lineTo(0, 0.85); ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(c, 55);
    tri(ctx, -0.8, -0.35, 0.8, -0.35, 0, 0.85);
    ctx.fillStyle = '#ffffffaa';
    tri(ctx, -0.35, -0.8, 0.05, -0.8, -0.15, -0.35);
    ctx.strokeStyle = shade(c, -45); ctx.lineWidth = 0.05;
    ctx.beginPath(); ctx.moveTo(-0.8, -0.35); ctx.lineTo(0.8, -0.35); ctx.stroke();
    ctx.fillStyle = '#fff8ea';
    for (let i = 0; i < m; i++) blob(ctx, -0.3 + i * 0.2, 0.05 + (i % 2) * 0.22, 0.055, 0.055);
  },
  mushroom(ctx, c, m) {
    ctx.fillStyle = '#f0e2c4'; rr(ctx, -0.3, -0.05, 0.6, 0.85, 0.18); ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(0, 0.02, 0.92, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(c, -35); ctx.fillRect(-0.92, -0.02, 1.84, 0.12);
    ctx.fillStyle = '#fff8ea';
    const spots = [[-0.55, -0.4], [-0.1, -0.68], [0.42, -0.45], [0.15, -0.22], [-0.32, -0.15]];
    for (let i = 0; i < m; i++) blob(ctx, spots[i][0], spots[i][1], 0.13, 0.1);
  },
  candle(ctx, c, m) {
    ctx.fillStyle = c; rr(ctx, -0.34, -0.25, 0.68, 1.1, 0.1); ctx.fill();
    ctx.fillStyle = shade(c, 45);
    for (let i = 0; i < m; i++) blob(ctx, -0.34 + (i % 3) * 0.3, -0.18 + Math.floor(i / 3) * 0.3, 0.09, 0.2);
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(-0.55, 0.82, 1.1, 0.14);
    ctx.fillStyle = '#ff9a3d'; blob(ctx, 0, -0.62, 0.17, 0.34);
    ctx.fillStyle = '#ffe9a8'; blob(ctx, 0, -0.55, 0.09, 0.2);
  },
  drum(ctx, c, m) {
    ctx.fillStyle = c; rr(ctx, -0.8, -0.45, 1.6, 1.05, 0.14); ctx.fill();
    ctx.fillStyle = '#f6ecd9'; blob(ctx, 0, -0.45, 0.8, 0.24);
    ctx.strokeStyle = shade(c, -45); ctx.lineWidth = 0.07;
    for (let i = 0; i < m + 1; i++) {
      const x = -0.68 + i * (1.36 / m);
      ctx.beginPath(); ctx.moveTo(x, -0.38); ctx.lineTo(x + 0.18, 0.55); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 0.18, -0.38); ctx.lineTo(x, 0.55); ctx.stroke();
    }
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 0.09; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-0.95, -1.0); ctx.lineTo(-0.3, -0.55); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0.95, -1.0); ctx.lineTo(0.35, -0.55); ctx.stroke();
    ctx.fillStyle = '#e8a33d';
    blob(ctx, -0.95, -1.0, 0.11, 0.11); blob(ctx, 0.95, -1.0, 0.11, 0.11);
  },
  bell(ctx, c, m) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(-0.68, 0.5); ctx.quadraticCurveTo(-0.62, -0.55, 0, -0.68);
    ctx.quadraticCurveTo(0.62, -0.55, 0.68, 0.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(c, -40); ctx.fillRect(-0.78, 0.42, 1.56, 0.2);
    blob(ctx, 0, 0.78, 0.18, 0.18);
    ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 0.12;
    ctx.beginPath(); ctx.arc(0, -0.78, 0.18, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#fff8ea';
    for (let i = 0; i < m; i++) blob(ctx, -0.4 + i * 0.27, 0.12, 0.07, 0.07);
  },
  anchor(ctx, c, m) {
    ctx.strokeStyle = c; ctx.lineWidth = 0.17; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -0.72, 0.24, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -0.48); ctx.lineTo(0, 0.78); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.5, -0.25); ctx.lineTo(0.5, -0.25); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0.05, 0.78, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    ctx.fillStyle = c;
    tri(ctx, -0.82, 0.28, -0.45, 0.05, -0.6, 0.55);
    tri(ctx, 0.82, 0.28, 0.45, 0.05, 0.6, 0.55);
    ctx.fillStyle = '#fff8ea';
    for (let i = 0; i < m; i++) blob(ctx, 0, -0.05 + i * 0.24, 0.06, 0.06);
  },
  snail(ctx, c, m) {
    ctx.fillStyle = shade(c, 35);
    blob(ctx, 0.12, 0.55, 0.85, 0.3);
    blob(ctx, 0.82, 0.28, 0.26, 0.34);
    ctx.strokeStyle = shade(c, 35); ctx.lineWidth = 0.09; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0.74, 0.0); ctx.lineTo(0.6, -0.45); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0.92, 0.0); ctx.lineTo(1.0, -0.45); ctx.stroke();
    ctx.fillStyle = '#1d1830';
    blob(ctx, 0.6, -0.5, 0.09, 0.09); blob(ctx, 1.0, -0.5, 0.09, 0.09);
    ctx.fillStyle = c; blob(ctx, -0.32, 0.05, 0.62, 0.62);
    ctx.strokeStyle = shade(c, -45); ctx.lineWidth = 0.09;
    for (let i = 1; i <= m; i++) {
      ctx.beginPath(); ctx.arc(-0.32, 0.05, 0.13 * i, 0.4, Math.PI * 1.7); ctx.stroke();
    }
  },
  owl(ctx, c, m) {
    ctx.fillStyle = c; blob(ctx, 0, 0.05, 0.66, 0.82);
    tri(ctx, -0.6, -0.55, -0.5, -1.0, -0.18, -0.68);
    tri(ctx, 0.6, -0.55, 0.5, -1.0, 0.18, -0.68);
    ctx.fillStyle = shade(c, 55); blob(ctx, 0, 0.42, 0.42, 0.44);
    ctx.fillStyle = '#fff'; blob(ctx, -0.27, -0.32, 0.24, 0.24); blob(ctx, 0.27, -0.32, 0.24, 0.24);
    ctx.fillStyle = '#1d1830'; blob(ctx, -0.27, -0.32, 0.11, 0.11); blob(ctx, 0.27, -0.32, 0.11, 0.11);
    ctx.fillStyle = '#e8a33d'; tri(ctx, -0.12, -0.08, 0.12, -0.08, 0, 0.12);
    ctx.fillStyle = shade(c, -40);
    for (let i = 0; i < m; i++) blob(ctx, -0.24 + (i % 3) * 0.24, 0.34 + Math.floor(i / 3) * 0.26, 0.07, 0.07);
  },
};

const KIND_LABEL = {
  book: 'book', cup: 'cup', jar: 'jar', plant: 'plant', lamp: 'lamp',
  clock: 'clock', chair: 'chair', picture: 'picture', bottle: 'bottle',
  cat: 'cat', fish: 'fish', star: 'star', moon: 'moon', boat: 'boat',
  house: 'little house', tree: 'tree', cake: 'cake', key: 'key',
  umbrella: 'umbrella', rocket: 'rocket', flower: 'flower',
  teapot: 'teapot', guitar: 'guitar', balloon: 'balloon', owl: 'owl',
  crown: 'crown', gem: 'gem', mushroom: 'mushroom', candle: 'candle',
  drum: 'drum', bell: 'bell', anchor: 'anchor', snail: 'snail',
};
