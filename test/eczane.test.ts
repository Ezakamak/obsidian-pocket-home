import { test } from 'node:test';
import assert from 'node:assert/strict';
import { durum, erken, gunEkle, ilAdresi, ilceler, nobetGunu, nobetSonu, nokta, notDuz, oku, okunur, resmi, sira, sokak, tazelik, telDuz, telYaz, trAn, trGun } from '../src/veri/eczane.ts';
import { ILCELER } from '../src/veri/eczane_ilceler.ts';
import { ILLER } from '../src/veri/iller.ts';
import { sade } from '../src/veri/html.ts';

const T = (s: string): number => Date.parse(s + '+03:00'), G = '2026-12-31';
const kart = (o: Record<string, string> = {}): string => { const a: Record<string, string> = { ad: 'Çınar Eczanesi', adres: 'Çınar Mah. Kule Cad. No:8', telefon: '0 (322) 555 01 02', lat: '37.012345678', lon: '35.31', il: 'Adana', ilce: 'Seyhan', semt: '', tarif: '', nobetci: '1', baslangic: '2026-12-31T18:30:00&#x2B;03:00', bitis: '2027-01-01T08:30:00&#x2B;03:00', icap: '0', bilgi: '', ...o }; return `<div class="pharm" role="button" data-pharm-card ${Object.entries(a).map(([k, v]) => `data-eczane-${k}="${v}"`).join(' ')}> <div class="pharm-icon"></div></div>`; };
const sayfa = (...k: string[]): string => `<style>.pharm[data-pharm-card]{user-select:none}</style>${k.join('\n')}<script type="application/ld+json">{"@type":"ItemList","numberOfItems": ${k.length}}</script>`;

test('nöbet günü: sabah 09.00\'da değişir, yılbaşını ve yaz saatini aşar', () => {
	assert.equal(nobetGunu(T('2026-12-31T20:00:00')), '2026-12-31');
	assert.equal(nobetGunu(T('2027-01-01T00:05:00')), '2026-12-31');
	assert.equal(nobetGunu(T('2027-01-01T08:59:00')), '2026-12-31');
	assert.equal(nobetGunu(T('2027-01-01T09:00:00')), '2027-01-01');
	assert.equal(nobetSonu('2026-12-31'), T('2027-01-01T09:00:00'));
	/* Türkiye'de saat değişmez: Avrupa'nın geçiş günlerinde de gece 14 saattir */
	for (const g of ['2027-03-27', '2027-10-30', '2028-02-28']) assert.equal(nobetSonu(g) - trAn(g, 19), 14 * 36e5);
	assert.equal(gunEkle('2028-02-28', 1), '2028-02-29');
	assert.equal(trGun(Date.parse('2026-12-31T21:00:00Z')), '2027-01-01');
	assert.ok(tazelik(T('2027-01-01T09:30:00')) < tazelik(T('2027-01-01T20:00:00')));
});

test('sayfa: alanlar, kaçışlar, tekrar', () => {
	const s = oku(1, G, sayfa(kart(), kart(), kart({ ad: 'A &amp; B Eczanesi', ilce: 'ÇUKUROVA', semt: 'Kule Mahallesi', adres: 'PAZAR CAD.NO:3', tarif: 'Hastane Kar&#x15F;&#x131;s&#x131;', telefon: '', lat: '', lon: '' })))!;
	assert.equal(s.gun, G);
	assert.equal(s.l.length, 2);
	assert.deepEqual(s.l[0], { ad: 'Çınar Eczanesi', ilce: 'Seyhan', adres: 'Çınar Mah. Kule Cad. No:8', bas: T('2026-12-31T18:30:00'), bit: T('2027-01-01T08:30:00'), en: 37.01235, boy: 35.31, tel: '3225550102' });
	assert.deepEqual(s.l[1], { ad: 'A & B Eczanesi', ilce: 'Çukurova', adres: 'Pazar Cad. No:3', bas: s.l[0]!.bas, bit: s.l[0]!.bit, semt: 'Kule', tarif: 'Hastane Karşısı' });
	/* semt adreste geçiyorsa yinelenmez, yalnız numaradan oluşan tarif atılır */
	assert.deepEqual(Object.keys(oku(1, G, sayfa(kart({ semt: 'Çınar', tarif: '0532 000 00 00' })))!.l[0]!).includes('semt'), false);
	assert.equal(oku(1, G, sayfa(kart({ tarif: '0532 000 00 00' })))!.l[0]!.tarif, undefined);
	/* özniteliğin içindeki > kartı bölmez */
	assert.equal(oku(1, G, sayfa(kart({ ad: 'Kule > Pazar Eczanesi' })))!.l[0]!.ad, 'Kule > Pazar Eczanesi');
});

