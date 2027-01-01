import { test } from 'node:test';
import eq from 'node:assert/strict';
import * as a from '../src/veri/ag.ts';
import { ayarOku } from '../src/ayar.ts';
import './veri/otobus.js';
type Ornek = { izmir(l: unknown[][], simdi?: number): unknown; istanbul(l: unknown[][], simdi?: number): string; istanbulHat(l: string[][]): unknown };
const Y = (globalThis as unknown as { OTO_YANIT: Ornek }).OTO_YANIT, cevap = (u: string): string => { for (const f of (globalThis as unknown as { CANLI_CEVAP: ((u: string) => unknown)[] }).CANLI_CEVAP) { const y = f(u); if (y !== undefined) return typeof y === 'string' ? y : JSON.stringify(y); } throw new Error('yanıt yok: ' + u); };
const S = Date.parse('2027-01-01T09:14:00Z'), dk = (p: a.Pano | undefined): (number | undefined)[] => (p?.araclar ?? []).map((x) => (x.varis - S) / 6e4);
const izmir = (l: unknown[][]): a.Panolar | null => a.izmirOku(JSON.stringify(Y.izmir(l, S)), S), ist = (l: unknown[][]): a.Panolar | null => a.istanbulOku(Y.istanbul(l, S), S);
/* sunucu hatası, boş yanıt, tam sayfa, yarım JSON */
const BOZUK = ['', ' ', 'x', 'null', '[]', '{}', '[null]', '{"Data":null}', '{"Data":{"data":null}}', '{"Data":{"data":{}}}', '{"list":{}}', '{"html":5}', '{"value":"x"}', '{"table":"x"}', '{"table":', '<!DOCTYPE html><html><body><div class="line-list"></div></body></html>', '<html><head><title>Object moved</title></head><body></body></html>', '{"type":"about:blank","title":"Too Many Requests","status":429}'];

