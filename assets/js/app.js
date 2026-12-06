// Cover Letter Builder: guided editor, tone ideas, live preview, fit check and text PDF.
import { TEMPLATES, FONTS, PAPER, ACCENTS, metrics, pageHTML, pdfDefinition, makePdf, pdfBlob, download, slug, esc, settingsWithDefaults } from './doc-engine.js';
import { KEY, CONTACT_FIELDS, TO_FIELDS, PARAS, TONES, blankLetter, normalize, readResume, applyResume, buildIR, plainText, checks, fill, wordCount, today } from './letter-model.js';
import { sampleLetter } from './sample.js';

const FONT_BASE = 'assets/vendor/fonts/';
const $ = s => document.querySelector(s);
let starters = { tones: Object.fromEntries(TONES.map(t => [t, { label: t, greeting: 'Dear {to},', signoff: 'Sincerely,', hook: [], whyMe: [], whyThem: [], closing: [] }])) };
let data = null;
const ideasOpen = new Set();

function load() { try { const raw = localStorage.getItem(KEY); if (raw) return normalize(JSON.parse(raw)); } catch (e) { console.warn(e); } return null; }
let saveT;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { toast('Could not save in this browser'); } }, 250); }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2800); }
function getPath(p) { return p.split('.').reduce((o, k) => o?.[k], data); }
function setPath(p, v) { const ks = p.split('.'), last = ks.pop(); ks.reduce((o, k) => o[k], data)[last] = v; }

