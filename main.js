'use strict';
const $ = id => document.getElementById(id), W = 1080, H = 1350, AS = W / H;
const load = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = window.EMBED && EMBED[s] || s; });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, out = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
let TK = false, photo, photoNo = 0, stA, stB, tilt = 0, cuts = [], muted = localStorage.kk_mute === '1', raf = 0, t0 = 0, sel = 0;   // tilt：写真の傾き（全部の場面で1つ）。cuts：場面ごとの、映す場所とことば。sel：直している場面
const mem = () => { try { return window.ghMember ? window.ghMember.level() : 0; } catch { return 0; } };   // 月額メンバーの段（0 なし、1 おやつ、2 ごはん）
const SHOW = { ...BASE, ...FIXED, text: '' }; try { const o = JSON.parse(localStorage['kk_show2' + LSX] || '{}'); for (const k in BASE) if (typeof o[k] === 'string') SHOW[k] = o[k]; } catch {}   // 番組と、番組のことばは覚えておく
if (!PROGS[SHOW.prog]) SHOW.prog = 'night'; if (!REACTS[SHOW.react]) SHOW.react = 'maji';
const words = k => ({ ...BASE, ...FIXED, ...PROGS[k] });
function dress(k) {                                  // 番組を替える。自分で書いた文字は変えず、もとからの文字だけを新しい番組の物にする
  const a = words(SHOW.prog), b = words(k), same = (x, y) => (x || '').trim() === (y || '').trim(); for (const q of ['clock', 'name', 'place', 'credit']) if (same(SHOW[q], a[q])) SHOW[q] = b[q]; if (same(SHOW.text, a.sample)) SHOW.text = b.sample;
  for (const c of cuts) { const i = a.tags.indexOf(c.tag), j = a.subs.indexOf(c.sub); if (i >= 0) c.tag = b.tags[i]; if (j >= 0) c.sub = b.subs[j % b.subs.length]; }
  for (const q of ['kind', 'look', 'color', 'font', 'studio', 'bgm', 'title', 'anchor', 'lead', 'after', 'studioLine', 'end']) SHOW[q] = b[q]; SHOW.prog = k;
}
dress(SHOW.prog);

// ---- 音 ----
const bgm = new Audio(), SE = {}; bgm.preload = 'auto';
for (const [k, v] of Object.entries({ cut: .5, tap: .35, shot: .5, reg: .4, whistle: .3, press: .3 })) { SE[k] = new Audio(); SE[k].preload = v === .3 || k === 'reg' ? 'none' : 'auto'; SE[k].src = 'assets/' + k + '.mp3'; SE[k].volume = v; }
const se = k => { if (!muted) { SE[k].currentTime = 0; SE[k].play().catch(() => {}); } };

// ---- 映す範囲（写真の画素で返す。a は傾き。傾けても、写真からはみ出さない） ----
const span = a => { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return [c + s / AS, s + c / AS]; };   // 幅1の枠を傾けた時の、外まわりの幅と高さ
const maxW = (a = 0) => { if (TK) { const [w, h] = size(Math.round(a / Math.PI * 2) * Math.PI / 2); return Math.max(w, h * AS) / photo.width; } const [x, y] = span(a); return Math.min(1 / x, photo.height / photo.width / y); }, minW = (a = 0) => Math.min(maxW(a), Math.max(TK ? .1 : CFG.minW, CFG.minPx / photo.width));
const area = (cx, cy, w, h, a) => ({ x: cx - w / 2, y: cy - h / 2, w, h, cx, cy, a }), turn = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
function rect(c = cuts[sel]) {
  const a = tilt, w = clamp(c.w, minW(a), maxW(a)) * photo.width, [x, y] = span(a).map(v => v * w / 2);
  const mid = (v, d, all) => d * 2 >= all ? all / 2 : clamp(v, d, all - d); return area(mid(c.cx * photo.width, x, photo.width), mid(c.cy * photo.height, y, photo.height), w, w / AS, a);
}
function paste(g, r, x, y, w, h) {                   // 写真の r の範囲を、x y w h に描く
  if (!r.a) return g.drawImage(photo, r.x, r.y, r.w, r.h, x, y, w, h);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x + w / 2, y + h / 2); g.scale(w / r.w, h / r.h); g.rotate(-r.a); g.translate(-r.cx, -r.cy); g.drawImage(photo, 0, 0); g.restore();
}
function shown() {                                   // 見せた広さ（%）。重なりは1回だけ数える
  const n = 500, m = new Uint8Array(n * n), sx = photo.width / n, sy = photo.height / n; let k = 0;
  for (const c of cuts) { const r = rect(c), [bw, bh] = span(r.a).map(v => v * r.w / 2), co = Math.cos(r.a), si = Math.sin(r.a);
    for (let y = Math.max(0, Math.floor((r.cy - bh) / sy)); y < Math.min(n, (r.cy + bh) / sy); y++) for (let x = Math.max(0, Math.floor((r.cx - bw) / sx)); x < Math.min(n, (r.cx + bw) / sx); x++) { const u = (x + .5) * sx - r.cx, v = (y + .5) * sy - r.cy; if (Math.abs(u * co + v * si) <= r.w / 2 && Math.abs(v * co - u * si) <= r.h / 2) m[y * n + x] = 1; } }
  for (const v of m) k += v; const p = k / n / n * 100; return p < 10 ? Math.max(.1, p).toFixed(1) : String(Math.round(p));
}

