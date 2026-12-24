/* BrandWeave prototype: account, projects, editing and publishing flows.
   Everything is stored in this browser (localStorage). No server, no real email, no real publishing. */

/* ================= snapshots: the content of one version of a project ================= */
const clone = o => JSON.parse(JSON.stringify(o));
const SNAP_KEYS = ['a', 'logo', 'logoColors', 'palettes', 'palIdx', 'custom', 'refs', 'voice', 'extraProducts'];
const blankSnap = () => ({
  a: { outputs: [], tone: [50, 50, 50, 50, 50], products: ['', '', ''], styles: {}, font: 'serif' },
  logo: null, logoColors: [], palettes: clone(DEFAULT_PALETTES), palIdx: 0, custom: null, refs: [],
  voice: { lang: 'hi-IN', original: '', english: '', extracted: [], rec: false }, extraProducts: [],
});
const snapNow = () => { const s = clone(Object.fromEntries(SNAP_KEYS.map(k => [k, S[k]]))); s.voice.rec = false; return s; };
const loadSnap = s => Object.assign(S, clone(s));
/* Run a render function as if another version were open, then put the current one back */
function withSnap(snap, fn) {
  const keep = Object.fromEntries(SNAP_KEYS.map(k => [k, S[k]]));
  loadSnap(snap);
  try { return fn(); } finally { Object.assign(S, keep); }
}
const makeSnap = (answers, palIdx = 0, extra = {}) => { const s = blankSnap(); Object.assign(s.a, clone(answers)); s.palIdx = palIdx; return Object.assign(s, extra); };
const mittiSnap = () => {
  const colors = ['#B9522E', '#E2A72E', '#1F4D3A'], v = VOICE_SAMPLES['hi-IN'];
  return makeSnap(DEMO, 0, { logo: DEMO_LOGO, logoColors: colors, palettes: buildPalettes(colors), voice: { lang: 'hi-IN', original: v.o, english: v.e, extracted: ['Handmade', 'Eco-friendly', 'Diwali campaign'], rec: false } });
};

const CAFE = { name: 'Filter & Foam', city: 'Bengaluru, India', outputs: ['website', 'graphics'], category: 'food', offering: 'Products & services', price: 'Mid-range', usp: ['Premium quality', 'Local & authentic'], products: ['Filter Coffee Flight', 'Banana Bread', 'Weekend Brunch'], font: 'display', cta: 'Visit our store', voiceWords: ['Warm', 'Witty'], occasions: ['Grand opening'], social: '@filterandfoam', tone: [30, 35, 40, 45, 25], pages: ['Home', 'Menu / Catalogue', 'Gallery', 'Contact'], webFeatures: ['Google Maps'], formats: ['Instagram post', 'Instagram story'] };
const FITNESS = { name: 'Kettle Yard', city: 'Pune, India', outputs: ['website', 'video'], category: 'fitness', offering: 'Services', price: 'Premium', usp: ['Expert team', 'Customisable'], products: ['1:1 Coaching', 'Small Group Strength', 'Nutrition Plan'], font: 'sans', cta: 'Book a call', voiceWords: ['Bold', 'Inspiring'], social: '@kettleyard', tone: [60, 25, 50, 55, 50], pages: ['Home', 'Services', 'Testimonials', 'Book appointment'], webFeatures: ['Booking calendar'], videoLen: '15s reel', voiceover: 'English', music: 'Upbeat' };

const TEMPLATES = [
  { id: 'crafts', name: 'Handmade shop', desc: 'Online store, website and festive posts', pal: 1, a: { outputs: ['store', 'website', 'graphics'], category: 'crafts', offering: 'Physical products', price: 'Premium', usp: ['Handmade'], payments: ['UPI', 'Cards', 'Cash on delivery'], cta: 'Shop now', pages: ['Home', 'About', 'Gallery', 'Contact'], storeFeatures: ['Gift wrapping', 'Discount codes'], font: 'serif' } },
  { id: 'cafe', name: 'Café or restaurant', desc: 'Menu website and social graphics', pal: 0, a: { outputs: ['website', 'graphics'], category: 'food', offering: 'Products & services', price: 'Mid-range', usp: ['Premium quality'], cta: 'Visit our store', pages: ['Home', 'Menu / Catalogue', 'Gallery', 'Contact'], webFeatures: ['Google Maps', 'WhatsApp chat button'], font: 'display' } },
  { id: 'services', name: 'Services and bookings', desc: 'Website with bookings and a promo reel', pal: 3, a: { outputs: ['website', 'video'], category: 'services', offering: 'Services', usp: ['Expert team'], cta: 'Book a call', pages: ['Home', 'Services', 'Testimonials', 'Book appointment'], webFeatures: ['Booking calendar'], videoLen: '15s reel', font: 'sans' } },
];

/* ================= saved data ================= */
const DB_KEY = 'brandweave';
let DB = { users: {}, session: null };
try { DB = JSON.parse(localStorage.getItem(DB_KEY)) || DB; } catch { }
function persist() {
  try { localStorage.setItem(DB_KEY, JSON.stringify(DB)); return true; }
  catch { toast('Couldn’t save: this browser’s storage is full. Remove an image and try again.'); return false; }
}
const user = () => DB.users[DB.session] || null;
const projects = () => user()?.projects || [];
const findProject = id => projects().find(p => p.id === id);
const currentProject = () => findProject(S.pid);
const newId = () => Math.random().toString(36).slice(2, 9);
async function hashPw(email, pw) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(email + ':' + pw));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
function shrink(src, max, type) {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || max, h = img.naturalHeight || max, k = Math.min(1, max / Math.max(w, h));
      const c = document.createElement('canvas'); c.width = Math.max(1, w * k); c.height = Math.max(1, h * k);
      const x = c.getContext('2d'); if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
      x.drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL(type, .82));
    };
    img.onerror = () => res(src); img.src = src;
  });
}

function addProject(name, snap, extra = {}) {
  const t = Date.now();
  const p = { id: newId(), name, created: t, updated: t, draft: snap, step: 0, maxStep: 0, built: false, failed: null, live: null, history: [], ...extra };
  user().projects.unshift(p); persist(); return p;
}
function openProject(p) {
  if (S.pid === p.id) return;
  saveNow(); S.pid = p.id; user().last = p.id; loadSnap(p.draft);
  S.step = p.step; S.maxStep = p.maxStep; S.cart = 0; S.lang = 'EN'; S.tab = null; persist();
}
let saveT;
function scheduleSave() { clearTimeout(saveT); saveT = setTimeout(saveNow, 350); }
function saveNow() {
  clearTimeout(saveT);
  const p = currentProject(); if (!p) return;
  const snap = snapNow(), changed = JSON.stringify(snap) !== JSON.stringify(p.draft);
  if (!changed && p.step === S.step && p.maxStep === S.maxStep) return;
  if (changed) { p.draft = snap; p.updated = Date.now(); }
  p.step = S.step; p.maxStep = S.maxStep;
  const ok = persist(), el = $('#saveState'); if (el) el.textContent = ok ? 'All changes saved' : 'Not saved';
}
document.addEventListener('click', scheduleSave);
document.addEventListener('input', () => { const el = $('#saveState'); if (el) el.textContent = 'Saving…'; scheduleSave(); setTimeout(() => { if ($('#saveState')?.textContent === 'Saving…') $('#saveState').textContent = 'All changes saved'; }, 500); });
document.addEventListener('change', scheduleSave);
window.addEventListener('pagehide', saveNow);

