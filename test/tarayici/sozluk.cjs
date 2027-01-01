/* Sözlük. Önce: npm run build && node test/tarayici/kur.mjs ; sonra: node test/tarayici/sozluk.cjs */
const ingl = (l) => l.filter((u) => u.includes('freedictionaryapi.com')).map((u) => decodeURIComponent(new URL(u).pathname.split('/').at(-1)));
const tdk = (l) => l.filter((u) => u.includes('sozluk.gov.tr')).map((u) => { const q = new URL(u); return q.searchParams.get('ara') ?? q.pathname; });
require('./ortak.cjs')(async ({ ac, iyi }) => {
	const KUTU = '[data-fm="@sz"]', sza = (k) => `[data-t2="sza"][data-a2="${k}"]`, hazir = async (p) => { await p.evaluate(() => E.hizmet.kelimeler()); await p.ilerlet(600); }, /* paketteki listenin açılması saate bağlı değildir */ ara = async (p, k) => { await p.yaz(KUTU, k); await p.gonder('[data-form=sozluk]'); await hazir(p); }, baslik = (p) => p.yazi('.sozluk-m'), kay = (p) => p.evaluate(() => document.querySelector('.ci').scrollTop), kutu = (p) => p.evaluate((q) => document.querySelector(q).value, KUTU);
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

	/* ---- İngilizce ---- */
	p = await ac({ araclar: ['sozluk'] }); await p.git('arac:sozluk');
	iyi('Türkçe arayüzde ilk dil Türkçe', [await p.yazi('.sozluk-dl'), await p.yazi('.sozluk-dl [aria-selected=true]')], ['Türkçe İngilizce', 'Türkçe']);
	const gunIstek = (await p.istekler()).length;
	await p.bas('[data-t2=szl][data-a2=en]'); await hazir(p);
	iyi('İngilizce başlangıç: günün kelimesi, istek yok', [(await p.yazi('.sozluk-gn')).startsWith('Günün kelimesi'), await p.var_('.sozluk-gn .sozluk-kr'), (await p.istekler()).length], [true, 1, gunIstek]); iyi('İngilizce başlangıç düzgün', await p.duzgun(), []);
	await ara(p, ' Book '); await hazir(p); y = await p.yazi();
	iyi('İngilizce madde başı', [await baslik(p), await p.yazi('.sozluk-se'), ingl(await p.istekler())], ['book', '/bʊk/', ['book']]);
	iyi('karşılıklar türüyle', (await p.yazi('.sozluk-kk')).startsWith('isim kitap, betik, cilt, albüm fiil yer ayırtmak, rezervasyon yapmak'));
	iyi('tanımlar: tür, etiket, örnek; eskimiş sona', [await p.evaluate(() => [...document.querySelectorAll('.sozluk-l .sozluk-t')].map((e) => e.innerText.trim())), await p.evaluate(() => [...document.querySelectorAll('.sozluk-l li')].map((e) => e.querySelector('div').firstChild.textContent)).then((l) => l.slice(0, 3))], [['isim', 'fiil'], ['Printed pages fixed together along one side.', 'gambling', 'A main part of a long text.']]);
	iyi('örnekte çekimli sözcük öne çıkar', (await p.evaluate(() => [...document.querySelectorAll('.sozluk-l blockquote b')].map((e) => e.textContent))), ['book', 'book', 'booked']);
	iyi('kısa başlar', [await p.var_('.sozluk-l li'), await p.yazi('[data-a2=tanim]')], [5, '3 anlam daha']);
	await p.bas('[data-a2=tanim]'); iyi('açılır, eskimiş en sonda', [await p.var_('.sozluk-l li'), await p.evaluate(() => [...document.querySelectorAll('.sozluk-l ol:first-of-type li')].at(-1).textContent), await p.var_('[data-a2=tanim]')], [8, '6obsolete A document of ownership.', 0]);
	iyi('eş anlamlılar', await p.evaluate(() => [...document.querySelectorAll('.sozluk-tn .ch button')].map((e) => e.textContent)), ['volume', 'tome', 'reserve', 'zzqbook']);
	iyi('kaynak ve bağlantısı', [(await p.yazi('.cn-k')).includes('FreeDictionaryAPI.com, Wiktionary. Hepsi CC BY-SA 4.0.'), await p.evaluate(() => [...document.querySelectorAll('.cn-k a')].map((a) => a.href))], [true, ['https://freedictionaryapi.com/', 'https://en.wiktionary.org/wiki/book']]);
	iyi('İngilizce madde düzgün', await p.duzgun(), []);
	/* karşılıktan TDK maddesine, oradan İngilizcesine, geri */
	await p.bas('[data-t2=szk][data-a2=kitap]'); iyi('karşılık TDK maddesini açar', [await baslik(p), await p.yazi('.sozluk-dl [aria-selected=true]'), await p.yazi('.sozluk-ic')], ['kitap', 'Türkçe', 'İngilizcesi book']);
	iyi('İngilizcesi için istek yok', [ingl(await p.istekler()).length, tdk(await p.istekler()).filter((q) => q !== '/icerik')], [1, ['kitap']]); iyi('kaynak satırı ikisini söyler', /sozluk\.gov\.tr.*WikDict/.test(await p.yazi('.cn-k')));
	await p.bas('.sozluk-ic button'); iyi('İngilizcesi açılır', [await baslik(p), await p.yazi('.sozluk-dl [aria-selected=true]')], ['book', 'İngilizce']);
	await p.bas('[data-tb]'); await p.bas('[data-tb]'); iyi('geri: dil sayfayla döner, istek yok', [await baslik(p), await p.yazi('.sozluk-dl [aria-selected=true]'), ingl(await p.istekler()).length], ['book', 'İngilizce', 1]);
	/* çekimli biçim */
	await ara(p, 'went'); iyi('went → go', [await baslik(p), (await p.yazi('.sozluk-sag')).startsWith('Temel hâli go gitmek 1 anlam daha'), await p.var_('.sozluk-l li')], ['went', true, 0]);
	await p.bas(sza('go')); iyi('temel hâl açılır; söyleyişi ve kural dışı çekimi', [await baslik(p), await p.yazi('.sozluk-se'), await p.yazi('.sozluk-l .sozluk-t'), (await p.yazi('.sozluk-kk')).startsWith('fiil gitmek')], ['go', 'ABD /ɡoʊ/ İngiliz /ɡəʊ/', 'fiil went, gone', true]);
	await ara(p, 'record'); iyi('fiili başka okunuyor', await p.evaluate(() => [...document.querySelectorAll('.sozluk-l .sozluk-t')].map((e) => e.innerText.replace(/\s+/g, ' ').trim())), ['isim', 'fiil /ɹɪˈkɔɹd/ /ɹɪˈkɔːd/']);
	await ara(p, 'turkish'); iyi('büyük harfli başlık kaynağın yazdığı gibi sorulur', [await baslik(p), ingl(await p.istekler()).at(-1), (await p.yazi('.sozluk-l')).includes('The language of Turkey.')], ['Turkish', 'Turkish', true]);
	await ara(p, 'colour'); iyi('başka yazılışından aslına', [(await p.yazi('.sozluk-kk')).includes('renk'), (await p.yazi('.sozluk-sag')).includes('Öbür yazılışı color')], [true, true]);
	/* büyük harf ayrı maddedir; öbür yazılışına geçilir */
	await ara(p, 'Turkey'); iyi('Turkey: kendi maddesi', [await baslik(p), (await p.yazi('.sozluk-kk')), ingl(await p.istekler()).at(-1), (await p.yazi('.sozluk-l')).includes('A country'), (await p.yazi('.sozluk-sag')).includes('Öbür yazılışı turkey hindi')], ['Turkey', 'özel ad Türkiye', 'Turkey', true, true]); iyi('Turkey düzgün', await p.duzgun(), []);
	await p.bas(sza('turkey')); iyi('turkey: öbür maddesi, kayıtları karışmaz', [await baslik(p), (await p.yazi('.sozluk-kk')).startsWith('isim hindi'), ingl(await p.istekler()).at(-1), (await p.yazi('.sozluk-l')).includes('farm bird')], ['turkey', true, 'turkey', true]);
	iyi('geçmişte ikisi ayrı', (await p.ayar()).veri.szs.slice(0, 2).map((q) => q.slice(0, 2)), [['turkey', 'hindi, hindi eti'], ['Turkey', 'Türkiye']]);
	/* listede olmayan: yazıldığı gibi sorulur, yoksa küçük harfle; iPhone'un kıvrık kesme işareti düzelir */
	let n0 = ingl(await p.istekler()).length; await ara(p, 'Zzqville'); iyi('yazıldığı gibi sorulur', [await baslik(p), ingl(await p.istekler()).slice(n0), (await p.yazi('.sozluk-l')).includes('town')], ['Zzqville', ['Zzqville'], true]);
	n0 = ingl(await p.istekler()).length; await ara(p, 'FLUMADIDDLE'); iyi('yoksa küçük harfle', [await baslik(p), ingl(await p.istekler()).slice(n0), (await p.yazi('.sozluk-l')).includes('Something worthless.')], ['flumadiddle', ['FLUMADIDDLE', 'flumadiddle'], true]);
	await ara(p, 'don’t'); iyi('kıvrık kesme işareti; tanınmayan tür yazılmaz', [await baslik(p), ingl(await p.istekler()).at(-1), await p.evaluate(() => [...document.querySelectorAll('.sozluk-l .sozluk-t')].map((e) => e.innerText.trim()))], ["don't", "don't", ['kısaltma', '']]);
	await ara(p, 'run'); iyi('listede olan sözcükte listede olmayan temel hâl yazılmaz', [(await p.yazi('.sozluk-kk')).startsWith('fiil koşmak'), (await p.yazi('.sozluk-sag')).includes('rin '), (await p.yazi('.sozluk-sag')).includes('Temel hâli')], [true, false, false]);
	await ara(p, 'work'); iyi('work: fiil ve isim', /^fiil çalışmak.* isim iş/.test(await p.yazi('.sozluk-kk')));
	/* listede olmayan ama kaynakta olan; HTML metin olarak basılır */
	await ara(p, 'flumadiddle'); iyi('yalnız kaynakta olan', [await p.var_('.sozluk-kk'), (await p.yazi('.sozluk-l')).includes('Something worthless.')], [0, true]);
	await ara(p, 'selfie'); iyi('kaynaktaki HTML yazı olur', [await p.var_('.sozluk-l script,.sozluk-l li b b'), (await p.yazi('.sozluk-l')).includes('<b>A photo</b> of oneself & friends. <script>alert(1)</script> a "selfie"')], [0, true]);
	/* İngilizce kutusuna Türkçe sözcük */
	const n2 = (await p.istekler()).length; await ara(p, 'KİTAP'); iyi('Türkçe sözcük: İngilizcesi, istek yok', [await baslik(p), (await p.yazi('.sozluk-sag')).startsWith('isim book kitap, betik, cilt, albüm'), (await p.istekler()).length], ['kitap', true, n2]); iyi('Türkçe sözcük düzgün', await p.duzgun(), []);
	await p.bas(sza('book')); iyi('İngilizcesine dokunulur', await baslik(p), 'book'); await p.bas('[data-tb]');
	await ara(p, 'son'); iyi('iki dilde de olan sözcük', [(await p.yazi('.sozluk-kk')).startsWith('isim oğul'), (await p.yazi('.sozluk-sag')).includes('Türkçe “son” isim end')], [true, true]);
	n0 = (await p.istekler()).length; for (const [k, v, m] of [['asker', 'asker', 'isim soldier'], ['biber', 'biber', 'isim pepper'], ['dükkan', 'dükkân', 'isim shop'], ['hala', 'hala', 'isim aunt']]) { await ara(p, k); iyi('Türkçe sözcük İngilizce çekim sayılmaz: ' + k, [await baslik(p), (await p.yazi('.sozluk-sag')).startsWith(m), (await p.istekler()).length], [v, true, n0]); }
	iyi('şapkalı eşi gösterilir', (await p.yazi('.sozluk-sag')).includes('Öbür yazılışı hâlâ still')); iyi('iki yazılış düzgün', await p.duzgun(), []);
	/* bulunamadı */
	await ara(p, 'recieve'); iyi('yakın yazılış listeden', [(await p.yazi('.sozluk-sol')).endsWith('Bu kelime sözlükte yok.'), (await p.yazi('.sozluk-yk')).startsWith('Yakın yazılışlar receive almak'), await p.var_('.sozluk-yk .sozluk-r')], [true, true, 5]); iyi('yok düzgün', await p.duzgun(), []);
	await ara(p, 'guzel'); iyi('Türkçe harfsiz Türkçe sözcük', (await p.yazi('.sozluk-yk')).startsWith('Yakın yazılışlar güzel beautiful')); await p.bas(sza('güzel')); iyi('o da açılır', await baslik(p), 'güzel');
	await ara(p, 'zzzxqvkk'); iyi('yakını da yok', [await p.var_('.sozluk-yk'), await p.duzgun()], [0, []]);
	/* dil düğmesi sonuçta */
	await ara(p, 'environment'); await p.bas('[data-t2=szl][data-a2=tr]'); iyi('İngilizceden Türkçeye: karşılığı aranır', [await p.yazi('.sozluk-dl [aria-selected=true]'), tdk(await p.istekler()).at(-1) === 'çevre' || tdk(await p.istekler()).includes('çevre')], ['Türkçe', true]);
	const n3 = tdk(await p.istekler()).length; await ara(p, 'book'); iyi('Türkçede olmayan İngilizce sözcük önerilir', [(await p.yazi('.sozluk-yk')).startsWith('İngilizce book kitap, betik, cilt'), tdk(await p.istekler()).length - n3], [true, 1]); await p.bas('[data-t2=szi]'); iyi('öneri açılır', [await baslik(p), await p.yazi('.sozluk-dl [aria-selected=true]')], ['book', 'İngilizce']);
	/* tekrar kartı, geçmiş */
	await p.bas('[data-t2=szc]'); await p.ilerlet(400); iyi('İngilizce tekrar kartı', [await p.evaluate(() => [...O.app.vault.d.values()].some((s) => s.includes('book :: kitap, betik, cilt; yer ayırtmak, rezervasyon yapmak'))), await p.evaluate(() => document.querySelector('[data-t2=szc]').ariaPressed)], [true, 'true']);
	await ara(p, 'flumadiddle'); await p.bas('[data-t2=szc]'); await p.ilerlet(400); iyi('karşılığı yoksa tanımı', await p.evaluate(() => [...O.app.vault.d.values()].some((s) => s.includes('flumadiddle :: Something worthless.'))));
	await p.bas('[data-t2=szt]'); const gecm = (await p.ayar()).veri; iyi('geçmiş dili hatırlar', [gecm.szs.find((q) => q[0] === 'book'), gecm.szs.find((q) => q[0] === 'kitap' && !q[2]).length, gecm.szs.some((q) => q[0] === 'recieve'), gecm.szs.filter((q) => q[2] === 'en').length <= 12], [['book', 'kitap, betik, cilt', 'en', 'isim'], 2, false, true]);
	iyi('başlangıçta yalnız açık dilin geçmişi', [(await p.yazi('.sozluk-gc')).includes('flumadiddle'), (await p.yazi('.sozluk-gc')).includes('Okumak için')], [true, false]);
	await p.bas('[data-t2=szr]'); iyi('temizle öbür dile dokunmaz', [...new Set((await p.ayar()).veri.szs.map((q) => q[2] ?? 'tr'))], ['tr']);
	const depo2 = await p.depo(); await p.close();

	/* ana ekran kartı ve bağlantısız İngilizce: saklanan madde bütün, yenisi karşılığıyla */
	const KAPALI2 = '(u) => /freedictionaryapi|sozluk.gov/.test(u) ? { __durum: 503, metin: "" } : undefined';
	for (const [z, b] of [['w', 'book isim /bʊk/ kitap, betik, cilt She left the book on the train.'], ['s', 'book isim kitap, betik, cilt']]) {
		p = await ac({ araclar: ['sozluk', 'zar'], yerlesim: [['sozluk', z], ['zar', 's']], veri: { szs: [['book', 'kitap, betik, cilt', 'en', 'isim'], ['pusula', 'Yön bulmaya yarayan araç']] }, depo: depo2, cevap: KAPALI2 });
		iyi('İngilizce kart ' + z, await p.yazi('.wd[data-k=sozluk]'), b); iyi('karttaki liste açılmaz', await p.evaluate(() => E.hizmet.kelimelerVar()), null);
		await p.bas('.wd[data-k=sozluk] .go'); await hazir(p); iyi('karttan İngilizce maddeye', [await baslik(p), await p.yazi('.sozluk-dl [aria-selected=true]'), (await p.yazi('.sozluk-l')).includes('Printed pages'), ingl(await p.istekler())], ['book', 'İngilizce', true, []]);
		if (z === 'w') {
			await p.yaz(KUTU, 'environment'); iyi('bağlantısız: karşılık hemen, tanım beklenir', await p.evaluate(() => { document.querySelector('[data-form=sozluk]').requestSubmit(); return [document.querySelector('.sozluk-kk').innerText.replace(/\s+/g, ' ').startsWith('isim çevre, doğal çevre'), document.querySelectorAll('.sozluk-tn .sozluk-bkl').length]; }), [true, 1]);
			await p.yaz(KUTU, 'yen'); await p.evaluate((q) => document.querySelector(q).focus(), KUTU); await p.ilerlet(3000); iyi('yazarken gelen yanıt kutuyu bozmaz', [await kutu(p), await p.evaluate(() => document.activeElement.dataset.fm)], ['yen', '@sz']);
			await p.evaluate(() => document.activeElement.blur()); await p.ilerlet(21000); iyi('bağlantı gerektiği söylenir', [await p.yazi('.sozluk-tn .cn-hal'), (await p.yazi('.sozluk-kk')).startsWith('isim çevre')], ['İngilizce tanımlar için bağlantı gerekiyor. Yeniden dene', true]); iyi('bağlantısız düzgün', await p.duzgun(), []);
			await ara(p, 'recieve'); await p.ilerlet(3000); iyi('bağlantısız bilinmeyen', [(await p.yazi('.sozluk-sag')).startsWith('Sözlüğe ulaşılamadı. Yeniden dene'), (await p.yazi('.sozluk-yk')).includes('receive almak')], [true, true]);
			await p.bas('[data-tb]'); await p.evaluate(() => { globalThis.CANLI_CEVAP.shift(); }); await p.bas('[data-t2=szy]'); await p.ilerlet(300); iyi('yeniden dene: kaynakta yok', (await p.yazi('.sozluk-tn')), 'Bu kelimenin İngilizce tanımı kaynakta yok.');
			await ara(p, 'children'); await p.bas(sza('child')); iyi('child açılır', await baslik(p), 'child');
		}
		await p.close();
	}
	/* kaynak HTML hata sayfası döner; kaydedilmiş bozuk veri */
	p = await ac({ araclar: ['sozluk'], veri: { szd: 7, szs: [['x', null, 'en', 5], ['y', {}, 'de'], ['<i>z</i>', 'a', 'en', '<b>']] }, depo: { 'pocket-home:sozluk/en': '{"b":1,"z":1,"d":[null,3,["book"]]}' }, cevap: '(u) => u.includes("freedictionaryapi") ? "<html>Error</html>" : undefined' });
	iyi('bozuk kayıtla İngilizce kart', await p.yazi('.wd[data-k=sozluk]'), 'x'); await p.git('arac:sozluk'); await hazir(p); iyi('bozuk kayıtla İngilizce başlangıç', [await p.yazi('.sozluk-gc'), await p.var_('.sozluk-gc i')], ['Son aradıkların Temizle x <i>z</i> a', 0]);
	await ara(p, 'book'); await p.ilerlet(3000); iyi('hata sayfası: karşılık durur', [(await p.yazi('.sozluk-kk')).startsWith('isim kitap'), (await p.yazi('.sozluk-tn')).startsWith('İngilizce tanımlar için')], [true, true]); await p.close();
	for (const [ad, k, dil, d] of [['İngilizce', 'set', 'en', '[["set",{},1],["run",{"m":"run","bolum":[{}]},1]]'], ['Türkçe', 'kitap', undefined, '[["kitap",[{}],1],["su",[{"m":"su","anlamlar":5}],1]]']]) {
		p = await ac({ araclar: ['sozluk'], veri: { szs: [dil ? [k, 'küme', dil, 'isim'] : [k, 'Okumak için']] }, depo: { ['pocket-home:sozluk/' + (dil ?? 'son')]: `{"b":1,"z":1,"d":${d}}` } });
		iyi('yarım kalmış ' + ad + ' kayıt ana ekranı düşürmez', (await p.yazi('.wd[data-k=sozluk]')).startsWith(k)); await p.bas('.wd[data-k=sozluk] .go'); await hazir(p); iyi('yeniden sorulur: ' + ad, [await baslik(p) !== '', (await p.istekler()).some((u) => u.includes(k))], [true, true]); await p.close();
	}
	/* arayüz İngilizceyse ilk dil İngilizce; Türkçe geçmişi olan kullanıcı Türkçede kalır */
	p = await ac({ araclar: ['sozluk'], dil: 'en' }); await p.git('arac:sozluk'); await hazir(p); iyi('İngilizce arayüz İngilizce başlar, TDK’ye gitmez', [await p.yazi('.sozluk-dl [aria-selected=true]'), await p.istekler()], ['English', []]);
	await ara(p, 'record'); iyi('İngilizce arayüzde söyleyiş', [await p.yazi('.sozluk-se'), (await p.yazi('.sozluk-kk')).startsWith('noun kayıt')], ['US /ˈɹɛk.ɚd/ UK /ˈɹɛk.ɔːd/', true]); await p.close();
	p = await ac({ araclar: ['sozluk'], dil: 'en', veri: { szs: [['pusula', 'Yön bulmaya yarayan araç']] } }); await p.git('arac:sozluk'); iyi('Türkçe geçmiş varsa Türkçe', await p.yazi('.sozluk-dl [aria-selected=true]'), 'Turkish'); await p.close();

	/* boylar ve dil */
	for (const [ad, o] of [['320', { en: 320, boy: 568 }], ['yatay', { en: 852, boy: 393 }], ['masa', { en: 1280, boy: 800 }], ['ing', { dil: 'en' }]]) {
		p = await ac({ araclar: ['sozluk', 'zar', 'hesap'], yerlesim: [['sozluk', 's'], ['zar', 's'], ['hesap', 's']], veri: { szs: [['elektroensefalografiyle ilgilenenlerden', 'Uzun bir açıklama cümlesi'], ['pusula', 'Yön bulmaya yarayan araç']] }, ...o }); await p.git('arac:sozluk'); const r = [await p.duzgun()]; await p.resmi(`sz_${ad}_0`);
		for (const k of ['uzun', 'yazmak', 'pusula']) { await ara(p, k); r.push(await p.duzgun()); if (k !== 'yazmak') await p.resmi(`sz_${ad}_${k}`); }
		const r2 = []; await p.bas('[data-t2=szl][data-a2=en]'); await hazir(p); for (const k of ['light', 'record', 'went', 'kitap', 'set', 'recieve']) { await ara(p, k); r2.push(await p.duzgun()); await p.resmi(`sz_${ad}_en_${k}`); } iyi(ad + ' İngilizce düzgün', r2, [[], [], [], [], [], []]); await p.bas('[data-t2=szl][data-a2=tr]'); await ara(p, 'pusula');
		if (ad === 'ing') iyi('İngilizce arayüz', [await p.evaluate(() => { const c = document.querySelector('.ci').cloneNode(true); c.querySelectorAll('[lang=tr]').forEach((e) => { e.querySelectorAll('h4,.sozluk-d').forEach((h) => e.before(h)); e.remove(); }); return /[çğışöüÇĞİŞÖÜ]/.test(c.textContent); }), await p.yazi('.sozluk-t')], [false, 'noun']);
		await p.bas('.orb'); await p.ilerlet(700); r.push(await p.duzgun()); await p.resmi(`sz_${ad}_kart`);
		iyi(ad + ' düzgün', r, [[], [], [], [], []]); await p.close();
	}
}, 95000);
