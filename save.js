'use strict';
// ---- 番組を動画にする。1コマずつ描いて mp4 に詰める。できない端末では、再生しながら録る ----
const FPS = 30, RATE = 48000, HOLD = 3.2, COVER = () => part('cut').t + 1.2;   // HOLD：最後の一覧を見せておく秒数。COVER：一覧に出る1コマ目は、見出しの場面にする

// ---- mp4 の箱 ----
const u8 = (...a) => { const p = a.flat(Infinity).map(x => typeof x === 'number' ? [x] : x), n = p.reduce((s, x) => s + x.length, 0), o = new Uint8Array(n); let k = 0; for (const x of p) { o.set(x, k); k += x.length; } return o; };
const b32 = v => new Uint8Array([v >>> 24, v >>> 16, v >>> 8, v]), b16 = v => new Uint8Array([v >>> 8, v]), str = s => new Uint8Array([...s].map(c => c.charCodeAt(0))), zero = n => new Uint8Array(n);
const box = (t, ...a) => { const d = u8(...a); return u8(b32(d.length + 8), str(t), d); };
const list32 = a => { const o = new Uint8Array(a.length * 4), v = new DataView(o.buffer); a.forEach((x, i) => v.setInt32(i * 4, x)); return o; };
const MATRIX = list32([65536, 0, 0, 0, 65536, 0, 0, 0, 1073741824]);
function runs(a) { const r = []; for (const x of a) { const l = r.length; if (l && r[l - 1] === x) r[l - 2]++; else r.push(1, x); } return r; }
function track(T, id, offs, total) {                 // T：{scale, s:[{data,key,dur,cts}], groups:[数], entry, w, h}
  const len = T.s.reduce((a, x) => a + x.dur, 0), v = !!T.w, desc = u8(len > 0 ? [] : []);
  const stsc = []; T.groups.forEach((n, i) => { if (!i || n !== T.groups[i - 1]) stsc.push(i + 1, n, 1); });
  const cts = T.s.map(x => x.cts || 0), stts = runs(T.s.map(x => x.dur)), ctts = runs(cts), keys = T.s.map((x, i) => x.key ? i + 1 : 0).filter(Boolean);
  return box('trak', box('tkhd', b32(3), zero(8), b32(id), zero(4), b32(Math.round(len / T.scale * 1000)), zero(8), zero(4), b16(v ? 0 : 256), zero(2), MATRIX, b32((T.w || 0) * 65536), b32((T.h || 0) * 65536)),
    box('mdia', box('mdhd', zero(12), b32(T.scale), b32(len), b16(0x55c4), zero(2)), box('hdlr', zero(8), str(v ? 'vide' : 'soun'), zero(13)),
      box('minf', v ? box('vmhd', b32(1), zero(8)) : box('smhd', zero(8)), box('dinf', box('dref', zero(4), b32(1), box('url ', b32(1)))),
        box('stbl', box('stsd', zero(4), b32(1), T.entry), box('stts', zero(4), b32(stts.length / 2), list32(stts)), cts.some(x => x) ? box('ctts', b32(0x01000000), b32(ctts.length / 2), list32(ctts)) : desc,
          v ? box('stss', zero(4), b32(keys.length), list32(keys)) : desc, box('stsc', zero(4), b32(stsc.length / 3), list32(stsc)),
          box('stsz', zero(8), b32(T.s.length), list32(T.s.map(x => x.data.length))), box('stco', zero(4), b32(offs.length), list32(offs))))));
}
function mux(V, A) {                                 // 約1秒ずつ、絵と音を交互に置く
  const tracks = [V, A], order = [], cur = [0, 0], t = [0, 0];
  tracks.forEach(T => { T.groups = []; });
  for (let sec = 1; cur[0] < V.s.length || cur[1] < A.s.length; sec++) tracks.forEach((T, k) => { const a = cur[k]; while (cur[k] < T.s.length && t[k] < sec * T.scale) t[k] += T.s[cur[k]++].dur; if (cur[k] > a) { T.groups.push(cur[k] - a); order.push([k, a, cur[k]]); } });
  const ms = Math.round(V.s.reduce((a, x) => a + x.dur, 0) / V.scale * 1000), head = box('ftyp', str('isom'), b32(512), str('isomiso2avc1mp41'));
  const make = base => { const o = [[], []]; let p = base; for (const [k, a, b] of order) { o[k].push(p); for (let i = a; i < b; i++) p += tracks[k].s[i].data.length; }
    return [box('moov', box('mvhd', zero(12), b32(1000), b32(ms), b32(65536), b16(256), zero(10), MATRIX, zero(24), b32(3)), track(V, 1, o[0]), track(A, 2, o[1])), p - base]; };
  const [m0, size] = make(0), base = head.length + m0.length + 8, [moov] = make(base);
  return new Blob([head, moov, b32(size + 8), str('mdat'), ...order.flatMap(([k, a, b]) => tracks[k].s.slice(a, b).map(x => x.data))], { type: 'video/mp4' });
}

