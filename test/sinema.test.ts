import { test } from 'node:test';
import eq from 'node:assert/strict';
import * as v from '../src/veri/sinema.ts';
/* Bütün sayfalar uydurmadır; işaretleme kaynağınkiyle aynıdır. */
const kart = (id: number, ad: string, o: { asil?: string; satir?: string; ek?: string; puan?: string; oy?: string; m?: boolean; seans?: string } = {}): string => `<div class="card metadata-card"><img src="https://cdn.sinemalar.com/images/movie/${id}/poster/x-${id}-1_225x336.jpg"><a class="link" href="${o.m === false ? `https://www.sinemalar.com/film/${id}/uydurma` : `https://m.sinemalar.com/mobileweb/movieInfo/${id}`}"><h2>${ad}</h2></a><div class="stat small"><div class="value">${o.puan ?? '7,4'}</div><div>/10 (${o.oy ?? '1.234'} oy)</div></div><div class="card-info dark">${o.asil ?? ad}</div><div class="card-info">\n ${o.satir ?? '04.12.2026 • 2 saat 17 dakika • Örnekya • Komedi, Aile'} </div>${o.ek ?? '<div class="card-info"><b>Vizyon Tarihi:</b> 04 Aralık 2026</div>'}<div class="card-info card-excerpt"><p>Metin 9 saat</p></div>${o.seans ?? ''}</div>`;
const liste = (...k: string[]): string => `<div id="results">${k.join('')}</div>`;
const seans = (saatler: string, nit = ''): string => `<div class="seance" ${nit}><div class="mb-8">2D - Altyazılı</div>${saatler}</div>`, cip = (s: string): string => `<div class="chip"> ${s} </div>`;
const salon = (id: number, ad: string, adres: string, ic: string): string => `<div class="card metadata-card"><a href="https://www.sinemalar.com/sinemasalonu/${id}/x"><h3>${ad}</h3></a><div class="card-info dark">${adres}</div>${ic}</div>`;
const gun = (g: string, ic: string): string => `<div class="seance-day active" data-day="${g}">${ic}</div>`;

