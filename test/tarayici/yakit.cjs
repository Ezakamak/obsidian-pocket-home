/* Akaryakıt kartı: il seçimi, istek sırası (servis başına dakikada bir), değişim, gece yarısı, bağlantısız açılış, hata, taşma. */
require('./ortak.cjs')(async ({ ac, iyi }) => {
	const son = (p) => p.evaluate(() => (globalThis.EPDK ?? []).map((q) => q.slice(1))), basla = '2026-12-31T20:10:00+03:00';
	/* il seçilmeden hiçbir istek gitmez */
	let p = await ac({ araclar: ['yakit'], konum: { ad: 'Örnekilçe, Sinop, Türkiye', en: 42, boy: 35 }, zaman: basla });
	iyi('ilk açılış kartı', (await p.yazi('.wd[data-k=yakit]')).includes('İlini seç'));
	await p.git('arac:yakit');
	iyi('ayar ekranı', (await p.yazi()).includes('Hangi ilde yakıt aldığını seç'));
	iyi('82 yer ve hava şehrinden öneri', [await p.var_('.yakit-il button'), await p.yazi('.yakit-oz')], [82, 'Sinop']);
	iyi('seçmeden istek yok', (await son(p)).length, 0);
	await p.yaz('[data-fm=yakit_il]', 'istanbul');
	iyi('süzme', await p.evaluate(() => [...document.querySelectorAll('.yakit-il button')].filter((e) => !e.hidden).map((e) => e.textContent)), ['İstanbul, Anadolu', 'İstanbul, Avrupa']);
	await p.yaz('[data-fm=yakit_il]', 'sinop'); await p.gonder('.ci form');
	iyi('Enter tek ili seçer', (await p.yazi('.cn-y')), 'Sinop');
	await p.ilerlet(1500);
	iyi('ilk istekler: her servise bir', (await son(p)).slice(0, 3), [['72', '57'], ['54', '31/12/2026', '57'], ['71', '31/12/2026']]);
	iyi('dakika dolmadan yeni istek yok', (await son(p)).length, 3);
	const pano = await p.yazi('.yakit-by');
	iyi('üç yakıtın fiyatı', /Benzin \d\d,\d\d.*Motorin \d\d,\d\d.*LPG \d\d,\d\d/.test(pano));
	await p.ilerlet(82000);
	iyi('dün sorulur', (await son(p)).slice(3, 5).map((q) => q.join()).sort(), ['54,30/12/2026,57', '71,30/12/2026']);
	iyi('oklar', [(await p.yazi('.yakit-n')), await p.var_('.yakit-by .yakit-g')], ['Oklar düne göre. Benzin ve motorinde Türkiye ortalaması.', 3]);
	for (let i = 0; i < 6; i++) await p.ilerlet(62000);
	const l = await p.evaluate(() => EPDK);
	iyi('servis başına dakikada en çok bir', ['72', '54', '71'].every((s) => { const t = l.filter((q) => q[1] === s).map((q) => q[0]); return t.every((x, i) => !i || x - t[i - 1] >= 60000); }));
	iyi('haftalık noktalar', l.filter((q) => q[1] === '71').map((q) => q[2]).sort(), ['03/12/2026', '10/12/2026', '17/12/2026', '24/12/2026', '30/12/2026', '31/12/2026'].sort());
	iyi('benzin fiyatı bir kez soruldu', l.filter((q) => q[1] === '72').length, 1);
	iyi('eğri ve üç dönem', [await p.var_('.yakit-e'), await p.var_('.yakit-h .yakit-g')], [1, 3]);
	/* seçimler */
	await p.bas('[data-t2="yakit.marka"][data-a2="opet"]');
	iyi('Opet LPG bildirmiyor', [(await p.yazi('.yakit-n')).startsWith('Opet LPG fiyatı bildirmiyor.'), (await p.yazi('.yakit-by .yakit-yok'))], [true, 'Yok']);
	await p.bas('[data-t2="yakit.yk"][data-a2="l"]');
	iyi('LPG karşılaştırması', (await p.yazi('.ci')).includes('LPG fiyatı, markalara göre'));
	await p.bas('.yakit-tm'); iyi('diğer şirketler açılır', (await p.yazi('.ci')).includes('Ornek Gaz'));
	await p.bas('[data-t2="yakit.yk"][data-a2="m"]'); await p.bas('[data-t2="yakit.lt"][data-a2="5"]');
	iyi('depo 55 litre', (await p.yazi('.yakit-dp')), '55 litre depo tutarı');
	iyi('bozuk ve eski bildirim yok', /Bozuk|Eski/.test(await p.yazi('.ci')), false);
	const d = (await p.ayar()).veri.yakit;
	iyi('kaydedilen', [d.il, d.mk, d.lt, Object.keys(d.tr).length, d.gc[57].length, JSON.stringify(d).length < 20000], [57, 'opet', 55, 6, 1, true]);
	const depo = await p.depo(); await p.close();

	/* ertesi gün, yıl döndü, telefon bağlantısız ve başka saat diliminde */
	p = await ac({ araclar: ['yakit'], veri: { yakit: d }, depo, zaman: '2027-01-01T09:00:00+03:00', dilim: 'America/Los_Angeles', cevap: "(u) => u.includes('lisansws') ? { __durum: 0, metin: '' } : undefined" });
	iyi('bağlantı yokken eldeki fiyat, günüyle', /31 Aralık Benzin \d\d,\d\d/.test(await p.yazi('.wd[data-k=yakit]')));
	await p.git('arac:yakit'); await p.ilerlet(1500);
	iyi('hangi günün fiyatı', (await p.yazi('.yakit-n')).includes('31 Aralık fiyatları.')); iyi('kaynak satırı hatayı söyler', (await p.yazi('.cn-k')).includes('Şu an yenilenemiyor'));
	await p.close();
	/* bağlantı var: yeni gün, dünkü okuma cihazda */
	p = await ac({ araclar: ['yakit'], veri: { yakit: d }, depo, zaman: '2027-01-01T09:00:00+03:00', dilim: 'America/Los_Angeles' });
	await p.git('arac:yakit'); await p.ilerlet(1500);
	iyi('yeni yılda yeni sorgu', (await son(p)).slice(0, 3), [['72', '57'], ['54', '01/01/2027', '57'], ['71', '01/01/2027']]);
	iyi('markanın kendi değişimi', [await p.yazi('.yakit-n'), (await p.yazi('.yakit-by')).includes('Motorin')], ['Opet LPG fiyatı bildirmiyor. Oklar düne göre.', true]);
	const g = await p.evaluate(() => VERI.veri.yakit.gc[57].map((q) => q[1])); iyi('geçmişe yeni gün', g, ['2026-12-31', '2027-01-01']);
	await p.close();

	/* gece yarısını yeni geçti: benzin listesinin günü ilerlememiş, bugünün LPG listesi ve bülteni boş */
	const BOS = "(u, i) => { if (!u.includes('lisansws')) return undefined; if (!i.body.includes('>01/01/2027<')) return undefined; return '<S:Envelope><return>' + (u.includes('LPG') ? '&lt;Results>&lt;Table>&lt;/Table>&lt;/Results>' : '&lt;PetrolPiyasasiEnYuksekHacimliSekizFirmaninAkaryakitFiyatlariResult/>') + '</return></S:Envelope>'; }";
	p = await ac({ araclar: ['yakit'], veri: { yakit: { il: 57 } }, zaman: '2027-01-01T00:04:00+03:00', cevap: BOS });
	await p.git('arac:yakit'); await p.ilerlet(83000);
	iyi('gece yarısı: dünkü LPG günüyle', [(await p.yazi('.yakit-n')).includes('LPG fiyatı 31 Aralık gününden.'), /LPG \d\d,\d\d/.test(await p.yazi('.yakit-by'))], [true, true]);
	iyi('gece yarısı: ortalama yayınlanmadıysa ok yok ya da dünün oku', /undefined|NaN/.test(await p.yazi('.ci')), false);
	await p.close();
	/* açık ekranda gün döner */
	p = await ac({ araclar: ['yakit'], veri: { yakit: d }, depo, zaman: '2026-12-31T23:58:00+03:00' });
	await p.git('arac:yakit'); await p.ilerlet(4 * 60000);
	iyi('gün ekran açıkken döner', (await p.evaluate(() => (globalThis.EPDK ?? []).map((q) => q.slice(1).join()))).filter((q) => q.includes('01/01/2027')).sort(), ['54,01/01/2027,57', '71,01/01/2027']);
	await p.close();

	/* hiç yanıt gelmezse */
	p = await ac({ araclar: ['yakit'], veri: { yakit: { il: 57 } }, cevap: "(u) => u.includes('lisansws') ? { __durum: 500, metin: '' } : undefined", zaman: basla });
	iyi('hata kartı', (await p.yazi('.wd[data-k=yakit]')).includes('Fiyat alınamadı'));
	await p.git('arac:yakit'); await p.ilerlet(1500);
	iyi('hata ekranı', (await p.yazi()).includes('Fiyatlar şu an alınamıyor')); const n = (await p.istekler()).length;
	await p.bas('[data-t2="yakit.yeniden"]'); await p.ilerlet(6000); iyi('dakika dolmadan yeniden sorulmaz', (await p.istekler()).length, n);
	await p.close();

	/* yalnız LPG servisi bozuksa benzin ve motorin görünür */
	p = await ac({ araclar: ['yakit'], veri: { yakit: { il: 57 } }, cevap: "(u) => u.includes('bildirimLPG') ? { __durum: 500, metin: '' } : undefined", zaman: basla });
	iyi('kartta iki yakıt', await p.var_('.wd[data-k=yakit] .yakit-t'), 2);
	await p.git('arac:yakit'); await p.ilerlet(1500); iyi('LPG kutusu hatayı söyler', (await p.yazi('.yakit-by')).includes('LPG Fiyat alınamadı'));
	await p.bas('[data-t2="yakit.yk"][data-a2="l"]'); iyi('LPG sekmesi', (await p.yazi()).includes('LPG fiyatları şu an alınamıyor'));
	await p.resmi('y_lpg'); await p.close();

	/* boyutlar, İngilizce, uzun ad */
	const veri = await (async () => { const q = await ac({ araclar: ['yakit'] }); const v = await q.evaluate(() => CANLI_VERI); await q.close(); return v; })();
	/* fiyat kutusunda kırpılma: overflow gizli olduğundan taşma ölçüsü görmez */
	const kirpik = () => p.evaluate(() => [...document.querySelectorAll('.yakit-f,.yakit-a b')].filter((e) => { const r = document.createRange(); r.selectNodeContents(e); const a = r.getBoundingClientRect(), k = e.closest('.yakit-t,.yakit-a'), b = k.getBoundingClientRect(), s = k.matches('.yakit-a') && document.createRange(); if (s) s.selectNodeContents(k.querySelector('small')); return a.right > b.right - (k.matches('.yakit-tek,.yakit-a') ? 0 : 2) + .5 || s && s.getBoundingClientRect().right > a.left; }).map((e) => 'kırpık ' + e.textContent));
	for (const [en, boy, dil, ek, z] of [[393, 852, 'tr', 0, 'w'], [320, 568, 'en', 0, 'w'], [320, 568, 'tr', 70, 'w'], [320, 568, 'tr', 70, 's'], [393, 852, 'en', 70, 's'], [852, 393, 'tr', 70, 'w'], [820, 1180, 'en', 0, 'w'], [1280, 800, 'tr', 70, 'w']]) {
		p = await ac({ en, boy, dil, araclar: ['yakit', 'zar'], yerlesim: [['yakit', z], ['zar', 's']], veri, cevap: `(globalThis.EPDK_EK = ${ek}, () => undefined)` });
		const o = [...await p.duzgun(), ...await kirpik()];
		await p.git('arac:yakit'); await p.ilerlet(1500);
		for (const s of ['b', 'm', 'l']) { await p.bas(`[data-t2="yakit.yk"][data-a2="${s}"]`); if (await p.var_('.yakit-tm')) await p.bas('.yakit-tm'); o.push(...await p.duzgun(), ...await kirpik()); }
		await p.bas('[data-t2="yakit.ayar"]'); o.push(...await p.duzgun());
		iyi(`${en}x${boy} ${dil} ${z} +${ek}`, o, []);
		await p.close();
	}
}, 150000);
