/* GameHub - interface (renderer) */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const api = window.gamehub;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const CART = { W: 170, H: 185 };
  const DISC = 170;

  const state = {
    lib: null, all: [], list: [], items: [], sel: 0,
    filter: 'all', busy: false, playing: false, u: 1, ins: null, booted: false, bootTimer: null,
    save: null, settingsOpen: false, stickers: []
  };
  const DEFAULT_SETTINGS = { sound: true, volume: 0.7, soundPack: 'console', fullscreen: null, viewMode: 'wheel', scene: 'default', liveScreen: true, dayCycle: false, weather: 'none', deskPos: {}, snesStyle: 'classic', n64Style: 'default', gbaStyle: 'classic', ledDynamic: true };
  const cfg = () => (state.save && state.save.settings) || DEFAULT_SETTINGS;

  /* ------------------------------------------------------------ */
  /* Sons (sintetizados, sem arquivo nenhum)                       */
  /* ------------------------------------------------------------ */
  let actx = null;
  function tone(freq, dur = 0.06, type = 'sine', vol = 0.05, slide = 0) {
    if (cfg().sound === false) return;
    vol = vol * ((cfg().volume ?? 0.7) / 0.7);
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime;
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(actx.destination);
      o.start(t);
      o.stop(t + dur);
    } catch (_) { /* sem áudio, segue o baile */ }
  }
  const sfx = {
    tick: () => tone(880, 0.04, 'triangle', 0.03),
    filter: () => { tone(520, 0.08, 'triangle', 0.04); setTimeout(() => tone(780, 0.08, 'triangle', 0.04), 70); },
    spin: () => tone(260, 1.0, 'sine', 0.03, 520),
    clack: () => tone(150, 0.18, 'square', 0.05, -80),
    power: () => { tone(660, 0.12, 'sine', 0.05); setTimeout(() => tone(990, 0.22, 'sine', 0.05), 110); },
    error: () => tone(170, 0.28, 'sawtooth', 0.04, -70)
  };

  /* ------------------------------------------------------------ */
  /* Toast / fade                                                  */
  /* ------------------------------------------------------------ */
  let toastTimer = null;
  function toast(msg, ms = 4200) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  }
  function fade(on, text, cover) {
    const f = $('#fade');
    if (text !== undefined) $('#fade-text').textContent = text;
    if (cover !== undefined) {
      const im = $('#fade-cover'), bg = $('#fade-bg');
      if (cover) { im.src = cover; bg.src = cover; im.style.display = ''; bg.style.display = ''; f.classList.add('full'); }
      else { im.removeAttribute('src'); bg.removeAttribute('src'); im.style.display = 'none'; bg.style.display = 'none'; f.classList.remove('full'); }
    }
    if (!on) f.classList.remove('full');
    f.classList.toggle('on', on);
  }


  /* ------------------------------------------------------------ */
  /* Cartucho / disco 3D                                           */
  /* ------------------------------------------------------------ */
  const artByKey = (k) => window.ART[k] || window.ART.generic;
  const isBaby = (con) => con.art === 'snes' && cfg().snesStyle === 'baby';
  const artKeyOf = (con) => (isBaby(con) ? 'snesmini' : con.art === 'gba' && cfg().gbaStyle === 'sp' ? 'gbasp' : con.art);
  function artOf(game) { return artByKey(artKeyOf(state.lib.consoles[game.console])); }
  function mediaOf(game) {
    const con = state.lib.consoles[game.console];
    return con.media === 'disc' && !!(window.ART[con.art] || {}).well ? 'disc' : 'cart';
  }
  const isDisc = (game) => mediaOf(game) === 'disc';
  const DEFAULT_ORDER = ['gamecube', '3ds', 'ds', 'wiiu', 'n64', 'snes', 'gba', 'ps1'];
  function consoleKeys() {
    const ks = Object.keys(state.lib.consoles);
    const ord = ((state.lib.settings || {}).consoleOrder) || DEFAULT_ORDER;
    const pos = (k) => { const i = ord.indexOf(k); return i < 0 ? 999 + ks.indexOf(k) : i; };
    return ks.slice().sort((a, b) => pos(a) - pos(b));
  }
  const sortKey = (t) => (t || '').toLowerCase().replace(/^(the|a|an|o|a|os|as)\s+/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function sortGames(arr) {
    const ord = consoleKeys();
    return arr.slice().sort((a, b) => ord.indexOf(a.console) - ord.indexOf(b.console) || sortKey(a.title).localeCompare(sortKey(b.title), 'pt', { numeric: true }));
  }
  const isPen = (game) => game.romFile === '(sem rom)';
  const gameSave = (game) => (state.save.games && state.save.games[game.id]) || {};
  const variantOf = (game) => (game.hasJp && gameSave(game).region === 'jp' ? 'jp' : 'default');
  function cartStyleOf(game) {
    const own = gameSave(game).cartStyle;
    if (own && (game.variants || []).includes(own)) return own;
    if (game.defaultStyle) return game.defaultStyle;
    const con = state.lib.consoles[game.console];
    return con.art === 'n64' && cfg().n64Style === 'clear' ? 'clear' : 'default';
  }

  function buildCart(game) {
    const con = state.lib.consoles[game.console];
    const kind = mediaOf(game);
    const pen = isPen(game);
    const el = document.createElement('div');
    el.className = `cart ${kind === 'disc' ? 'disc' : kind === 'tv' ? 'tvcard' : 'cartridge'} art-${con.art || 'generic'} cs-${cartStyleOf(game)}${pen ? ' pen' : ''}${variantOf(game) === 'jp' ? ' cs-jp' : ''}`;
    el.dataset.id = game.id;
    el.style.setProperty('--accent', con.accent);
    const label = pen
      ? `<div class="label"><div class="paper"><span>${esc(game.title)}</span></div></div>`
      : `<div class="label"><img alt="" draggable="false"><div class="fallback"><span>${esc(game.title)}</span></div></div>`;
    if (kind === 'disc') {
      let rims = '';
      for (let z = -4; z <= 4; z += 2) rims += `<div class="rim" style="transform:translateZ(${z}px)"></div>`;
      el.innerHTML = rims + `<div class="face front">${label}<div class="shine"></div></div><div class="face back"></div>`;
    } else if (kind === 'tv') {
      el.innerHTML = `<div class="face front">${label}<div class="scan"></div></div><div class="face back"></div>`;
    } else {
      el.innerHTML =
        `<div class="face front">${label}<div class="ridges"></div><div class="contacts"></div><div class="tag">${esc(con.short)}</div><div class="shine"></div></div>` +
        '<div class="face back"></div>' +
        '<div class="face side left"></div><div class="face side right"></div>' +
        '<div class="face side top"></div><div class="face side bottom"></div>' +
        (con.art === 'n64' ? '<div class="pcb"><i class="fing"></i></div>' : '');
    }
    if (game._art && !pen) el.classList.add('mediaart');
    if ((game._art || game._cover) && !pen) setCover(el, game._art || game._cover);
    return el;
  }

  // o que aparece na estante: o cartucho em si, ou uma TV com a imagem (SNES baby)
  function buildShown(game) {
    const c = buildCart(game);
    if (mediaOf(game) !== 'tv') return c;
    const w = document.createElement('div');
    w.className = 'tvwrap';
    w.innerHTML = '<div class="tvbody"><i class="ant a1"></i><i class="ant a2"></i><i class="knob"></i><i class="foot"></i></div>';
    w.appendChild(c);
    return w;
  }

  function setCover(cartEl, url) {
    const img = $('img', cartEl);
    if (!img || !url) return;
    img.onload = () => cartEl.classList.add('has-cover');
    img.onerror = () => cartEl.classList.remove('has-cover');
    img.src = url;
  }

  function applyCover(game, url) {
    game._cover = url;
    $$(`.cart[data-id="${CSS.escape(game.id)}"]`).forEach((c) => setCover(c, game._art || url));
    if (state.list[state.sel] === game) updateScreens();
  }

  function applyArt(game, url) {
    game._art = url;
    $$(`.cart[data-id="${CSS.escape(game.id)}"]`).forEach((c) => { c.classList.add('mediaart'); setCover(c, url); });
  }

  function loadCovers() {
    state.all.forEach((g) => {
      api.getCover(g.id, 'art').then((url) => { if (url) applyArt(g, url); }).catch(() => {});
      if (g._cover || isPen(g)) return;
      api.getCover(g.id, variantOf(g)).then((url) => { if (url) applyCover(g, url); }).catch(() => {});
    });
  }

  /* ------------------------------------------------------------ */
  /* Carrossel                                                     */
  /* ------------------------------------------------------------ */
  function buildItem(game, idx) {
    const item = document.createElement('div');
    item.className = 'item' + (isPen(game) ? ' norom' : (game.romExists && game.emuExists ? '' : ' missing')) + (mediaOf(game) === 'tv' ? ' tvitem' : '');
    item.dataset.idx = idx;
    item.innerHTML = '<div class="shadow"></div><div class="pop"><div class="spin"><div class="sway"></div></div></div><div class="badge">SEM ROM</div>';
    if (!game.emuExists && game.romExists) $('.badge', item).textContent = 'SEM EMULADOR';
    $('.sway', item).appendChild(buildShown(game));
    item.addEventListener('click', () => {
      const i = Number(item.dataset.idx);
      if (state.busy) return;
      if (i === state.sel) playSelected(); else select(i);
    });
    return item;
  }

  // SNES baby: no filtro SNES aparece UMA tv grande 16:10 e os cartuchos passam por dentro dela
  const singleTV = () => state.filter === 'snes' && cfg().snesStyle === 'baby' && state.list.length > 0 && viewMode() === 'wheel';
  function renderSingle() {
    const car = $('#carousel');
    car.innerHTML = '';
    state.items = [];
    const tv = document.createElement('div');
    tv.className = 'bigtv';
    tv.innerHTML = '<i class="ant a1"></i><i class="ant a2"></i><div class="tvshell"><div class="tvscreen"><div class="tvstrip"></div><div class="tvglass"></div></div>' +
      '<div class="tvpanel"><span class="tvled"></span><i class="knob"></i><i class="knob"></i></div></div><i class="foot"></i>';
    car.appendChild(tv);
    const strip = $('.tvstrip', tv);
    state.list.forEach((g, i) => {
      const it = buildItem(g, i);
      strip.appendChild(it);
      state.items.push(it);
    });
    layoutTv();
  }
  function layoutTv() {
    const tv = $('.bigtv');
    if (!tv) return;
    const zone = $('#stage').getBoundingClientRect();
    let sh = Math.max(150, zone.height * 0.86 - 110);
    let sw = sh * 1.6;
    if (sw > zone.width * 0.8) { sw = zone.width * 0.8; sh = sw / 1.6; }
    tv.style.setProperty('--sw', sw + 'px');
    tv.style.setProperty('--sh', sh + 'px');
    const big = (sh * 0.58) / 152;
    state.items.forEach((it, i) => {
      const o = i - state.sel, a = Math.abs(o), sg = o < 0 ? -1 : 1;
      const x = o === 0 ? 0 : sg * (sw * 0.36 + (a - 1) * sw * 0.2);
      const sc = o === 0 ? big : big * Math.max(0.4, 0.66 - 0.08 * (a - 1));
      it.style.transform = `translate(-50%,-50%) translate3d(${x}px,0,${-a * 30}px) scale(${sc})`;
      it.style.opacity = a === 0 ? 1 : a === 1 ? 0.85 : a === 2 ? 0.4 : 0;
      it.style.zIndex = String(100 - a);
      it.style.pointerEvents = a > 2 ? 'none' : 'auto';
      it.classList.toggle('selected', o === 0);
    });
  }

  function renderCarousel() {
    const car = $('#carousel');
    car.innerHTML = '';
    state.items = [];
    if (singleTV()) { renderSingle(); return; }
    state.list.forEach((g, i) => {
      const it = buildItem(g, i);
      car.appendChild(it);
      state.items.push(it);
    });
    layout();
  }

  function applyTransform(it, o) {
    const u = state.u;
    const a = Math.abs(o);
    const s = o < 0 ? -1 : 1;
    let x = 0, z = 0, ry = 0, sc = u * 1.35, op = 1;
    if (o !== 0) {
      x = s * (CART.W * u * 1.3 + (a - 1) * CART.W * u * 0.74);
      z = -a * 110;
      ry = -s * 40;
      sc = u * (0.92 - 0.05 * (a - 1));
      op = a > 4 ? 0 : 1 - Math.max(0, a - 2) * 0.28;
    }
    it.style.transform = `translate(-50%,-50%) translate3d(${x}px,0,${z}px) rotateY(${ry}deg) scale(${sc})`;
    it.style.opacity = op;
    it.style.zIndex = String(100 - a);
    it.style.pointerEvents = a > 4 ? 'none' : 'auto';
    it.classList.toggle('selected', o === 0);
  }

  function layout() {
    if (viewMode() !== 'wheel') return;
    if (singleTV()) { layoutTv(); return; }
    const zone = $('#stage').getBoundingClientRect();
    state.u = Math.max(0.5, Math.min(1.7, zone.height / (CART.H * 1.8), zone.width / (CART.W * 6.5)));
    state.items.forEach((it, i) => applyTransform(it, i - state.sel));
  }

  function select(i) {
    if (state.busy || !state.list.length) return;
    i = Math.max(0, Math.min(state.list.length - 1, i));
    if (i === state.sel) return;
    state.sel = i;
    if (viewMode() === 'wheel') { if (singleTV()) layoutTv(); else state.items.forEach((it, k) => applyTransform(it, k - i)); }
    else altSelected();
    updateInfo();
    sfx.tick();
  }


  /* ------------------------------------------------------------ */
  /* Modos da biblioteca                                           */
  /* ------------------------------------------------------------ */
  const viewMode = () => cfg().viewMode || 'wheel';
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rnd(seed) { let x = seed >>> 0; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; }

  function buildAlt(game, idx) {
    const it = document.createElement('div');
    it.className = 'alt-item' + (isPen(game) ? ' norom' : (game.romExists && game.emuExists ? '' : ' missing'));
    it.dataset.idx = idx;
    it.title = game.title;
    it.innerHTML = '<div class="tilt"></div>';
    $('.tilt', it).appendChild(buildShown(game));
    return it;
  }
  function bindAltClick(it) {
    it.addEventListener('click', () => {
      if (state.busy) return;
      const i = Number(it.dataset.idx);
      if (i === state.sel) playSelected(); else select(i);
    });
  }
  function groupList() {
    const cur = state.list[state.sel];
    const order = consoleKeys();
    state.list = state.list.map((g, i) => [g, i])
      .sort((a, b) => order.indexOf(a[0].console) - order.indexOf(b[0].console) || a[1] - b[1]).map((x) => x[0]);
    const idx = state.list.indexOf(cur);
    state.sel = idx >= 0 ? idx : 0;
  }
  function scatter(list, jit, rot) {
    const n = list.length || 1;
    const cols = Math.ceil(Math.sqrt(n * 1.9)), rows = Math.ceil(n / cols);
    return list.map((g, i) => {
      const r = rnd(hash(g.id));
      return {
        x: clamp(((i % cols + 0.5) / cols) * 100 + (r() - 0.5) * jit * 100 / cols, 8, 92),
        y: clamp(((Math.floor(i / cols) + 0.5) / rows) * 100 + (r() - 0.5) * jit * 100 / rows, 24, 78),
        r: Math.round((r() - 0.5) * 2 * rot), z: 1 + Math.floor(r() * 40)
      };
    });
  }
  function altSelected() {
    state.items.forEach((it, k) => it && it.classList.toggle('selected', k === state.sel));
    if (viewMode() === 'gacha') gachaReveal();
    else if (viewMode() === 'bookshelf') { const it = state.items[state.sel]; if (it) it.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' }); }
  }
  function moveSpatial(dy) {
    const cur = state.items[state.sel];
    if (!cur) return;
    const c = cur.getBoundingClientRect();
    const cx = c.left + c.width / 2, cy = c.top + c.height / 2;
    let best = -1, bd = 1e9;
    state.items.forEach((it, k) => {
      if (!it || k === state.sel) return;
      const r = it.getBoundingClientRect();
      const down = (r.top + r.height / 2 - cy) * dy;
      if (down < 20) return;
      const d = down + Math.abs(r.left + r.width / 2 - cx) * 2;
      if (d < bd) { bd = d; best = k; }
    });
    if (best >= 0) select(best);
  }

  const VIEWS = {
    bookshelf(alt) {
      groupList();
      alt.className = 'alt bookshelf';
      Object.entries(state.lib.consoles).forEach(([key, con]) => {
        const gs = state.list.map((g, i) => [g, i]).filter(([g]) => g.console === key);
        if (!gs.length) return;
        const sec = document.createElement('section');
        sec.className = 'shelf';
        sec.style.setProperty('--accent', con.accent);
        sec.innerHTML = `<h3>${esc(con.name)}</h3><div class="row3d"></div><div class="plank"></div>`;
        gs.forEach(([g, i]) => { const it = buildAlt(g, i); bindAltClick(it); state.items[i] = it; $('.row3d', sec).appendChild(it); });
        alt.appendChild(sec);
      });
    },
    drawer(alt) {
      alt.className = 'alt flat';
      const box = document.createElement('div');
      box.className = 'drawer';
      const pos = scatter(state.list, 1.15, 38);
      state.list.forEach((g, i) => {
        const it = buildAlt(g, i);
        it.style.left = pos[i].x + '%'; it.style.top = pos[i].y + '%';
        it.style.setProperty('--r', pos[i].r + 'deg'); it.style.zIndex = pos[i].z;
        bindAltClick(it);
        state.items[i] = it;
        box.appendChild(it);
      });
      alt.appendChild(box);
    },
    desk(alt) {
      alt.className = 'alt flat desk';
      alt.innerHTML = '<div class="pad"><button class="desk-reset" title="Volta tudo pro lugar original">Arrumar mesa</button></div>';
      const pad = $('.pad', alt);
      const saved = cfg().deskPos || {};
      const def = scatter(state.list, 0.3, 8);
      let zTop = 100;
      $('.desk-reset', alt).addEventListener('click', () => { saveSetting('deskPos', {}); renderView(); sfx.filter(); });
      state.list.forEach((g, i) => {
        const p = saved[g.id] || def[i];
        const it = buildAlt(g, i);
        it.style.left = p.x + '%'; it.style.top = p.y + '%';
        it.style.setProperty('--r', (p.r || 0) + 'deg');
        it.addEventListener('pointerdown', (e) => {
          if (state.busy || e.button !== 0) return;
          const idx = Number(it.dataset.idx);
          const wasSel = idx === state.sel;
          if (!wasSel) select(idx);
          const rect = pad.getBoundingClientRect();
          const sx = e.clientX, sy = e.clientY;
          const x0 = parseFloat(it.style.left), y0 = parseFloat(it.style.top);
          let moved = false;
          it.setPointerCapture(e.pointerId);
          it.style.zIndex = ++zTop;
          const mv = (ev) => {
            const dx = ev.clientX - sx, dy = ev.clientY - sy;
            if (!moved && Math.hypot(dx, dy) < 5) return;
            if (!moved) { moved = true; it.classList.add('drag'); }
            it.style.left = clamp(x0 + (dx / rect.width) * 100, 3, 97) + '%';
            it.style.top = clamp(y0 + (dy / rect.height) * 100, 5, 95) + '%';
          };
          const up = () => {
            it.removeEventListener('pointermove', mv);
            it.removeEventListener('pointerup', up);
            it.classList.remove('drag');
            if (moved) {
              const all = Object.assign({}, cfg().deskPos || {});
              all[g.id] = { x: +parseFloat(it.style.left).toFixed(1), y: +parseFloat(it.style.top).toFixed(1), r: p.r || 0 };
              saveSetting('deskPos', all);
              sfx.clack();
            } else if (wasSel) playSelected();
          };
          it.addEventListener('pointermove', mv);
          it.addEventListener('pointerup', up);
        });
        state.items[i] = it;
        pad.appendChild(it);
      });
    },
    gacha(alt) {
      alt.className = 'alt gachawrap';
      const cols = Object.values(state.lib.consoles).map((c) => c.accent);
      const r = rnd(7);
      let caps = '';
      for (let i = 0; i < 14; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 38;
        caps += `<i style="left:${(50 + Math.cos(a) * d).toFixed(1)}%;top:${(50 + Math.sin(a) * d).toFixed(1)}%;--c:${cols[i % cols.length]};--d:${(r() * 0.3).toFixed(2)}s"></i>`;
      }
      alt.innerHTML = `<div class="gacha"><div class="gm"><div class="globe">${caps}</div><div class="gbody"><button class="gbtn">GIRAR</button><div class="gchute"><span class="gdrop"></span></div></div></div><div class="greveal"></div></div>`;
      $('.gbtn', alt).addEventListener('click', gachaSpin);
      gachaReveal();
    }
  };

  function gachaReveal() {
    const box = $('.greveal');
    if (!box) return;
    box.innerHTML = '';
    state.items = [];
    const g = state.list[state.sel];
    if (!g) return;
    const it = buildAlt(g, state.sel);
    it.classList.add('selected', 'pop-in');
    bindAltClick(it);
    state.items[state.sel] = it;
    box.appendChild(it);
  }
  let gachaBusy = false;
  async function gachaSpin() {
    if (gachaBusy || state.busy || state.settingsOpen || state.list.length < 2 || !$('.gm')) return;
    gachaBusy = true;
    const gm = $('.gm');
    gm.classList.add('shake');
    for (let k = 0; k < 6; k++) setTimeout(() => sfx.tick(), k * 150);
    await sleep(1000);
    if (!$('.gm')) { gachaBusy = false; return; }
    gm.classList.remove('shake');
    const d = $('.gdrop');
    d.classList.remove('go'); void d.offsetWidth; d.classList.add('go');
    sfx.clack();
    await sleep(650);
    let j;
    do { j = Math.floor(Math.random() * state.list.length); } while (j === state.sel);
    if ($('.gm')) { select(j); sfx.power(); }
    gachaBusy = false;
  }

  function renderView() {
    const mode = VIEWS[viewMode()] ? viewMode() : 'wheel';
    document.body.dataset.view = mode;
    state.items = [];
    const alt = $('#alt');
    alt.innerHTML = '';
    if (mode === 'wheel') renderCarousel(); else { VIEWS[mode](alt); altSelected(); }
    updateInfo();
  }

  /* ------------------------------------------------------------ */
  /* Cenários, hora do dia e clima                                 */
  /* ------------------------------------------------------------ */
  const SCENES = {
    room2000() {
      const r = rnd(2000);
      let city = '', y = 0;
      for (let i = 0; i < 16; i++) {
        const w = 34 + r() * 30, h = 70 + r() * 150, x = 1180 + i * 24;
        city += `<rect x="${x}" y="${420 - h}" width="${w}" height="${h}" fill="#0b0d1c"/>`;
        for (let k = 0; k < 6; k++) if (r() > 0.55) city += `<rect x="${x + 5 + r() * (w - 14)}" y="${420 - h + 8 + r() * (h - 20)}" width="4" height="5" fill="#ffd77a" opacity=".8"/>`;
      }
      let lights = '';
      for (let i = 0; i <= 26; i++) {
        const x = 20 + i * 60, yy = 70 + Math.sin(i * 0.7) * 6 + (i % 2) * 14;
        const col = ['#ff5c7a', '#ffd23f', '#5cd0ff', '#7dff9a'][i % 4];
        lights += `<circle cx="${x}" cy="${yy}" r="5" fill="${col}" class="bulb" style="animation-delay:${(i % 5) * 0.4}s"/><circle cx="${x}" cy="${yy}" r="16" fill="${col}" opacity=".12"/>`;
      }
      return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <defs><linearGradient id="rw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1428"/><stop offset="1" stop-color="#0b0810"/></linearGradient>
        <linearGradient id="rs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1030"/><stop offset="1" stop-color="#2a2150"/></linearGradient>
        <linearGradient id="rd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a1d"/><stop offset="1" stop-color="#130d08"/></linearGradient>
        <radialGradient id="rl" cx=".1" cy=".78" r=".6"><stop offset="0" stop-color="#ffb35c" stop-opacity=".42"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient></defs>
        <rect width="1600" height="900" fill="url(#rw)"/>
        <g transform="translate(0,40)"><rect x="1160" y="60" width="400" height="370" rx="6" fill="url(#rs)" stroke="#3b3052" stroke-width="8"/>${city}
          <circle cx="1230" cy="130" r="22" fill="#f3efe0" opacity=".9"/><rect x="1357" y="60" width="6" height="370" fill="#3b3052"/><rect x="1160" y="240" width="400" height="6" fill="#3b3052"/></g>
        <g opacity=".85"><rect x="90" y="170" width="150" height="200" rx="4" fill="#3d2a63" transform="rotate(-3 165 270)"/><rect x="105" y="190" width="120" height="110" fill="#ff5c7a" opacity=".6" transform="rotate(-3 165 270)"/>
        <rect x="290" y="210" width="190" height="130" rx="4" fill="#1d4d63" transform="rotate(2 385 275)"/><circle cx="385" cy="270" r="38" fill="#5cd0ff" opacity=".55" transform="rotate(2 385 275)"/>
        <rect x="540" y="160" width="130" height="190" rx="4" fill="#5a2a44" transform="rotate(-1.5 605 255)"/><path d="M570 300 605 210 640 300Z" fill="#ffd23f" opacity=".6" transform="rotate(-1.5 605 255)"/></g>
        ${lights}
        <path d="M0 690 L1600 690 L1600 900 L0 900Z" fill="url(#rd)"/><rect y="688" width="1600" height="4" fill="#5a4330"/>
        <rect width="1600" height="900" fill="url(#rl)"/></svg>`;
    },
    space() {
      const r = rnd(42);
      let st = '';
      for (let i = 0; i < 130; i++) { const z = 1 + r() * 2.2; st += `<i style="left:${(r() * 100).toFixed(1)}%;top:${(r() * 100).toFixed(1)}%;width:${z.toFixed(1)}px;height:${z.toFixed(1)}px;--t:${(1.5 + r() * 4).toFixed(1)}s;animation-delay:${(r() * 3).toFixed(1)}s"></i>`; }
      return `<div class="sp-neb"></div><div class="sp-stars">${st}</div><div class="sp-planet"></div>`;
    },
    station() {
      let lamps = '', tiles = '';
      for (let i = 0; i < 9; i++) lamps += `<rect x="${110 + i * 175}" y="100" width="70" height="10" rx="4" fill="#fff6d0"/><ellipse cx="${145 + i * 175}" cy="130" rx="90" ry="50" fill="#fff0b0" opacity=".07"/>`;
      for (let i = 0; i < 24; i++) tiles += `<line x1="${i * 70}" y1="0" x2="${i * 70}" y2="650" stroke="#2b3340" stroke-width="2"/>`;
      for (let j = 0; j < 9; j++) tiles += `<line x1="0" y1="${j * 80}" x2="1600" y2="${j * 80}" stroke="#2b3340" stroke-width="2"/>`;
      return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141a24"/><stop offset="1" stop-color="#0a0d13"/></linearGradient>
        <linearGradient id="sf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#262b33"/><stop offset="1" stop-color="#0d0f13"/></linearGradient></defs>
        <rect width="1600" height="900" fill="url(#sw)"/><g opacity=".8">${tiles}</g>${lamps}
        <path d="M0 640 H1600 V900 H0Z" fill="url(#sf)"/><rect y="662" width="1600" height="8" fill="#e8b923" opacity=".85"/>
        <g stroke="#3b3f48" stroke-width="3"><line x1="0" y1="760" x2="1600" y2="760"/><line x1="0" y1="800" x2="1600" y2="800"/></g>
        <g fill="#3b3f48">${Array.from({ length: 30 }, (_, i) => `<rect x="${i * 56}" y="748" width="14" height="64"/>`).join('')}</g></svg>
        <div class="st-board"><h5>PLATAFORMAS</h5><div class="st-rows"></div></div>`;
    }
  };
  const LED_COLORS = { gamecube: '#4a5cff', '3ds': '#ff2a3d', ds: '#33c6ff', wiiu: '#2fb8ff', n64: ['#ff2a2a', '#ffd21f', '#2bd957', '#2f6bff'], snes: '#a58bff', gba: '#9a7bff', ps1: ['#6f9bff', '#e7ebf5'] };
  function updateRoomLed() {
    let el = $('#roomled');
    const on = cfg().scene === 'room2000' && cfg().ledDynamic !== false && state.lib;
    if (!on) { if (el) el.classList.remove('on'); return; }
    const host = $('#scene-art');
    if (!el || el.parentNode !== host) { if (el) el.remove(); el = document.createElement('div'); el.id = 'roomled'; el.innerHTML = '<i class="l1"></i><i class="l2"></i><i class="l3"></i>'; host.appendChild(el); }
    const g = state.list[state.sel];
    const con = g ? state.lib.consoles[g.console] : null;
    let col = con ? (con.led || LED_COLORS[g.console] || LED_COLORS[con.art] || con.accent) : '#8f7bff';
    const multi = Array.isArray(col);
    el.classList.toggle('multi', multi);
    if (multi) el.style.setProperty('--ledg', `linear-gradient(90deg, ${col.concat(col[0]).join(', ')})`);
    else el.style.setProperty('--ledc', col);
    el.classList.add('on');
  }
  function applyScene() {
    const sc = cfg().scene || 'default';
    document.body.dataset.scene = sc;
    $('#scene-art').innerHTML = SCENES[sc] ? SCENES[sc]() : '';
    updateStation();
    updateRoomLed();
  }
  function updateStation() {
    const rows = $('.st-rows');
    if (!rows || !state.lib) return;
    const cur = (state.list[state.sel] || {}).console;
    const keys = consoleKeys().filter((k) => state.all.some((g) => g.console === k));
    rows.innerHTML = keys.map((k, i) => `<div class="${k === cur ? 'on' : ''}"><span>${i + 1} · ${esc(state.lib.consoles[k].short)}</span></div>`).join('');
  }

  function applyTod() {
    const tod = $('#tod');
    if (!cfg().dayCycle) { tod.style.background = 'transparent'; document.body.classList.remove('night'); return; }
    const d = new Date();
    const h = d.getHours() + d.getMinutes() / 60;
    let col = 'rgba(255,255,255,.04)', night = false;
    if (h >= 20 || h < 5.5) { col = 'rgba(4,8,44,.42)'; night = true; }
    else if (h < 8) col = 'rgba(255,150,70,.12)';
    else if (h >= 17) col = 'rgba(255,110,50,.14)';
    tod.style.background = col;
    document.body.classList.toggle('night', night);
  }
  setInterval(applyTod, 60000);

  const fx = { raf: 0, parts: [], type: 'none' };
  function sizeFx() { const cv = $('#fx'); cv.width = window.innerWidth; cv.height = window.innerHeight; }
  function startFx() {
    cancelAnimationFrame(fx.raf);
    sizeFx();
    const cv = $('#fx'), ctx = cv.getContext('2d');
    fx.type = cfg().weather || 'none';
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (fx.type === 'none') return;
    const W = () => cv.width, H = () => cv.height;
    const mk = (init) => fx.type === 'rain'
      ? { x: Math.random() * (W() + 200), y: init ? Math.random() * H() : -20, l: 10 + Math.random() * 16, v: 15 + Math.random() * 10 }
      : { x: Math.random() * W(), y: init ? Math.random() * H() : H() + 5, r: 0.6 + Math.random() * 1.7, vx: (Math.random() - 0.5) * 0.35, vy: -0.1 - Math.random() * 0.3, a: 0.12 + Math.random() * 0.3 };
    fx.parts = Array.from({ length: fx.type === 'rain' ? 170 : 80 }, () => mk(true));
    const loop = () => {
      ctx.clearRect(0, 0, W(), H());
      if (fx.type === 'rain') {
        ctx.strokeStyle = 'rgba(170,195,255,.32)'; ctx.lineWidth = 1; ctx.beginPath();
        fx.parts.forEach((p, i) => {
          ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.l * 0.18, p.y + p.l);
          p.y += p.v; p.x -= p.v * 0.18;
          if (p.y > H() || p.x < -20) fx.parts[i] = mk(false);
        });
        ctx.stroke();
      } else {
        fx.parts.forEach((p, i) => {
          ctx.fillStyle = `rgba(255,240,215,${p.a})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
          p.x += p.vx + Math.sin((p.y + i) / 60) * 0.15; p.y += p.vy;
          if (p.y < -5) fx.parts[i] = mk(false);
        });
      }
      fx.raf = requestAnimationFrame(loop);
    };
    loop();
  }

  function onSettingChanged(k) {
    if (k === 'viewMode') renderView();
    else if (k === 'scene') applyScene();
    else if (k === 'snesStyle') { buildConsoles(); renderView(); }
    else if (k === 'n64Style') renderView();
    else if (k === 'gbaStyle') { buildConsoles(); applyAllSkins && applyAllSkins(); renderView(); }
    else if (k === 'ledDynamic') updateRoomLed();
    else if (k === 'dayCycle') applyTod();
    else if (k === 'weather') startFx();
  }

  /* ------------------------------------------------------------ */
  /* Filtros por console                                           */
  /* ------------------------------------------------------------ */
  function buildFilters() {
    const nav = $('#filters');
    nav.innerHTML = '';
    const keys = ['all', ...consoleKeys()];
    keys.forEach((k) => {
      const b = document.createElement('button');
      b.className = 'chip';
      b.dataset.key = k;
      const n = k === 'all' ? state.all.length : state.all.filter((g) => g.console === k).length;
      b.innerHTML = `${esc(k === 'all' ? 'Todos' : state.lib.consoles[k].short)}<i>${n}</i>`;
      b.addEventListener('click', () => setFilter(k));
      nav.appendChild(b);
    });
    state.filterKeys = keys;
    markFilter();
  }
  function markFilter() {
    $$('#filters .chip').forEach((c) => c.classList.toggle('active', c.dataset.key === state.filter));
  }
  function setFilter(f, silent) {
    if (state.busy) return;
    const cur = state.list[state.sel];
    state.filter = f;
    state.list = state.all.filter((g) => f === 'all' || g.console === f);
    const idx = state.list.indexOf(cur);
    state.sel = idx >= 0 ? idx : 0;
    renderView();
    markFilter();
    if (!silent) sfx.filter();
  }
  function cycleFilter(dir) {
    const keys = state.filterKeys || ['all'];
    const i = keys.indexOf(state.filter);
    setFilter(keys[(i + dir + keys.length) % keys.length]);
  }


  /* ------------------------------------------------------------ */
  /* Skins dos consoles (cores, LED, dobradiça, adesivos)          */
  /* ------------------------------------------------------------ */
  const NS = 'http://www.w3.org/2000/svg';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function hexToHsl(hex) {
    let h = String(hex || '#000').replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let H = 0; const L = (mx + mn) / 2;
    const S = d === 0 ? 0 : d / (1 - Math.abs(2 * L - 1));
    if (d) {
      if (mx === r) H = ((g - b) / d) % 6; else if (mx === g) H = (b - r) / d + 2; else H = (r - g) / d + 4;
    }
    return [(H * 60 + 360) % 360, S * 100, L * 100];
  }
  function hslToHex(h, s, l) {
    s /= 100; l /= 100;
    const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return '#' + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
  }
  const shade = (hex, dl) => { const [h, s, l] = hexToHsl(hex); return hslToHex(h, s, clamp(l + dl, 3, 97)); };

  const PRESETS = {
    '3ds': [['Preto Cósmico', '#31343d'], ['Roxo Cósmico', '#5b3f9e'], ['Vermelho Vulcânico', '#b3262e'], ['Azul Aqua', '#2f7fc9'], ['Branco Glacial', '#e6e9ee'], ['Rosa Pétala', '#e57fa8'], ['Verde Menta', '#3fb58a']],
    wiiu: [['Branco Brilhante', '#e9ecf1'], ['Preto Premium', '#26282f'], ['Azul Gamepad', '#3a8dde'], ['Prata', '#aeb4c2']],
    ds: [['Branco Polar', '#d5d9e0'], ['Preto Ônix', '#2b2d34'], ['Vermelho Vulcânico', '#b3262e'], ['Azul Cobalto', '#2b5fc7'], ['Rosa Choque', '#e0489a'], ['Dourado', '#d4a93a'], ['Verde Lima', '#6cc24a']],
    gamecube: [['Índigo', '#6c59e2'], ['Preto Jato', '#2b2d34'], ['Prata Platina', '#aeb4c2'], ['Laranja Sol', '#f2882b'], ['Verde Esmeralda', '#2f9e6e'], ['Branco Pérola', '#e6e9ee'], ['Vermelho Vulcânico', '#b3262e']]
  };
  const LED_SW = ['#38ff8e', '#3fa9ff', '#ff4057', '#ffffff', '#b46bff', '#ff9a3c', '#ff6fb5'];

  const artFor = (key) => artByKey(artKeyOf(state.lib.consoles[key] || {}));
  const skinOf = (key) => (state.save && state.save.consoles && state.save.consoles[key]) || {};
  const presetsFor = (key) => PRESETS[(state.lib.consoles[key] || {}).art] || PRESETS['3ds'];
  function autoBtn(shell) {
    const [, , L] = hexToHsl(shell);
    return L > 55 ? shade(shell, -32) : shade(shell, L < 12 ? 10 : -3);
  }
  function skinColors(key) {
    const art = artFor(key), sk = skinOf(key);
    const shell = sk.shell || art.defaultShell || '#31343d';
    const btn = sk.btn || art.defaultBtn || autoBtn(shell);
    return { shell, btn, led: sk.led || '#38ff8e', hinge: sk.hinge || art.defaultHinge || '#38b6ff' };
  }
  function setSkinVars(el, key) {
    const c = skinColors(key);
    const [, , L] = hexToHsl(c.shell);
    const dark = L < 35;
    const v = {
      '--c-hi': shade(c.shell, dark ? 14 : 10), '--c-mid': c.shell, '--c-lo': shade(c.shell, dark ? -9 : -18),
      '--c-dk': shade(c.shell, -30), '--c-vdk': shade(c.shell, -40), '--c-blk': shade(c.shell, -52), '--c-stroke': shade(c.shell, 22),
      '--btn': c.btn, '--btn-line': shade(c.btn, hexToHsl(c.btn)[2] > 50 ? -14 : 12), '--led': c.led, '--hinge': c.hinge
    };
    Object.entries(v).forEach(([k, val]) => el.style.setProperty(k, val));
  }

  function stickerTransform(s) { return `translate(${s.x} ${s.y}) rotate(${s.r || 0}) scale(${(s.size || 100) / 60})`; }
  function stickerNode(s) {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', stickerTransform(s));
    if (s.k === 'img') {
      const im = document.createElementNS(NS, 'image');
      im.setAttribute('href', s.url);
      im.setAttribute('x', -16); im.setAttribute('y', -16); im.setAttribute('width', 32); im.setAttribute('height', 32);
      im.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      g.appendChild(im);
    } else {
      const def = (window.STICKERS || {})[s.k];
      if (!def) return null;
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', def.d);
      p.setAttribute('fill', s.c || '#ffffff');
      if (def.rule) p.setAttribute('fill-rule', def.rule);
      p.setAttribute('stroke', 'rgba(0,0,0,.35)');
      p.setAttribute('stroke-width', '1');
      p.setAttribute('stroke-linejoin', 'round');
      g.appendChild(p);
    }
    return g;
  }
  function renderStickers(layer, key, interactive) {
    if (!layer) return;
    layer.innerHTML = '';
    (skinOf(key).stickers || []).forEach((s, i) => {
      const n = stickerNode(s);
      if (!n) return;
      n.dataset.i = i;
      layer.appendChild(n);
    });
  }

  function applyAllSkins() {
    $$('.console').forEach((el) => {
      setSkinVars(el, el.dataset.console);
      renderStickers($('.stickers', el), el.dataset.console);
    });
  }

  /* ------------------------------------------------------------ */
  /* Consoles (parte de baixo)                                     */
  /* ------------------------------------------------------------ */
  function buildConsoles() {
    const wrap = $('#consoles');
    wrap.innerHTML = '';
    Object.entries(state.lib.consoles).forEach(([key, con]) => {
      const art = artByKey(artKeyOf(con));
      const el = document.createElement('div');
      el.className = 'console';
      el.dataset.console = key;
      const aspect = art.vb[0] / art.vb[1];
      el.style.width = `calc(var(--console-h) * ${aspect})`;
      el.style.left = `calc(50% - var(--console-h) * ${aspect} / 2)`;
      el.innerHTML = (art.rear || '') + art.base + (art.lid || '');
      wrap.appendChild(el);
    });
    applyAllSkins();
  }

  function updateScreens() {
    const g = state.list[state.sel];
    if (!g) return;
    const unit = $(`.console[data-console="${CSS.escape(g.console)}"]`);
    if (!unit) return;
    $$('image.scr-img', unit).forEach((im) => {
      if (g._cover) im.setAttribute('href', g._cover); else im.removeAttribute('href');
    });
  }

  function updateInfo() {
    const g = state.list[state.sel];
    const title = $('#info-title');
    const meta = $('#info-meta');
    const play = $('#btn-play');
    if (!g) {
      title.textContent = 'Nenhum jogo por aqui';
      const fc = state.lib.consoles[state.filter];
      $('#info-console').textContent = fc ? fc.name : '';
      if (fc) document.documentElement.style.setProperty('--accent', fc.accent);
      title.textContent = fc ? `Nenhum jogo de ${fc.short} ainda` : 'Nenhum jogo por aqui';
      meta.textContent = fc ? `Joga as ROMs na pasta ${fc.romFolder || 'do console'} escolhida e elas aparecem sozinhas` : 'Adicione jogos no games.json';
      play.disabled = true;
      $('#counter').textContent = '';
      $$('.console').forEach((c) => c.classList.toggle('active', !!fc && c.dataset.console === state.filter));
      return;
    }
    const con = state.lib.consoles[g.console];
    document.documentElement.style.setProperty('--accent', con.accent);
    $('#info-console').textContent = con.name;
    title.textContent = g.title;
    meta.classList.remove('warn');
    if (!g.romExists) {
      meta.textContent = g.romFile === '(sem rom)'
        ? `⚠ Ainda sem ROM — ponha o arquivo na pasta ${con.romFolder || 'do console'} que eu acho sozinho`
        : `⚠ ROM não encontrada: ${g.romFile}`;
      meta.classList.add('warn');
    }
    else if (!g.emuExists) { meta.textContent = `⚠ Emulador não encontrado (${g.emuName})`; meta.classList.add('warn'); }
    else meta.textContent = `Roda no ${g.emuName}`;
    play.disabled = !(g.romExists && g.emuExists);
    $('#counter').textContent = `${state.sel + 1} / ${state.list.length}`;
    updateStation(); updateRoomLed();
    $$('.console').forEach((c) => c.classList.toggle('active', c.dataset.console === g.console));
    updateScreens();
  }

  /* ------------------------------------------------------------ */
  /* Animação: gira, encaixa no console e abre o emulador          */
  /* ------------------------------------------------------------ */

  /* Tela Viva: a tela do console acende com o título do jogo e uma barrinha */
  async function bootScreen(g, unit, art) {
    if (cfg().liveScreen === false || !art.screen) { await sleep(950); return; }
    const base = $('svg.base', unit);
    const sc = art.screen;
    const con = state.lib.consoles[g.console];
    const fs = clamp(sc.h * 0.11, 7, 13);
    const maxCh = Math.max(8, Math.floor((sc.w * 0.86) / (fs * 0.6)));
    const lines = [];
    let cur = '';
    String(g.title).split(/\s+/).forEach((w) => {
      if (cur && (cur + ' ' + w).length > maxCh) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
    });
    if (cur) lines.push(cur);
    const shown = lines.slice(0, 3);
    const lh = fs * 1.3;
    const y0 = sc.h * 0.45 - ((shown.length - 1) * lh) / 2;
    const gid = 'bg' + Math.random().toString(36).slice(2, 7);
    const el = document.createElementNS(NS, 'svg');
    el.setAttribute('class', 'boot');
    ['x', 'y'].forEach((k) => el.setAttribute(k, sc[k]));
    el.setAttribute('width', sc.w); el.setAttribute('height', sc.h);
    el.setAttribute('viewBox', `0 0 ${sc.w} ${sc.h}`);
    el.setAttribute('overflow', 'hidden');
    el.innerHTML =
      `<defs><radialGradient id="${gid}" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="${con.accent}" stop-opacity=".55"/><stop offset="1" stop-color="#04050a" stop-opacity="0"/></radialGradient></defs>` +
      `<rect width="${sc.w}" height="${sc.h}" fill="#04050a"/><rect width="${sc.w}" height="${sc.h}" fill="url(#${gid})"/>` +
      `<text class="b-tag" x="${sc.w / 2}" y="${fs * 1.5}" font-size="${fs * 0.62}" fill="${con.accent}" opacity="0">${esc(con.short)}</text>` +
      `<g class="b-title" opacity="0">${shown.map((t, i) => `<text x="${sc.w / 2}" y="${y0 + i * lh}" font-size="${fs}" fill="#fff">${esc(t)}</text>`).join('')}</g>` +
      `<rect x="${sc.w * 0.2}" y="${sc.h * 0.82}" width="${sc.w * 0.6}" height="3" rx="1.5" fill="#fff" opacity=".14"/>` +
      `<rect class="b-bar" x="${sc.w * 0.2}" y="${sc.h * 0.82}" width="${sc.w * 0.6}" height="3" rx="1.5" fill="${con.accent}" style="transform-box:fill-box;transform-origin:0 50%;transform:scaleX(0)"/>`;
    base.appendChild(el);
    const t = (sel) => $(sel, el);
    t('.b-tag').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, fill: 'forwards' });
    await sleep(250);
    t('.b-title').animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 550, easing: 'ease-out', fill: 'forwards' });
    await sleep(450);
    await t('.b-bar').animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 900, easing: 'cubic-bezier(.4,.1,.3,1)', fill: 'forwards' }).finished;
    await sleep(120);
    await el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }).finished;
    await sleep(260);
  }

  async function insertAnimation(g, itemEl) {
    const art = artOf(g);
    const disc = isDisc(g);
    const unit = $(`.console[data-console="${CSS.escape(g.console)}"]`);
    const base = $('svg.base', unit);
    await nextFrame();
    const r = base.getBoundingClientRect();
    const k = r.width / art.vb[0];

    const cartEl = $('.cart', itemEl);
    const cr = cartEl.getBoundingClientRect();
    const start = { x: cr.left + cr.width / 2, y: cr.top + cr.height / 2 };

    const W = disc ? DISC : CART.W;
    const H = disc ? DISC : CART.H;
    const layer = document.createElement('div');
    const slotDisc = disc && !!art.discSlot;   // disco que entra pela fenda (Wii U)
    layer.className = 'ov-layer ' + (disc && !slotDisc ? 'above' : 'below');
    const ov = document.createElement('div');
    ov.className = 'ov';
    ov.style.width = W + 'px';
    ov.style.height = H + 'px';
    ov.appendChild(buildCart(g));
    layer.appendChild(ov);
    document.body.appendChild(layer);

    const T = (x, y, ry = 0, rx = 0, s = 1) =>
      `translate(${x - W / 2}px,${y - H / 2}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${s})`;
    const s0 = viewMode() === 'wheel' ? state.u * 1.35 : clamp(cr.width / W, 0.35, 2);
    ov.style.transform = T(start.x, start.y, 0, 0, s0);
    itemEl.classList.add('lifted');
    state.ins = { layer, ov, unit, itemEl };

    sfx.spin();
    if (!disc || slotDisc) {
      const sx = r.left + art.slot.x * r.width;
      const sTop = r.top + art.slot.y * r.height;
      const s1 = Math.min(1.3, (art.slotW * k) / W);
      const hy = sTop - 34 - (H * s1) / 2;
      await ov.animate([
        { transform: T(start.x, start.y, 0, 0, s0) },
        { transform: T((start.x + sx) / 2, Math.min(start.y, hy) - 60, 360, 0, (s0 + s1) / 2), offset: 0.5 },
        { transform: T(sx, hy, 720, 0, s1) }
      ], { duration: 1200, easing: 'cubic-bezier(.55,.06,.25,1)', fill: 'forwards' }).finished;
      await sleep(180);
      const d = H * s1 * (slotDisc ? 1.02 : 0.84) + 34;
      await ov.animate([
        { transform: T(sx, hy, 720, 0, s1) },
        { transform: T(sx, hy + d, 720, 0, s1) }
      ], { duration: 680, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' }).finished;
    } else {
      const w = art.well;
      const wx = r.left + w.cx * k;
      const wy = r.top + w.cy * k;
      const sT = (2 * w.rx * k * 0.9) / W;
      const sH = sT * 1.3;
      const hy = wy - 170 * Math.max(0.7, k);
      await ov.animate([
        { transform: T(start.x, start.y, 0, 0, s0) },
        { transform: T((start.x + wx) / 2, Math.min(start.y, hy) - 50, 360, 0, (s0 + sH) / 2), offset: 0.5 },
        { transform: T(wx, hy, 720, 0, sH) }
      ], { duration: 1200, easing: 'cubic-bezier(.55,.06,.25,1)', fill: 'forwards' }).finished;
      await ov.animate([
        { transform: T(wx, hy, 720, 0, sH) },
        { transform: T(wx, hy, 720, 75, sT * 1.04) }
      ], { duration: 560, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished;
      await ov.animate([
        { transform: T(wx, hy, 720, 75, sT * 1.04) },
        { transform: T(wx, wy, 720, 75, sT) }
      ], { duration: 640, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' }).finished;
      unit.classList.add('closed');
      await sleep(620);
    }

    sfx.clack();
    base.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(5px)' }, { transform: 'translateY(0)' }], { duration: 240 });
    await sleep(120);
    unit.classList.add('on');
    sfx.power();
    await bootScreen(g, unit, art);
  }

  async function resetInsert() {
    const s = state.ins;
    state.ins = null;
    state.playing = false;
    fade(false);
    if (s) {
      s.unit.classList.remove('on', 'closed');
      $$('.boot', s.unit).forEach((b) => b.remove());
      try { s.ov.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }); } catch (_) { /* ok */ }
      await sleep(380);
      s.layer.remove();
      s.itemEl.classList.remove('lifted');
    }
    state.busy = false;
    document.body.classList.remove('busy');
  }

  async function playSelected() {
    if (state.busy || state.settingsOpen) return;
    const g = state.list[state.sel];
    if (!g) return;
    if (!g.romExists || !g.emuExists) {
      sfx.error();
      toast(g.romExists ? `Emulador não encontrado (${g.emuName}). Instala ele ou confere o caminho no games.json.` : (g.romFile === '(sem rom)' ? `Esse jogo ainda não tem ROM. Joga o arquivo na pasta ${(state.lib.consoles[g.console] || {}).romFolder || 'do console'} e ele aparece sozinho.` : `ROM não encontrada: ${g.romFile}`));
      const it = state.items[state.sel];
      if (it) it.animate([{ translate: '0' }, { translate: '-10px' }, { translate: '10px' }, { translate: '-6px' }, { translate: '0' }], { duration: 320 });
      return;
    }
    state.busy = true;
    document.body.classList.add('busy');
    const item = state.items[state.sel];
    try {
      await insertAnimation(g, item);
      fade(true, `Iniciando ${g.title}…`, g._cover || '');
      await sleep(700);
      state.playing = true;
      const res = await api.launch(g.id);
      if (!res.ok) throw new Error(res.error || 'Falha ao abrir o emulador');
      $('#fade').classList.remove('full');
      $('#fade-text').textContent = `Jogando ${g.title}\nFeche o emulador pra voltar pra estante 😎`;
    } catch (e) {
      sfx.error();
      await resetInsert();
      toast(e.message || String(e), 6000);
    }
  }

  /* ------------------------------------------------------------ */
  /* Entrada: teclado, mouse e controle                            */
  /* ------------------------------------------------------------ */
  window.addEventListener('keydown', (e) => {
    if (!state.lib) {
      if (e.key === 'r' || e.key === 'R') boot();
      return;
    }
    if (state.settingsOpen) {
      if (e.key === 'Escape' || e.key === 's' || e.key === 'S') {
        if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName) && e.key !== 'Escape') return;
        closeSettings();
        e.preventDefault();
      }
      return;
    }
    switch (e.key) {
      case 's': case 'S': openSettings(); break;
      case 'ArrowRight': select(state.sel + 1); break;
      case 'ArrowLeft': select(state.sel - 1); break;
      case 'ArrowUp': if (viewMode() === 'wheel') return; moveSpatial(-1); break;
      case 'ArrowDown': if (viewMode() === 'wheel') return; moveSpatial(1); break;
      case 'g': case 'G': if (viewMode() !== 'gacha') return; gachaSpin(); break;
      case 'Home': select(0); break;
      case 'End': select(state.list.length - 1); break;
      case 'Enter': case ' ': playSelected(); break;
      case 'q': case 'Q': case 'PageUp': cycleFilter(-1); break;
      case 'e': case 'E': case 'PageDown': cycleFilter(1); break;
      case 'F11': api.toggleFullscreen(); break;
      default: return;
    }
    e.preventDefault();
  });

  $('#stage').addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) < 4 && Math.abs(e.deltaX) < 4) return;
    select(state.sel + ((e.deltaY || e.deltaX) > 0 ? 1 : -1));
  }, { passive: true });

  $('#btn-play').addEventListener('click', playSelected);
  $('#btn-quit').addEventListener('click', () => api.quit());
  $('#btn-fs').addEventListener('click', () => api.toggleFullscreen());
  $('#btn-config').addEventListener('click', () => (state.settingsOpen ? closeSettings() : openSettings()));

  /* ------------------------------------------------------------ */
  /* Configurações (painel ⚙) + save.json                          */
  /* ------------------------------------------------------------ */
  function saveSetting(key, value) {
    state.save.settings[key] = value;
    api.patchSave({ settings: { [key]: value } }).catch(() => {});
  }

  function refreshSettingsUI() {
    const s = cfg();
    $$('#settings [data-key]').forEach((el) => {
      const k = el.dataset.key;
      if (el.type === 'checkbox') el.checked = k === 'fullscreen' ? !!s.fullscreen : !!s[k];
      else if (el.type === 'range') el.value = Math.round((s[k] ?? 0.7) * 100);
    });
    $('#set-vol-label').textContent = `${Math.round((s.volume ?? 0.7) * 100)}%`;
    $$('#settings .cards').forEach((g) => {
      $$('.card', g).forEach((c) => c.classList.toggle('sel', c.dataset.value === s[g.dataset.group]));
    });
    $('#set-paths').textContent = `${state.lib.configPath || ''}\n${state.lib.savePath || ''}`.trim();
    $('#set-paths').style.whiteSpace = 'pre-line';
  }


  /* ---------- aba Consoles ---------- */
  const sk = { key: null, sel: -1 };
  const pvEl = () => $('#sk-pv');
  function saveSkin(key) {
    api.patchSave({ consoles: { [key]: state.save.consoles[key] || null } }).catch(() => {});
  }
  function skinSet(mut) {
    const key = sk.key;
    const cur = JSON.parse(JSON.stringify(skinOf(key)));
    mut(cur);
    state.save.consoles = state.save.consoles || {};
    state.save.consoles[key] = cur;
    saveSkin(key);
    applyAllSkins();
    renderPreview();
    syncSkinControls();
  }

  function renderPreview() {
    const key = sk.key;
    if (!key) return;
    const art = artFor(key);
    const html = ((art.rear || '') + art.base).replace(/id="([^"]+)"/g, 'id="$1-pv"').replace(/url\(#([^)]+)\)/g, 'url(#$1-pv)');
    const pv = pvEl();
    pv.innerHTML = html;
    setSkinVars(pv, key);
    $$('.led', pv).forEach((l) => l.classList.add('lit'));
    const cover = (state.all.find((g) => g.console === key && g._cover) || {})._cover;
    $$('image.scr-img', pv).forEach((im) => { if (cover) im.setAttribute('href', cover); });
    const layer = $('.stickers', pv);
    renderStickers(layer, key);
    $$('g', layer).forEach((n) => { if (Number(n.dataset.i) === sk.sel) n.classList.add('picked'); });
    layer.addEventListener('pointerdown', onStickerDown);
  }

  function onStickerDown(e) {
    const node = e.target.closest('g[data-i]');
    if (!node) return;
    const i = Number(node.dataset.i);
    sk.sel = i;
    $$('.stickers g', pvEl()).forEach((n) => n.classList.toggle('picked', n === node));
    syncSkinControls();
    const svg = $('svg.base', pvEl());
    const toLocal = (ev) => {
      const pt = svg.createSVGPoint();
      pt.x = ev.clientX; pt.y = ev.clientY;
      return pt.matrixTransform(svg.getScreenCTM().inverse());
    };
    const st = skinOf(sk.key).stickers[i];
    const p0 = toLocal(e);
    const off = { x: st.x - p0.x, y: st.y - p0.y };
    const vb = artFor(sk.key).vb;
    node.setPointerCapture(e.pointerId);
    node.style.cursor = 'grabbing';
    const move = (ev) => {
      const p = toLocal(ev);
      st.x = Math.round(clamp(p.x + off.x, 4, vb[0] - 4) * 10) / 10;
      st.y = Math.round(clamp(p.y + off.y, 4, vb[1] - 4) * 10) / 10;
      node.setAttribute('transform', stickerTransform(st));
      renderStickers($(`.console[data-console="${CSS.escape(sk.key)}"] .stickers`), sk.key);
    };
    const up = () => {
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerup', up);
      node.style.cursor = '';
      saveSkin(sk.key);
    };
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerup', up);
    e.preventDefault();
  }

  function syncSkinControls() {
    const key = sk.key;
    if (!key) return;
    const c = skinColors(key);
    $('#sk-shell').value = c.shell;
    $('#sk-btn').value = c.btn;
    $('#sk-led').value = c.led;
    $('#sk-hinge').value = c.hinge;
    $$('#sk-pick button').forEach((b) => b.classList.toggle('on', b.dataset.key === key));
    $$('#sk-presets button').forEach((b) => b.classList.toggle('sel', b.dataset.hex.toLowerCase() === c.shell.toLowerCase()));
    const st = (skinOf(key).stickers || [])[sk.sel];
    const ctl = $('#sk-stk-ctl');
    ctl.hidden = !st;
    if (st) {
      $('#sk-stk-size').value = st.size || 100;
      $('#sk-stk-rot').value = st.r || 0;
      $('#sk-stk-color').value = st.c || '#ffffff';
      $('#sk-stk-color').disabled = st.k === 'img';
    }
  }

  function buildStickerPalette() {
    const pal = $('#sk-stk');
    pal.innerHTML = '';
    Object.entries(window.STICKERS || {}).forEach(([k, def]) => {
      const b = document.createElement('button');
      b.title = def.name;
      b.innerHTML = `<svg viewBox="-18 -18 36 36"><path d="${def.d}" fill="#fff"${def.rule ? ` fill-rule="${def.rule}"` : ''}/></svg>`;
      b.addEventListener('click', () => addSticker({ k }));
      pal.appendChild(b);
    });
    (state.stickers || []).forEach((s) => {
      const b = document.createElement('button');
      b.title = s.name;
      const im = document.createElement('img');
      im.src = s.url; im.alt = s.name;
      b.appendChild(im);
      b.addEventListener('click', () => addSticker({ k: 'img', url: s.url }));
      pal.appendChild(b);
    });
  }

  function addSticker(base) {
    const vb = artFor(sk.key).vb;
    skinSet((cur) => {
      cur.stickers = cur.stickers || [];
      const n = cur.stickers.length;
      cur.stickers.push({ ...base, x: Math.round(vb[0] * (0.35 + 0.1 * (n % 4))), y: Math.round(vb[1] * 0.2 + 12 * (n % 3)), size: 100, r: 0, c: '#ffffff' });
      sk.sel = cur.stickers.length - 1;
    });
    sfx.tick();
  }

  function setupSkinPane() {
    if (setupSkinPane.done) return;
    setupSkinPane.done = true;
    const colorInput = (id, field) => $(id).addEventListener('input', (e) => skinSet((c) => { c[field] = e.target.value; }));
    colorInput('#sk-shell', 'shell'); colorInput('#sk-btn', 'btn'); colorInput('#sk-led', 'led'); colorInput('#sk-hinge', 'hinge');
    $('#sk-led-sw').innerHTML = '';
    LED_SW.forEach((hex) => {
      const b = document.createElement('button');
      b.style.background = hex; b.title = 'LED ' + hex;
      b.addEventListener('click', () => { skinSet((c) => { c.led = hex; }); sfx.tick(); });
      $('#sk-led-sw').appendChild(b);
    });
    $('#sk-stk-size').addEventListener('input', (e) => skinSet((c) => { c.stickers[sk.sel].size = Number(e.target.value); }));
    $('#sk-stk-rot').addEventListener('input', (e) => skinSet((c) => { c.stickers[sk.sel].r = Number(e.target.value); }));
    $('#sk-stk-color').addEventListener('input', (e) => skinSet((c) => { c.stickers[sk.sel].c = e.target.value; }));
    $('#sk-stk-del').addEventListener('click', () => { skinSet((c) => { c.stickers.splice(sk.sel, 1); sk.sel = -1; }); sfx.clack(); });
    $('#sk-stk-folder').addEventListener('click', () => api.openStickers());
    $('#sk-reset').addEventListener('click', () => {
      delete state.save.consoles[sk.key];
      saveSkin(sk.key);
      sk.sel = -1;
      applyAllSkins(); renderPreview(); buildPresets(); syncSkinControls();
      sfx.filter();
    });
  }

  function buildPresets() {
    const wrap = $('#sk-presets');
    wrap.innerHTML = '';
    presetsFor(sk.key).forEach(([name, hex]) => {
      const b = document.createElement('button');
      b.dataset.hex = hex;
      b.innerHTML = `<i style="background:${hex}"></i>${esc(name)}`;
      b.addEventListener('click', () => { skinSet((c) => { c.shell = hex; delete c.btn; }); sfx.filter(); });
      wrap.appendChild(b);
    });
  }

  function selectSkinConsole(key) {
    sk.key = key; sk.sel = -1;
    buildPresets();
    renderPreview();
    syncSkinControls();
  }

  async function refreshSkinPane() {
    setupSkinPane();
    try { state.stickers = (await api.listStickers()) || state.stickers; } catch (_) { /* ok */ }
    buildStickerPalette();
    const pick = $('#sk-pick');
    pick.innerHTML = '';
    Object.entries(state.lib.consoles).forEach(([key, con]) => {
      const b = document.createElement('button');
      b.dataset.key = key; b.textContent = con.short;
      b.addEventListener('click', () => { selectSkinConsole(key); sfx.tick(); });
      pick.appendChild(b);
    });
    const cur = state.list[state.sel];
    selectSkinConsole(sk.key && state.lib.consoles[sk.key] ? sk.key : (cur ? cur.console : Object.keys(state.lib.consoles)[0]));
  }

  /* ---------- aba Cartuchos ---------- */
  const CART_STYLES = [
    ['default', 'Padrão', '#6b6f78'], ['clear', 'Translúcido', '#c4d0e6'], ['clear-blue', 'Translúcido azul', '#6aa9ff'],
    ['clear-red', 'Translúcido vermelho', '#ff6a6a'], ['clear-green', 'Translúcido verde', '#5fe08a'], ['clear-purple', 'Translúcido roxo', '#b98aff'],
    ['gold', 'Dourado', '#e3b933'], ['red', 'Vermelho', '#d33b3b'], ['blue', 'Azul', '#3b6fd3'], ['green', 'Verde', '#3fb55a'],
    ['yellow', 'Amarelo', '#f1d230'], ['black', 'Preto', '#2b2c31']
  ];
  function saveGameProp(id, v) {
    state.save.games = state.save.games || {};
    state.save.games[id] = Object.assign(state.save.games[id] || {}, v);
    api.patchSave({ games: { [id]: v } }).catch(() => {});
  }
  function renderCartPane() {
    const list = $('#cart-list');
    list.innerHTML = '';
    const games = state.all.filter((g) => (g.variants && g.variants.length) || g.hasJp);
    if (!games.length) { list.innerHTML = '<div class="row"><span><small>Nenhum jogo tem versão especial cadastrada. Por padrão todo cartucho mostra só a capa. Pra liberar cores de um jogo, põe <code>"variants": ["gold"]</code> nele no games.json.</small></span></div>'; return; }
    games.forEach((g) => {
      const row = document.createElement('div');
      row.className = 'cartrow';
      const cur = gameSave(g).cartStyle || 'default';
      row.innerHTML = `<div class="cr-head"><b>${esc(g.title)}</b><small>${esc(state.lib.consoles[g.console].short)}</small></div>${(g.variants || []).length ? '<div class="cr-sw"></div>' : ''}` +
        (g.hasJp ? '<label>Usar a capa da versão japonesa <input type="checkbox" class="switch"></label>' : '');
      const sw = $('.cr-sw', row);
      if (sw) {
      CART_STYLES.filter(([k]) => k === 'default' || (g.variants || []).includes(k)).forEach(([k, name, col]) => {
        const b = document.createElement('button');
        b.title = name; b.style.background = col;
        if (k.startsWith('clear')) b.classList.add('glass');
        if (k === cur) b.classList.add('sel');
        b.addEventListener('click', () => {
          saveGameProp(g.id, { cartStyle: k === 'default' ? null : k });
          renderView(); renderCartPane(); sfx.tick();
        });
        sw.appendChild(b);
      });
      }
      const cb = $('input', row);
      if (cb) {
        cb.checked = gameSave(g).region === 'jp';
        cb.addEventListener('input', () => {
          saveGameProp(g.id, { region: cb.checked ? 'jp' : 'us' });
          g._cover = null;
          api.getCover(g.id, variantOf(g)).then((url) => {
            if (url) applyCover(g, url); else toast('Não achei essa capa na internet 😕 Dá pra pôr a sua em covers\\' + g.id + (cb.checked ? '-jp' : '') + '.png', 6000);
          }).catch(() => {});
          sfx.filter();
        });
      }
      list.appendChild(row);
    });
  }

  /* ---------- aba Emuladores ---------- */
  function renderEmulators() {
    const wrap = $('#emu-list');
    wrap.innerHTML = '';
    state.save.emulators = state.save.emulators || {};
    (state.lib.emulators || []).forEach((e) => {
      const o = state.save.emulators[e.id] || {};
      const cons = (e.consoles || []).map((k) => (state.lib.consoles[k] || {}).short || k).join(', ');
      const div = document.createElement('div');
      div.className = 'emu';
      div.innerHTML =
        `<div class="emu-head"><span class="dot ${e.exists ? 'ok' : ''}"></span><h3>${esc(e.name)}</h3><small>${e.exists ? 'encontrado' : 'NÃO encontrado'}${cons ? ' · ' + esc(cons) : ''}</small></div>` +
        `<div class="emu-path">${esc(e.exe)}</div>` +
        `<label class="row"><span><b>Tela cheia ao jogar</b><small>${e.hasFullscreenArgs ? 'Abre o jogo já em tela cheia.' : 'Esse emulador não tem <code>fullscreenArgs</code> no games.json.'}</small></span><input type="checkbox" class="switch" data-f ${e.hasFullscreenArgs ? '' : 'disabled'}></label>` +
        `<div class="row"><span><b>Argumentos extras</b><small>Entram antes do arquivo do jogo. Ex.: <code>--user-dir "D:\\saves"</code></small></span><input type="text" data-a placeholder="(nenhum)" spellcheck="false"></div>` +
        `<div class="emu-btns"><button class="btn" data-open ${e.exists ? '' : 'disabled'}>Abrir ${esc(e.name)}</button><button class="btn" data-reveal ${e.exists ? '' : 'disabled'}>Mostrar na pasta</button></div>`;
      const f = $('[data-f]', div), a = $('[data-a]', div);
      f.checked = !!o.fullscreen;
      a.value = o.extraArgs || '';
      const patch = (v) => {
        state.save.emulators[e.id] = Object.assign(state.save.emulators[e.id] || {}, v);
        api.patchSave({ emulators: { [e.id]: v } }).catch(() => {});
      };
      f.addEventListener('input', () => { patch({ fullscreen: f.checked }); sfx.tick(); });
      a.addEventListener('input', () => patch({ extraArgs: a.value }));
      $('[data-open]', div).addEventListener('click', async () => {
        const r = await api.openEmulator(e.id);
        if (r && r.ok) toast(`${e.name} aberto. Feche ele pra voltar pra estante 😎`, 3500);
        else { sfx.error(); toast((r && r.error) || 'Não deu pra abrir o emulador', 6000); }
      });
      $('[data-reveal]', div).addEventListener('click', () => api.revealEmulator(e.id));
      wrap.appendChild(div);
    });
    if (!(state.lib.emulators || []).length) wrap.innerHTML = '<div class="row"><span><b>Nenhum emulador</b><small>Cadastre no games.json, na seção "emulators".</small></span></div>';
  }

  /* Procura jogos/emuladores novos sem precisar reiniciar (botão e ao voltar pra janela) */
  const libSig = (lib) => lib.games.map((g) => `${g.id}${g.romExists ? 1 : 0}${g.emuExists ? 1 : 0}`).join('|') + (lib.emulators || []).map((e) => e.exists ? 1 : 0).join('');
  let rescanning = false;
  async function rescan(manual) {
    if (rescanning || !state.lib || state.busy || state.playing) return;
    rescanning = true;
    try {
      const lib = await api.getLibrary();
      if (!lib.ok) { if (manual) toast(lib.message || 'Não consegui ler a biblioteca'); return; }
      if (libSig(lib) === libSig({ games: state.all, emulators: state.lib.emulators })) { if (manual) toast('Nada novo por aqui 👌', 2400); return; }
      const cur = state.list[state.sel];
      const before = state.all.length;
      init(lib);
      if (cur) { const i = state.list.findIndex((g) => g.id === cur.id); if (i > 0) select(i); }
      if (settingsOpenNow()) { renderEmulators(); }
      toast(lib.games.length > before ? `Achei ${lib.games.length - before} jogo(s) novo(s)! 🎉` : 'Biblioteca atualizada ✔', 3200);
    } catch (_) { /* ok */ } finally { rescanning = false; }
  }
  const settingsOpenNow = () => state.settingsOpen;
  window.addEventListener('focus', () => setTimeout(() => rescan(false), 400));

  function openSettings() {
    if (state.busy || !state.lib) return;
    refreshSettingsUI();
    refreshSkinPane();
    renderEmulators();
    renderCartPane();
    state.settingsOpen = true;
    $('#settings').classList.remove('off');
    sfx.filter();
  }
  function closeSettings() {
    state.settingsOpen = false;
    $('#settings').classList.add('off');
    sfx.tick();
  }

  function setupSettings() {
    if (setupSettings.done) return;
    setupSettings.done = true;
    $('#set-close').addEventListener('click', closeSettings);
    $('#settings').addEventListener('mousedown', (e) => { if (e.target.id === 'settings') closeSettings(); });
    $$('#settings .tabs button').forEach((b) => b.addEventListener('click', () => {
      $$('#settings .tabs button').forEach((x) => x.classList.toggle('active', x === b));
      $$('#settings section').forEach((p) => { p.hidden = p.dataset.pane !== b.dataset.tab; });
      sfx.tick();
    }));
    $$('#settings [data-key]').forEach((el) => el.addEventListener('input', () => {
      const k = el.dataset.key;
      if (el.type === 'checkbox') {
        saveSetting(k, el.checked);
        onSettingChanged(k);
        if (k === 'fullscreen') api.setFullscreen(el.checked);
        if (k === 'sound' && el.checked) sfx.power();
      } else if (el.type === 'range') {
        saveSetting(k, Number(el.value) / 100);
        $('#set-vol-label').textContent = `${el.value}%`;
        sfx.tick();
      }
    }));
    $$('#settings .cards').forEach((g) => g.addEventListener('click', (e) => {
      const c = e.target.closest('.card');
      if (!c || c.disabled) return;
      saveSetting(g.dataset.group, c.dataset.value);
      onSettingChanged(g.dataset.group);
      refreshSettingsUI();
      sfx.filter();
    }));
    $('#btn-open-config').addEventListener('click', () => api.openConfig());
    $('#btn-rescan').addEventListener('click', () => rescan(true));
  }
  window.addEventListener('resize', () => { layout(); sizeFx(); });

  const held = {};
  function press(name, on, cb, rep = 0) {
    const now = performance.now();
    if (on) {
      if (!held[name]) { held[name] = rep ? now + 380 : Infinity; cb(); }
      else if (rep && now >= held[name]) { held[name] = now + rep; cb(); }
    } else held[name] = 0;
  }
  function pollPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const p = Array.from(pads).find((x) => x && x.connected);
    if (p && state.lib && !state.busy && !state.settingsOpen) {
      const b = (i) => !!(p.buttons[i] && p.buttons[i].pressed);
      const ax = p.axes[0] || 0;
      press('right', b(15) || ax > 0.55, () => select(state.sel + 1), 170);
      press('left', b(14) || ax < -0.55, () => select(state.sel - 1), 170);
      press('a', b(0), playSelected);
      press('lb', b(4), () => cycleFilter(-1));
      press('rb', b(5), () => cycleFilter(1));
    }
    requestAnimationFrame(pollPad);
  }
  window.addEventListener('gamepadconnected', (e) => toast(`Controle conectado: ${e.gamepad.id.split('(')[0].trim()} 🎮`, 2600));

  /* ------------------------------------------------------------ */
  /* Unidade externa ausente                           */
  /* ------------------------------------------------------------ */
  function showClosed(lib) {
    const c = $('#closed');
    const t = $('#closed-title');
    const sub = $('#closed-sub');
    t.classList.toggle('err', lib.reason === 'config-error');
    if (lib.reason === 'config-error') {
      t.textContent = 'Eita! O games.json deu ruim';
      sub.textContent = lib.message || '';
    } else {
      t.textContent = lib.message || 'Unidade de jogos não encontrada.';
      sub.textContent = lib.label ? `Procurando a unidade “${lib.label}”…` : 'Confira as pastas em ⚙ > Geral > Assistente de configuração.';
    }
    c.classList.remove('off');
    fade(false);
  }

  /* ------------------------------------------------------------ */
  /* Assistente de primeira execução                               */
  /* ------------------------------------------------------------ */
  const ob = { st: null, info: null };
  const shortPath = (p) => (p && p.length > 58 ? p.slice(0, 20) + '…' + p.slice(-34) : p || '');

  async function obRefresh() {
    const st = ob.st;
    $('#ob-ext').hidden = st.storage !== 'external';
    $$('#ob-storage .ob-opt').forEach((b) => b.classList.toggle('on', b.dataset.value === st.storage));
    $('#ob-emus').value = st.emulatorsDir || '';
    $('#ob-roms').value = st.romsDir || '';
    const pv = await api.onboardingPreview({ emulatorsDir: st.emulatorsDir, romsDir: st.romsDir, romDirs: st.romDirs, emulatorExes: st.emulatorExes });
    if (!pv || pv.error) return;
    if (st.storage === 'external' && !$('#ob-label').value && pv.driveLabel) { $('#ob-label').value = pv.driveLabel; st.driveLabel = pv.driveLabel; }
    $('#ob-emu-list').innerHTML = pv.emulators.map((e) => `<div class="ob-item ${e.exe ? 'ok' : ''}"><span>${e.exe ? '✔' : '•'} <b>${esc(e.name)}</b><small>${e.exe ? esc(shortPath(e.exe)) : 'não encontrado'}</small></span><button class="btn" data-emu="${esc(e.id)}">Escolher .exe…</button></div>`).join('');
    $('#ob-con-list').innerHTML = pv.consoles.map((c) => `<div class="ob-item ${c.count ? 'ok' : ''}"><span>${c.count ? '✔' : '•'} <b>${esc(c.name)}</b><small>${c.dir ? esc(shortPath(c.dir)) + ' · ' + c.count + ' jogo(s)' : 'sem pasta'}</small></span><button class="btn" data-con="${esc(c.key)}">Escolher pasta…</button></div>`).join('');
  }

  async function showOnboarding(edit) {
    const info = await api.onboardingInfo();
    if (!info || info.error) return;
    ob.info = info;
    ob.edit = !!edit;
    ob.st = { storage: 'local', driveLabel: '', emulatorsDir: '', romsDir: '', romDirs: {}, emulatorExes: {}, ...(info.settings.onboardingDone ? info.settings : {}) };
    $('#ob-title').textContent = edit ? 'Configuração' : 'Bem-vindo! Vamos configurar?';
    $('#ob-skip').textContent = edit ? 'Cancelar' : 'Pular por enquanto';
    $('#ob-label').value = ob.st.driveLabel || '';
    try {
      const drives = await api.listDrives();
      $('#ob-drives').innerHTML = '<option value="">Unidades detectadas…</option>' + (drives || []).map((d) => `<option value="${esc(d.label)}">${esc(d.letter)} ${esc(d.label || '(sem nome)')}</option>`).join('');
    } catch (_) { /* sem lista de unidades */ }
    $('#onboarding').classList.remove('off');
    $('#closed').classList.add('off');
    obRefresh();
  }

  function setupOnboarding() {
    $$('#ob-storage .ob-opt').forEach((b) => b.addEventListener('click', () => { ob.st.storage = b.dataset.value; obRefresh(); }));
    $('#ob-label').addEventListener('input', (e) => { ob.st.driveLabel = e.target.value; });
    $('#ob-drives').addEventListener('change', (e) => { if (e.target.value) { $('#ob-label').value = e.target.value; ob.st.driveLabel = e.target.value; } });
    $('#ob-pick-emus').addEventListener('click', async () => { const p = await api.pickFolder({ title: 'Pasta dos emuladores', defaultPath: ob.st.emulatorsDir }); if (p) { ob.st.emulatorsDir = p; obRefresh(); } });
    $('#ob-pick-roms').addEventListener('click', async () => { const p = await api.pickFolder({ title: 'Pasta principal das ROMs', defaultPath: ob.st.romsDir }); if (p) { ob.st.romsDir = p; ob.st.romDirs = {}; obRefresh(); } });
    $('#ob-emu-list').addEventListener('click', async (e) => {
      const id = e.target.dataset && e.target.dataset.emu;
      if (!id) return;
      const p = await api.pickFile({ title: 'Escolha o executável do emulador' });
      if (p) { ob.st.emulatorExes[id] = p; obRefresh(); }
    });
    $('#ob-con-list').addEventListener('click', async (e) => {
      const key = e.target.dataset && e.target.dataset.con;
      if (!key) return;
      const p = await api.pickFolder({ title: 'Pasta das ROMs deste console' });
      if (p) { ob.st.romDirs[key] = p; obRefresh(); }
    });
    const finish = async (skip) => {
      const st = ob.st;
      const letter = [st.emulatorsDir, st.romsDir, ...Object.values(st.romDirs || {})].find((x) => /^[a-zA-Z]:/.test(x || ''));
      await api.onboardingSave({ skip, ...st, driveLetter: letter ? letter.slice(0, 2) : '' });
      location.reload();
    };
    $('#ob-done').addEventListener('click', () => finish(false));
    $('#ob-skip').addEventListener('click', () => { if (ob.edit) $('#onboarding').classList.add('off'); else finish(true); });
    const b = $('#btn-onboarding');
    if (b) b.addEventListener('click', () => { closeSettings(); showOnboarding(true); });
  }

  /* ------------------------------------------------------------ */
  /* Boot                                                          */
  /* ------------------------------------------------------------ */
  function init(lib) {
    state.lib = lib;
    state.save = lib.save || { settings: { ...DEFAULT_SETTINGS }, games: {} };
    state.save.consoles = state.save.consoles || {};
    state.save.emulators = state.save.emulators || {};
    state.stickers = lib.stickers || [];
    state.save.settings = { ...DEFAULT_SETTINGS, ...state.save.settings };
    setupSettings();
    state.all = sortGames(lib.games.map((g) => ({ ...g, _cover: g.cover || null })));
    state.filter = 'all';
    state.list = state.all.slice();
    state.sel = 0;
    state.busy = false;
    buildConsoles();
    buildFilters();
    renderView();
    loadCovers();
    applyScene();
    applyTod();
    startFx();
    if (!state.booted) {
      state.booted = true;
      const fs = state.save.settings.fullscreen;
      if (fs === true || (fs === null && lib.settings && lib.settings.fullscreen)) api.setFullscreen(true);
    }
  }

  async function boot() {
    clearTimeout(state.bootTimer);
    let lib;
    try { lib = await api.getLibrary(); } catch (e) { lib = { ok: false, reason: 'config-error', message: String(e) }; }
    if (!lib.ok && lib.reason === 'onboarding') {
      state.lib = null;
      showOnboarding(false);
      return;
    }
    if (!lib.ok) {
      state.lib = null;
      showClosed(lib);
      state.bootTimer = setTimeout(boot, 2500);
      return;
    }
    if (!state.lib) {
      init(lib);
      $('#closed').classList.add('off');
    }
  }

  function tickClock() {
    $('#clock').textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  tickClock();
  setInterval(tickClock, 15000);

  api.onEmulatorExit(async (d) => {
    if (!state.playing) return;
    if (d && d.quick) toast(`O emulador fechou rapidinho (código ${d.code}). Confere os caminhos no games.json 🤔`, 7000);
    await resetInsert();
  });

  requestAnimationFrame(pollPad);
  setupOnboarding();
  boot();

  // Gancho pra testes visuais no navegador (não afeta o uso normal)
  window.__gamehub = { state, onSettingChanged, resetInsert, renderView, applyScene, applyTod, startFx, gachaSpin, select, setFilter, playSelected, insertAnimation, resetInsert };
})();
