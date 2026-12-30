'use strict';
// ---- 放送の画面を描く。文字はどれも書きかえられる（HIT に場所を残し、編集画面で押せるようにする） ----
let HIT = null;                                      // 編集中だけ配列になる。[{key,x,y,w,h,size}]
const F = () => FONTS[SHOW.font].css, A = () => COLORS[SHOW.color].a, DK = () => COLORS[SHOW.color].d, SANS = 'KkGothic';
const hit = (key, x, y, w, h, size) => { if (HIT && key) HIT.push({ key, x, y, w, h, size }); };
const val = (key, v) => { v = (v || '').trim(); return v || (HIT ? HINT[key] || '' : ''); };          // 空の文字は、編集中だけ薄く出す
const ghost = (g, v) => { g.globalAlpha *= HIT && !(v || '').trim() ? .5 : 1; };
function lines(s, m = 9) { s = s.trim(); if (s.includes('\n')) return s.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 2); if (s.length <= m * LONG) return [s]; if (SPACED) { const h = s.length / 2, k = [...s].map((c, i) => c === ' ' ? i : -1).filter(i => i > 0).sort((a, b) => Math.abs(a - h) - Math.abs(b - h))[0]; return k ? [s.slice(0, k), s.slice(k + 1)] : [s]; } const mid = s.length / 2, near = f => [...s].map((_, i) => f(s[i], s[i + 1] || '') ? i + 1 : 0).filter(i => i > s.length * .3 && i < s.length * .72).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0], cut = near(a => /[、。！？!? 　」]/.test(a)) || near((a, b) => /[ぁ-ん]/.test(a) && /[^ぁ-んー、。！？」）]/.test(b));   // 句読点か、ひらがなの後で折る
  let k = cut || Math.ceil(mid); if (!cut) while (k < s.length - 1 && /[ーぁぃぅぇぉっゃゅょァィゥェォッャュョ、。！？」）]/.test(s[k])) k++; return [s.slice(0, k).trim(), s.slice(k).trim()]; }
function fit(g, s, size, max, font) { g.font = size + 'px ' + font; const w = g.measureText(s).width; if (w > max) { size *= max / w; g.font = size + 'px ' + font; } return size; }
function word(g, s, x, y, size, o = {}) { s = raw(s);   // 1行。o：font, max, align, fill, line（ふちの色と太さの組）
  g.textAlign = o.align || 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; fit(g, s, size, o.max || W, o.font || SANS);
  for (const [c, w] of o.line || []) { g.lineWidth = w; g.strokeStyle = c; g.strokeText(s, x, y); } g.fillStyle = o.fill || '#fff'; g.fillText(s, x, y); return g.measureText(s).width;
}
const shade = (g, x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q; };
const SH = [['#000a', 10]];

// ---- 上の部品：時刻・番組名・場所。小さな「切り抜き記者」の印は、本物のニュースと間違われないよう必ず出す ----
function bug(g, c, s) {
  const k = SHOW.look, bar = k === 'kinkyu' ? 100 : 0, old = k === 'doc' || k === 'showa'; g.save();
  if (bar) { g.fillStyle = shade(g, 0, 0, W, 0, DK(), A(), DK()); g.fillRect(0, 0, W, bar); g.fillStyle = '#fff'; g.fillRect(0, bar, W, 5); }
  else { g.fillStyle = shade(g, 0, 0, 0, 230, '#0007', '#0000'); g.fillRect(0, 0, W, 230); }
  const cl = val('clock', SHOW.clock), nm = val('name', SHOW.name), y = bar ? 52 : 74; let mark = 44;
  if (cl) { g.save(); ghost(g, SHOW.clock); const w = word(g, cl, 42, y, bar ? 70 : 88, { max: 330, line: SH }); mark = 42 + w + 20; hit('clock', 32, y - 46, w + 20, 88, 80); g.restore(); }
  word(g, T('切り抜き記者'), mark, bar ? 64 : 92, 25, { line: [['#0009', 6]] });
  if (nm) { g.save(); ghost(g, SHOW.name); g.font = '38px ' + SANS; const w = Math.min(430, g.measureText(raw(nm)).width) + 44, x = W - 36 - w, h = 62;
    if (k === 'wide') { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - 5, y - h / 2 - 5, w + 10, h + 10, 36); g.fill(); g.fillStyle = A(); g.beginPath(); g.roundRect(x, y - h / 2, w, h, 31); g.fill(); }
    else if (k === 'houdou') { g.fillStyle = shade(g, x, 0, x + w, 0, A(), DK()); g.beginPath(); g.moveTo(x + 14, y - h / 2); g.lineTo(x + w, y - h / 2); g.lineTo(x + w - 14, y + h / 2); g.lineTo(x, y + h / 2); g.fill(); }
    word(g, nm, x + w / 2, y + 1, 38, { max: 430, align: 'center', line: old || bar ? [['#0008', 8]] : [] }); hit('name', x, y - 36, w, 72, 38); g.restore(); }
  if (c) { const pl = val('place', SHOW.place); if (pl) { g.save(); ghost(g, SHOW.place); const a = out((s - .35) * 4); g.globalAlpha *= a; g.translate((1 - a) * 120, 0); g.font = '36px ' + SANS; const w = Math.min(560, g.measureText(raw(pl)).width) + 58, x = W - 36 - w, y1 = bar ? 128 : 122, h = 60;
      if (!old) { g.fillStyle = '#fffffff0'; g.fillRect(x, y1, w, h); g.fillStyle = A(); g.fillRect(x, y1, 14, h); }
      word(g, pl, x + w / 2 + 7, y1 + h / 2 + 1, 36, { max: 560, align: 'center', fill: old ? '#fff' : '#141a28', line: old ? SH : [] }); hit('place', x, y1 - 4, w, h + 8, 36); g.restore(); } }
  g.restore();
}

