/* BrandWeave prototype — UI logic. Concept demo: generation is simulated in the browser. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = $('#app');

const S = {
  screen: 'intro', step: 0, maxStep: 0,
  a: { outputs: ['website', 'graphics'], tone: [50, 50, 50, 50, 50], products: ['', '', ''], styles: {}, font: 'serif' },
  logo: null, logoColors: [], palettes: DEFAULT_PALETTES.slice(), palIdx: 0, custom: null,
  refs: [],
  voice: { lang: 'hi-IN', original: '', english: '', extracted: [], rec: false },
  wa: { linked: false, started: false, lastPost: null, linking: false },
  tab: null, device: 'desktop', cart: 0, extraProducts: [], lang: 'EN',
};

/* ================= colour helpers ================= */
function hexToRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgbToHex(r, g, b) { return '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase(); }
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return [h, s, l];
}
function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}
const hsl = hex => rgbToHsl(...hexToRgb(hex));
const tune = (hex, { h = 0, s = null, l = null }) => { const [H, S_, L] = hsl(hex); return hslToHex(H + h, s ?? S_, l ?? L); };
const clampL = (hex, lo, hi) => { const [H, S_, L] = hsl(hex); return hslToHex(H, S_, Math.min(hi, Math.max(lo, L))); };
function lum(hex) { const [r, g, b] = hexToRgb(hex).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; }
const onColor = hex => lum(hex) > .38 ? '#16151A' : '#FFFFFF';
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const pal = () => S.custom || S.palettes[S.palIdx];

/* Read dominant colours from the logo by bucketing pixels on a small canvas */
function extractColors(img) {
  const c = document.createElement('canvas'), n = 80; c.width = c.height = n;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0, n, n);
  const d = x.getImageData(0, 0, n, n).data, buckets = {};
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 160) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2], [, , l] = rgbToHsl(r, g, b);
    if (l > .95 || l < .03) continue;
    const k = (r >> 4) + '-' + (g >> 4) + '-' + (b >> 4);
    const B = buckets[k] || (buckets[k] = { n: 0, r: 0, g: 0, b: 0 }); B.n++; B.r += r; B.g += g; B.b += b;
  }
  const list = Object.values(buckets).map(B => { const rgb = [B.r / B.n, B.g / B.n, B.b / B.n]; const [, s] = rgbToHsl(...rgb); return { hex: rgbToHex(...rgb), rgb, score: B.n * (.35 + s) }; }).sort((a, b) => b.score - a.score);
  const out = [];
  for (const c2 of list) { if (out.every(o => dist(o.rgb, c2.rgb) > 70)) out.push(c2); if (out.length === 4) break; }
  return out.map(o => o.hex);
}

function buildPalettes(colors) {
  const c1 = colors[0] || '#3D2C8D';
  const c2 = colors[1] || tune(c1, { h: 40 });
  const c3 = colors[2] || tune(c1, { h: 180 });
  const h1 = hsl(c1)[0], h2 = hsl(c2)[0];
  return [
    { name: 'True to logo', primary: clampL(c1, .18, .5), secondary: clampL(c2, .15, .55), accent: c3, bg: hslToHex(h2, .35, .95), ink: hslToHex(h1, .3, .1) },
    { name: 'Soft & airy', primary: clampL(c1, .3, .45), secondary: tune(c2, { s: .35, l: .82 }), accent: tune(c3, { l: .6 }), bg: '#FFFFFF', ink: hslToHex(h1, .2, .15) },
    { name: 'Deep & bold', primary: clampL(c2, .1, .22), secondary: clampL(c1, .3, .5), accent: c3, bg: hslToHex(h1, .3, .93), ink: '#141414' },
    { name: 'Complementary', primary: clampL(c1, .2, .45), secondary: tune(c1, { h: 180, s: .45, l: .8 }), accent: tune(c1, { h: 180, s: .7, l: .45 }), bg: hslToHex(h1, .2, .97), ink: hslToHex(h1, .3, .12) },
  ];
}

function loadLogo(src) {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      S.logo = src;
      try { S.logoColors = extractColors(img); } catch { S.logoColors = []; }
      S.palettes = buildPalettes(S.logoColors); S.palIdx = 0; S.custom = null;
      res();
    };
    img.onerror = () => { toast('Couldn’t read that image'); res(); };
    img.src = src;
  });
}

/* ================= icons ================= */
const ICONS = {
  web: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M6.5 6.5h.01M9 6.5h.01"/></svg>',
  store: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 9l1.5-5h13L20 9M4 9h16v11H4zM9.5 20v-6h5v6"/></svg>',
  graphics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/></svg>',
  video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  stop: '<svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/></svg>',
};

/* ================= intro ================= */
function renderIntro() {
  S.screen = 'intro';
  app.innerHTML = `
  <section class="intro">
    <div>
      <span class="eyebrow">Brand studio for small businesses</span>
      <h1><s>Write a prompt.</s><br>Answer what you already know.</h1>
      <p class="lead">Upload your logo, tap a few answers or just speak in your own language. BrandWeave builds your website, online store, social graphics and promo videos. After that, run it all from WhatsApp.</p>
      <div class="intro-actions">
        <button class="btn lg" data-act="start">Start building, it’s free</button>
        <button class="btn lg ghost" data-act="demo">See a demo business</button>
      </div>
      <div class="pillars">
        <div class="pillar"><b>No prompts</b>12 guided steps, mostly taps</div>
        <div class="pillar"><b>Any language</b>Speak, and we translate</div>
        <div class="pillar"><b>WhatsApp-first</b>“Diwali post 20% off” → done</div>
      </div>
    </div>
    <div class="intro-visual" aria-hidden="true">
      <div class="iv-card iv-q"><small>Step 3 of 12</small><h4>What kind of business is it?</h4>
        <div class="iv-chips"><span>Food</span><span>Fashion</span><span class="on">✓ Handicrafts</span><span>Beauty</span><span>Tech</span><span>Jewellery</span></div></div>
      <div class="iv-card iv-pal"><i style="background:#B9522E"></i><i style="background:#1F4D3A"></i><i style="background:#E2A72E"></i><i style="background:#F6EEE2;border:1px solid #ddd"></i><small style="font-size:12px;font-weight:700">from your logo</small></div>
      <div class="iv-card iv-site"><div class="bar"></div><h5>Shaped by hand, made to last.</h5><div class="blk" style="width:70%"></div><div class="blk" style="width:50%"></div><div class="cta"></div><div class="grid"><i></i><i></i><i></i></div></div>
      <div class="iv-card iv-wa"><div class="msg">Diwali post 20% off 🪔</div><div class="msg bot">Done! Your post is ready ✨<br>1 Publish · 2 Edit</div></div>
    </div>
  </section>`;
}

/* ================= wizard ================= */
const visible = f => !f.when || (S.a.outputs || []).includes(f.when);
const optVal = o => typeof o === 'string' ? o : o.v;
const optLabel = o => typeof o === 'string' ? o : o.label;

function chipsHTML(f, cls = 'chip') {
  const cur = S.a[f.id];
  return f.options.map(o => {
    const v = optVal(o), on = f.multi ? (cur || []).includes(v) : cur === v;
    return `<button type="button" class="${cls} ${on ? 'on' : ''}" data-chip="${f.id}" data-v="${esc(v)}" data-multi="${f.multi ? 1 : 0}" data-max="${f.max || 0}" aria-pressed="${on}">${esc(optLabel(o))}</button>`;
  }).join('');
}

function labelHTML(f, extra = '') {
  return `<div class="field-label">${esc(f.label)}${f.optional ? '<span class="opt">optional</span>' : ''}${f.multi && !extra ? `<span class="opt">${f.max ? 'up to ' + f.max : 'choose any'}</span>` : ''}${extra}</div>`;
}

