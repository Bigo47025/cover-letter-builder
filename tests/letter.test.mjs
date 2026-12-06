// Unit tests for the cover letter model. Run: node tests/letter.test.mjs (Node 18+, no dependencies)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { blankLetter, normalize, fill, checks, plainText, wordCount, applyResume, readResume, buildIR, RESUME_KEY } from '../assets/js/letter-model.js';
import { pdfDefinition, TEMPLATES } from '../assets/js/doc-engine.js';
import { sampleLetter } from '../assets/js/sample.js';
const starters = JSON.parse(fs.readFileSync(new URL('../data/starters.json', import.meta.url)));
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok  ' + name); };

t('every tone has greeting, sign-off and 3 ideas per paragraph', () => { for (const [k, v] of Object.entries(starters.tones)) { assert.ok(v.greeting && v.signoff, k); for (const p of ['hook', 'whyMe', 'whyThem', 'closing']) assert.ok(v[p].length >= 3, k + p); } });
t('fill() swaps in company, role and recipient', () => { const d = blankLetter(); d.to.company = 'Acme'; d.to.role = 'Analyst'; assert.equal(fill('{role} at {company}, dear {to}', d), 'Analyst at Acme, dear Hiring Manager'); });
t('checks flag short letters, missing company mention and placeholders', () => {
  const d = blankLetter(); d.to.company = 'Acme'; d.body.hook = 'I want the job at [Company].';
  const c = checks(d).map(x => x.msg).join(' ');
  assert.match(c, /250–400/); assert.match(c, /never mentions Acme/); assert.match(c, /bracketed/);
});
t('sample letter is a sensible length and names the company', () => { const d = sampleLetter(); const w = wordCount(d); assert.ok(w > 150 && w < 400, String(w)); assert.ok(!checks(d).some(x => /never mentions/.test(x.msg))); });
t('plain text export has greeting, paragraphs and sign-off', () => { const txt = plainText(sampleLetter(), starters); assert.match(txt, /^Avery Example/); assert.match(txt, /Dear Jamie Placeholder,/); assert.match(txt, /Warm regards,\nAvery Example$/); });
t('reads Resume Builder data without writing it', () => {
  const store = { data: { [RESUME_KEY]: JSON.stringify({ contact: { name: 'R', email: 'r@example.com' }, settings: { template: 'compact', size: 9.5 } }) }, getItem(k) { return this.data[k] ?? null; }, setItem() { throw new Error('must not write'); } };
  const r = readResume(store); const d = applyResume(blankLetter(), r);
  assert.equal(d.contact.name, 'R'); assert.equal(d.settings.template, 'compact'); assert.equal(d.settings.size, 10.5);
  assert.equal(readResume({ getItem: () => '{bad json' }), null);
});
t('normalize rejects junk and keeps valid fields', () => { assert.throws(() => normalize('x')); const d = normalize({ tone: 'angry', contact: { name: 'Z' } }); assert.equal(d.tone, 'professional'); assert.equal(d.contact.name, 'Z'); });
t('every template builds a PDF definition with the letter text', () => { for (const k of Object.keys(TEMPLATES)) { const d = sampleLetter(); d.settings.template = k; const ir = buildIR(d, starters); const s = JSON.stringify(pdfDefinition(ir, ir.M).content); assert.ok(s.includes('route-cost dashboard') && s.includes('Avery Example'), k); } });
console.log(`\n${n} tests passed`);