/* ================= status, differences, checks ================= */
const OUT = { website: 'Website', store: 'Online store', graphics: 'Graphics', video: 'Promo video' };
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} hr ago` : m < 2880 ? 'yesterday' : m < 43200 ? `${Math.round(m / 1440)} days ago` : new Date(t).toLocaleDateString(); };

function affects(id, outs) {
  const only = { formats: ['graphics'], frequency: ['graphics'], videoLen: ['video'], videoStyle: ['video'], music: ['video'], voiceover: ['video'], pages: ['website'], webFeatures: ['website', 'store'], storeFeatures: ['store'], sku: ['store'], payments: ['store'], extra: ['store'], phone: ['website', 'store'], pains: ['website', 'store'], reach: ['website', 'store'], headline: ['website', 'store', 'graphics'], tagline: ['website', 'store', 'video'], offer: ['graphics', 'video'], imagery: ['graphics'], tone: ['website', 'store'] }[id];
  return only ? outs.filter(o => only.includes(o)) : outs.slice();
}
const palOf = s => s.custom || s.palettes[s.palIdx];
const show = v => Array.isArray(v) ? v.filter(Boolean).join(', ') : v;
function diffSnaps(A, B) {
  const out = [], outs = B.a.outputs, add = (id, label, x, y, swatch) => { if ((x || '') !== (y || '')) out.push({ id, label, before: x || '', after: y || '', swatch, affects: affects(id, outs) }); };
  add('outputs', 'What we’re creating', show(A.a.outputs.map(o => OUT[o])), show(B.a.outputs.map(o => OUT[o])));
  if (A.logo !== B.logo) out.push({ id: 'logo', label: 'Logo', before: A.logo ? 'Previous logo' : 'No logo', after: B.logo ? 'New logo' : 'No logo', affects: outs.slice() });
  for (const [k, l] of [['primary', 'Main colour'], ['secondary', 'Second colour'], ['accent', 'Accent colour'], ['bg', 'Background colour']]) add('palette', l, palOf(A)[k], palOf(B)[k], true);
  add('headline', 'Headline', A.a.headline || withSnap(A, () => info().hero), B.a.headline || withSnap(B, () => info().hero));
  add('offer', 'Offer', A.a.offer || '20% off', B.a.offer || '20% off');
  for (const f of STEPS.flatMap(s => s.fields)) {
    if (!f.id || ['outputs', 'logo', 'palette', 'refs', 'styles', 'voice'].includes(f.id)) continue;
    if (f.type === 'sliders') { f.items.forEach(([l, r], i) => { const w = v => v < 40 ? l : v > 60 ? r : 'Balanced'; if (A.a.tone[i] !== B.a.tone[i]) out.push({ id: 'tone', label: `${l} or ${r.toLowerCase()}`, before: `${w(A.a.tone[i])} (${A.a.tone[i]})`, after: `${w(B.a.tone[i])} (${B.a.tone[i]})`, affects: affects('tone', outs) }); }); continue; }
    const name = v => f.type === 'fonts' ? FONTS[v]?.label : f.id === 'category' ? CATEGORIES.find(c => c.v === v)?.label : show(v);
    add(f.id, f.label, name(A.a[f.id]), name(B.a[f.id]));
  }
  const pa = withSnap(A, () => info().prods), pb = withSnap(B, () => info().prods), first3 = B.a.products;
  for (const p of pb) { const q = pa.find(x => x.name === p.name); if (!q && !first3.includes(p.name)) add('extra', 'Product added', '', `${p.name}, ${fmt(p.price)}`); else if (q && q.price !== p.price) add('extra', `Price of ${p.name}`, fmt(q.price), fmt(p.price)); }
  for (const q of pa) if (!pb.some(p => p.name === q.name) && !A.a.products.includes(q.name) || (B.a.hidden || []).includes(q.name) && !(A.a.hidden || []).includes(q.name)) add('extra', 'Product removed', q.name, '');
  return out;
}
const changes = p => p.live ? diffSnaps(p.live.snap, p.draft) : [];

function status(p) {
  if (p.failed) return { k: 'failed', label: p.failed.publish ? 'Update failed' : 'Build failed' };
  if (p.live) return changes(p).length ? { k: 'changed', label: 'Live, with draft changes' } : { k: 'live', label: 'Published' };
  return { k: 'draft', label: p.built ? 'Ready to publish' : 'Draft' };
}
function nextAction(p) {
  const st = status(p).k, u = `#/p/${p.id}`;
  if (p.failed?.publish) return { label: 'Resolve failed update', href: u + '/publish' };
  if (st === 'failed') return { label: 'Fix and rebuild', href: u };
  if (st === 'changed') { const n = changes(p).length; return { label: `Review ${n} change${n > 1 ? 's' : ''}`, href: u }; }
  if (st === 'live') return { label: 'Edit project', href: u + '/edit' };
  if (p.built) return { label: 'Review and publish', href: u + '/publish' };
  return { label: `Continue at step ${p.step + 1} of ${STEPS.length}`, href: u + '/setup' };
}
const pill = p => { const s = status(p); return `<span class="pill ${s.k}">${s.label}</span>`; };

const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
/* Real checks on the current draft, limited to the parts a change touched */
function runChecks(outs) {
  const I = info(), c = pal(), a = S.a, list = [], t = (label, ok, note) => list.push({ label, ok, note });
  const site = outs.includes('website') || outs.includes('store');
  if (site) {
    const r = ratio(c.primary, c.bg); t('Headline is readable on the background', r >= 3, `Contrast ${r.toFixed(1)} to 1, needs 3`);
    const n = I.hero.trim().split(/\s+/).length; t('Headline is short enough', n <= 9, `${n} words, limit 9`);
  }
  const b = ratio(onColor(c.primary), c.primary); t('Button text is readable', b >= 4.5, `Contrast ${b.toFixed(1)} to 1, needs 4.5`);
  if (outs.includes('store')) {
    t('Every product has a price', I.prods.length > 0 && I.prods.every(p => p.price > 0), `${I.prods.length} products`);
    t('Checkout has a way to pay', (a.payments || []).length > 0, (a.payments || []).join(', ') || 'Choose at least one payment method');
  }
  if (outs.includes('graphics')) t('Post headline fits the artwork', (I.prods[0]?.name || '').length <= 28, `${(I.prods[0]?.name || '').length} characters, limit 28`);
  if (outs.includes('video')) { const long = Math.max(...scenes().map(s => s.t1.split(/\s+/).length)); t('On-screen text can be read in time', long <= 6, `Longest scene is ${long} words, limit 6`); }
  return list;
}
const checksHTML = list => `<ul class="checks">${list.map(c => `<li class="${c.ok ? 'ok' : 'warn'}"><span>${c.ok ? '✓' : '!'}</span><div><b>${c.label}</b><small>${esc(c.note)}</small></div></li>`).join('')}</ul>`;

