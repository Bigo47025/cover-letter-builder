// Cover letter data model, the shared layout (IR) for preview + PDF, plain-text export and writing checks.
import { metrics, run, T, STACK, COLS, RULE, sectionHeading, settingsWithDefaults } from './doc-engine.js';

export const KEY = 'cover-letter-builder:v1';
export const RESUME_KEY = 'resume-builder:v1'; // read-only: Resume Builder on the same site
export const CONTACT_FIELDS = [['name', 'Full name', 'Avery Example'], ['headline', 'Headline', 'Operations Analyst'], ['email', 'Email', 'you@example.com'], ['phone', 'Phone', '(555) 010-0000'], ['location', 'Location', 'City, ST'], ['website', 'Website', 'example.com'], ['linkedin', 'LinkedIn', 'linkedin.com/in/you']];
export const TO_FIELDS = [['company', 'Company', 'Example Robotics'], ['role', 'Role', 'Operations Manager'], ['recipient', 'Hiring manager (optional)', 'Jamie Placeholder'], ['recipientTitle', 'Their title (optional)', 'Director of Operations'], ['address', 'Company address (optional)', '100 Example Way, Springfield'], ['date', 'Date', '']];
export const PARAS = [['hook', 'Opening hook', 'Grab attention: the role, and one line on why you are a great fit.'], ['whyMe', 'Why me', 'Your best one or two results that match the job. Use numbers.'], ['whyThem', 'Why them', 'Something specific you like about this company and how you would help.'], ['closing', 'Closing', 'Thank them and ask for the conversation.']];
export const TONES = ['professional', 'warm', 'confident', 'concise'];

const str = (v, max = 4000) => typeof v === 'string' ? v.slice(0, max) : '';
export function today() { return new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); }

export function blankLetter() {
  const contact = {}; for (const [k] of CONTACT_FIELDS) contact[k] = '';
  const to = {}; for (const [k] of TO_FIELDS) to[k] = ''; to.date = today();
  const body = {}; for (const [k] of PARAS) body[k] = '';
  return { v: 1, contact, to, body, greeting: '', signoff: '', tone: 'professional', settings: settingsWithDefaults({ template: 'modern', size: 11 }) };
}
export function normalize(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Not a cover letter file');
  const out = blankLetter();
  for (const [k] of CONTACT_FIELDS) out.contact[k] = str(raw.contact?.[k], 200);
  for (const [k] of TO_FIELDS) out.to[k] = str(raw.to?.[k], 300);
  if (!out.to.date && !raw.to) out.to.date = today();
  for (const [k] of PARAS) out.body[k] = str(raw.body?.[k]);
  out.greeting = str(raw.greeting, 120); out.signoff = str(raw.signoff, 80);
  out.tone = TONES.includes(raw.tone) ? raw.tone : 'professional';
  out.settings = settingsWithDefaults(raw.settings || {});
  return out;
}
// Pull contact info and the design from a Resume Builder save (never writes to it).
export function readResume(storage = globalThis.localStorage) {
  try { const raw = storage.getItem(RESUME_KEY); if (!raw) return null; const r = JSON.parse(raw); return r && r.contact ? r : null; } catch (e) { return null; }
}
export function applyResume(letter, resume) {
  for (const [k] of CONTACT_FIELDS) if (typeof resume.contact[k] === 'string') letter.contact[k] = resume.contact[k].slice(0, 200);
  if (resume.settings) { const st = settingsWithDefaults(resume.settings); st.size = Math.min(12.5, st.size + 1); letter.settings = st; } // letters read better one point larger
  return letter;
}

export function fill(tpl, d) {
  return tpl.replace(/\{company\}/g, d.to.company.trim() || 'your company').replace(/\{role\}/g, d.to.role.trim() || 'open').replace(/\{to\}/g, d.to.recipient.trim() || 'Hiring Manager');
}
export function greetingText(d, starters) { return d.greeting.trim() || fill(starters.tones[d.tone].greeting, d); }
export function signoffText(d, starters) { return d.signoff.trim() || starters.tones[d.tone].signoff; }
const paras = d => PARAS.map(([k]) => d.body[k].trim()).filter(Boolean).flatMap(p => p.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean));

function contactRuns(c) {
  const items = [];
  if (c.email) items.push(run(c.email, { link: 'mailto:' + c.email }));
  if (c.phone) items.push(run(c.phone, { link: 'tel:' + c.phone.replace(/[^\d+]/g, '') }));
  if (c.location) items.push(run(c.location));
  for (const k of ['website', 'linkedin']) if (c[k]) items.push(run(c[k], { link: /^https?:/i.test(c[k]) ? c[k] : 'https://' + c[k] }));
  return items;
}
const joinRuns = (items, sep) => { const out = []; items.forEach((r, i) => { if (i) out.push(run(sep, { color: '#9ca3af' })); out.push(r); }); return out; };

