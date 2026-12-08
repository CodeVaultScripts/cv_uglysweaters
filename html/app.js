(() => {
  // ---------------------------------------------------------------- NUI plumbing
  const host = window.parent !== window ? window.parent : null;
  let RES = null;
  try { RES = host && typeof host.GetParentResourceName === 'function' ? host.GetParentResourceName() : null; } catch (e) { RES = null; }
  if (!RES && typeof window.GetParentResourceName === 'function') RES = window.GetParentResourceName();

  async function post(evt, data) {
    if (!RES) return Mock.handle(evt, data);
    try {
      const r = await fetch(`https://${RES}/${evt}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data || {}) });
      return await r.json();
    } catch (e) { return null; }
  }

  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = (n) => '$' + Math.round(n || 0).toLocaleString('en-US');

  let STR = {};
  const S = (k, vars) => {
    let s = STR[k] ?? k;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, key) => (vars[key] ?? m));
    return s;
  };
  function applyStrings() {
    document.querySelectorAll('[data-s]').forEach((el) => { el.textContent = S(el.dataset.s); });
    $('#name').placeholder = S('ui_name_placeholder');
  }

  function toast(msg, bad) {
    if (!msg) return;
    const t = $('#toast');
    t.textContent = msg;
    t.classList.toggle('bad', !!bad);
    t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
  }

  // ---------------------------------------------------------------- state
  let SIZE = 512;
  let cfg = { maxCopies: 10, maxDesigns: 15, nameMin: 3, nameMax: 28, iconCrop: { x: 0.52, y: 0.33, w: 0.46, h: 0.46 } };
  let designs = [];
  let blanks = 0;
  let open = null; // 'editor' | 'shop'

  const COLORS = ['#b3202a', '#e43a3a', '#f2f0ea', '#1f6b3a', '#3d9a52', '#e2b04a', '#7a4a22', '#1d3f7a', '#4ea6d8', '#141518', '#8a8f98', '#f29bb8'];
  const BASES = ['#f4f3ef', '#b3202a', '#1f6b3a', '#1d3f7a', '#e8e1cf', '#141518', '#6b6f78'];

  const st = {
    tool: 'brush',
    color: COLORS[0],
    base: BASES[0],
    size: 18,
    angle: 0,
    stamp: 'snowflake',
    band: 'zigzag',
    text: 'HO HO HO',
    mirror: false,
    link: true,
    lights: 'multi',
    guide: true,
    knit: true,
  };

  // layers
  const paint = document.createElement('canvas');
  const pctx = paint.getContext('2d', { willReadFrequently: true });
  const knitTile = document.createElement('canvas');
  let guideImg = null;
  let shadeImg = null;
  let parts = null;
  let part = 'all';
  const PART_ORDER = ['front', 'back', 'lsleeve', 'rsleeve'];
  const full = document.createElement('canvas');
  const fctx = full.getContext('2d');
  function region() {
    const r = part !== 'all' && parts && parts[part];
    if (!r) return { x: 0, y: 0, w: SIZE, h: SIZE };
    return { x: Math.round(r[0] * SIZE), y: Math.round(r[1] * SIZE), w: Math.round(r[2] * SIZE), h: Math.round(r[3] * SIZE) };
  }

  const view = $('#view'), vctx = view.getContext('2d');
  const ghost = $('#ghost'), gctx = ghost.getContext('2d');

  function resize(n) {
    SIZE = n;
    [paint, view, ghost, full].forEach((c) => { c.width = SIZE; c.height = SIZE; });
    buildKnit();
  }

  let knitBuilt = false;
  function buildKnit() {
    knitBuilt = true;
    const cell = Math.max(4, Math.round(SIZE / 64));
    knitTile.width = SIZE; knitTile.height = SIZE;
    const k = knitTile.getContext('2d');
    k.fillStyle = '#fff'; k.fillRect(0, 0, SIZE, SIZE);
    for (let y = 0; y < SIZE; y += cell) {
      for (let x = 0; x < SIZE; x += cell) {
        const h = cell / 2;
        const g1 = k.createLinearGradient(x, y, x + h, y + cell);
        g1.addColorStop(0, '#d8d8d8'); g1.addColorStop(1, '#a8a8a8');
        k.fillStyle = g1;
        k.beginPath(); k.moveTo(x, y); k.lineTo(x + h, y + cell * 0.55); k.lineTo(x + h, y + cell); k.lineTo(x, y + cell * 0.45); k.fill();
        const g2 = k.createLinearGradient(x + cell, y, x + h, y + cell);
        g2.addColorStop(0, '#e6e6e6'); g2.addColorStop(1, '#b4b4b4');
        k.fillStyle = g2;
        k.beginPath(); k.moveTo(x + cell, y); k.lineTo(x + h, y + cell * 0.55); k.lineTo(x + h, y + cell); k.lineTo(x + cell, y + cell * 0.45); k.fill();
      }
    }
  }

  // ---------------------------------------------------------------- compositing
  function composite(ctx, { knit = st.knit, guide = false } = {}) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = st.base;
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.drawImage(paint, 0, 0);
    if (knit) {
      ctx.globalCompositeOperation = 'multiply';
      if (shadeImg) {
        ctx.drawImage(shadeImg, 0, 0, SIZE, SIZE);
        ctx.globalAlpha = 0.55;
      }
      ctx.drawImage(knitTile, 0, 0);
      ctx.globalAlpha = 1;
    }
    if (guide) {
      ctx.globalCompositeOperation = 'source-over';
      if (guideImg) {
        ctx.globalAlpha = 0.3;
        ctx.drawImage(guideImg, 0, 0, SIZE, SIZE);
        if (parts && part === 'all') {
          ctx.globalAlpha = 0.75;
          ctx.fillStyle = '#fff';
          ctx.strokeStyle = 'rgba(0,0,0,.6)';
          ctx.lineWidth = SIZE / 256;
          ctx.font = `700 ${Math.round(SIZE / 30)}px "Space Grotesk", Arial, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          PART_ORDER.forEach((k) => {
            const r = parts[k];
            if (!r) return;
            const t = S('ui_p_' + k).toUpperCase(), x = (r[0] + r[2] / 2) * SIZE, y = (r[1] + r[3] / 2) * SIZE;
            ctx.strokeText(t, x, y); ctx.fillText(t, x, y);
          });
        }
      } else if (pedPreview) {
        ctx.globalAlpha = 0.18;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.setLineDash([6, 6]);
        for (let i = 1; i < 4; i++) {
          const p = (SIZE / 4) * i + 0.5;
          ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, SIZE); ctx.moveTo(0, p); ctx.lineTo(SIZE, p); ctx.stroke();
        }
      } else {
        const h = SIZE / 2, sl = SIZE * 0.75;
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = Math.max(1, SIZE / 512);
        ctx.setLineDash([SIZE / 64, SIZE / 64]);
        ctx.beginPath();
        ctx.moveTo(h, 0); ctx.lineTo(h, SIZE);
        ctx.moveTo(0, sl); ctx.lineTo(SIZE, sl);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = '#fff';
        ctx.font = `700 ${Math.round(SIZE / 40)}px "Space Grotesk", Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const pad = SIZE / 64;
        ctx.fillText(S('ui_g_front'), h / 2, pad);
        ctx.fillText(S('ui_g_back'), h + h / 2, pad);
        ctx.fillText(S('ui_g_lsleeve'), h / 2, sl + pad);
        ctx.fillText(S('ui_g_rsleeve'), h + h / 2, sl + pad);
      }
    }
    ctx.restore();
  }

  let previewDirty = false;
  let pedPreview = false;
  const tex3d = document.createElement('canvas');
  const t3ctx = tex3d.getContext('2d');
  function render() {
    composite(fctx, { guide: st.guide });
    const r = region();
    if (view.width !== r.w || view.height !== r.h) { view.width = ghost.width = r.w; view.height = ghost.height = r.h; }
    vctx.drawImage(full, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
    if (tex3d.width !== SIZE) { tex3d.width = SIZE; tex3d.height = SIZE; }
    composite(t3ctx, { guide: false });
    SweaterPreview.update();
    previewDirty = true;
  }

  const out = document.createElement('canvas');
  const octx = out.getContext('2d', { willReadFrequently: true });
  function exportImage(type, q) {
    out.width = SIZE; out.height = SIZE;
    composite(octx, { guide: false });
    return out.toDataURL(type, q);
  }

  setInterval(() => {
    if (open !== 'editor' || !pedPreview || !previewDirty) return;
    previewDirty = false;
    post('preview', { image: exportImage('image/jpeg', 0.85) });
  }, 350);

  // ---------------------------------------------------------------- history
  let undo = [], redo = [];
  function snapshot() { return { img: pctx.getImageData(0, 0, SIZE, SIZE), base: st.base }; }
  function pushUndo() {
    undo.push(snapshot());
    if (undo.length > 30) undo.shift();
    redo = [];
    syncHistory();
  }
  function restore(s) {
    pctx.putImageData(s.img, 0, 0);
    st.base = s.base;
    SweaterPreview.setBase(st.base);
    drawBaseSwatches();
    render();
  }
  function doUndo() { if (!undo.length) return; redo.push(snapshot()); restore(undo.pop()); syncHistory(); }
  function doRedo() { if (!redo.length) return; undo.push(snapshot()); restore(redo.pop()); syncHistory(); }
  function syncHistory() {
    const u = $('#tools [data-act=undo]'), r = $('#tools [data-act=redo]');
    if (u) u.disabled = !undo.length;
    if (r) r.disabled = !redo.length;
  }

  // ---------------------------------------------------------------- tools UI
  const ICON = {
    brush: '<path d="M4 20c3 0 5-1.5 5-4a3 3 0 0 0-3-3c-2 0-3 1.5-3 3.5V20z"/><path d="M9 13 19.5 2.5a1.5 1.5 0 0 1 2 2L11 15"/>',
    eraser: '<path d="m7 21-4-4a2 2 0 0 1 0-3l10-10a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3l-8 9"/><path d="M7 21h13"/><path d="m5 12 7 7"/>',
    fill: '<path d="m19 11-8-8-8.5 8.5a2 2 0 0 0 0 3l5 5a2 2 0 0 0 3 0z"/><path d="M5 2l5 5"/><path d="M2 13h15"/><path d="M22 20a2 2 0 1 1-4 0c0-1.6 2-4 2-4s2 2.4 2 4z"/>',
    stamp: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
    band: '<path d="M3 6h18M3 18h18"/><path d="m3 14 3-4 3 4 3-4 3 4 3-4 3 4"/>',
    text: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
    picker: '<path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3z"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
    redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',
    mirror: '<path d="M12 3v18"/><path d="M8 7 3 12l5 5V7zM16 7l5 5-5 5V7z"/>',
    guide: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v18"/>',
    knit: '<path d="m4 6 4 5 4-5 4 5 4-5"/><path d="m4 13 4 5 4-5 4 5 4-5"/>',
    lights: '<path d="M2 5c5 5 15 5 20 0"/><path d="M7 8v2M12 9.5v2M17 8v2"/><path d="M7 10c-1.5 2-1.5 5 0 6 1.5-1 1.5-4 0-6zM12 11.5c-1.5 2-1.5 5 0 6 1.5-1 1.5-4 0-6zM17 10c-1.5 2-1.5 5 0 6 1.5-1 1.5-4 0-6z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    clear: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24">${ICON[k]}</svg>`;

  const TOOLS = ['brush', 'lights', 'eraser', 'fill', 'stamp', 'band', 'text', 'picker'];
  const LABEL = { lights: 'ui_lights', brush: 'ui_brush', eraser: 'ui_eraser', fill: 'ui_fill', stamp: 'ui_stamp', band: 'ui_band', text: 'ui_text', picker: 'ui_picker' };

  function drawTools() {
    const t = $('#tools');
    t.innerHTML =
      TOOLS.map((k) => `<button class="tool ${st.tool === k ? 'on' : ''}" data-tool="${k}" title="${esc(S(LABEL[k]))}">${svg(k)}<span>${esc(S(LABEL[k]))}</span></button>`).join('') +
      '<hr>' +
      `<button class="tool" data-act="undo" title="${esc(S('ui_undo'))}">${svg('undo')}<span>${esc(S('ui_undo'))}</span></button>` +
      `<button class="tool" data-act="redo" title="${esc(S('ui_redo'))}">${svg('redo')}<span>${esc(S('ui_redo'))}</span></button>` +
      '<hr>' +
      `<button class="tool toggle ${st.mirror ? 'on' : ''}" data-act="mirror">${svg('mirror')}<span>${esc(S('ui_mirror'))}</span></button>` +
      `<button class="tool toggle ${st.link ? 'on' : ''}" data-act="link" title="${esc(S('ui_link_tip'))}">${svg('link')}<span>${esc(S('ui_link'))}</span></button>` +
      `<button class="tool toggle ${st.guide ? 'on' : ''}" data-act="guide">${svg('guide')}<span>${esc(S('ui_guide'))}</span></button>` +
      `<button class="tool toggle ${st.knit ? 'on' : ''}" data-act="knit">${svg('knit')}<span>${esc(S('ui_knitlook'))}</span></button>` +
      '<hr>' +
      `<button class="tool" data-act="clear">${svg('clear')}<span>${esc(S('ui_clear'))}</span></button>`;
    syncHistory();
  }

  let clearArmed = false;
  $('#tools').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tool) { st.tool = b.dataset.tool; drawTools(); drawOpts(); clearGhost(); return; }
    const a = b.dataset.act;
    if (a === 'undo') doUndo();
    else if (a === 'redo') doRedo();
    else if (a === 'mirror' || a === 'guide' || a === 'knit' || a === 'link') {
      st[a] = !st[a];
      b.classList.toggle('on', st[a]);
      render();
    } else if (a === 'clear') {
      if (!clearArmed) {
        clearArmed = true;
        toast(S('ui_confirm_clear'));
        setTimeout(() => { clearArmed = false; }, 2500);
        return;
      }
      clearArmed = false;
      pushUndo();
      pctx.clearRect(0, 0, SIZE, SIZE);
      render();
    }
  });

  function stampThumb(s, px = 26) {
    const c = document.createElement('canvas');
    c.width = px * 2; c.height = px * 2;
    const x = c.getContext('2d');
    x.scale(c.width / 100, c.height / 100);
    x.fillStyle = x.strokeStyle = '#1f5a3a';
    s.draw(x, s.multi ? '#d7262b' : '#1f5a3a');
    return c;
  }

  function bandThumb(b) {
    const c = document.createElement('canvas');
    c.width = 88; c.height = 44;
    drawBand(c.getContext('2d'), b, 22, 30, 88, '#1f5a3a');
    return c;
  }

  function drawOpts() {
    const o = $('#opts');
    const t = st.tool;
    let html = '';
    if (t !== 'fill' && t !== 'picker') {
      const label = t === 'band' ? 'ui_size' : 'ui_size';
      html += `<div class="opt"><span class="lbl">${esc(S(label))}</span><input class="range" type="range" id="size" min="2" max="${t === 'stamp' ? 260 : 120}" value="${st.size}"><output id="sizeOut">${st.size}</output></div>`;
    }
    if (t === 'stamp' || t === 'text') {
      html += `<div class="opt"><span class="lbl">${esc(S('ui_angle'))}</span><input class="range" type="range" id="angle" min="-180" max="180" value="${st.angle}"><output id="angleOut">${st.angle}°</output></div>`;
    }
    if (t === 'text') {
      html += `<div class="opt grow"><input type="text" class="textIn" id="textIn" maxlength="24" value="${esc(st.text)}" placeholder="${esc(S('ui_text_placeholder'))}"></div>`;
    }
    o.innerHTML = html;

    if (t === 'stamp') {
      const wrap = document.createElement('div');
      wrap.className = 'chips';
      STAMPS.forEach((s) => {
        const b = document.createElement('button');
        b.className = 'chip' + (st.stamp === s.id ? ' on' : '');
        b.title = s.id;
        b.appendChild(stampThumb(s));
        b.onclick = () => { st.stamp = s.id; drawOpts(); };
        wrap.appendChild(b);
      });
      o.appendChild(wrap);
    }
    if (t === 'lights') {
      const wrap = document.createElement('div');
      wrap.className = 'chips';
      Object.keys(LIGHT_SETS).forEach((id) => {
        const b = document.createElement('button');
        b.className = 'chip wide' + (st.lights === id ? ' on' : '');
        b.title = S('ui_lights_' + id);
        const c = document.createElement('canvas');
        c.width = 88; c.height = 44;
        const x = c.getContext('2d');
        x.strokeStyle = '#2e6b3e'; x.lineWidth = 2;
        x.beginPath(); x.moveTo(0, 10); x.quadraticCurveTo(44, 26, 88, 10); x.stroke();
        const cols = LIGHT_SETS[id] || [st.color];
        [14, 34, 54, 74].forEach((px, i) => drawBulb(x, { x: px, y: 14 + Math.sin((px / 88) * Math.PI) * 6 }, 1, cols[i % cols.length]));
        b.appendChild(c);
        b.onclick = () => { st.lights = id; drawOpts(); };
        wrap.appendChild(b);
      });
      o.appendChild(wrap);
    }
    if (t === 'band') {
      const wrap = document.createElement('div');
      wrap.className = 'chips';
      BANDS.forEach((bd) => {
        const b = document.createElement('button');
        b.className = 'chip wide' + (st.band === bd.id ? ' on' : '');
        b.title = bd.id;
        b.appendChild(bandThumb(bd));
        b.onclick = () => { st.band = bd.id; drawOpts(); };
        wrap.appendChild(b);
      });
      o.appendChild(wrap);
    }

    const size = $('#size');
    if (size) size.oninput = () => { st.size = +size.value; $('#sizeOut').textContent = st.size; };
    const ang = $('#angle');
    if (ang) ang.oninput = () => { st.angle = +ang.value; $('#angleOut').textContent = st.angle + '°'; };
    const ti = $('#textIn');
    if (ti) {
      ti.oninput = () => { st.text = ti.value; };
      ti.onkeydown = (e) => e.stopPropagation();
    }
    if (open === 'editor') requestAnimationFrame(fit);
  }

  function drawSwatches() {
    const custom = !COLORS.includes(st.color);
    $('#swatches').innerHTML = COLORS.map((c) => `<span class="sw ${st.color === c ? 'on' : ''}" data-c="${c}" style="background:${c}"></span>`).join('');
    $('.custom').classList.toggle('on', custom);
    if (custom) $('#customDot').style.background = st.color;
  }
  function drawBaseSwatches() {
    $('#baseSwatches').innerHTML = BASES.map((c) => `<span class="sw ${st.base === c ? 'on' : ''}" data-c="${c}" style="background:${c}"></span>`).join('');
  }
  $('#swatches').addEventListener('click', (e) => {
    const c = e.target.dataset.c;
    if (!c) return;
    st.color = c;
    $('#customDot').style.background = '';
    drawSwatches();
    if (st.tool === 'lights' || st.tool === 'stamp') drawOpts();
  });
  $('#picker').addEventListener('input', (e) => { st.color = e.target.value; drawSwatches(); });
  $('#baseSwatches').addEventListener('click', (e) => {
    const c = e.target.dataset.c;
    if (!c || c === st.base) return;
    pushUndo();
    st.base = c;
    SweaterPreview.setBase(c);
    drawBaseSwatches();
    render();
  });

  // ---------------------------------------------------------------- drawing
  function toTex(e) {
    const b = view.getBoundingClientRect(), r = region();
    return { x: r.x + ((e.clientX - b.left) / b.width) * r.w, y: r.y + ((e.clientY - b.top) / b.height) * r.h };
  }
  const mx = (x) => { const r = region(); return 2 * (r.x + r.w / 2) - x; };

  function linkedRegion() {
    if (!st.link || part === 'all' || !parts) return null;
    const k = PAIR[part];
    const r = k && parts[k];
    if (!r) return null;
    return { x: r[0] * SIZE, y: r[1] * SIZE, w: r[2] * SIZE, h: r[3] * SIZE };
  }
  function transforms() {
    const list = [{ f: (q) => q, flip: false }];
    if (st.mirror) list.push({ f: (q) => ({ x: mx(q.x), y: q.y }), flip: true });
    const L = linkedRegion();
    if (L) {
      const C = region();
      const sx = L.w / C.w, sy = L.h / C.h;
      list.slice().forEach((t) => list.push({
        f: (q) => { const r = t.f(q); return { x: L.x + (r.x - C.x) * sx, y: L.y + (r.y - C.y) * sy }; },
        flip: t.flip, linked: L,
      }));
    }
    return list;
  }

  const LIGHT_SETS = {
    multi: ['#e8322e', '#2f9e44', '#2b6fd6', '#f2c230', '#f08a24', '#c04fd6'],
    warm: ['#ffd27a', '#ffe7b0'],
    redgreen: ['#d7262b', '#2e8b4a'],
    icy: ['#4aa3ff', '#e8f4ff'],
    mine: null,
  };
  let lightDist = 0, lightIdx = 0;

  function drawBulb(ctx, p, k, col) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(k, k);
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.25;
    ctx.beginPath(); ctx.arc(0, 11, 11, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#3a3f45'; ctx.fillRect(-3, -1, 6, 5);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(-5, 4); ctx.bezierCurveTo(-7, 13, -3, 19, 0, 20); ctx.bezierCurveTo(3, 19, 7, 13, 5, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(-2, 10, 1.3, 3.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function lightsSeg(a, b, start) {
    const k = st.size / 22, gap = 24 * k;
    const cols = LIGHT_SETS[st.lights] || [st.color];
    const T = transforms();
    for (const t of T) {
      const p = t.f(a), q = t.f(b);
      pctx.save();
      pctx.strokeStyle = '#1d4d2b'; pctx.lineWidth = Math.max(1.5, 2.4 * k); pctx.lineCap = 'round';
      pctx.beginPath(); pctx.moveTo(p.x, p.y); pctx.lineTo(q.x, q.y); pctx.stroke();
      pctx.restore();
    }
    const put = (pt) => {
      const col = cols[lightIdx++ % cols.length];
      for (const t of T) drawBulb(pctx, t.f(pt), k, col);
    };
    if (start) { lightIdx = 0; lightDist = 0; put(a); return; }
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    let done = 0;
    while (lightDist + (len - done) >= gap) {
      done += gap - lightDist;
      lightDist = 0;
      const f = done / len;
      put({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
    }
    lightDist += len - done;
  }

  function strokeSeg(a, b, erase) {
    const seg = (p, q) => {
      pctx.save();
      pctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
      pctx.strokeStyle = st.color;
      pctx.lineWidth = st.size;
      pctx.lineCap = 'round';
      pctx.lineJoin = 'round';
      pctx.beginPath();
      pctx.moveTo(p.x, p.y);
      pctx.lineTo(q.x, q.y);
      pctx.stroke();
      pctx.restore();
    };
    for (const t of transforms()) seg(t.f(a), t.f(b));
  }

  function placeStamp(ctx, p, flip) {
    const s = STAMPS.find((x) => x.id === st.stamp);
    if (!s) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((st.angle * Math.PI) / 180 * (flip ? -1 : 1));
    if (flip) ctx.scale(-1, 1);
    const k = st.size / 100;
    ctx.scale(k, k);
    ctx.translate(-50, -50);
    ctx.fillStyle = ctx.strokeStyle = st.color;
    s.draw(ctx, st.color);
    ctx.restore();
  }

  function placeText(ctx, p, flip) {
    if (!st.text.trim()) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((st.angle * Math.PI) / 180 * (flip ? -1 : 1));
    ctx.font = `700 ${Math.max(8, Math.round(st.size * 1.2))}px "Space Grotesk", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = st.color;
    ctx.fillText(st.text, 0, 0);
    ctx.restore();
  }

  function drawBand(ctx, band, height, cy, width, color, x0 = 0) {
    const rows = band.rows.length;
    const cell = Math.max(2, Math.round(height / rows));
    const cols = band.rows[0].length;
    const top = Math.round(cy - (cell * rows) / 2);
    ctx.fillStyle = color;
    for (let r = 0; r < rows; r++) {
      const line = band.rows[r];
      for (let x = x0, i = 0; x < x0 + width; x += cell, i++) {
        const ch = line[i % cols];
        if (ch === '.' || ch === undefined) continue;
        ctx.fillStyle = ch === '#' ? color : (BAND_COLORS[ch] || color);
        ctx.fillRect(x, top + r * cell, Math.min(cell, x0 + width - x), cell);
      }
    }
    return { top, bottom: top + cell * rows };
  }

  function placeBand(ctx, p, r = region()) {
    const band = BANDS.find((b) => b.id === st.band);
    if (!band) return;
    drawBand(ctx, band, st.size, p.y, r.w, st.color, r.x);
  }

  function flood(p, R = region()) {
    R = { x: Math.round(R.x), y: Math.round(R.y), w: Math.round(R.w), h: Math.round(R.h) };
    const x0 = Math.floor(p.x), y0 = Math.floor(p.y);
    const minX = R.x, minY = R.y, maxX = R.x + R.w, maxY = R.y + R.h;
    if (x0 < minX || y0 < minY || x0 >= maxX || y0 >= maxY) return;
    out.width = SIZE; out.height = SIZE;
    composite(octx, { knit: false, guide: false });
    const src = octx.getImageData(0, 0, SIZE, SIZE).data;
    const dst = pctx.getImageData(0, 0, SIZE, SIZE);
    const d = dst.data;
    const i0 = (y0 * SIZE + x0) * 4;
    const tr = src[i0], tg = src[i0 + 1], tb = src[i0 + 2];
    const fill = hex(st.color);
    if (Math.abs(fill[0] - tr) + Math.abs(fill[1] - tg) + Math.abs(fill[2] - tb) < 6) return;
    const tol = 40;
    const seen = new Uint8Array(SIZE * SIZE);
    const stack = [x0, y0];
    while (stack.length) {
      const y = stack.pop(), x = stack.pop();
      if (x < minX || y < minY || x >= maxX || y >= maxY) continue;
      const idx = y * SIZE + x;
      if (seen[idx]) continue;
      const i = idx * 4;
      if (Math.abs(src[i] - tr) + Math.abs(src[i + 1] - tg) + Math.abs(src[i + 2] - tb) > tol) continue;
      seen[idx] = 1;
      d[i] = fill[0]; d[i + 1] = fill[1]; d[i + 2] = fill[2]; d[i + 3] = 255;
      stack.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
    }
    pctx.putImageData(dst, 0, 0);
  }

  function hex(c) {
    const n = parseInt(c.replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function pick(p) {
    out.width = SIZE; out.height = SIZE;
    composite(octx, { knit: false, guide: false });
    const d = octx.getImageData(Math.floor(p.x), Math.floor(p.y), 1, 1).data;
    st.color = '#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('');
    $('#picker').value = st.color;
    drawSwatches();
    st.tool = 'brush';
    drawTools(); drawOpts();
  }

  // ---------------------------------------------------------------- ghost
  function clearGhost() { gctx.setTransform(1, 0, 0, 1, 0, 0); gctx.clearRect(0, 0, ghost.width, ghost.height); }
  function drawGhost(p) {
    clearGhost();
    if (!p) return;
    const r = region();
    gctx.save();
    gctx.translate(-r.x, -r.y);
    gctx.globalAlpha = 0.6;
    const t = st.tool;
    if (t === 'brush' || t === 'eraser') {
      gctx.globalAlpha = 1;
      gctx.strokeStyle = 'rgba(255,255,255,.8)';
      gctx.lineWidth = 1;
      const ring = (x) => { gctx.beginPath(); gctx.arc(x, p.y, st.size / 2, 0, Math.PI * 2); gctx.stroke(); };
      ring(p.x);
      if (st.mirror) ring(mx(p.x));
    } else if (t === 'stamp') {
      placeStamp(gctx, p, false);
      if (st.mirror) placeStamp(gctx, { x: mx(p.x), y: p.y }, true);
    } else if (t === 'text') {
      placeText(gctx, p, false);
      if (st.mirror) placeText(gctx, { x: mx(p.x), y: p.y }, true);
    } else if (t === 'band') {
      placeBand(gctx, p);
    }
    gctx.restore();
  }

  let drawing = false, last = null;
  view.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const p = toTex(e);
    const t = st.tool;
    if (t === 'picker') { pick(p); return; }
    pushUndo();
    if (t === 'lights') {
      drawing = true; last = p;
      view.setPointerCapture(e.pointerId);
      lightsSeg(p, p, true);
    } else if (t === 'brush' || t === 'eraser') {
      drawing = true; last = p;
      view.setPointerCapture(e.pointerId);
      strokeSeg(p, { x: p.x + 0.01, y: p.y }, t === 'eraser');
    } else if (t === 'fill') {
      flood(p);
      const L = linkedRegion();
      if (L) { const lt = transforms().find((x) => x.linked && !x.flip); flood(lt.f(p), L); }
    } else if (t === 'stamp') {
      for (const x of transforms()) placeStamp(pctx, x.f(p), x.flip);
    } else if (t === 'text') {
      for (const x of transforms()) placeText(pctx, x.f(p), x.flip);
    } else if (t === 'band') {
      placeBand(pctx, p);
      const L = linkedRegion();
      if (L) { const lt = transforms().find((x) => x.linked && !x.flip); placeBand(pctx, lt.f(p), L); }
    }
    render();
  });
  view.addEventListener('pointermove', (e) => {
    const p = toTex(e);
    if (drawing) {
      if (st.tool === 'lights') lightsSeg(last, p, false);
      else strokeSeg(last, p, st.tool === 'eraser');
      last = p;
      render();
    }
    drawGhost(p);
  });
  const stop = () => { drawing = false; last = null; };
  view.addEventListener('pointerup', stop);
  view.addEventListener('pointercancel', stop);
  view.addEventListener('pointerleave', () => { if (!drawing) clearGhost(); });

  // ---------------------------------------------------------------- turning the ped
  const stage = $('#stage');
  let turning = null;
  stage.addEventListener('pointerdown', (e) => {
    turning = e.clientX;
    stage.classList.add('turning');
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (turning === null) return;
    const dx = e.clientX - turning;
    turning = e.clientX;
    if (dx) post('rotate', { dx });
  });
  stage.addEventListener('pointerup', () => { turning = null; stage.classList.remove('turning'); });
  stage.addEventListener('wheel', (e) => { post('zoom', { dir: e.deltaY > 0 ? 1 : -1 }); }, { passive: true });

  // ---------------------------------------------------------------- part tabs
  function drawParts() {
    const el = $('#parts');
    el.classList.toggle('hide', !parts);
    if (!parts) return;
    const keys = PART_ORDER.filter((k) => parts[k]).concat('all');
    const to = PAIR[part] && parts[PAIR[part]] ? PAIR[part] : null;
    el.innerHTML = `<nav>${keys.map((k) => `<button data-part="${k}" class="${part === k ? 'on' : ''}">${esc(S('ui_p_' + k))}</button>`).join('')}</nav>` +
      (to ? `<button class="ghost copyTo" data-copy="${to}">${esc(S('ui_copy_to', { part: S('ui_p_' + to).toLowerCase() }))}</button>` : '');
  }

  const PAIR = { front: 'back', back: 'front', lsleeve: 'rsleeve', rsleeve: 'lsleeve' };

  function copyPart(from, to) {
    const px = (k) => { const r = parts[k]; return [r[0] * SIZE, r[1] * SIZE, r[2] * SIZE, r[3] * SIZE].map(Math.round); };
    const [fx, fy, fw, fh] = px(from), [tx, ty, tw, th] = px(to);
    const tmp = document.createElement('canvas');
    tmp.width = fw; tmp.height = fh;
    tmp.getContext('2d').drawImage(paint, fx, fy, fw, fh, 0, 0, fw, fh);
    pushUndo();
    pctx.clearRect(tx, ty, tw, th);
    pctx.drawImage(tmp, 0, 0, fw, fh, tx, ty, tw, th);
    render();
    toast(S('ui_copied', { part: S('ui_p_' + to).toLowerCase() }));
  }
  $('#parts').addEventListener('click', (e) => {
    const c = e.target.closest('button[data-copy]');
    if (c) { copyPart(part, c.dataset.copy); return; }
    const b = e.target.closest('button[data-part]');
    if (!b || b.dataset.part === part) return;
    part = b.dataset.part;
    drawParts();
    clearGhost();
    render();
    fit();
  });

  function fit() {
    const wrap = $('#canvasWrap'), work = wrap.parentElement;
    const r = region();
    const availW = work.clientWidth - 32;
    const availH = work.clientHeight - $('#parts').offsetHeight - $('#opts').offsetHeight - 40;
    if (availW <= 0 || availH <= 0) return;
    const k = Math.min(availW / r.w, availH / r.h);
    wrap.style.width = Math.floor(r.w * k) + 'px';
    wrap.style.height = Math.floor(r.h * k) + 'px';
  }
  window.addEventListener('resize', fit);
  new ResizeObserver(fit).observe(document.querySelector('.work'));
  new ResizeObserver(fit).observe($('#opts'));

  // ---------------------------------------------------------------- floating preview controls
  $('#pvHead').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-view]');
    if (!b) return;
    document.querySelectorAll('#pvHead [data-view]').forEach((x) => x.classList.toggle('on', x === b));
    SweaterPreview.view(b.dataset.view);
  });
  (() => {
    const card = $('#previewCard');
    let from = null;
    $('#pvHead').addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      const r = card.getBoundingClientRect();
      from = { x: e.clientX - r.left, y: e.clientY - r.top };
      e.currentTarget.setPointerCapture(e.pointerId);
    });
    $('#pvHead').addEventListener('pointermove', (e) => {
      if (!from) return;
      const x = Math.max(0, Math.min(window.innerWidth - card.offsetWidth, e.clientX - from.x));
      const y = Math.max(0, Math.min(window.innerHeight - card.offsetHeight, e.clientY - from.y));
      Object.assign(card.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' });
    });
    $('#pvHead').addEventListener('pointerup', () => { from = null; });
  })();

  // ---------------------------------------------------------------- icon for the inventory
  function sweaterPath(ctx) {
    ctx.beginPath();
    ctx.moveTo(37, 9); ctx.lineTo(43, 7);
    ctx.quadraticCurveTo(50, 13, 57, 7);
    ctx.lineTo(63, 9); ctx.lineTo(79, 15);
    ctx.quadraticCurveTo(88, 19, 90, 30);
    ctx.lineTo(96, 80); ctx.lineTo(84, 83); ctx.lineTo(76, 42);
    ctx.lineTo(76, 93); ctx.lineTo(24, 93); ctx.lineTo(24, 42);
    ctx.lineTo(16, 83); ctx.lineTo(4, 80); ctx.lineTo(10, 30);
    ctx.quadraticCurveTo(12, 19, 21, 15);
    ctx.closePath();
  }

  function drawIcon(ctx, px, src, crop) {
    ctx.clearRect(0, 0, px, px);
    ctx.save();
    ctx.scale(px / 100, px / 100);
    sweaterPath(ctx);
    ctx.save();
    ctx.clip();
    if (src) {
      const sw = src.width;
      ctx.drawImage(src, crop.x * sw, crop.y * sw, crop.w * sw, crop.h * sw, 4, 7, 92, 88);
    }
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.fillRect(24, 87, 52, 6);
    ctx.save(); ctx.translate(90, 78); ctx.rotate(-0.22); ctx.fillRect(-7, -3, 14, 6); ctx.restore();
    ctx.save(); ctx.translate(10, 78); ctx.rotate(0.22); ctx.fillRect(-7, -3, 14, 6); ctx.restore();
    const g = ctx.createLinearGradient(0, 0, 100, 0);
    g.addColorStop(0, 'rgba(0,0,0,.18)'); g.addColorStop(0.5, 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(0,0,0,.22)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 100, 100);
    ctx.restore();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = 'rgba(10,10,12,.85)';
    ctx.lineJoin = 'round';
    sweaterPath(ctx);
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(43, 7); ctx.quadraticCurveTo(50, 18, 57, 7); ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(24, 42); ctx.lineTo(24, 60); ctx.moveTo(76, 42); ctx.lineTo(76, 60); ctx.stroke();
    ctx.restore();
  }

  function makeIcon() {
    out.width = SIZE; out.height = SIZE;
    composite(octx, { guide: false });
    const c = document.createElement('canvas');
    c.width = 96; c.height = 96;
    drawIcon(c.getContext('2d'), 96, out, cfg.iconCrop || { x: 0, y: 0, w: 1, h: 1 });
    const webp = c.toDataURL('image/webp', 0.85);
    return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/png');
  }

  // ---------------------------------------------------------------- knit
  let knitting = false;
  $('#name').addEventListener('keydown', (e) => e.stopPropagation());
  $('#knit').addEventListener('click', async () => {
    if (knitting) return;
    const label = $('#name').value.trim();
    if (label.length < cfg.nameMin || label.length > cfg.nameMax) {
      toast(S('bad_name', { min: cfg.nameMin, max: cfg.nameMax }), true);
      $('#name').focus();
      return;
    }
    if (blanks < 1) { toast(S('no_blank'), true); return; }
    knitting = true;
    const btn = $('#knit');
    btn.disabled = true;
    btn.textContent = S('ui_saving');
    const res = await post('knit', { label, image: exportImage('image/png'), icon: makeIcon() });
    knitting = false;
    btn.disabled = false;
    btn.textContent = S('ui_knit');
    if (!res) return;
    toast(res.msg, !res.ok);
    if (res.state) setState(res.state);
    if (res.ok) {
      $('#name').value = '';
      setTab('mine');
    }
  });

  // ---------------------------------------------------------------- my designs
  function setState(s) {
    designs = s.designs || [];
    blanks = s.blanks || 0;
    $('#blankCount').textContent = blanks;
    $('#mineCount').textContent = designs.length ? designs.length : '';
    $('#knit').disabled = blanks < 1;
    drawMine();
  }

  function drawMine() {
    const g = $('#mineGrid');
    if (!designs.length) {
      g.innerHTML = `<div class="empty">${esc(S('ui_empty'))}</div>`;
      return;
    }
    const maxQ = Math.max(1, Math.min(cfg.maxCopies, blanks));
    g.innerHTML = designs.map((d) => `
      <div class="card ${d.banned ? 'banned' : ''}" data-id="${d.id}">
        <div class="thumb">${d.icon ? `<img src="${esc(d.icon)}" alt="">` : ''}</div>
        <div class="body">
          <div><div class="nm">${esc(d.label)}</div><div class="meta">#${d.id} · ${esc(S('ui_knitted', { count: d.knitted || 0 }))}</div></div>
          ${d.banned ? '' : `
          <div class="row">
            <div class="step"><button data-q="-1">&minus;</button><input type="number" value="1" min="1" max="${maxQ}"><button data-q="1">+</button></div>
            <button class="primary" data-act="copy" ${blanks < 1 ? 'disabled' : ''}>${esc(S('ui_copies'))}</button>
          </div>
          <div class="row">
            <button class="ghost" data-act="load">${esc(S('ui_start_from'))}</button>
            <button class="ghost danger" data-act="archive">${esc(S('ui_archive'))}</button>
          </div>`}
        </div>
      </div>`).join('');
  }

  $('#mineGrid').addEventListener('click', async (e) => {
    const card = e.target.closest('.card');
    if (!card) return;
    const id = +card.dataset.id;
    const input = $('input', card);
    const q = e.target.dataset.q;
    if (q && input) {
      const max = Math.max(1, Math.min(cfg.maxCopies, blanks));
      input.value = Math.min(max, Math.max(1, (+input.value || 1) + +q));
      return;
    }
    const act = e.target.dataset.act;
    if (act === 'copy') {
      const res = await post('copy', { id, qty: +input.value || 1 });
      if (res) { toast(res.msg, !res.ok); if (res.state) setState(res.state); }
    } else if (act === 'archive') {
      if (!e.target.classList.contains('armed')) {
        e.target.classList.add('armed');
        setTimeout(() => e.target.classList.remove('armed'), 2500);
        return;
      }
      const res = await post('archive', { id });
      if (res) { toast(res.msg, !res.ok); if (res.state) setState(res.state); }
    } else if (act === 'load') {
      const res = await post('loadDesign', { id });
      if (!res || !res.image) return;
      const img = new Image();
      img.onload = () => {
        pushUndo();
        pctx.clearRect(0, 0, SIZE, SIZE);
        pctx.drawImage(img, 0, 0, SIZE, SIZE);
        st.knit = false;
        drawTools();
        render();
        setTab('design');
      };
      img.src = res.image;
    }
  });

  // ---------------------------------------------------------------- snow
  (() => {
    const el = $('#snow');
    for (let i = 0; i < 46; i++) {
      const f = document.createElement('i');
      const size = 2 + Math.random() * 4;
      Object.assign(f.style, {
        left: Math.random() * 100 + 'vw', width: size + 'px', height: size + 'px',
        opacity: (0.35 + Math.random() * 0.5).toFixed(2),
        animationDuration: (9 + Math.random() * 12).toFixed(1) + 's',
        animationDelay: (-Math.random() * 20).toFixed(1) + 's',
      });
      f.style.setProperty('--dx', (Math.random() * 80 - 40).toFixed(0) + 'px');
      el.appendChild(f);
    }
  })();

  // ---------------------------------------------------------------- tabs / open / close
  function setTab(t) {
    document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
    $('#tab-design').classList.toggle('on', t === 'design');
    $('#tab-mine').classList.toggle('on', t === 'mine');
    $('#knitCard').classList.toggle('hide', t !== 'design');
    $('#previewCard').classList.toggle('hide', t !== 'design' || pedPreview);
  }
  $('#tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) setTab(b.dataset.tab);
  });

  function openEditor(m) {
    STR = Object.assign({}, DEFAULT_STR, m.strings || {});
    applyStrings();
    if (m.config) cfg = Object.assign(cfg, m.config);
    $('#name').maxLength = cfg.nameMax;
    resize(m.size || 512);
    pctx.clearRect(0, 0, SIZE, SIZE);
    undo = []; redo = [];
    st.tool = 'brush';
    st.knit = true;
    st.base = BASES[0];
    guideImg = null;
    shadeImg = null;
    parts = m.parts && typeof m.parts === 'object' && !Array.isArray(m.parts) ? m.parts : null;
    part = parts ? 'front' : 'all';
    drawParts();
    if (m.shade) {
      const sh = new Image();
      sh.onload = () => { shadeImg = sh; render(); };
      sh.src = m.shade;
    }
    if (m.guide) {
      const g = new Image();
      g.onload = () => { guideImg = g; render(); };
      g.src = m.guide;
    }
    drawTools(); drawOpts(); drawSwatches(); drawBaseSwatches();
    setState({ designs: m.designs, blanks: m.blanks });
    setTab('design');
    pedPreview = !!m.pedPreview;
    document.body.classList.toggle('pedmode', pedPreview);
    $('#hint').classList.toggle('hidden', !pedPreview);
    $('#stage').classList.toggle('hidden', !pedPreview);
    $('#shop').classList.add('hidden');
    $('#editor').classList.remove('hidden');
    open = 'editor';
    requestAnimationFrame(fit);
    tex3d.width = SIZE; tex3d.height = SIZE;
    $('#previewCard').classList.toggle('hide', pedPreview);
    if (!pedPreview) {
      SweaterPreview.init($('#pvBody'), tex3d);
      SweaterPreview.setBase(st.base);
      SweaterPreview.show(true);
    }
    render();
  }

  // ---------------------------------------------------------------- shop
  let shop = null;
  function openShop(m) {
    STR = Object.assign({}, DEFAULT_STR, m.strings || {});
    applyStrings();
    shop = m.info;
    $('#price').textContent = money(shop.price);
    $('#qty').max = shop.max;
    $('#qty').value = 1;
    $('#accountLabel').textContent = S(shop.account === 'bank' ? 'ui_bank' : 'ui_cash');
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#e8e1cf'; x.fillRect(0, 0, 128, 128);
    if (!knitBuilt) resize(512);
    x.globalCompositeOperation = 'multiply';
    x.drawImage(knitTile, 0, 0, 128, 128, 0, 0, 128, 128);
    drawIcon($('#blankIcon').getContext('2d'), 96, c, { x: 0, y: 0, w: 1, h: 1 });
    syncShop();
    $('#editor').classList.add('hidden');
    $('#shop').classList.remove('hidden');
    open = 'shop';
  }
  function syncShop() {
    const q = Math.max(1, Math.min(shop.max, Math.floor(+$('#qty').value || 1)));
    $('#qty').value = q;
    const total = q * shop.price;
    $('#total').textContent = money(total);
    $('#money').textContent = money(shop.money);
    $('.money').classList.toggle('short', shop.money < total);
    $('#buy').disabled = shop.money < total;
  }
  $('#qtyStep').addEventListener('click', (e) => {
    const d = e.target.dataset.d;
    if (!d) return;
    $('#qty').value = (+$('#qty').value || 1) + +d;
    syncShop();
  });
  $('#qty').addEventListener('input', syncShop);
  $('#buy').addEventListener('click', async () => {
    $('#buy').disabled = true;
    const res = await post('buy', { qty: +$('#qty').value });
    if (res && res.ok && typeof res.money === 'number') shop.money = res.money;
    if (!RES && res) toast(res.msg, !res.ok);
    syncShop();
  });

  // ---------------------------------------------------------------- close
  function hideAll() {
    SweaterPreview.show(false);
    $('#editor').classList.add('hidden');
    $('#shop').classList.add('hidden');
    open = null;
  }
  const close = () => { hideAll(); post('close'); };
  $('#close').addEventListener('click', close);
  $('#shopClose').addEventListener('click', close);

  document.addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.key === 'Escape') { close(); return; }
    if (open !== 'editor') return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); doRedo(); }
  });

  window.addEventListener('message', (e) => {
    const m = e.data || {};
    if (m.action === 'editor') openEditor(m);
    else if (m.action === 'shop') openShop(m);
    else if (m.action === 'close') hideAll();
  });

  // ---------------------------------------------------------------- defaults / browser mock
  const DEFAULT_STR = {
    ui_product: 'Sweater Workshop', ui_design: 'Design', ui_mine: 'My Designs', ui_brush: 'Brush', ui_eraser: 'Eraser',
    ui_fill: 'Fill', ui_stamp: 'Stamp', ui_band: 'Band', ui_text: 'Text', ui_picker: 'Pick', ui_undo: 'Undo', ui_redo: 'Redo',
    ui_clear: 'Clear', ui_mirror: 'Mirror', ui_guide: 'Guide', ui_knitlook: 'Knit look', ui_size: 'Size', ui_angle: 'Angle',
    ui_base: 'Base', ui_text_placeholder: 'Type, then click the sweater', ui_name: 'Name it', ui_name_placeholder: 'Reindeer Rampage',
    ui_blanks: 'Blanks', ui_knit: 'Knit it!', ui_knit_note: 'Uses one blank. Locked once knitted.', ui_turn: 'Drag to turn · Scroll to zoom',
    ui_empty: "Nothing knitted yet. Make one in Design and it'll show up here.", ui_copies: 'Knit copies', ui_knitted: '{count} knitted',
    ui_start_from: 'Start from this', ui_archive: 'Archive', ui_confirm_clear: 'Click again to clear', ui_shop_title: 'Sweater Stand',
    ui_shop_item: 'Blank sweater', ui_shop_sub: 'Plain knit. Design it yourself.', ui_each: 'each', ui_total: 'Total', ui_buy: 'Buy',
    ui_cash: 'Cash', ui_bank: 'Bank', ui_shop_note: 'Use a blank from your inventory to start designing.', ui_saving: 'Knitting...',
    bad_name: 'Give it a name ({min}-{max} characters).', no_blank: 'You need a blank sweater.',
    ui_lights: 'Lights', ui_lights_multi: 'Multicolour', ui_lights_warm: 'Warm white', ui_lights_redgreen: 'Red and green', ui_lights_icy: 'Icy blue', ui_lights_mine: 'Your colour',
    ui_link: 'Link', ui_link_tip: 'Paint lands on the front and back (or both sleeves) at once',
    ui_copy_to: 'Copy to {part}', ui_copied: 'Copied onto the {part}.',
    ui_p_front: 'Front', ui_p_back: 'Back', ui_p_lsleeve: 'Left sleeve', ui_p_rsleeve: 'Right sleeve', ui_p_all: 'Full',
    ui_live: 'Live preview', ui_front: 'Front', ui_back: 'Back', ui_spin: 'Spin',
    ui_g_front: 'FRONT', ui_g_back: 'BACK', ui_g_lsleeve: 'LEFT SLEEVE', ui_g_rsleeve: 'RIGHT SLEEVE',
  };

  const Mock = {
    designs: [],
    blanks: 4,
    money: 1240,
    next: 1,
    handle(evt, d) {
      const state = () => ({ designs: this.designs.slice(), blanks: this.blanks });
      if (evt === 'knit') {
        this.blanks--;
        this.designs.unshift({ id: this.next++, label: d.label, icon: d.icon, knitted: 1, image: d.image });
        return { ok: true, msg: `Knitted "${d.label}".`, state: state() };
      }
      if (evt === 'copy') {
        const x = this.designs.find((z) => z.id === d.id);
        this.blanks -= d.qty; x.knitted += d.qty;
        return { ok: true, msg: `Knitted ${d.qty} more of "${x.label}".`, state: state() };
      }
      if (evt === 'archive') {
        this.designs = this.designs.filter((z) => z.id !== d.id);
        return { ok: true, msg: 'Design archived.', state: state() };
      }
      if (evt === 'loadDesign') return { image: (this.designs.find((z) => z.id === d.id) || {}).image };
      if (evt === 'buy') { this.money -= d.qty * 150; return { ok: true, msg: `Bought ${d.qty} blank sweater(s).`, money: this.money }; }
      return {};
    },
  };

  if (!RES) {
    document.body.classList.add('mock');
    if (location.hash === '#shop') {
      openShop({ info: { price: 150, max: 10, account: 'cash', money: Mock.money } });
    } else {
      openEditor({ size: 512, designs: [], blanks: Mock.blanks });
    }
  }
})();