function renderField(f) {
  switch (f.type) {
    case 'section': return `<div class="section-head">${esc(f.label)}</div>`;
    case 'text': return `<div class="field"><label class="field-label" for="f-${f.id}">${esc(f.label)}${f.optional ? '<span class="opt">optional</span>' : ''}</label><input class="input" id="f-${f.id}" data-text="${f.id}" value="${esc(S.a[f.id] || '')}" placeholder="${esc(f.placeholder || '')}"></div>`;
    case 'trio': return `<div class="field">${labelHTML(f)}<div class="trio">${f.placeholders.map((p, i) => `<input class="input" data-trio="${i}" value="${esc(S.a.products[i] || '')}" placeholder="${esc(p)}" aria-label="${esc(p)}">`).join('')}</div></div>`;
    case 'chips': return `<div class="field">${labelHTML(f)}<div class="chips">${chipsHTML(f)}</div></div>`;
    case 'cards': return `<div class="field"><div class="cards">${f.options.map(o => {
      const on = (S.a[f.id] || []).includes(o.v);
      return `<button type="button" class="card-opt ${on ? 'on' : ''}" data-chip="${f.id}" data-v="${o.v}" data-multi="1" aria-pressed="${on}"><div class="ico">${ICONS[o.icon]}</div><b>${o.title}</b><span>${o.desc}</span></button>`;
    }).join('')}</div></div>`;
    case 'fonts': return `<div class="field">${labelHTML(f)}<div class="fonts">${Object.entries(FONTS).map(([k, v]) =>
      `<button type="button" class="font-opt ${S.a.font === k ? 'on' : ''}" data-chip="font" data-v="${k}" data-multi="0"><span class="aa" style="font-family:${v.family}">Aa</span><small>${v.label}</small></button>`).join('')}</div></div>`;
    case 'sliders': return `<div class="field"><div class="sliders">${f.items.map(([l, r], i) =>
      `<div class="slider-row"><span>${l}</span><input type="range" min="0" max="100" value="${S.a.tone[i]}" data-slider="${i}" aria-label="${l} to ${r}"><span>${r}</span></div>`).join('')}</div></div>`;
    case 'logo': return logoFieldHTML();
    case 'palette': return `<div class="field" id="palField">${paletteFieldInner()}</div>`;
    case 'refs': return `<div class="field">${labelHTML(f, '<span class="opt">screenshots, posts, packaging, anything</span>')}<div class="ref-grid" id="refGrid">${refsInner()}</div></div>`;
    case 'styles': return `<div class="field">${labelHTML(f)}<div class="styles">${STYLE_TILES.map(t => {
      const st = S.a.styles[t.v] || 0;
      return `<button type="button" class="style-tile ${st === 1 ? 'like' : st === -1 ? 'nope' : ''}" data-style="${t.v}"><div class="art" style="${t.css}">${t.art}</div><div class="lbl">${t.label}</div>${st ? `<span class="tag">${st === 1 ? 'LIKE' : 'AVOID'}</span>` : ''}</button>`;
    }).join('')}</div></div>`;
    case 'voice': return voiceFieldHTML();
    case 'review': return reviewHTML();
  }
  return '';
}

function logoFieldHTML() {
  return `<div class="field">${labelHTML({ label: 'Logo' }, '<span class="opt">PNG, JPG or SVG</span>')}
    <label class="drop" id="logoDrop">
      <div class="logo-prev" style="${S.logo ? `background-image:url('${S.logo}')` : ''}">${S.logo ? '' : '+'}</div>
      <div><b>${S.logo ? 'Logo uploaded. Click to replace it' : 'Upload or drop your logo'}</b><small>We read its colours and build palettes from them. No logo? Skip it, we’ll make a monogram.</small></div>
      <input type="file" accept="image/*" id="logoInput" hidden>
    </label>
    ${S.logoColors.length ? `<div class="extracted">Colours found in your logo: ${S.logoColors.map(c => `<i style="background:${c}" title="${c}"></i>`).join('')}</div>` : ''}
  </div>`;
}

function paletteFieldInner() {
  const p = pal();
  return `${labelHTML({ label: 'Colour palette' }, `<span class="opt">${S.logo ? 'generated from your logo' : 'upload a logo to get palettes made from it'}</span>`)}
    <div class="palettes">${S.palettes.map((q, i) => `<button type="button" class="pal ${!S.custom && i === S.palIdx ? 'on' : ''}" data-pal="${i}">
      <div class="sw">${[q.primary, q.secondary, q.accent, q.bg].map(c => `<i style="background:${c}"></i>`).join('')}</div><b>${q.name}</b><small>${q.primary} · ${q.secondary} · ${q.accent}</small></button>`).join('')}</div>
    <div class="custom-colors">${['primary', 'secondary', 'accent'].map(k => `<label><input type="color" data-custom="${k}" value="${p[k]}"> ${k[0].toUpperCase() + k.slice(1)}</label>`).join('')}${S.custom ? '<span style="font-size:13px;font-weight:700;color:var(--violet)">Custom palette in use</span>' : ''}</div>`;
}

function refsInner() {
  return S.refs.map((r, i) => `<div class="ref" style="background-image:url('${r}')"><button type="button" data-unref="${i}" aria-label="Remove">✕</button></div>`).join('') +
    `<label class="drop"><b style="font-size:22px">+</b>Add images<input type="file" accept="image/*" multiple id="refInput" hidden></label>`;
}

