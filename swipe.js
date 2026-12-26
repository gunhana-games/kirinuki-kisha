'use strict';
// ---- パソコンでも、マウスでつかんで送れるようにする（指の時は、もとからの動きにまかせる）。送れる所なら、横でも縦でも効く ----
(() => {
  const SKIP = '#stage,input,textarea,select,video,[data-noswipe]'; let d = null, run = 0, block = 0;
  const can = (e, x) => { const o = getComputedStyle(e)[x ? 'overflowX' : 'overflowY'], root = e === document.scrollingElement; return (root || o === 'auto' || o === 'scroll') && (x ? e.scrollWidth - e.clientWidth : e.scrollHeight - e.clientHeight) > 1; };
  const find = (e, x) => { for (; e; e = e.parentElement) { if (can(e, x)) return e; if (e.tagName === 'DIALOG' || getComputedStyle(e).position === 'fixed') return null; } return null; };
  addEventListener('pointerdown', e => { cancelAnimationFrame(run); block = 0; d = null; if (e.pointerType !== 'mouse' || e.button || e.target.closest(SKIP)) return; d = { x: e.clientX, y: e.clientY, from: e.target, v: 0, t: e.timeStamp }; }, true);
  addEventListener('pointermove', e => {
    if (!d) return; if (!(e.buttons & 1)) { d = null; return; } const mx = e.clientX - d.x, my = e.clientY - d.y;
    if (!d.el) { if (Math.hypot(mx, my) < 7) return; d.h = Math.abs(mx) > Math.abs(my); d.el = find(d.from, d.h); if (!d.el) { d = null; return; } d.p = d.h ? 'scrollLeft' : 'scrollTop'; d.last = d.h ? d.x : d.y; document.documentElement.classList.add('swiping'); getSelection().removeAllRanges(); }
    const q = d.h ? e.clientX : e.clientY, m = d.last - q, s = Math.max(1, e.timeStamp - d.t); d.el[d.p] += m; d.v = d.v * .6 + m / s * .4; d.last = q; d.t = e.timeStamp; e.preventDefault();
  }, true);
  const end = e => { const o = d; d = null; document.documentElement.classList.remove('swiping'); if (!o || !o.el) return; block = performance.now() + 60; let v = e.timeStamp - o.t < 70 ? o.v : 0, t = performance.now(), at = o.el[o.p];   // 放した勢いで少し流れる
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; (function go() { const n = performance.now(), s = Math.min(40, n - t); t = n; at += v * s; o.el[o.p] = at; v *= Math.pow(.995, s); if (Math.abs(v) > .03) run = requestAnimationFrame(go); })(); };
  addEventListener('pointerup', end, true); addEventListener('pointercancel', end, true);
  addEventListener('click', e => { if (performance.now() < block) { e.preventDefault(); e.stopPropagation(); } block = 0; }, true);   // 送った後に、ボタンを押したことにしない
  addEventListener('dragstart', e => { if (!e.target.closest(SKIP)) e.preventDefault(); });
  addEventListener('wheel', e => { cancelAnimationFrame(run); if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY) || e.target.closest(SKIP)) return; const r = find(e.target, true); if (!r || find(e.target, false) === r) return; const a = r.scrollLeft; r.scrollLeft += e.deltaY * (e.deltaMode ? 33 : 1); if (r.scrollLeft !== a) e.preventDefault(); }, { passive: false });   // 横の並びの上では、ホイールで横に送る
})();
