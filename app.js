// AuraLit homepage (video relighting diffusion model): hero light table, pair renderer, method figures.
(() => {
  'use strict';

  const SHOTS = window.SHOTS, PAIRS = window.PAIRS || [], T = window.T;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const FPS = 16;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // lighting-caption vocabulary of the training pairs
  const VOC = {
    colour: { cool: ['cool', '冷色'], warm: ['warm', '暖色'], neutral: ['neutral', '中性'], purple: ['purple', '紫色'], red_magenta: ['red / magenta', '红 / 品红'], mixed_coloured: ['mixed colours', '多色混合'], uncertain: ['unclear', '不确定'] },
    direction: { back: ['back light', '逆光'], diffuse: ['diffuse', '漫射'], front: ['front', '正面光'], image_left: ['from the left', '左侧光'], image_right: ['from the right', '右侧光'], mixed: ['mixed', '多方向'], top: ['top', '顶光'], uncertain: ['unclear', '不确定'] },
    hardness: { hard: ['hard', '硬光'], soft: ['soft', '柔光'], mixed: ['mixed', '软硬混合'], uncertain: ['unclear', '不确定'] },
    context: { dawn_dusk: ['dawn / dusk', '黎明 / 黄昏'], day: ['day', '白天'], indoor_artificial: ['indoor, artificial', '室内人工光'], indoor_daylight: ['indoor, daylight', '室内日光'], night: ['night', '夜晚'], uncertain: ['unclear', '不确定'] },
  };
  const ATTR = { colour: ['Colour', '色调'], direction: ['Direction', '方向'], hardness: ['Hardness', '软硬'], context: ['Time', '时段'] };
  const voc = (k, v) => { const e = VOC[k][v]; return e ? T(e[0], e[1]) : v; };

  // ---------- Pair renderer: one video holding original and relit, drawn into a canvas ----------
  // layout 'v': original on top, relit below; layout 'h': original left, relit right.
  // Left of `split` shows the original, right shows AuraLit; both halves come from the same frame.
  const pairs = new Set();
  class Pair {
    constructor(viewer, { fit = 'cover', autoplay = true } = {}) {
      this.viewer = viewer; this.canvas = $('canvas', viewer); this.ctx = this.canvas.getContext('2d');
      this.line = $('.split-line', viewer); this.tagL = $('.tag-l', viewer); this.tagR = $('.tag-r', viewer);
      this.fit = fit; this.autoplay = autoplay;
      this.split = 0; this.target = 0; this.video = null; this.imgs = null; this.ready = false;
      this.visible = false; this.dirty = true; this.w = 0; this.h = 0;
      pairs.add(this); io.observe(viewer); viewer._pair = this;
    }
    load(spec) {
      this.spec = spec; this.ready = false; this.dirty = true; this.imgs = null;
      const urls = Array.isArray(spec.poster) ? spec.poster : [spec.poster];
      let n = 0;
      const imgs = urls.map(u => { const i = new Image(); i.onload = () => { if (this.spec === spec && ++n === urls.length) { this.imgs = imgs; this.dirty = true; } }; i.src = u; return i; });
      this.dropVideo();
      if (this.autoplay && this.visible) this.ensureVideo();
    }
    ensureVideo() {
      if (this.video || !this.spec || !this.spec.video) return;
      const v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
      v.className = 'hidden-video';
      v.addEventListener('loadeddata', () => { this.ready = true; this.dirty = true; });
      v.src = this.spec.video;
      document.body.appendChild(v);
      this.video = v;
      if (this.visible) this.play();
    }
    dropVideo() {
      if (!this.video) return;
      this.video.pause(); this.video.removeAttribute('src'); this.video.load(); this.video.remove();
      this.video = null; this.ready = false;
    }
    play() { if (this.video) this.video.play().catch(() => {}); }
    pause() { if (this.video) this.video.pause(); }
    setSplit(v, instant) { this.target = Math.max(0, Math.min(1, v)); if (instant) this.split = this.target; }
    tick() {
      const r = this.canvas.getBoundingClientRect();
      const w = Math.round(r.width * DPR), h = Math.round(r.height * DPR);
      if (w !== this.w || h !== this.h) { this.canvas.width = this.w = w; this.canvas.height = this.h = h; this.dirty = true; }
      const d = this.target - this.split, moving = Math.abs(d) > 0.0005;
      this.split = moving ? this.split + d * (reduce ? 1 : 0.16) : this.target;
      const playing = this.ready && this.video && !this.video.paused;
      if (!(moving || playing || this.dirty)) return;
      this.dirty = false; this.draw();
    }
    rects() {
      if (this.ready) {
        const v = this.video, W = v.videoWidth, H = v.videoHeight;
        if (!W) return null;
        return this.spec.layout === 'h' ? [[v, 0, 0, W / 2, H], [v, W / 2, 0, W / 2, H]] : [[v, 0, 0, W, H / 2], [v, 0, H / 2, W, H / 2]];
      }
      if (!this.imgs) return null;
      if (this.imgs.length === 2) return this.imgs.map(i => [i, 0, 0, i.naturalWidth, i.naturalHeight]);
      const i = this.imgs[0];
      return [[i, 0, 0, i.naturalWidth, i.naturalHeight / 2], [i, 0, i.naturalHeight / 2, i.naturalWidth, i.naturalHeight / 2]];
    }
    draw() {
      const R = this.rects();
      if (!R || !this.w) return;
      const { ctx, w: W, h: H } = this, [o, r] = R, SW = r[3], SH = r[4];
      if (!SW || !SH) return;
      const s = this.fit === 'cover' ? Math.max(W / SW, H / SH) : Math.min(W / SW, H / SH);
      const dw = SW * s, dh = SH * s, dx = (W - dw) / 2, dy = (H - dh) / 2;
      if (this.fit !== 'cover') { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
      ctx.drawImage(r[0], r[1], r[2], r[3], r[4], dx, dy, dw, dh);
      const x = Math.round(W * this.split);
      if (x > 0) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, x, H); ctx.clip(); ctx.drawImage(o[0], o[1], o[2], o[3], o[4], dx, dy, dw, dh); ctx.restore(); }
      const p = this.split;
      if (this.line) { this.line.style.left = (p * 100) + '%'; this.line.style.opacity = p < 0.004 || p > 0.996 ? 0 : 1; }
      if (this.tagL) this.tagL.style.opacity = p > 0.12 ? 1 : 0;
      if (this.tagR) this.tagR.style.opacity = p < 0.88 ? 1 : 0;
    }
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const p = e.target._pair; if (!p) continue;
      p.visible = e.isIntersecting;
      if (p.visible) { p.dirty = true; if (p.autoplay) { p.ensureVideo(); p.play(); } } else p.pause();
    }
  }, { rootMargin: '120px' });

  // two-sided clips (original | relit side by side) drawn into separate canvases
  const duals = new Set();
  function Dual(video, cA, cB) {
    const d = { video, cA, cB, visible: false };
    d.draw = () => {
      const v = video, W = v.videoWidth, H = v.videoHeight;
      if (!W || v.readyState < 2) return;
      [[cA, 0], [cB, W / 2]].forEach(([c, sx]) => {
        const r = c.getBoundingClientRect(), w = Math.round(r.width * DPR), h = Math.round(r.height * DPR);
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
        c.getContext('2d').drawImage(v, sx, 0, W / 2, H, 0, 0, w, h);
      });
    };
    duals.add(d);
    return d;
  }

  function loop() {
    for (const p of pairs) if (p.visible) p.tick();
    for (const d of duals) if (d.visible && !d.video.paused) d.draw();
    requestAnimationFrame(loop);
  }

  function bindSplit(pair, { hover = false, onRelease } = {}) {
    const el = pair.viewer;
    let down = false;
    const at = (e) => { const r = el.getBoundingClientRect(); return (e.clientX - r.left) / r.width; };
    el.addEventListener('pointerdown', (e) => { if (e.target.closest('button,a')) return; down = true; el.setPointerCapture(e.pointerId); pair.setSplit(at(e)); pair.user = true; });
    el.addEventListener('pointermove', (e) => { if (down || (hover && e.pointerType === 'mouse')) { pair.setSplit(at(e)); pair.user = true; } });
    const up = (e) => {
      down = false;
      if (e.pointerType !== 'mouse') { clearTimeout(pair._idle); pair._idle = setTimeout(() => { pair.user = false; onRelease && onRelease(); }, 2500); }
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !down) { pair.user = false; onRelease && onRelease(); } });
  }

  const setAccent = (el, c) => el.style.setProperty('--accent', c);
  const GENL = { 'Stock footage': ['Stock footage', '图库素材'], 'Real footage': ['Real footage', '实拍素材'], 'Benchmark clip': ['Benchmark clip', '测试集片段'], 'Synthetic clip': ['Synthetic clip', '合成片段'] };
  const filmName = (s) => GENL[s.film] ? T(...GENL[s.film]) : s.film;
  const filmLabel = (s) => `${filmName(s)}${s.year ? ` (${s.year})` : ''}`;
  const isText = (s) => s.mode === 'text';
  const quote = (s) => `“${s.prompt}”`;
  const refName = (s) => s.ref === 'Synthetic lighting plate' ? T('Synthetic lighting plate', '合成光照图') : s.ref === 'Reference frame' ? T('Frame from another clip', '取自另一段视频的画面') : s.ref;

  // ---------- HERO = LIGHT TABLE ----------
  (() => {
    const list = SHOTS.filter(s => s.table);
    const hero = $('.hero');
    const pair = new Pair($('[data-viewer="hero"]'), { fit: 'cover' });
    const card = $('[data-hero-ref]'), strip = $('[data-strip]');
    let idx = -1, t0 = performance.now(), switching = false;

    const thumbs = list.map((s, i) => {
      const b = document.createElement('button');
      b.className = 'th'; b.setAttribute('role', 'option'); b.style.setProperty('--sw', s.accent);
      b.innerHTML = `<video muted loop playsinline preload="none" data-src="assets/t/${s.id}.mp4" poster=""></video>` +
        (isText(s) ? `<span class="th-cond q">${quote(s)}</span>` : `<span class="th-cond"><img alt="" src="assets/r/${s.id}.jpg"></span>`) +
        `<span class="th-name mono">${filmName(s)}</span><i class="th-bar"></i>`;
      b.addEventListener('click', () => go(i));
      strip.appendChild(b);
      return b;
    });
    // the thumbnails are the original clips; start them once the page is up
    const startThumbs = () => thumbs.forEach(b => { const v = $('video', b); if (!v.src) { v.src = v.dataset.src; } v.play().catch(() => {}); });
    if (document.readyState === 'complete') setTimeout(startThumbs, 300); else addEventListener('load', () => setTimeout(startThumbs, 300));

    function show(i) {
      idx = (i + list.length) % list.length;
      const s = list[idx];
      pair.load({ video: `assets/v/${s.id}.mp4`, layout: 'v', poster: `assets/p/${s.id}.jpg` });
      setAccent(document.documentElement, s.accent);
      card.classList.toggle('is-text', isText(s));
      if (isText(s)) $('.ref-quote', card).textContent = quote(s); else $('img', card).src = `assets/r/${s.id}.jpg`;
      $('[data-hero-label]').textContent = isText(s) ? T('Text prompt', '文字描述') : T('Light reference', '光照参考图');
      $('[data-hero-credit]').textContent = isText(s) ? T('the only condition', '只靠这一句话') : refName(s);
      $('[data-hero-id]').textContent = filmLabel(s).toUpperCase();
      thumbs.forEach((b, j) => { b.classList.toggle('on', j === idx); b.setAttribute('aria-selected', j === idx); });
      const th = thumbs[idx];
      strip.scrollTo({ left: th.offsetLeft - strip.clientWidth / 2 + th.clientWidth / 2, behavior: reduce ? 'auto' : 'smooth' });
      t0 = performance.now();
    }
    function go(i) {
      if (switching || ((i + list.length) % list.length) === idx) return;
      switching = true;
      pair.canvas.classList.add('fade'); card.classList.add('fade');
      setTimeout(() => {
        show(i);
        setTimeout(() => { pair.canvas.classList.remove('fade'); card.classList.remove('fade'); switching = false; }, 120);
      }, 450);
    }
    bindSplit(pair, { hover: true });
    show(0);
    pair.setSplit(1, true);

    addEventListener('keydown', (e) => {
      if (e.target.closest('input,textarea') || !$('[data-zoom]').hidden) return;
      const r = hero.getBoundingClientRect();
      if (r.bottom < innerHeight * 0.5) return;
      if (e.code === 'ArrowRight') { e.preventDefault(); go(idx + 1); }
      if (e.code === 'ArrowLeft') { e.preventDefault(); go(idx - 1); }
    });

    const tc = $('[data-hero-tc]'), DWELL = 9000;
    function frame(now) {
      if (!pair.user && !reduce) pair.setSplit(0.5 + 0.4 * Math.sin((now - t0) / 1500 + Math.PI / 2));
      if (pair.ready) {
        const f = Math.floor(pair.video.currentTime * FPS);
        tc.textContent = `TC 00:00:${String(Math.floor(f / FPS)).padStart(2, '0')}:${String(f % FPS).padStart(2, '0')}`;
      }
      const th = thumbs[idx];
      if (th) th.style.setProperty('--p', Math.min(1, (now - t0) / DWELL));
      if (!switching && !pair.user && pair.visible && now - t0 > DWELL) go(idx + 1);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();

  // ---------- Counters ----------
  function countUp(root) {
    $$('[data-count]', root).forEach((el, i) => {
      if (el._done) return; el._done = true;
      const to = +el.dataset.count, dur = reduce ? 0 : 1400 + i * 250, t0 = performance.now();
      const step = (now) => {
        const k = dur ? Math.min(1, (now - t0) / dur) : 1;
        el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString('en-US');
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  const once = (el, fn, opt = { threshold: 0.25 }) => {
    const o = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { o.disconnect(); fn(); } }, opt);
    o.observe(el);
  };
  // video that plays only while on screen
  const vis = new IntersectionObserver((es) => {
    for (const e of es) {
      const v = e.target;
      if (e.isIntersecting) { if (!v.getAttribute('src')) v.src = v.dataset.src; v.play().catch(() => {}); if (v._dual) v._dual.visible = true; }
      else { v.pause(); if (v._dual) v._dual.visible = false; }
    }
  }, { rootMargin: '200px' });

  // caption table of one pair (original side vs relit side), differences highlighted
  function capTable(p) {
    return '<dl class="capt mono">' + Object.keys(ATTR).map(k => {
      const a = p.c.o[k], b = p.c.r[k], diff = a !== b;
      return `<div class="${diff ? 'diff' : ''}"><dt>${T(ATTR[k][0], ATTR[k][1])}</dt><dd>${voc(k, a)}</dd><dd>${voc(k, b)}</dd></div>`;
    }).join('') + '</dl>';
  }

  // ---------- STEP 1: the wall of training pairs ----------
  const zoom = (() => {
    const box = $('[data-zoom]'), card = $('[data-zoom-card]'), info = $('[data-zoom-info]');
    const pair = new Pair($('[data-viewer="zoom"]'), { fit: 'contain' });
    bindSplit(pair);
    let from = null, k = -1, list = [], t0 = 0;
    function fill(i) {
      k = (i + list.length) % list.length;
      const p = list[k];
      pair.load({ video: p.v === false ? null : `assets/dp/${p.t}.mp4`, layout: 'h', poster: [`assets/dp/${p.t}_o.jpg`, `assets/dp/${p.t}_r.jpg`] });
      pair.setSplit(0.5, true); pair.user = false; t0 = performance.now();
      info.innerHTML = `<div class="zi-refs"><figure><img alt="" src="assets/dp/${p.t}_io.jpg"><figcaption class="mono">${T('Reference · real side', '参考图 · 真实一侧')} <i>I<sub>s</sub></i></figcaption></figure>` +
        `<figure class="on"><img alt="" src="assets/dp/${p.t}_ir.jpg"><figcaption class="mono">${T('Reference · relit side', '参考图 · 重光照一侧')} <i>I<sub>t</sub></i></figcaption></figure></div>` +
        `<div class="zi-cap"><p class="mono zi-h"><span></span><span>${T('Real', '真实')}</span><span>${T('Relit', '重光照')}</span></p>${capTable(p)}` +
        `<p class="zi-note">${T('One training pair: the real clip and its relit twin, each with its own reference image and lighting description. Drag across the video to compare.', '一对训练数据：一段真实视频和它换光后的版本，两侧各带一张参考图和一段光照描述。左右拖动可对比。')}</p>` +
        `<div class="zi-nav mono"><button data-zp>←</button><button data-zn>→</button></div></div>`;
      $('[data-zp]', info).onclick = () => fill(k - 1);
      $('[data-zn]', info).onclick = () => fill(k + 1);
    }
    function map(el) {
      const v = pair.viewer.getBoundingClientRect(), r = el.getBoundingClientRect(), c = card.getBoundingClientRect();
      card.style.transformOrigin = `${v.left - c.left}px ${v.top - c.top}px`;
      return `translate(${r.left - v.left}px, ${r.top - v.top}px) scale(${r.width / v.width})`;
    }
    function open(el, items, i) {
      list = items; from = el; fill(i);
      box.hidden = false; box.classList.remove('open');
      card.style.transition = 'none'; card.style.transform = '';
      const tr = map(el);
      card.style.transform = tr;
      void card.offsetWidth;
      card.style.transition = ''; box.classList.add('open'); card.style.transform = '';
      document.documentElement.classList.add('noscroll');
    }
    function close() {
      if (box.hidden) return;
      const el = from && from.isConnected && from.getBoundingClientRect().height ? from : null;
      box.classList.remove('open');
      card.style.transform = el ? map(el) : 'scale(.92)';
      const done = () => { box.hidden = true; card.style.transform = ''; pair.dropVideo(); document.documentElement.classList.remove('noscroll'); };
      setTimeout(done, reduce ? 0 : 420);
    }
    $$('[data-zoom-close]', box).forEach(b => b.addEventListener('click', close));
    addEventListener('keydown', (e) => {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') fill(k + 1);
      if (e.key === 'ArrowLeft') fill(k - 1);
    });
    (function sweep(now) {
      if (!box.hidden && !pair.user && !reduce) pair.setSplit(0.5 + 0.38 * Math.sin((now - t0) / 1700));
      requestAnimationFrame(sweep);
    })(0);
    return { open };
  })();

  (() => {
    const wall = $('[data-wall]');
    // boards: groups of training pairs (p.g). One board holds for a while, its tiles drift apart, the next board assembles.
    const boards = [];
    PAIRS.forEach(p => { const g = p.g || 0; (boards[g] = boards[g] || []).push(p); });
    for (let i = boards.length - 1; i >= 0; i--) if (!boards[i]) boards.splice(i, 1);
    let bi = 0, items = [], tiles = [], seed0 = 11;
    const scatter = (b) => {
      const ang = rnd(0, Math.PI * 2), dist = rnd(70, 130);
      b.style.setProperty('--fx', `${(Math.cos(ang) * dist).toFixed(1)}vw`);
      b.style.setProperty('--fy', `${(Math.sin(ang) * dist).toFixed(1)}vh`);
      b.style.setProperty('--fr', `${rnd(-70, 70).toFixed(0)}deg`);
      b.style.setProperty('--fd', `${rnd(0, 450).toFixed(0)}ms`);
    };
    function build(list) {
      wall.textContent = ''; items = list;
      tiles = items.map((p, i) => {
        const b = document.createElement('button');
        b.className = 'wt' + (p.b ? ' big' : '');
        b.setAttribute('aria-label', T('Open training pair', '打开这对训练数据'));
        scatter(b);
        b.innerHTML = `<img class="o" alt="" src="assets/dp/${p.t}_o.jpg"><img class="r" alt="" src="assets/dp/${p.t}_r.jpg">`;
        b.addEventListener('click', () => zoom.open(b, items, i));
        wall.appendChild(b);
        return b;
      });
      layout();
    }

    // pick the column count so the matrix fills about one screen, and drop tiles so the last row is full
    function layout() {
      const W = wall.clientWidth, H = Math.min(innerHeight * 0.9, 980);
      const bigs = tiles.filter((t, i) => items[i].b), smalls = tiles.filter((t, i) => !items[i].b);
      const cells = smalls.length + 4 * bigs.length;
      const cols = Math.max(4, Math.min(16, Math.round(Math.sqrt(cells * W / (H * 16 / 9)))));
      const rows = Math.floor(cells / cols);
      wall.style.setProperty('--cols', cols);
      // big tiles get fixed, non-touching spots; small tiles fill the rest so the matrix is a full rectangle
      let occ, placed, seed;
      const key = (r, c) => r * 100 + c, rand = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
      // retry with new seeds until every big tile finds a spot, so all boards keep the same rectangle
      for (let s = 0; s < 24; s++) { seed = seed0 + s * 101; occ = new Set(); placed = 0; place(); if (placed === bigs.length) break; }
      function place() { bigs.forEach((t) => {
        t.hidden = false; t.style.gridRow = t.style.gridColumn = '';
        for (let a = 0; a < 400; a++) {
          const r = 1 + Math.floor(rand() * (rows - 1)), c = 1 + Math.floor(rand() * (cols - 1)), m = a < 300 ? 1 : 0;
          let ok = true;
          for (let y = r - m; y <= r + 1 + m && ok; y++) for (let x = c - m; x <= c + 1 + m; x++) if (occ.has(key(y, x))) { ok = false; break; }
          if (!ok) continue;
          for (let y = r; y <= r + 1; y++) for (let x = c; x <= c + 1; x++) occ.add(key(y, x));
          t.style.gridRow = `${r} / span 2`; t.style.gridColumn = `${c} / span 2`; placed++;
          return;
        }
        t.hidden = true;
      }); }
      const need = cols * rows - 4 * placed;
      smalls.forEach((t, i) => { t.hidden = i >= need; });
      tiles.forEach((t) => { const r = t.offsetTop / (t.offsetHeight || 1), c = t.offsetLeft / (t.offsetWidth || 1); t.style.setProperty('--d', `${Math.round((r + c) * 55)}ms`); });
    }
    build(boards[0] || []);
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layout, 150); });

    let shown = false, settleT = 0;
    const assemble = () => { void wall.offsetWidth; wall.classList.add('in'); clearTimeout(settleT); settleT = setTimeout(() => wall.classList.add('settled'), 1700); };
    once(wall, () => { shown = true; assemble(); }, { threshold: 0.12 });
    if (reduce) wall.classList.add('in', 'settled');

    // the cursor is a light: tiles near it switch to their relit side
    let hovering = false, centers = [];
    const measure = () => { centers = tiles.map(t => { const r = t.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, t]; }); };
    wall.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; hovering = true; measure(); wall.classList.add('hover'); });
    wall.addEventListener('pointerleave', () => { hovering = false; wall.classList.remove('hover'); });
    addEventListener('scroll', () => { if (hovering) measure(); }, { passive: true });
    wall.addEventListener('pointermove', (e) => {
      if (!hovering) return;
      const R = Math.max(160, wall.clientWidth / 7);
      for (const [x, y, t] of centers) {
        const d = Math.hypot(e.clientX - x, e.clientY - y);
        t.style.setProperty('--l', Math.max(0, Math.min(1, 1.25 - d / R)).toFixed(2));
      }
      wall.style.setProperty('--mx', `${e.clientX - wall.getBoundingClientRect().left}px`);
      wall.style.setProperty('--my', `${e.clientY - wall.getBoundingClientRect().top}px`);
    });

    // idle: a wave of new light sweeps across the matrix, and single tiles flip now and then
    let waveOn = false;
    const inView = () => { const r = wall.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
    const zoomBox = $('[data-zoom]');
    if (!reduce) {
      setInterval(() => {
        if (hovering || !inView() || !wall.classList.contains('settled')) return;
        waveOn = !waveOn; wall.classList.toggle('wave', waveOn);
      }, 3200);
      setInterval(() => {
        if (hovering || !inView() || !wall.classList.contains('settled') || !tiles.length) return;
        const t = tiles[Math.floor(Math.random() * tiles.length)];
        t.classList.add('blink'); setTimeout(() => t.classList.remove('blink'), 1500);
      }, 700);
      // board cycle (hover does not pause; an open tile does): hold ~7.5 s on screen, drift apart, reassemble as the next board.
      // the ‹ › buttons step back / forward by hand and restart the hold.
      if (boards.length > 1) {
        let held = 0, busy = false;
        const nav = $('[data-wall-nav]'), cnt = $('[data-wall-count]');
        const showCount = () => { if (cnt) cnt.textContent = `${bi + 1} / ${boards.length}`; };
        const preload = (list) => list.forEach(p => { new Image().src = `assets/dp/${p.t}_o.jpg`; new Image().src = `assets/dp/${p.t}_r.jpg`; });
        preload(boards[1]); preload(boards[boards.length - 1]);
        const go = (dir) => {
          if (busy) return;
          held = 0; busy = true;
          wall.style.minHeight = `${wall.offsetHeight}px`;
          wall.classList.remove('settled', 'wave', 'in'); waveOn = false;
          tiles.forEach(scatter);
          bi = (bi + dir + boards.length) % boards.length; showCount();
          preload(boards[(bi + dir + boards.length) % boards.length]);
          setTimeout(() => {
            seed0 = 11 + bi * 37;
            build(boards[bi]);
            wall.style.minHeight = '';
            requestAnimationFrame(() => { assemble(); busy = false; });
          }, 1500);
        };
        if (nav) {
          nav.hidden = false; showCount();
          $('[data-wall-prev]').addEventListener('click', () => go(-1));
          $('[data-wall-next]').addEventListener('click', () => go(1));
        }
        setInterval(() => {
          if (busy || !shown || !zoomBox.hidden || document.hidden || !inView() || !wall.classList.contains('settled')) { held = Math.min(held, 1); return; }
          if (++held < 13) return;
          go(1);
        }, 1000);
      }
    }
  })();

  $('[data-copy]').addEventListener('click', (e) => {
    navigator.clipboard.writeText($('[data-bib]').textContent).then(() => {
      e.target.textContent = T('Copied', '已复制'); setTimeout(() => { e.target.textContent = T('Copy', '复制'); }, 1500);
    });
  });

  const nav = $('.nav');
  const onScroll = () => nav.classList.toggle('solid', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  requestAnimationFrame(loop);
})();
