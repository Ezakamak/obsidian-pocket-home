/* Formula 1 kartı: sezonun her aşaması, sekmeler, yarış ayrıntısı, hata halleri. Önce: npm run build && node test/tarayici/kur.mjs. RESIM=1 ekran resimlerini test/cikti/f1_*.png olarak yazar. */
require('./ortak.cjs')(async ({ ac, iyi }) => {
	const A = ['f1'], resim = async (p, ad) => { if (process.env.RESIM) await p.resmi('f1_' + ad); }, W = '.wd[data-k=f1]';
	const kart = async (zaman, ek = {}) => { const p = await ac({ zaman, araclar: A, ...ek }); await p.ilerlet(400); return p; };

	/* kart eklenmeden istek yok */
	let p = await ac({ zaman: '2026-12-31T20:10:00+03:00', araclar: [] });
	iyi('eklenmeden istek yok', (await p.istekler()).filter((u) => /f1/.test(u)), []);
	await p.close();

	/* kış arası */
	p = await kart('2026-12-31T20:10:00+03:00');
	iyi('kışın ilk yarışa geri sayım', await p.yazi(W), 'Bahreyn GP 1. yarış · 12-14 Mart 70gün 18sa Antrenman 1 · 12 Mart 14:30');
	iyi('ana ekran yalnız takvimi ister', (await p.istekler()).filter((u) => /f1/.test(u)).map((u) => new URL(u).pathname), ['/sportstimes/f1/main/_db/f1/2027.json']);
	await p.git('arac:f1');
	let y = await p.yazi();
	iyi('afiş ve geri sayım', /Bahreyn GP.*12-14 Mart 2027 70 gün 18 sa 1\d dk \d\d sn Antrenman 1 başlangıcına/.test(y), true);
	iyi('geçen sezonun birincileri yılıyla', /2026 şampiyonları Sürücü Marlowen 437 puan Takım Northwind Racing 736 puan/.test(y), true);
	iyi('kaynak yazıyor', /f1calendar\.com, Jolpica F1/.test(y), true);
	iyi('yarış sekmesi düzgün', await p.duzgun(), []);
	iyi('kaynak bağlantıları dokunulacak boyda', await p.evaluate(() => [...document.querySelectorAll('.cn-k a')].map((e) => e.getBoundingClientRect().height >= 39.5)), [true, true]);
	await p.bas('[data-a2="sek,puan"]');
	y = await p.yazi();
	iyi('puan durumu', /2026 şampiyonu Robin Marlowen Northwind Racing 9 galibiyet 437 puan/.test(y) && /22 ZIE Zielonka/.test(y), true);
	/* tablonun takım listesinde son öge başka; geçerli olan son yarıştaki takımdır */
	iyi('takım son yarıştan', /2 VOS Vossberg Northwind Racing/.test(y), true);
	await p.bas('[data-a2="pn,takim"]');
	iyi('takımlar, küsurat', /3 APE Apex Orbit 3 galibiyet 312,5 -423,5/.test(await p.yazi()), true);
	await p.bas('[data-a2="sek,takvim"]');
	iyi('takvim 2027', [await p.var_('.f1-t'), await p.var_('.f1-t.x'), /Republic of Exampleland and the Islands GP 4-6 Haziran · kesinleşmedi/.test(await p.yazi())], [8, 1, true]);
	await p.bas('[data-a2="yil,2026"]');
	iyi('takvim 2026 ve kazananlar', [await p.var_('.f1-t'), await p.var_('.f1-t .k')], [23, 23]);
	await p.evaluate(() => { document.querySelector('.ci').scrollTop = 600; });
	await p.bas('[data-a2="2026/abu-dhabi-grand-prix"]');
	y = await p.yazi();
	iyi('yarış ayrıntısı', /Abu Dabi GP.*4-6 Aralık 2026/.test(y) && /Brightwater \+3\.217 2/.test(y) && /Yarış dışı/.test(y) && /Start almadı/.test(y) && /\+2 tur/.test(y), true);
	iyi('ayrıntı düzgün', await p.duzgun(), []);
	await p.bas('[data-a2="ot,qualifying"]');
	iyi('sıralama turları', /Q2 sonunda elendi.*Q1 sonunda elendi.*Süre yok/.test(await p.yazi()), true);
	await p.bas('[data-a2="ot,fp1"]'); await p.ilerlet(800);
	y = await p.yazi();
	iyi('antrenman sonucu', /1:32\.274 28 tur/.test(y) && /OpenF1/.test(y) && !/Jolpica/.test(y), true);
	await p.bas('[data-tb]');
	iyi('geri: liste kaldığı yerde', [await p.var_('.f1-t'), await p.evaluate(() => document.querySelector('.ci').scrollTop)], [23, 600]);
	await p.bas('[data-tb]');
	iyi('ikinci geri araçlara', await p.var_('.f1-t'), 0);
	const n = (await p.istekler()).length;
	await p.git('arac:f1'); await p.ilerlet(60000);
	iyi('yeniden açınca yeni istek yok', (await p.istekler()).length, n);
	await p.close();

	/* son yarıştan önce saklanan liste yıl dönünce son sayılmaz: bir kez yenilenir, yenilenemezse şampiyon denmez */
	const PUAN = async (q) => { await q.git('arac:f1'); await q.ilerlet(1500); const z = /2026 şampiyonları|Şampiyona liderleri/.exec(await q.yazi())?.[0]; await q.bas('[data-a2="sek,puan"]'); return [z, /(2026 şampiyonu|Lider, \d+\. yarış sonrası).*? ([\d,]+) puan/.exec(await q.yazi())?.slice(1)]; }, jol = async (q) => (await q.istekler()).filter((u) => /jolpi/.test(u)).length;
	p = await kart('2026-12-05T10:00:00+03:00');
	iyi('son yarıştan önce', await PUAN(p), ['Şampiyona liderleri', ['Lider, 22. yarış sonrası', '418']]);
	await p.bas('[data-a2="sek,takvim"]'); await p.ilerlet(1500);
	iyi('son yarışın kazananı yok', await p.var_('.f1-t .k'), 22);
	const eskiDepo = await p.depo(); await p.close();
	p = await kart('2027-01-02T10:00:00+03:00', { depo: eskiDepo });
	iyi('yıl dönünce puan yenilenir', await PUAN(p), ['2026 şampiyonları', ['2026 şampiyonu', '437']]);
	await p.bas('[data-a2="sek,takvim"]'); await p.bas('[data-a2="yil,2026"]'); await p.ilerlet(1500);
	iyi('yıl dönünce kazananlar yenilenir', await p.var_('.f1-t .k'), 23);
	const kesinDepo = await p.depo(); await p.close();
	p = await kart('2027-01-20T10:00:00+03:00', { depo: kesinDepo });
	iyi('biten sezon yeniden istenmez', [await PUAN(p), await jol(p)], [['2026 şampiyonları', ['2026 şampiyonu', '437']], 0]);
	await p.close();
	p = await kart('2027-01-02T10:00:00+03:00', { depo: eskiDepo, cevap: '(u) => (/jolpi/.test(u) ? { __durum: 503, metin: "" } : undefined)' });
	iyi('yenilenemeyen eski tabloya şampiyon denmez', await PUAN(p), ['Şampiyona liderleri', ['Lider, 22. yarış sonrası', '418']]);
	await p.close();

	/* yarış hafta sonu */
	p = await kart('2027-03-11T20:10:00+03:00');
	iyi('hafta: oturumlar saatleriyle', await p.yazi(W), 'Bahreyn GP 18 sa 19 dk Antrenman 1 başlıyor Cum 14:30 Ant. 1 18:30 Sprint sır. Cmt 15:00 Sprint 19:00 Sıralama Paz 18:00 Yarış');
	await p.close();
	p = await kart('2027-03-12T14:29:50+03:00');
	iyi('son saniyeler', /^Bahreyn GP \d sn Antrenman 1 başlıyor/.test(await p.yazi(W)), true);
	await p.ilerlet(12000);
	iyi('oturum kendiliğinden başlar', /^Bahreyn GP Antrenman 1 Şu an · planlanan bitiş 15:30/.test(await p.yazi(W)), true);
	await p.git('arac:f1');
	iyi('canlıymış gibi yapmaz', /Şu an: Antrenman 1 Planlanan bitiş 15:30\. Canlı sıralama yok/.test(await p.yazi()), true);
	await p.close();
	p = await kart('2027-03-13T19:30:00+03:00');
	await p.git('arac:f1'); await p.bas('[data-a2$="bahrain-grand-prix/sprint"]');
	iyi('biten sprintin sonucu', /Şu an|En hızlı tur.*5 puan/.test(await p.yazi()), true);
	await p.close();
	p = await kart('2027-03-14T20:10:00+03:00');
	iyi('yarış bitti, sonuç bekleniyor', await p.yazi(W), 'Bahreyn GP Yarış bitti Sonuç bekleniyor');
	await p.git('arac:f1'); iyi('puan durumu hâlâ geçen yılın', /2026 şampiyonları/.test(await p.yazi()), true);
	await p.git('ana').catch(() => {});
	await p.close();
	p = await kart('2027-03-14T22:20:00+03:00');
	iyi('kürsü', await p.yazi(W), 'Bahreyn GP Yarış sonucu Kestrelli Bluefin BRI 2 KES 1 MON 3');
	await p.git('arac:f1');
	y = await p.yazi();
	iyi('sonuç ve sıradaki yarış', /Yarış sonucu Bahreyn GP.*Sıradaki yarış Suudi Arabistan GP 19-21 Mart.*Şampiyona liderleri/.test(y), true);
	iyi('sonuç ekranı düzgün', await p.duzgun(), []);
	await p.close();
	p = await kart('2027-03-16T21:00:00+03:00');
	iyi('iki gün sonra sıradaki yarış', /^Suudi Arabistan GP/.test(await p.yazi(W)), true);
	await p.close();

	/* iptal edilen yarış atlanır; sezon biter, 2028 takvimi yok */
	p = await kart('2027-07-20T12:00:00+03:00');
	iyi('iptal atlanır', /^Türkiye GP/.test(await p.yazi(W)), true);
	await p.close();
	p = await kart('2027-12-20T12:00:00+03:00');
	iyi('sezon bitti', await p.yazi(W), 'Formula 1 Sezon bitti');
	await p.git('arac:f1');
	iyi('2028 bekleniyor', /Sezon bitti 2028 takvimi yayımlanınca burada görünür\..*2027 şampiyonları/.test(await p.yazi()), true);
	await p.close();

	/* başka saat dilimi: yılbaşı gecesi ve pistin gününden farklı gün */
	p = await kart('2027-01-01T00:30:00-08:00', { dilim: 'America/Los_Angeles', dil: 'en' });
	iyi('Los Angeles, 1 Ocak', await p.yazi(W), 'Bahrain GP Round 1 · 12-14 March 70days 2hrs Practice 1 · 12 March 03:30');
	await p.close();
	p = await kart('2027-11-18T18:00:00-08:00', { dilim: 'America/Los_Angeles', dil: 'en' });
	await p.git('arac:f1');
	iyi('Las Vegas yerel saatle cumartesi', /Saturday 20 November Race 20:00/.test(await p.yazi()), true);
	await p.close();

	/* bağlantı yok: takvim eklentiyle gelir, puan alınamadı der; yeniden dene çalışır */
	p = await kart('2026-12-31T20:10:00+03:00', { cevap: '(u) => (globalThis.KOPUK !== 0 && /sportstimes|jolpi|openf1/.test(u) ? { __durum: 503, metin: "" } : undefined)' });
	await p.ilerlet(4000);
	iyi('bağlantısız kart', /^Bahreyn GP 1\. yarış/.test(await p.yazi(W)), true);
	await p.git('arac:f1'); await p.bas('[data-a2="sek,puan"]'); await p.ilerlet(4000);
	iyi('bağlantısız puan', /Puan durumu şu an alınamıyor/.test(await p.yazi()), true);
	await p.evaluate(() => { globalThis.KOPUK = 0; }); await p.ilerlet(5000);
	await p.bas('[data-t2="f1.yeniden"]'); await p.ilerlet(1500);
	iyi('yeniden dene', /2026 şampiyonu/.test(await p.yazi()), true);
	await p.close();
	/* haftalar önce biten oturumun sonucu yoksa "henüz" denmez */
	p = await kart('2026-12-31T20:10:00+03:00', { cevap: '(u) => (/openf1/.test(u) ? { __durum: 404, metin: "" } : undefined)' });
	await p.git('arac:f1'); await p.bas('[data-a2="sek,takvim"]'); await p.bas('[data-a2="yil,2026"]'); await p.bas('[data-a2="2026/abu-dhabi-grand-prix"]'); await p.bas('[data-a2="ot,fp1"]'); await p.ilerlet(800);
	iyi('kaynakta olmayan eski sonuç', /Bu oturumun sonucu kaynakta yok/.test(await p.yazi()), true);
	await p.close();
	/* oturum sürerken OpenF1 kapalıdır */
	p = await kart('2026-12-31T20:10:00+03:00', { cevap: '(u) => (/openf1/.test(u) ? { __durum: 401, metin: "" } : /jolpi.*(23|results)/.test(u) ? "<html>" : undefined)' });
	await p.git('arac:f1'); await p.bas('[data-a2="sek,takvim"]'); await p.bas('[data-a2="yil,2026"]'); await p.bas('[data-a2="2026/abu-dhabi-grand-prix"]'); await p.ilerlet(4000);
	iyi('bozuk yanıt', /Sonuç şu an alınamıyor/.test(await p.yazi()), true);
	await p.bas('[data-a2="ot,fp2"]'); await p.ilerlet(4000);
	iyi('OpenF1 kapalı', /Kaynak, oturum sürerken kapalı/.test(await p.yazi()), true);
	await p.close();

	/* gerçek pilot kimlikleriyle: portre, amblem, harfe düşme ve fotoğraf kaynağı. Puanlar uydurmadır. */
	const PILOT = [['antonelli', 'Antonelli', 'ANT', 'mercedes'], ['russell', 'Russell', 'RUS', 'mercedes'], ['norris', 'Norris', 'NOR', 'mclaren'], ['yeni_pilot', 'Yenipilot', 'YEN', 'ferrari'], ['hadjar', 'Hadjar', 'HAD', 'red_bull']];
	const cevap = `(u) => { const m = /(driver|constructor)standings/i.exec(u), P = ${JSON.stringify(PILOT)}; if (!m || !/2026/.test(u)) return; const C = (k) => ({ constructorId: k, name: k }); return { MRData: { StandingsTable: { season: '2026', round: '23', StandingsLists: [{ season: '2026', round: '23', ...(m[1].toLowerCase() === 'driver' ? { DriverStandings: P.map(([driverId, familyName, code, t], i) => ({ position: String(i + 1), points: String(400 - i * 50), wins: String(5 - i), Driver: { driverId, familyName, code, givenName: 'Ad' }, Constructors: [C(t)] })) } : { ConstructorStandings: ['mercedes', 'mclaren', 'ferrari', 'red_bull'].map((t, i) => ({ position: String(i + 1), points: String(700 - i * 90), wins: '1', Constructor: C(t) })) }) }] } } }; }`;
	p = await kart('2026-12-31T20:10:00+03:00', { cevap }); await p.git('arac:f1'); await p.ilerlet(1500); await p.bas('[data-a2="sek,puan"]'); await p.ilerlet(800);
	const yz = () => p.evaluate(() => [...document.querySelectorAll('.f1-q .f1-yz')].map((e) => { const i = e.querySelector('img'); return i ? (i.naturalWidth > 0 ? 'resim' : 'bozuk') : e.textContent; }));
	iyi('portreler, fotoğrafı olmayan harfle', await yz(), ['resim', 'resim', 'YEN', 'resim']);
	iyi('şampiyonun portresi', await p.evaluate(() => document.querySelectorAll('.f1-by img').length), 1); iyi('portreli ekran düzgün', await p.duzgun(), []);
	await p.bas('[data-a2="pn,takim"]'); await p.ilerlet(300); iyi('amblemler, serbest olmayan harfle', await yz(), ['resim', 'SF', 'RBR']); iyi('takımın iki pilotu', await p.evaluate(() => document.querySelectorAll('.f1-by img').length), 2);
	iyi('fotoğraf kaynağı kapalı', /Yu Chu Chin/.test(await p.yazi()), false); await p.bas('.f1-fd'); iyi('fotoğraf kaynağı', /Wikimedia Commons fotoğrafları.*Antonelli: Yu Chu Chin, CC BY-SA 4\.0/.test(await p.yazi()), true); iyi('kaynak düzgün', await p.duzgun(), []);
	await p.close();

	/* ekran boyları */
	for (const [en, boy] of [[320, 568], [820, 1180], [1280, 800], [852, 393]]) {
		p = await kart('2027-06-04T10:10:00+03:00', { en, boy, yerlesim: [['f1', 'w']] }); await resim(p, en + '_ana');
		await p.git('arac:f1'); iyi(en + ' yarış', await p.duzgun(), []); await resim(p, en + '_yaris');
		await p.bas('[data-a2="sek,takvim"]'); iyi(en + ' takvim', await p.duzgun(), []); await resim(p, en + '_takvim');
		await p.bas('[data-a2="2027/bahrain-grand-prix"]'); iyi(en + ' ayrıntı', await p.duzgun(), []); await resim(p, en + '_ayrinti');
		await p.close();
	}
}, 110000);