// ---- 放送 ----
let marks = [], onward = false;   // onward：文字を決定したら、つづけて再生する
const tuneOf = () => TK ? TKT.bgm : SHOW.bgm;
const song = () => { const u = 'assets/' + tuneOf() + '.mp3'; if (!bgm.src.endsWith('/' + u)) bgm.src = u; };   // 編集に入ったら、先に読んでおく
function tune() { song(); bgm.muted = false; bgm.currentTime = 0; bgm.volume = .55; }
function soundMarks() {                              // [秒, 音, 止める秒]
  if (TK) return P.filter(o => o.k === 'cut').map(o => [o.t, 'cut']).concat([[END + .15, 'shot']]);
  const c = part('cut').t, a = [[c, 'cut'], [END + .2, 'shot']];
  if (SHOW.kind === 'shop') a.push([c + .5, 'reg']); if (SHOW.kind === 'sport') a.push([.25, 'whistle']); if (SHOW.kind === 'press') for (let t = .2; t < STOP - .3; t += 6.2) a.push([t, 'press', Math.min(t + 6.2, STOP)]);
  return a.sort((x, y) => x[0] - y[0]);
}
function play() {
  if (TK) { const now = cuts[sel], k = cuts.filter(c => !c.free || c.text.trim()); if (!k.length) { go(0); hint(); $('hint').classList.remove('nudge'); void $('hint').offsetWidth; $('hint').classList.add('nudge'); return; } cuts = k; sel = Math.max(0, cuts.indexOf(now)); const i = cuts.findIndex(c => !c.text.trim() && !c.skip); if (i < 0) show(); else { go(i); write('text'); onward = true; return; } }
  else if (!SHOW.text.trim() && !SHOW.skip) return write('text');   // 空のままでいい時は、空で決定すれば進める
  if (!TK && locked(PROGS[SHOW.prog])) return offer(SHOW.prog, SHOW.react);
  plan(); $('air').className = 'on live'; $('onair').textContent = TK ? 'ツッコミ中' : '放送中'; cancelAnimationFrame(raf); t0 = performance.now();
  tune(); let wait = !TK && !opGot(SHOW.prog) && t0 + 3000; if (wait) { opLoad(SHOW.prog); bgm.muted = true; } if (!muted) bgm.play().catch(() => {});   // 冒頭の絵がまだなら、3秒までは暗いまま待つ
  marks = soundMarks(); const g = $('tv').getContext('2d'), bar = $('prog').firstChild;
  (function loop() { if (wait) { if (performance.now() < wait && !opGot(SHOW.prog)) { g.fillStyle = DK(); g.fillRect(0, 0, W, H); raf = requestAnimationFrame(loop); return; } wait = 0; t0 = performance.now(); bgm.currentTime = 0; bgm.muted = false; }
    const t = (performance.now() - t0) / 1000; draw(g, t); if (TK) { const q = tkQuiet().some(([a, b]) => t >= a && t < b); if (bgm.muted !== q) bgm.muted = q; } bar.style.transform = 'scaleX(' + Math.min(1, t / END) + ')'; while (marks.length && t >= marks[0][0]) se(marks.shift()[1]); if (t >= STOP) { bgm.pause(); SE.press.pause(); }
    if (t > END + 1.6) { $('onair').textContent = TK ? 'おしまい' : '放送終了'; $('air').className = 'on over'; return; } raf = requestAnimationFrame(loop); })();
}
document.addEventListener('visibilitychange', () => { if (!$('air').classList.contains('live')) return; if (document.hidden) { cancelAnimationFrame(raf); bgm.pause(); SE.press.pause(); } else play(); });   // ほかの画面へ行ったら止め、もどったら頭から
function stop() { cancelAnimationFrame(raf); bgm.pause(); SE.press.pause(); $('air').className = ''; }