/* ================= shared pieces ================= */
function renderTopbar() {
  const u = user(), acc = $('#account');
  $('#demoBtn').hidden = !(S.screen === 'wizard' && !S.a.name);
  $('#homeBtn').href = u ? '#/dashboard' : '#/';
  acc.innerHTML = u
    ? `<a class="navlink" href="#/dashboard">Dashboard</a><a class="navlink" href="#/projects">Projects</a><span class="who" title="${esc(u.email)}">${esc(u.name.split(' ')[0])}</span><button type="button" class="navlink" data-flow="logout">Log out</button>`
    : `<a class="navlink" href="#/login">Log in</a>`;
  $('#waOpen').hidden = !u || !projects().length;
}
function projectBar() {
  const p = currentProject(); if (!p) return '';
  return `<div class="pbar"><a href="#/p/${p.id}" class="crumb">← ${esc(p.name)}</a>${pill(p)}<span id="saveState" class="savestate" role="status">All changes saved</span><a class="btn ghost sm" href="#/dashboard">Save as draft and exit</a></div>`;
}
const thumb = (snap, cls = '') => `<div class="thumb-site ${cls}" aria-hidden="true" inert><div class="ts-in">${withSnap(snap, () => siteHTML(!snap.a.outputs.includes('website') && snap.a.outputs.includes('store')))}</div></div>`;
function fitThumbs() { $$('.thumb-site').forEach(t => { $('.ts-in', t).style.transform = `scale(${t.clientWidth / 1100})`; }); }
window.addEventListener('resize', fitThumbs);
function paint(html, screen) { S.screen = screen; renderTopbar(); app.innerHTML = html; fitThumbs(); }
const val = (v, sw) => v ? (sw ? `<i class="dot" style="background:${esc(v)}"></i>${esc(v)}` : esc(v)) : '<em>Nothing</em>';
const diffHTML = list => `<div class="diff" role="table" aria-label="Changes"><div class="dr head" role="row"><span role="columnheader">Change</span><span role="columnheader">Live now</span><span role="columnheader">Your draft</span></div>${list.map(d => `<div class="dr" role="row"><span role="cell"><b>${esc(d.label)}</b><small>${d.affects.map(o => OUT[o]).join(', ')}</small></span><span role="cell" class="was">${val(d.before, d.swatch)}</span><span role="cell" class="now">${val(d.after, d.swatch)}</span></div>`).join('')}</div>`;
function previewHTML(snap) {
  return withSnap(snap, () => {
    const outs = S.a.outputs; if (!outs.includes(S.tab)) S.tab = outs[0];
    const body = { website: () => browserFrame(siteHTML(false)), store: () => browserFrame(siteHTML(true), '/shop'), graphics: graphicsHTML, video: videoHTML }[S.tab]?.() || '';
    return `<div class="tabs">${outs.map(o => `<button type="button" class="tab ${S.tab === o ? 'on' : ''}" data-tab="${o}">${OUT[o]}</button>`).join('')}</div>${body}`;
  });
}
const field = (id, label, type, o = {}) => `<div class="field"><label class="field-label" for="${id}">${label}${o.opt ? '<span class="opt">optional</span>' : ''}</label><input class="input" id="${id}" type="${type}" value="${esc(o.value || '')}" placeholder="${esc(o.ph || '')}" autocomplete="${o.ac || 'off'}" ${o.attr || ''} aria-describedby="${id}-e"><p class="err" id="${id}-e" role="alert">${o.hint ? `<span class="hint">${o.hint}</span>` : ''}</p></div>`;
function fail(id, html) { const i = $('#' + id), e = $(`#${id}-e`); e.innerHTML = html; i.setAttribute('aria-invalid', 'true'); i.focus(); return false; }
const clearErrs = f => { $$('.err', f).forEach(e => e.innerHTML = ''); $$('[aria-invalid]', f).forEach(i => i.removeAttribute('aria-invalid')); };
const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/* ================= 01 new user ================= */
function renderLanding() {
  const ex = [['Mitti & Co.', 'Pottery shop: website, store, posts and a reel', mittiSnap()], ['Filter & Foam', 'Café: menu website and opening posts', makeSnap(CAFE, 0)], ['Kettle Yard', 'Strength studio: bookings and a promo reel', makeSnap(FITNESS, 3)]];
  paint(`<section class="intro">
    <div><h1><s>Write a prompt.</s><br>Answer what you already know.</h1>
      <p class="lead">BrandWeave builds your website, online store, social graphics and promo videos from your logo and a few simple answers, in your own language.</p>
      <div class="intro-actions"><a class="btn lg" href="#/start">Start building</a><a class="btn lg ghost" href="#/login">Log in</a></div></div>
    <div class="hero-thumb">${thumb(ex[0][2])}</div>
  </section>
  <section class="band"><h2>How it works</h2><ol class="how">
    <li><b>Add your logo</b>We read its colours and suggest palettes that match.</li>
    <li><b>Answer or speak</b>Tap your answers, or describe your business in Hindi, Tamil, English and more.</li>
    <li><b>Check and publish</b>See everything first. Nothing goes live until you say so.</li></ol></section>
  <section class="band"><h2>Made with BrandWeave</h2><p class="why">Example businesses, built from the same questions you’ll answer.</p>
    <div class="pgrid">${ex.map(([n, d, s]) => `<figure class="pcard">${thumb(s)}<figcaption class="pbody"><b>${esc(n)}</b><small>${esc(d)}</small></figcaption></figure>`).join('')}</div>
    <div class="intro-actions" style="margin-top:32px"><a class="btn lg" href="#/start">Start building</a></div></section>`, 'landing');
}
const authShell = (title, sub, body, screen) => paint(`<section class="auth"><h1>${title}</h1><p class="why">${sub}</p>${body}</section>`, screen);

function renderStart() {
  authShell('Are you new here?', 'Choose one to continue.', `<div class="choice">
    <a class="card-opt" href="#/signup"><b>Create account</b><span>I’m new. Set me up and help me build my first project.</span></a>
    <a class="card-opt" href="#/login"><b>Log in</b><span>I have an account. Take me back to my projects.</span></a></div>`, 'start');
}
function renderSignup() {
  authShell('Create your account', 'It takes about a minute. Then we’ll set up your business.', `<form id="signupForm" class="fields" novalidate>
    ${field('suName', 'Your name', 'text', { ac: 'name' })}${field('suEmail', 'Email', 'email', { ac: 'email' })}
    ${field('suPw', 'Password', 'password', { ac: 'new-password', hint: 'At least 8 characters. This is a prototype, so don’t reuse a real password.' })}
    <div class="field"><label class="checkline"><input type="checkbox" id="suTerms" aria-describedby="suTerms-e"> I accept the terms of use and privacy policy</label><p class="err" id="suTerms-e" role="alert"></p></div>
    <button class="btn lg">Create account</button></form><p class="alt">Already have an account? <a href="#/login">Log in</a></p>`, 'signup');
}
/* One code screen for three jobs: verify a new account, log in without a password, reset a password */
let CODE = null;
function sendCode(mode, email, pending) { CODE = { mode, email, pending, code: String(Math.floor(100000 + Math.random() * 900000)) }; location.hash = '#/verify'; if (S.screen === 'verify') renderVerify(); }
function renderVerify() {
  if (!CODE) { location.replace('#/start'); return; }
  authShell(CODE.mode === 'signup' ? 'Verify your email' : 'Enter your code', `We sent a 6-digit code to ${esc(CODE.email)}.`, `
    <div class="demo-note"><b>Prototype inbox</b>No email is really sent. Your code is <strong>${CODE.code}</strong></div>
    <form id="codeForm" class="fields" novalidate>${field('code', '6-digit code', 'text', { ac: 'one-time-code', attr: 'inputmode="numeric" maxlength="6"' })}
    ${CODE.mode === 'reset' ? field('newPw', 'New password', 'password', { ac: 'new-password', hint: 'At least 8 characters.' }) : ''}
    <button class="btn lg">${{ signup: 'Verify email', login: 'Log in', reset: 'Save password and log in' }[CODE.mode]}</button></form>
    <p class="alt"><button type="button" class="link" data-flow="resend">Send a new code</button></p>`, 'verify');
}
function renderWelcome() {
  authShell(`You’re all set, ${esc(user().name.split(' ')[0])}`, 'Your email is verified and your account is ready. Next, tell us about your business by creating your first project.', `<a class="btn lg" href="#/dashboard">Continue to business setup</a>`, 'welcome');
}