test('adresler: yalnız durak numarası gider, harfler kaçışlı', () => {
	eq.equal(a.izmirUrl('10108'), 'https://acikveriwapi.izmir.bel.tr/AcikVeriEshot/Araclar/DuragaYaklasanOtobusler?durakKodu=10108');
	eq.equal(a.izmirDurakUrl('00853'), 'https://acikveriwapi.izmir.bel.tr/AcikVeriEshot/Duraklar/DuraklariGetir?$filter=DurakKodu%20eq%20853&$select=DurakKodu,DurakAdi,IlceAdi');
	eq.equal(a.istanbulUrl('220602'), 'https://iett.istanbul/tr/RouteStation/GetStationInfo?dcode=220602&langid=1');
	for (const s of a.SEHIRLER) for (const f of [a.KAYNAK[s].durak, a.KAYNAK[s].hatlar, a.KAYNAK[s].hepsi?.url ?? a.durakUrl]) { const u = new URL(f('1&x=2')); eq.ok(u.protocol === 'https:' && !u.search.includes('&x=2'), u.href); }
});
test('üç şehirde durak bulunur, olmayan numara ile okunamayan yanıt ayrılır', () => {
	const bul = (s: a.Sehir, d: string): a.DurakYeri => a.KAYNAK[s].durakOku(cevap(a.KAYNAK[s].durak(d)), d), hat = (s: a.Sehir, d: string): a.Hat[] | null => a.KAYNAK[s].hatlarOku(cevap(a.KAYNAK[s].hatlar(d)));
	eq.deepEqual(bul('ankara', '10001'), { ad: 'Çamlık Parkı', yer: '', yon: '' });
	eq.deepEqual(bul('izmir', '10108'), { ad: 'Işıklar İskelesi', yer: 'Örnekyaka', yon: '' });
	eq.deepEqual(bul('istanbul', '220602'), { ad: 'Üçevler Camii', yer: 'Örnekköy', yon: 'İncirli Meydanı' });
	for (const s of a.SEHIRLER) { eq.equal(bul(s, '999999'), null, s); eq.deepEqual(hat(s, '999999'), [], s); for (const b of BOZUK) eq.ok([null, 'hata'].includes(a.KAYNAK[s].durakOku(b, '10108') as null), s + b); }
	eq.equal(a.KAYNAK.ankara.durakOku('{"table":[],"status":"FALSE"}', '1'), 'hata'); eq.equal(a.KAYNAK.izmir.durakOku('{"Kod":1,"Mesaj":"Hata","Data":[]}', '1'), 'hata');
	eq.deepEqual(hat('izmir', '10108')?.map((h) => h.kod), ['23', '80', '671', '680']);
	eq.deepEqual(hat('istanbul', '220602'), [{ kod: '14M', ad: 'Yeni İskele - Çınaraltı' }, { kod: '15KÇ', ad: 'Üçevler Camii Önü / Bağ - İncirli İlkokulu' }, { kod: '34AS', ad: 'Söğütlü - Avcı' }, { kod: '121A', ad: 'Beykent - Ortaköy' }]);
	for (const b of BOZUK) for (const s of a.SEHIRLER) eq.equal(a.KAYNAK[s].hatlarOku(b), null, s + b);
	eq.equal(a.KAYNAK.ankara.hatlarOku('{"table":[],"status":"FALSE"}'), null); eq.deepEqual(a.KAYNAK.ankara.hatlarOku('{"table":[],"message":"","status":"TRUE"}'), []);
});
test('İstanbul: aramada numarası tutmayan ve eksik sonuç', () => {
	const ara = (l: unknown[], d = '11'): a.DurakYeri => a.istanbulDurak(JSON.stringify({ list: l }), d);
	eq.equal(ara([{ Stationcode: 0, Name: '11 - BİR HAT' }, { Stationcode: 110, Name: 'X' }, null]), null);
	eq.deepEqual(ara([{ Stationcode: 11, Name: 'DENİZ PERONLAR - Örnekköy - PERON (40B-57UL-62G) Yönü' }]), { ad: 'Deniz Peronlar', yer: 'Örnekköy', yon: 'Peron (40B-57UL-62G)' });
	eq.deepEqual(ara([{ Stationcode: '11', Name: 'YALNIZ <b>AD</b> &#199;' }]), { ad: 'Yalnız Ad Ç', yer: '', yon: '' });
});
test('İzmir: hat başına araçlar, yön seferden, süre konumun anından', () => {
	const p = izmir([['23', 'IŞIKLAR', 'KONAK', 1480, 40, 2, 15], ['23', 'IŞIKLAR', 'KONAK', 250, 10, 12, 15], ['671', 'FENERLİ', 'ŞİRİNTEPE', 600, 60, 3, 15]])!;
	eq.deepEqual([...p.keys()], ['23', '671']);
	eq.deepEqual(p.get('23'), { ad: 'Işıklar - Konak', araclar: [{ plaka: '35XX001', varis: S + 240000, durak: 3 }, { plaka: '35XX001', varis: S + 1440000, durak: 13 }], tarife: '' });
	eq.deepEqual(dk(p.get('671')), [9]);
});
test('İzmir: konumu eski, durağı geçmiş ya da varışı çoktan geçmiş araç canlı sayılmaz', () => {
	const ayni = (x: unknown[]): number => izmir([x])!.size;
	eq.equal(ayni(['1', 'A', 'B', 900, 599, 1, 9]), 1); eq.equal(ayni(['1', 'A', 'B', 900, 601, 1, 9]), 0);
	eq.equal(ayni(['1', 'A', 'B', 0, 5, 9, 9]), 1); eq.equal(ayni(['1', 'A', 'B', 60, 5, 10, 9]), 0);
	eq.deepEqual(dk(izmir([['1', 'A', 'B', 30, 90, 8, 9]])!.get('1')), [0]); eq.equal(ayni(['1', 'A', 'B', 30, 300, 8, 9]), 0);
	eq.equal(ayni(['1', 'A', 'B', -5, 5, 1, 9]), 0); eq.equal(ayni(['1', 'A', 'B', 999999, 5, 1, 9]), 0); eq.equal(ayni(['1', 'A', 'B', null, 5, 1, 9]), 0); eq.equal(ayni(['', 'A', 'B', 60, 5, 1, 9]), 0);
	/* telefonun saati geri: konum gelecekte görünür, varış ötelenmez */
	eq.deepEqual(dk(izmir([['1', 'A', 'B', 120, -500, 1, 9]])!.get('1')), [2]);
	const d = Y.izmir([['1', 'A', 'B', 600, 0, 1, 9], ['2', 'A', '', 600, 0, 1, 9]], S) as { Data: { data: Record<string, unknown>[] } };
	d.Data.data[0]!.gpsTime = '2027-01-01T12:13:00'; Object.assign(d.Data.data[1]!, { gpsTime: 'yok', lineName: 'IRMAK HATTI' });
	const p = a.izmirOku(JSON.stringify(d), S)!; eq.deepEqual(dk(p.get('1')), [9]); eq.deepEqual(dk(p.get('2')), [10]); eq.equal(p.get('2')!.ad, 'Irmak Hattı');
});
test('İzmir: boş liste ile hata ayrıdır', () => {
	eq.equal(izmir([])!.size, 0);
	eq.equal(a.izmirOku('{"Kod":0,"Data":{"data":[],"error":{"code":5,"message":"x"}}}', S), null); eq.equal(a.izmirOku('{"Kod":1,"Data":{"data":[]}}', S), null);
	eq.equal(a.izmirOku('{"Kod":0,"Data":{"data":[null,1,"x",{},{"lineCode":"5"}]}}', S)!.size, 0);
	for (const b of BOZUK) eq.equal(a.izmirOku(b, S), null, b);
});
test('İstanbul: dakika yanıtın anından sayılır, hat başına birden çok araç', () => {
	const p = ist([['14M', 'ÇINARALTI  -  YENİ CAMİİ', 7, ''], ['15KÇ', 'ÜSTÜN ÖNÜ - IĞDIR', 1, ''], ['14M', 'ÇINARALTI  -  YENİ CAMİİ', 3, '']])!;
	eq.deepEqual([...p.keys()], ['14M', '15KÇ']); eq.equal(p.get('14M')!.ad, 'Çınaraltı - Yeni Camii'); eq.equal(p.get('15KÇ')!.ad, 'Üstün Önü - Iğdır');
	eq.deepEqual(dk(p.get('14M')), [3, 7]); eq.deepEqual(dk(p.get('15KÇ')), [1]); eq.equal(p.get('14M')!.tarife, '');
});
test('İstanbul: B işaretli saat canlı değildir', () => {
	const p = ist([['14B', 'B BLOK - B', 5, ''], ['34AS', 'SÖĞÜTLÜ - AVCI', 31, 'B'], ['34AS', 'SÖĞÜTLÜ - AVCI', 50, 'B'], ['14B', 'B BLOK - B', 20, 'B']])!;
	eq.deepEqual(p.get('34AS'), { ad: 'Söğütlü - Avcı', araclar: [], tarife: '12:45' });
	eq.deepEqual([dk(p.get('14B')), p.get('14B')!.tarife], [[5], '12:34']);
	const tek = (b: string): a.Pano | undefined => a.istanbulOku(`<div class="line-list"><div class="line-item"><div class="content"><span>9B</span><p>B - B ${b}</p></div></div></div>`, S)!.get('9B');
	for (const b of ['<b>(12:15B) 3 dk</b>', '<b>(B 12:15) 3 dk</b>', '<b>B (12:15)</b>', '<b>(12:15) 3 dk</b> <i>B</i>', '<b class="x">12:15 <span>B</span></b>']) eq.deepEqual(tek(b), { ad: 'B - B', araclar: [], tarife: '12:15' }, b);
	eq.deepEqual(tek('<b>B</b>'), { ad: 'B - B', araclar: [], tarife: '' }); eq.deepEqual(tek('<b>(12:15)</b>'), { ad: 'B - B', araclar: [], tarife: '' }); eq.deepEqual(tek(''), { ad: 'B - B', araclar: [], tarife: '' });
	eq.deepEqual(dk(tek('<b>(99:99) 12 dk</b>')), [12]); eq.deepEqual(dk(tek('<b>(12:15) 999 dk</b>')), []);
});
test('İstanbul: araç yok, servis kapalı ve hata sayfası ayrıdır', () => {
	eq.equal(ist([])!.size, 0);
	eq.equal(a.istanbulOku(Y.istanbul([], S).replace('<b>Notlar', "<p class='live-data-unavailable'>Bu bilgi şu anda alınamıyor.</p><b>Notlar"), S), null);
	for (const b of BOZUK) eq.equal(a.istanbulOku(b, S), null, b);
});
test('hat numarası olarak gelen garip değerler panoyu bozmaz', () => {
	const p = ist([['__proto__', 'X', 5, ''], ['constructor', 'Y', 6, '']])!;
	eq.deepEqual([...p.keys()], ['__proto__', 'constructor']); eq.equal(p.get('toString'), undefined);
});
test('kayıtlı ayar: eskisi Ankara olarak okunur, tanınmayan şehir bozmaz', () => {
	eq.deepEqual(ayarOku({ surum: 2, otobus: { durak: '10001', hatlar: ['A1', 'B-2'], yurume: 7 } }).otobus, { sehir: 'ankara', durak: '10001', hatlar: ['A1', 'B-2'], yurume: 7 });
	eq.deepEqual(ayarOku({ otobus: { sehir: 'istanbul', durak: '220602', hatlar: ['15KÇ'], yurume: 99 } }).otobus, { sehir: 'istanbul', durak: '220602', hatlar: ['15KÇ'], yurume: 60 });
	for (const sehir of ['bursa', '', 1, null, {}]) eq.equal(ayarOku({ otobus: { sehir, durak: '1' } }).otobus.sehir, 'ankara');
	eq.deepEqual(ayarOku(null).otobus, { sehir: 'ankara', durak: '', hatlar: [], yurume: 5 });
});