// ---- 編集。見えている画面が、そのまま放送される ----
const cv = $('prev'), mp = $('map'), icon = n => '<svg class="i"><use href="#s-' + n + '"/></svg>';
const MAIN = ['tag', 'text', 'sub'];   // MAIN：点線で「書ける」と見せる文字。ほかの文字も、押せば書ける
let ask = 0, boxes = [], later = 0, mapNo = ''; const view1 = () => { if (!ask) ask = requestAnimationFrame(() => { ask = 0; paint(); }); };
function still(g, i) { g.imageSmoothingQuality = 'high'; if (TK) return tkStill(g, cuts[i]); crop(g, rect(cuts[i])); frame(g, cuts[i], 9); finish(g, 99); }   // その場面の、止まった1コマ
function paint() {                                   // 動かしている間に描き直す分だけ
  const g = cv.getContext('2d'); plan(); HIT = []; try { still(g, sel); } finally { boxes = HIT; HIT = null; }
  if (!$('stage').classList.contains('writing')) { g.save(); g.setLineDash([12, 10]); g.lineWidth = 3; for (const b of boxes) { if (!MAIN.includes(b.key)) continue; g.strokeStyle = '#0006'; g.lineDashOffset = 0; g.strokeRect(b.x, b.y, b.w, b.h); g.strokeStyle = '#fffc'; g.lineDashOffset = 11; g.strokeRect(b.x, b.y, b.w, b.h); } g.restore(); }
  const live = $('slots').querySelector('[aria-pressed=true] canvas'); if (live) live.getContext('2d').drawImage(cv, 0, 0, live.width, live.height); clearTimeout(later); later = setTimeout(() => { thumbs(); keepState(); }, 90);
  const r = rect(), lv = level(), [pw, ph] = size(lv), m = mp.lastChild, [x, y] = turn(r.cx - photo.width / 2, r.cy - photo.height / 2, -lv);
  if (mapNo !== photoNo + '/' + lv) { mapNo = photoNo + '/' + lv; const q = mp.firstChild; q.width = 240; q.height = Math.round(240 * ph / pw); const f = q.getContext('2d'); f.imageSmoothingQuality = 'high'; paste(f, area(photo.width / 2, photo.height / 2, pw, ph, lv), 0, 0, q.width, q.height); mp.style.width = ph > pw * 1.4 ? '56px' : ''; }
  m.style.left = 50 + x / pw * 100 + '%'; m.style.top = 50 + y / ph * 100 + '%'; m.style.transform = 'translate(-50%,-50%) rotate(' + (r.a - lv) + 'rad)'; m.style.width = r.w / pw * 100 + '%'; m.style.height = r.h / ph * 100 + '%';
  mp.classList.toggle('off', r.w / photo.width > maxW(r.a) * .72); $('fader').value = Math.log(r.w / photo.width / maxW(r.a)) / Math.log(minW(r.a) / maxW(r.a)) * 100 || 0;
}
const big = document.createElement('canvas'); big.width = W; big.height = H;
function thumb(m, i) { const g = m.getContext('2d'); still(big.getContext('2d'), i); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, m.width, m.height); }
function thumbs() { if (document.body.classList.contains('go') && !HIT) for (const m of $('slots').querySelectorAll('canvas')) if (cuts[m.i]) thumb(m, m.i); }   // 下に並ぶ小さな画面も、放送と同じ絵にそろえる
$('slots').addEventListener('mousedown', e => { if (typing && e.target.closest('button')) e.preventDefault(); });   // 先に文字を閉じると、ボタンが作り直されて押せなくなる
function go(i) { halt(); sel = i; show(); }
function show() {
  $('snd').innerHTML = icon(muted ? 'off' : 'on'); $('snd').setAttribute('aria-label', muted ? '音を出す' : '音を消す'); if (!document.body.classList.contains('go')) return;
  try { localStorage['kk_show2' + LSX] = JSON.stringify(Object.fromEntries(Object.keys(BASE).map(k => [k, SHOW[k]]))); } catch {} song(); keepState(); plan();
  const bar = $('slots'), left = bar.scrollLeft; bar.textContent = '';
  const put = (c, name, f) => { const d = document.createElement('div'), b = document.createElement('button'); b.className = c; b.setAttribute('aria-label', name); b.onclick = () => { se('tap'); $('text').blur(); f(); }; d.append(b); bar.append(d); return b; };
  cuts.forEach((_, i) => { const on = i === sel, b = put('cut', (TK ? 'ツッコミ' : '文章') + (i + 1), () => go(i)), m = document.createElement('canvas'), l = document.createElement('span'); m.width = 96; m.height = 120; m.i = i; thumb(m, i); l.textContent = (TK ? 'ツッコミ' : '文章') + (i + 1); b.append(m, l); b.setAttribute('aria-pressed', on);
    if (on && cuts.length > 1) { const x = document.createElement('button'); x.className = 'del'; x.innerHTML = icon('x'); x.setAttribute('aria-label', TK ? 'このツッコミを消す' : 'この文章を消す'); x.onclick = () => { se('tap'); $('text').blur(); halt(); cuts.splice(i, 1); go(Math.max(0, i - 1)); }; b.parentNode.append(x); } });
  if (cuts.length < CFG.max) put('add', TK ? 'ツッコミを足す' : '文章を足す', () => { if (TK) { cuts.push(tkNew()); go(cuts.length - 1); hint(); return; } const w = words(SHOW.prog); cuts.push({ ...cuts[cuts.length - 1], sub: w.subs[cuts.length % w.subs.length] }); go(cuts.length - 1); write('sub'); }).innerHTML = '<b>＋</b>' + (TK ? '追加' : '文章');
  if (!TK && SHOW.kind === 'news') { const b = put('cut face', 'バレた時の反応を選ぶ', reacts), m = document.createElement('canvas'), l = document.createElement('span'); m.width = 96; m.height = 120; portrait(m, SHOW.react); l.textContent = 'バレた時'; b.append(m, l); }
  bar.scrollLeft = left; const q = bar.querySelector('[aria-pressed=true]'); if (q) { const a = q.getBoundingClientRect(), b = bar.getBoundingClientRect(); if (a.left < b.left + 4) bar.scrollLeft -= b.left - a.left + 14; if (a.right > b.right - 12) bar.scrollLeft += a.right - b.right + 40; }
  for (const b of $('progs').children) b.setAttribute('aria-pressed', b.dataset.k === SHOW.prog); $('len').textContent = '約' + Math.round(END) + '秒'; paint();
}