function renderFirstVisit() {
  paint(`<section class="page"><div class="first"><div><h1>Welcome, ${esc(user().name.split(' ')[0])}. Let’s make your first project.</h1>
      <p class="lead">A project holds everything for one business: its website, store, posts and videos. Give it a name, answer some simple questions, and we’ll build a draft for you to check.</p>
      <a class="btn lg" href="#/new">Create project</a><p class="muted">Your progress saves automatically, so you can stop at any time.</p></div>
      <div class="pcard">${thumb(mittiSnap())}<div class="pbody"><b>Sample project: Mitti &amp; Co.</b><small>See what a finished project looks like. We’ll add a copy you can change.</small><button type="button" class="btn ghost sm" data-flow="sample">Open the sample</button></div></div></div>
    <h2>Or start from a template</h2><div class="pgrid">${TEMPLATES.map(t => `<div class="pcard">${thumb(makeSnap({ ...t.a, name: t.name }, t.pal))}<div class="pbody"><b>${t.name}</b><small>${t.desc}</small><a class="btn ghost sm" href="#/new/${t.id}">Use this template</a></div></div>`).join('')}</div></section>`, 'dashboard');
}
let NEW = {};
function renderNew(tid) {
  NEW = { tid: TEMPLATES.some(t => t.id === tid) ? tid : 'blank' };
  const opts = [{ id: 'blank', name: 'Blank project', desc: 'Answer every question yourself' }, ...TEMPLATES];
  paint(`<section class="auth wide"><h1>Create a project</h1><p class="why">You can change all of this later.</p><form id="newForm" class="fields" novalidate>
    ${field('npName', 'Project name', 'text', { ph: 'e.g. Diwali launch' })}
    <fieldset class="field"><legend class="field-label">Start with</legend><div class="choice four">${opts.map(t => `<label class="card-opt radio"><input type="radio" name="tpl" value="${t.id}" ${t.id === NEW.tid ? 'checked' : ''}><b>${t.name}</b><span>${t.desc}</span></label>`).join('')}</div></fieldset>
    <div class="field"><label class="field-label" for="npGoal">What do you want this project to do?<span class="opt">optional</span></label><textarea class="input" id="npGoal" maxlength="240" placeholder="e.g. Sell my pottery online before Diwali"></textarea><p class="err"><span class="hint">One sentence is enough. On the next page you choose what to create, and we’ll suggest a starting point from this.</span></p></div>
    <div class="intro-actions"><button class="btn lg" value="go">Continue</button><button class="btn lg ghost" value="draft">Save as draft</button></div></form></section>`, 'new');
}
function outputsFromGoal(g) {
  const o = []; if (/sell|shop|store|order|buy/i.test(g)) o.push('store'); if (/web ?site|page|book|enquir|found online/i.test(g)) o.push('website');
  if (/post|instagram|facebook|poster|banner|graphic|follower|diwali|eid|christmas|sale\b/i.test(g)) o.push('graphics'); if (/video|reel|short|ad\b/i.test(g)) o.push('video'); return o;
}
function createFromForm(draft) {
  const tid = $('input[name=tpl]:checked').value, t = TEMPLATES.find(x => x.id === tid), goal = $('#npGoal').value.trim();
  const snap = t ? makeSnap(t.a, t.pal) : blankSnap();
  if (goal) { snap.a.goalText = goal; if (!t) snap.a.outputs = outputsFromGoal(goal); }
  const p = addProject($('#npName').value.trim() || `Untitled project ${projects().length + 1}`, snap);
  if (draft) { user().last = p.id; persist(); toast('Saved as a draft'); location.hash = '#/dashboard'; } else location.hash = `#/p/${p.id}/setup`;
}
function finishBuild() {
  const p = currentProject(); if (!p) return;
  p.built = true; p.failed = null; saveNow(); persist(); S.tab = null;
  location.hash = `#/p/${p.id}/results`;
}

/* ================= 02 returning user ================= */
function renderLogin() {
  authShell('Log in', 'Pick up where you left off.', `<form id="loginForm" class="fields" novalidate>
    ${field('liEmail', 'Email', 'email', { ac: 'username' })}${field('liPw', 'Password', 'password', { ac: 'current-password' })}
    <button class="btn lg">Log in</button></form>
    <p class="alt split"><button type="button" class="link" data-flow="codelogin">Email me a login code instead</button><button type="button" class="link" data-flow="reset">Forgot password?</button></p>
    <p class="alt">New here? <a href="#/signup">Create account</a></p>
    <div class="demo-note"><b>Trying the prototype?</b>Open a demo account that already has draft, published and failed projects.<button type="button" class="btn ghost sm" data-flow="demoaccount">Use the demo account</button></div>`, 'login');
}
let afterLogin = null;
function signIn(email, dest) {
  DB.session = email; S.pid = null; const u = user(); persist();
  const last = findProject(u.last) || projects()[0]; if (last) openProject(last);
  const to = dest || afterLogin || '#/dashboard'; afterLogin = null; location.hash = to;
}
function seedDemo() {
  const day = 864e5, now_ = Date.now(), live = mittiSnap(), draft = mittiSnap();
  draft.a.offer = '25% off'; draft.a.tagline = 'Made by hand in Jaipur.'; draft.extraProducts = [{ name: 'Blue Glaze Vase', price: 799, isNew: 'edit' }];
  const v1 = mittiSnap(); v1.a.occasions = ['Wedding season']; const n = STEPS.length - 1;
  const mk = o => ({ id: newId(), created: now_ - 30 * day, step: n, maxStep: n, built: true, failed: null, live: null, history: [], ...o });
  DB.users['asha@demo.test'] = { name: 'Asha Demo', email: 'asha@demo.test', hash: '', demo: true, projects: [
    mk({ name: 'Mitti & Co. shop', updated: now_ - 2 * 36e5, draft, live: { v: 2, at: now_ - 6 * day, snap: live }, history: [{ v: 1, at: now_ - 20 * day, snap: v1 }] }),
    mk({ name: 'Café opening', updated: now_ - day, draft: makeSnap(CAFE, 0), step: 5, maxStep: 5, built: false }),
    mk({ name: 'Kettle Yard studio', updated: now_ - 4 * day, draft: makeSnap(FITNESS, 3), built: false, failed: { msg: 'The promo video didn’t finish rendering. Your answers are safe; rebuilding usually fixes this.' } }),
  ] };
  DB.users['asha@demo.test'].last = DB.users['asha@demo.test'].projects[0].id;
}

const cardHTML = p => {
  const n = nextAction(p);
  return `<article class="pcard"><a href="#/p/${p.id}" tabindex="-1" aria-hidden="true">${thumb(p.draft)}</a><div class="pbody"><div class="prow">${pill(p)}<small>Edited ${ago(p.updated)}</small></div>
    <h3><a href="#/p/${p.id}">${esc(p.name)}</a></h3><small>${p.failed ? esc(p.failed.msg) : p.draft.a.outputs.map(o => OUT[o]).join(', ') || 'Nothing chosen yet'}</small>
    <div class="pact"><a class="btn sm" href="${n.href}">${n.label}</a><button type="button" class="btn ghost sm" data-flow="duplicate" data-id="${p.id}" aria-label="Duplicate ${esc(p.name)}">Duplicate</button></div></div></article>`;
};
const FILTERS = { all: ['All', () => true], draft: ['Drafts', p => ['draft', 'changed'].includes(status(p).k)], live: ['Published', p => !!p.live], failed: ['Failed', p => !!p.failed] };
function renderDashboard() {
  const ps = projects(); if (!ps.length) return renderFirstVisit();
  const last = findProject(user().last) || ps[0], n = nextAction(last), rest = ps.filter(p => p !== last).sort((a, b) => b.updated - a.updated);
  paint(`<section class="page"><div class="phead"><h1>Welcome back, ${esc(user().name.split(' ')[0])}</h1><a class="btn" href="#/new">Create project</a></div>
    <div class="resume"><div>${thumb(last.draft)}</div><div class="rbody"><small>Your last project, edited ${ago(last.updated)}</small><h2>${esc(last.name)}</h2>${pill(last)}
      <p>${last.failed ? esc(last.failed.msg) : status(last).k === 'changed' ? 'Your draft has changes that aren’t live yet. Visitors still see the published version.' : last.live ? 'Everything you’ve made is live.' : last.built ? 'Your draft is built and ready for a final look.' : 'Your answers are saved. Carry on from where you stopped.'}</p>
      <div class="intro-actions"><a class="btn lg" href="${n.href}">${n.label}</a><a class="btn lg ghost" href="#/p/${last.id}">Open project</a></div></div></div>
    <div class="counts">${Object.entries(FILTERS).filter(([k]) => k !== 'all').map(([k, [l, f]]) => `<a href="#/projects/${k}" class="${k}"><b>${ps.filter(f).length}</b>${l}</a>`).join('')}</div>
    ${rest.length ? `<div class="phead"><h2>Other recent projects</h2><a href="#/projects">See all ${ps.length}</a></div><div class="pgrid">${rest.slice(0, 3).map(cardHTML).join('')}</div>` : ''}</section>`, 'dashboard');
}
let Q = '';
function listHTML(f) {
  const ps = projects().filter(FILTERS[f][1]).filter(p => (p.name + ' ' + (p.draft.a.name || '')).toLowerCase().includes(Q.toLowerCase())).sort((a, b) => b.updated - a.updated);
  return ps.length ? `<div class="pgrid">${ps.map(cardHTML).join('')}</div>` : `<div class="empty"><b>No projects match</b><p>${Q ? 'Try a different search, or show all projects.' : 'Nothing has this status right now.'}</p><a class="btn ghost" href="#/projects" data-flow="clearq">Show all projects</a></div>`;
}
function renderProjects(f) {
  f = FILTERS[f] ? f : 'all';
  paint(`<section class="page"><div class="phead"><h1>Recent projects</h1><a class="btn" href="#/new">Create project</a></div>
    <div class="toolbar"><input class="input" type="search" id="pq" data-f="${f}" value="${esc(Q)}" placeholder="Search projects" aria-label="Search projects"><nav class="chips" aria-label="Filter by status">${Object.entries(FILTERS).map(([k, [l, fn]]) => `<a class="chip ${k === f ? 'sel' : ''}" ${k === f ? 'aria-current="true"' : ''} href="#/projects${k === 'all' ? '' : '/' + k}">${l} ${projects().filter(fn).length}</a>`).join('')}</nav></div>
    <div id="plist">${listHTML(f)}</div></section>`, 'projects');
}