/* ---------- voice + translation ---------- */
function voiceFieldHTML() {
  const v = S.voice, langName = LANGS.find(l => l[0] === v.lang)[1];
  return `<div class="voice-box">
    <div class="mic-col">
      <select class="input" id="vLang" aria-label="Language you will speak">${LANGS.map(([c, n]) => `<option value="${c}" ${c === v.lang ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <button type="button" class="mic ${v.rec ? 'rec' : ''}" id="micBtn" aria-label="${v.rec ? 'Stop recording' : 'Start recording'}">${v.rec ? ICONS.stop : ICONS.mic}</button>
      <div class="wave ${v.rec ? 'on' : ''}" id="vWave">${Array.from({ length: 16 }, (_, i) => `<i style="animation-delay:${(i * 73) % 900}ms"></i>`).join('')}</div>
      <div class="mic-hint">${v.rec ? 'Listening… tap to stop' : 'Tap and talk about your business: what you sell, who buys, what’s special.'}</div>
    </div>
    <div class="transcripts">
      <div class="tbox"><h5><span>What you said · ${langName}</span><span>editable</span></h5>
        <textarea id="vOrig" dir="auto" placeholder="Tap the mic and talk, or type here in any language…">${esc(v.original)}</textarea></div>
      <div class="tbox en"><h5><span>English translation</span><span>auto</span></h5><p id="vEn">${v.english ? esc(v.english) : '<span style="color:#7a9">The translation appears here</span>'}</p></div>
      <div class="samples">No mic? Try a sample: ${LANGS.map(([c, n]) => `<button type="button" data-sample="${c}">${n}</button>`).join('')}</div>
      <div id="vInsights">${insightsHTML()}</div>
    </div>
  </div>`;
}

function insightsHTML() {
  if (!S.voice.extracted.length) return '';
  return `<div class="insights"><h5>From what you said, we picked up</h5><div class="chips">${S.voice.extracted.map(l => `<span class="chip">${esc(l)}</span>`).join('')}</div><div class="applied">✓ Added to your answers. You can still edit them in any step.</div></div>`;
}

function translate(text, lang) {
  if (!text.trim()) return '';
  if (lang.startsWith('en')) return text;
  const hit = Object.values(VOICE_SAMPLES).find(s => s.o.trim() === text.trim());
  if (hit) return hit.e;
  return `(Demo mode: in production, live speech goes through a translation API.) ${text}`;
}

function extractInsights(english) {
  const labels = [];
  for (const r of EXTRACT_RULES) {
    if (!r.re.test(english)) continue;
    labels.push(r.label);
    if (r.text) { if (!S.a[r.field]) S.a[r.field] = r.value; }
    else if (r.single) S.a[r.field] = r.value;
    else { const arr = S.a[r.field] || (S.a[r.field] = []); if (!arr.includes(r.value)) arr.push(r.value); }
  }
  return [...new Set(labels)];
}

function processVoice() {
  S.voice.english = translate(S.voice.original, S.voice.lang);
  S.voice.extracted = extractInsights(S.voice.english);
  const en = $('#vEn'); if (en) en.textContent = S.voice.english || '';
  const ins = $('#vInsights'); if (ins) ins.innerHTML = insightsHTML();
}

let recog = null;
function startRec() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { toast('Live speech isn’t supported in this browser. Try a sample instead.'); return; }
  recog = new SR(); recog.lang = S.voice.lang; recog.interimResults = true; recog.continuous = true;
  let finalText = S.voice.original ? S.voice.original + ' ' : '';
  recog.onresult = e => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) finalText += t + ' '; else interim += t; }
    S.voice.original = (finalText + interim).trim(); const o = $('#vOrig'); if (o) o.value = S.voice.original;
  };
  recog.onerror = e => { toast('Microphone: ' + e.error); stopRec(); };
  recog.onend = () => { if (S.voice.rec) stopRec(); };
  try { recog.start(); } catch { toast('Couldn’t start the microphone'); return; }
  S.voice.rec = true; renderWizard();
}
function stopRec() { S.voice.rec = false; try { recog && recog.stop(); } catch { } renderWizard(); processVoice(); }

function playSample(lang) {
  S.voice.lang = lang; S.voice.original = ''; S.voice.english = ''; S.voice.extracted = [];
  renderWizard();
  const text = VOICE_SAMPLES[lang].o, o = $('#vOrig'), w = $('#vWave');
  w.classList.add('on');
  let i = 0;
  const tick = setInterval(() => {
    i += 3; S.voice.original = text.slice(0, i); if ($('#vOrig')) $('#vOrig').value = S.voice.original;
    if (i >= text.length) { clearInterval(tick); S.voice.original = text; $('#vWave')?.classList.remove('on'); processVoice(); }
  }, 22);
}

/* ---------- review ---------- */
function reviewHTML() {
  const a = S.a, p = pal(), list = v => (v && v.length ? v.join(', ') : '<span style="color:var(--muted)">not set, we’ll decide</span>');
  const cat = CATEGORIES.find(c => c.v === a.category);
  const rows = [
    ['Creating', list((a.outputs || []).map(o => ({ website: 'Website', store: 'Online store', graphics: 'Graphics', video: 'Video' })[o])), 0],
    ['Brand', `<b style="font-size:14px;color:var(--ink);text-transform:none;letter-spacing:0">${esc(a.name || 'Unnamed')}</b> · <span class="sw-inline">${[p.primary, p.secondary, p.accent].map(c => `<i style="background:${c}"></i>`).join('')}</span> ${esc(p.name)}`, 1],
    ['Business', `${esc(cat ? cat.label : '—')} · ${esc(a.offering || '')} · ${esc(a.city || '')}`, 2],
    ['Model', `${esc(a.price || '')} · ${list(a.channels)} · ${list(a.payments)}`, 3],
    ['Audience', `${esc(a.market || '')} · ${list(a.ages)} · ${esc(a.gender || '')}`, 4],
    ['Different', list(a.usp), 5],
    ['Personality', `${list(a.voiceWords)} · ${FONTS[a.font].label}`, 6],
    ['Your words', S.voice.english ? `“${esc(S.voice.english.slice(0, 110))}${S.voice.english.length > 110 ? '…' : ''}”` : list([]), 9],
    ['Goal', `${esc(a.goal || '')} · ${esc(a.cta || '')} · ${list(a.occasions)}`, 10],
  ];
  return `<div class="review-grid">
    <div class="summary">${rows.map(([k, v, s]) => `<div class="row"><b>${k}</b><div>${v}</div><button type="button" class="edit" data-goto="${s}">Edit</button></div>`).join('')}</div>
    <div class="wa-connect" id="waConnect">${waConnectInner()}</div>
  </div>`;
}

function qrHTML() {
  const n = 21, cells = [];
  const finder = (r, c) => { for (const [fr, fc] of [[0, 0], [0, 14], [14, 0]]) { const y = r - fr, x = c - fc; if (y >= 0 && y < 7 && x >= 0 && x < 7) return (y === 0 || y === 6 || x === 0 || x === 6 || (y > 1 && y < 5 && x > 1 && x < 5)) ? 1 : 0; } return -1; };
  let seed = 7;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const f = finder(r, c); seed = (seed * 9301 + 49297) % 233280; cells.push(f === -1 ? (seed / 233280 > .52 ? 1 : 0) : f); }
  return `<div class="qr" aria-label="QR code">${cells.map(v => `<i class="${v ? '' : 'o'}"></i>`).join('')}</div>`;
}

function waConnectInner() {
  const code = 'JOIN ' + ((S.a.name || 'BRAND').replace(/[^a-z]/gi, '').slice(0, 5).toUpperCase() || 'BRAND') + '-4821';
  if (S.wa.linked) return `<h4>WhatsApp linked</h4><div class="linked">✓ ${esc(S.a.phone || '+91 98xxx xxxxx')} can now send commands</div>
    <p>Try messages like “Diwali post 20% off”, “add product Blue Vase 799” or a voice note in Hindi. No app or login needed.</p>
    <button type="button" class="btn wa" data-act="openwa">Open WhatsApp simulator</button>`;
  if (S.wa.linking) return `<h4>Scan or send the code</h4><div style="display:flex;gap:14px;align-items:center">${qrHTML()}<p>Scan with WhatsApp, or send <b style="color:#fff">${esc(code)}</b> to <b style="color:#fff">+1 555 0100</b>.<br><br>Waiting for your message…</p></div>`;
  return `<h4>Run it from WhatsApp</h4><p>Link your number once. After that, send commands, photos or voice notes to create posts, update your site or check orders, without opening the app.</p>
    <input class="input" data-text="phone" value="${esc(S.a.phone || '')}" placeholder="+91 98xxx xxxxx" aria-label="WhatsApp number">
    <button type="button" class="btn wa" data-act="linkwa">Link WhatsApp</button>`;
}

/* ---------- wizard shell ---------- */
function renderWizard() {
  S.screen = 'wizard';
  const st = STEPS[S.step], last = S.step === STEPS.length - 1;
  const pct = Math.round((S.step / (STEPS.length - 1)) * 100);
  app.innerHTML = `<div class="wizard">
    <nav class="rail" aria-label="Steps"><div class="rail-progress"><i style="width:${pct}%"></i></div><ol>
      ${STEPS.map((s, i) => `<li class="${i === S.step ? 'active' : ''} ${i < S.maxStep || (i < S.step) ? 'done' : ''}"><button type="button" data-goto="${i}"><span class="num">${i < S.step || i < S.maxStep ? '✓' : i + 1}</span><span class="t">${s.kicker}</span></button></li>`).join('')}
    </ol></nav>
    <section class="panel">
      <span class="panel-kicker">Step ${S.step + 1} · ${st.kicker}</span>
      <h2>${st.title}</h2><p class="why">${st.why || ''}</p>
      <div class="fields">${st.fields.filter(visible).map(renderField).join('')}</div>
      <div class="panel-nav">
        <button type="button" class="btn ghost" data-act="back" ${S.step === 0 ? 'disabled' : ''}>Back</button>
        <span class="count">${S.step + 1} of ${STEPS.length}</span>
        <div class="right">${!last && S.step > 0 ? '<button type="button" class="btn ghost" data-act="next">Skip</button>' : ''}
          <button type="button" class="btn ${last ? 'violet lg' : ''}" data-act="${last ? 'generate' : 'next'}">${last ? 'Generate my brand kit →' : 'Continue'}</button></div>
      </div>
    </section></div>`;
}

function goStep(i) {
  if (S.voice.rec) stopRec();
  if (i > 0 && !(S.a.outputs || []).length) { S.step = 0; renderWizard(); toast('Pick at least one thing to create'); return; }
  S.step = Math.max(0, Math.min(STEPS.length - 1, i)); S.maxStep = Math.max(S.maxStep, S.step);
  renderWizard(); window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ================= generation ================= */
function generate() {
  const a = S.a, outs = a.outputs || [];
  const steps = [
    'Reading your answers (no prompt needed)',
    S.logo ? 'Applying the palette from your logo' : 'Creating a monogram and palette',
    `Writing copy in a ${(a.voiceWords || ['clear']).slice(0, 2).join(' & ').toLowerCase()} voice`,
    outs.includes('website') && `Laying out ${(a.pages || []).length || 5} website pages`,
    outs.includes('store') && `Setting up your store with ${(a.payments || ['UPI']).join(', ')}`,
    outs.includes('graphics') && `Designing ${(a.formats || []).length || 4} social graphics`,
    outs.includes('video') && `Storyboarding a ${a.videoLen || '15s reel'}${a.voiceover && a.voiceover !== 'No voiceover' ? ' with ' + a.voiceover + ' voiceover' : ''}`,
    'Checking colour contrast and accessibility',
  ].filter(Boolean);
  const ov = $('#gen'); ov.hidden = false;
  ov.innerHTML = `<div class="gen-box"><h3>Building ${esc(a.name || 'your brand')}…</h3><ul class="gen-steps">${steps.map(s => `<li><span class="d"></span>${esc(s)}</li>`).join('')}</ul></div>`;
  const lis = $$('.gen-steps li', ov);
  lis.forEach((li, i) => {
    setTimeout(() => li.classList.add('on'), i * 480);
    setTimeout(() => { li.classList.add('done'); li.querySelector('.d').textContent = '✓'; }, i * 480 + 420);
  });
  setTimeout(() => { ov.hidden = true; S.tab = null; renderResults(); window.scrollTo(0, 0); }, lis.length * 480 + 500);
}

/* ================= content generation (templated) ================= */
const USP_HEAD = {
  'Handmade': 'Shaped by hand, made to last.', 'Lowest price': 'Better quality. Fairer prices.', 'Fastest delivery': 'Ordered today. At your door tomorrow.',
  'Premium quality': 'Quality you can feel instantly.', 'Eco-friendly': 'Good for you. Kinder to the planet.', 'Family legacy': 'Three generations of getting it right.',
  'Expert team': 'Experts who actually pick up the phone.', 'Customisable': 'Made exactly the way you want it.', 'Award-winning': 'Recognised for doing it right.',
  'Local & authentic': 'The real thing, straight from the source.',
};
const USP_HEAD_HI = { 'Handmade': 'हाथों से गढ़ा, बरसों चलने वाला।', 'Eco-friendly': 'आपके लिए अच्छा, धरती के लिए बेहतर।', 'Premium quality': 'ऐसी क्वालिटी जो तुरंत महसूस हो।' };
const PAIN_ANS = {
  'Hard to find genuine products': ['Genuinely authentic', 'Every piece can be traced back to the person who made it.'],
  'Too expensive elsewhere': ['Fair, honest pricing', 'No middlemen. You pay for the craft, not the mark-up.'],
  'Poor service elsewhere': ['People who care', 'Real humans on WhatsApp, 7 days a week.'],
  'Slow delivery': ['Ships in 48 hours', 'Packed with care and tracked to your door.'],
  'Don’t trust online brands': ['Easy returns', '7-day returns and cash on delivery on every order.'],
  'Too complicated': ['Simple from start to finish', 'Order in three taps, or just send us a message.'],
};
const OCC_HI = { 'Diwali': 'दिवाली', 'Holi': 'होली', 'Eid': 'ईद', 'Christmas': 'क्रिसमस', 'New Year': 'नया साल' };

function info() {
  const a = S.a, cat = CAT_COPY[a.category] || CAT_COPY.default, catObj = CATEGORIES.find(c => c.v === a.category);
  const name = a.name || 'Your Brand';
  const base = { Budget: 299, 'Mid-range': 799, Premium: 1499, Luxury: 4999 }[a.price] || 799;
  const prods = [0, 1, 2].map(i => ({ name: (a.products || [])[i] || cat.products[i], price: base + i * Math.round(base * .4 / 50) * 50 }))
    .concat(S.extraProducts);
  const usps = (a.usp || []).length ? a.usp : ['Premium quality'];
  const pains = (a.pains || []).length ? a.pains : ['Poor service elsewhere', 'Slow delivery', 'Don’t trust online brands'];
  const why = pains.slice(0, 3).map(p => PAIN_ANS[p]);
  while (why.length < 3) why.push([usps[why.length] || 'Made with care', 'Every order is checked by hand before it leaves us.']);
  const aud = [...(a.interests || []).slice(0, 2)].map(s => s.toLowerCase());
  const city = (a.city || '').split(',')[0];
  return {
    name, initials: name.split(/\s|&/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase(),
    tagline: a.tagline || cat.tagline,
    hero: USP_HEAD[usps[0]] || cat.hero,
    heroHi: USP_HEAD_HI[usps[0]],
    sub: `${usps.slice(0, 2).join(', ')} ${(catObj ? catObj.label : 'goods').toLowerCase()}${city ? ' from ' + city : ''}${aud.length ? ', for people who care about ' + aud.join(' and ') : ''}.`,
    prods, usps, why, city,
    cta: a.cta || 'Shop now',
    occasion: (a.occasions || [])[0] || 'New arrivals', offer: '20% off',
    handle: a.social || '@' + name.toLowerCase().replace(/[^a-z0-9]/g, ''),
    domain: name.toLowerCase().replace(/[^a-z0-9]/g, '') + '.brandweave.site',
    phone: a.phone || '+91 98xxx xxxxx',
    reach: { 'My city': `Delivering across ${city || 'the city'}`, 'My state / region': 'Delivering across the region', 'Nationwide': 'Free shipping across India', 'International': 'Shipping worldwide' }[a.reach] || 'Fast, tracked delivery',
  };
}

function brandVars() {
  const p = pal(), f = FONTS[S.a.font || 'serif'].family, radius = Math.round(24 - S.a.tone[0] * .2);
  return `--p:${p.primary};--s:${p.secondary};--a:${p.accent};--sbg:${p.bg};--sink:${p.ink};--on-p:${onColor(p.primary)};--on-s:${onColor(p.secondary)};--on-a:${onColor(p.accent)};--f:${f};--r:${radius}px`;
}
const logoHTML = I => S.logo ? `<img src="${S.logo}" alt="${esc(I.name)} logo">` : `<span class="mono">${esc(I.initials)}</span>`;

function productArt(i) {
  const p = pal(), cols = [p.accent, p.secondary, p.primary, p.accent];
  const bg = `linear-gradient(160deg, ${tune(p.secondary, { s: .3, l: .88 })}, ${tune(p.primary, { s: .35, l: .78 })})`;
  const radii = ['40% 40% 46% 46%', '50% 50% 18% 18%', '18px', '50%'];
  return `<div class="pimg" style="background:${bg}"><div class="shape" style="background:${cols[i % 4]};border-radius:${radii[i % 4]}"></div></div>`;
}
const fmt = n => '₹' + Number(n).toLocaleString('en-IN');

function siteHTML(store) {
  const I = info(), a = S.a, feats = a.webFeatures || [], multi = feats.includes('Multiple languages');
  const links = store ? ['Shop', 'Collections', 'Gifting', 'About'] : (a.pages || ['Home', 'About', 'Services', 'Contact']).slice(0, 5);
  const heroText = S.lang === 'HI' && I.heroHi ? I.heroHi : esc(I.hero);
  return `<div class="site-wrap"><div class="site" style="${brandVars()}">
    <div class="s-nav"><div class="s-logo">${logoHTML(I)}<span class="logo-name">${esc(I.name)}</span></div>
      <div class="s-links">${links.map(l => `<span>${esc(l)}</span>`).join('')}</div>
      <div style="display:flex;gap:10px;align-items:center">${multi ? `<div class="lang-toggle"><span class="${S.lang === 'EN' ? 'on' : ''}" data-lang="EN">EN</span><span class="${S.lang === 'HI' ? 'on' : ''}" data-lang="HI">हिं</span></div>` : ''}
      ${store ? `<button type="button" class="s-btn cart-pill" aria-label="Cart">Cart <em>${S.cart}</em></button>` : `<button type="button" class="s-btn">${esc(I.cta)}</button>`}</div></div>
    <div class="s-hero"><div><span class="tag">${esc(I.tagline)}</span><h1>${heroText}</h1><p>${esc(I.sub)}</p>
      <div class="acts"><button type="button" class="s-btn">${esc(I.cta)}</button><button type="button" class="s-btn alt">${store ? 'Gift ideas' : 'Our story'}</button></div></div>
      <div class="s-art"><div class="blob b1"></div><div class="blob b2"></div>${S.logo ? `<div class="logo-big"><img src="${S.logo}" alt=""></div>` : ''}</div></div>
    <div class="s-strip">${I.usps.slice(0, 3).map(u => `<span>✦ ${esc(u)}</span>`).join('')}<span>✦ ${esc(I.reach)}</span></div>
    <div class="s-sec"><h2>${store ? 'Best sellers' : 'What we offer'}</h2><p>${store ? 'Loved by customers, made in small batches.' : 'A few things people come back to us for.'}</p>
      ${store ? `<div class="filters"><span>All</span>${['New', 'Gifting', 'Under ' + fmt(I.prods[1].price)].map(f => `<span>${esc(f)}</span>`).join('')}</div>` : ''}
      <div class="s-grid">${I.prods.slice(0, store ? 6 : 3).map((p, i) => `<div class="s-card"><div class="img">${productArt(i)}${i === 0 ? '<span class="badge">Best seller</span>' : ''}${p.isNew ? '<span class="badge">New · via WhatsApp</span>' : ''}</div>
        <div class="body"><h3>${esc(p.name)}</h3><p>${esc(I.usps[i % I.usps.length])}${I.city ? ' · ' + esc(I.city) : ''}</p>
        <div class="row">${store || S.a.offering !== 'Services' ? `<span class="price">${fmt(p.price)}</span>` : '<span></span>'}${store ? `<button type="button" class="s-btn" data-act="addcart" style="padding:8px 14px">Add</button>` : `<button type="button" class="s-btn alt" style="padding:8px 14px">Details</button>`}</div></div></div>`).join('')}</div>
      ${store ? `<div class="pay-row">${(a.payments || ['UPI', 'Cards']).map(p => `<span>${esc(p)}</span>`).join('')}${(a.storeFeatures || []).map(f => `<span>✓ ${esc(f)}</span>`).join('')}</div>` : ''}
    </div>
    <div class="s-sec" style="padding-top:10px"><h2>Why ${esc(I.name)}</h2><p>We built this for the problems you told us about.</p>
      <div class="s-why">${I.why.map(([t, d]) => `<div><b>${esc(t)}</b><span>${esc(d)}</span></div>`).join('')}</div></div>
    <div class="s-quote"><blockquote>“{{review_quote}}: a real review from your Google profile goes here.”</blockquote><small>Placeholder, never made up</small></div>
    <div class="s-foot"><span><b>${esc(I.name)}</b> · ${esc(a.city || 'Your city')}</span><span>${esc(I.handle)} · ${esc(I.phone)}</span></div>
  </div>${feats.includes('WhatsApp chat button') || store ? '<div class="s-wa">💬</div>' : ''}</div>`;
}

function browserFrame(inner, path = '') {
  const I = info();
  return `<div class="browser"><div class="browser-bar"><div class="dots"><i></i><i></i><i></i></div><div class="url">🔒 ${esc(I.domain)}${path}</div>
    <div class="device-toggle"><button type="button" class="${S.device === 'desktop' ? 'on' : ''}" data-device="desktop">Desktop</button><button type="button" class="${S.device === 'mobile' ? 'on' : ''}" data-device="mobile">Mobile</button></div></div>
    <div class="viewport ${S.device}">${inner}</div></div>`;
}

/* ---------- graphics ---------- */
function gfxPost(I, o = {}) {
  const occ = o.occasion || I.occasion, off = o.offer || I.offer;
  return `<div class="gfx sq gfx-post"><div class="circ"></div><div class="circ2"></div>
    <div class="gl">${logoHTML(I)}${esc(I.name)}</div>
    <div><div class="occ">${esc(occ)} special</div><div class="big">${esc(o.headline || I.prods[0].name)}</div><span class="off">${esc(off)}</span></div>
    <div class="small">${esc(I.cta)} · ${esc(I.handle)}</div></div>`;
}
function gfxStory(I) {
  return `<div class="gfx tall gfx-story"><div class="gl">${logoHTML(I)}${esc(I.name)}</div>
    <div class="panel-img">${productArt(1)}</div>
    <div><div class="big">${esc(I.prods[1].name)}</div><div class="small" style="margin:6px 0 14px">${esc(I.usps.slice(0, 2).join(' · '))}</div><div class="swipe">${esc(I.cta)} ↑</div></div></div>`;
}
function gfxStatus(I, o = {}) {
  return `<div class="gfx tall gfx-status"><div class="gl">${logoHTML(I)}${esc(I.name)}</div><div class="occ">${esc(o.occasion || I.occasion)}</div>
    <div class="big">${esc(o.offer || I.offer)}<br>on everything</div><div class="small">Reply “ORDER” to this status</div></div>`;
}
function gfxBanner(I) {
  return `<div class="gfx wide gfx-banner"><div><div class="gl">${logoHTML(I)}${esc(I.name)}</div><div class="big" style="margin:10px 0">${esc(I.hero)}</div><span class="off">${esc(I.cta)}</span></div><div class="pane">${productArt(0)}</div></div>`;
}
const FORMAT_MAP = {
  'Instagram post': ['1080×1080', gfxPost], 'Instagram story': ['1080×1920', gfxStory], 'WhatsApp status': ['1080×1920', gfxStatus],
  'Facebook cover': ['1640×624', gfxBanner], 'Google ad banner': ['1200×628', gfxBanner], 'YouTube thumbnail': ['1280×720', gfxBanner], 'Print flyer': ['A4', gfxStory],
};
function graphicsHTML() {
  const I = info(), fmts = (S.a.formats || []).length ? S.a.formats : ['Instagram post', 'Instagram story', 'WhatsApp status', 'Google ad banner'];
  const tags = ['#' + I.name.replace(/[^a-z0-9]/gi, ''), ...(I.usps.slice(0, 2).map(u => '#' + u.replace(/[^a-z]/gi, ''))), I.city ? '#' + I.city.replace(/\s/g, '') : '', '#' + I.occasion.replace(/[^a-z]/gi, ''), '#ShopLocal'].filter(Boolean);
  return `<div class="meta-row"><span>${fmts.length} formats</span><span>${esc(S.a.frequency || 'Launch set')}</span><span>Occasion: ${esc(I.occasion)}</span><span>Image style: ${esc(S.a.imagery || 'Real photography')}</span></div>
  <div class="gfx-wrap" style="${brandVars()}">${fmts.map(f => {
    const [size, fn] = FORMAT_MAP[f] || FORMAT_MAP['Instagram post'];
    return `<div class="gfx-item"><h4><span>${esc(f)} · ${size}</span><span class="mini-btns"><button type="button" data-toast="Downloaded ${esc(f)} (demo)">Download</button><button type="button" data-toast="Scheduled for 7:00 pm (demo)">Schedule</button></span></h4>${fn(I)}
      ${f === 'Instagram post' ? `<div class="caption-card"><b>Caption:</b> ${esc(I.occasion)} is better with something made with care. ${esc(I.offer)} on our ${esc(I.prods[0].name.toLowerCase())} this week. ${esc(I.cta)} via the link in bio.<br><span style="color:var(--violet)">${tags.map(esc).join(' ')}</span></div>` : ''}</div>`;
  }).join('')}</div>`;
}

/* ---------- video ---------- */
function scenes() {
  const I = info(), hi = S.a.voiceover === 'Hindi', occ = OCC_HI[I.occasion] || I.occasion;
  return [
    { t1: I.name, t2: I.tagline, vis: 'logo', vo: hi ? `पेश है ${I.name}` : `Introducing ${I.name}.`, d: 'Logo reveal, soft zoom' },
    { t1: I.prods[0].name, t2: I.usps[0], vis: 'p0', vo: hi ? `${I.prods[0].name}, खास आपके लिए` : `${I.prods[0].name}, made just for you.`, d: 'Product hero, slow rotate' },
    { t1: I.usps.slice(0, 2).join(' · '), t2: I.city ? 'From ' + I.city : 'Made with care', vis: 'p1', vo: hi ? 'असली, भरोसेमंद और आपके शहर से' : 'Authentic, trusted and made locally.', d: 'Kinetic text over texture' },
    { t1: `${I.offer}`, t2: `${I.occasion} special`, vis: 'p2', vo: hi ? `${occ} पर ${I.offer} की छूट` : `Get ${I.offer} this ${I.occasion}.`, d: 'Offer burst, accent flash' },
    { t1: I.cta, t2: I.handle, vis: 'logo', vo: hi ? `अभी ऑर्डर करें: ${I.handle}` : `${I.cta} at ${I.handle}.`, d: 'End card with logo and CTA' },
  ];
}
function videoHTML() {
  const I = info(), sc = scenes(), a = S.a, total = parseInt(a.videoLen) || 15, per = (total / sc.length).toFixed(1);
  return `<div class="video-wrap" style="${brandVars()}">
    <div><div class="reel" id="reel" style="--dur:1.8s">
      <div class="bar">${sc.map(() => '<i><b></b></i>').join('')}</div>
      ${sc.map((s, i) => `<div class="scene ${i === 0 ? 'on' : ''}" style="${i % 2 ? 'background:var(--s);color:var(--on-s)' : ''}">
        <div class="vis">${s.vis === 'logo' ? (S.logo ? `<img src="${S.logo}" alt="">` : `<span class="mono" style="width:100%;height:100%;font-size:34px">${esc(I.initials)}</span>`) : `<div style="position:relative;width:100%;height:100%">${productArt(+s.vis[1])}</div>`}</div>
        <div class="t1">${esc(s.t1)}</div><div class="t2">${esc(s.t2)}</div></div>`).join('')}
      <div class="sub" id="reelSub">${esc(sc[0].vo)}</div>
      <button type="button" class="play" data-act="play" aria-label="Play preview"><span>▶</span></button>
    </div></div>
    <div><div class="meta-row"><span>${esc(a.videoLen || '15s reel')}</span><span>9:16 + 16:9</span><span>${esc(a.videoStyle || 'Product showcase')}</span><span>Music: ${esc(a.music || 'Upbeat')}</span><span>Voiceover: ${esc(a.voiceover || 'English')}</span></div>
      <div class="storyboard">${sc.map((s, i) => `<div class="sb" data-sb="${i}"><div class="thumb" style="${i % 2 ? 'background:var(--s);color:var(--on-s)' : ''}">${esc(s.t1)}</div>
        <div><b>Scene ${i + 1} · ${per}s</b><small>${esc(s.d)}</small><div class="vo">🎙 ${esc(s.vo)}</div></div></div>`).join('')}</div></div>
  </div>`;
}
let reelTimers = [];
function playReel() {
  reelTimers.forEach(clearTimeout); reelTimers = [];
  const reel = $('#reel'); if (!reel) return;
  const sc = $$('.scene', reel), bars = $$('.bar i', reel), sbs = $$('.sb'), list = scenes(), dur = 1800;
  $('.play', reel).hidden = true;
  const show = i => {
    sc.forEach((s, j) => s.classList.toggle('on', j === i));
    bars.forEach((b, j) => { b.classList.toggle('done', j < i); b.classList.toggle('cur', j === i); });
    sbs.forEach((b, j) => b.classList.toggle('on', j === i));
    $('#reelSub').textContent = list[i].vo;
  };
  sc.forEach((_, i) => reelTimers.push(setTimeout(() => show(i), i * dur)));
  reelTimers.push(setTimeout(() => { bars.forEach(b => { b.classList.add('done'); b.classList.remove('cur'); }); const p = $('.play', reel); if (p) { p.hidden = false; p.querySelector('span').textContent = '↻'; } }, sc.length * dur));
}

/* ---------- brief (the prompt the user never wrote) ---------- */
function sliderWords() {
  const names = [['Playful', 'Serious'], ['Modern', 'Classic'], ['Minimal', 'Expressive'], ['Affordable', 'Exclusive'], ['Friendly', 'Authoritative']];
  return names.map(([l, r], i) => { const v = S.a.tone[i]; return v < 40 ? `leans ${l.toLowerCase()}` : v > 60 ? `leans ${r.toLowerCase()}` : `balanced ${l.toLowerCase()}/${r.toLowerCase()}`; });
}
function buildBrief() {
  const a = S.a, p = pal();
  return {
    outputs: a.outputs,
    identity: { name: a.name || '', tagline: a.tagline || '', city: a.city || '', logo: { uploaded: !!S.logo, colors: S.logoColors } },
    palette: { name: p.name, primary: p.primary, secondary: p.secondary, accent: p.accent, bg: p.bg, ink: p.ink },
    category: { id: a.category || '', offering: a.offering || '', stage: a.stage || '', team_size: a.size || '' },
    business_model: { revenue: a.revenue || [], price_positioning: a.price || '', avg_order: a.aov || '', channels: a.channels || [], reach: a.reach || '', payments: a.payments || [] },
    audience: { market: a.market || '', ages: a.ages || [], gender: a.gender || '', interests: a.interests || [], languages: a.custLangs || [] },
    differentiation: { top_offerings: (a.products || []).filter(Boolean), usps: a.usp || [], pains_solved: a.pains || [], competitors: a.competitors || '' },
    personality: { sliders: Object.fromEntries(['playful_serious', 'modern_classic', 'minimal_expressive', 'affordable_exclusive', 'friendly_authoritative'].map((k, i) => [k, a.tone[i]])), voice: a.voiceWords || [], typography: a.font, imagery: a.imagery || '' },
    deliverables: {
      website: a.outputs.includes('website') ? { pages: a.pages || [], features: a.webFeatures || [] } : null,
      store: a.outputs.includes('store') ? { features: a.storeFeatures || [], sku_count: a.sku || '' } : null,
      graphics: a.outputs.includes('graphics') ? { formats: a.formats || [], frequency: a.frequency || '' } : null,
      video: a.outputs.includes('video') ? { length: a.videoLen || '', style: a.videoStyle || '', music: a.music || '', voiceover: a.voiceover || '' } : null,
    },
    references: { images: S.refs.length, urls: (a.refUrls || '').split(',').map(s => s.trim()).filter(Boolean), liked_styles: Object.keys(a.styles).filter(k => a.styles[k] === 1), disliked_styles: Object.keys(a.styles).filter(k => a.styles[k] === -1) },
    voice_note: { language: S.voice.lang, original: S.voice.original, english: S.voice.english, extracted: S.voice.extracted },
    goals: { primary: a.goal || '', cta: a.cta || '', occasions: a.occasions || [], launch: a.launch || '', budget: a.budget || '', social: a.social || '', whatsapp: a.phone || '' },
  };
}
function compiledPrompt() {
  const a = S.a, I = info(), p = pal(), cat = CATEGORIES.find(c => c.v === a.category);
  const outs = (a.outputs || []).map(o => ({ website: 'a website', store: 'an online store', graphics: 'social media graphics', video: 'a promo video' })[o]).join(', ');
  return `SYSTEM: <BrandWeave master prompt: see MASTER_PROMPT.md>

USER (compiled automatically from ${STEPS.length} guided steps; the owner typed 0 prompts):
Create ${outs} for "${I.name}", a ${(a.price || 'mid-range').toLowerCase()} ${cat ? cat.label.toLowerCase() : 'small'} business${a.city ? ' based in ' + a.city : ''} (${a.stage || 'stage not given'}, team ${a.size || 'n/a'}).

Brand: tagline "${I.tagline}". Palette ${p.name}: primary ${p.primary}, secondary ${p.secondary}, accent ${p.accent}, background ${p.bg}, text ${p.ink}.${S.logo ? ` Logo colours detected: ${S.logoColors.join(', ')}.` : ' No logo, so create a monogram "' + I.initials + '".'}
Typography: ${FONTS[a.font].label} headlines. Imagery: ${a.imagery || 'your choice'}.
Personality: ${sliderWords().join('; ')}. Voice: ${(a.voiceWords || []).join(', ') || 'clear and warm'}.

Business model: ${(a.revenue || []).join(', ') || 'one-time sales'}; typical order ${a.aov || 'n/a'}; sells via ${(a.channels || []).join(', ') || 'n/a'}; reach: ${a.reach || 'n/a'}; payments: ${(a.payments || []).join(', ') || 'n/a'}.
Audience: ${a.market || 'B2C'}, ages ${(a.ages || []).join(', ') || 'all'}, ${a.gender || 'everyone'}, interested in ${(a.interests || []).join(', ') || 'n/a'}. Customer languages: ${(a.custLangs || ['English']).join(', ')}.
Differentiators: ${I.usps.join(', ')}. Pains to address: ${(a.pains || []).join('; ') || 'n/a'}. Top offerings: ${I.prods.slice(0, 3).map(x => x.name).join(', ')}. Competitors: ${a.competitors || 'n/a'}.
References: ${S.refs.length} uploaded images; URLs: ${a.refUrls || 'none'}; liked styles: ${Object.keys(a.styles).filter(k => a.styles[k] === 1).join(', ') || 'none'}; avoid: ${Object.keys(a.styles).filter(k => a.styles[k] === -1).join(', ') || 'none'}.
Owner's own words (${(LANGS.find(l => l[0] === S.voice.lang) || ['', ''])[1]}, translated): "${S.voice.english || 'not provided'}"

Deliverables:
${a.outputs.includes('website') ? `- Website pages: ${(a.pages || []).join(', ') || 'Home, About, Contact'}; features: ${(a.webFeatures || []).join(', ') || 'none'}\n` : ''}${a.outputs.includes('store') ? `- Store: ${a.sku || '1–10'} products; features: ${(a.storeFeatures || []).join(', ') || 'basic'}\n` : ''}${a.outputs.includes('graphics') ? `- Graphics: ${(a.formats || []).join(', ') || 'Instagram post, story'}; cadence: ${a.frequency || 'launch set'}\n` : ''}${a.outputs.includes('video') ? `- Video: ${a.videoLen || '15s reel'}, ${a.videoStyle || 'product showcase'}, ${a.music || 'upbeat'} music, voiceover: ${a.voiceover || 'English'}\n` : ''}
Goal: ${a.goal || 'grow sales'}. Primary CTA: "${I.cta}". Prepare variants for: ${(a.occasions || []).join(', ') || 'none'}. Launch: ${a.launch || 'flexible'}.
Return JSON in the master prompt's response format.`;
}
function hlJSON(o) { return esc(JSON.stringify(o, null, 2)).replace(/(&quot;[^&]*?&quot;)(\s*:)/g, '<span class="k">$1</span>$2').replace(/: (&quot;.*?&quot;)/g, ': <span class="s">$1</span>'); }
function briefHTML() {
  return `<p style="margin:0 0 16px;color:var(--muted);max-width:760px">The owner never wrote a prompt. Their taps, uploads and voice note are compiled into this <b>Brand Brief</b> and a full prompt, which go to the generation engine together with the master prompt.</p>
  <div class="brief"><div><h4>Compiled prompt <button type="button" class="btn ghost" data-copy="prompt" style="padding:6px 12px;font-size:12px">Copy</button></h4><div class="code" id="cPrompt">${esc(compiledPrompt())}</div></div>
  <div><h4>Brand Brief JSON <button type="button" class="btn ghost" data-copy="json" style="padding:6px 12px;font-size:12px">Copy</button></h4><div class="code">${hlJSON(buildBrief())}</div></div></div>`;
}

/* ---------- results shell ---------- */
function renderResults() {
  S.screen = 'results';
  reelTimers.forEach(clearTimeout);
  const outs = S.a.outputs || [], I = info(), p = pal();
  const tabs = [...outs.map(o => [o, { website: 'Website', store: 'Online store', graphics: 'Graphics', video: 'Promo video' }[o]]), ['brief', 'Brief & prompt']];
  if (!S.tab || !tabs.some(t => t[0] === S.tab)) S.tab = tabs[0][0];
  const body = { website: () => browserFrame(siteHTML(false)), store: () => browserFrame(siteHTML(true), '/shop'), graphics: graphicsHTML, video: videoHTML, brief: briefHTML }[S.tab]();
  app.innerHTML = `<section class="results">
    <div class="res-head"><div><span class="eyebrow" style="margin:0">Brand kit ready</span><h2>${esc(I.name)}</h2><p>${outs.length} deliverables built from your answers. Change anything here or from WhatsApp.</p></div>
      <div class="kit"><span class="sw-inline">${[p.primary, p.secondary, p.accent, p.bg].map(c => `<i style="background:${c}"></i>`).join('')}</span>
        <button type="button" class="btn ghost" data-act="edit">Edit answers</button><button type="button" class="btn ghost" data-act="generate">Regenerate</button><button type="button" class="btn" data-toast="Published to ${esc(I.domain)} (demo)">Publish</button></div></div>
    <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" class="tab ${S.tab === k ? 'on' : ''}" data-tab="${k}" aria-selected="${S.tab === k}">${l}</button>`).join('')}</div>
    <div id="tabBody">${body}</div></section>`;
}

/* ================= WhatsApp simulator ================= */
const waBody = $('#waBody');
const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
function addMsg(from, html) {
  const d = document.createElement('div'); d.className = 'bub ' + from;
  d.innerHTML = html + `<time>${now()}${from === 'me' ? ' <span style="color:#53bdeb">✓✓</span>' : ''}</time>`;
  waBody.appendChild(d); waBody.scrollTop = waBody.scrollHeight;
}
function botSay(html, delay = 900) {
  return new Promise(res => {
    const t = document.createElement('div'); t.className = 'wa-typing'; t.innerHTML = '<i></i><i></i><i></i>';
    waBody.appendChild(t); waBody.scrollTop = waBody.scrollHeight;
    setTimeout(() => { t.remove(); addMsg('bot', html); res(); }, delay);
  });
}
const QUICK = ['Diwali post 20% off', 'Change colour to blue', 'Add product Blue Vase 799', '15s reel for new arrivals', 'Status', 'दिवाली के लिए पोस्ट बनाओ', 'help'];
function openWA() {
  const w = $('#wa'); w.classList.add('open'); w.setAttribute('aria-hidden', 'false');
  $('#waQuick').innerHTML = QUICK.map(q => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('');
  if (!S.wa.started) {
    S.wa.started = true;
    waBody.innerHTML = '<div class="wa-day">TODAY</div><div class="wa-day" style="background:#FFF3C4">🔒 Messages are end-to-end encrypted. Only verified owner numbers can run commands.</div>';
    const I = info();
    botSay(`Namaste 👋 This is <b>BrandWeave</b> on WhatsApp.\n${S.wa.linked ? `Your number is linked to <b>${esc(I.name)}</b>.` : 'This demo number is linked to your brand.'} No app or login needed.\n\nTell me what you need in any language, or send a voice note. Type <b>help</b> for ideas.`, 600);
  }
  setTimeout(() => $('#waText').focus(), 350);
}
function closeWA() { const w = $('#wa'); w.classList.remove('open'); w.setAttribute('aria-hidden', 'true'); }
const miniWrap = html => `<div class="attach" style="${brandVars()}">${html}</div>`;
const COLORS = { blue: '#2453D6', green: '#1F7A4D', red: '#C8302F', purple: '#5B3DF5', pink: '#D9488B', orange: '#E36A1E', black: '#17151F', yellow: '#C98A12', teal: '#0E7C7B', brown: '#7A4A2A', maroon: '#7B1E2B', navy: '#1B2A5E' };
const OCCASIONS = ['diwali', 'holi', 'eid', 'christmas', 'new year', 'valentine', 'wedding', 'sale', 'new arrivals', 'grand opening'];
const titleCase = s => s.replace(/\b\w/g, c => c.toUpperCase());
const rerender = () => { if (S.screen === 'results') renderResults(); else if (S.screen === 'wizard') renderWizard(); };

async function handleCommand(raw) {
  const text = raw.trim(); if (!text) return;
  const t = text.toLowerCase(), I = info();
  if (/^(hi|hello|hey|help|menu|\?|namaste)\b/.test(t)) {
    return botSay(`Here’s what you can send me:\n\n🖼 <b>“Diwali post 20% off”</b>: a ready-to-post creative\n🎬 <b>“15s reel for new arrivals”</b>: a video\n🛍 <b>“Add product Blue Vase 799”</b>: adds it to your store\n🎨 <b>“Change colour to green”</b>: updates every asset\n📈 <b>“Status”</b>: visits, orders, scheduled posts\n🎙 Voice notes in Hindi, Tamil and other languages work too.`);
  }
  if (/[ऀ-ॿ]/.test(text)) {
    await botSay(`🌐 Detected <b>Hindi</b> → “Make a Diwali post”`, 700);
    S.wa.lastPost = { occasion: 'Diwali', offer: I.offer };
    return botSay(`${miniWrap(gfxPost(I, S.wa.lastPost))}आपकी दिवाली पोस्ट तैयार है ✨\n1 पोस्ट करें · 2 बदलाव करें · 3 नया डिज़ाइन`, 1300);
  }
  if (/^(1|publish|yes|post it)$/.test(t) && S.wa.lastPost) {
    return botSay(`✅ Scheduled to <b>Instagram</b> and <b>Facebook</b> for today, 7:00 pm.\nAlso set as your WhatsApp status. You can see it in the content calendar in the app.`);
  }
  if (t === '2' && S.wa.lastPost) return botSay(`What should I change? For example:\n• “bigger text”\n• “use green”\n• “change offer to 30%”`);
  if ((t === '3' || /another|new version|regenerate/.test(t)) && S.wa.lastPost) {
    return botSay(`${miniWrap(gfxStatus(I, S.wa.lastPost))}Here’s another version ✨\n1 Publish · 2 Edit · 3 Another one`, 1300);
  }
  const offerM = t.match(/(\d{1,2})\s?%/);
  if (/offer to|change offer/.test(t) && offerM && S.wa.lastPost) {
    S.wa.lastPost.offer = offerM[1] + '% off';
    return botSay(`${miniWrap(gfxPost(I, S.wa.lastPost))}Updated the offer to <b>${offerM[1]}% off</b>.\n1 Publish · 2 Edit`, 1200);
  }
  if (/colou?r|use (\w+)$/.test(t)) {
    const name = Object.keys(COLORS).find(c => t.includes(c));
    if (!name) return botSay(`Which colour? I know: ${Object.keys(COLORS).join(', ')}.`);
    const hex = COLORS[name], p = pal();
    S.custom = { ...p, name: 'Custom (via WhatsApp)', primary: hex, bg: hslToHex(hsl(hex)[0], .3, .96) };
    rerender();
    return botSay(`🎨 Primary colour changed to <b>${name}</b> ${hex}\n<span class="sw-row"><i style="background:${hex}"></i><i style="background:${p.secondary}"></i><i style="background:${p.accent}"></i></span>Updated everywhere: website, store, graphics and video.${S.screen === 'results' ? '' : '\nOpen the app to see it.'}`);
  }
  if (/add product|new product/.test(t)) {
    const m = text.match(/product\s+(.+?)\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*)\s*$/i);
    const name = m ? titleCase(m[1]) : titleCase(text.replace(/.*product/i, '').trim() || 'New Product');
    const price = m ? +m[2].replace(/,/g, '') : 999;
    S.extraProducts.push({ name, price, isNew: true });
    if (!(S.a.outputs || []).includes('store')) S.a.outputs.push('store');
    rerender();
    return botSay(`🛍 Added to your store:\n<span class="link-card"><b>${esc(name)}</b>${fmt(price)} · in stock</span>I wrote a description, made the product card and added it to <b>Best sellers</b>.\nReply with a photo to replace the placeholder image.`, 1100);
  }
  if (/reel|video|short/.test(t)) {
    return botSay(`${miniWrap(`<div class="gfx tall gfx-status" style="aspect-ratio:9/12"><div class="gl">${logoHTML(I)}${esc(I.name)}</div><div class="big">${esc(I.prods[0].name)}</div><div style="font-size:34px">▶</div><div class="small">0:15 · ${esc(S.a.music || 'Upbeat')} · ${esc(S.a.voiceover || 'English')} VO</div></div>`)}🎬 Your 15s reel is ready: 5 scenes, ${esc(S.a.voiceover || 'English')} voiceover.\n1 Post as Reel · 2 Change music · 3 Another version`, 1600);
  }
  if (/post|poster|graphic|creative|banner|story|status update/.test(t)) {
    const occ = OCCASIONS.find(o => t.includes(o));
    S.wa.lastPost = { occasion: occ ? titleCase(occ) : I.occasion, offer: offerM ? offerM[1] + '% off' : I.offer };
    return botSay(`${miniWrap(gfxPost(I, S.wa.lastPost))}Your ${esc(S.wa.lastPost.occasion)} post is ready ✨ It uses your palette, logo and a ${(S.a.voiceWords || ['warm'])[0].toLowerCase()} tone.\n1 Publish · 2 Edit · 3 New version`, 1400);
  }
  if (/status|stats|orders|visits|report|sales/.test(t)) {
    return botSay(`<span class="link-card"><b>${esc(I.domain)}</b>Live · last updated ${now()}</span>📈 <b>This week</b>\n• 1,284 visits (+18%)\n• 23 orders · ₹41,400\n• 3 posts scheduled · next at 7:00 pm\n• 2 new WhatsApp enquiries\n\n(Demo data)`);
  }
  if (/website|site|link/.test(t)) return botSay(`<span class="link-card"><b>${esc(I.name)}</b>${esc(I.domain)}</span>Your site is live. Want to change something? For example: “change headline to …”`);
  return botSay(`I can help with that. Did you mean:\n1 Create a post\n2 Update the website\n3 Create a video\n\n(In production an AI intent router handles free-form requests like this one.)`);
}

function sendVoiceNote() {
  const b = $('#waMic'); b.classList.add('rec'); b.textContent = '●';
  setTimeout(async () => {
    b.classList.remove('rec'); b.textContent = '🎙';
    addMsg('me', `<span class="voice-note">▶ <span class="wave">${Array.from({ length: 18 }, (_, i) => `<i style="height:${4 + ((i * 7) % 14)}px"></i>`).join('')}</span> 0:04</span>`);
    const I = info();
    await botSay(`🎙 Transcribed (<b>Hindi</b>): “दिवाली के लिए 20% छूट वाली पोस्ट बनाओ”\n🌐 → “Make a Diwali post with 20% off”`, 1300);
    S.wa.lastPost = { occasion: 'Diwali', offer: '20% off' };
    botSay(`${miniWrap(gfxPost(I, S.wa.lastPost))}आपकी दिवाली पोस्ट तैयार है ✨\n1 पोस्ट करें · 2 बदलाव करें · 3 नया डिज़ाइन`, 1400);
  }, 1200);
}

/* ================= demo fill ================= */
async function fillDemo() {
  const d = JSON.parse(JSON.stringify(DEMO));
  S.a = { ...S.a, ...d };
  await loadLogo(DEMO_LOGO);
  S.voice = { lang: 'hi-IN', original: VOICE_SAMPLES['hi-IN'].o, english: VOICE_SAMPLES['hi-IN'].e, extracted: [], rec: false };
  S.voice.extracted = extractInsights(S.voice.english);
  S.extraProducts = []; S.maxStep = STEPS.length - 1;
  goStep(STEPS.length - 1);
  toast('Demo answers filled in. Click any step to see them.');
}

/* ================= events ================= */
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

document.addEventListener('click', e => {
  const el = e.target.closest('button, [data-lang], label.drop');
  if (!el) return;
  const d = el.dataset;
  if (d.chip) {
    const id = d.chip, v = d.v, multi = d.multi === '1', max = +d.max || 0;
    if (multi) {
      const arr = S.a[id] || (S.a[id] = []);
      if (arr.includes(v)) arr.splice(arr.indexOf(v), 1);
      else { if (max && arr.length >= max) { toast(`Pick up to ${max}`); return; } arr.push(v); }
      el.classList.toggle('on', arr.includes(v)); el.setAttribute('aria-pressed', arr.includes(v));
    } else {
      S.a[id] = S.a[id] === v ? '' : v;
      $$(`[data-chip="${id}"]`).forEach(b => { b.classList.toggle('on', b.dataset.v === S.a[id]); b.setAttribute('aria-pressed', b.dataset.v === S.a[id]); });
    }
    return;
  }
  if (d.pal) { S.palIdx = +d.pal; S.custom = null; $('#palField').innerHTML = paletteFieldInner(); return; }
  if (d.style) { const cur = S.a.styles[d.style] || 0; S.a.styles[d.style] = cur === 0 ? 1 : cur === 1 ? -1 : 0; renderWizard(); return; }
  if (d.unref) { S.refs.splice(+d.unref, 1); $('#refGrid').innerHTML = refsInner(); return; }
  if (d.goto !== undefined) { goStep(+d.goto); return; }
  if (d.sample) { playSample(d.sample); return; }
  if (d.tab) { S.tab = d.tab; renderResults(); return; }
  if (d.device) { S.device = d.device; renderResults(); return; }
  if (d.lang) { S.lang = d.lang; if (d.lang === 'HI' && !info().heroHi) toast('Hindi copy for this headline is created in production'); renderResults(); return; }
  if (d.toast) { toast(d.toast); return; }
  if (d.q) { addMsg('me', esc(d.q)); handleCommand(d.q); return; }
  if (d.copy) { navigator.clipboard?.writeText(d.copy === 'json' ? JSON.stringify(buildBrief(), null, 2) : compiledPrompt()).then(() => toast('Copied'), () => toast('Copy not allowed here')); return; }
  if (el.id === 'micBtn') { S.voice.rec ? stopRec() : startRec(); return; }
  switch (d.act) {
    case 'start': goStep(0); break;
    case 'demo': fillDemo(); break;
    case 'next': goStep(S.step + 1); break;
    case 'back': goStep(S.step - 1); break;
    case 'generate': if (S.voice.rec) stopRec(); generate(); break;
    case 'edit': goStep(0); break;
    case 'play': playReel(); break;
    case 'addcart': S.cart++; $$('.cart-pill em').forEach(x => x.textContent = S.cart); toast('Added to cart'); break;
    case 'openwa': openWA(); break;
    case 'linkwa':
      S.wa.linking = true; $('#waConnect').innerHTML = waConnectInner();
      setTimeout(() => { S.wa.linking = false; S.wa.linked = true; if ($('#waConnect')) $('#waConnect').innerHTML = waConnectInner(); toast('WhatsApp linked'); }, 2200);
      break;
  }
});

document.addEventListener('input', e => {
  const el = e.target, d = el.dataset;
  if (d.text) S.a[d.text] = el.value;
  else if (d.trio !== undefined) S.a.products[+d.trio] = el.value;
  else if (d.slider !== undefined) S.a.tone[+d.slider] = +el.value;
  else if (d.custom) {
    S.custom = { ...pal(), name: 'Custom', [d.custom]: el.value.toUpperCase() };
    $$('.pal').forEach(p => p.classList.remove('on'));
  } else if (el.id === 'vOrig') S.voice.original = el.value;
});

document.addEventListener('change', async e => {
  const el = e.target;
  if (el.id === 'logoInput' && el.files[0]) {
    const r = new FileReader();
    r.onload = async () => { await loadLogo(r.result); renderWizard(); toast(`Found ${S.logoColors.length} colours in your logo`); };
    r.readAsDataURL(el.files[0]);
  }
  if (el.id === 'refInput') {
    for (const f of el.files) { const url = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); }); S.refs.push(url); }
    $('#refGrid').innerHTML = refsInner();
  }
  if (el.id === 'vLang') { S.voice.lang = el.value; renderWizard(); }
  if (el.id === 'vOrig') processVoice();
  if (el.dataset.custom && S.screen === 'wizard') $('#palField').innerHTML = paletteFieldInner();
});

/* drag & drop logo */
document.addEventListener('dragover', e => { const d = e.target.closest('#logoDrop'); if (d) { e.preventDefault(); d.classList.add('drag'); } });
document.addEventListener('dragleave', e => { const d = e.target.closest('#logoDrop'); if (d) d.classList.remove('drag'); });
document.addEventListener('drop', e => {
  const d = e.target.closest('#logoDrop'); if (!d) return; e.preventDefault();
  const f = e.dataTransfer.files[0]; if (!f || !f.type.startsWith('image/')) return;
  const r = new FileReader(); r.onload = async () => { await loadLogo(r.result); renderWizard(); }; r.readAsDataURL(f);
});

$('#homeBtn').addEventListener('click', renderIntro);
$('#demoBtn').addEventListener('click', fillDemo);
$('#waOpen').addEventListener('click', () => $('#wa').classList.contains('open') ? closeWA() : openWA());
$('#waClose').addEventListener('click', closeWA);
$('#waMic').addEventListener('click', sendVoiceNote);
$('#waForm').addEventListener('submit', e => { e.preventDefault(); const i = $('#waText'); const v = i.value; if (!v.trim()) return; i.value = ''; addMsg('me', esc(v)); handleCommand(v); });
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && S.screen === 'wizard' && e.target.matches('input.input') && !e.target.closest('.wa-input')) { e.preventDefault(); goStep(S.step + 1); }
  if (e.key === 'Escape') closeWA();
});

renderIntro();
