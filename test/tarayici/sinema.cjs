/* Sinema kartı. Önce: npm run build && node test/tarayici/kur.mjs ; sonra: node test/tarayici/sinema.cjs */
const kucuk = (l, ...a) => l.filter((u) => a.some((x) => u.includes(x))).length;
require('./ortak.cjs')(async ({ ac, iyi }) => {
	const V = { sinema: { bolge: 999, ad: 'Yenikent', sev: [4] } }, film = (id) => `[data-t2="sinema.film"][data-a2="${id}"]`, salon = (id) => `[data-t2="sinema.salon"][data-a2="${id}"]`, sek = (s) => `[data-t2="sinema.@"][data-a2="sek,${s}"]`;
	/* eklenmemişken hiç istek yok */
	let p = await ac({ araclar: ['hava'] });
	iyi('eklenmeden istek yok', kucuk(await p.istekler(), 'sinemalar', 'ktb.gov'), 0); await p.close();

	/* geniş kartta filmler sırayla öne gelir */
	const onde = () => p.evaluate(() => { const g = document.querySelector('.wd .sinema-gc'), i = (q) => [...g.querySelectorAll(q)].findIndex((e) => e.classList.contains('sinema-on')); return [i('.sinema-ky'), i('.sinema-kr'), [...g.querySelectorAll('.sinema-sk')].findIndex((e) => e.dataset.s === '0'), g.querySelectorAll('.sinema-ky[aria-hidden="false"]').length]; });
	p = await ac({ araclar: ['sinema'], hareket: true });
	iyi('ilk film önde', await onde(), [0, 0, 0, 1]);
	await p.ilerlet(6600);
	iyi('sıradaki film öne geldi', await onde(), [1, 1, 1, 1]);
	await p.evaluate(() => { document.querySelector('.wd .sinema-gc').isaret = document.querySelector('.wd[data-k=sinema]').isaret = 1; });
	await p.ilerlet(20000);
	iyi('ekran yenilendi, geçiş kesilmedi', [...await p.evaluate(() => [!!document.querySelector('.wd[data-k=sinema]').isaret, !!document.querySelector('.wd .sinema-gc').isaret]), (await onde())[0]], [false, true, 4]);
	await p.git('arac:sinema'); const ara = await onde(); await p.ilerlet(14000);
	iyi('araç açıkken arkada dönmez', await onde(), ara);
	await p.close();
	p = await ac({ araclar: ['sinema'] }); await p.ilerlet(20000);
	iyi('hareket azaltılmışsa durur', await onde(), [0, 0, 0, 1]); await p.close();
	p = await ac({ araclar: ['sinema'], yerlesim: [['sinema', 's']], hareket: true }); await p.ilerlet(6600);
	iyi('küçük kart da ilerler', (await onde()).slice(0, 2), [1, 1]); await p.close();

	/* afiş sunucusuna ulaşılamadan çizilen kart, bağlantı gelince ilk yenilemede afişlerini alır; süren geçişe dokunulmaz */
	for (const z of ['w', 's']) {
		let acik = false; const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
		p = await ac({ araclar: ['sinema'], yerlesim: [['sinema', z]], hareket: true });
		await p.route(/^https:\/\/cdn/, (r) => (acik ? r.fulfill({ contentType: 'image/png', body: PNG }) : r.abort()));
		const resim = () => p.evaluate(() => { const g = document.querySelector('.wd .sinema-gc'), l = [...g.querySelectorAll('img')]; return { dolu: l.filter((e) => e.complete && e.naturalWidth).length, yer: l.map((e) => `${e.parentNode.className} ${[...e.parentNode.children].indexOf(e)}`).join(), ayni: !!g.isaret }; });
		const olsun = async (f) => { for (let i = 0; i < 40 && !f(await resim()); i++) await new Promise((ok) => setTimeout(ok, 50)); return resim(); };
		await p.evaluate(() => { document.querySelector('.wd .sinema-gc').isaret = 1; });
		await p.ilerlet(20000); iyi(z + ' bağlantısız: afiş yok', (await olsun((r) => !r.yer)).yer, '');
		acik = true; await p.ilerlet(20500);
		const son = await olsun((r) => r.dolu > 0 && r.dolu === r.yer.split(',').length), bas = await p.evaluate(() => { const g = document.querySelector('.wd .sinema-gc'); g.removeAttribute('data-sabit'); return g.querySelectorAll('.sinema-kr').length; });
		await p.ilerlet(20500); const ilk = await olsun((r) => r.dolu === bas * 2);
		iyi(z + ' bağlantı gelince afişler yerinde', [son.dolu, son.yer === ilk.yer, son.ayni], [bas * 2, true, true]);
		await p.close();
	}

	/* şehirsiz ilk açılış */
	p = await ac({ araclar: ['sinema'] });
	iyi('kart yalnız film listesi ister', (await p.istekler()).filter((u) => /sinemalar\.com\/mobileweb|ktb/.test(u)), ['https://m.sinemalar.com/mobileweb/playingMovies']);
	iyi('kartta ilk film', (await p.yazi('.wd[data-k="sinema"]')).includes('Deniz Feneri'));
	await p.git('arac:sinema');
	iyi('film ızgarası', await p.var_('.sinema-f') + await p.var_('.sinema-ma'), 10);
	iyi('şehir seçilmeden yer istenmez', kucuk(await p.istekler(), 'theatre', 'movieSeances', 'ktb'), 0);
	iyi('iki oyla 10,0 gösterilmez', (await p.yazi()).includes('10,0'), false);
	iyi('düzgün', await p.duzgun(), []);
	const SEK = await p.evaluate(() => [...document.querySelectorAll('.ci .seg button')].map((b) => [b.dataset.t2, b.dataset.a2]));
	iyi('sekmeler', SEK.map((q) => q[1]), ['sek,vizyon', 'sek,yakinda', 'sek,salon']);
	await p.bas(sek('salon'));
	iyi('salonlarda şehir sorulur', await p.var_('.sinema-il button'), 83);
	await p.yaz('[data-fm="sinema_sehir"]', 'istan');
	iyi('şehir süzülür', await p.evaluate(() => [...document.querySelectorAll('.sinema-il button')].filter((b) => !b.hidden).length), 2);
	iyi('yazarken istek yok', kucuk(await p.istekler(), 'theatre'), 0);
	await p.bas('[data-t2="sinema.sehir"]:not([hidden])');
	iyi('seçilen saklanır', typeof (await p.ayar()).veri.sinema.bolge, 'number');
	iyi('seçince salonlar gelir', await p.var_('.sinema-st'), 7);
	iyi('yalnız salonlar istendi', [kucuk(await p.istekler(), 'theatres/'), kucuk(await p.istekler(), 'ktb')], [1, 0]);
	await p.close();

	/* film: geri dönünce kaydırma yerinde, bilet ve fragman bağları, Bakanlık kaydı */
	p = await ac({ araclar: ['sinema'], veri: V, zaman: '2026-12-31T17:10:00+03:00' }); await p.git('arac:sinema');
	iyi('şehirde altı film', (await p.yazi()).includes('Yenikent, bugün'));
	await p.evaluate(() => { document.querySelector('.ci').scrollTop = 260; });
	await p.bas(film(901));
	iyi('film başa açılır', await p.evaluate(() => document.querySelector('.ci').scrollTop), 0);
	let y = await p.yazi();
	iyi('ad, özgün ad, oy', ['Deniz Feneri', 'The Lighthouse Road', '126 oy', '8,4'].map((q) => y.includes(q)), [true, true, true, true]);
	iyi('yaş sınırı ve Bakanlık süresi', ['10+', '13A', '1 sa 58 dk', '10 yaş ve üzeri', 'Şiddet veya korku'].map((q) => y.includes(q)), [true, true, true, true, true]);
	iyi('fragman bağı', await p.evaluate(() => document.querySelector('.sinema-d.a').href), 'https://www.youtube.com/watch?v=abcdefghij1');
	iyi('sıradaki seans', (await p.yazi('.sinema-sn')).startsWith('18:45 1 sa 34 dk sonra'), true);
	iyi('favori salon önce', (await p.yazi('.sinema-sl')).startsWith('Eski Istasyon'));
	iyi('geçmiş saat bağ değil', await p.evaluate(() => [...document.querySelectorAll('a.sinema-t')].every((a) => parseInt(a.textContent) >= 18 || a.textContent.startsWith('00')) && document.querySelectorAll('a.sinema-t').length > 0));
	iyi('bağlar https ya da tel', await p.evaluate(() => [...document.querySelectorAll('.ci a')].every((a) => /^(https:|tel:)/.test(a.getAttribute('href')))));
	iyi('film düzgün', await p.duzgun(), []);
	await p.bas('[data-a2="ilce,Tepe"]');
	iyi('ilçe süzer', await p.var_('.sinema-sl'), 2);
	await p.bas('[data-a2="gun,2027-01-01"]');
	iyi('yarın: yeni yıl', [await p.var_('.sinema-sl'), (await p.yazi()).includes('erken açıklayan')], [2, true]);
	await p.bas(salon(1));
	iyi('salon sayfası', [(await p.yazi('.sinema-sb h2')), await p.var_('.sinema-sf')], ['Yenikent Meydan', 4]); iyi('salon düzgün', await p.duzgun(), []);
	await p.bas('[data-t2="sinema.sev"]'); iyi('favoriye eklenir', (await p.ayar()).veri.sinema.sev, [1, 4]);
	await p.bas('[data-t2="sinema.geri"]'); iyi('filme döner', await p.yazi('.sinema-hy h2'), 'Deniz Feneri');
	await p.bas('[data-t2="sinema.geri"]'); iyi('listeye, eski yerine döner', await p.evaluate(() => document.querySelector('.ci').scrollTop), 260);
	/* Bakanlıkta kaydı olmayan film: sessiz */
	await p.bas(film(905)); y = await p.yazi();
	iyi('kayıtsız filmde uyarı yok', [y.includes('Yaş sınırı'), await p.var_('.sinema-pr')], [false, 0]); iyi('uzun ad düzgün', await p.duzgun(), []);
	iyi('yalnız film adı gider', await p.evaluate(() => (globalThis.ISTEK ?? []).filter((u) => u.includes('ktb')).every((u) => /\/(home\/search|detail\/index\/[\w-]+)$/.test(u))));
	await p.bas('[data-t2="sinema.geri"]'); await p.bas(sek('yakinda'));
	iyi('yakında: yarın', (await p.yazi('.sinema-yk')).startsWith('Yarın 1 Ocak Cuma')); iyi('internet filmi yok', (await p.yazi()).includes('Yalniz Internette'), false); iyi('yakında düzgün', await p.duzgun(), []);
	await p.bas(sek('salon')); iyi('salonlar', await p.var_('.sinema-st'), 7); iyi('salonlar düzgün', await p.duzgun(), []);
	const n = (await p.istekler()).length; await p.ilerlet(120000); iyi('dururken istek sürmez', (await p.istekler()).length, n);
	const depo = await p.depo(); iyi('sayfa saklanmaz', JSON.stringify(depo).includes('metadata-card'), false);
	await p.close();

	/* gece: bugünkü seanslar bitti, yarın seçili gelir; geceyarısından sonra gün döner */
	p = await ac({ araclar: ['sinema'], veri: V, zaman: '2026-12-31T23:55:00+03:00', dilim: 'America/New_York' }); await p.git('arac:sinema'); await p.bas(film(901));
	iyi('geceyarısı seansı bugünde', (await p.yazi('.sinema-sn')).startsWith('00:20 24 dk sonra'), true);
	await p.close();
	p = await ac({ araclar: ['sinema'], veri: V, zaman: '2027-01-01T00:30:00+03:00' }); await p.git('arac:sinema'); await p.bas(film(901));
	iyi('yeni yılda bugün', (await p.yazi('.sinema-sn')).startsWith('10:30'), true); await p.close();

	/* alınamadı, sonra yeniden denenir */
	p = await ac({ araclar: ['sinema'], veri: V, cevap: `(u) => globalThis.KAPALI !== 0 && u.includes('sinemalar.com/mobileweb') ? { __durum: 503, metin: '' } : undefined` });
	await p.ilerlet(2500); iyi('kart hatayı söyler', (await p.yazi('.wd[data-k="sinema"]')).includes('alınamadı')); await p.git('arac:sinema'); await p.ilerlet(7000);
	iyi('ekran hatayı söyler', (await p.yazi()).includes('Film listesi alınamıyor')); iyi('hata düzgün', await p.duzgun(), []); await p.resmi('sinema_hata');
	await p.evaluate(() => { globalThis.KAPALI = 0; }); await p.bas('.cn-hal button'); await p.ilerlet(1500);
	iyi('yeniden deneyince gelir', await p.var_('.sinema-f') > 5); await p.close();
	/* yalnız şehrin listesi kapalı: bütün filmler, açıkça söylenir */
	p = await ac({ araclar: ['sinema'], veri: V, cevap: `(u) => u.endsWith('/today') ? { __durum: 503, metin: '' } : undefined` }); await p.git('arac:sinema'); await p.ilerlet(3000);
	iyi('şehir listesi gelmezse söylenir', [(await p.yazi()).includes('Yenikent programı şu an alınamıyor'), await p.var_('.sinema-f') > 5], [true, true]); await p.close();
	/* yalnız Bakanlık kapalı: film sayfası tam */
	p = await ac({ araclar: ['sinema'], veri: V, cevap: `(u) => u.includes('ktb.gov.tr') ? { __durum: 500, metin: '' } : undefined` }); await p.git('arac:sinema'); await p.bas(film(901)); await p.ilerlet(3000); y = await p.yazi();
	iyi('Bakanlık kapalıyken sessiz', [y.includes('alınam'), y.includes('Seanslar'), y.includes('1 sa 52 dk')], [false, true, true]); await p.close();
	/* tanınmayan sayfa */
	p = await ac({ araclar: ['sinema'], cevap: `(u) => u.includes('sinemalar.com/mobileweb') ? { __durum: 200, metin: '<html>Bakım</html>' } : undefined` }); await p.git('arac:sinema'); await p.ilerlet(4000);
	iyi('tanınmayan sayfa hatadır', (await p.yazi()).includes('alınamıyor')); await p.close();

	/* boyutlar ve dil */
	for (const [ad, o] of [['320', { en: 320, boy: 568 }], ['yatay', { en: 852, boy: 393 }], ['tablet', { en: 820, boy: 1180 }], ['masa', { en: 1280, boy: 800 }], ['ing', { dil: 'en' }]]) {
		p = await ac({ araclar: ['sinema'], veri: V, zaman: '2026-12-31T12:10:00+03:00', ...o }); await p.git('arac:sinema'); const r = [await p.duzgun()];
		await p.bas(sek('yakinda')); r.push(await p.duzgun()); await p.bas(sek('salon')); r.push(await p.duzgun()); await p.bas(salon(3)); r.push(await p.duzgun()); await p.bas('[data-t2="sinema.geri"]'); await p.bas(sek('vizyon')); await p.bas(film(905)); r.push(await p.duzgun());
		if (ad === 'ing') iyi('İngilizcede Türkçe harf yok', /[çğışöüÇĞİŞÖÜ]/.test(await p.yazi()), false);
		await p.bas('[data-t2="sinema.ayar"]'); r.push(await p.duzgun()); iyi(ad + ' düzgün', r, [[], [], [], [], [], []]); await p.close();
	}
}, 110000);
