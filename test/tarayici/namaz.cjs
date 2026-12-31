/* Namaz vakitleri kartının tarayıcı denemesi: yer seçimi, sekmeler, Ramazan, yedekler, pusula. Önce: npm run build && node test/tarayici/kur.mjs */
require('./ortak.cjs')(async ({ ac, iyi }) => {
	const YER = { id: '99001', ad: 'Denemekent', il: 'Ornekil', ilNo: '999', ulke: '2', en: 39, boy: 35, tz: 'Europe/Istanbul' }, V = { namaz: { yer: YER } };
	const bizim = (l) => l.filter((u) => /diyanet|imsakiyem|emushaf|open-meteo/.test(u)), sek = (p, k) => p.bas(`[data-t2="namaz.@sek"][data-a2="${k}"],[data-a2="sek,${k}"]`), KART = '.wd[data-k=namaz]';
	const vakit = (p, g) => p.evaluate((g) => NAMAZ_VAKIT(g), g);

	/* ---- ilk açılış ve yer seçimi ---- */
	let p = await ac({ araclar: ['namaz'], veri: { namaz: {} }, konum: { ad: 'Ornekkent, Ornekistan', en: 1, boy: 1 } });
	iyi('yer seçilmeden kart yol gösterir', await p.yazi(KART), 'Namaz vakitleri Şehrini seç');
	await p.git('arac:namaz');
	iyi('ilk açılış yer seçimidir', /İlçeni seç\. Vakitler Diyanet'ten alınır, konumun gönderilmez\./.test(await p.yazi()));
	iyi('81 il listelenir', await p.var_('[data-t2="namaz.il"]'), 81);
	iyi('havanın şehri yalnız öneridir', /Havadaki şehrin: Ornekkent/.test(await p.yazi()));
	iyi('yer seçilmeden hiçbir şey istenmez', bizim(await p.istekler()).filter((u) => !/forecast/.test(u)), []);
	iyi('yer seçimi düzgün', await p.duzgun(), []);
	await p.bas('[data-t2="namaz.il"]');
	iyi('ilin ilçeleri', await p.yazi('.ci [data-t2="namaz.sec"][data-a2="99001"]'), 'Denemekent');
	iyi('kopya ilçe belli edilir', /Uzak Kasaba Vakitler il merkezinden/.test(await p.yazi()));
	await p.bas('[data-tb]'); iyi('geri: ilçelerden illere', [await p.var_('[data-t2="namaz.il"]'), await p.var_('[data-t2="namaz.sec"]')], [81, 0]); await p.bas('[data-t2="namaz.il"]');
	await p.bas('[data-t2="namaz.sec"][data-a2="99001"]');
	iyi('seçince vakitler açılır', /Denemekent, Adana .*İmsaka kalan/.test(await p.yazi()));
	const kay = (await p.ayar()).veri.namaz.yer;
	iyi('kayıt', [kay.id, kay.ad, kay.tz], ['99001', 'Denemekent', 'Europe/Istanbul']);
	const ist = bizim(await p.istekler()).filter((u) => !/forecast/.test(u));
	iyi('istekler: ilçe listesi ve tek vakit sayfası', ist.map((u) => new URL(u).host), ['ezanvakti.imsakiyem.com', 'namazvakitleri.diyanet.gov.tr']);
	/* yurt dışı ve arama */
	await p.bas('[data-t2="namaz.ayar"]'); await p.yaz('[data-fm=namaz_ara]', 'musterst'); await p.gonder('[data-form="namaz.ara"]');
	iyi('arama ülkeyi yazar', /Musterstadt Musterland, Almanya/.test(await p.yazi()));
	/* Latin olmayan yazıda aramalar birbirinin sonucunu göstermez */
	{ const n = (await p.istekler()).length; for (const q of ['Москва', 'Казань', 'القاهرة']) { await p.yaz('[data-fm=namaz_ara]', q); await p.gonder('[data-form="namaz.ara"]'); await p.ilerlet(800); }
	iyi('Kiril ve Arap yazısı ayrı ayrı sorulur', (await p.istekler()).slice(n).map((u) => new URL(u).searchParams.get('q')), ['Москва', 'Казань', 'القاهرة']); }
	await p.yaz('[data-fm=namaz_ara]', 'yokyer'); await p.gonder('[data-form="namaz.ara"]');
	iyi('bulunamayan yer', /Bu adla yer bulunamadı/.test(await p.yazi()));
	await p.yaz('[data-fm=namaz_ara]', 'alman'); await p.gonder('[data-form="namaz.ara"]');
	await p.bas('[data-t2="namaz.ulke"][data-a2="13"]'); await p.bas('[data-t2="namaz.il"]');
	iyi('ülke, eyalet, ilçe', /Bütün yerler \/ Almanya \/ Musterland/.test(await p.yazi()));
	await p.bas('[data-t2="namaz.sec"][data-a2="99101"]');
	iyi('başka saat dilimi: oradaki saat yazar', /Orada saat 18:1\d/.test(await p.yazi()), true);
	await p.close();

	/* ---- sekmeler ---- */
	p = await ac({ araclar: ['namaz'], veri: V, zaman: '2027-01-20T16:00:00+03:00' });
	const v = await vakit(p, '2027-01-20');
	iyi('kart: sıradaki vakit ve altı saat', [/Akşama kalan 1 sa \d+ dk/.test(await p.yazi(KART)), v.every((s) => true) && (await p.yazi(KART + ' .namaz-s')).includes(v[4]), await p.yazi(KART + ' .namaz-on small')], [true, true, 'İkindi']);
	await p.git('arac:namaz');
	iyi('bugün', [await p.var_('.namaz-v'), /Hicri 12 Şaban/.test(await p.yazi()), /Berat Kandili 2 gün sonra/.test(await p.yazi())], [6, true, true]);
	await sek(p, 'ay');
	iyi('aylık çizelge: 20 Ocaktan ay sonuna', [await p.var_('.namaz-tr:not(.namaz-tb1)'), await p.yazi('.namaz-tr.namaz-on span b')], [31, '20']);
	const kayma = () => p.evaluate(() => document.querySelector('.ci').scrollTop);
	iyi('bugüne iner', (await kayma()) > 100);
	await p.evaluate(() => { document.querySelector('.ci').scrollTop = 40; }); await p.ilerlet(21000);
	iyi('yalnız bir kez iner', await kayma(), 40);
	await p.bas('[data-t2="namaz.ay"][aria-label="Sonraki ay"]');
	iyi('sonraki ay', [/Şubat 2027/.test(await p.yazi()), await p.var_('.namaz-tr:not(.namaz-tb1)')], [true, 28]);
	await p.bas('[data-t2="namaz.ims"][data-a2="1"]');
	iyi('imsakiye', [/Ramazan 1448 8 Şub - 8 Mar/.test(await p.yazi()), await p.var_('.namaz-tr:not(.namaz-tb1)')], [true, 29]);
	await sek(p, 'dini');
	iyi('sıradaki dini gün', /Berat Kandili 22 Ocak Cuma akşamı 14 Şaban 1448 2 gün/.test(await p.yazi()));
	iyi('liste', /Kadir Gecesi 5 Mart Cuma akşamı 44 gün/.test(await p.yazi()) && /Ramazan Bayramı 9 Mart Salı, 3 gün 48 gün/.test(await p.yazi()));
	await p.bas('[data-t2="namaz.hay"][aria-label="Sonraki ay"]'); await p.bas('[data-t2="namaz.hgun"][data-a2="2027-02-08"]');
	iyi('hicri takvimde gün', /1 Ramazan 1448 8 Şubat 2027 Pazartesi Ramazan başlangıcı/.test(await p.yazi()));
	iyi('takvim düzgün', await p.duzgun(), []);
	await sek(p, 'kible');
	iyi('kıble açısı', [/165° Güney/.test(await p.yazi()), /2\.\d\d\d km/.test(await p.yazi()), /Kıble saati 1[12]:\d\d/.test(await p.yazi())], [true, true, true]);
	/* pusula: izin, dönüş, hizalanma, yön kaybı */
	const olay = (h, d = 5) => p.evaluate(([h, d]) => { for (let i = 0; i < 40; i++) window.dispatchEvent(Object.assign(new Event('deviceorientation'), { webkitCompassHeading: h, webkitCompassAccuracy: d })); }, [h, d]);
	await p.evaluate(() => { globalThis.IZIN = null; DeviceOrientationEvent.requestPermission = () => new Promise((r) => { globalThis.IZIN = r; }); });
	await p.bas('[data-t2="namaz.pusula"]'); await p.ilerlet(6000);
	iyi('izin penceresi beklenir', /Pusula açılıyor/.test(await p.yazi()));
	await p.evaluate(() => IZIN('granted')); await p.ilerlet(300); await olay(90);
	iyi('sağa dön', /6\d° sağa dön/.test(await p.yazi('.namaz-yn')) || await p.yazi('.namaz-yn'));
	await olay(159);
	iyi('kıble yönünde, sapma hesaplı', [await p.yazi('.namaz-yn'), await p.var_('.namaz-dg')], ['Kıble yönündesin', 1]);
	await p.ilerlet(21000); iyi('yeniden çizim yönü bozmaz', await p.yazi('.namaz-yn'), 'Kıble yönündesin');
	await olay(0, -1); await p.ilerlet(300);
	iyi('yön kaybolunca eski yön kalmaz', await p.var_('.namaz-dg'), 0);
	await p.ilerlet(3500); iyi('yön yoksa açıkça söyler', /Bu cihaz yön bilgisi vermiyor/.test(await p.yazi()));
	await p.evaluate(() => { DeviceOrientationEvent.requestPermission = () => Promise.resolve('denied'); }); await p.bas('[data-t2="namaz.pusula"]'); await p.ilerlet(300);
	iyi('izin verilmezse', /yön izni verilmedi/.test(await p.yazi()));
	await p.close();

	/* ---- Ramazan ---- */
	const an = async (zaman, ek = {}) => { const q = await ac({ araclar: ['namaz'], veri: V, zaman, ...ek }); if (ek.cevap) await q.ilerlet(9000); const k = await q.yazi(KART); await q.git('arac:namaz'); const e = await q.yazi(); return [q, k, e]; };
	let k, e, q;
	[q, k, e] = await an('2027-02-10T13:00:00+03:00');
	iyi('Ramazan gündüzü', [/^İftara kalan 5 sa/.test(k), /Ramazan 3\. gün/.test(k), /Ramazan 3\. gün İmsak/.test(e), await q.var_('.namaz-g .namaz-on')], [true, true, true, 3]);
	await sek(q, 'ay'); iyi('Ramazan\'da imsakiye önce', [await q.var_('.namaz-im'), await q.yazi('.namaz-tr.namaz-on span b')], [1, '3']); await q.close();
	[q, k, e] = await an('2027-02-10T23:00:00+03:00'); iyi('Ramazan gecesi', [/^Sahurun bitmesine kalan 7 sa/.test(k), /Ramazan 4\. günün sahuru/.test(e)], [true, true]); await q.close();
	[q, k, e] = await an('2027-02-07T12:00:00+03:00'); iyi('arife gündüzü', [/kalan/.test(k) && !/İftar|Sahur/.test(k), /Yarın Ramazan başlıyor/.test(k)], [true, true]);
	const ak = (await vakit(q, '2027-02-07'))[4]; await q.close();
	[q, k] = await an(`2027-02-07T${ak}:01+03:00`); iyi('ilk sahur akşamla başlar', /^Sahurun bitmesine kalan/.test(k)); await q.close();
	const ak2 = await (async () => { const [x] = await an('2027-03-08T12:00:00+03:00'); const s = (await vakit(x, '2027-03-08'))[4]; await x.close(); return s; })();
	const once = new Date(Date.parse(`2027-03-08T${ak2}:00+03:00`) - 4000).toISOString();
	[q, k, e] = await an(once); iyi('son iftara saniyeler', /İftara kalan 0:00:0\d/.test(e)); await q.ilerlet(25000); e = await q.yazi();
	iyi('son iftardan sonra kendiliğinden döner', [/Yatsıya kalan/.test(e), /Yarın Ramazan Bayramı/.test(e), /Sahur/.test(e)], [true, true, false]); await q.close();
	[q, k, e] = await an('2027-03-10T10:00:00+03:00'); iyi('bayram', [/Ramazan Bayramı, 2\. gün/.test(k), /Öğleye kalan/.test(k)], [true, true]); await q.close();

	/* ---- yılbaşı, çevrimdışı, yedekler ---- */
	[q, k, e] = await an('2026-12-31T23:59:30+03:00'); iyi('yılbaşı gecesi', [/İmsaka kalan 6 sa/.test(k), /yarın/.test(e)], [true, true]); await q.ilerlet(60000);
	iyi('yılı dönünce sürer', [/İmsaka kalan 6:4\d/.test(await q.yazi()), bizim(await q.istekler()).filter((u) => /tr-TR/.test(u)).length], [true, 1]);
	const depo = await q.depo(); await q.close();
	const YOK = '(u) => { if (/diyanet|imsakiyem|emushaf/.test(u)) throw Error("yok"); }';
	[q, k, e] = await an('2027-06-01T12:00:00+03:00', { cevap: YOK, depo }); const y6 = await vakit(q, '2027-06-01');
	iyi('beş ay çevrimdışı: indirilen yıl kullanılır', [k.includes(y6[4]), /Hesaplanan/.test(k + e), /Şu an yenilenemiyor/.test(e)], [true, false, true]); await q.close();
	[q, k, e] = await an('2027-01-05T12:00:00+03:00', { cevap: YOK });
	iyi('hiç veri yoksa hesaplanır ve söylenir', [/Hesaplanan vakit/.test(k), /telefonda hesaplandı, Diyanet verisi değildir/.test(e), /Kaynak: Diyanet/.test(e)], [true, true, false]); await q.close();
	[q, k, e] = await an('2027-01-05T12:00:00+03:00', { cevap: YOK, veri: { namaz: { yer: { ...YER, en: null, boy: null, tz: '' } } } });
	iyi('konum da yoksa uydurulmaz', [/Vakitler alınamadı/.test(k), /Vakitler şu an alınamıyor/.test(e)], [true, true]); await q.close();
	[q, k, e] = await an('2027-01-05T12:00:00+03:00', { cevap: '(u) => { if (/diyanet/.test(u)) return "<html>bakım</html>"; }' });
	iyi('Diyanet yoksa yedek, kaynağı yazar', [/Diyanet İşleri Başkanlığı, İmsakiyem API/.test(e), /Hesaplanan/.test(e)], [true, false]); await q.close();

	/* ---- boylar ve İngilizce ---- */
	for (const [en, boy, dil] of [[320, 568, 'en'], [852, 393, 'tr'], [1280, 800, 'tr']]) {
		q = await ac({ en, boy, dil, araclar: ['namaz'], veri: V, zaman: '2027-02-10T17:00:00+03:00' }); const o = await q.duzgun(); await q.git('arac:namaz');
		for (const s of ['bugun', 'ay', 'dini', 'kible']) { await sek(q, s); o.push(...(await q.duzgun())); }
		await q.bas('[data-t2="namaz.ayar"]'); o.push(...(await q.duzgun())); iyi(`${en}x${boy} ${dil} düzgün`, o, []); await q.close();
	}
	[q, k, e] = await an('2027-02-10T17:00:00+03:00', { dil: 'en' }); iyi('İngilizce', [/^Until iftar 1 h/.test(k), /Ramadan, day 3/.test(e), /[çğışÇĞİŞ]/.test(e.replace(/Türkiye/g, ''))], [true, true, false]); await q.close();
}, 110000);