// ---- 音を1本にまとめる ----
const bytes = async f => { const e = window.EMBED && EMBED['assets/' + f]; if (e) return (await fetch(e)).arrayBuffer(); const r = await fetch('assets/' + f); if (!r.ok) throw Error(f); return r.arrayBuffer(); };
async function mix(len, stop, marks) {
  const c = new OfflineAudioContext(2, Math.ceil(len * RATE), RATE), put = async (f, at, vol, end, holes = []) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = await c.decodeAudioData(await bytes(f)); g.gain.value = vol; for (const [a, b] of holes) { g.gain.setValueAtTime(vol, a - .015); g.gain.linearRampToValueAtTime(0, a); g.gain.setValueAtTime(0, b); g.gain.linearRampToValueAtTime(vol, b + .03); } s.connect(g).connect(c.destination); s.start(at); if (end) { if (!holes.length) { g.gain.setValueAtTime(vol, end - .03); g.gain.linearRampToValueAtTime(0, end); } s.stop(end); } };
  await put(tuneOf() + '.mp3', 0, .55, stop, TK ? tkQuiet() : []); for (const [t, k, end] of marks) await put(k + '.mp3', t, { reg: .4, whistle: .3, press: .3 }[k] || .5, end); return c.startRendering();
}

const CODECS = ['avc1.640028', 'avc1.4d0028', 'avc1.42e028'];
async function canPack() {
  if (!window.VideoEncoder || !window.AudioEncoder) return null;
  try { const audio = { codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 2, bitrate: 160000 }; if (!(await AudioEncoder.isConfigSupported(audio)).supported) return null;
    for (const codec of CODECS) { const video = { codec, width: W, height: H, bitrate: 9e6, framerate: FPS, avc: { format: 'avc' } }; if ((await VideoEncoder.isConfigSupported(video)).supported) return { video, audio }; } } catch {} return null;
}
async function pack(conf, len, sound, live, tell) {  // 1コマずつ。待ち時間は端末の速さしだい
  let err, vd; const vs = [], as = [], raw = c => { const d = new Uint8Array(c.byteLength); c.copyTo(d); return d; };
  const ve = new VideoEncoder({ output: (c, m) => { if (m && m.decoderConfig && m.decoderConfig.description) vd = m.decoderConfig; vs.push({ data: raw(c), key: c.type === 'key', ts: c.timestamp }); }, error: e => { err = e; } });
  const ae = new AudioEncoder({ output: c => { as.push({ data: raw(c), key: true, dur: 1024 }); }, error: e => { err = e; } });
  try {
    ve.configure(conf.video); ae.configure(conf.audio);
    const L = sound.getChannelData(0), R = sound.getChannelData(1), n = sound.length;
    for (let i = 0; i < n; i += 9600) { const k = Math.min(9600, n - i), d = new Float32Array(k * 2); d.set(L.subarray(i, i + k)); d.set(R.subarray(i, i + k), k); const a = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: k, numberOfChannels: 2, timestamp: Math.round(i / RATE * 1e6), data: d }); ae.encode(a); a.close(); }
    const cv = document.createElement('canvas'), g = cv.getContext('2d', { alpha: false }), N = Math.round(len * FPS); cv.width = W; cv.height = H;
    for (let i = 0; i < N; i++) {
      if (err) throw err; if (!live()) return null;
      draw(g, i ? i / FPS : COVER()); const f = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); ve.encode(f, { keyFrame: i % 60 === 0 }); f.close(); tell((i + 1) / N * .97);
      do await new Promise(r => setTimeout(r, 0)); while (ve.encodeQueueSize > 6 && !err);
    }
    await Promise.all([ve.flush(), ae.flush()]); if (err) throw err; if (!live()) return null;
    const avcC = new Uint8Array(ArrayBuffer.isView(vd.description) ? vd.description.buffer.slice(vd.description.byteOffset, vd.description.byteOffset + vd.description.byteLength) : vd.description);
    const asc = new Uint8Array([0x11, 0x90]);   // 音の説明書き（AAC-LC・48kHz・ステレオ）。端末がくれる物は形がまちまちで（iPhone は包み紙ごと来る）、そのまま入れると音が出ない
    const es = u8(3, 23 + asc.length, 0, 2, 0, 4, 15 + asc.length, 0x40, 0x15, 0, 0, 0, b32(160000), b32(160000), 5, asc.length, asc, 6, 1, 2), first = Math.min(...vs.map(x => x.ts)), un = 3000;
    vs.forEach((x, i) => { x.dur = un; x.cts = Math.round((x.ts - first) * FPS / 1e6) * un - i * un; });
    const V = { scale: FPS * un, s: vs, w: W, h: H, entry: box('avc1', zero(6), b16(1), zero(16), b16(W), b16(H), b32(0x480000), b32(0x480000), zero(4), b16(1), zero(32), b16(24), b16(65535), box('avcC', avcC)) };
    const A = { scale: RATE, s: as, entry: box('mp4a', zero(6), b16(1), zero(8), b16(2), b16(16), zero(4), b32(RATE * 65536), box('esds', zero(4), es)) };
    return mux(V, A);
  } finally { for (const e of [ve, ae]) if (e.state !== 'closed') e.close(); }
}
const REC = window.MediaRecorder && HTMLCanvasElement.prototype.captureStream ? ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) : '';
async function record(ctx, len, sound, live, tell) { // 再生しながら録る（番組と同じ長さだけ待つ）
  if (!REC) throw Error('no recorder'); await ctx.resume();
  const cv = document.createElement('canvas'), g = cv.getContext('2d', { alpha: false }); cv.width = W; cv.height = H; draw(g, COVER());
  const d = ctx.createMediaStreamDestination(), s = ctx.createBufferSource(), hush = ctx.createGain(), st = new MediaStream([...cv.captureStream(FPS).getVideoTracks(), ...d.stream.getAudioTracks()]), got = []; s.buffer = sound; s.connect(d); hush.gain.value = 0; s.connect(hush).connect(ctx.destination);   // スピーカーにも（音量0で）つなぐ。つながないと音が動かない端末がある
  const r = new MediaRecorder(st, { mimeType: REC, videoBitsPerSecond: 9e6, audioBitsPerSecond: 160000 }); r.ondataavailable = e => { if (e.data.size) got.push(e.data); };
  return new Promise((ok, no) => { r.onerror = () => no(Error('rec')); r.onstop = () => { st.getTracks().forEach(t => t.stop()); ok(live() ? new Blob(got, { type: REC.split(';')[0] }) : null); };
    r.start(); s.start(); const t1 = ctx.currentTime; (function loop() { const t = ctx.currentTime - t1; if (!live() || t >= len) { try { s.stop(); } catch {} return r.stop(); } draw(g, t); tell(t / len); setTimeout(loop, 1000 / FPS - 6); })(); });
}

