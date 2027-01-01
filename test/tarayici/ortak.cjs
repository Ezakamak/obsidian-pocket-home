/* Canlı kart denemelerinin ortak düzeneği. Kullanımı: test/tarayici/<kart>.cjs
 *   require('./ortak.cjs')(async ({ ac, iyi, sayfa }) => { const p = await ac({ zaman: '2027-02-10T17:00:00+03:00', araclar: ['namaz'], veri: { namaz: {…} } }); … });
 * ac(): eklentiyi verilen an ve ayarla açar, Playwright sayfasını döner. p.git('arac:namaz') bölüm açar, p.bas(css) dokunur, p.yazi(css) görünen metni verir, p.ilerlet(ms) saati ilerletir, p.istekler() giden adresleri verir.
 * Hareket azaltılmış açılır; hareket: true verilirse kartların kendi hareketi de denenir. Hareketli arka plan kapalıdır (gok.cjs dener): ileri alınan saatte yüzlerce kareyi işlemci çizer, süre dolar.
 * Yanıtlar test/veri/*.js dosyalarından gelir (CANLI_CEVAP); cevap: '(url, istek) => …' verilirse önce o sorulur. Hiçbir istek ağa çıkmaz.
 * Önce: npm run build && node test/tarayici/kur.mjs */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), K = process.cwd() + '/', T = { js: 'text/javascript', css: 'text/css', html: 'text/html', webp: 'image/webp' };