test('sayfa: güvenilmeyen null döner', () => {
	assert.equal(oku(1, G, ''), null);
	assert.equal(oku(1, G, '<html>Bakım çalışması</html>'), null);
	assert.equal(oku(1, G, sayfa()), null);
	/* sayfa üç kayıt var diyor, bir tane okunabildi: biçim değişmiş */
	assert.equal(oku(1, G, sayfa(kart()).replace('"numberOfItems": 1', '"numberOfItems": 3')), null);
	assert.equal(oku(2, G, sayfa(kart())), null, 'başka ilin satırı');
	assert.equal(oku(1, G, sayfa(kart({ nobetci: '0' }))), null, 'nöbetçi olmayan');
	assert.equal(oku(1, G, sayfa(kart({ baslangic: 'yok' }))), null, 'saatsiz satır');
	assert.equal(oku(1, G, sayfa(kart({ adres: '', telefon: '' }))), null, 'ulaşılamayan');
});

test('sayfa: başka gecenin listesi kabul edilmez, süren uzun nöbet kalır', () => {
	const yarin = kart({ ad: 'Yarın Eczanesi', baslangic: '2027-01-01T19:00:00+03:00', bitis: '2027-01-02T08:30:00+03:00' });
	assert.equal(oku(1, G, sayfa(yarin)), null);
	assert.equal(oku(1, '2027-01-01', sayfa(kart())), null);
	assert.deepEqual(oku(1, G, sayfa(kart(), yarin))!.l.map((e) => e.ad), ['Çınar Eczanesi']);
	/* dün 19.00'da başlayıp bu akşam biten çağrı nöbeti yeni listeyle birlikte görünür, tek başına liste sayılmaz */
	const uzun = kart({ ad: 'Uzun Eczanesi', baslangic: '2026-12-31T19:00:00+03:00', bitis: '2027-01-01T19:00:00+03:00', icap: '1' });
	assert.deepEqual(oku(1, '2027-01-01', sayfa(uzun, yarin))!.l.map((e) => [e.ad, e.icap]), [['Uzun Eczanesi', 1], ['Yarın Eczanesi', undefined]]);
	assert.equal(oku(1, '2027-01-01', sayfa(uzun)), null);
});

test('hepsi 19.00-09.00 ise saat bilinmiyor sayılır', () => {
	const v = (ad: string, ek = {}): string => kart({ ad: ad + ' Eczanesi', baslangic: '2026-12-31T19:00:00+03:00', bitis: '2027-01-01T09:00:00+03:00', ...ek });
	assert.equal(oku(1, G, sayfa(v('Bir'), v('İki'), v('Üç')))!.saatsiz, 1);
	assert.equal(oku(1, G, sayfa(v('Bir'), v('İki'), v('Üç', { bitis: '2026-12-31T23:59:00+03:00' })))!.saatsiz, undefined);
	assert.equal(oku(1, G, sayfa(v('Bir')))!.saatsiz, undefined);
});

