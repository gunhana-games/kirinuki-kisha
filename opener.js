'use strict';
// ---- 番組の冒頭（2.8秒）。背景の絵へ飛びこみ、立体の題字が回りながら着地する。番組ごとに、動きがちがう ----
// 絵：assets/op_番組.webp（背景）と ot_番組.webp（題字。左の列が上の行、右の列が下の行。上から10コマで正面を向く）
// eye：飛びこむ先（奥の光。画面の割合）。at：上の行・下の行が着地する秒。from：どこから来るか [横, 縦, 大きさ]
const OPS = {
  night: { eye: [.47, .25], at: [.72, .92], from: [[-1500, -120, 1.9], [1500, 120, 1.9]], glow: '#ff3a24' },
  special: { eye: [.5, .27], at: [.42, .72], from: [[0, -60, 4.2], [0, 60, 4.2]], glow: '#ff1408', hit: 26 },
  morning: { eye: [.33, .2], at: [.6, .84], from: [[0, -1000, 1], [0, -1200, 1]], glow: '#ffffff', drop: 1 },
  showa: { eye: [.42, .15], at: [1.15, 1.4], from: [[0, 0, .5], [0, 0, .5]], glow: '#ffffff', fade: 1 },
  kaiki: { eye: [.5, .3], at: [1.05, 1.5], from: [[0, 50, .86], [0, 50, .86]], glow: '#7c4dff', fade: 1 },
  shop: { eye: [.5, .42], at: [.62, .86], from: [[0, 0, .05], [0, 0, .05]], glow: '#ffd24a', drop: 1 },
  sport: { eye: [.5, .4], at: [.8, .98], from: [[-1700, 90, 1.25], [-1900, 90, 1.25]], glow: '#2f8bff', hit: 14 },
  press: { eye: [.5, .12], at: [.95, 1.25], from: [[0, 90, 1.12], [0, 90, 1.12]], glow: '#9fc4ff', fade: 1 } };