export function buildIR(d, starters) {
  const M = metrics(d.settings), Tm = M.T, a = M.accent, s = M.s, c = d.contact;
  const two = Tm.layout === 'two', nameColor = Tm.nameColor === 'accent' ? a : '#111827';
  const nodes = [];
  const name = c.name.trim() || 'Your Name';
  nodes.push(T([run(name, { bold: true, color: c.name.trim() ? nameColor : '#9ca3af' })], { size: M.name, align: Tm.align, cs: Tm.heading === 'caps' ? 0.5 : 0 }));
  if (c.headline) nodes.push(T([run(c.headline)], { size: s * 1.15, color: '#4b5563', align: Tm.align, mt: s * 0.2 }));
  const cr = contactRuns(c);
  if (!two && cr.length) nodes.push(T(joinRuns(cr, '  |  '), { size: s * 0.95, color: '#374151', align: Tm.align, mt: s * 0.45 }));
  const sideW = two ? Math.round(M.W * 0.27) : 0, gap = two ? 22 : 0, mainW = M.W - sideW - gap;
  const pGap = s * 0.95 * (d.settings.spacing === 'tight' ? 0.75 : d.settings.spacing === 'relaxed' ? 1.25 : 1);
  const body = [];
  const to = d.to;
  if (to.date) body.push(T(to.date, { mt: 0 }));
  const rec = [to.recipient, to.recipientTitle, to.company, to.address].map(x => (x || '').trim()).filter(Boolean);
  rec.forEach((l, i) => body.push(T([run(l, i === 0 && to.recipient ? { bold: true } : {})], { mt: i === 0 ? pGap : 0 })));
  if (to.role.trim()) body.push(T([run('Re: ', { bold: true }), run(`${to.role.trim()} application`, { bold: true, color: Tm.heading === 'rule' ? undefined : a })], { mt: pGap }));
  body.push(T(greetingText(d, starters), { mt: pGap }));
  const ps = paras(d);
  if (ps.length) ps.forEach(p => body.push(T(p, { mt: pGap * 0.85 })));
  else body.push(T([run('Your letter will appear here as you write it.', { color: '#9ca3af', italics: true })], { mt: pGap * 0.85 }));
  body.push(T(signoffText(d, starters), { mt: pGap }));
  body.push(T([run(name, { bold: true })], { mt: s * 2.2 }));
  if (!two) {
    nodes.push(Tm.heading === 'caps' ? T('', { mt: M.sectionGap * 0.6 }) : RULE(Tm.heading === 'rule' ? 0.9 : 0.6, Tm.heading === 'rule' ? a : '#d1d5db', M.W, { mt: M.sectionGap * 0.7 }));
    body[0] = { ...body[0], mt: M.sectionGap * 0.8 };
    nodes.push(...body);
    return { nodes, M };
  }
  const side = [];
  if (cr.length) { side.push(sectionHeading('Contact', M, sideW, 0)); cr.forEach((r, i) => side.push(T([r], { mt: i ? M.lineGap * 2 : M.headGap, size: s * 0.92 }))); }
  nodes.push(RULE(1.2, a, M.W, { mt: s * 0.8 }));
  nodes.push(COLS(side, body, { sw: sideW, gap, mt: M.sectionGap * 0.9 }));
  return { nodes, M };
}

export function plainText(d, starters) {
  const c = d.contact, to = d.to, L = [];
  L.push(c.name || 'Your Name'); const ci = [c.email, c.phone, c.location, c.website, c.linkedin].filter(Boolean); if (ci.length) L.push(ci.join(' | '));
  L.push('');
  if (to.date) L.push(to.date, '');
  const rec = [to.recipient, to.recipientTitle, to.company, to.address].filter(x => x && x.trim()); if (rec.length) L.push(...rec, '');
  if (to.role.trim()) L.push(`Re: ${to.role.trim()} application`, '');
  L.push(greetingText(d, starters), '');
  paras(d).forEach(p => L.push(p, ''));
  L.push(signoffText(d, starters), c.name || '');
  return L.join('\n');
}

export function wordCount(d) { return paras(d).join(' ').split(/\s+/).filter(Boolean).length; }

export function checks(d) {
  const out = [], words = wordCount(d), text = paras(d).join(' ');
  if (!words) return [{ kind: 'tip', msg: 'Pick a tone, then use the idea buttons under each box to get started.' }];
  if (words < 150) out.push({ kind: 'tip', msg: `${words} words. Most strong cover letters are 250–400 words.` });
  else if (words > 450) out.push({ kind: 'warn', msg: `${words} words. Hiring managers skim; try to stay under 400.` });
  else out.push({ kind: 'ok', msg: `${words} words: a good length.` });
  const co = d.to.company.trim();
  if (co && !text.toLowerCase().includes(co.toLowerCase())) out.push({ kind: 'warn', msg: `The letter never mentions ${co} by name. Personalize at least one line.` });
  if (!co) out.push({ kind: 'tip', msg: 'Add the company name so the ideas and greeting can use it.' });
  if (/\[[^\]]+\]/.test(text)) out.push({ kind: 'warn', msg: 'Replace the [bracketed] placeholders with your own details.' });
  if (!/\d/.test(text)) out.push({ kind: 'tip', msg: 'Add at least one number (a result, a size, a percentage) to make your impact concrete.' });
  const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean), iStarts = sentences.filter(x => /^I\b/.test(x)).length;
  if (sentences.length >= 4 && iStarts / sentences.length > 0.5) out.push({ kind: 'tip', msg: 'Many sentences start with “I”. Vary a few to keep the focus on what they gain.' });
  if (/to whom it may concern/i.test(greetingText(d, { tones: { [d.tone]: { greeting: '' } } }) + text)) out.push({ kind: 'tip', msg: '“To whom it may concern” feels dated. Try the hiring manager’s name or “Dear Hiring Manager”.' });
  return out;
}
