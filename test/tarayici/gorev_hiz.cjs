/* Büyük kasa: 5000 not, 20.000 görev (4000 notta beşer tane, yarısı tarihli). Gerçek saatle, telefona benzesin diye işlemci 4 kat yavaş ve her okuma gecikmeli.
 * Ölçülen: açılış, dizinin kurulma süresi, ekranı bekleten en uzun iş, tek notun güncellenmesi, çizim, uzun geciken listesinin açılması. Yavaş makinede de geçsin diye sınırlar geniştir; asıl sayılar ekrana yazılır. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), K = process.cwd() + '/', T = { js: 'text/javascript', css: 'text/css', html: 'text/html', webp: 'image/webp' };
const s = http.createServer((q, r) => { const u = q.url.split('?')[0], f = u === '/styles.css' ? K + 'styles.css' : K + 'test/cikti' + (u === '/' ? '/index.html' : u); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b || ''); }); }).listen(0, async () => {
	const b = await chromium.launch(), hata = []; let kotu = 0; setTimeout(() => { console.log('SÜRE', hata); process.exit(3); }, 90000);
	const iyi = (n, a, x = true) => { const o = JSON.stringify(a) === JSON.stringify(x); if (!o) kotu++; console.log(o ? 'ok  ' : 'HATA', n, o ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(x)); };
	try {
		const p = await (await b.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })).newPage();
		p.on('pageerror', (e) => hata.push(e.message)); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); await p.goto(`http://localhost:${s.address().port}/`);
		await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
		const o = await p.evaluate(async () => {
			const v = O.app.vault, mc = O.app.metadataCache, ob = new Map(), g = (n) => O.moment().add(n, 'd').format('YYYY-MM-DD'), bekle = (ms) => new Promise((t) => setTimeout(t, ms));
			O.app.internalPlugins.getPluginById = (id) => (id === 'daily-notes' ? { instance: { options: { folder: 'Günlük', format: 'YYYY-MM-DD' } } } : null);
			await v.createFolder('Günlük'); for (let i = 0; i < 50; i++) await v.createFolder('K' + i);
			const coz = (m) => ({ listItems: m.split('\n').flatMap((x, i) => { const q = /^- \[(.)\]/.exec(x); return q ? [{ task: q[1], position: { start: { line: i } } }] : []; }) });
			for (let i = 0; i < 5000; i++) { const m = `# Not ${i}\n\n${'Biraz yazı, notun gövdesi olsun diye. '.repeat(12)}\n\n` + (i % 5 ? Array.from({ length: 5 }, (_, k) => `- [${(i + k) % 3 ? ' ' : 'x'}] ${k % 2 ? '10:00 - 11:00 ' : ''}Görev ${i}-${k} [[Not ${k}|bağlantı]] #iş${k < 3 ? ` ⏫ 📅 ${g(((i * 7 + k * 31) % 200) - 60)}` : ''}`).join('\n') : ''), f = await v.create(`K${i % 50}/n${i}.md`, m); f.stat.mtime = Date.now() - i * 6e4; ob.set(f.path, coz(m)); }
			for (let i = 0; i < 30; i++) { const f = await v.create(`Günlük/${g(-i)}.md`, '## Plan\n- [ ] 09:00 Bugünün işi\n- [ ] İkinci iş\n'); ob.set(f.path, coz(v.d.get(f.path))); }
			mc.getFileCache = (f) => ob.get(f.path) ?? null; let okuma = 0; const c = v.cachedRead.bind(v); v.cachedRead = async (f) => { okuma++; await bekle(1); return c(f); };
			const ac = async (kasa) => { globalThis.VERI = { surum: 2, dil: 'tr', hareketli: false, gorevKasa: kasa, araclar: [], yerlesim: [['is', 'w'], ['kls', 'w']] }; okuma = 0; const e = new P(); globalThis.E = e; await e.onload(); const t = performance.now(); await e.ac(); return [Math.round(performance.now() - t), okuma]; }, kapa = async () => { await O.app.workspace.yaprak.view.onClose(); O.app.workspace.yaprak = null; E.onunload(); };
			/* ilk açılış resimleri de çözer; karşılaştırma ikinci ve üçüncüdür */ await ac(false); await bekle(800); await kapa(); const kapali = await ac(false); await bekle(800); await kapa();
			let uzun = [], acik; const gz = new PerformanceObserver((l) => uzun.push(...l.getEntries().map((x) => Math.round(x.duration)))); acik = await ac(true); await bekle(300); const t0 = performance.now(); gz.observe({ entryTypes: ['longtask'] }); uzun = [];
			while (E.dizin.durum().bekleyen || E.dizin.durum().not < 4000) await bekle(20); const dizin = Math.round(performance.now() - t0); await bekle(400); const engel = [...uzun], okunan = okuma, d = E.dizin.durum();
			const y = O.app.workspace.yaprak.view, olc = (n, f) => { const t = performance.now(); for (let i = 0; i < n; i++) f(); return Math.round((performance.now() - t) / n * 10) / 10; };
			const kur = olc(10, () => y.kopru.islerKur()), ciz = olc(10, () => y.yenile()), f = v.getFileByPath('K1/n1.md'), m = v.d.get(f.path).replace('Görev 1-0', 'Yeni ad'); okuma = 0;
			v.d.set(f.path, m); ob.set(f.path, coz(m)); const tek = olc(1, () => mc.trigger('changed', f, m, ob.get(f.path))), tekOku = okuma; await bekle(1200); okuma = 0; E.dizin.basla(0); await bekle(1500); const yine = okuma;
			E.ac('plan'); await bekle(300); const say = () => document.querySelectorAll('.ci .rw[data-done],.ci .isn').length, satir = say(), cizim = (f) => { const t = performance.now(); f(); void document.body.offsetHeight; return Math.round(performance.now() - t); };
			const gecAc = cizim(() => document.querySelector('[data-gch]').click()); await bekle(300); const gecYine = cizim(() => y.yenile()), gecSatir = say() - satir; return { gecAc, gecYine, gecSatir, kapali, acik, dizin, okunan, d, engel, kur, ciz, tek, tekOku, yine, gec: y.kopru.al().gec.length, satir };
		});
		console.log(`    açılış ms, okunan not: görevler kapalı ${o.kapali}, açık ${o.acik}\n    dizin ${o.dizin} ms, ${o.okunan} okuma, ${o.d.is} tarihli görev\n    50 ms'yi geçen işler: ${o.engel.length ? o.engel.join(', ') + ' ms' : 'yok'}\n    liste kurma ${o.kur} ms, çizim ${o.ciz} ms, tek not ${o.tek} ms, geciken ${o.gec}\n    geciken listesini açma ${o.gecAc} ms, açıkken yenileme ${o.gecYine} ms`);
		iyi('açılış aynı notları okur', o.acik[1], o.kapali[1]); iyi('açılış uzamaz', o.acik[0] < o.kapali[0] * 1.5 + 60); iyi('bütün görevli notlar dizinde', [o.d.is, o.d.bekleyen], [12000, 0]);
		iyi('her not bir kez okunur', o.okunan <= 4029 + 12); iyi('değişmeyen kasa yeniden okunmaz', o.yine, 0); iyi('tek not değişince okuma yok', o.tekOku, 0); iyi('ekran beklemez', Math.max(0, ...o.engel) < 250); iyi('liste kurma', o.kur < 120); iyi('planda satırlar var', o.satir > 5); iyi('uzun liste bir kerede çizilmez', [o.gecSatir, Math.max(o.gecAc, o.gecYine) < 700], [45, true]);
	} catch (e) { hata.push(e.message.split('\n').slice(0, 3).join(' | ')); }
	console.log('hatalar', hata); process.exit(kotu || hata.length ? 1 : 0);
});