test('vizyondakiler: alanlar, iki adres biçimi, tekrar', () => {
	const l = v.vizyonOku(liste(kart(11, 'Deniz &amp; Fener', { asil: 'The Lighthouse' }), kart(12, 'Kum Saati', { m: false, puan: '0', oy: '0' }), kart(11, 'Deniz &amp; Fener')))!;
	eq.deepEqual(l[0], { id: 11, ad: 'Deniz & Fener', asil: 'The Lighthouse', gun: '2026-12-04', sure: 137, tur: ['Komedi', 'Aile'], puan: 7.4, oy: 1234, afis: 'https://cdn.sinemalar.com/images/movie/11/poster/x-11-1' });
	eq.equal(l.length, 2); eq.equal(l[1]!.asil, ''); eq.equal(l[1]!.puan, 0);
	eq.equal(v.afis(l[0]!.afis, 'b'), 'https://cdn.sinemalar.com/images/movie/11/poster/x-11-1_450x672.jpg'); eq.equal(v.afis(''), '');
});
test('vizyondakiler: eksik alan uydurulmaz', () => {
	const [a, b] = v.vizyonOku(liste(kart(1, 'Bir', { satir: '04.12.2026 • Örnekya' }), kart(2, 'İki', { satir: '2 saat', ek: '' })))!;
	eq.deepEqual([a!.sure, a!.tur], [0, []]); eq.deepEqual([b!.gun, b!.sure, b!.eski], ['', 120, undefined]);
});
test('yan sütun son karta karışmaz', () => {
	const h = liste(kart(1, 'Bir').replace(/<img[^>]*>/, '')).replace('</div></div>', '</div>') + '<aside><img src="https://cdn.sinemalar.com/images/movie/1/poster/yan-1_225x336.jpg"></aside>';
	eq.equal(v.vizyonOku(h)![0]!.afis, '');
});
test('yeniden gösterimde ilk vizyon yılı kalır, "yeni" sayılmaz', () => {
	const f = v.vizyonOku(liste(kart(5, 'Eski Film', { satir: '30.12.2016 • 2 saat 8 dakika • Örnekya • Dram', ek: '<div class="card-info"><b>Yeniden Vizyona Girdiği Tarih:</b> 25 Aralık 2026</div>' })))![0]!;
	eq.equal(f.eski, true); eq.equal(f.gun, '2016-12-30'); eq.equal(v.yeni(f.gun, '2026-12-31'), false);
});
test('tanınmayan sayfa boş liste değil hatadır', () => {
	for (const h of ['', '<html>Bakım</html>', '<div id="results"></div>']) eq.equal(v.vizyonOku(h), null);
	eq.equal(v.yakindaOku('<html>', '2026-12-31'), null); eq.equal(v.bugunOku('<html>'), null); eq.equal(v.salonlarOku('<html>'), null); eq.equal(v.seansOku('<html>'), null); eq.equal(v.salonOku('<html>'), null); eq.equal(v.kunyeOku('<html>', 1), null);
});
test('yakında: tarih başlıktan, yıl dönümü, sekiz hafta, yalnız sinema', () => {
	const b = (t: string, ...k: string[]): string => `<section><div class="section-title"><h2>${t}</h2></div>${k.join('')}</section>`;
	const h = `<li value="platforms-results"></li><div id="theatres-results" class="">${b('30 Aralık 2026', kart(1, 'Geçmiş'))}${b('01 Ocak 2027', kart(2, 'Yarın'), kart(3, 'Yarın İki'))}${b('26 Şubat 2027', kart(4, 'Dokuz Hafta'))}${b('2028', kart(5, 'Günsüz'))}</div><div id="platforms-results">${b('02 Ocak 2027', kart(6, 'İnternette'))}</div>`;
	eq.deepEqual(v.yakindaOku(h, '2026-12-31')!.map((f) => [f.id, f.gun]), [[2, '2027-01-01'], [3, '2027-01-01']]);
	eq.deepEqual(v.yakindaOku(h, '2027-06-01'), []);
});
test('şehirde bugün', () => {
	const k = (id: number, s: number): string => `<article class="today-movie-item" data-salon="${s}" data-seans="40"><a href="https://m.sinemalar.com/mobileweb/movieSeances/${id}/999"><h3>Film ${id}</h3></a></article>`;
	eq.deepEqual(v.bugunOku(`<div id="today-movies-list">${k(7, 12)}${k(8, 3)}</div>`)!.map((f) => [f.id, f.salon, f.seans]), [[7, 12, 40], [8, 3, 40]]);
	eq.deepEqual(v.bugunOku('<div id="today-movies-list" class="x"> </div>'), []);
});
test('salon listesi', () => {
	const l = v.salonlarOku('<div id="city-cinemas-list"><div class="city-cinema-item" data-town="Örnekilçe"><a href="https://m.sinemalar.com/mobileweb/theatre/3"><h3>Salon A</h3></a><span>Bugün 4 film</span><span>İlk Seans 10:30</span></div><div class="city-cinema-item" data-town="Diğer"><a href="https://www.sinemalar.com/sinemasalonu/4/b"><h3>Salon B</h3></a></div></div>')!;
	eq.deepEqual(l, [{ id: 3, ad: 'Salon A', ilce: 'Örnekilçe', film: 4, ilk: '10:30' }, { id: 4, ad: 'Salon B', ilce: '', film: 0, ilk: '' }]);
	eq.deepEqual(v.salonlarOku('<div id="city-cinemas-list"></div>'), []);
});
test('seanslar: günler, biçim, bilet bağı', () => {
	const bilet = '<a class="btn" href="https://bilet.example/k?a=1&amp;b=2" target="_blank"> <span>21:15</span> <span>Bilet al</span></a>', bozuk = '<a class="btn" href="javascript:alert(1)"> <span>22:00</span></a>';
	const h = '<p>eşleşen bir seans bulunmamaktadır</p>' + gun('2026-12-31', salon(1, 'Salon A', 'Örnek Cad. No:3 Örnekilçe/Örnekil', seans(cip('10:30') + bilet + bozuk, 'data-dimension="3D" data-screen-type="IMAX" data-language="Türkçe Dublaj"') + seans(cip('9:05') + cip('25:00'), 'data-dimension="2D" data-screen-type="Standart" data-language="Altyazılı"')) + salon(2, 'Boş Salon', '', '')) + gun('2027-01-01', salon(1, 'Salon A', '', seans(cip('00:15'))));
	const d = v.seansOku(h, 'Örnekil')!;
	eq.deepEqual(d.gun.map((g) => [g.g, g.l.length]), [['2026-12-31', 1], ['2027-01-01', 1]]);
	eq.deepEqual(d.gun[0]!.l[0]!.grup, [{ bicim: '3D IMAX', dil: 'Türkçe Dublaj', s: [['10:30', ''], ['21:15', 'https://bilet.example/k?a=1&b=2'], ['22:00', '']] }, { bicim: '2D', dil: 'Altyazılı', s: [['09:05', '']] }]);
	eq.deepEqual(d.gun[1]!.l[0]!.grup[0], { bicim: '2D', dil: 'Altyazılı', s: [['00:15', '']] });
});
test('seans yok ile okunamadı ayrı', () => {
	eq.deepEqual(v.seansOku('<p>Uydurma filminin gösterimde olan seansı bulunmuyor.</p>'), { salon: {}, gun: [] });
	eq.equal(v.seansOku('<p>Seçimlerinizle eşleşen bir seans bulunmamaktadır.</p>'), null);
});
test('ilçe yalnız adres il ile bitiyorsa', () => {
	eq.equal(v.ilceBul('Örnek Cad. No:3 Örnekilçe/Örnekil', 'Örnekil'), 'Örnekilçe'); eq.equal(v.ilceBul('Yol 4, ÖRNEKİLÇE – ÖRNEKİL', 'Örnekil Doğu'), 'Örnekilçe');
	for (const a of ['', 'Örnekil', 'Örnek Cad. No:3 Örnekil', 'Uydurma AVM Örnekil', 'Uydurma Cad. Başkaşehir', 'Kat 2 Örnekil']) eq.equal(v.ilceBul(a, 'Örnekil'), '', a);
});
test('salon sayfası', () => {
	const d = v.salonOku(`<a href="tel:1">üst</a><h1> Salon A Sinema Salonu </h1><b>Adres:</b> Örnek Cad.</div><a href="tel:0 (000) 000 00 00">x</a>${gun('2026-12-31', kart(7, 'Kum Saati', { ek: '', seans: seans(cip('12:00')) }))}`)!;
	eq.deepEqual([d.ad, d.adres, d.tel, d.gun.length, d.gun[0]!.l[0]!.film.ad, d.gun[0]!.l[0]!.grup[0]!.s[0]![0]], ['Salon A', 'Örnek Cad.', '0 (000) 000 00 00', 1, 'Kum Saati', '12:00']);
	eq.deepEqual(v.salonOku('<h1>Salon B</h1><p>Bu salona ait seans bilgisi bulunmuyor.</p>')!.gun, []);
});
test('künye', () => {
	const s = (j: object): string => `<script type="application/ld+json">{bozuk</script><script type="application/ld+json">${JSON.stringify(j)}</script>`;
	const k = v.kunyeOku(s({ '@type': 'Movie', name: 'Kum Saati', datePublished: '2027-01-01', duration: 'PT1H44M', aggregateRating: { ratingValue: '5.9', ratingCount: '33' }, genre: ['Dram'], description: 'Kısa &amp; öz.', director: { name: 'Yönetmen Kişi' }, actor: [{ name: 'Oyuncu Bir' }], trailer: {}, image: 'https://cdn.sinemalar.com/images/movie/9/poster/k-9_225x336.jpg' }), 9)!;
	eq.deepEqual(k, { id: 9, ad: 'Kum Saati', gun: '2027-01-01', sure: 104, tur: ['Dram'], puan: 5.9, oy: 33, afis: 'https://cdn.sinemalar.com/images/movie/9/poster/k-9', ozet: 'Kısa & öz.', kesik: false, yonetmen: ['Yönetmen Kişi'], oyuncu: ['Oyuncu Bir'], fragman: true });
	const a = v.kunyeOku(s({ '@type': 'Movie', name: 'Az Bilgi' }), 9)!; eq.deepEqual([a.sure, a.gun, a.ozet, a.fragman, a.oyuncu], [0, '', '', false, []]);
	eq.equal(v.kunyeOku(s({ '@type': 'Organization', name: 'x' }), 9), null);
});
test('özet cümle sonunda ya da kelimede kesilir', () => {
	eq.deepEqual(v.kisalt('Bir cümle.', 50), { t: 'Bir cümle.', kesik: false });
	eq.equal(v.kisalt('Yirmi harflik cümle burada. Devamı da burada sürüp gidiyor.', 40).t, 'Yirmi harflik cümle burada.'); eq.equal(v.kisalt('kelime '.repeat(20), 30).t, 'kelime kelime kelime kelime…');
});
test('saat: yerin diliminde, geceyarısı sonrası ertesi gün, yaz saati, yıl dönümü', () => {
	eq.equal(new Date(v.an('2026-12-31', '21:15', 'Europe/Istanbul')).toISOString(), '2026-12-31T18:15:00.000Z');
	eq.equal(new Date(v.an('2026-12-31', '00:20', 'Europe/Istanbul')).toISOString(), '2026-12-31T21:20:00.000Z');
	eq.equal(new Date(v.an('2027-01-15', '20:00', v.dilim(102))).toISOString(), '2027-01-15T18:00:00.000Z');
	eq.equal(new Date(v.an('2027-07-15', '20:00', v.dilim(102))).toISOString(), '2027-07-15T17:00:00.000Z');
	eq.equal(new Date(v.an('2027-03-28', '10:00', v.dilim(102))).toISOString(), '2027-03-28T07:00:00.000Z');
});
test('sıradaki seans', () => {
	const g: v.Grup[] = [{ bicim: '2D', dil: '', s: [['23:50', ''], ['00:20', '']] }, { bicim: '3D', dil: '', s: [['21:15', '']] }], t = (s: string): number => Date.parse(s);
	eq.equal(v.siradaki(g, '2026-12-31', 'Europe/Istanbul', t('2026-12-31T20:00+03:00'))!.s, '21:15'); eq.equal(v.siradaki(g, '2026-12-31', 'Europe/Istanbul', t('2027-01-01T00:05+03:00'))!.s, '00:20'); eq.equal(v.siradaki(g, '2026-12-31', 'Europe/Istanbul', t('2027-01-01T00:20+03:00')), null);
});
test('puan en az on oyla, yeni yedi gün', () => {
	eq.deepEqual([v.puanVar({ puan: 10, oy: 1 }), v.puanVar({ puan: 7, oy: 10 }), v.puanVar({ puan: 0, oy: 50 })], [false, true, false]);
	eq.deepEqual(['2026-12-25', '2026-12-31', '2027-01-01', '2026-12-24', ''].map((g) => v.yeni(g, '2026-12-31')), [true, true, false, false, false]); eq.equal(v.yeni('2026-12-28', '2027-01-02'), true);
});
test('dolgu süre: üç filmde aynı', () => { const l = [173, 173, 173, 90, 90, 0].map((sure) => ({ sure })); eq.deepEqual([v.dolgu(173, l), v.dolgu(90, l), v.dolgu(120, l)], [true, false, false]); });
test('bölgeler', () => {
	eq.equal(v.BOLGELER.length, 83); eq.equal(new Set(v.BOLGELER.map((b) => b[0])).size, 83); eq.ok(v.BOLGELER.every((b) => b[0] > 0 && b[1].length > 2));
	eq.equal(v.bolgeBul('İstanbul').length, 2); eq.equal(v.bolgeBul('İzmir').length, 1); eq.deepEqual(v.bolgeBul(''), []); eq.deepEqual(v.bolgeBul('Örnekil'), []);
});
test('Bakanlık: ad birebir, yönetmen ya da yıl tutmalı', () => {
	const ara = (...l: object[]): string => JSON.stringify({ success: true, data: { list: l } }), F = (name: string, url: string, categoryName = 'Film'): object => ({ name, url, categoryName });
	eq.deepEqual(v.ktbSec(ara(F('MASAL', 'a'), F('MASAL 2', 'b'), F('MASAL 2', 'c', 'Fragman')), ['Masal 2', '']), ['b']); eq.deepEqual(v.ktbSec(ara(F('HOUR GLASS', 'h')), ['Kum Saati', 'Hour Glass / Sand']), ['h']);
	eq.deepEqual(v.ktbSec(ara(), ['x']), []); eq.equal(v.ktbSec('<html>', ['x']), null);
	const d = (o: object): string => JSON.stringify({ success: true, data: { applicationDetail: { footage: '118', classifications: ['10+', '13A', 'Şiddet veya Korku'], directorName: ['YÖNETMEN KİŞİ'], visionDate: '04 Aralık 2026', detailVideoObjects: [{ videoId: '../kotu', name: 'Fragman' }, { videoId: 'abcdefghij0', name: 'Kamera arkası' }, { videoId: 'abcdefghij1', name: 'Fragman 2' }], ...o } } }), f = { yonetmen: ['Yönetmen Kişi'], gun: '2026-12-04' };
	eq.deepEqual(v.ktbOku(d({}), f), { yas: ['10+', '13A'], uyari: ['Şiddet veya Korku'], sure: 118, video: 'abcdefghij1' });
	eq.equal(v.ktbOku(d({}), { yonetmen: ['Başka Biri'], gun: '2026-12-04' }), null); eq.ok(v.ktbOku(d({ directorName: [] }), f)); eq.equal(v.ktbOku(d({ directorName: [], visionDate: '04 Aralık 1996' }), f), null);
	eq.deepEqual(v.ktbOku(d({ footage: '3', classifications: ['Genel İzleyici Kitlesi'], detailVideoObjects: null }), f), { yas: ['Genel İzleyici Kitlesi'], uyari: [], sure: 0, video: '' }); eq.equal(v.ktbOku('{"success":false}', f), null);
});
