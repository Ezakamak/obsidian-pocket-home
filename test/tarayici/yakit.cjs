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
	const d = (await p.ayar()).veri.yakit, gec = (q) => q.depo().then((o) => JSON.parse(o['pocket-home:yakit/@gecmis'] ?? '{}').d ?? {}), h = await gec(p);
	iyi('ayarda yalnız seçimler', d, { il: 57, mk: 'opet', lt: 55 });
	iyi('geçmiş cihazda', [Object.keys(h.tr ?? {}).length, h.gc?.[57].length, Object.keys(h.sn ?? {}).sort(), JSON.stringify(h).length < 20000], [6, 1, ['b', 'l', 'p'], true]);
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
	const g = (await gec(p)).gc?.[57].map((q) => q[1]); iyi('geçmişe yeni gün', g, ['2026-12-31', '2027-01-01']);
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

	/* kart kendiliğinden ayar dosyasını yazmaz; eski sürümün ayardaki geçmişi cihaza taşınır, sonraki seçimde düşer */
	const T0 = Date.parse('2027-01-20T12:00:00+03:00'), eskiD = { il: 57, mk: 'opet', sn: { p: T0 - 20000 }, tr: { '2027-01-19': [6000, 6100], '2027-01-18': [5900, 6000] }, gc: { 57: [] }, lg: {} };
	p = await ac({ araclar: ['yakit', 'eczane'], yerlesim: [['yakit', 'w']], veri: { yakit: eskiD }, zaman: '2027-01-20T12:00:00+03:00' });
	iyi('eski kayıttaki dakika kuralı sürer', (await son(p)).some((q) => q[0] === '72'), false);
	for (let i = 0; i < 6; i++) { await p.clock.fastForward(62000); await p.ilerlet(1500); }
	iyi('arka planda ayar yazılmaz', [(await son(p)).length > 3, await p.evaluate(() => (globalThis.KAYITLAR ?? []).length)], [true, 0]);
	{ const g = await gec(p); iyi('eski geçmiş taşındı', [g.tr?.['2027-01-18'], g.gc?.[57]?.length], [[5900, 6000], 1]); }
	/* yanıt gelmeden kapanan uygulama: dakika yine sayılır */
	await p.git('arac:yakit'); await p.bas('[data-t2="yakit.lt"][data-a2="5"]'); iyi('sonraki kayıtta eski alanlar düşer', (await p.ayar()).veri.yakit, { il: 57, mk: 'opet', lt: 55 });
	await p.bas('[data-tb]'); await p.bas('[data-t2=ared]'); await p.bas('[data-ins=yakit]'); await p.ilerlet(3000);
	iyi('kaldırılınca geçmiş silinir', Object.keys(await p.depo()).filter((k) => k.includes('yakit')), []);
	await p.close();
	p = await ac({ araclar: ['yakit'], veri: { yakit: { il: 57 } }, zaman: basla, cevap: "(u) => u.includes('lisansws') ? new Promise(() => {}) : undefined" }); await p.ilerlet(2000);
	{ const D = await p.depo(), n = (await p.istekler()).length; await p.close(); p = await ac({ araclar: ['yakit'], veri: { yakit: { il: 57 } }, depo: D, zaman: '2026-12-31T20:10:20+03:00' }); await p.ilerlet(3000);
	iyi('yarıda kapanıp açılınca dakika sürer', [n, (await son(p)).filter((q) => q[0] === '72').length], [1, 0]); await p.ilerlet(62000); iyi('dakika dolunca sorulur', (await son(p)).filter((q) => q[0] === '72').length, 1); }
	await p.close();

	/* yanıt yoldayken ayar değişir (önbellek boşalır), sonra bağlantı olayı gelir: EPDK'ya ulaşmış istek dakika dolmadan yinelenmez */
	p = await ac({ araclar: ['yakit'], veri: { yakit: { il: 57 } }, zaman: basla, cevap: "(u, i) => u.includes('lisansws') && !globalThis.HIZ ? new Promise((ok) => setTimeout(() => ok({ __durum: 200, metin: '' }), 3000)) : undefined" });
	await p.ilerlet(1000); await p.evaluate(() => E.ayarDegisti()); await p.ilerlet(4000);
	for (let i = 0; i < 8; i++) { await p.evaluate(() => { window.dispatchEvent(new Event('online')); }); await p.ilerlet(5000); }
	{ const t = (await p.evaluate(() => IZ)).filter((q) => q[1].includes('Akaryakit')).map((q) => q[0]); iyi('kesilen istek de dakikayı doldurur', t.length, 1); }
	await p.close();

	/* boyutlar, İngilizce, uzun ad */
	const veri = await (async () => { const q = await ac({ araclar: ['yakit'] }); const v = await q.evaluate(() => CANLI_VERI); await q.close(); return v; })();
	/* fiyat kutusunda kırpılma: overflow gizli olduğundan taşma ölçüsü görmez */
	const kirpik = () => p.evaluate(() => [...document.querySelectorAll('.yakit-f,.yakit-a b')].filter((e) => { const r = document.createRange(); r.selectNodeContents(e); const a = r.getBoundingClientRect(), k = e.closest('.yakit-t,.yakit-a'), b = k.getBoundingClientRect(), s = k.matches('.yakit-a') && document.createRange(); if (s) s.selectNodeContents(k.querySelector('small')); return a.right > b.right - (k.matches('.yakit-tek,.yakit-a') ? 0 : 2) + .5 || s && s.getBoundingClientRect().right > a.left; }).map((e) => 'kırpık ' + e.textContent));
	for (const [en, boy, dil, ek, z, il] of [[320, 568, 'tr', 0, 's', 342], [320, 568, 'en', 0, 's', 341], [360, 740, 'tr', 0, 's', 341], [393, 852, 'tr', 0, 's', 342], [393, 852, 'tr', 0, 'w'], [320, 568, 'en', 0, 'w'], [320, 568, 'tr', 70, 'w'], [320, 568, 'tr', 70, 's'], [393, 852, 'en', 70, 's'], [852, 393, 'tr', 70, 'w'], [820, 1180, 'en', 0, 'w'], [1280, 800, 'tr', 70, 'w']]) {
		p = await ac({ en, boy, dil, araclar: ['yakit', 'zar'], yerlesim: [['yakit', z], ['zar', 's']], veri: il ? { yakit: { il } } : veri, cevap: `(globalThis.EPDK_EK = ${ek}, () => undefined)` });
		if (il) await p.ilerlet(1500);
		const o = [...await p.duzgun(), ...await kirpik()];
		if (il) { iyi(`${en} ${dil} yaka okunur`, await p.evaluate(() => { const b = document.querySelector('.wd[data-k=yakit] .yakit-s b'); return [b.scrollWidth <= b.clientWidth, /Avrupa|Anadolu|European|Asian/.test(b.textContent)]; }), [true, true]); await p.resmi(`y_kucuk${en}${dil}`); }
		await p.git('arac:yakit'); await p.ilerlet(1500);
		for (const s of ['b', 'm', 'l']) { await p.bas(`[data-t2="yakit.yk"][data-a2="${s}"]`); if (await p.var_('.yakit-tm')) await p.bas('.yakit-tm'); o.push(...await p.duzgun(), ...await kirpik()); }
		await p.bas('[data-t2="yakit.ayar"]'); o.push(...await p.duzgun());
		iyi(`${en}x${boy} ${dil} ${z} +${ek}`, o, []);
		await p.close();
	}
}, 150000);