// ---- 画面の文字を、その場で書きかえる ----
let typing = '', last = 'text'; const CUTKEYS = ['tag', 'sub'], home = k => CUTKEYS.includes(k) || TK ? cuts[sel] : SHOW, TWO = ['text', 'sub'];
function write(k) {
  const b = boxes.find(b => b.key === k), t = $('text'); if (!b) return; const s = cv.clientWidth / W, w = Math.min(W - 40, Math.max(b.w, k === 'clock' ? 330 : 620)), h = TK ? Math.max(290, 70 / s) : Math.max(b.h, 50 / s), x = clamp(b.x + b.w / 2 - w / 2, 20, W - 20 - w), y = clamp(b.y + b.h / 2 - h / 2, 8, H - 8 - h);
  typing = last = k; used(); t.value = home(k)[k]; t.placeholder = TK ? 'ツッコミを書く' : HINT[k]; t.maxLength = (k === 'text' ? 30 : 60) * (LANG === 'en' ? 2 : 1); t.setAttribute('aria-label', HINT[k]); Object.assign(t.style, { left: x / W * 100 + '%', top: y / H * 100 + '%', width: w / W * 100 + '%', height: h / H * 100 + '%', fontSize: Math.max(16, TK ? 74 * s : b.size * s * .86) + 'px', textAlign: !TK && k === 'text' && (SHOW.look === 'houdou' || SHOW.look === 'doc') ? 'left' : 'center' });
  const up = y * s > 60; $('tip').style.top = up ? 'calc(' + y / H * 100 + '% - 46px)' : 'calc(' + (y + h) / H * 100 + '% + 8px)'; $('stage').classList.add('writing'); paint(); t.focus({ preventScroll: false }); t.select();
}
function wrote() { onward = false; if (!typing) return; const k = typing, o = home(k); typing = ''; o[k] = $('text').value.trim(); if (k === 'tag') for (const c of cuts) c.tag = o[k]; if (k === 'text') o.skip = !o[k]; $('stage').classList.remove('writing'); show(); }
$('text').onblur = wrote; $('text').onkeydown = e => { if (e.isComposing) return; if (e.key === 'Escape' || (e.key === 'Enter' && (!TWO.includes(typing) || $('text').value.includes('\n')))) { e.preventDefault(); e.stopPropagation(); e.target.blur(); } };
$('done').onmousedown = e => e.preventDefault(); $('done').onclick = () => { const f = onward; $('text').blur(); if (f) play(); };