function renderProject(p) {
  const d = changes(p), n = nextAction(p), u = `#/p/${p.id}`;
  paint(`<section class="page"><a class="crumb" href="#/projects">← All projects</a>
    <div class="phead"><div><input class="titleedit" id="renameP" value="${esc(p.name)}" aria-label="Project name" maxlength="60">${pill(p)}</div>
      <div class="intro-actions"><button type="button" class="btn ghost" data-flow="duplicate" data-id="${p.id}">Duplicate</button></div></div>
    ${p.failed ? `<div class="alertbox"><b>${status(p).label}</b><p>${esc(p.failed.msg)}</p><div class="intro-actions">${p.failed.publish ? `<a class="btn" href="${u}/publish">Resolve it</a>` : '<button type="button" class="btn" data-act="generate">Rebuild now</button>'}<a class="btn ghost" href="${u}/setup">Check my answers</a></div></div>` : ''}
    <div class="versions">
      <article class="ver"><header><h2>Live version</h2><small>${p.live ? `Version ${p.live.v}, published ${ago(p.live.at)}` : 'Not published yet'}</small></header>
        ${p.live ? thumb(p.live.snap) : '<div class="noversion">When you publish, the version visitors see appears here.</div>'}
        <footer><p>${p.live ? 'This is what visitors see. Editing your draft never changes it.' : 'Nobody can see this project yet.'}</p>${p.live ? `<a class="btn ghost" href="${u}/live">View live version</a>` : ''}</footer></article>
      <article class="ver draft"><header><h2>Draft version</h2><small>${p.live && !d.length ? 'Same as the live version' : `Edited ${ago(p.updated)}`}</small></header>${thumb(p.draft)}
        <footer><p>${p.live ? (d.length ? `${d.length} change${d.length > 1 ? 's' : ''} only you can see.` : 'No changes since you last published.') : p.built ? 'Built and ready to check.' : `Setup is at step ${p.step + 1} of ${STEPS.length}.`}</p>
        ${p.built ? `<a class="btn" href="${u}/edit">Edit draft</a><a class="btn ghost" href="${u}/results">Open full preview</a>` : `<a class="btn" href="${u}/setup">Continue setup</a>`}</footer></article></div>
    ${d.length ? `<div class="phead"><h2>What changed since you published</h2><div class="intro-actions"><button type="button" class="btn ghost" data-flow="discard">Discard draft changes</button><a class="btn" href="${u}/publish">${p.failed ? 'Resolve and publish' : 'Review and publish'}</a></div></div>${diffHTML(d)}` : ''}
    ${p.history.length ? `<h2>Earlier versions</h2><ul class="hist">${p.history.slice().reverse().map(h => `<li><b>Version ${h.v}</b><small>Published ${ago(h.at)}</small><button type="button" class="btn ghost sm" data-flow="rollback" data-v="${h.v}">Make this live again</button></li>`).join('')}</ul>` : ''}</section>`, 'project');
}
function renderLive(p) {
  if (!p.live) { location.replace(`#/p/${p.id}`); return; }
  S.viewSnap = p.live.snap;
  paint(`<section class="page"><a class="crumb" href="#/p/${p.id}">← ${esc(p.name)}</a><div class="phead"><h1>Live version ${p.live.v}</h1><a class="btn" href="#/p/${p.id}/edit">Edit draft</a></div>${previewHTML(p.live.snap)}</section>`, 'live');
}