// ---- いちばん下の文章 ----
const SUBH = 122;
function strip(g, key, text, s, s2 = 9) {             // s2：文章が替わってからの秒数。帯はそのままで、文字だけが入れかわる
  const v = val(key, text); if (!v) return; const k = SHOW.look, a = out(s * 4), y = H - SUBH + (1 - a) * SUBH; g.save();
  if (k === 'houdou') { g.fillStyle = shade(g, 0, y, 0, H, DK(), '#070b16'); g.fillRect(0, y, W, SUBH); g.fillStyle = A(); g.fillRect(0, y, W, 6); }
  if (k === 'kinkyu') { g.fillStyle = '#fff'; g.fillRect(0, y, W, SUBH); g.fillStyle = A(); g.fillRect(0, H - 10, W, 10); }
  if (k === 'wide') { g.fillStyle = A(); g.fillRect(0, y, W, SUBH); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(18, y + 14, W - 36, SUBH - 28, 16); g.fill(); }
  if (k === 'doc' || k === 'showa') { g.fillStyle = '#000c'; g.fillRect(0, y, W, SUBH); }
  const q2 = out(s2 * 4); g.beginPath(); g.rect(0, y, W, SUBH); g.clip(); g.globalAlpha *= q2; g.translate(0, (1 - q2) * 46); ghost(g, text); g.font = '48px ' + SANS; const L = v.includes('\n') || g.measureText(raw(v)).width > W - 90 ? lines(v, 20) : [v], z = L.length > 1 ? 40 : 48;
  L.forEach((q, i) => word(g, q, W / 2, y + SUBH / 2 + (i - (L.length - 1) / 2) * 48 + 2, z, { max: W - 90, align: 'center', fill: k === 'kinkyu' || k === 'wide' ? '#141a28' : '#fff' }));
  hit(key, 24, H - SUBH + 6, W - 48, SUBH - 12, z); g.restore();
}