// ---- 寄る・動かす・回す ----
// 画面の p にあった写真の点が、q に来るように動かす。k は映す幅の倍率、d は傾き。指1本も2本もホイールも、これ1つ
function grab(p, q = p, k = 1, d = 0) {
  const c = cuts[sel], r = rect(), [x, y] = turn((p[0] - .5) * r.w, (p[1] - .5) * r.h, r.a), a = r.a + d, w = clamp(r.w / photo.width * k, minW(a), maxW(a)) * photo.width, [u, v] = turn((q[0] - .5) * w, (q[1] - .5) * w / AS, a);
  tilt = a; if (k !== 1 || d) c.w = w / photo.width; c.cx = (r.cx + x - u) / photo.width; c.cy = (r.cy + y - v) / photo.height; hold(c); if (TK) c.free = w / photo.width >= maxW(a) * .97; used(); view1();
}
const zoom = k => grab([.5, .4], [.5, .4], k), Q = Math.PI / 2, wrap = a => a - Math.round(a / 4 / Q) * 4 * Q;
let glide = 0, spin = 0, to = null;
function step(k) { se('tap'); halt(); cancelAnimationFrame(glide); let n = 9; (function f() { zoom(Math.pow(k, 1 / 9)); if (--n) glide = requestAnimationFrame(f); })(); }   // ボタンは、すっと寄る
function rotate() {                                  // 押すたび、時計回りに90度。傾いている時は、まずまっすぐに
  se('tap'); used(); cancelAnimationFrame(spin); const a = tilt, b = (Math.ceil((to ? to.b : a) / Q - .01) - 1) * Q, t1 = performance.now(); to = { b };
  (function f() { const p = Math.min(1, Math.max(0, performance.now() - t1) / 240); tilt = a + (b - a) * out(p); if (p < 1) spin = requestAnimationFrame(f); else halt(); view1(); })();
}
function halt() { if (tkGo) { const f = tkGo; tkGo = null; f(); } cancelAnimationFrame(spin); if (to) { tilt = wrap(to.b); to = null; } }   // 回っている途中なら、止まる所まで進める
const used = () => $('hint').classList.add('off');
function hold(c) { const r = rect(c); c.cx = r.cx / photo.width; c.cy = r.cy / photo.height; }
const st = $('stage'), pts = new Map(); let far = 0, duo = null, wasTyping = false;
const pos = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
const two = () => { const [p, q] = [...pts.values()], x = q[0] - p[0], y = (q[1] - p[1]) / AS; return { m: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d: Math.max(.02, Math.hypot(x, y)), a: Math.atan2(y, x) }; };
const pair = () => { duo = pts.size === 2 ? { ...two(), sum: 0, free: false, raw: tilt } : null; };
st.addEventListener('pointerdown', e => {            // 枠のふちや、全体図の上に置いた指も受ける
  if (e.target.closest('#text,#tip') || e.button || pts.size > 1 || (e.target.closest('#map') && !pts.size)) return; wasTyping = !!typing; halt(); cancelAnimationFrame(glide); st.setPointerCapture(e.pointerId); pts.set(e.pointerId, pos(e)); far = pts.size === 1 ? 0 : 1; pair(); });
st.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; const n = pos(e); pts.set(e.pointerId, n);
  if (pts.size === 2) { if (!duo) return; const t = two(), v = wrap(t.a - duo.a); let d = 0; duo.sum += v;
    if (!TK && !duo.free && Math.abs(duo.sum) > .16) duo.free = true;   // 広げるだけで傾かないよう、9度ひねるまでは回さない
    if (duo.free) { duo.raw -= v; const s = Math.round(duo.raw / Q) * Q; d = (Math.abs(duo.raw - s) < .07 ? s : duo.raw) - tilt; }   // まっすぐの近くでは、ぴたっと止まる
    grab(duo.m, t.m, duo.d / t.d, d); Object.assign(duo, t); return; }
  far += Math.hypot(n[0] - o[0], n[1] - o[1]); if (far >= .015) grab(o, n); });