/* ---------- edit in plain language ---------- */
let E = null;
const EDIT_IDEAS = ['Make the main colour teal', 'Change the offer to 30%', 'Add product Clay Mug at 450', 'Change the headline to "Clay with a story"', 'Make it more playful'];
function parseChange(text, src) {
  const w = clone(src), out = [], missed = [];
  const verbs = 'change|make|add|remove|set|use|update|switch|delete|hide|put';
  const clauses = text.split(new RegExp(`\\n|;|\\.\\s+|,?\\s+(?:and|then)\\s+(?=(?:${verbs})\\b)|,\\s*(?=(?:${verbs})\\b)`, 'i')).map(s => s.trim().replace(/\.$/, '')).filter(Boolean);
  const put = (c, id, label, before, after, apply, swatch) => { if (String(before) === String(after)) { missed.push([c, 'It’s already set that way.']); return; } apply(w); out.push({ label, before, after, apply, swatch, affects: affects(id, w.a.outputs), on: true }); };
  for (const c of clauses) {
    const l = c.toLowerCase(), I = withSnap(w, info), P = palOf(w), rm = /\b(remove|delete|hide|drop|without)\b/.test(l);
    const v = c.match(/[“"]([^”"]+)[”"]/)?.[1] || c.match(/\b(?:to|as|say|says)\s+(.+)$/i)?.[1]?.trim(); let m;
    if (/tagline|slogan/.test(l) && v) { put(c, 'tagline', 'Tagline', I.tagline, v, s => s.a.tagline = v); continue; }
    if (/headline|heading/.test(l) && v) { put(c, 'headline', 'Headline', I.hero, v, s => s.a.headline = v); continue; }
    if (/(business|brand|shop|store) name/.test(l) && v) { put(c, 'name', 'Business name', w.a.name || '', v, s => s.a.name = v); continue; }
    if (/button|call to action|\bcta\b/.test(l) && v && !/colou?r/.test(l)) { put(c, 'cta', 'Main button', I.cta, v, s => s.a.cta = v); continue; }
    if ((m = c.match(/@[\w.]+/))) { const h = m[0]; put(c, 'social', 'Social handle', w.a.social || '', h, s => s.a.social = h); continue; }
    if (/number|phone/.test(l) && (m = c.match(/\+?\d[\d\s-]{7,}/))) { const t = m[0].trim(); put(c, 'phone', 'WhatsApp number', w.a.phone || '', t, s => s.a.phone = t); continue; }
    if ((m = c.match(/(\d{1,2})\s?(?:%|percent)/i))) { const o = m[1] + '% off'; put(c, 'offer', 'Offer', I.offer, o, s => s.a.offer = o); continue; }
    const hit = I.prods.find(p => l.includes(p.name.toLowerCase()));
    if (hit && rm) { put(c, 'extra', 'Product removed', hit.name, '', s => (s.a.hidden = s.a.hidden || []).push(hit.name)); continue; }
    if (hit && (m = c.match(/(\d[\d,]*)\s*$/))) { const n = +m[1].replace(/,/g, ''); put(c, 'price', `Price of ${hit.name}`, fmt(hit.price), fmt(n), s => (s.a.prices = s.a.prices || {})[hit.name] = n); continue; }
    if ((m = c.match(/add\s+(?:a\s+|the\s+)?(?:new\s+)?(?:product\s+)?(?:called\s+)?["“]?(.+?)["”]?\s*(?:,|at|for)?\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*)\s*(?:rupees)?$/i))) {
      const n = titleCase(m[1].trim()), pr = +m[2].replace(/,/g, ''); put(c, 'extra', 'Product added', '', `${n}, ${fmt(pr)}`, s => s.extraProducts.push({ name: n, price: pr, isNew: 'edit' })); continue;
    }
    const cn = Object.keys(COLORS).find(k => new RegExp(`\\b${k}\\b`).test(l)), hex = c.match(/#[0-9a-f]{6}\b/i)?.[0].toUpperCase(), shade = l.match(/\b(darker|lighter)\b/)?.[1];
    if (hex || cn || (shade && /colou?r|it\b|palette/.test(l))) {
      const role = /accent/.test(l) ? 'accent' : /second/.test(l) ? 'secondary' : /background/.test(l) ? 'bg' : 'primary';
      let col = hex || COLORS[cn]; if (!col) { const L = hsl(P[role])[2]; col = tune(P[role], { l: Math.max(.08, Math.min(.92, L + (shade === 'darker' ? -.1 : .1))) }); } else if (role === 'bg' && cn) col = tune(col, { s: .35, l: .95 });
      put(c, 'palette', { primary: 'Main colour', secondary: 'Second colour', accent: 'Accent colour', bg: 'Background colour' }[role], P[role], col, s => s.custom = { ...palOf(s), name: 'Custom', [role]: col }, true); continue;
    }
    const ft = /hand ?writ/.test(l) ? 'hand' : /\bsans\b|clean font/.test(l) ? 'sans' : /\bserif\b|elegant/.test(l) ? 'serif' : /bold(er)? (font|letter|text)|grotesk/.test(l) ? 'display' : null;
    if (ft) { put(c, 'font', 'Lettering style', FONTS[w.a.font].label, FONTS[ft].label, s => s.a.font = ft); continue; }
    const pairs = STEPS.flatMap(s => s.fields).find(f => f.type === 'sliders').items; let tone = null;
    pairs.forEach((pr, i) => pr.forEach((word, side) => { if (l.includes(word.toLowerCase()) || (word === 'Friendly' && l.includes('friendlier'))) tone = { i, word, to: Math.max(0, Math.min(100, w.a.tone[i] + (side ? 30 : -30))), name: `${pr[0]} or ${pr[1].toLowerCase()}` }; }));
    if (tone) { const { i, to } = tone; put(c, 'tone', tone.name, `${w.a.tone[i]} of 100`, `${to} of 100`, s => s.a.tone[i] = to); continue; }
    let done = false;
    for (const f of STEPS.flatMap(s => s.fields).filter(f => ['payments', 'pages', 'webFeatures', 'storeFeatures', 'formats', 'occasions', 'music', 'voiceover'].includes(f.id))) {
      if (f.id === 'pages' && !/page|section/.test(l) || f.id === 'music' && !/music/.test(l) || f.id === 'voiceover' && !/voice/.test(l)) continue;
      const o = f.options.find(x => l.includes(x.toLowerCase()) || (x === 'Cash on delivery' && /\bcod\b/.test(l))); if (!o) continue;
      if (!f.multi) put(c, f.id, f.label, w.a[f.id] || '', o, s => s.a[f.id] = o);
      else { const cur = w.a[f.id] || [], nx = rm ? cur.filter(x => x !== o) : f.id === 'occasions' ? [o, ...cur.filter(x => x !== o)] : cur.includes(o) ? cur : [...cur, o]; put(c, f.id, f.label, cur.join(', '), nx.join(', '), s => s.a[f.id] = nx); }
      done = true; break;
    }
    if (done) continue;
    const ot = /video|reel/.test(l) ? 'video' : /\bstore\b|\bshop\b/.test(l) ? 'store' : /graphics|posts/.test(l) ? 'graphics' : /website/.test(l) ? 'website' : null;
    if (ot && (rm || /\badd\b/.test(l))) {
      const cur = w.a.outputs, nx = rm ? cur.filter(x => x !== ot) : cur.includes(ot) ? cur : [...cur, ot];
      if (nx.length) { put(c, 'outputs', 'What we’re creating', cur.map(o => OUT[o]).join(', '), nx.map(o => OUT[o]).join(', '), s => s.a.outputs = nx); continue; }
    }
    missed.push([c, 'We couldn’t match this to something we can change. Try naming the part and its new value.']);
  }
  return { out, missed };
}
function renderEdit(p) {
  if (!p.built) { location.replace(`#/p/${p.id}/setup`); return; }
  if (!E || E.pid !== p.id) E = { pid: p.id, text: '', list: [], missed: [], stage: 'describe', side: 'draft' };
  if (E.side === 'live' && !p.live) E.side = 'draft';
  const snap = E.side === 'live' ? p.live.snap : p.draft, d = changes(p), aff = E.affected || [];
  S.viewSnap = E.side === 'live' ? snap : null;
  const left = E.stage === 'review' ? `
      <h2>Check the updated blueprint</h2><p class="muted">Nothing has been rebuilt yet. Untick anything you don’t want.</p>
      ${E.list.map((x, i) => `<label class="prop"><input type="checkbox" data-prop="${i}" ${x.on ? 'checked' : ''}><span><b>${esc(x.label)}</b><span class="ba"><span class="was">${val(x.before, x.swatch)}</span> → <span class="now">${val(x.after, x.swatch)}</span></span><small>${x.affects.length ? 'Rebuilds ' + x.affects.map(o => OUT[o].toLowerCase()).join(', ') : 'Saved, but nothing you’re creating shows it yet'}</small></span></label>`).join('')}
      ${E.missed.map(([c, why]) => `<div class="missed"><b>“${esc(c)}”</b>${esc(why)}</div>`).join('')}
      <div class="intro-actions">${E.list.length ? `<button type="button" class="btn" data-flow="rebuild" ${E.list.some(x => x.on) ? '' : 'disabled'}>Rebuild preview</button>` : ''}<button type="button" class="btn ghost" data-flow="reword">Reword it</button></div>`
    : E.stage === 'done' ? `
      <h2>Preview updated</h2><p class="muted">Rebuilt ${aff.length ? aff.map(o => OUT[o].toLowerCase()).join(', ') : 'your blueprint'}.${p.draft.a.outputs.some(o => !aff.includes(o)) ? ` Not touched: ${p.draft.a.outputs.filter(o => !aff.includes(o)).map(o => OUT[o].toLowerCase()).join(', ')}.` : ''}</p>
      ${checksHTML(E.checks)}<div class="intro-actions"><a class="btn" href="#/p/${p.id}/publish">Review and publish</a><button type="button" class="btn ghost" data-flow="reword">Make another change</button><button type="button" class="link" data-flow="undo">Undo this change</button></div>`
    : `<form id="editForm"><h2><label for="editText">What would you like to change?</label></h2><p class="muted">Write it the way you’d say it. You can ask for several things at once.</p>
      <textarea class="input" id="editText" placeholder="e.g. Make the main colour teal and change the offer to 30%">${esc(E.text)}</textarea>
      <div class="chips ideas">${EDIT_IDEAS.map(t => `<button type="button" class="chip" data-idea="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <button class="btn">Update blueprint</button></form>`;
  paint(`${projectBar()}<section class="page editor"><aside class="epanel">${left}<div class="efoot">${p.live ? `Your live site is still version ${p.live.v}. ${d.length ? `Your draft has ${d.length} unpublished change${d.length > 1 ? 's' : ''}.` : ''}` : 'This project isn’t published yet.'} <a href="#/p/${p.id}/setup">Edit all answers</a></div></aside>
    <div class="epreview">${p.live ? `<div class="device-toggle big"><button type="button" class="${E.side === 'draft' ? 'on' : ''}" aria-pressed="${E.side === 'draft'}" data-side="draft">Draft</button><button type="button" class="${E.side === 'live' ? 'on' : ''}" aria-pressed="${E.side === 'live'}" data-side="live">Live now</button></div>` : ''}${previewHTML(snap)}</div></section>`, 'edit');
}

/* ---------- publish ---------- */
let PUB = {};
function renderPublish(p) {
  if (!p.built) { location.replace(`#/p/${p.id}/setup`); return; }
  if (PUB.pid !== p.id) PUB = { pid: p.id };
  const d = changes(p), u = `#/p/${p.id}`, prev = p.history[p.history.length - 1], domain = withSnap(p.draft, () => info().domain);
  if (p.failed?.publish) {
    return paint(`<section class="page narrow"><a class="crumb" href="${u}">← ${esc(p.name)}</a><div class="alertbox"><h1>The update didn’t finish</h1><p>${esc(p.failed.msg)}</p>
      <p>${p.live ? `Visitors still see version ${p.live.v}. ` : 'Nothing was made public. '}Your draft is safe.</p>
      <div class="intro-actions"><button type="button" class="btn" data-flow="publish">Try again</button><button type="button" class="btn ghost" data-flow="cancelupdate">${p.live ? `Roll back to version ${p.live.v}` : 'Cancel the update'}</button></div></div>${d.length ? `<h2>In this update</h2>${diffHTML(d)}` : ''}</section>`, 'publish');
  }
  if (PUB.done) {
    return paint(`<section class="page narrow"><div class="okbox"><h1>Version ${p.live.v} is live</h1><p>Prototype: this is simulated, so ${esc(domain)} isn’t a real address.</p>
      <div class="intro-actions"><a class="btn" href="${u}/live">View live version</a><a class="btn ghost" href="#/dashboard">Back to dashboard</a></div></div>
      ${prev ? `<div class="rollback"><div><b>Something not right?</b><p>Version ${prev.v} is saved. Going back takes one click, and your changes stay in your draft.</p></div><button type="button" class="btn ghost" data-flow="rollback" data-v="${prev.v}">Roll back to version ${prev.v}</button></div>` : ''}</section>`, 'publish');
  }
  if (p.live && !d.length) return paint(`<section class="page narrow"><a class="crumb" href="${u}">← ${esc(p.name)}</a><div class="empty"><b>Nothing to publish</b><p>Your draft matches live version ${p.live.v}.</p><a class="btn" href="${u}/edit">Edit project</a></div></section>`, 'publish');
  const checks = runChecks(p.draft.a.outputs), warn = checks.filter(c => !c.ok).length, nv = p.live ? p.live.v + 1 : 1;
  paint(`<section class="page"><a class="crumb" href="${u}">← ${esc(p.name)}</a><h1>${p.live ? 'Review your changes' : 'Review before you publish'}</h1>
    <div class="versions">${p.live ? `<article class="ver"><header><h2>Before</h2><small>Version ${p.live.v}, live now</small></header>${thumb(p.live.snap)}</article>` : ''}<article class="ver draft"><header><h2>${p.live ? 'After' : 'What visitors will see'}</h2><small>Version ${nv}</small></header>${thumb(p.draft)}</article></div>
    ${d.length ? `<h2>${d.length} change${d.length > 1 ? 's' : ''}</h2>${diffHTML(d)}` : `<h2>Going live</h2><p>${p.draft.a.outputs.map(o => OUT[o]).join(', ')}</p>`}
    <h2>Checks</h2>${checksHTML(checks)}
    <div class="confirm">${PUB.confirm ? `<div><b>${p.live ? `Replace version ${p.live.v} with version ${nv}?` : 'Make this project public?'}</b><p>${p.live ? `Version ${p.live.v} is kept, so you can go back to it.` : 'You can keep editing afterwards without changing what’s live.'}${warn ? ` ${warn} check${warn > 1 ? 's need' : ' needs'} attention, but you can still publish.` : ''}</p>
      <label class="checkline"><input type="checkbox" id="simFail" ${PUB.fail ? 'checked' : ''}> Prototype only: make this update fail, to see recovery</label></div><div class="intro-actions"><button type="button" class="btn lg" data-flow="publish">Yes, publish</button><button type="button" class="btn lg ghost" data-flow="unconfirm">Not yet</button></div>`
      : `<div><b>Ready?</b><p>We’ll ask you to confirm before anything goes live.</p></div><div class="intro-actions"><button type="button" class="btn lg" data-flow="confirm">${p.live ? 'Publish changes' : 'Publish'}</button><a class="btn lg ghost" href="${u}/edit">Keep editing</a></div>`}</div></section>`, 'publish');
}
function doPublish(p) {
  const bad = !!$('#simFail')?.checked, ov = $('#gen'), steps = [p.live ? `Saving a copy of version ${p.live.v}` : 'Preparing your files', 'Updating ' + p.draft.a.outputs.map(o => OUT[o].toLowerCase()).join(', '), 'Checking the new version'];
  ov.hidden = false; ov.innerHTML = `<div class="gen-box"><h3>Publishing ${esc(p.name)}…</h3><ul class="gen-steps">${steps.map(s => `<li><span class="d"></span>${esc(s)}</li>`).join('')}</ul></div>`;
  $$('li', ov).forEach((li, i) => { setTimeout(() => li.classList.add('on'), i * 550); if (!(bad && i === 2)) setTimeout(() => { li.classList.add('done'); $('.d', li).textContent = '✓'; }, i * 550 + 480); });
  setTimeout(() => {
    ov.hidden = true;
    if (bad) p.failed = { publish: true, msg: 'The new version didn’t pass its final check, so we stopped before switching visitors over. (Simulated failure.)' };
    else { p.failed = null; goLive(p, p.draft); PUB = { pid: p.id, done: true }; }
    PUB.confirm = false; persist(); route(true); window.scrollTo(0, 0);
  }, 1900);
}
function goLive(p, snap) {
  const top = Math.max(0, p.live?.v || 0, ...p.history.map(h => h.v));
  if (p.live) p.history = [...p.history, p.live].slice(-5);
  p.live = { v: top + 1, at: Date.now(), snap: clone(snap) };
}

/* ================= router ================= */
function route(same) {
  if (S.voice.rec) { S.voice.rec = false; try { recog && recog.stop(); } catch { } }
  reelTimers.forEach(clearTimeout); S.viewSnap = null;
  const [a = '', b, c] = location.hash.replace(/^#\/?/, '').split('/');
  const open = { '': renderLanding, start: renderStart, signup: renderSignup, login: renderLogin, verify: renderVerify };
  if (same !== true) window.scrollTo(0, 0);
  if (open[a]) { if (user() && ['start', 'signup', 'login'].includes(a)) { location.replace('#/dashboard'); return; } return open[a](); }
  if (!user()) { if (a !== 'welcome') afterLogin = location.hash; location.replace('#/login'); return; }
  if (a === 'welcome') return renderWelcome();
  if (a === 'dashboard') { saveNow(); return renderDashboard(); }
  if (a === 'projects') { saveNow(); return renderProjects(b); }
  if (a === 'new') return renderNew(b);
  if (a === 'p') {
    const p = findProject(b); if (!p) { toast('That project isn’t in this account'); location.replace('#/projects'); return; }
    openProject(p); saveNow();
    if (same !== true && c !== 'publish') PUB = {};
    if (c === 'setup') return renderWizard();
    if (c === 'results') { if (!p.built) { location.replace(`#/p/${p.id}/setup`); return; } return renderResults(); }
    return ({ live: renderLive, edit: renderEdit, publish: renderPublish }[c] || renderProject)(p);
  }
  location.replace(user() ? '#/dashboard' : '#/');
}
window.addEventListener('hashchange', route);

/* ================= events ================= */
document.addEventListener('submit', async e => {
  const f = e.target; if (!['signupForm', 'loginForm', 'codeForm', 'newForm', 'editForm'].includes(f.id)) return;
  e.preventDefault(); clearErrs(f);
  if (f.id === 'signupForm') {
    const name = $('#suName').value.trim(), email = $('#suEmail').value.trim().toLowerCase(), pw = $('#suPw').value;
    if (!name) return fail('suName', 'Enter your name.');
    if (!isEmail(email)) return fail('suEmail', 'Enter a full email address, like name@example.com.');
    if (DB.users[email]) return fail('suEmail', 'This email already has an account. <a href="#/login">Log in instead</a>');
    if (pw.length < 8) return fail('suPw', 'Use at least 8 characters.');
    if (!$('#suTerms').checked) return fail('suTerms', 'Accept the terms to create an account.');
    sendCode('signup', email, { name, email, hash: await hashPw(email, pw), projects: [] });
  }
  if (f.id === 'loginForm') {
    const email = $('#liEmail').value.trim().toLowerCase(), u = DB.users[email];
    if (!isEmail(email)) return fail('liEmail', 'Enter a full email address, like name@example.com.');
    if (!u) return fail('liEmail', 'No account uses this email. Check the spelling, or <a href="#/signup">create an account</a>.');
    if (await hashPw(email, $('#liPw').value) !== u.hash) return fail('liPw', 'That password isn’t right. Try again, or use “Forgot password?” to set a new one.');
    signIn(email);
  }
  if (f.id === 'codeForm') {
    if ($('#code').value.trim() !== CODE.code) return fail('code', 'That code doesn’t match. Check the 6 digits, or send a new code.');
    const { mode, email, pending } = CODE;
    if (mode === 'reset') { const pw = $('#newPw').value; if (pw.length < 8) return fail('newPw', 'Use at least 8 characters.'); DB.users[email].hash = await hashPw(email, pw); }
    if (mode === 'signup') DB.users[email] = pending;
    CODE = null; signIn(email, mode === 'signup' ? '#/welcome' : null);
  }
  if (f.id === 'newForm') createFromForm(e.submitter?.value === 'draft');
  if (f.id === 'editForm') {
    const t = $('#editText').value.trim(); if (!t) { toast('Describe a change first'); $('#editText').focus(); return; }
    saveNow(); const { out, missed } = parseChange(t, currentProject().draft); Object.assign(E, { text: t, list: out, missed, stage: 'review' }); route(true);
  }
});
document.addEventListener('click', e => {
  const el = e.target.closest('[data-flow],[data-side],[data-idea]'); if (!el) return;
  const d = el.dataset, p = currentProject();
  if (d.side) { E.side = d.side; route(true); return; }
  if (d.idea) { const t = $('#editText'); t.value = t.value.trim() ? t.value.trim() + '\n' + d.idea : d.idea; E.text = t.value; t.focus(); return; }
  const needAccount = mode => { const f = $('#loginForm'), email = $('#liEmail').value.trim().toLowerCase(); clearErrs(f); if (!isEmail(email)) return fail('liEmail', 'Enter your email here first, then choose this again.'); if (!DB.users[email]) return fail('liEmail', 'No account uses this email. <a href="#/signup">Create an account</a>'); sendCode(mode, email); };
  ({
    logout() { saveNow(); closeWA(); DB.session = null; persist(); S.pid = null; loadSnap(blankSnap()); waBody.innerHTML = ''; S.wa = { linked: false, started: false, lastPost: null, linking: false }; E = null; location.hash = '#/'; },
    resend() { sendCode(CODE.mode, CODE.email, CODE.pending); toast('New code sent (prototype)'); },
    codelogin() { needAccount('login'); }, reset() { needAccount('reset'); },
    demoaccount() { seedDemo(); E = null; signIn('asha@demo.test', '#/dashboard'); },
    sample() { const n = STEPS.length - 1, s = addProject('Sample: Mitti & Co.', mittiSnap(), { built: true, step: n, maxStep: n }); location.hash = `#/p/${s.id}/results`; },
    duplicate() { saveNow(); const o = findProject(d.id), c = addProject(`${o.name} copy`, clone(o.draft), { built: o.built, step: o.step, maxStep: o.maxStep }); toast('Copy created as a draft'); location.hash = `#/p/${c.id}`; },
    clearq() { Q = ''; if (location.hash === '#/projects') renderProjects('all'); },
    discard() { if (!d.sure) { el.dataset.sure = 1; el.textContent = 'Yes, discard them'; el.classList.add('danger'); return; } p.draft = clone(p.live.snap); p.failed = null; p.updated = Date.now(); loadSnap(p.draft); E = null; persist(); route(true); toast('Draft now matches the live version'); },
    reword() { if (E.stage === 'done') E.text = ''; E.stage = 'describe'; route(true); $('#editText').focus(); },
    rebuild() {
      saveNow(); E.prev = clone(p.draft); const s = clone(p.draft), on = E.list.filter(x => x.on); on.forEach(x => x.apply(s));
      p.draft = s; p.updated = Date.now(); loadSnap(s); persist();
      E.affected = s.a.outputs.filter(o => on.some(x => x.affects.includes(o))); E.checks = runChecks(E.affected); E.stage = 'done'; E.side = 'draft';
      if (E.affected.length && !E.affected.includes(S.tab)) S.tab = E.affected[0]; route(true); toast('Preview rebuilt');
    },
    undo() { p.draft = E.prev; p.updated = Date.now(); loadSnap(p.draft); persist(); E.stage = 'describe'; route(true); toast('Change undone'); },
    confirm() { PUB.confirm = true; route(true); $('.confirm').scrollIntoView({ block: 'center' }); }, unconfirm() { PUB.confirm = false; route(true); },
    publish() { doPublish(p); },
    cancelupdate() { p.failed = null; persist(); toast(p.live ? `Version ${p.live.v} is live. Your draft is kept.` : 'Update cancelled'); location.hash = `#/p/${p.id}`; },
    rollback() { const h = p.history.find(x => x.v === +d.v); p.failed = null; goLive(p, h.snap); PUB = {}; persist(); toast(`Version ${h.v} is live again, saved as version ${p.live.v}`); if (location.hash === `#/p/${p.id}`) route(true); else location.hash = `#/p/${p.id}`; },
  })[d.flow]?.();
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'pq') { Q = el.value; $('#plist').innerHTML = listHTML(el.dataset.f); fitThumbs(); }
  if (el.id === 'editText') E.text = el.value;
  if (el.id === 'simFail') PUB.fail = el.checked;
  if (el.dataset.prop !== undefined) { E.list[+el.dataset.prop].on = el.checked; $('[data-flow=rebuild]').disabled = !E.list.some(x => x.on); }
});
document.addEventListener('change', e => { if (e.target.id === 'renameP') { const p = currentProject(), v = e.target.value.trim(); if (v) { p.name = v; persist(); toast('Project renamed'); } else e.target.value = p.name; } });

if (user()) { const l = findProject(user().last); if (l) openProject(l); }
route();
