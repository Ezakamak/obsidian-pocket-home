/* Canlı kartların ana ekrandaki yazıları: 320, 360, 375, 390 ve 430 px'te, küçük ve geniş boyda, Türkçe ve İngilizce, kartların başlıca durumlarında.
 * Yazı yazıya, çizgiye ya da afişe binmez, karttan taşmaz, okunmaz biçimde kırpılmaz. Önce: npm run build && node test/tarayici/kur.mjs
 * RESIM=1 her ölçüyü test/cikti/kartlar_*.png olarak yazar. KART=f1 yalnız o kartı, HEPSI=1 bütün bulguları gösterir. */
const EN = [320, 360, 375, 390, 430], KART = (process.env.KART || 'namaz,eczane,yakit,f1,sinema,epic').split(','), PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
/* sayfada çalışır: her kartın görünen yazılarını satır satır, çizimlerini nokta nokta ölçer */
const olc = () => {
	const o = [], gor = (e, k) => { let s = 1; for (let q = e; q && q !== k.parentElement; q = q.parentElement) { const c = getComputedStyle(q); if (c.visibility === 'hidden' || c.display === 'none') return 0; s *= +c.opacity; } return s; };
	for (const w of document.querySelectorAll('.wd')) {
		const kart = w.dataset.k + (w.classList.contains('w') ? ' geniş' : ' küçük'), go = w.querySelector('.go'), R = go.getBoundingClientRect(), L = [], de = (s) => o.push(`${kart}: ${s}`), kes = (s) => s.replace(/\s+/g, ' ').trim().slice(0, 34);
		const g = document.createTreeWalker(go, NodeFilter.SHOW_TEXT);
		for (let n = g.nextNode(); n; n = g.nextNode()) {
			const e = n.parentElement;
			/* afişin altındaki ad afişin parçasıdır, birbirinin arkasında duran afişlerde örtülür */
			if (!n.data.trim() || gor(e, go) < 0.1 || e.matches('.sinema-af>b')) continue;
			const r = document.createRange(); r.selectNodeContents(n);
			let kutu = null; for (let q = e; q !== go; q = q.parentElement) if (getComputedStyle(q).overflowX !== 'visible') { kutu = q.getBoundingClientRect(); /* yalnız ekran okuyucuya */ if (kutu.width < 2 || /* kartın kendi çerçevesi */ kutu.width > R.width - 10) break; const c = getComputedStyle(q), x = [q.scrollWidth - q.clientWidth, q.scrollHeight - q.clientHeight];
				/* üç noktayla kısalan yazının yarısı ya da 100 px'i okunur; üç noktasız kesilen yazı olmaz */
				if (x[0] > 1 && (c.textOverflow !== 'ellipsis' || q.clientWidth < Math.min(100, q.scrollWidth * 0.5))) de(`kırpık (${q.clientWidth}/${q.scrollWidth} px) "${kes(q.textContent)}"`);
				if (x[1] > 4 && (c.webkitLineClamp === 'none' || q.clientHeight < q.scrollHeight * 0.5)) de(`satırı kesik (${q.clientHeight}/${q.scrollHeight} px) "${kes(q.textContent)}"`);
				break; }
			/* sözcük ortasından bölünmez; heceleme sayılmaz */
			if (r.getClientRects().length > 1 && getComputedStyle(e).hyphens !== 'auto') { let u = null; for (let i = 0; i < n.data.length; i++) { const h = document.createRange(); h.setStart(n, i); h.setEnd(n, i + 1); const b = h.getBoundingClientRect(); if (!b.width) continue; if (u !== null && b.top > u + 4 && /[\p{L}\d]{2}/u.test(n.data.slice(i - 1, i + 1))) { de(`sözcük bölündü "${kes(n.data)}"`); break; } u = b.top; } }
			for (const c of r.getClientRects()) {
				if (kutu && (c.top >= kutu.bottom - 3 || c.bottom <= kutu.top + 3)) continue;
				/* satır kutusunun harfe denk gelen bölümü */
				const k = { a: n.data, n, e, l: c.left, r: kutu ? Math.min(c.right, kutu.right) : c.right, t: c.top + c.height * 0.2, b: c.bottom - c.height * 0.2 };
				if (k.r - k.l < 2) continue;
				if (k.l < R.left + 5 || k.r > R.right - 5 || k.t < R.top + 5 || k.b > R.bottom - 5) de(`kart kenarında "${kes(n.data)}"`);
				L.push(k);
			}
		}
		for (const [i, a] of L.entries()) for (const b of L.slice(i + 1)) { if (a.n === b.n) continue; const x = Math.min(a.r, b.r) - Math.max(a.l, b.l), y = Math.min(a.b, b.b) - Math.max(a.t, b.t); if (x > 1 && y > 1) de(`"${kes(a.a)}" ile "${kes(b.a)}" üst üste (${Math.round(x)}x${Math.round(y)} px)`); }
		/* çizgiler: kalınlığıyla birlikte, kart içinde kalan noktalar */
		const N = [];
		for (const p of go.querySelectorAll('svg :is(path,circle,line,rect)')) {
			if (gor(p, go) < 0.3 || p.closest('.i') || !p.getTotalLength) continue;
			const m = p.getScreenCTM(), u = p.getTotalLength(), c = getComputedStyle(p), dolu = c.fill !== 'none', y = c.stroke === 'none' ? 0 : parseFloat(c.strokeWidth) / 2 * (c.vectorEffect === 'non-scaling-stroke' ? 1 : m.a);
			if (dolu) { const b = p.getBoundingClientRect(); N.push([b.left, b.top, b.right, b.bottom, p]); continue; }
			for (let i = 0; i <= 150; i++) { const q = p.getPointAtLength(u * i / 150).matrixTransform(m); /* namazın eğrisi solda silinerek başlar */ if (p.closest('.wd.w .namaz-yo') && q.x - p.ownerSVGElement.getBoundingClientRect().left < p.ownerSVGElement.getBoundingClientRect().width * 0.12) continue; N.push([q.x - y, q.y - y, q.x + y, q.y + y, p]); }
		}
		for (const p of go.querySelectorAll('.sinema-sk,.sinema-by i,.f1-k i')) if (gor(p, go) > 0.3) { const b = p.getBoundingClientRect(); N.push([b.left, b.top, b.right, b.bottom, p]); }
		for (const a of L) { const x = N.filter((q) => !q[4].contains(a.e) && q[0] < a.r && q[2] > a.l && q[1] < a.b && q[3] > a.t); if (x.length) de(`"${kes(a.a)}" çizimin üstünde (${(x[0][4].closest('svg') ?? x[0][4].closest('[class]')).getAttribute('class')}, ${Math.round(a.r - Math.min(...x.map((q) => q[0])))} px)`); }
	}
	return [...new Set(o)];
};
require('./ortak.cjs')(async ({ ac, iyi }) => {
	const eczane = `(u) => (u.includes('nobetcieczane') && globalThis.UZUN ? globalThis.eczaneSayfa('Adana', ['Yeni Yıldızlıtepe Hastane', 'Cumhuriyet', 'Ada'].map((a) => [a, 'Sahilkent', 'Cumhuriyet Mahallesi Uzunçarşı Caddesi Örnek Apartmanı Altı No:128/B', '', '', '', 19, 33])) : undefined)`;
	/* Formula 1: eklentiyle gelen takvim, 24 yarışın adı ve pisti */
	const takvim = `(u) => (/sportstimes/.test(u) ? { __durum: 503, metin: '' } : undefined)`;
	const hepsi = [];
	await Promise.all(['tr', 'en'].flatMap((dil) => ['w', 's'].map(async (boy) => {
		const secim = { eczane: { il: 1, ilce: 'Sahilkent' }, yakit: { il: 57 }, namaz: { yer: { id: '99001', ad: 'Denemekent', il: 'Ornekil', ilNo: '999', ulke: '2', en: 39, boy: 35, tz: 'Europe/Istanbul' } }, sinema: {} };
		const ek = { dil, boy: 1400, araclar: KART, yerlesim: KART.map((k) => [k, boy]), zaman: '2027-01-20T13:30:00+03:00' };
		let p = await ac({ ...ek, veri: secim, cevap: `(u) => (${eczane})(u) ?? (${takvim})(u)` });
		await p.route(/^https:\/\/cdn/, (r) => r.fulfill({ contentType: 'image/png', body: PNG }));
		const bak = async (ad, enler = EN) => { for (const en of enler) { await p.setViewportSize({ width: en, height: 1400 }); const l = await p.evaluate(olc); hepsi.push(...l.map((s) => [s, `${dil} ${en} ${ad}`])); if (process.env.RESIM) await (await p.$('.gr')).screenshot({ path: `test/cikti/kartlar_${dil}_${en}_${ad.replace(/\W+/g, '_')}_${boy}.png` }); } };
		const an = async (t) => { await p.clock.setSystemTime(new Date(t)); await p.clock.fastForward(20500); await p.ilerlet(1500); await p.clock.fastForward(20500); await p.ilerlet(300); };
		await bak('ocak');
		await p.evaluate(() => { globalThis.UZUN = 1; });
		await an('2027-01-20T19:40:00+03:00'); await bak('gece');
		await an('2027-02-10T16:00:00+03:00'); await bak('uzak ramazan');
		await an('2027-03-11T20:10:00+03:00'); await bak('hafta bayram');
		await an('2027-03-12T18:35:00+03:00'); await bak('oturum');
		await an('2027-03-14T20:10:00+03:00'); await bak('bitti');
		await an('2027-03-14T22:20:00+03:00'); await bak('kürsü');
		for (const t of ['03-17', '04-27', '09-21', '10-26']) { await an(`2027-${t}T00:30:00+03:00`); await bak(t, [320, 360, 390]); }
		await p.close();
		/* hiçbir kaynağa ulaşılamıyor; yer seçilmemiş */
		for (const [ad, veri] of [['bağlantısız', secim], ['seçimsiz', {}]]) { p = await ac({ ...ek, veri, cevap: "() => ({ __durum: 503, metin: '' })" }); await p.ilerlet(6000); await bak(ad, [320, 375]); await p.close(); }
	})));
	const top = new Map(); for (const [s, n] of hepsi) top.set(s, [...(top.get(s) ?? []), n]);
	for (const k of KART) iyi(k, [...top].filter(([s]) => s.startsWith(k + ' ')).slice(0, process.env.HEPSI ? 99 : 6).map(([s, n]) => `${s} [${n.slice(0, 3).join('; ')}${n.length > 3 ? ` +${n.length - 3}` : ''}]`), []);
}, process.env.RESIM ? 200000 : 60000);