function renderBanner() {
  const r = readResume();
  $('#menuResume').hidden = !r;
  $('#resumeBanner').innerHTML = r ? `<div class="banner" role="note"><span>Found your <strong>Resume Builder</strong> info in this browser${r.contact.name ? ` (${esc(r.contact.name)})` : ''}. Use the same contact details and look?</span><button type="button" class="btn sm" data-act="from-resume">Use it</button></div>` : '';
}
function renderDesign() {
  const st = data.settings;
  $('#designCard').innerHTML = `<section class="card" aria-labelledby="designH">
    <div class="card-h"><h2 id="designH">Design</h2><span style="flex:1"></span><span class="hint">Matches Resume Builder’s templates</span></div>
    <div class="card-b">
      <div class="label" id="tplLbl">Template</div>
      <div class="seg tone-seg" role="group" aria-labelledby="tplLbl" style="margin-top:6px">${Object.entries(TEMPLATES).map(([k, t]) => `<button type="button" data-act="template" data-v="${k}" aria-pressed="${st.template === k}" title="${esc(t.blurb)}">${esc(t.label)}</button>`).join('')}</div>
      <div class="design-row">
        <div class="field"><span id="accLbl">Accent color</span><div class="swatches" role="group" aria-labelledby="accLbl">
          ${ACCENTS.map(c => `<button type="button" class="sw" style="background:${c}" data-act="accent" data-v="${c}" aria-label="Accent ${c}" aria-pressed="${st.accent.toLowerCase() === c}"></button>`).join('')}
          <input type="color" class="sw-custom" id="accentPick" value="${st.accent}" aria-label="Custom accent color"></div></div>
        <label class="field"><span>Font</span><select id="fontSel">${Object.entries(FONTS).map(([k, f]) => `<option value="${k}" ${st.font === k ? 'selected' : ''}>${esc(f.label)}</option>`).join('')}</select></label>
        <div class="field"><span id="sizeLbl">Text size</span><div class="range-row"><input type="range" id="sizeRange" min="9" max="12.5" step="0.5" value="${st.size}" aria-labelledby="sizeLbl"><output id="sizeOut">${st.size} pt</output></div></div>
        <div class="field"><span id="ppLbl">Paper</span><div class="seg" role="group" aria-labelledby="ppLbl">${Object.entries(PAPER).map(([k, p]) => `<button type="button" data-act="paper" data-v="${k}" aria-pressed="${st.paper === k}">${p.label}</button>`).join('')}</div></div>
      </div></div></section>`;
}
const input = (path, label, ph, extra = '') => `<label class="field"><span>${label}</span><input data-bind="${path}" value="${esc(getPath(path))}" placeholder="${esc(ph)}" ${extra}></label>`;
function renderFrom() {
  $('#fromCard').innerHTML = `<section class="card" aria-labelledby="fromH"><div class="card-h"><h2 id="fromH">From (you)</h2></div>
    <div class="card-b grid2">${CONTACT_FIELDS.map(([k, l, ph]) => input('contact.' + k, l, ph, k === 'email' ? 'type="email" autocomplete="email"' : k === 'phone' ? 'type="tel" autocomplete="tel"' : k === 'name' ? 'autocomplete="name"' : '')).join('')}</div></section>`;
}
function renderTo() {
  $('#toCard').innerHTML = `<section class="card" aria-labelledby="toH"><div class="card-h"><h2 id="toH">To (the job)</h2><span style="flex:1"></span><button type="button" class="btn sm ghost" data-act="today">Use today’s date</button></div>
    <div class="card-b grid2">${TO_FIELDS.map(([k, l, ph]) => input('to.' + k, l, k === 'date' ? today() : ph)).join('')}</div></section>`;
}
function ideaHTML(k) {
  const list = starters.tones[data.tone][k] || [];
  return list.map((s, i) => `<button type="button" class="idea" data-act="idea" data-k="${k}" data-i="${i}"><b>+</b>${esc(fill(s, data))}</button>`).join('');
}
function renderLetter() {
  $('#letterCard').innerHTML = `<section class="card" aria-labelledby="letterH"><div class="card-h"><h2 id="letterH">Letter</h2></div>
    <div class="card-b">
      <div class="field"><span id="toneLbl">Tone</span><div class="seg tone-seg" role="group" aria-labelledby="toneLbl">${TONES.map(t => `<button type="button" data-act="tone" data-v="${t}" aria-pressed="${data.tone === t}">${esc(starters.tones[t].label)}</button>`).join('')}</div>
        <small class="hint">Tone changes the idea starters, greeting and sign-off. It never rewrites what you typed.</small></div>
      <div class="grid2" style="margin-top:12px">${input('greeting', 'Greeting', fill(starters.tones[data.tone].greeting, data))}${input('signoff', 'Sign-off', starters.tones[data.tone].signoff)}</div>
      ${PARAS.map(([k, label, hint]) => `<div class="para" style="margin-top:16px">
        <div class="para-h"><label class="label" for="p-${k}">${label}</label><button type="button" class="btn sm ghost" data-act="ideas" data-k="${k}" aria-expanded="${ideasOpen.has(k)}" aria-controls="ideas-${k}">${ideasOpen.has(k) ? 'Hide ideas' : 'Show ideas'}</button></div>
        <p class="hint">${hint}</p>
        <textarea id="p-${k}" data-bind="body.${k}" class="input" rows="4">${esc(data.body[k])}</textarea>
        <div class="ideas" id="ideas-${k}" ${ideasOpen.has(k) ? '' : 'hidden'}>${ideaHTML(k)}</div></div>`).join('')}
      <div style="margin-top:18px"><div class="label" style="margin-bottom:6px">Checks</div><div class="checks" id="checks" aria-live="polite"></div></div>
    </div></section>`;
  renderChecks();
}
function renderChecks() { const el = $('#checks'); if (el) el.innerHTML = checks(data).map(c => `<div class="chk ${c.kind}">${esc(c.msg)}</div>`).join(''); const w = wordCount(data); $('#words').textContent = w ? `${w} words` : ''; }
function refreshIdeas() { for (const [k] of PARAS) { const el = $('#ideas-' + k); if (el) el.innerHTML = ideaHTML(k); } const g = $('[data-bind="greeting"]'); if (g) g.placeholder = fill(starters.tones[data.tone].greeting, data); }
function renderAll() { renderBanner(); renderDesign(); renderFrom(); renderTo(); renderLetter(); renderPreview(); }