const lift = e => { if (!pts.delete(e.pointerId)) return; if (duo) tilt = wrap(tilt); duo = null; };
st.addEventListener('pointerup', e => { const n = pos(e), one = pts.size === 1 && pts.has(e.pointerId), tap = one && far < .015; lift(e); if (TK && cuts[sel].free && !wasTyping && one && far < .5 && !(tap && boxes.some(b => n[0] * W > b.x && n[0] * W < b.x + b.w && n[1] * H > b.y && n[1] * H < b.y + b.h))) { used(); return tkPick(n); } if (!tap) return; const x = n[0] * W, y = n[1] * H, near = boxes.filter(b => x > b.x - 14 && x < b.x + b.w + 14 && y > b.y - 12 && y < b.y + b.h + 12).sort((a, b) => a.w * a.h - b.w * b.h)[0]; if (near) { se('tap'); write(near.key); } });
st.addEventListener('pointercancel', lift);
st.addEventListener('wheel', e => { if (e.target.closest('#text')) return; e.preventDefault(); halt(); const p = pos(e), d = e.deltaY * (e.deltaMode ? 33 : 1); grab(p, p, Math.exp(clamp(d * (e.ctrlKey ? .01 : .0018), -.35, .35))); }, { passive: false });   // 動かした分だけ寄る。トラックパッドの二本指も同じ
$('turn').onclick = rotate;
$('in').onclick = () => step(.6); $('out').onclick = () => step(1 / .6);
$('fader').oninput = e => { halt(); const r = rect(); zoom(maxW(r.a) * Math.pow(minW(r.a) / maxW(r.a), e.target.value / 100) / (r.w / photo.width)); };
const jump = e => { const b = mp.getBoundingClientRect(), c = cuts[sel], lv = level(), [w, h] = size(lv), [x, y] = turn((clamp((e.clientX - b.left) / b.width, 0, 1) - .5) * w, (clamp((e.clientY - b.top) / b.height, 0, 1) - .5) * h, lv); c.cx = .5 + x / photo.width; c.cy = .5 + y / photo.height; hold(c); view1(); };   // 小さな全体図を押すと、そこへ移る
mp.onpointerdown = e => { if (pts.size) return; mp.setPointerCapture(e.pointerId); jump(e); }; mp.onpointermove = e => { if (e.buttons && !pts.size) jump(e); };
// ---- 番組・反応を選ぶ・ことばの案 ----
const locked = o => (o.m || 0) > mem(), star = o => locked(o) ? '<i class="star">★</i>' : '';
const ready = k => (opLoad(k), Promise.all([studio(PROGS[k].studio), document.fonts.load('40px ' + FONTS[PROGS[k].font].css, '見出しABC'), document.fonts.load('40px KkDela', '円')]));
async function choose(k) { dress(k); try { await ready(k); } catch { dress('night'); await ready('night'); } if (SHOW.prog === k) show(); }
for (const [k, q] of Object.entries(PROGS)) { const b = document.createElement('button'); b.className = 'key'; b.dataset.k = k; b.onclick = () => { se('tap'); if (locked(q)) return offer(k, SHOW.react); choose(k); }; $('progs').append(b); }
function names() { for (const b of $('progs').children) { const q = PROGS[b.dataset.k]; b.innerHTML = q.n + star(q); b.setAttribute('aria-label', q.n + (locked(q) ? '（' + PLANS[q.m] + '）' : '')); } }
function guard() {                                   // 合言葉が切れた時は、無料の番組にもどす
  names(); if (locked(REACTS[SHOW.react])) SHOW.react = 'maji'; if (locked(PROGS[SHOW.prog])) choose('night'); else if (window.READY) show();
}
function as(k, react, f) {                           // その番組になったつもりで、1回だけ描く。今の番組はそのまま
  const keep = { ...SHOW }, old = cuts, a = [P, END, STOP]; if (!POOL[PROGS[k].studio] || !POOL[PROGS[k].studio].got) return; cuts = cuts.map(c => ({ ...c }));
  try { dress(k); SHOW.react = react; stand(SHOW.studio); plan(); f(); } finally { Object.assign(SHOW, keep); cuts = old; [P, END, STOP] = a; if (POOL[SHOW.studio] && POOL[SHOW.studio].got) stand(SHOW.studio); }
}
function portrait(m, react) { as(SHOW.prog, react, () => { const g = m.getContext('2d'), w = 300, k = m.width / W, s = { maji: 1, pachi: .4, warai: 1.6, niji: 2, kao: 2 }[react]; g.save(); g.scale(k, k); world(g, { x: FACE.x + FACE.w / 2 - w / 2, y: FACE.y + FACE.h / 2 - 148, w }, punch(s, -1)); finish(g, 99); g.restore(); }); }
function reacts() {
  const box = $('faces'); box.textContent = ''; for (const [k, q] of Object.entries(REACTS)) { const b = document.createElement('button'), m = document.createElement('canvas'), l = document.createElement('span'); b.className = 'key'; m.width = 150; m.height = 188; portrait(m, k); l.innerHTML = q.n + star(q); b.append(m, l); b.setAttribute('aria-pressed', k === SHOW.react); b.onclick = () => { se('tap'); $('reacts').close(); if (locked(q)) return offer(SHOW.prog, k); SHOW.react = k; show(); }; box.append(b); } $('reacts').showModal();
}
let trial = null, spot = 0;
async function offer(k, react) {                     // 鍵のついた物は、自分の写真で、バレる所だけを音なしで見せる
  const q = PROGS[k], r = REACTS[react], need = locked(q) ? q : r, me = trial = { k, react, need }; $('ottl').textContent = need.n; $('onote').textContent = need.note || 'バレた時の、アナウンサーの反応です。'; $('oplan').textContent = PLANS[need.m] + 'のおまけです。'; const g = $('peek').getContext('2d'); g.fillStyle = '#12161f'; g.fillRect(0, 0, 540, 675); $('offer').showModal(); $('offer').scrollTop = 0;
  try { await ready(k); } catch { return; } if (trial !== me) return; const t1 = performance.now(); cancelAnimationFrame(spot);
  (function loop() { if (trial !== me || !$('offer').open) return; as(k, react, () => { const a = part('zoom').t - 1.6; g.save(); g.scale(.5, .5); draw(g, a + (performance.now() - t1) / 1000 % (END - a)); g.restore(); }); spot = requestAnimationFrame(loop); })();
}
$('offer').addEventListener('close', () => { trial = null; cancelAnimationFrame(spot); });
addEventListener('gh-member', () => { const t = trial; guard(); if (t && !locked(t.need)) { $('offer').close(); SHOW.react = locked(REACTS[t.react]) ? 'maji' : t.react; choose(t.k); } });
addEventListener('DOMContentLoaded', guard); names();
$('idea').onpointerdown = e => e.preventDefault();   // 書いている途中のまま、案を開く
$('idea').onclick = () => { se('tap'); $('text').blur(); const k = last, box = $('list'); box.textContent = ''; box.className = 'sheet ' + (k === 'text' ? 'g2' : 'chips'); const q = PROGS[SHOW.prog], own = TK ? TKIDEAS : { text: q.ideas, tag: q.tags && [...q.tags, ...IDEAS.tag], sub: q.subs && [...q.subs, ...IDEAS.sub.slice(5)], clock: q.m && [q.clock, ...IDEAS.clock], name: q.m && [q.name, ...IDEAS.name], place: q.m && [q.place, ...IDEAS.place], credit: q.m && [q.credit, ...IDEAS.credit] }[k]; for (const v of [...new Set(own || IDEAS[k])]) { const b = document.createElement('button'); b.className = 'key'; b.textContent = v; b.onclick = () => { se('tap'); home(k)[k] = v; if (k === 'tag') for (const c of cuts) c.tag = v; $('ideas').close(); show(); }; box.append(b); } $('ideas').showModal(); };
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d && d.id !== 'save' || e.target.closest('[data-close]')) d.close(); });
$('snd').onclick = () => { muted = !muted; localStorage.kk_mute = muted ? '1' : '0'; if (muted) bgm.pause(); show(); };

