'use strict';
// ---- ツッコミ大喜利（無料）。記者モードの逆で、まず全体を見せ、気になる所へ一気に寄って、ひとことツッコむ ----
// cuts の1つ1つが、1つのツッコミ。free：まだ場所を決めていない（写真全体を見せて、押した所へ寄る）
const TKT = { open: 1.3, first: 2.6, look: 1.1, hit: 3, bgm: 'bgm2' };
let tkSoft = null, tkNo = '';
function tkHaze() {                                  // 写真の余りに敷く、ぼかした写真
  const lv = level(), no = photoNo + '/' + lv; if (tkSoft && tkNo === no) return tkSoft; const [pw, ph] = size(lv), cw = Math.min(pw, ph * AS); let a = document.createElement('canvas'); a.width = 128; a.height = 160; paste(a.getContext('2d'), area(photo.width / 2, photo.height / 2, cw, cw / AS, lv), 0, 0, 128, 160);
  for (const n of [32, 12, 32, 128]) { const b = document.createElement('canvas'); b.width = n; b.height = n * 1.25; const g = b.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, n, n * 1.25); a = b; } const g = a.getContext('2d'); g.fillStyle = '#0008'; g.fillRect(0, 0, a.width, a.height); tkNo = no; return tkSoft = a;
}
const tkFit = () => { const [w, h] = size(level()); return Math.min(W / w, H / h); };
const tkAll = () => { const lv = level(); return area(photo.width / 2, photo.height / 2, W / tkFit(), H / tkFit(), lv); };
function tkCam(g, c, n) {                            // n：0 写真全体、1 その場所に寄りきった所
  const o = tkAll(), r = rect(c), s0 = W / o.w, s1 = W / r.w, s = s0 * Math.pow(s1 / s0, n), a = o.a + (r.a - o.a) * n, f = Math.abs(s1 / s0 - 1) < .001 ? n : (1 / s0 - 1 / s) / (1 / s0 - 1 / s1), x = o.cx + (r.cx - o.cx) * f, y = o.cy + (r.cy - o.cy) * f;
  g.drawImage(tkHaze(), 0, 0, W, H); g.save(); g.translate(W / 2, H / 2); g.rotate(-a); g.scale(s, s); g.drawImage(photo, -x, -y); g.restore();
}
function rays(g, s) {                                // ふちの集中線
  g.save(); g.translate(W / 2, H * .43); const f = Math.floor(Math.min(s, .5) * 14); for (let i = 0; i < 84; i++) { const q = Math.sin(i * 91.7 + f * 13.1) * 43758.5 % 1, a = (i + q * .6) / 84 * Math.PI * 2, w = .006 + Math.abs(q) * .016, r = 1 + Math.abs(Math.sin(i * 37.3 + f)) * .2, x = Math.cos(a), y = Math.sin(a), k = 1 / Math.max(Math.abs(x) / (W * .4), Math.abs(y) / (H * .4)) * r; g.beginPath(); g.moveTo(x * k, y * k); g.lineTo(Math.cos(a - w) * 1200, Math.sin(a - w) * 1200); g.lineTo(Math.cos(a + w) * 1200, Math.sin(a + w) * 1200); g.fillStyle = i % 3 ? '#fff' : '#141a28'; g.fill(); } g.restore();
}
function tkWord(g, c, s) {                           // 飛び出すツッコミ
  const t = (c.text || '').trim(); if (s < 0) return; if (!t) { if (!HIT || typing || c.free) return; g.fillStyle = '#10141cd9'; g.beginPath(); g.roundRect(60, H - 200, W - 120, 140, 14); g.fill(); word(g, T('ツッコミを書く'), W / 2, H - 128, 72, { font: 'KkDela', align: 'center' }); return hit('text', 60, H - 200, W - 120, 140, 120); } if (HIT && typing) return hit('text', 40, H - 372, W - 80, 300, 120); const v = t; const L = lines(v, 8), row = 150, z = 1 + 1.1 * Math.pow(1 - clamp(s / .13, 0, 1), 2), j = s < .34 ? (.34 - s) * 34 : 0, y = H - 72 - L.length * row;
  g.save(); g.globalAlpha = clamp(s * 14, 0, 1); g.fillStyle = shade(g, 0, y - 150, 0, H, '#0000', '#000a'); g.fillRect(0, y - 150, W, H - y + 150); g.translate(W / 2 + Math.sin(s * 95) * j, y + L.length * row / 2 + Math.cos(s * 83) * j); g.scale(z, z); g.rotate(-.045);
  L.forEach((q, i) => word(g, q, 0, (i - (L.length - 1) / 2) * row, 150, { font: 'KkDela', max: W - 110, align: 'center', fill: '#ffe321', line: [['#fff', 46], ['#c3201a', 32], ['#1b0503', 14]] })); g.restore(); hit('text', 40, y + 4, W - 80, L.length * row, 120);
}
const tkMark = g => word(g, T('切り抜き記者'), 40, 52, 27, { line: [['#0009', 7]] });
function tkStill(g, c) { tkCam(g, c, 1); if (!c.free) rays(g, 9); tkWord(g, c, 9); tkMark(g); }
function tkPlan() {
  let t = 0; P = []; const add = (k, d, i) => { P.push({ k, d, i, t }); t += d; }; add('open', TKT.open); cuts.forEach((_, i) => { add('look', i ? TKT.look : TKT.first, i); add('cut', TKT.hit, i); }); END = STOP = t;
}
const tkQuiet = () => P.filter(o => o.k === 'cut').map(o => [o.t, o.t + o.d]);   // ツッコむ間は、曲を止める
function tkDraw(g, t) {
  g.imageSmoothingQuality = 'high'; if (t >= END) return tkEnd(g, t - END); const o = P.find(o => t < o.t + o.d), s = t - o.t;
  if (o.k === 'open') { tkCam(g, cuts[0], 0); g.fillStyle = '#b3261e'; g.globalAlpha = 1 - clamp((s - 1.08) / .22, 0, 1); g.fillRect(0, 0, W, H); g.save(); g.translate(0, H * .07); rays(g, s); g.restore(); const z = 1 + .5 * (1 - out(s * 5)); g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.rotate(-.05); word(g, T('ツッコミ'), 0, -96, 210, { font: 'KkDela', max: 960, align: 'center', line: [['#1b0503', 34]] }); word(g, T('大喜利'), 0, 118, 210, { font: 'KkDela', max: 960, align: 'center', fill: '#ffe321', line: [['#1b0503', 34]] }); g.restore(); g.globalAlpha = 1; return tkMark(g); }
  if (o.k === 'look') { tkCam(g, cuts[Math.max(0, o.i - 1)], o.i ? 1 - ease(clamp(s / .38, 0, 1)) : 0); return tkMark(g); }
  const n = clamp(s / .17, 0, 1); tkCam(g, cuts[o.i], n * n); if (n === 1 && !cuts[o.i].free) rays(g, s - .17); tkWord(g, cuts[o.i], s - .2); tkMark(g);
}
function tkEnd(g, t) {
  const n = cuts.length, row = 92, top = 176, room = H - top - n * row - 104, lv = level(), [pw, ph] = size(lv), s = Math.min((W - 108) / pw, room / ph), w = pw * s, h = ph * s, x = (W - w) / 2, y = top + (room - h) / 2, no = (X, Y, i, R) => { g.fillStyle = '#c3201a'; g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(X, Y, R, 0, 7); g.stroke(); g.fill(); word(g, String(i + 1), X, Y + 2, R * 1.25, { font: 'KkDela', align: 'center' }); };
  g.fillStyle = '#efe9db'; g.fillRect(0, 0, W, H); word(g, T('ツッコミ大喜利'), 54, 84, 66, { font: 'KkDela', fill: '#1c2230', max: 700 }); word(g, T('切り抜き記者'), W - 54, mem() ? 74 : 86, 28, { align: 'right', fill: '#5a5b60' }); if (mem()) word(g, T('★ サポーター'), W - 54, 112, 31, { align: 'right', fill: '#b06a00' }); g.fillStyle = '#c3201a'; g.fillRect(54, 134, W - 108, 8); paste(g, area(photo.width / 2, photo.height / 2, pw, ph, lv), x, y, w, h);
  cuts.forEach((c, i) => { const a = out((t - .15 - i * .28) * 4); if (a <= 0) return; const r = rect(c), bw = Math.min(r.w * s, w - 8), bh = Math.min(r.h * s, h - 8), [ux, uy] = turn((r.cx - photo.width / 2) * s, (r.cy - photo.height / 2) * s, -lv); g.save(); g.globalAlpha = a; g.save(); g.translate(x + w / 2 + ux, y + h / 2 + uy); g.rotate(r.a - lv); for (const [q, k] of [['#fff', 13], ['#c3201a', 7]]) { g.strokeStyle = q; g.lineWidth = k; g.strokeRect(-bw / 2, -bh / 2, bw, bh); } no(-bw / 2 + 25, -bh / 2 + 25, i, 25); g.restore();
    const Y = H - 88 - (n - 1 - i) * row - row / 2 + 14; no(86, Y, i, 29); word(g, lines(c.text || '……', 99).join(' '), 138, Y + 2, 58, { font: 'KkDela', fill: '#1c2230', max: W - 192 }); g.restore(); });
  word(g, 'gunhana.com/kirinuki-kisha', W / 2, H - 32, 24, { align: 'center', fill: '#77726a' });
}
let tkGo = null;                                     // 寄っている途中なら、寄りきらせる仕事
function tkPick(n) {                                 // 全体を見ている時に押した所へ、すっと寄る
  const c = cuts[sel], a = tkAll(), [x, y] = turn((n[0] - .5) * a.w, (n[1] - .5) * a.h, a.a), from = maxW(tilt), to = from * .3, t1 = performance.now(); se('cut'); delete c.free;
  c.w = to; c.cx = clamp(.5 + x / photo.width, 0, 1); c.cy = clamp(.5 + y / photo.height, 0, 1); hold(c); const [cx, cy] = [c.cx, c.cy], set = p => { const w = from * Math.pow(to / from, p), f = (from - w) / (from - to); c.w = w; c.cx = .5 + (cx - .5) * f; c.cy = .5 + (cy - .5) * f; };
  cancelAnimationFrame(glide); tkGo = () => { cancelAnimationFrame(glide); set(1); show(); };
  (function f() { const p = clamp((performance.now() - t1) / 200, 0, 1); if (p === 1) return halt(); set(out(p)); paint(); glide = requestAnimationFrame(f); })();
}