// preview + fit
let pT, fT, seq = 0;
function renderPreview() {
  clearTimeout(pT);
  pT = setTimeout(() => {
    const ir = buildIR(data, starters), M = ir.M;
    $('#page').innerHTML = pageHTML(ir, M);
    $('#paperTxt').textContent = `${PAPER[M.st.paper].label} · ${TEMPLATES[M.st.template].label} · ${FONTS[M.font].label.split(' (')[0]}`;
    layoutPreview(); scheduleFit();
  }, 60);
}
function layoutPreview() {
  const page = $('#page'), doc = page.firstElementChild; if (!doc) return;
  const M = metrics(data.settings), px = 96 / 72;
  const scroller = $('#prevScroll'), avail = Math.max(200, scroller.clientWidth - (innerWidth < 900 ? 24 : 44));
  const wpx = M.P.w * px, scale = Math.min(1.2, avail / wpx);
  page.style.transform = `scale(${scale})`;
  $('#stage').style.width = wpx * scale + 'px'; $('#stage').style.height = Math.max(M.P.h * px, doc.offsetHeight) * scale + 'px';
}
function scheduleFit() {
  clearTimeout(fT);
  fT = setTimeout(async () => {
    if (!window.pdfMake) { scheduleFit(); return; }
    const my = ++seq;
    try {
      let pages = 0; const ir = buildIR(data, starters);
      const pdf = await makePdf(pdfDefinition(ir, ir.M, {}, n => { pages = n; }), ir.M.font, FONT_BASE);
      await new Promise(r => pdf.getBuffer(r));
      if (my !== seq) return;
      const el = $('#fit'); el.dataset.pages = pages;
      if (pages <= 1) { el.className = 'pill ok'; el.textContent = '✓ Fits on one page'; } else { el.className = 'pill warn'; el.textContent = `${pages} pages: a cover letter should fit on one`; }
    } catch (e) { console.warn(e); $('#fit').textContent = 'Fit check unavailable'; }
  }, 450);
}

async function exportPdf() {
  const btn = $('#pdfBtn'), old = btn.innerHTML; btn.disabled = true; btn.textContent = 'Building PDF…';
  try {
    if (!window.pdfMake) throw new Error('PDF engine still loading, try again in a second');
    const ir = buildIR(data, starters), c = data.contact;
    const pdf = await makePdf(pdfDefinition(ir, ir.M, { title: `${c.name || 'Cover letter'}: cover letter${data.to.company ? ' for ' + data.to.company : ''}`, author: c.name || '', subject: 'Cover letter' }), ir.M.font, FONT_BASE);
    download(await pdfBlob(pdf), `${slug(c.name || 'my')}-cover-letter${data.to.company ? '-' + slug(data.to.company) : ''}.pdf`);
    toast('PDF downloaded');
  } catch (e) { console.error(e); toast('Could not build the PDF: ' + e.message); }
  finally { btn.disabled = false; btn.innerHTML = old; }
}
async function copyText() {
  const t = plainText(data, starters);
  try { await navigator.clipboard.writeText(t); toast('Copied: paste it into any application form'); }
  catch (e) { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('Copied'); }
}