// ---- 札と見出し ----
function head(g, c, s) {
  const k = SHOW.look, v = val('text', SHOW.text), L = v ? lines(v) : [], tg = val('tag', c.tag), row = 124, n = L.length, bh = n * row + 30, y = H - SUBH - bh, a = out(s * 3.4), b = out((s - .16) * 3.6); if (!n && !tg) return;
  g.save(); if (k === 'doc' || k === 'wide') { g.save(); g.globalAlpha *= a; g.fillStyle = shade(g, 0, y - 210, 0, H - SUBH, '#0000', k === 'doc' ? '#000c' : '#0007'); g.fillRect(0, y - 210, W, bh + 210); g.restore(); }
  if (n && k === 'houdou') { g.save(); g.beginPath(); g.rect(0, y - 12, W * a, bh + 12); g.clip(); g.fillStyle = '#0004'; g.fillRect(0, y - 12, W, 12); g.fillStyle = shade(g, 0, y, 0, y + bh, '#ffffff', '#ffffff', '#dde4ef'); g.fillRect(0, y, W, bh); g.fillStyle = shade(g, 0, y, 0, y + bh, A(), DK()); g.fillRect(0, y, 26, bh); g.restore(); }
  if (n && k === 'kinkyu') { g.save(); g.beginPath(); g.rect(0, y - 8, W * a, bh + 8); g.clip(); g.fillStyle = '#fff'; g.fillRect(0, y - 8, W, 8); g.fillStyle = shade(g, 0, y, 0, y + bh, A(), DK()); g.fillRect(0, y, W, bh); g.fillStyle = shade(g, 0, y, 0, y + bh * .5, '#fff3', '#fff0'); g.fillRect(0, y, W, bh * .5); g.restore(); }
  if (n && k === 'showa') { g.save(); g.beginPath(); g.rect(0, y - 8, W * a, bh + 8); g.clip(); g.fillStyle = '#f1f1ec'; g.fillRect(0, y - 8, W, bh + 8); g.strokeStyle = '#1a1a1a'; g.lineWidth = 6; g.strokeRect(14, y + 5, W - 28, bh - 18); g.lineWidth = 2; g.strokeRect(24, y + 15, W - 48, bh - 38); g.restore(); }
  if (n) { g.save(); g.beginPath(); g.rect(0, y - 40, W * b, bh + 60); g.clip(); ghost(g, SHOW.text);
    L.forEach((q, i) => { const Y = y + 17 + row * (i + .5), hi = i === n - 1 && n > 1 ? '#ffee3d' : '#fff';
      if (k === 'houdou') word(g, q, 58, Y, 112, { font: F(), max: W - 100, fill: '#101a33' });
      if (k === 'kinkyu') word(g, q, W / 2, Y, 116, { font: F(), max: W - 76, align: 'center', fill: hi, line: [['#1b0503', 18]] });
      if (k === 'wide') word(g, q, W / 2, Y - 4, 124, { font: F(), max: W - 90, align: 'center', fill: hi, line: [['#fff', 36], [A(), 24]] });
      if (k === 'showa') word(g, q, W / 2, Y - 3, 106, { font: F(), max: W - 120, align: 'center', fill: '#141414' });
      if (k === 'doc') word(g, q, 54, Y, 122, { font: F(), max: W - 108, line: [['#000c', 16]] }); }); g.restore(); hit('text', 34, y + 8, W - 68, bh - 14, 112); }
  if (tg) { g.save(); ghost(g, c.tag); g.globalAlpha *= a; g.font = '50px ' + SANS; const w = Math.min(520, g.measureText(raw(tg)).width) + 56, h = 76, x = k === 'kinkyu' || k === 'wide' ? (W - w) / 2 : k === 'doc' ? 54 : 0, ty = y - h - (k === 'doc' || k === 'wide' ? 8 : k === 'kinkyu' ? 8 : 0);
    g.translate(-(1 - a) * 200, 0); g.fillStyle = k === 'kinkyu' ? '#ffee3d' : k === 'houdou' ? shade(g, 0, ty, 0, ty + h, A(), DK()) : A();
    if (k === 'wide') { g.beginPath(); g.roundRect(x, ty, w, h, 38); g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(); } else g.fillRect(x, ty, w, h);
    word(g, tg, x + w / 2, ty + h / 2 + 2, 50, { max: 520, align: 'center', fill: k === 'kinkyu' ? DK() : '#fff' }); hit('tag', x, ty, w, h - 4, 50); g.restore(); }
  const cr = val('credit', SHOW.credit); if (cr) { g.save(); ghost(g, SHOW.credit); g.globalAlpha *= b; g.font = '30px ' + SANS; const w = Math.min(400, g.measureText(raw(cr)).width), Y = y - 34 - (k === 'wide' ? 16 : 0); word(g, cr, W - 36, Y, 30, { max: 400, align: 'right', line: SH }); hit('credit', W - 52 - w, Y - 28, w + 32, 56, 30); g.restore(); }
  if (k === 'houdou' && s > .5 && s < 1.3) { g.save(); g.beginPath(); g.rect(0, y, W, bh); g.clip(); const x = (s - .5) / .8 * (W + 500) - 250; g.transform(1, 0, -.35, 1, 0, 0); g.globalAlpha = .55; g.fillStyle = shade(g, x + 200, 0, x + 380, 0, '#cfe0ff00', '#cfe0ff', '#cfe0ff00'); g.fillRect(x + 200, 0, 180, H); g.restore(); }   // 帯の上を光が1回走る
  g.restore();
}
// ---- 番組ごとの、映像にかさねる物 ----
function flash(g, t) {                               // 記者会見のフラッシュ。まぶしくなりすぎないよう、小さな光を画面の上のほうに、1秒に2つほど
  if (SHOW.kind !== 'press' || t > STOP) return; g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = Math.max(0, Math.floor(t / .47) - 1); i <= t / .47; i++) { const u = (t - i * .47 - (i * 37 % 10) / 60) / .3; if (u < 0 || u > 1) continue; const x = (i * 619 % 1000) / 1000 * W, y = 120 + (i * 271 % 1000) / 1000 * 620, q = g.createRadialGradient(x, y, 0, x, y, 430), a = Math.pow(1 - u, 2); q.addColorStop(0, 'rgba(235,242,255,' + a + ')'); q.addColorStop(.1, 'rgba(235,242,255,' + .8 * a + ')'); q.addColorStop(.2, 'rgba(215,228,255,' + .42 * a + ')'); q.addColorStop(1, 'rgba(200,215,255,0)'); g.fillStyle = q; g.fillRect(x - 430, y - 430, 860, 860); } g.restore();
}
function burst(g, x, y, R, n, s, old) {              // 通販の値札。n は PROGS の prices の番号
  const v = PROGS.shop.prices[n], z = 1 + .3 * (1 - out(s * 5)); if (s < 0) return; g.save(); g.translate(x, y); g.scale(z, z); g.rotate(-.07); g.beginPath(); for (let i = 0; i < 40; i++) { const r = R * (i % 2 ? .87 : 1), a = i / 20 * Math.PI; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = '#ffe321'; g.strokeStyle = '#fff'; g.lineWidth = R * .07; g.lineJoin = 'round'; g.stroke(); g.fill();
  word(g, T(old ? 'さらに値下げ' : '特別価格'), 0, -R * .5, R * .27, { font: 'KkDela', max: R * 1.4, align: 'center', fill: '#1c2230' }); word(g, v, 0, R * .04, R * .7, { font: 'KkDela', max: R * 1.52, align: 'center', fill: '#d3121b', line: [['#fff', R * .09]] }); word(g, T('円'), 0, R * .56, R * .3, { font: 'KkDela', align: 'center', fill: '#d3121b' }); g.restore();
}
function circle(g, s) {                              // スポーツ中継の、手がきの丸。決定的な所をかこむ
  const a = clamp((s - .8) / .7, 0, 1); if (a <= 0) return; g.save(); g.beginPath(); for (let i = 0; i <= 60 * a; i++) { const q = -2.2 + i / 60 * 6.9, k = 1 + i / 60 * .07; g.lineTo(W / 2 + Math.cos(q) * 300 * k, 500 + Math.sin(q) * 235 * k); } g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#0007'; g.lineWidth = 24; g.stroke(); g.strokeStyle = '#ffee3d'; g.lineWidth = 14; g.stroke(); g.restore();
}
function finish(g, t) {                              // 画面全体の色と傷み。昭和は白黒とフィルムの傷、怪奇は暗いふち
  const k = SHOW.look; if (k !== 'showa' && k !== 'doc') return; g.save();
  if (k === 'showa') { g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; const f = Math.floor(t * 12), n = i => (Math.sin(f * 12.9898 + i * 78.233) * 43758.5453 % 1 + 1) % 1;
    g.fillStyle = 'rgba(0,0,0,' + (.02 + .05 * n(1)) + ')'; g.fillRect(0, 0, W, H); if (t < 99) { g.fillStyle = '#ffffff50'; for (let i = 0; i < 2; i++) if (n(i + 2) > .45) g.fillRect(n(i + 5) * W, 0, 1.5 + n(i + 7) * 1.5, H); g.fillStyle = '#000a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(n(i + 10) * W, n(i + 20) * H, 2 + n(i + 30) * 5, 2 + n(i + 40) * 3, n(i) * 3, 0, 7); g.fill(); } } }
  const q = g.createRadialGradient(W / 2, H * .46, H * .34, W / 2, H * .46, H * .78); q.addColorStop(0, '#0000'); q.addColorStop(1, k === 'doc' ? 'rgba(8,0,14,' + (.62 + .05 * Math.sin(t * 7.3) + .04 * Math.sin(t * 17.1)) + ')' : '#0008'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.restore();
}
function frame(g, c, s, s2) { if (SHOW.kind === 'sport') circle(g, s); bug(g, c, s); head(g, c, s); strip(g, 'sub', c.sub, s - .1, s2); if (SHOW.kind === 'shop') burst(g, W - 176, 372, 142, 0, s - .5); }

// ---- スタジオの間、机の前に残る見出し。モニターには文字をかさねない ----
const SIDE = 88;
function side(g, s) {
  const t = lines(SHOW.text, 99).join(GAP), a = out(s * 3.5), k = SHOW.look, y = H - SUBH - SIDE; if (!t || a <= 0) return; g.save(); g.beginPath(); g.rect(0, y - 8, W * a, SIDE + 8); g.clip();
  if (k === 'kinkyu') { g.fillStyle = '#fff'; g.fillRect(0, y - 5, W, 5); g.fillStyle = shade(g, 0, y, 0, y + SIDE, A(), DK()); } else { g.fillStyle = '#0004'; g.fillRect(0, y - 8, W, 8); g.fillStyle = k === 'doc' ? '#0d0710' : shade(g, 0, y, 0, y + SIDE, '#fff', '#fff', '#dde4ef'); } g.fillRect(0, y, W, SIDE);
  if (k !== 'kinkyu') { g.fillStyle = A(); g.fillRect(0, y, 26, SIDE); }
  word(g, t, W / 2 + (k === 'kinkyu' ? 0 : 13), y + SIDE / 2 + 2, 62, { font: F(), max: W - 100, align: 'center', fill: k === 'kinkyu' ? '#ffee3d' : k === 'wide' ? A() : k === 'doc' ? '#fff' : '#101a33' }); g.restore();
}

// ---- 映像の動き。ゆっくり寄るだけ。映した範囲の外は見せない ----
function motion(c, p) { const r = rect(c), z = 1 - .13 * p, w = r.w * z, h = r.h * z, [x, y] = turn(0, (h - r.h) * .2, r.a); return area(r.cx + x, r.cy + y, w, h, r.a); }

// ---- スタジオ ----
let stC = null, ACT = null, FACE = null, MON = { x: 26, y: 60, w: 971, h: 682 }, view = { x: 0, y: 0, w: 1, h: 1 };
const POOL = {};
async function studio(k) {                           // 使う時に読みこむ
  const d = STUDIOS[k]; POOL[k] = POOL[k] || Promise.all([load(d.a), load(d.b), d.c && load(d.c)]); POOL[k].then(q => { POOL[k].got = q; }, () => { delete POOL[k]; }); await POOL[k]; if (SHOW.studio === k) stand(k);
}
function stand(k) {                                  // 読みこみ済みのスタジオに切りかえる
  const d = STUDIOS[k], [a, b, c] = POOL[k].got; stA = a; stB = b; stC = c; MON = d.mon; FACE = d.face; ACT = d.act; const h = Math.min(a.height, a.width / AS); view = { x: 0, y: clamp(MON.y - 126, 0, a.height - h), w: h * AS, h };
}
const level = () => Math.round(tilt / Math.PI * 2) * Math.PI / 2;   // 写真の向き。いちばん近い90度にそろえる
const size = a => Math.abs(Math.sin(a)) > .5 ? [photo.height, photo.width] : [photo.width, photo.height];
function place() { const [w, h] = size(level()), s = Math.min(MON.w / w, MON.h / h); return { s, x: MON.x + MON.w / 2, y: MON.y + MON.h / 2 }; }   // 写真全体をモニターに収める。x y は中心
let soft = null, softNo = '';
function haze() {                                    // モニターの余った所に敷く、ぼかした写真
  const q = level(), no = photoNo + '/' + q; if (soft && softNo === no) return soft; const [w, h] = size(q), k = MON.w / MON.h, cw = Math.min(w, h * k), ch = cw / k; softNo = no; let a = document.createElement('canvas'); a.width = 160; a.height = Math.round(160 / k); let g = a.getContext('2d'); g.imageSmoothingQuality = 'high';
  paste(g, area(photo.width / 2, photo.height / 2, cw, ch, q), 0, 0, a.width, a.height);
  for (const n of [40, 14, 40, 160]) { const b = document.createElement('canvas'); b.width = n; b.height = Math.round(n / k); g = b.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, b.width, b.height); a = b; }
  g.fillStyle = '#0007'; g.fillRect(0, 0, a.width, a.height); return soft = a;
}
// cam：スタジオのどこを映すか。カメラは傾かない。傾くのは、モニターの中の写真だけ
function world(g, cam, st = [], cover, tilt = level(), dx = 0, dy = 0) {
  const k = W / cam.w; g.save(); g.scale(k, k); g.translate(-cam.x, -cam.y); g.fillStyle = '#0a0f1c'; g.fillRect(MON.x - 4, MON.y - 4, MON.w + 8, MON.h + 8);
  if (cover) { const r = rect(cover), h = Math.min(r.h, r.w * MON.h / MON.w); paste(g, area(r.cx, r.cy, r.w, h, r.a), MON.x, MON.y, MON.w, MON.h); }
  else { const p = place(); g.drawImage(haze(), MON.x - 2, MON.y - 2, MON.w + 4, MON.h + 4); g.save(); g.translate(p.x + dx, p.y + dy); g.rotate(-tilt); g.scale(p.s, p.s); g.drawImage(photo, -photo.width / 2, -photo.height / 2); g.restore(); }
  g.drawImage(stA, 0, 0); const q = FACE; for (const i of st) if (typeof i === 'number') g.drawImage(stB, i * q.w, 0, q.w, q.h, q.x, q.y, q.w, q.h); else if (stC) g.drawImage(stC, i.act * ACT.w, 0, ACT.w, ACT.h, ACT.x, ACT.y + (i.dy || 0), ACT.w, ACT.h); g.restore();
}
// アナウンサーの顔。0 無言、1 目を閉じる、2 口をあける。何もなければ真剣な顔
const wink = (s, ...at) => at.some(t => s > t && s < t + .13) ? [1] : [];
const talk = (s, end) => s < end && Math.sin(s * 23) + Math.sin(s * 14.3 + 1) > .25 ? [2] : [];

// 真相が見えてからの人物の動き。s：曲が止まってからの秒数。after：最後の一言に入ってからの秒数（まだなら負）
function punch(s, after) {
  const k = SHOW.kind, act = (i, dy) => [{ act: i, dy }];
  if (k === 'shop') return s < 0 ? wink(s, -1.2) : after > .35 ? [0, ...talk(after - .35, 1.1)] : [0, ...wink(s, 1.5, 1.78, 3.1)];
  if (k === 'sport') { const q = s - 1.1; return q < 0 ? wink(s, .5) : q < 1.8 ? [act(0), act(0), [1], act(1), act(1), [1]][Math.floor(q / .1) % 6] : wink(s, 3.4); }
  if (k === 'press') return s < 1.15 ? wink(s, .45, .8) : act(s < 1.29 ? 0 : 1);
  const r = SHOW.react; if (s < .35) return [0];
  if (r === 'pachi') return after > .35 ? [...talk(after - .35, 1.1), ...(s % .3 < .13 ? [1] : [])] : s % .3 < .14 ? [1] : [0];
  if (r === 'warai' && s > .8) return act(0, Math.sin(s * 46) * Math.max(0, Math.sin(s * 5)) * 2.4);
  if (r === 'niji' && (s > .55 && s < 1.1 || s > 1.5 && s < 3)) return act(1);
  if (r === 'kao' && s > .95) return act(2, 26 * (1 - out((s - .95) * 7)));
  return after >= 0 ? [...(after < .35 ? [0] : talk(after - .35, 1.1)), ...wink(after, .22)] : [0, ...wink(s, .9, 1.9, 2.15)];
}

function plate(g, s) {                               // アナウンサーの名前
  const v = val('anchor', SHOW.anchor); if (!v || s <= 0) return; const a = out(s * 3.5); g.save(); g.globalAlpha = a; ghost(g, SHOW.anchor); g.font = '32px ' + SANS; const w = Math.min(560, g.measureText(raw(v)).width) + 48, y = H - SUBH - (SHOW.text.trim() ? SIDE : 0) - 70; g.translate(-(1 - a) * 160, 0);
  g.fillStyle = '#fffffff2'; g.fillRect(36, y, w, 54); g.fillStyle = A(); g.fillRect(36, y, 10, 54); word(g, v, 36 + w / 2 + 6, y + 28, 32, { max: 560, align: 'center', fill: '#141a28' }); hit('anchor', 36, y - 4, w, 62, 32); g.restore();
}
function crop(g, r) { paste(g, r, 0, 0, W, H); }

// ---- 番組の進み ----
let P = [], END = 0, STOP = 0;
function plan() {
  if (TK) return tkPlan();
  const n = cuts.length, a = [['open', CFG.open]]; let t = 0;
  cuts.forEach((_, i) => a.push(['cut', i === n - 1 ? CFG.last : CFG.shot, i]));
  a.push(['zoom', CFG.zoom], ['silent', CFG.silent], ['after', CFG.after]);
  P = a.map(([k, d, i]) => { const o = { k, d, i, t }; t += d; return o; }); END = t; STOP = part('zoom').t + CFG.zoom * .62;   // 真相が見える所で、曲を止める
}
const part = k => P.find(o => o.k === k);
function endcard(g, t) {
  const list = 92, room = H - 184 - 210 - list - 50, TF = F() === 'KkGothic' ? 'KkDela' : F();
  g.fillStyle = '#efe9db'; g.fillRect(0, 0, W, H); const h0 = val('end', SHOW.end); g.save(); ghost(g, SHOW.end); word(g, h0, 54, 88, 62, { font: TF, fill: '#1c2230', max: 700 }); g.restore(); hit('end', 44, 44, 740, 88, 62); word(g, T('切り抜き記者'), W - 54, mem() ? 82 : 92, 28, { align: 'right', fill: '#5a5b60' }); if (mem()) word(g, T('★ サポーター'), W - 54, 122, 31, { align: 'right', fill: '#b06a00' }); g.fillStyle = A(); g.fillRect(54, 142, W - 108, 8);
  const lv = level(), [pw, ph] = size(lv), s = Math.min((W - 108) / pw, room / ph), w = pw * s, h = ph * s, x = (W - w) / 2, y = 184 + (room - h) / 2; paste(g, area(photo.width / 2, photo.height / 2, pw, ph, lv), x, y, w, h);
  cuts.forEach((c, i) => { const r = rect(c), [ux, uy] = turn((r.cx - photo.width / 2) * s, (r.cy - photo.height / 2) * s, -lv), f = out((t - .2 - i * .3) * 3); if (f <= 0) return;
    g.save(); g.globalAlpha = f; g.translate(x + w / 2 + ux, y + h / 2 + uy); g.rotate(r.a - lv); for (const [c, k] of [['#fff', 14], [A(), 7]]) { g.strokeStyle = c; g.lineWidth = k; g.strokeRect(-r.w * s / 2, -r.h * s / 2, r.w * s, r.h * s); } g.restore(); });
  g.save(); g.globalAlpha = out((t - .2) * 3); word(g, lines(SHOW.text || T('（見出しなし）'), 99).join(GAP), W / 2, H - 102, 62, { font: F(), fill: '#1c2230', max: W - 108, align: 'center' }); g.restore();
  word(g, 'gunhana.com/kirinuki-kisha', W / 2, H - 30, 24, { align: 'center', fill: '#77726a' });
  const p = out((t - .5) * 2.5), yy = H - 50 - list - 105; if (p > 0) { g.save(); g.globalAlpha = p; const a = shown() + '%', q = T('見せたのは、写真の'); g.font = '132px KkDela'; const aw = g.measureText(a).width; g.font = '46px ' + SANS; const bw = g.measureText(q).width, x0 = (W - aw - bw - 24) / 2; word(g, q, x0, yy + 18, 46, { fill: '#1c2230' }); word(g, a, x0 + bw + 24, yy, 132, { font: 'KkDela', fill: A() }); g.restore(); }
}
function wipe(g, t) {                                // 番組の始まりから映像へ移る時だけ、色の帯が横切る。文章が替わる時には入れない
  for (const o of [part('cut')]) { const d = (t - o.t + .15) / .36; if (d <= 0 || d >= 1) continue;
    const x = -W * 1.45 + d * W * 2.9; g.save(); g.translate(W / 2 + x, 0); g.transform(1, 0, -.25, 1, 170, 0); g.fillStyle = '#fff'; g.fillRect(-W * .86, 0, W * 1.72, H); g.fillStyle = shade(g, -W * .8, 0, W * .8, 0, DK(), A(), DK()); g.fillRect(-W * .81, 0, W * 1.62, H);
    for (const [c, w, v, al] of [[-.62, .2, .5, .3], [-.2, .34, -.35, .2], [.24, .16, .7, .34], [.58, .26, -.5, .22]]) { const X = W * (c + (d - .5) * v), q = g.createLinearGradient(X, 0, X + W * w, 0); q.addColorStop(0, '#fff0'); q.addColorStop(.96, A()); q.addColorStop(1, '#fff'); g.globalAlpha = al * 1.6; g.fillStyle = q; g.fillRect(X, 0, W * w, H); }   // 重なったガラスの板が、ちがう速さで流れる
    g.restore(); }
}
function draw(g, t) {
  if (TK) return tkDraw(g, t);
  g.imageSmoothingQuality = 'high'; if (t >= END) return endcard(g, t - END); const o = P.find(o => t < o.t + o.d); scene(g, o, t - o.t); if (!HIT) { wipe(g, t); finish(g, t); }
}
function shot(o, s) {                                // 映像は最後まで1本。ゆっくり寄りつづけ、文章ごとに場所がちがう時は、カメラがそこへ動く
  const first = part('cut').t, all = part('zoom').t - first, k = o.t + s - first, c = motion(cuts[o.i], SHOW.kind === 'sport' ? Math.floor(k * 9) / 9 / all : k / all), n = o.i ? ease(clamp(s / .9, 0, 1)) : 1; if (n === 1) return c;
  const b = motion(cuts[o.i - 1], k / all), w = b.w * Math.pow(c.w / b.w, n), f = Math.abs(c.w - b.w) < 1 ? n : (w - b.w) / (c.w - b.w); return area(b.cx + (c.cx - b.cx) * f, b.cy + (c.cy - b.cy) * f, w, w / AS, c.a);
}
function scene(g, o, s) {
  const p = s / o.d, z = cuts[cuts.length - 1];
  if (o.k === 'open') return opener(g, s);
  if (o.k === 'cut') { const c = cuts[o.i]; crop(g, shot(o, s)); flash(g, o.t + s); return frame(g, c, o.t + s - part('cut').t, o.i && c.sub !== cuts[o.i - 1].sub ? s : 9); }
  // 1つのカメラのまま、映像からスタジオまで引く。はんぱな傾きは、モニターの中の写真だけがまっすぐに戻る
  const e = o.k === 'zoom' ? p : 1, n = ease(e), r = motion(z, 1), end = level(), t = r.a + (end - r.a) * n, q = place(), aw = r.w * q.s, ah = aw / AS;
  const [ox, oy] = turn((r.cx - photo.width / 2) * q.s, (r.cy - photo.height / 2) * q.s, -r.a), x = clamp(q.x + ox, MON.x + aw / 2, Math.max(MON.x + aw / 2, MON.x + MON.w - aw / 2)), y = clamp(q.y + oy, MON.y + ah / 2, Math.max(MON.y + ah / 2, MON.y + MON.h - ah / 2));   // 映像の場所が、モニターからはみ出さないように
  const w = aw * Math.pow(view.w / aw, n), f = (w - aw) / (view.w - aw), vx = view.x + view.w / 2, vy = view.y + view.h / 2;
  world(g, { x: x + (vx - x) * f - w / 2, y: y + (vy - y) * f - w / AS / 2, w }, punch(o.t + s - STOP, o.k === 'after' ? s : -1), null, t, (x - q.x - ox) * (1 - n), (y - q.y - oy) * (1 - n));
  flash(g, o.t + s); if (e < .22) { g.save(); g.globalAlpha = 1 - e / .22; head(g, z, 9); g.restore(); }
  const on = o.k === 'zoom' ? s - CFG.zoom * .74 : 9, d = o.t + s - STOP;
  if (SHOW.kind === 'shop' && on > 0) { const i = d < 1.5 ? 0 : Math.min(4, 1 + Math.floor((d - 1.5) / .3)); burst(g, W - 196, 905, i === 4 ? 172 : 158, i, i ? d - 1.5 - (i - 1) * .3 : on, i); }
  bug(g); side(g, on); plate(g, on); if (o.k === 'zoom') strip(g, 'lead', SHOW.lead, s); if (o.k === 'after') strip(g, 'after', SHOW.after, s);
}