const VERI = fs.existsSync(K + 'test/veri') ? fs.readdirSync(K + 'test/veri').filter((f) => f.endsWith('.js')).map((f) => K + 'test/veri/' + f) : [];
const sunucu = () => new Promise((ok) => { const s = http.createServer((q, r) => { const u = q.url.split('?')[0], f = u === '/styles.css' ? K + 'styles.css' : K + 'test/cikti' + (u === '/' ? '/index.html' : u); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b || ''); }); }).listen(0, () => ok(s)); });
module.exports = async (is, sure = 55000) => {
	const s = await sunucu(), b = await chromium.launch(), hata = []; let kotu = 0;
	setTimeout(() => { console.log('SÜRE DOLDU', hata); process.exit(3); }, sure);
	const iyi = (n, a, x = true) => { const o = JSON.stringify(a) === JSON.stringify(x); if (!o) kotu++; console.log(o ? 'ok  ' : 'HATA', n, o ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(x)); };
	const ac = async ({ en = 393, boy = 852, dil = 'tr', zaman = '2026-12-31T20:10:00+03:00', dilim = 'Europe/Istanbul', araclar = [], yerlesim, veri = {}, otobus, konum = null, ligler = [], cevap = '', depo = null, izin = null, hareket = false } = {}) => {
		const x = await b.newContext({ viewport: { width: en, height: boy }, isMobile: en < 1000, hasTouch: en < 1000, reducedMotion: hareket ? 'no-preference' : 'reduce', locale: dil === 'tr' ? 'tr-TR' : 'en-GB', timezoneId: dilim, ...(izin ? { geolocation: izin, permissions: ['geolocation'] } : {}) }), p = await x.newPage();
		p.on('pageerror', (e) => hata.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) hata.push(m.text()); });
		await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
		if (cevap) await p.addInitScript(`(globalThis.CANLI_CEVAP??=[]).push(${cevap})`);
		for (const f of VERI) await p.addInitScript({ path: f });
		await p.clock.install({ time: new Date(zaman) });
		await p.goto(`http://localhost:${s.address().port}/`);
		await p.evaluate(async (a) => {
			if (innerWidth > innerHeight) document.querySelector('#kap').style.paddingTop = 0;
			if (a.depo) globalThis.DEPO = a.depo;
			globalThis.VERI = { surum: 2, dil: a.dil, konum: a.konum, araclar: a.araclar, yerlesim: a.yerlesim ?? a.araclar.map((k) => [k, 'w']), veri: a.veri, hareketli: false, ligler: a.ligler, ...(a.otobus && { otobus: a.otobus }) };
			const e = new P(); globalThis.E = e; await e.onload(); await e.ac();
		}, { dil, araclar, yerlesim, veri, otobus, konum, depo, ligler });
		await p.clock.runFor(700);
		return Object.assign(p, {
			git: async (m) => { await p.evaluate((m) => E.ac(m), m); await p.clock.runFor(600); },
			bas: async (q) => { await p.evaluate((q) => { const e = document.querySelector(q); if (!e) throw Error('yok: ' + q); e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }, q); await p.clock.runFor(500); },
			yaz: async (q, m) => { await p.evaluate(([q, m]) => { const e = document.querySelector(q); if (!e) throw Error('yok: ' + q); e.value = m; e.dispatchEvent(new Event('input', { bubbles: true })); }, [q, m]); },
			gonder: async (q) => { await p.evaluate((q) => document.querySelector(q).requestSubmit(), q); await p.clock.runFor(600); },
			yazi: (q = '.ci') => p.evaluate((q) => (document.querySelector(q)?.innerText ?? 'YOK').replace(/\s+/g, ' ').trim(), q),
			var_: (q) => p.evaluate((q) => document.querySelectorAll(q).length, q),
			ilerlet: (ms) => p.clock.runFor(ms),
			istekler: () => p.evaluate(() => globalThis.ISTEK ?? []),
			ayar: async () => { await p.clock.runFor(900); return p.evaluate(() => globalThis.VERI); },
			depo: () => p.evaluate(() => globalThis.DEPO ?? {}),
			/* yatay taşma, ekran dışına çıkan ya da küçük düğme, bozuk yazı */
			duzgun: () => p.evaluate(() => { const o = [], k = document.querySelector('.c.s .ci') || document.querySelector('.scr'), r0 = k.getBoundingClientRect(); if (k.scrollWidth - k.clientWidth > 1) o.push('taşma ' + (k.scrollWidth - k.clientWidth)); for (const e of k.querySelectorAll('button,input,select,a')) { const r = e.getBoundingClientRect(); if (!r.width || e.closest('.kay,.hrs,.tray,.cn-k') || getComputedStyle(e).visibility === 'hidden') continue; if (r.right > r0.right + 1 || r.left < r0.left - 1) o.push('dışarıda ' + (e.ariaLabel || e.textContent).trim().slice(0, 24)); if (r.height < 30) o.push('küçük ' + Math.round(r.height) + ' ' + (e.ariaLabel || e.textContent).trim().slice(0, 24)); } if (/undefined|NaN|\[object|Invalid Date|\{\d\}/.test(k.innerText)) o.push('bozuk yazı'); return [...new Set(o)].slice(0, 6); }),
			/* ikinci görünüm: aynı eklenti iki sekmede açık. Öğeleri ICERIK2 içindedir. */
			ikinci: async () => { await p.evaluate(async () => { const k = document.createElement('div'), h = document.createElement('div'), i = document.createElement('div'); k.style.cssText = 'position:fixed;inset:0;z-index:9;background:#000'; h.className = 'view-header'; i.className = 'view-content'; i.style.height = '100%'; k.append(h, i); document.body.append(k); globalThis.KAP2 = k; globalThis.ICERIK2 = i; const y = globalThis.YAPRAK2 = {}; y.view = KAYIT['pocket-home'](y); await y.view.onOpen(); }); await p.clock.runFor(700); },
			/* data.json başka cihazdan değişti: f(veri dosyası) dosyayı değiştirir, Obsidian eklentiye haber verir */
			disaridan: async (f, a) => { await p.evaluate(async ([f, a]) => { const d = JSON.parse(JSON.stringify(VERI)); (0, eval)(`(${f})`)(d, a); globalThis.VERI = d; await E.onExternalSettingsChange?.(); }, [String(f), a]); await p.clock.runFor(700); },
			resmi: (ad) => p.screenshot({ path: `test/cikti/${ad}.png` }),
		});
	};
	try { await is({ ac, iyi }); } catch (e) { kotu++; console.log('HATA', e.message.split('\n').slice(0, 3).join(' | ')); }
	console.log('hatalar', hata); process.exit(kotu || hata.length ? 1 : 0);
};