document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.bind) {
    setPath(el.dataset.bind, el.value); save(); renderPreview(); renderChecks();
    if (el.dataset.bind.startsWith('to.')) refreshIdeas();
  } else if (el.id === 'sizeRange') { data.settings.size = +el.value; $('#sizeOut').textContent = el.value + ' pt'; save(); renderPreview(); }
  else if (el.id === 'accentPick') { data.settings.accent = el.value; save(); renderPreview(); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'fontSel') { data.settings.font = e.target.value; save(); renderPreview(); }
  else if (e.target.id === 'importFile') importJson(e.target);
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const menu = $('#fileMenu'); if (menu.contains(b)) menu.open = false;
  const a = b.dataset.act;
  switch (a) {
    case 'template': data.settings = settingsWithDefaults({ template: b.dataset.v, paper: data.settings.paper, spacing: data.settings.spacing, size: TEMPLATES[b.dataset.v].size + 1 }); renderDesign(); save(); renderPreview(); break;
    case 'accent': data.settings.accent = b.dataset.v; renderDesign(); save(); renderPreview(); break;
    case 'paper': data.settings.paper = b.dataset.v; renderDesign(); save(); renderPreview(); break;
    case 'tone': data.tone = b.dataset.v; save(); renderLetter(); renderPreview(); break;
    case 'ideas': { const k = b.dataset.k; ideasOpen.has(k) ? ideasOpen.delete(k) : ideasOpen.add(k); const el = $('#ideas-' + k); el.hidden = !ideasOpen.has(k); b.setAttribute('aria-expanded', ideasOpen.has(k)); b.textContent = ideasOpen.has(k) ? 'Hide ideas' : 'Show ideas'; break; }
    case 'idea': { const k = b.dataset.k, s = fill(starters.tones[data.tone][k][+b.dataset.i], data); const cur = data.body[k].trim(); data.body[k] = cur ? cur + ' ' + s : s; const ta = $('#p-' + k); ta.value = data.body[k]; ta.focus(); save(); renderPreview(); renderChecks(); break; }
    case 'today': data.to.date = today(); $('[data-bind="to.date"]').value = data.to.date; save(); renderPreview(); break;
    case 'from-resume': { const r = readResume(); if (!r) { toast('No Resume Builder info found in this browser'); break; } applyResume(data, r); save(); renderAll(); toast('Contact details and style copied from Resume Builder'); break; }
    case 'copy': copyText(); break;
    case 'pdf': exportPdf(); break;
    case 'export-json': download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `${slug(data.contact.name || 'my')}-cover-letter-backup.json`); toast('Backup saved'); break;
    case 'sample': if (confirm('Replace your letter with the sample? (Save a backup first if you want to keep it.)')) { data = sampleLetter(settingsWithDefaults({ template: data.settings.template, paper: data.settings.paper, size: TEMPLATES[data.settings.template].size + 1 })); save(); renderAll(); toast('Sample loaded: all names and companies are invented'); } break;
    case 'clear': if (confirm('Clear this letter and start over?')) { data = blankLetter(); save(); renderAll(); } break;
  }
});
async function importJson(inp) {
  const f = inp.files[0]; inp.value = ''; if (!f) return;
  try { data = normalize(JSON.parse(await f.text())); save(); renderAll(); toast('Backup opened'); } catch (e) { toast('That file is not a Cover Letter Builder backup'); }
}
document.querySelectorAll('.mtabs button').forEach(b => b.addEventListener('click', () => {
  const prev = b.dataset.tab === 'preview'; document.body.classList.toggle('show-preview', prev);
  document.querySelectorAll('.mtabs button').forEach(x => x.setAttribute('aria-pressed', x === b)); if (prev) layoutPreview(); scrollTo(0, 0);
}));
document.addEventListener('click', e => { const m = $('#fileMenu'); if (m.open && !m.contains(e.target)) m.open = false; });
addEventListener('resize', layoutPreview);
document.fonts?.addEventListener?.('loadingdone', layoutPreview);
addEventListener('storage', e => { if (e.key === 'resume-builder:v1') renderBanner(); });

(async function start() {
  try { starters = await (await fetch('data/starters.json')).json(); } catch (e) { console.warn('starters', e); }
  data = load();
  let msg = '';
  if (!data) {
    const r = readResume();
    if (r) { data = applyResume(blankLetter(), r); msg = 'Pulled your contact details and style from Resume Builder'; save(); }
    else { data = sampleLetter(); msg = 'Showing a sample letter with invented details. Edit it or choose File → Start over.'; }
  }
  renderAll();
  if (msg) toast(msg);
})();
window.__letter = { get data() { return data; } };