// ---- 画像を入れる ----
// 作りかけを、この端末の中だけに覚えておく（3日で忘れる）。読みこみ直しても、つづきから始められる
const store = f => new Promise((ok, no) => { const r = indexedDB.open('kirinuki', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onerror = () => no(r.error); r.onsuccess = () => { const d = r.result, q = f(d.transaction('p', 'readwrite').objectStore('p')); q.onsuccess = () => { ok(q.result); d.close(); }; q.onerror = () => { no(q.error); d.close(); }; }; });
const forget = () => { try { localStorage.removeItem('kk_last' + LSX); } catch {} return store(o => o.clear()).catch(() => {}); };
let mark = '', chain = Promise.resolve();
function keepPhoto(c, src) {                         // c が無ければ、見本の写真（src）
  const id = mark = c ? String(Date.now()) : src; chain = chain.then(forget).then(() => c && new Promise(ok => c.toBlob(ok, 'image/jpeg', .92))).then(b => b && mark === id && store(o => o.put({ id, b }, 'photo'))).then(() => { if (mark === id && document.body.classList.contains('go')) keepState(); }).catch(() => {});
}
function keepState() { if (mark) try { localStorage['kk_last' + LSX] = JSON.stringify({ id: mark, at: Date.now(), cuts, tilt, sel, text: SHOW.text, tk: TK }); } catch {} }
async function past() {                              // 前のつづきがあれば、最初の画面にボタンを出す
  let o; try { o = JSON.parse(localStorage['kk_last' + LSX] || 'null'); if (!o || !o.cuts.length) return; if (Date.now() - o.at > 3 * 864e5) return forget(); } catch { return; }
  let img; if (String(o.id).startsWith('assets/')) try { img = await load(o.id); } catch { return; } else try { const p = await store(q => q.get('photo')); if (!p || p.id !== o.id) return; const u = URL.createObjectURL(p.b); try { img = await load(u); } finally { URL.revokeObjectURL(u); } } catch { return; }
  $('cont').hidden = false; $('cont').onclick = () => { se('tap'); mark = ''; begin(img, o.cuts, o.text, o.tk); mark = o.id; tilt = o.tilt; go(Math.min(o.sel, cuts.length - 1)); };
}
const tkNew = () => ({ cx: .5, cy: .5, w: 9, free: true, text: '', tag: '', sub: '' });
function hint() { $('hint').textContent = TK && cuts[sel].free ? '気になる所を押す' : touch() ? '1本指で動かす。2本指で拡大・回転' : '写真はつかんで動かす。文字は押して書く'; $('hint').classList.remove('off'); }
function begin(img, list, text, tk = false) { halt(); TK = tk; document.body.classList.toggle('tk', tk); $('go').firstChild.data = tk ? 'ツッコむ' : '放送する'; photo = img; photoNo++; cuts = list; if (!tk) for (const c of cuts) c.tag = cuts[0].tag; tilt = 0; SHOW.text = text; SHOW.skip = false; sel = 0; cancelAnimationFrame(demo); hint(); document.body.classList.add('go'); if (!tk) opLoad(SHOW.prog); stop(); show(); }
async function open(f) {
  if (!f || !f.type.startsWith('image/')) return; const u = URL.createObjectURL(f); let i; try { i = await load(u); } catch { alert('この画像は開けませんでした。\n別の画像を選んでください。'); return; } finally { URL.revokeObjectURL(u); }
  const k = Math.min(1, 4000 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.width * k)); c.height = Math.max(1, Math.round(i.height * k)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height);
  keepPhoto(c); if (wantTk) return begin(c, [tkNew()], '', true); begin(c, [{ cx: .5, cy: .5, w: START * Math.min(1, c.height / c.width * AS), tag: words(SHOW.prog).tags[0], sub: words(SHOW.prog).subs[0] }], '');
}
$('file').onchange = e => { open(e.target.files[0]); e.target.value = ''; };
let wantTk = false; const pick = tk => { wantTk = tk; $('file').click(); };
$('mine').onclick = () => pick(false); $('change').onclick = () => { if (TK) { se('tap'); shelf(ODAI, true); } else pick(false); };
const small = s => s.replace('.webp', '_t.webp');
let want = 0;
function shelf(list, tk) {                           // 見本の写真・お題をならべて選ぶ
  const box = $('photos'); $('ptl').textContent = tk ? 'お題をえらぶ' : '見本の写真'; box.textContent = '';
  const tile = (n, src, f) => { const b = document.createElement('button'), l = document.createElement('span'); b.className = 'key'; if (src) { const i = document.createElement('img'); i.src = window.EMBED && EMBED[small(src)] || small(src); i.alt = ''; b.append(i); } else b.insertAdjacentHTML('beforeend', '<i>' + icon('img') + '</i>'); l.textContent = n; b.append(l); b.onclick = e => { se('tap'); f(e); }; box.append(b); };
  for (const q of list) tile(q.n, q.src, async e => { const me = ++want, b = e.currentTarget; for (const o of box.children) o.classList.toggle('wait', o === b); let i; try { i = await load(q.src); } catch { b.classList.remove('wait'); alert('写真を読みこめませんでした。\nもう一度押してください。'); return; } if (me !== want || !$('shelf').open) return; $('shelf').close(); keepPhoto(null, q.src); if (tk) begin(i, [tkNew()], '', true); else begin(i, sample(q), q.text || words(SHOW.prog).sample); });
  if (tk) tile('自分の写真', '', () => { $('shelf').close(); pick(true); }); $('shelf').showModal();
}
$('try').onclick = () => { se('tap'); shelf(SAMPLES, false); }; $('tk').onclick = () => { se('tap'); shelf(ODAI, true); };
$('home').onclick = () => { se('tap'); halt(); stop(); mark = ''; TK = false; document.body.classList.remove('go', 'tk'); $('cont').hidden = true; past(); showcase(); scrollTo(0, 0); };   // 最初の画面へ。作りかけは「前のつづき」に残る
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); wantTk = TK; open(e.dataTransfer.files[0]); });
addEventListener('paste', e => { const f = [...e.clipboardData.files][0]; if (f) { e.preventDefault(); wantTk = TK; open(f); } });
$('go').onclick = () => { halt(); play(); }; $('again').onclick = play; $('back').onclick = stop; $('quit').onclick = stop; addEventListener('keydown', e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) stop(); });
let cat, demo = 0; const sample = (q = SAMPLE) => [q].map(({ cx, cy, w }) => ({ cx, cy, w, tag: words(SHOW.prog).tags[0], sub: words(SHOW.prog).subs[0] }));
function showcase() {                                // 最初の画面：見本の番組を、音なしで流し続ける
  photo = cat; cuts = sample(); SHOW.text = words(SHOW.prog).sample; plan(); const g = $('demo').getContext('2d'), a = part('cut').t, b = part('after').t, t1 = performance.now(), still = matchMedia('(prefers-reduced-motion:reduce)').matches; 
  (function loop() { if (document.body.classList.contains('go')) return; g.save(); g.scale(.5, .5); draw(g, a + (still ? 1 : (performance.now() - t1) / 1000 % (b - a))); g.restore(); if (!still) demo = requestAnimationFrame(loop); })();
}
(async () => {
  [cat] = await Promise.all([load(SAMPLE.src), studio(SHOW.studio), ...[...new Set(['KkGothic', 'KkDela', 'KkTop', F()])].map(f => document.fonts.load('40px ' + f, '見出しABC'))]);
  showcase(); $('snd').innerHTML = icon(muted ? 'off' : 'on'); window.READY = 1; names(); past();
})();