test('durum ve sıra', () => {
	const e = (ad: string, bas: string, bit: string, ek = {}) => ({ ad, ilce: 'Seyhan', adres: '', bas: T(bas), bit: T(bit), ...ek });
	const gece = e('Gece', '2026-12-31T18:30:00', '2027-01-01T08:30:00'), kisa = e('Ara', '2026-12-31T18:30:00', '2026-12-31T23:59:00'), icap = e('Aranan', '2026-12-31T19:00:00', '2027-01-01T19:00:00', { icap: 1 as const });
	assert.deepEqual(['T12:00:00', 'T20:00:00', 'T23:59:00'].map((s) => durum(kisa, T('2026-12-31' + s))), ['sonra', 'acik', 'bitti']);
	assert.equal(durum(icap, T('2027-01-01T10:00:00')), 'icap');
	assert.deepEqual([gece, kisa].map((x) => erken(x, G)), [false, true]);
	assert.deepEqual(sira([icap, kisa, gece], T('2026-12-31T20:00:00')).map((x) => x.ad), ['Gece', 'Ara', 'Aranan']);
	assert.deepEqual(sira([kisa, icap, gece], T('2027-01-01T00:10:00')).map((x) => x.ad), ['Gece', 'Aranan', 'Ara']);
	const k = new Map([['Gece', 3], ['Ara', 1]]);
	assert.deepEqual(sira([gece, icap, kisa], T('2026-12-31T20:00:00'), (x) => k.get(x.ad) ?? Infinity).map((x) => x.ad), ['Ara', 'Gece', 'Aranan']);
});

test('telefon, konum, yazım', () => {
	assert.deepEqual(['0 (322) 555 01 02', '+90 322 5550102', '0090 322 555 01 02', '3225550102', '5550102', '0322 000 00 00', '444 0 123', ''].map(telDuz), ['3225550102', '3225550102', '3225550102', '3225550102', '', '', '', '']);
	assert.equal(telYaz('3225550102'), '0322 555 01 02');
	assert.deepEqual(nokta('41.02', '29.01'), { en: 41.02, boy: 29.01 });
	assert.deepEqual(nokta('29.01', '41.02'), { en: 41.02, boy: 29.01 }, 'yer değişmiş');
	assert.deepEqual([nokta('0', '0'), nokta('', ''), nokta('51.5', '-0.1')], [null, null, null]);
	assert.deepEqual(['ATATÜRK CADDESI NO:5/A', 'YENİ ÇARŞI SOKAĞI', 'Kule Cad. AVM Yanı', 'PTT KARŞISI'].map(okunur), ['Atatürk Caddesi No:5/A', 'Yeni Çarşı Sokağı', 'Kule Cad. AVM Yanı', 'PTT Karşısı']);
	assert.equal(notDuz("24:00'den sonra: ÇAMDİBİ"), "24:00'den sonra: Çamdibi");
	assert.equal(notDuz("00:00'A KADAR AÇIKTIR!!"), "00:00'a kadar açıktır");
	assert.equal(notDuz('  '), '');
	assert.deepEqual(['Çınar Mah. Kule Cad. No:8', 'Yeni Çınar Mahallesi, Ada Sokak No:3', 'Çınar Mah.', 'Kule Cad. No:8'].map(sokak), ['Kule Cad. No:8', 'Ada Sokak No:3', 'Çınar Mah.', 'Kule Cad. No:8']);
});

test('81 il: ilçeler, adres ve resmî bağlantı', () => {
	assert.equal(ILCELER.length, 81);
	assert.equal(ILCELER.reduce((n, l) => n + l.length, 0), 973);
	for (let i = 1; i <= 81; i++) {
		assert.ok(ilceler(i).length > 2, ILLER[i - 1]);
		assert.equal(new Set(ilceler(i).map(sade)).size, ilceler(i).length, ILLER[i - 1]);
		assert.match(ilAdresi(i), /^https:\/\/nobetcieczane\.org\/[a-z]+$/);
		assert.match(resmi(i), /^https:\/\/[a-z.]+\/?/);
	}
	assert.equal(ilAdresi(63), 'https://nobetcieczane.org/sanliurfa');
	assert.equal(new Set(ILLER.map((_, i) => ilAdresi(i + 1))).size, 81);
	/* odası ilçeyi numarayla açan iki il: her ilçenin numarası olmalı */
	for (const i of [34, 77]) for (const a of ilceler(i)) assert.match(resmi(i, a), /\?ilce=\d+$/, a);
	assert.equal(resmi(34).includes('?'), false);
	assert.equal(resmi(1, 'Kozan'), resmi(1));
});
