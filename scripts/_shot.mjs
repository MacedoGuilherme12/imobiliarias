import { chromium } from 'playwright';
import { servir } from '/home/user/imobiliarias/scripts/serve.mjs';
const out = process.argv[2] || '/home/user/shots';
const pref = process.argv[3] || 'a';
const srv = await servir(4173);
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium' });
for (const l of ['1','2','3']) {
  for (const [nome, vp] of [['desk', { width: 1366, height: 860 }], ['cel', { width: 390, height: 844 }]]) {
    const p = await b.newPage({ viewport: vp, deviceScaleFactor: 1 });
    await p.goto(`http://localhost:4173/?layout=${l}`, { waitUntil: 'networkidle' });
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } window.scrollTo(0, 0); }); await p.waitForTimeout(600);
    const w = await p.evaluate(() => document.documentElement.scrollWidth);
    if (w > vp.width) console.log('LARGO', l, nome, w);
    await p.screenshot({ path: `${out}/${pref}-l${l}-${nome}.png`, fullPage: true });
    await p.close();
  }
}
await b.close(); srv.close?.(); process.exit(0);