const OPIMG = {}, opLoad = k => OPIMG[k] || (OPIMG[k] = Promise.all([load('assets/op_' + k + '.webp'), load('assets/' + (LSX && LANG + '/') + 'ot_' + k + '.webp')]).then(q => { OPIMG[k].got = q; for (const j in OPIMG) if (j !== k && j !== SHOW.prog && OPIMG[j].got) delete OPIMG[j]; }, () => { delete OPIMG[k]; }));
const opGot = k => OPIMG[k] && OPIMG[k].got;
const rnd = (i, s = 1) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }, add = (g, f) => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };
const ORB = {}, orbOf = c => { if (ORB[c]) return ORB[c]; const m = document.createElement('canvas'); m.width = m.height = 256; const g = m.getContext('2d'), q = g.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, c); q.addColorStop(.35, c + '78'); q.addColorStop(.7, c + '1c'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); return ORB[c] = m; };
function orb(g, x, y, r, c, a = 1) { if (a <= 0 || r <= 0) return; const v = g.globalAlpha; g.globalAlpha = v * Math.min(1, a); g.drawImage(orbOf(c), x - r, y - r, r * 2, r * 2); g.globalAlpha = v; }   // ぼんやりした光。色ごとに1回だけ描いて、使い回す
function glint(g, x, y, r, a, c = '#ffffff') {       // 強い光：まぶしい芯と、横に長くのびる筋
  if (a <= 0) return; orb(g, x, y, r, c, a * .8); orb(g, x, y, r * .3, '#ffffff', a); g.save(); g.translate(x, y); g.globalAlpha *= a; for (const [w, h] of [[r * 3.4, r * .035], [r * .03, r * 1.1]]) { g.save(); g.scale(w, h); orb(g, 0, 0, 1, c); orb(g, 0, 0, .6, '#ffffff'); g.restore(); } g.restore();
}
function beam(g, x, y, a, wide, len, c, al) { g.save(); g.translate(x, y); g.rotate(a); const q = g.createLinearGradient(0, 0, len, 0); q.addColorStop(0, c); q.addColorStop(1, c + '00'); g.globalAlpha *= al; g.fillStyle = q; for (const k of [1, .55, .25]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(len, -len * wide * k); g.lineTo(len, len * wide * k); g.fill(); } g.restore(); }
function warp(g, t, x, y, n, c, v = 1) {             // 奥の光から手前へ、筋が飛んでくる
  for (let i = 0; i < n; i++) { const a = rnd(i) * 6.283, p = (rnd(i, 2) + t * v * (.5 + rnd(i, 3))) % 1, r = 60 + p * p * 1500, l = 20 + p * p * 320, co = Math.cos(a), si = Math.sin(a); g.strokeStyle = c[i % c.length]; g.globalAlpha = p * .7; g.lineWidth = 1 + p * 5; g.beginPath(); g.moveTo(x + co * r, y + si * r); g.lineTo(x + co * (r + l), y + si * (r + l)); g.stroke(); } g.globalAlpha = 1;
}
const OPBACK = {                                     // 題字のうしろ。x y は、奥の光の今の場所
  night(g, t, x, y) {
    add(g, () => { warp(g, t, x, y, 46, ['#9fc4ff', '#ffffff', '#ff5a44'], .8); g.translate(W / 2, 760); g.scale(1, .34); for (let i = 0; i < 4; i++) { const r = (430 + i * 92) * (.4 + .6 * out(t * 1.3)), a = t * (i % 2 ? -.8 : .6) + i * 1.7; g.lineWidth = [5, 16, 3, 9][i]; g.strokeStyle = ['#7fb2ff', '#ff3a2a', '#ffffff', '#3f7dff'][i]; g.globalAlpha = [.6, .34, .5, .3][i]; g.setLineDash(i % 2 ? [r * .9, r * .5] : []); g.beginPath(); g.arc(0, 0, r, a, a + 4.6); g.stroke(); } g.setLineDash([]); });
    for (let i = 0; i < 5; i++) { const p = (t * .9 - i * .17) / .75; if (p <= 0 || p >= 1) continue; const X = i % 2 ? W * 1.5 - p * W * 2.4 : -W * .5 + p * W * 2.4; g.save(); g.translate(X, 0); g.transform(1, 0, -.42, 1, 280, 0); const w = 150 + i * 46, q = g.createLinearGradient(-w, 0, w, 0), c = i % 2 ? '#ff2a1e' : '#8fb8ff'; q.addColorStop(0, c + '08'); q.addColorStop(.9, c + '66'); q.addColorStop(1, '#ffffffcc'); g.fillStyle = q; g.fillRect(-w, 0, w * 2, H); g.restore(); }
  },
  special(g, t, x, y) {
    add(g, () => { for (const [u, v, d] of [[.07, .05, 1], [.92, .05, -1]]) for (let k = 0; k < 2; k++) { const a = t * 5.2 * d + k * Math.PI, f = Math.max(0, Math.cos(a)); beam(g, W * u, H * v, Math.PI / 2 + Math.sin(a) * 1.2 * d, .13 + f * .1, 1700, '#ff2010', .5 * f + .06); } orb(g, x, y, 420, '#ffb090', .5 + .3 * Math.sin(t * 10)); warp(g, t, x, y, 40, ['#ff3a20', '#ffc890'], 1.3); });
    const e = Math.max(0, Math.sin(t * 9)); g.fillStyle = 'rgba(255,20,0,' + .14 * e + ')'; g.fillRect(0, 0, W, H);
  },
  morning(g, t, x, y) {
    add(g, () => { for (let i = 0; i < 16; i++) beam(g, x, y, i / 16 * 6.283 + t * .16, i % 2 ? .05 : .085, 1500, '#fff0b8', .08); orb(g, x, y, 420, '#fff2c0', .3); });
    for (let i = 0; i < 16; i++) { const r = 14 + rnd(i) * 46, X = rnd(i, 2) * W + Math.sin(t * 1.5 + i) * 26, Y = H * 1.1 - ((rnd(i, 3) + t * (.1 + rnd(i, 4) * .16)) % 1) * H * 1.25; g.save(); g.globalAlpha = .55; g.lineWidth = 3; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(X, Y, r, 0, 7); g.stroke(); orb(g, X - r * .35, Y - r * .35, r * .5, '#ffffff', .9); g.restore(); }
  },
  showa(g, t, x, y) { add(g, () => { const f = .75 + .25 * rnd(Math.floor(t * 18)); beam(g, W * .3, y + 50, .5 + Math.sin(t) * .02, .5, 1700, '#d8d8d8', .22 * f); orb(g, W * .3, y + 50, 380, '#ffffff', .4 * f); for (let i = 0; i < 40; i++) orb(g, rnd(i) * W, (rnd(i, 2) * H + t * 40 * (rnd(i, 3) - .3) + H) % H, 4 + rnd(i, 4) * 7, '#ffffff', .35 * f); }); },
  kaiki(g, t, x, y) {
    add(g, () => { orb(g, x, y + 80, 300 + 260 * out(t * .6), '#7a3cff', .55); for (let i = 0; i < 8; i++) orb(g, i % 2 ? W * (.93 - i * .012) : W * (.06 + i * .012), H * (.32 + (i >> 1) * .035), 190 - i * 14, '#ff8a2a', .2 + .12 * rnd(i, Math.floor(t * 12))); });
    for (let i = 0; i < 14; i++) { const r = 300 + rnd(i) * 260, X = ((rnd(i, 2) + t * (.05 + rnd(i, 3) * .07) * (i % 2 ? 1 : -1) + 2) % 1) * (W + 700) - 350; orb(g, X, 660 + rnd(i, 4) * 700, r, i % 3 ? '#3a2550' : '#5a4a78', .34); }
  },
  shop(g, t, x, y) {
    add(g, () => { for (let i = 0; i < 6; i++) beam(g, W * (.05 + i * .18), -60, Math.PI / 2 + Math.sin(t * 2.2 + i * 1.3) * .5, .09, 1500, i % 2 ? '#ff7ac0' : '#ffe08a', .3); for (let i = 0; i < 46; i++) { const a = Math.PI * (.95 + i / 45 * 1.1), on = (i + Math.floor(t * 14)) % 4 < 2; orb(g, W / 2 + Math.cos(a) * 470, 690 + Math.sin(a) * 470, on ? 30 : 16, '#ffe9a0', on ? .9 : .3); } });
  },
  sport(g, t, x, y) {
    add(g, () => { [[.1, .1], [.9, .1], [.24, .255], [.74, .255]].forEach(([u, v], i) => { const s = t - .06 - i * .1; if (s > 0) { const f = 1 + 1.6 * Math.exp(-s * 7); glint(g, x + (W * u - W / 2) * 1.05, H * v + (y - H * .4) * .3, (i < 2 ? 330 : 190) * f, .75, '#8fc4ff'); } }); });
    add(g, () => { for (let i = 0; i < 34; i++) { const p = (rnd(i) + t * (1.2 + rnd(i, 2) * 1.6)) % 1, Y = 480 + rnd(i, 3) * 700, l = 240 + rnd(i, 4) * 640, X = -l + p * (W + l * 2), q = g.createLinearGradient(X - l, 0, X, 0); q.addColorStop(0, '#2f8bff00'); q.addColorStop(1, i % 4 ? '#4fa0ff' : '#ffffff'); g.globalAlpha = .5; g.fillStyle = q; g.fillRect(X - l, Y + (X - W / 2) * -.12, l, 2 + rnd(i, 5) * 9); } });
  },
  press(g, t, x, y) {   // 大きな光は0.4秒に1回まで（目を守る）。あいだは小さな光
    add(g, () => { for (let i = 0; i < 26; i++) { const s = t - .05 - i * .1 - rnd(i, 7) * .05; if (s < 0 || s > .34) continue; glint(g, W * (.04 + rnd(i) * .92), H * (.02 + rnd(i, 2) * .3), i % 4 ? 70 + rnd(i, 3) * 70 : 330, Math.pow(1 - s / .34, 2) * (i % 4 ? .9 : .7), '#cfe2ff'); } }); }
};
const OPOVER = {                                     // 題字の手前
  shop(g, t) { for (let i = 0; i < 64; i++) { const v = .5 + rnd(i) * .6, Y = ((rnd(i, 2) + t * v * .55) % 1) * (H + 160) - 80, X = rnd(i, 3) * W + Math.sin(t * 3 + i) * 50, c = Math.cos(t * (6 + rnd(i, 4) * 6) + i), s = 12 + rnd(i, 5) * 20; g.save(); g.translate(X, Y); g.rotate(t * 2 + i); g.scale(1, c); g.fillStyle = c > 0 ? ['#ffe27a', '#ff6ab4', '#ffffff'][i % 3] : ['#c98a1a', '#c41a70', '#d8d0d8'][i % 3]; g.fillRect(-s / 2, -s * .3, s, s * .6); g.restore(); } },
  special(g, t) { add(g, () => { for (const T of [.42, .72]) for (let i = 0; i < 30; i++) { const s = t - T; if (s < 0 || s > .8) continue; const a = rnd(i, T) * 6.283, v = 300 + rnd(i, 3) * 900, X = W / 2 + Math.cos(a) * v * out(s * 1.3), Y = (T < .5 ? 640 : 950) + Math.sin(a) * v * .5 * out(s * 1.3) + 500 * s * s; orb(g, X, Y, 14 * (1 - s / .8), '#ffb050'); } }); },
  kaiki(g, t) { for (let i = 0; i < 7; i++) orb(g, ((rnd(i, 9) + t * .09 * (i % 2 ? -1 : 1) + 1) % 1) * (W + 600) - 300, 1130 + rnd(i, 8) * 160, 330, '#2a1838', .5); add(g, () => { for (let i = 0; i < 22; i++) { const p = (rnd(i) + t * .3) % 1; orb(g, rnd(i, 2) * W + Math.sin(t * 2 + i) * 40, H - p * H * .9, 6, '#ff9a4a', (1 - p) * .9); } }); const s = t - 1.05; if (s > 0 && s < .34) { g.fillStyle = 'rgba(205,190,255,' + .5 * Math.pow(1 - s / .34, 2) + ')'; g.fillRect(0, 0, W, H); } },
  showa(g, t) {                                      // はじめの0.9秒は、映画の前振り。針が1周する
    const a = clamp((1.02 - t) / .12, 0, 1); if (!a) return; g.save(); g.globalAlpha = a; g.fillStyle = '#b9b9b5'; g.fillRect(0, 0, W, H); g.translate(W / 2 + (rnd(Math.floor(t * 20)) - .5) * 8, H / 2); const q = t / .95 * 6.283; g.fillStyle = '#8b8b88'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 1200, -Math.PI / 2, -Math.PI / 2 + q); g.fill(); g.strokeStyle = '#1a1a1a'; g.lineWidth = 5; g.beginPath(); g.moveTo(-W, 0); g.lineTo(W, 0); g.moveTo(0, -H); g.lineTo(0, H); g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(q) * 1200, -Math.cos(q) * 1200); g.stroke(); for (const r of [330, 390]) { g.strokeStyle = '#f4f4f0'; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } word(g, String(3 - Math.min(2, Math.floor(t / .32))), 0, 18, 430, { font: 'KkMincho', align: 'center', fill: '#141414' }); g.restore();
  }
};
const opBuf = document.createElement('canvas'); opBuf.width = 1080; opBuf.height = 389;
function opTitle(g, o, img, i, t) {                  // 題字の1行。i：0 上、1 下
  const s = t - (o.at[i] - .58), e = clamp(s / .58, 0, 1); if (s <= 0) return; const Y0 = [640, 958][i], cw = img.width / 2, ch = img.height / 10, land = t - o.at[i];
  const pose = v => { const k = o.fade ? out(v) : v * v * (3 - 2 * v) * .35 + out(v) * .65, [x, y, z] = o.from[i]; let j = 0; if (o.drop && land > 0) j = Math.exp(-land * 7) * Math.sin(land * 17) * (i ? 44 : 38); return [W / 2 + x * (1 - k), Y0 + y * (1 - k) - Math.abs(j), z + (1 - z) * k + (land > 0 ? land * .024 : 0)]; };
  const put = (v, al) => { const [x, y, z] = pose(v), f = Math.min(9, Math.floor(v * 9.99)); g.globalAlpha = al * (o.fade ? clamp(v * 1.5, 0, 1) : clamp(v * 5, 0, 1)); g.drawImage(img, i * cw, f * ch, cw, ch, x - 540 * z, y - 194 * z, 1080 * z, 389 * z); };
  g.save(); orb(g, W / 2, Y0, 620, '#000000', .42 * e); if (!o.fade && e < 1) for (let k = 4; k; k--) put(Math.max(0, e - k * .035), .2); put(e, 1); g.restore();
  const w = (t - o.at[1] - .28 - i * .1) / .7; if (w > 0 && w < 1) {                                  // 文字の上だけを、光が1回走る
    const b = opBuf.getContext('2d'), X = -300 + w * 1680; b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, 1080, 389); b.drawImage(img, i * cw, 9 * ch, cw, ch, 0, 0, 1080, 389); b.globalCompositeOperation = 'source-in'; b.save(); b.transform(1, 0, -.5, 1, 97, 0); const q = b.createLinearGradient(X - 80, 0, X + 80, 0); q.addColorStop(0, '#fff0'); q.addColorStop(.5, '#fffb'); q.addColorStop(1, '#fff0'); b.fillStyle = q; b.fillRect(-300, 0, 1800, 389); b.restore(); const [x, y, z] = pose(1); add(g, () => g.drawImage(opBuf, x - 540 * z, y - 194 * z, 1080 * z, 389 * z));
  }
}
function opener(g, t) {
  const k = SHOW.prog, o = OPS[k], q = opGot(k); g.fillStyle = DK(); g.fillRect(0, 0, W, H); if (!q) { opLoad(k); word(g, SHOW.title, W / 2, H / 2, 208, { font: F() === 'KkGothic' ? 'KkDela' : F(), max: 940, align: 'center' }); return word(g, T('切り抜き記者'), 44, 60, 25, { line: [['#0009', 6]] }); }
  const [bg, img] = q, z = 1.04 + .75 * Math.pow(1 - clamp(t / 1.25, 0, 1), 3) + t * .035, bh = W * bg.height / bg.width, ex = o.eye[0] * W, ey = o.eye[1] * H, cut = (bh - H) * (k === 'night' || k === 'kaiki' ? 0 : .32), shake = o.hit ? o.at.reduce((v, a) => t > a && t < a + .4 ? v + Math.exp(-(t - a) * 9) * o.hit : v, 0) : 0;
  g.save(); g.translate(Math.sin(t * 91) * shake, Math.cos(t * 77) * shake); g.save(); g.translate(ex, ey); g.scale(z, z); g.drawImage(bg, -ex, -ey - cut, W, bh); g.restore(); OPBACK[k](g, t, ex, ey - cut * z + (bh * o.eye[1] - ey) * z); 
  const hits = f => o.at.forEach((a, i) => { const s = t - a; if (!o.fade && s >= 0 && s <= .5) add(g, () => f(s / .5, i)); });
  hits((p, i) => { g.translate(W / 2, [640, 958][i]); g.scale(1, .3); g.strokeStyle = o.glow; g.globalAlpha = (1 - p) * .8; g.lineWidth = 40 * (1 - p); g.beginPath(); g.arc(0, 0, 260 + out(p) * 700, 0, 7); g.stroke(); });
  opTitle(g, o, img, 0, t); opTitle(g, o, img, 1, t);
  hits((p, i) => glint(g, W * (i ? .78 : .24), [560, 880][i], 330, Math.pow(1 - p, 2) * .9, o.glow));
  const c = out((t - o.at[1] - .16) * 3); if (c > 0) { const m = SHOW.name.trim(); if (m) { g.save(); g.globalAlpha = c; g.font = '46px ' + SANS; const w = Math.min(760, g.measureText(raw(m)).width) + 70; g.fillStyle = o.glow; g.fillRect(W / 2 - (w / 2 + 150) * c, 1194, 130 * c, 4); g.fillRect(W / 2 + (w / 2 + 20) * c, 1194, 130 * c, 4); word(g, m, W / 2, 1197, 46, { max: 760, align: 'center', line: [['#000a', 12]] }); g.restore(); } }
  g.restore(); if (OPOVER[k]) OPOVER[k](g, t);
  word(g, T('切り抜き記者'), 44, 60, 25, { line: [['#0009', 6]] });
}
