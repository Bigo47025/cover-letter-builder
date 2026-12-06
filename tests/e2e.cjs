// End-to-end checks in headless Chrome. Usage: node tests/e2e.cjs [baseUrl] [outDir]
// Needs puppeteer-core (npm i --no-save puppeteer-core), Chrome, and poppler-utils (pdftotext, pdfinfo, pdffonts).
const puppeteer = require('puppeteer-core');
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const base = (process.argv[2] || 'http://127.0.0.1:8000/').replace(/\/?$/, '/');
const out = process.argv[3] || fs.mkdtempSync(path.join(os.tmpdir(), 'letter-e2e-'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${name}${c ? '' : '  ' + extra}`); };
const sh = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8' });
async function waitDownload(dir, ext, before) {
  for (let i = 0; i < 100; i++) { const f = fs.readdirSync(dir).filter(n => n.endsWith(ext) && !before.includes(n)); if (f.length && !fs.readdirSync(dir).some(n => n.endsWith('.crdownload'))) return path.join(dir, f[0]); await sleep(100); }
  return null;
}
(async () => {
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'] });
  const origin = new URL(base).origin;
  await browser.defaultBrowserContext().overridePermissions(origin, ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']);
  const problems = [], foreign = [];
  const watch = p => {
    p.on('pageerror', e => problems.push('pageerror: ' + e.message));
    p.on('console', m => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
    // A load cancelled by a reload or navigation (net::ERR_ABORTED, e.g. the fit worker's engine) is not an error.
    p.on('requestfailed', r => { const f = r.failure(); if (!f || f.errorText !== 'net::ERR_ABORTED') problems.push('requestfailed: ' + r.url() + (f ? ' ' + f.errorText : '')); });
    p.on('request', r => { const u = r.url(); if (!u.startsWith(origin) && !/^(data|blob):/.test(u)) foreign.push(u); });
    p.on('dialog', d => d.accept());
  };
  const page = await browser.newPage(); watch(page);
  await page.setViewport({ width: 1400, height: 900 });
  const dl = path.join(out, 'downloads'); fs.rmSync(dl, { recursive: true, force: true }); fs.mkdirSync(dl, { recursive: true });
  await (await page.target().createCDPSession()).send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl });
  const res = await page.goto(base, { waitUntil: 'networkidle0' });
  ok(res.status() === 200, 'page returns HTTP 200');
  await page.evaluate(() => localStorage.clear()); await page.reload({ waitUntil: 'networkidle0' });
  const waitFit = async () => { await page.evaluate(() => { delete document.querySelector('#fit').dataset.pages; }); await page.waitForFunction(() => document.querySelector('#fit').dataset.pages, { timeout: 15000 }); await sleep(150); return +(await page.$eval('#fit', e => e.dataset.pages)); };
  await page.waitForFunction(() => document.querySelector('#fit').dataset.pages, { timeout: 15000 });
  ok(await page.$eval('#page', e => e.innerText.includes('Example Robotics')), 'first visit shows the invented sample letter');

  // templates x paper → real text PDF on one page
  for (const t of ['classic', 'modern', 'minimal', 'twocol', 'compact']) for (const paper of ['LETTER', 'A4']) {
    await page.evaluate((t, paper) => { document.querySelector(`[data-act=paper][data-v=${paper}]`).click(); document.querySelector(`[data-act=template][data-v=${t}]`).click(); }, t, paper);
    const fp = await waitFit();
    const before = fs.readdirSync(dl); await page.click('#pdfBtn'); const f = await waitDownload(dl, '.pdf', before);
    ok(!!f, `${t}/${paper}: PDF downloads`); if (!f) continue;
    const dest = path.join(out, `letter-${t}-${paper}.pdf`); fs.renameSync(f, dest);
    const info = sh('pdfinfo', [dest]), pages = +info.match(/Pages:\s+(\d+)/)[1];
    const [w, h] = info.match(/Page size:\s+([\d.]+) x ([\d.]+)/).slice(1).map(Number), want = paper === 'A4' ? [595.28, 841.89] : [612, 792];
    ok(Math.abs(w - want[0]) < 1 && Math.abs(h - want[1]) < 1 && pages === 1 && fp === 1, `${t}/${paper}: one ${paper} page (PDF ${pages}, indicator ${fp})`);
    const txt = sh('pdftotext', [dest, '-']).replace(/\s+/g, ' ');
    const need = ['Avery Example', 'Dear Jamie Placeholder,', 'Operations Manager application', 'route-cost dashboard', 'Warm regards,'];
    const miss = need.filter(s => !txt.includes(s)); ok(!miss.length, `${t}/${paper}: text is extractable`, miss.join(', '));
    ok(/yes\s+yes/.test(sh('pdffonts', [dest])), `${t}/${paper}: fonts embedded`);
  }

  // tone changes greeting/sign-off defaults and idea starters
  await page.evaluate(() => document.querySelector('[data-act=tone][data-v=confident]').click()); await sleep(250);
  ok(await page.$eval('#page', e => e.innerText.includes('Best regards,')), 'tone switch changes the sign-off');
  await page.evaluate(() => document.querySelector('[data-act=ideas][data-k=hook]').click());
  const idea = await page.$eval('#ideas-hook .idea', e => e.innerText);
  ok(/Example Robotics/.test(idea), 'idea starters use the company name');
  await page.$eval('#p-hook', e => { e.value = ''; e.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.evaluate(() => document.querySelector('#ideas-hook .idea').click()); await sleep(250);
  ok((await page.$eval('#p-hook', e => e.value)).includes('Example Robotics'), 'clicking an idea inserts it');
  ok(/placeholders|\d+ words/.test(await page.$eval('#checks', e => e.innerText)), 'checks panel reports on the letter');
  await page.$eval('[data-bind="to.company"]', e => { e.value = 'Fictional Widgets'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(200);
  ok(/never mentions Fictional Widgets/.test(await page.$eval('#checks', e => e.innerText)), 'warns when the letter never names the company');

  // copy plain text
  await page.evaluate(() => document.querySelector('.actions > [data-act=copy]').click()); await sleep(300);
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  ok(clip.includes('Avery Example') && clip.includes('Best regards,'), 'copy as plain text works');

  // reads Resume Builder's data read-only
  const resume = { v: 1, contact: { name: 'Riley Sample', headline: 'Designer', email: 'riley@example.com', phone: '', location: 'Exampleville', website: '', linkedin: '', github: '' }, summary: '', sections: [], settings: { template: 'classic', accent: '#be185d', font: 'PTSerif', size: 10, spacing: 'normal', paper: 'A4' } };
  const rjson = JSON.stringify(resume);
  await page.evaluate(r => { localStorage.clear(); localStorage.setItem('resume-builder:v1', r); }, rjson);
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(600);
  ok(await page.$eval('[data-bind="contact.name"]', e => e.value) === 'Riley Sample', 'fresh letter pulls contact info from Resume Builder');
  const st = await page.evaluate(() => window.__letter.data.settings);
  ok(st.template === 'classic' && st.font === 'PTSerif' && st.accent === '#be185d' && st.paper === 'A4', 'and matches the resume style');
  await page.$eval('[data-bind="contact.name"]', e => { e.value = 'Riley Changed'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(500);
  ok(await page.evaluate(() => localStorage.getItem('resume-builder:v1')) === rjson, 'never writes to the resume data');
  ok(await page.$('.banner') !== null, 'offers to reuse resume info');

  // JSON backup round trip
  { const before = fs.readdirSync(dl); await page.evaluate(() => document.querySelector('[data-act=export-json]').click()); const f = await waitDownload(dl, '.json', before);
    ok(f && JSON.parse(fs.readFileSync(f, 'utf8')).contact.name === 'Riley Changed', 'JSON backup downloads');
    await page.evaluate(() => document.querySelector('[data-act=clear]').click()); await sleep(300);
    ok(await page.$eval('[data-bind="contact.name"]', e => e.value) === '', 'start over clears the letter');
    await (await page.$('#importFile')).uploadFile(f); await sleep(500);
    ok(await page.$eval('[data-bind="contact.name"]', e => e.value) === 'Riley Changed', 'JSON backup restores'); }
  const unlabeled = await page.evaluate(() => [...document.querySelectorAll('input:not([type=file]),select,textarea')].filter(e => !(e.labels && e.labels.length) && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby')).map(e => e.outerHTML.slice(0, 80)));
  ok(!unlabeled.length, 'every form control has a label', unlabeled.join(' | '));

  // phone
  const ph = await browser.newPage(); watch(ph);
  await ph.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ph.goto(base, { waitUntil: 'networkidle0' }); await sleep(800);
  ok(await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'phone: no sideways scrolling (editor)');
  await ph.tap('.mtabs [data-tab=preview]'); await sleep(600);
  ok(await ph.$eval('#page', e => e.innerText.includes('Riley Changed')) && await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'phone: preview tab works without sideways scrolling');
  await ph.screenshot({ path: path.join(out, 'phone-preview.png') });
  ok(!problems.length, 'no console errors', problems.join(' | '));
  ok(!foreign.length, 'no requests leave the site', foreign.slice(0, 5).join(' | '));
  await browser.close();
  console.log(`\n${pass} passed, ${fail} failed. Artifacts in ${out}`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