// ---- 保存の画面 ----
let job = 0, movie = null, movieKey = '';
const touch = () => matchMedia('(pointer:coarse)').matches;
async function saveMovie() {
  const me = ++job, live = () => me === job, dlg = $('save'), key = JSON.stringify([cuts, tilt, SHOW, mem()]) + photoNo, tell = p => { if (live()) { $('pct').textContent = Math.floor(p * 100) + '%'; $('meter').firstChild.style.transform = 'scaleX(' + p + ')'; } };
  dlg.showModal(); if (movie && movieKey === key) return showMovie();
  $('making').hidden = false; $('ready').hidden = true; $('sttl').textContent = '動画を作っています'; $('mnote').textContent = 'この画面のまま、お待ちください。'; tell(0);
  const ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume().catch(() => {});                                  // 録る端末では、押した時に用意しておく
  try {
    if (!TK) await opLoad(SHOW.prog);
    const len = END + HOLD, sound = await mix(len, STOP, soundMarks()), conf = await canPack(); let b = null;
    if (conf && !window.KK_REC) try { b = await pack(conf, len, sound, live, tell); } catch (e) { console.warn(e); }
    if (!live()) return; if (!b) { $('mnote').textContent = '番組と同じ長さだけ、時間がかかります。'; b = await record(ctx, len, sound, live, tell); }
    if (!live() || !b) return; tell(1); movie = new File([b], 'kirinuki-kisha.' + (b.type.includes('mp4') ? 'mp4' : 'webm'), { type: b.type }); movieKey = key; showMovie();
  } catch (e) { console.warn(e); if (live()) { $('sttl').textContent = '動画にできませんでした'; $('mnote').textContent = 'ブラウザを新しくするか、別のブラウザで試してください。'; } } finally { ctx.close(); }
}
function showMovie() {
  const v = $('ready').querySelector('video'); if (v.src) URL.revokeObjectURL(v.src); v.src = URL.createObjectURL(movie); v.muted = muted; v.play().catch(() => {});
  $('making').hidden = true; $('ready').hidden = false; $('sttl').textContent = '動画ができました'; $('knote').textContent = muted ? 'いまは音を消しています。保存する動画には、音が入っています。' : '';
  $('post').href = 'https://x.com/intent/post?text=' + encodeURIComponent(TK ? cuts.map((c, i) => (i + 1) + '. ' + lines(c.text || '……', 99).join(' ')).join('\n') + '\n\n' + SITE + '\n\n' + T('#ツッコミ大喜利 #切り抜き記者') : (SHOW.text.trim() ? '【' + cuts[0].tag + '】' + lines(SHOW.text, 99).join(' ') + '\n\n' : '') + SITE + '\n\n' + T('#切り抜き記者'));
  $('keep').lastElementChild.textContent = touch() && navigator.canShare && navigator.canShare({ files: [movie] }) ? '保存・共有する' : '保存する';
}
$('mov').onclick = saveMovie;
$('save').addEventListener('close', () => { if ($('save').open) return; job++; $('ready').querySelector('video').pause(); });
$('keep').onclick = async () => {
  if (touch() && navigator.canShare && navigator.canShare({ files: [movie] })) try { return await navigator.share({ files: [movie] }); } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(movie); a.download = movie.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); $('knote').textContent = '「ダウンロード」に保存しました。Xには、この動画を付けて投稿できます。';
};
