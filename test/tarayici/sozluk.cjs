/* Sözlük. Önce: npm run build && node test/tarayici/kur.mjs ; sonra: node test/tarayici/sozluk.cjs */
const tdk = (l) => l.filter((u) => u.includes('sozluk.gov.tr')).map((u) => { const q = new URL(u); return q.searchParams.get('ara') ?? q.pathname; });
require('./ortak.cjs')(async ({ ac, iyi }) => {
	const KUTU = '[data-fm="@sz"]', sza = (k) => `[data-t2="sza"][data-a2="${k}"]`, ara = async (p, k) => { await p.yaz(KUTU, k); await p.gonder('[data-form=sozluk]'); }, baslik = (p) => p.yazi('.sozluk-m'), kay = (p) => p.evaluate(() => document.querySelector('.ci').scrollTop), kutu = (p) => p.evaluate((q) => document.querySelector(q).value, KUTU);
	let p = await ac({ araclar: ['sozluk'] });
	iyi('ana ekranda istek yok', tdk(await p.istekler()), []);
	iyi('kart boşken sade', await p.yazi('.wd[data-k=sozluk]'), 'Kelime ara Sözlük');
	await p.git('arac:sozluk');
	iyi('ekran açılınca günün köşesi', tdk(await p.istekler()), ['/icerik']);
	let y = await p.yazi();
	iyi('günün köşesi', ['Bugün TDK’den', 'navigasyon Fr. navigation yön bulma', 'bisiklet biskilet, piskilet', 'uhde ukde'].map((q) => y.includes(q)), [true, true, true, true]);
	iyi('yalnız okunuşu yanlış olan elenir', y.includes('yarın'), false);
	iyi('başlangıç düzgün', await p.duzgun(), []);
	await p.ilerlet(60000); await p.git('arac:sozluk');
	iyi('gün içinde bir istek', tdk(await p.istekler()).length, 1);
	await p.ilerlet(20); await p.bas('.orb'); await p.ilerlet(600);
	iyi('karta günün karşılığı', await p.yazi('.wd[data-k=sozluk]'), 'navigasyon yön bulma Bir taşıtın gideceği yolu belirleme işi.');
	await p.git('arac:sozluk');

	/* madde */
	await ara(p, '  Pusula '); y = await p.yazi();
	iyi('madde başı', [await baslik(p), await p.yazi('.sozluk-bi')], ['pusula -yı', '(pu’sula) İtalyanca bussola']);
	iyi('tür, etiket, örnek, yazar', ['isim 1 denizcilik Üzerinde kuzeyi', 'Sis inince kaptan gözünü pusuladan ayırmadı. Deniz Örnek', '3 mecaz Yol gösteren'].map((q) => y.includes(q)), [true, true, true]);
	iyi('örnekte sözcük öne çıkar', await p.evaluate(() => [...document.querySelectorAll('.sozluk-l blockquote b')].map((e) => e.textContent)), ['pusuladan', 'pusula', 'pusulası']);
	iyi('madde düzgün', await p.duzgun(), []);
	iyi('klavye kapanır', await p.evaluate(() => document.activeElement.tagName), 'BODY');
	await p.bas('[data-t2="szn"][data-a2="1"]');
	iyi('eş yazımlı', [(await p.yazi('.sozluk-l')), await p.var_('[data-t2="szn"][aria-selected=true]')], ['isim eskimiş Hesap özeti', 1]);
	await p.bas('[data-t2="szn"][data-a2="0"]');
	/* gezinme: birleşik söz, gönderme, deyim, geri */
	await p.evaluate(() => { document.querySelector('.ci').scrollTop = 300; }); const yer = await kay(p);
	await p.bas(sza('cep pusulası'));
	iyi('birleşik söz açılır, başa döner', [await baslik(p), await kutu(p), await kay(p)], ['cep pusulası', 'cep pusulası', 0]);
	iyi('tek anlamda numara yok', await p.var_('.sozluk-l li>i'), 0);
	const n = (await p.istekler()).length;
	await p.bas('[data-tb]');
	iyi('geri: önceki sözcük, eski yeri, isteksiz', [await baslik(p), await kay(p), (await p.istekler()).length], ['pusula -yı', yer, n]);
	await p.bas(sza('yönelteç')); iyi('gönderme açılır', await baslik(p), 'yönelteç'); await p.bas('[data-tb]');
	await p.bas(sza('pusulayı şaşırmak')); iyi('deyim açılır', await baslik(p), 'pusulayı şaşırmak'); await p.bas('[data-tb]'); await p.bas('[data-tb]');
	iyi('geri: başlangıç', [await p.var_('.sozluk-m'), await kutu(p), (await p.yazi('.sozluk-gc')).startsWith('Son aradıkların Temizle pusulayı şaşırmak')], [0, '', true]);
	await p.bas('[data-tb]'); iyi('geri: Araçlar', (await p.yazi()).startsWith('Araçlar')); await p.git('arac:sozluk');
	/* kart, saklanan */
	await p.bas(sza('pusula')); await p.bas('[data-t2=szc]'); await p.ilerlet(400);
	iyi('tekrar kartı', [await p.evaluate(() => [...O.app.vault.d.values()].some((s) => s.includes('pusula :: Üzerinde kuzeyi gösteren'))), await p.evaluate(() => document.querySelector('[data-t2=szc]').ariaPressed)], [true, 'true']);
	await p.bas('[data-t2=szt]'); iyi('temizle: başlangıç, imleç kutuda', [await p.var_('.sozluk-m'), await p.evaluate(() => document.activeElement.dataset.fm)], [0, '@sz']);
	iyi('geçmiş küçük ve düz', (await p.ayar()).veri.szs.map((q) => [q[0], q.length]), [['pusula', 2], ['pusulayı şaşırmak', 2], ['yönelteç', 2], ['cep pusulası', 2]]);
	const depo = await p.depo(), veri = (await p.ayar()).veri; await p.close();

	/* yeniden açılış: karttan sözcüğe, bağlantısız */
	const KAPALI = '(u) => u.includes("sozluk.gov.tr") ? { __durum: 503, metin: "" } : undefined';
	p = await ac({ araclar: ['sozluk'], veri, depo, cevap: KAPALI, zaman: '2026-12-31T22:00:00+03:00' });
	iyi('geniş kart', await p.yazi('.wd[data-k=sozluk]'), 'pusula -yı isim, İtalyanca bussola Üzerinde kuzeyi gösteren mıknatıslı iğnesi bulunan, yön bulmaya yarayan araç Sis inince kaptan gözünü pusuladan ayırmadı.');
	await p.bas('.wd[data-k=sozluk] .go'); iyi('karttan sözcüğe', [await baslik(p), tdk(await p.istekler())], ['pusula -yı', []]);
	await ara(p, 'ufuk çizgisi'); await p.ilerlet(3000);
	iyi('bağlantı yok', (await p.yazi()).includes('Sözlüğe ulaşılamadı. Yeniden dene')); iyi('hata düzgün', await p.duzgun(), []);
	await p.evaluate(() => { globalThis.CANLI_CEVAP.shift(); }); await p.bas('[data-t2=szy]'); await p.ilerlet(300); iyi('yeniden dene', (await p.yazi()).includes('Gökle yerin birleşmiş'));
	await p.close();

	/* bulunamadı */
	p = await ac({ araclar: ['sozluk'] }); await p.git('arac:sozluk'); await ara(p, 'kitaplar'); await p.ilerlet(300);
	iyi('yakın yazılış', (await p.yazi()).includes('Bu kelime sözlükte yok. Yakın yazılışlar kitap Okumak için')); iyi('en çok altı istek', tdk(await p.istekler()).length <= 7); iyi('yok düzgün', await p.duzgun(), []);
	iyi('bulunmayan geçmişe girmez', (await p.ayar()).veri.szs ?? [], []);
	await p.bas(sza('kitap')); iyi('yakına geçilir', await baslik(p), 'kitap');
	await ara(p, 'zzzxq'); await p.ilerlet(300); iyi('yakını da yok', (await p.yazi()).includes('yalın hâliyle'));
	/* HTML ve özel karakter */
	await ara(p, 'yer'); await p.ilerlet(300);
	iyi('metin olarak basılır', [(await baslik(p)), await p.evaluate(() => document.querySelectorAll('.sozluk-sag script,.sozluk-sag u').length), (await p.yazi()).includes('<i>yer</i> üstü')], ['<b>yer</b>', 0, true]);
	await ara(p, '   '); iyi('boş arama başlangıca döner', await p.var_('.sozluk-m'), 0);
	await ara(p, 'hala'); iyi('eş yazımlı farklı yazılır', await p.yazi('.sozluk-es'), 'hala I hâlâ II');
	await p.close();

	/* beklerken geri dönülür; yanıt sonra gelince başka sayfayı bozmaz. Yazarken çizilmez */
	p = await ac({ araclar: ['sozluk'], hareket: true }); await p.git('arac:sozluk');
	await p.yaz(KUTU, 'pusula');
	iyi('sözcük yanıtı beklemeden yazılır', await p.evaluate(() => { document.querySelector('[data-form=sozluk]').requestSubmit(); return [document.querySelector('.sozluk-m').textContent, document.querySelectorAll('.sozluk-bkl i').length]; }), ['pusula', 4]);
	await p.ilerlet(120); const say = await p.evaluate(() => document.getAnimations().filter((a) => a.effect.target.closest?.('.ci')).length > 0); iyi('madde süzülerek gelir', say);
	await p.ilerlet(1200); await p.evaluate(() => { document.querySelector('.ci').scrollTop = 200; document.querySelector('.sozluk-m').dataset.iz = 1; }); await p.ilerlet(21000);
	iyi('yenilemede yer korunur', await kay(p), 200);
	await p.evaluate(() => document.querySelector('[data-fm="@sz"]').focus()); await p.yaz(KUTU, 'kit'); await p.evaluate(() => { document.querySelector('.sozluk-m').dataset.iz = 1; }); await p.ilerlet(41000);
	iyi('yazarken kutu değişmez', [await kutu(p), await p.evaluate(() => document.querySelector('.sozluk-m').dataset.iz)], ['kit', '1']);
	await ara(p, 'yazmak'); iyi('uzun madde kısalır', [await p.var_('.sozluk-l li'), await p.var_('.sozluk-r')], [5, 5]);
	await p.bas('[data-t2=szd][data-a2=anlam]'); iyi('açılır', [await p.var_('.sozluk-l li'), await p.evaluate(() => [...document.querySelectorAll('.sozluk-t')].map((e) => e.textContent)), await p.var_('[data-a2=anlam]')], [9, ['fiil', 'zarf'], 0]);
	await p.close();

	/* bozuk saklanan veri, bozuk yanıt */
	p = await ac({ araclar: ['sozluk'], veri: { sz: 'eski', szs: [null, 'x', ['kitap'], [3], ['<b>a</b>', 5]] }, depo: { 'pocket-home:sozluk/son': '{"b":1,"z":1,"d":{"x":1}}', 'pocket-home:sozluk/gun': 'bozuk' }, cevap: '(u) => u.endsWith("/icerik") ? "<html>Bakım</html>" : undefined' });
	iyi('bozuk kayıtla kart', await p.yazi('.wd[data-k=sozluk]'), 'kitap'); await p.git('arac:sozluk');
	iyi('bozuk kayıtla ekran', [(await p.yazi()).includes('Bugün TDK'), await p.var_('.sozluk-gc .sozluk-r'), await kutu(p)], [false, 2, '']); iyi('düzgün', await p.duzgun(), []); await p.close();

	/* boylar ve dil */
	for (const [ad, o] of [['320', { en: 320, boy: 568 }], ['yatay', { en: 852, boy: 393 }], ['masa', { en: 1280, boy: 800 }], ['ing', { dil: 'en' }]]) {
		p = await ac({ araclar: ['sozluk', 'zar', 'hesap'], yerlesim: [['sozluk', 's'], ['zar', 's'], ['hesap', 's']], veri: { szs: [['elektroensefalografiyle ilgilenenlerden', 'Uzun bir açıklama cümlesi'], ['pusula', 'Yön bulmaya yarayan araç']] }, ...o }); await p.git('arac:sozluk'); const r = [await p.duzgun()]; await p.resmi(`sz_${ad}_0`);
		for (const k of ['uzun', 'yazmak', 'pusula']) { await ara(p, k); r.push(await p.duzgun()); if (k !== 'yazmak') await p.resmi(`sz_${ad}_${k}`); }
		if (ad === 'ing') iyi('İngilizce arayüz', [await p.evaluate(() => { const c = document.querySelector('.ci').cloneNode(true); c.querySelectorAll('[lang=tr]').forEach((e) => { e.querySelectorAll('h4,.sozluk-d').forEach((h) => e.before(h)); e.remove(); }); return /[çğışöüÇĞİŞÖÜ]/.test(c.textContent); }), await p.yazi('.sozluk-t')], [false, 'noun']);
		await p.bas('.orb'); await p.ilerlet(700); r.push(await p.duzgun()); await p.resmi(`sz_${ad}_kart`);
		iyi(ad + ' düzgün', r, [[], [], [], [], []]); await p.close();
	}
}, 56000);
