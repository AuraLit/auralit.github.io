// AuraLit homepage (video relighting diffusion model): film, architecture, AuraPipe data figures, gallery.
(() => {
  'use strict';
  const T = window.T;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const ZH = window.LANG === 'zh';
  const once = (el, fn, opt = { threshold: 0.25 }) => {
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.disconnect(); fn(); } }, opt);
    io.observe(el);
  };

  // ---------- FILM ----------
  (() => {
    const frame = $('.film-frame'), film = $('[data-film]'), loopV = $('[data-film-loop]');
    once(frame, () => { loopV.preload = 'auto'; loopV.play().catch(() => {}); }, { rootMargin: '200px' });
    $('[data-film-play]').addEventListener('click', () => {
      frame.classList.add('playing'); loopV.pause();
      film.preload = 'auto'; film.play().catch(() => {});
    });
  })();

  // ---------- ARCHITECTURE (stacked posters: original on top, relit below) ----------
  (() => {
    const bg = (sel, url, cls) => { const el = $(sel); el.style.backgroundImage = `url(${url})`; if (cls) el.classList.add(cls); };
    const tr = 'shot-21';
    bg('[data-ar-ref]', `assets/r/${tr}.jpg`);
    bg('[data-ar-tgt]', `assets/p/${tr}.jpg`, 'half-bot');
    bg('[data-ar-src]', `assets/p/${tr}.jpg`, 'half-top');
    bg('[data-ar-out]', `assets/p/${tr}.jpg`, 'half-bot');
    const d = $('[data-arch]');
    once(d, () => d.classList.add('in'), { threshold: 0.4 });
  })();

  // ---------- SANKEY (AuraPipe, counts from the paper's Fig. 3) ----------
  (() => {
    const host = $('[data-sankey]');
    const ST = [
      [T('Source videos', '源视频'), 646000, '≈646K'], [T('Admitted', '准入'), 180000, '≈180K'], [T('MiniMax-H3 output', 'MiniMax-H3 生成'), 95010, '95,010'],
      [T('Aligned', '对齐'), 86900, '≈86,900'], [T('Review 1', '第一轮审核'), 52600, '≈52,600'], [T('Review 2', '第二轮审核'), 44000, '≈44,000'], [T('Release', '发布'), 40928, '40,928'],
    ];
    const DROPS = [
      [T('excluded ≈466K', '剔除 ≈466K'), [T('content ≈182K', '内容 ≈182K'), T('other ≈157K', '其他 ≈157K'), T('clarity ≈65K', '清晰度 ≈65K'), T('format ≈32K', '格式 ≈32K'), T('duplicates ≈26K', '重复 ≈26K'), T('subtitles / logos ≈4K', '字幕 / 台标 ≈4K')]],
      [T('not relit ≈85K', '未送生成 ≈85K'), [T('over quota ≈56K', '超出配额 ≈56K'), T('queued / old pool ≈29K', '排队 / 旧池 ≈29K')], true],
      [T('misaligned ≈8.1K', '未对齐 ≈8.1K'), []],
      [T('rejected ≈34.3K', '拒绝 ≈34.3K'), [T('weak relighting ≈20.1K', '换光太弱 ≈20.1K'), T('other ≈7.3K', '其他 ≈7.3K'), T('artifacts ≈4.2K', '伪影 ≈4.2K'), T('content ≈2.7K', '内容 ≈2.7K')]],
      [T('rejected ≈8.3K', '拒绝 ≈8.3K'), []],
      [T('excluded ≈3.40K', '剔除 ≈3.40K'), [T('dynamic light ≈3.26K', '动态光源 ≈3.26K'), T('reference ≈140', '参考图 ≈140'), T('other ≈15', '其他 ≈15')]],
    ];
    const W = 1200, X0 = 70, X1 = 1130, Y0 = 118, HMAX = 150, YL = 330;
    const xs = ST.map((_, i) => X0 + (X1 - X0) * i / (ST.length - 1));
    const h = v => Math.max(3, v / ST[0][1] * HMAX);
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} 470`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', T('AuraPipe data selection: 646K source videos narrow to 40,928 released pairs', 'AuraPipe 数据筛选：64.6 万段源视频筛到 40,928 对'));
    const mk = (tag, attrs, parent = svg) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
    const defs = mk('defs', {});
    const g = mk('linearGradient', { id: 'skg', x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
    [['0', '#6f97ff'], ['.38', '#a98be0'], ['.62', '#d98cc0'], ['1', '#ffc46b']].forEach(([o, c]) => mk('stop', { offset: o, 'stop-color': c }, g));
    let d = `M ${X0 - 40} ${Y0} L ${X1 + 40} ${Y0} L ${X1 + 40} ${Y0 + h(ST[6][1])}`;
    for (let i = ST.length - 1; i >= 1; i--) {
      const xa = xs[i - 1] + 40, xb = xs[i - 1] + 100;
      d += ` L ${xb} ${Y0 + h(ST[i][1])} C ${xb - 30} ${Y0 + h(ST[i][1])}, ${xa + 30} ${Y0 + h(ST[i - 1][1])}, ${xa} ${Y0 + h(ST[i - 1][1])}`;
    }
    d += ` L ${X0 - 40} ${Y0 + h(ST[0][1])} Z`;
    const rv = mk('g', { class: 'reveal' });
    const dg = mk('g', {}, rv);
    mk('path', { d, fill: 'url(#skg)', class: 'glow' }, rv);
    mk('path', { d, fill: 'url(#skg)' }, rv);
    DROPS.forEach(([head, items, idle], i) => {
      const a = Y0 + h(ST[i][1]), b = Y0 + h(ST[i + 1][1]), w = Math.max(1.5, a - b);
      const xa = xs[i] + 40, xc = xs[i] + 70, ye = YL - 16, r = Math.min(70, (ye - a) * 0.8);
      const p = `M ${xa} ${b} C ${xc + w * 0.55} ${b}, ${xc + w} ${b + (a - b) * 0.4 + 10}, ${xc + w} ${Math.min(ye, a + 30)} L ${xc + w} ${ye} L ${xc} ${ye} L ${xc} ${Math.min(ye, a + r * 0.6)} C ${xc} ${a + 4}, ${xc - 10} ${a}, ${xa} ${a} Z`;
      mk('path', { class: 'drop' + (idle ? ' idle' : ''), d: p }, dg);
      const tx = xs[i] + 22;
      const t = mk('text', { x: tx, y: YL + 6, class: 'dl-h' }); t.textContent = head;
      items.forEach((it, k) => { const s = mk('text', { x: tx + 2, y: YL + 28 + k * 17, class: 'dl-i' }); s.textContent = '· ' + it; });
    });
    ST.forEach(([name, , label], i) => {
      const gg = mk('g', { class: i === ST.length - 1 ? 'st-rel' : '' });
      const words = name.split(' ');
      const lines = !ZH && words.length > 1 && name.length > 10 ? [words.slice(0, -1).join(' '), words.at(-1)] : [name];
      lines.forEach((ln, k) => { const t = mk('text', { x: xs[i], y: 26 + k * 14 + (lines.length === 1 ? 7 : 0), 'text-anchor': 'middle', class: 'st-name' }, gg); t.textContent = ln; });
      const n = mk('text', { x: xs[i], y: 86, 'text-anchor': 'middle', class: 'st-num' }, gg); n.textContent = label;
      mk('line', { x1: xs[i], x2: xs[i], y1: 98, y2: Y0 + 6, class: 'tick' }, gg);
    });
    host.appendChild(svg);
    once(host, () => host.classList.add('in'), { threshold: 0.3 });
    if (reduce) host.classList.add('in');
  })();

  // ---------- COMPOSITION (paper Fig. 4) ----------
  (() => {
    const C = { scene: 'var(--c-scene)', web: 'var(--c-web)', stock: 'var(--c-stock)', film: 'var(--c-film)', synth: 'var(--c-scene)', real: 'var(--c-web)', shift: 'var(--c-shift)', dn: 'var(--c-dn)', same: 'var(--c-same)' };
    const HU = T('Human', '人物'), OB = T('Object', '物体'), SC = T('Scene', '场景'), OD = T('Other dir.', '换向'), RV = T('Reversal', '反向'), SD = T('Same dir.', '同方向');
    const ROWS = {
      train: [
        ['480p', T('40,928 pairs · 57 frames', '40,928 对 · 57 帧'), [
          [SC, 20147, 'scene', [['SpatialVID', 14507], ['DL3DV-10K', 5301], ['', 339]]],
          [T('Web', '网络'), 10551, 'web', [['OpenVidHD', 5758], ['OpenVid-1M', 3185], ['Panda-70M', 814], ['', 794]]],
          [T('Stock', '图库'), 7903, 'stock', [['Pexels', 6615], ['Pixabay', 802], ['', 486]]],
          [T('Film', '电影'), 2327, 'film', [['Cond. Movies', 1864], ['', 463]]],
        ]],
        ['720p', T('3,913 pairs · 1280×720', '3,913 对 · 1280×720'), [
          [T('Web', '网络'), 2131, 'web', [['OpenVidHD', 1577], ['VIDGEN-1M', 472], ['', 82]]],
          [T('Stock', '图库'), 1295, 'stock', [['OSP-Pexels', 783], ['Pexels', 388], ['Pixabay', 96], ['', 28]]],
          [SC, 487, 'scene', [['SpatialVID', 363], ['Sekai', 124]]],
        ]],
      ],
      bench: [
        [T('Source', '来源'), T('what is relit', '重光照对象'), [
          [T('Synthetic', '合成'), 250, 'synth', [[HU, 122], [OB, 67], [SC, 61]]],
          [T('Real', '真实'), 150, 'real', [[HU, 72], [SC, 40], [OB, 38]]],
          [T('Film', '电影'), 100, 'film', [[HU, 87], [SC, 9], ['', 4]]],
        ]],
        [T('Change', '变化'), T('how the light changes', '光照如何变化'), [
          [T('Time shift', '换时段'), 328, 'shift', [[OD, 163], [RV, 120], [SD, 45]]],
          [T('Day ↔ night', '昼夜互换'), 92, 'dn', [[OD, 60], [RV, 23], ['', 9]]],
          [T('Same time', '同时段'), 80, 'same', [[OD, 38], [RV, 29], ['', 13]]],
        ]],
      ],
    };
    const fmt = n => n.toLocaleString('en-US');
    $$('[data-comp]').forEach(host => {
      host.innerHTML = ROWS[host.dataset.comp].map(([lab, sub, groups]) => {
        const tot = groups.reduce((a, g) => a + g[1], 0);
        return `<div class="cb-row"><div class="cb-lab mono"><b>${lab}</b><span>${sub}</span></div><div class="cb-groups">` +
          groups.map(([gn, gv, ck, segs]) => {
            const n = segs.length;
            return `<div class="cb-g" style="flex-grow:${gv};--gc:${C[ck]}" title="${gn} · ${fmt(gv)}"><div class="cb-gh">${gn}<em>${fmt(gv)}</em></div><div class="cb-segs">` +
              segs.map(([sn, sv], k) => `<div class="cb-s" style="flex:${sv};opacity:${1 - k * (0.5 / Math.max(1, n - 1))}" title="${sn || T('other', '其他')} · ${fmt(sv)}">${sn && sv / tot > 0.07 ? `<span>${sn}<em>${fmt(sv)}</em></span>` : ''}</div>`).join('') +
              '</div></div>';
          }).join('') + '</div></div>';
      }).join('');
    });
    const comp = $('.comp');
    once(comp, () => comp.classList.add('in'), { threshold: 0.2 });
    if (reduce) comp.classList.add('in');
  })();

  // ---------- GALLERY by theme ----------
  (() => {
    const N = window.NICE || [];
    const DIR = { front: ['front', '正面'], back: ['back', '逆光'], side_left: ['left', '左侧'], side_right: ['right', '右侧'], top: ['top', '顶光'], bottom: ['below', '底光'], diffuse: ['diffuse', '漫射'] };
    const HARD = { hard: ['hard', '硬'], soft: ['soft', '柔'] };
    const tr = (m, k) => (m[k] ? T(m[k][0], m[k][1]) : k);
    // 24x24 stroke icons, one per theme
    const I = {
      bysrc: '<rect x="3" y="6" width="9" height="12" rx="1"/><path d="M15 7l5-2M15 12h6M15 17l5 2"/>',
      matrix: '<circle cx="5.5" cy="12" r="2.5"/><path d="M8 12h3"/><rect x="13" y="4" width="8" height="4.5" rx=".5"/><rect x="13" y="9.8" width="8" height="4.5" rx=".5"/><rect x="13" y="15.6" width="8" height="4.5" rx=".5"/>',
      direction: '<circle cx="6" cy="6" r="2.5"/><path d="M8.5 8.5l6 6M14.5 10v4.5H10"/><path d="M4 20h16"/>',
      hardness: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/>',
      dyn: '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 1 1.2 1.5 2.4 1.5 3.5C12 9 12 6 12 3z"/>',
      person: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/>',
      daynight: '<circle cx="8" cy="9" r="3"/><path d="M8 3v1.5M2 9h1.5M3.8 4.8l1 1M12.2 4.8l-1 1"/><path d="M19 13.5a4.5 4.5 0 1 1-4.7-5.2 3.6 3.6 0 0 0 4.7 5.2z"/>',
      night: '<path d="M18 15.5A7 7 0 1 1 9.5 6a5.6 5.6 0 0 0 8.5 9.5z"/><path d="M17 4v3M15.5 5.5h3"/>',
      optics: '<path d="M3 12h5M16 12h5M8 7.5v9M16 7.5v9"/><path d="M8 7.5c2.6 1.2 5.4 1.2 8 0M8 16.5c2.6-1.2 5.4-1.2 8 0"/>',
      material: '<path d="M12 3.5c3 4 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 2.5-6 5.5-10z"/><path d="M9.5 14.5a2.6 2.6 0 0 0 2.5 2.5"/>',
      scene: '<path d="M3 19l6-8 4 5 3-3.5 5 6.5z"/><circle cx="16.5" cy="6.5" r="2"/>',
      all: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
    };
    const TOPICS = [
      { k: 'bysrc', name: T('One clip, many lights', '一片多光'), kind: 'bysrc' },
      { k: 'matrix', name: T('One light, many clips', '一光多片'), kind: 'matrix' },
      { k: 'direction', name: T('Light direction', '光的方向'), kind: 'flat' },
      { k: 'hardness', name: T('Hard ↔ soft', '软光 ↔ 硬光'), kind: 'flat', subs: { s2h: T('Soft → hard', '柔 → 硬'), h2s: T('Hard → soft', '硬 → 柔') } },
      { k: 'dyn', name: T('Moving lights', '移动光源'), kind: 'flat', subs: { yes: T('Scene follows the light', '场景随光变化'), move: T('Light moves, scene steady', '光在动，场景稳定'), weak: T('Small / flicker', '小光源 / 闪烁') } },
      { k: 'person', name: T('People', '人物'), kind: 'flat', subs: { face: T('Close-up', '特写'), body: T('Half / full body', '半身 / 全身') } },
      { k: 'daynight', name: T('Day ↔ night', '昼夜互换'), kind: 'flat', subs: { d2n: T('Day → night', '日 → 夜'), n2d: T('Night → day', '夜 → 日') } },
      { k: 'night', name: T('Night exteriors', '夜景'), kind: 'flat', subs: { n2n: T('Night → another night', '夜 → 另一种夜'), n2x: T('Night → other light', '夜 → 其他光') } },
      { k: 'optics', name: T('Optics', '光学现象'), kind: 'flat', subs: { hair: T('Hair rim light', '发丝轮廓光'), rim: T('Rim & silhouette', '轮廓光与剪影'), rays: T('Beams & flares', '光束与眩光'), mirror: T('Reflections & caustics', '反射与焦散'), dappled: T('Dappled light', '斑驳光影') } },
      { k: 'material', name: T('Materials', '材质'), kind: 'flat', subs: { glass_metal: T('Glass & metal', '玻璃与金属'), water: T('Water & rain', '水与雨'), smoke_fire: T('Smoke & fire', '烟与火'), fabric_skin: T('Fabric & skin', '布料与皮肤'), hair_fur: T('Hair & fur', '毛发'), nature: T('Foliage, snow & ice', '植物与冰雪') } },
      { k: 'scene', name: T('Scenes', '场景'), kind: 'flat', subs: { day: T('Day exterior', '白天外景'), dusk: T('Dusk / blue hour', '黄昏 / 蓝调时刻'), night: T('Night exterior', '夜晚外景'), interior: T('Interior', '室内'), unclear: T('Unclear time', '时段不明') } },
      { k: 'all', name: T('Everything', '全部'), kind: 'flat' },
    ];
    const PER = 24, PERG = 5, CAP = 3;
    const side = $('[data-pk-topics]'), title = $('[data-pk-title]'), subs = $('[data-pk-subs]'), body = $('[data-pk-body]'), more = $('[data-pk-more]');

    // These short clips fit in one response. Load only visible results; keep the
    // poster on screen while the bytes arrive or autoplay awaits a user gesture.
    const loads = new WeakMap();
    function loadClip(v) {
      if (loads.has(v)) return loads.get(v);
      const ready = (async () => {
        if (location.protocol !== 'file:') {
          try {
            const response = await fetch(v.dataset.src);
            if (!response.ok) throw new Error(String(response.status));
            const blob = await response.blob();
            if (v.isConnected) v.src = URL.createObjectURL(blob);
            return;
          } catch { /* Let the media element retry with its native loader. */ }
        }
        if (v.isConnected) v.src = v.dataset.src;
      })();
      loads.set(v, ready);
      return ready;
    }
    const visible = new WeakSet();
    const vio = new IntersectionObserver((es) => {
      for (const e of es) {
        const v = e.target;
        if (e.isIntersecting) {
          visible.add(v);
          loadClip(v).then(() => {
            if (!v.isConnected || !visible.has(v)) return;
            v.play().catch(error => {
              if (error.name !== 'AbortError' && visible.has(v)) v.controls = true;
            });
          });
        } else {
          visible.delete(v);
          v.pause();
        }
      }
    });

    const GEN = { 'Stock footage': ['Stock footage', '图库素材'], 'Benchmark clip': ['Benchmark clip', '测试集片段'], 'Real footage': ['Real footage', '实拍素材'], 'Synthetic clip': ['Synthetic clip', '合成片段'] };
    const film = (c) => (GEN[c.f] ? T(GEN[c.f][0], GEN[c.f][1]) : c.f) + (c.y ? ` (${c.y})` : '');
    const condHTML = (c) => c.m === 't' ? `<div class="pk-cond q">“${c.q}”</div>` : `<div class="pk-cond"><img loading="lazy" alt="" src="assets/nc/${c.t}_r.jpg"></div>`;
    const lightShift = (c) => {
      if (!c.l) return '';
      const [sd, cd, sh, ch] = c.l;
      return `${tr(DIR, sd)} · ${tr(HARD, sh)} → ${tr(DIR, cd)} · ${tr(HARD, ch)}`;
    };
    const ORIG = T('Original', '原视频');

    function tile(c, opt = {}) {
      const fig = document.createElement('figure');
      fig.className = 'pk-tile';
      const meta = opt.meta != null ? opt.meta : (c.m === 't' ? T('text prompt', '文字描述') : T('reference image', '参考图'));
      fig.innerHTML = `<div class="pk-v"><video class="pk-o" muted loop playsinline preload="none" poster="assets/nc/posters/${c.t}_o.jpg" data-src="assets/nc/${c.t}_o.mp4"></video>` +
        `<video class="pk-s" muted loop playsinline preload="none" data-src="assets/nc/${c.t}_s.mp4"></video>` +
        `<div class="pk-line"></div><span class="tag tag-l mono">${ORIG}</span><span class="tag tag-r mono">AuraLit</span>${opt.noCond ? '' : condHTML(c)}</div>` +
        `<figcaption class="mono"><b>${opt.title != null ? opt.title : film(c)}</b><span>${meta}</span></figcaption>`;
      const box = $('.pk-v', fig), o = $('.pk-o', box), s = $('.pk-s', box);
      vio.observe(o);
      let on = false;
      const sync = () => { if (Math.abs(s.currentTime - o.currentTime) > 0.08) s.currentTime = o.currentTime; };
      const enter = () => {
        if (on) return; on = true;
        if (!s.poster) s.poster = `assets/nc/posters/${c.t}_s.jpg`;
        box.classList.add('wipe');
        loadClip(s).then(() => {
          if (!on || !s.isConnected) return;
          sync(); s.play().catch(() => {});
        });
      };
      const leave = () => { on = false; box.classList.remove('wipe'); box.style.setProperty('--x', '0%'); s.pause(); };
      const at = (e) => { const r = box.getBoundingClientRect(); return Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)); };
      box.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || o.controls) return; enter(); box.style.setProperty('--x', at(e) + '%'); });
      box.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') leave(); });
      box.addEventListener('click', (e) => { if (e.pointerType === 'mouse' || o.controls) return; if (on) leave(); else { enter(); box.style.setProperty('--x', '50%'); } });
      o.addEventListener('seeked', sync);
      o.addEventListener('playing', () => { o.controls = false; if (on) sync(); });
      return fig;
    }
    function srcCell(c) {
      const fig = document.createElement('figure');
      fig.className = 'pk-tile pk-head';
      fig.innerHTML = `<div class="pk-v plain"><video class="pk-o" muted loop playsinline preload="none" poster="assets/nc/posters/${c.t}_s.jpg" data-src="assets/nc/${c.t}_s.mp4"></video>` +
        `<span class="tag tag-l mono on">${ORIG}</span></div><figcaption class="mono"><b>${film(c)}</b><span>${T('source', '源视频')}</span></figcaption>`;
      vio.observe($('video', fig));
      return fig;
    }
    function lightCell(c) {
      const fig = document.createElement('figure');
      fig.className = 'pk-tile pk-head';
      fig.innerHTML = c.m === 't'
        ? `<div class="pk-light q"><span class="mono">${T('The light · text', '这道光 · 文字')}</span><p>“${c.q}”</p></div>`
        : `<div class="pk-light"><img loading="lazy" alt="" src="assets/nc/${c.t}_r.jpg"><span class="mono">${T('The light · reference', '这道光 · 参考图')}</span></div>`;
      fig.insertAdjacentHTML('beforeend', `<figcaption class="mono"><b>${T('Shared by the row', '整行共用')}</b><span>${c.m === 't' ? T('text', '文字') : T('image', '图像')}</span></figcaption>`);
      return fig;
    }
    function groups(key) {
      const m = new Map();
      N.forEach(c => { const g = c[key]; if (g) { if (!m.has(g)) m.set(g, []); m.get(g).push(c); } });
      return [...m.values()].filter(v => v.length > 1).sort((a, b) => b.length - a.length);
    }
    const G = { bysrc: groups('g'), matrix: groups('x') };
    // flat views: at most three results that share the same source footage
    const capScene = (list) => { const n = {}; return list.filter(c => (n[c.s] = (n[c.s] || 0) + 1) <= CAP); };

    let cur = TOPICS[0], curSub = '', items = [], shown = 0;
    function clear() {
      $$('video', body).forEach(v => {
        vio.unobserve(v); visible.delete(v); v.pause();
        if (v.src.startsWith('blob:')) URL.revokeObjectURL(v.src);
        v.removeAttribute('src'); v.load();
      });
      body.innerHTML = ''; shown = 0;
    }
    function renderMore() {
      const frag = document.createDocumentFragment();
      if (cur.kind === 'flat') {
        let grid = $('.pk-grid', body);
        if (!grid) { grid = document.createElement('div'); grid.className = 'pk-grid'; frag.appendChild(grid); }
        items.slice(shown, shown + PER).forEach(c => grid.appendChild(tile(c, (cur.k === 'direction' || cur.k === 'hardness') ? { meta: lightShift(c) } : {})));
        shown = Math.min(items.length, shown + PER);
      } else {
        items.slice(shown, shown + PERG).forEach(g => {
          const row = document.createElement('div');
          row.className = 'pk-group';
          const grid = document.createElement('div');
          grid.className = 'pk-grid pk-row';
          if (cur.kind === 'bysrc') {
            row.innerHTML = `<p class="pk-gh mono"><b>${film(g[0])}</b></p>`;
            grid.appendChild(srcCell(g[0]));
            g.forEach((c, i) => grid.appendChild(tile(c, { title: T(`Light ${i + 1}`, `光照 ${i + 1}`), meta: c.m === 't' ? T('text prompt', '文字描述') : T('reference image', '参考图') })));
          } else {
            row.innerHTML = `<p class="pk-gh mono"><b>${g[0].m === 't' ? T('One prompt', '同一句描述') : T('One reference', '同一张参考图')}</b></p>`;
            grid.appendChild(lightCell(g[0]));
            g.forEach(c => grid.appendChild(tile(c, { noCond: true })));
          }
          row.appendChild(grid);
          frag.appendChild(row);
        });
        shown = Math.min(items.length, shown + PERG);
      }
      body.appendChild(frag);
      more.parentElement.hidden = shown >= items.length;
      more.textContent = T('Show more', '显示更多');
    }
    function apply() {
      clear();
      if (cur.kind === 'flat') items = capScene(N.filter(c => cur.k === 'all' || (cur.k in c.tp && (!curSub || c.tp[cur.k] === curSub))));
      else items = G[cur.kind];
      title.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${I[cur.k]}</svg>${cur.name}`;
      renderMore();
    }
    function buildSubs() {
      subs.innerHTML = '';
      if (!cur.subs) return;
      const has = {};
      N.forEach(c => { const v = c.tp[cur.k]; if (v) has[v] = 1; });
      const keys = Object.keys(cur.subs).filter(k => has[k]);
      if (keys.length < 2) return;
      [['', T('All', '全部')], ...keys.map(k => [k, cur.subs[k]])].forEach(([k, label], i) => {
        const b = document.createElement('button');
        b.textContent = label;
        if (!i) b.classList.add('on');
        b.addEventListener('click', () => { $$('button', subs).forEach(x => x.classList.toggle('on', x === b)); curSub = k; apply(); });
        subs.appendChild(b);
      });
    }
    const avail = (t) => t.kind !== 'flat' ? G[t.kind].length : (t.k === 'all' || N.some(c => t.k in c.tp));
    TOPICS.filter(avail).forEach((t, i) => {
      if (i === 2) side.insertAdjacentHTML('beforeend', '<span class="gl-sep" aria-hidden="true"></span>');
      const b = document.createElement('button');
      b.className = 'gl-t' + (i === 0 ? ' on' : '');
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${I[t.k]}</svg><span>${t.name}</span>`;
      b.addEventListener('click', () => {
        $$('.gl-t', side).forEach(x => x.classList.toggle('on', x === b));
        cur = t; curSub = ''; buildSubs(); apply();
        if (matchMedia('(max-width: 900px)').matches) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
        const g = $('#gallery .gl-main').getBoundingClientRect();
        if (g.top < 0) scrollBy({ top: g.top - 90, behavior: reduce ? 'auto' : 'smooth' });
      });
      side.appendChild(b);
    });
    more.addEventListener('click', renderMore);
    apply();
  })();
})();
