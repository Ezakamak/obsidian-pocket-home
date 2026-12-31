/* Hareketli arka plan. Önce: npm run build && node test/tarayici/kur.mjs ; sonra: node test/tarayici/gok.cjs
 * Çizim yazılım GL'iyle yapılır (swiftshader); burada hız değil davranış denenir. OLC=1 gerçek saatle bir dakika sayar. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), K = process.cwd() + '/', T = { js: 'text/javascript', css: 'text/css', html: 'text/html', webp: 'image/webp' };
http.createServer((q, r) => { const u = q.url.split('?')[0], f = u === '/styles.css' ? K + 'styles.css' : K + 'test/cikti' + (u === '/' ? '/index.html' : u); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b || ''); }); }).listen(0, async function () {
	const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), hata = []; let kotu = 0;
	setTimeout(() => { console.log('SÜRE DOLDU', hata); process.exit(3); }, process.env.OLC ? 110000 : 58000);
	const iyi = (n, a, x = true) => { const o = JSON.stringify(a) === JSON.stringify(x); if (!o) kotu++; console.log(o ? 'ok  ' : 'HATA', n, o ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(x)); };
	const ac = async ({ en = 393, boy = 852, saat = '13:00', kod = 0, azalt = false, veri = {}, once = '', gercek = false } = {}) => {
		const x = await b.newContext({ viewport: { width: en, height: boy }, isMobile: en < 1000, hasTouch: en < 1000, reducedMotion: azalt ? 'reduce' : 'no-preference', locale: 'tr-TR', timezoneId: 'Europe/Istanbul' }), p = await x.newPage(); p.setDefaultTimeout(20000);
		p.on('pageerror', (e) => hata.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) hata.push(m.text()); });
		await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
		/* bağlam, kare ve doku sayaçları; bırakılan bağlamın dokuları sayılmaz */
		await p.addInitScript(() => { const g = globalThis, A = HTMLCanvasElement.prototype, eski = A.getContext, W = WebGL2RenderingContext.prototype; g.BAG = []; g.KARE = 0; Object.defineProperty(g, 'DOKU', { get: () => g.BAG.filter((q) => !q.isContextLost()).reduce((a, q) => a + (q.nd || 0), 0) }); g.MS = []; A.getContext = function (t, ...a) { const r = eski.call(this, t, ...a); if (/webgl/.test(t) && r && !g.BAG.includes(r)) g.BAG.push(r); return r; }; const c = W.clear; W.clear = function (...a) { g.KARE++; return c.apply(this, a); }; for (const [n, d] of [['createTexture', 1], ['deleteTexture', -1]]) { const f = W[n]; W[n] = function (...a) { this.nd = (this.nd || 0) + d; return f.apply(this, a); }; } });
		if (once) await p.addInitScript(once);
		if (!gercek) await p.clock.install({ time: new Date(`2027-01-01T${saat}:00+03:00`) });
		await p.goto(`http://localhost:${this.address().port}/`);
		if (!gercek) await p.clock.pauseAt(new Date(`2027-01-01T${saat}:20+03:00`));
		await p.evaluate(async ([kod, veri]) => {
			document.querySelector('#kap').style.paddingTop = 0; globalThis.KOD = kod;
			const n = new Date(), sa = (i) => O.moment(+n + i * 36e5).format('YYYY-MM-DDTHH:00'), g = (i) => O.moment(+n + i * 864e5).format('YYYY-MM-DD');
			globalThis.CEVAP = (u) => { const k = globalThis.KOD; return u.includes('open-meteo') ? { current: { time: sa(0), temperature_2m: 9, weather_code: k, is_day: 1, snow_depth: k === 73 ? .12 : 0 }, hourly: { time: [...Array(30)].map((_, i) => sa(i)), temperature_2m: Array(30).fill(9), weather_code: Array(30).fill(k) }, daily: { time: [0, 1, 2, 3, 4].map(g), weather_code: Array(5).fill(k), temperature_2m_max: Array(5).fill(10), temperature_2m_min: Array(5).fill(0), precipitation_probability_max: Array(5).fill(0), sunrise: [g(0) + 'T08:28'], sunset: [g(0) + 'T17:45'] } } : undefined; };
			globalThis.VERI = { surum: 2, dil: 'tr', konum: { ad: 'Yenikent', en: 41, boy: 29 }, araclar: ['hesap'], yerlesim: [['hava', 'w'], ['is', 'w'], ['yb', 's'], ['hesap', 's']], ...veri };
			const e = new P(); globalThis.E = e; await e.onload(); await e.ac();
		}, [kod, veri]);
		const ilerle = async (ms) => { if (gercek) await p.waitForTimeout(ms); else await p.clock.runFor(ms); };
		for (let i = 0; i < 40 && !(await p.evaluate(() => !!document.querySelector('.gok-hz'))); i++) { await ilerle(100); await p.waitForTimeout(20); if (azalt || once) { if (i > 5) break; } }
		return Object.assign(p, { ilerle, tuval: () => p.evaluate(() => { const t = document.querySelectorAll('.gok-t'); return [t.length, !!t[0]?.classList.contains('gok-hz')]; }), kare: async (ms) => { const a = await p.evaluate(() => KARE); await ilerle(ms); return (await p.evaluate(() => KARE)) - a; }, acikBag: () => p.evaluate(() => BAG.filter((g) => !g.isContextLost()).length), git: async (m) => { await p.evaluate((m) => E.ac(m), m); await ilerle(700); }, bas: async (q) => { await p.evaluate((q) => document.querySelector(q).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })), q); await ilerle(500); },
			ayar: async (v) => { await p.evaluate((v) => { SEKME.display(); const e = SEKME.containerEl.querySelector('[data-ad="Hareketli arka plan"] input'); e.value = v ? 'açık' : ''; e.dispatchEvent(new Event('input')); }, v); await ilerle(900); await p.waitForTimeout(60); await ilerle(300); } });
	};
	const BASIT = '.scr,.orb,.sd,.ft,.ut,.sky,.fg-l,#fx,.mobile-navbar{visibility:hidden!important}';
	/* iki görüntünün yatay dilimlerdeki en büyük ve ortalama farkı */
	const fark = (p, a, b, d) => p.evaluate(async ([a, b, d]) => { const oku = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height); }, A = await oku(a), B = await oku(b); return d.map(([y0, y1]) => { let m = 0, t = 0, n = 0; for (let i = Math.round(A.height * y0) * A.width * 4; i < Math.round(A.height * y1) * A.width * 4; i++) { const f = Math.abs(A.data[i] - B.data[i]); m = Math.max(m, f); t += f; n++; } return [m, +(t / n).toFixed(2)]; }); }, [a.toString('base64'), b.toString('base64'), d]);
	try {
		if (process.env.OLC) {
			const p = await ac({ gercek: true, kod: +(process.env.KOD || 2) }), s = await p.evaluate(async () => { const c = document.querySelector('.gok-t'), g = BAG[0]; const raf = globalThis.requestAnimationFrame, ms = []; globalThis.requestAnimationFrame = (f) => raf((t) => { const k = KARE, a = performance.now(); f(t); if (KARE > k) ms.push(performance.now() - a); }); await new Promise((q) => setTimeout(q, 3000)); const k0 = KARE, t0 = performance.now(); ms.length = 0; await new Promise((q) => setTimeout(q, 60000)); const k = KARE - k0, sn = (performance.now() - t0) / 1000; ms.sort((a, b) => a - b); return { boy: [c.width, c.height], kare60: Math.round(k / sn * 60), jsOrta: +ms[ms.length >> 1].toFixed(2), js95: +ms[Math.floor(ms.length * .95)].toFixed(2), doku: DOKU, kayip: g.isContextLost() }; });
			console.log(s); process.exit(0);
		}
		let p = await ac({ en: 320, boy: 568, kod: 2 });
		iyi('eski kayıtta ayar yokken açık', await p.tuval(), [1, true]);
		iyi('tuval ekranı kaplar', await p.evaluate(() => { const a = document.querySelector('.gok-t').getBoundingClientRect(), b = document.querySelector('.c').getBoundingClientRect(); return [a.left - b.left, a.top - b.top, a.width - b.width, a.height - b.height].every((x) => Math.abs(x) < 1); }));
		{ const n = await p.kare(1000); iyi('saniyede en çok 30 kare (deneme saati 16 ms adımlı)', n >= 28 && n <= 32); }
		/* bulut akar; dağ, taş ve ot fotoğrafın kendisidir */
		await p.addStyleTag({ content: BASIT }); await p.ilerle(3000); await p.waitForTimeout(1500); await p.ilerle(200); const g1 = await p.screenshot(); await p.ilerle(900); const g2 = await p.screenshot();
		{ const [gok, dag, ot] = await fark(p, g1, g2, [[.02, .15], [.33, .38], [.62, .95]]); iyi('bulut akar', gok[0] > 8); iyi('dağ ve ot hiç kıpırdamaz', [dag[0], ot[0]], [0, 0]); }
		await p.git('arac:hesap'); iyi('panel açıkken kare çizilmez', await p.kare(2000), 0); iyi('son kare yerinde', await p.tuval(), [1, true]);
		await p.bas('.orb'); iyi('panel kapanınca sürer', await p.kare(1000) > 20);
		await p.bas('[data-ed]'); iyi('düzenlerken durur', await p.kare(1000), 0); await p.bas('.orb'); iyi('düzenleme bitince sürer', await p.kare(600) > 10);
		await p.evaluate(() => { document.querySelector('#icerik').style.display = 'none'; }); await p.ilerle(100); iyi('görünmezken durur', await p.kare(1000), 0);
		await p.evaluate(() => { document.querySelector('#icerik').style.display = ''; }); await p.waitForTimeout(60); await p.ilerle(200); iyi('görününce sürer', await p.kare(600) > 10);
		/* hava değişimi: geçiş boyunca iki manzara, sonra eski dokular bırakılır */
		const d0 = await p.evaluate(() => DOKU); await p.evaluate(() => { KOD = 73; E.ayarDegisti(); }); await p.ilerle(600); await p.waitForTimeout(150); await p.ilerle(500); const da = await p.evaluate(() => DOKU); await p.ilerle(3000);
		iyi('geçişte dokular çoğalır, sonra bırakılır', [d0, da > d0, await p.evaluate(() => DOKU)], [2, true, 2]);
		{ const a = await p.screenshot(); await p.ilerle(900); const [, kar] = await fark(p, a, await p.screenshot(), [[0, .1], [.56, .98]]); iyi('kar zemini kıpırdamaz', kar[0], 0); }
		/* ayar */
		await p.ayar(false); iyi('ayar kapanınca tuval yok, bağlam bırakıldı', [(await p.tuval())[0], await p.acikBag()], [0, 0]); iyi('resimler yerinde', await p.evaluate(() => [...document.querySelectorAll('.wrl img')].filter((e) => +getComputedStyle(e).opacity > .9).length >= 2)); iyi('kapalıyken kare yok', await p.kare(1000), 0);
		await p.ayar(true); await p.ilerle(600); iyi('ayar açılınca döner', [await p.tuval(), await p.acikBag()], [[1, true], 1]);
		/* bağlam kaybı */
		await p.evaluate(() => { globalThis.EK = BAG.at(-1).getExtension('WEBGL_lose_context'); EK.loseContext(); }); await p.waitForTimeout(80); await p.ilerle(200); iyi('bağlam gidince resimler görünür', await p.tuval(), [1, false]);
		await p.evaluate(() => EK.restoreContext()); await p.waitForTimeout(80); for (let i = 0; i < 8; i++) { await p.ilerle(100); await p.waitForTimeout(20); } iyi('bağlam geri gelince sürer', [await p.tuval(), await p.kare(600) > 10], [[1, true], true]);
		/* aç kapa */
		for (let i = 0; i < 20; i++) { await p.evaluate(async () => { const y = O.app.workspace.yaprak.view; await y.onClose(); await y.onOpen(); }); await p.waitForTimeout(90); } await p.ilerle(500); iyi('20 açılış kapanışta tek bağlam açık', [await p.evaluate(() => BAG.length > 20), await p.acikBag()], [true, 1]);
		await p.evaluate(() => O.app.workspace.yaprak.view.onClose()); await p.ilerle(200); iyi('görünüm kapanınca bağlam kalmaz', [await p.acikBag(), (await p.tuval())[0], await p.kare(500)], [0, 0, 0]); await p.close();
		p = await ac({ kod: 2, veri: { hareketli: false } }); iyi('kapalı kayıtla tuval ve bağlam kurulmaz', [(await p.tuval())[0], await p.evaluate(() => BAG.length)], [0, 0]); await p.close();
		p = await ac({ kod: 0 }); iyi('açık gündüz göğünde tuval kurulmaz', [(await p.tuval())[0], await p.acikBag()], [0, 0]);
		await p.evaluate(() => { KOD = 3; E.ayarDegisti(); }); await p.ilerle(900); await p.waitForTimeout(150); await p.ilerle(3500); iyi('hava kapanınca bulut akar', [await p.tuval(), await p.kare(600) > 10], [[1, true], true]);
		await p.evaluate(() => { KOD = 0; E.ayarDegisti(); }); await p.ilerle(900); await p.waitForTimeout(150); await p.ilerle(3500); iyi('hava açılınca tuval bırakılır', [(await p.tuval())[0], await p.acikBag()], [0, 0]); await p.close();
		p = await ac({ kod: 2, azalt: true }); iyi('hareket azaltılmışsa tuval yok', [(await p.tuval())[0], await p.evaluate(() => BAG.length)], [0, 0]); await p.close();
		p = await ac({ kod: 2, once: "HTMLCanvasElement.prototype.getContext=(g=>function(t,...a){return /webgl/.test(t)?null:g.call(this,t,...a)})(HTMLCanvasElement.prototype.getContext)" }); iyi('WebGL yoksa resimlerle açılır', [(await p.tuval())[0], await p.evaluate(() => document.querySelectorAll('.wrl img').length > 1)], [0, true]); await p.close();
		p = await ac({ saat: '22:00' }); await p.addStyleTag({ content: BASIT }); await p.ilerle(2600); { const a = await p.screenshot(); await p.ilerle(900); const [gok, dag] = await fark(p, a, await p.screenshot(), [[.02, .2], [.4, .47]]); iyi('gece yıldızlar titrer, dağ durur', [gok[0] > 10, gok[1] < .5, dag[0]], [true, true, 0]); } await p.close();
		p = await ac({ en: 852, boy: 393, kod: 61 }); iyi('yatay ve yağmur', [await p.tuval(), await p.evaluate(() => { const a = document.querySelector('.gok-t').getBoundingClientRect(); return [Math.round(a.width), Math.round(a.height)]; })], [[1, true], [852, 393]]);
	} catch (e) { kotu++; console.log('HATA', e.message.split('\n').slice(0, 3).join(' | ')); }
	console.log('hatalar', hata); process.exit(kotu || hata.length ? 1 : 0);
});
