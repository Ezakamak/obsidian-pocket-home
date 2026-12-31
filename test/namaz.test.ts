import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIYANET, EZANVAKTI, IMSAKIYEM, an, anlik, dilimUyar, dilimVar, diniGunler, diyanetOku, eyaletCek, eyaletOku, ezanvaktiOku, gunEkle, gunFark, hesap, hicri, hicriAy, ilNo, ilPlaka, ilceCek, imsakiyemOku, kible, kibleSaati, koorOku, merkezOku, ramazan, regOku, tabloGun, tabloSon, ulke, ulkeDilimi, ULKELER, vakitCek, yerGunu, yerlerOku } from '../src/veri/namaz.ts';
import type { Vakitler } from '../src/veri/namaz.ts';
import { sapma } from '../src/veri/namaz_sapma.ts';

Object.assign(globalThis, { window: globalThis });
/* Örnekler uydurmadır: gerçek sayfa biçimi, düzenli artan saatler. */
const IST = 'Europe/Istanbul', AY = 'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'.split(' ');
const V: Vakitler = ['06:00', '07:30', '13:00', '16:00', '18:30', '20:00'], hep = (): Vakitler => V;
const kac = (n: number, f: (i: number) => string): string => Array.from({ length: n }, (_, i) => f(i)).join('');
const satir = (gun: string, v: Vakitler = V, ek = ''): string => { const [y, a, g] = gun.split('-'); return `<tr${ek}>\n<td>${g} ${AY[+a! - 1]!.replace(/ü/g, '&#252;').replace('Ş', '&#350;')} ${y} &#199;arşamba</td><td>1 Recep 1448</td>${v.map((x) => `<td>${x ?? ''}</td>`).join('')}</tr>`; };
const sayfa = (id: string, bas: string, n: number, v?: (g: string) => Vakitler): string => `<script>var ilceId = ${id}; var ilId = 5;</script><table>${kac(31, (i) => satir(gunEkle(bas, i), v?.(gunEkle(bas, i))))}</table><table>${kac(n, (i) => { const g = gunEkle('2027-01-01', i); return satir(g, v?.(g)); })}</table>`;
const t = (s: string): number => Date.parse(s);

test('Diyanet sayfası: aylık ve yıllık tablo birleşir, bugün yalnız aylıkta', () => {
	const a = diyanetOku(sayfa('99001', '2026-12-31', 365), '99001')!;
	assert.deepEqual([a.b, tabloSon(a), a.k, a.m, a.v.length], ['2026-12-31', '2027-12-31', 'd', '99001', 366 * 24]);
	assert.deepEqual(tabloGun(a, '2026-12-31'), V); assert.deepEqual(tabloGun(a, '2027-09-15'), V); assert.deepEqual(tabloGun(a, '2027-02-28'), V);
	assert.equal(tabloGun(a, '2026-12-30'), null); assert.equal(tabloGun(a, '2028-01-01'), null);
});
test('Diyanet sayfası: başka şehir, yarım sayfa ve bozuk satır kabul edilmez', () => {
	/* bilinmeyen numarada başka bir ilin sayfası dönüyor */
	assert.equal(diyanetOku(sayfa('9206', '2026-12-31', 365), '99001'), null);
	assert.equal(diyanetOku(sayfa('99001', '2026-12-31', 0), '99001'), null);
	assert.equal(diyanetOku('<html>bakım</html>', '99001'), null); assert.equal(diyanetOku('', '99001'), null);
	const a = diyanetOku(sayfa('99001', '2026-12-31', 365, (g) => (g === '2027-06-05' ? ['04:00', '05:30', '05:00', '16:00', '18:30', '20:00'] : g === '2027-06-06' ? [null, '03:00', '13:00', '13:00', '23:10', null] : V)), '99001');
	assert.equal(tabloGun(a!, '2027-06-05'), null, 'öğlesi güneşten önce olan gün boş kalır'); assert.deepEqual(tabloGun(a!, '2027-06-07'), V);
	assert.deepEqual(tabloGun(a!, '2027-06-06'), [null, '03:00', '13:00', '13:00', '23:10', null]);
});
const ims = (id: string, bas: string, n: number, kaynak: object = { type: 'diyanet' }): string => JSON.stringify({ success: true, data: { location: { district_id: id }, source: kaynak, times: Array.from({ length: n }, (_, i) => ({ date: gunEkle(bas, i) + 'T00:00:00.000Z', imsak: V[0], gunes: V[1], ogle: V[2], ikindi: V[3], aksam: V[4], yatsi: V[5] })) } });
const ez = (bas: string, n: number): string => JSON.stringify(Array.from({ length: n }, (_, i) => ({ MiladiTarihKisa: gunEkle(bas, i).split('-').reverse().join('.'), Imsak: V[0], Gunes: V[1], Ogle: V[2], Ikindi: V[3], Aksam: V[4], Yatsi: V[5] })));
test('yedek kaynaklar: numara tutmalı, eksik gün boş kalır', () => {
	const a = imsakiyemOku(ims('100991', '2026-12-01', 60, { type: 'copied_from_center', center_district_id: '99001' }), '100991')!;
	assert.deepEqual([a.k, a.m, a.b, tabloSon(a)], ['i', '99001', '2026-12-01', '2027-01-29']);
	assert.equal(imsakiyemOku(ims('5', '2026-12-01', 60), '6'), null); assert.equal(imsakiyemOku('{"success":false}', '6'), null); assert.equal(imsakiyemOku('<html>', '6'), null);
	assert.equal(merkezOku('{}'), null);
	const l = JSON.parse(ez('2026-12-31', 30)) as unknown[]; l.splice(3, 2);
	const e = ezanvaktiOku(JSON.stringify(l), '99001')!;
	assert.equal(e.k, 'e'); assert.deepEqual(tabloGun(e, '2027-01-02'), V); assert.equal(tabloGun(e, '2027-01-03'), null); assert.deepEqual(tabloGun(e, '2027-01-05'), V);
	assert.equal(ezanvaktiOku('{"Message":"hata"}', '1'), null); assert.equal(ezanvaktiOku('[]', '1'), null);
});
test('vakitCek: önce Diyanet, sonra iki yedek; kopya ilçe merkezin numarasıyla sorulur', async () => {
	const sorulan: string[] = [], al = (cevap: Record<string, string>) => (u: string): Promise<string> => { sorulan.push(u); const k = Object.keys(cevap).find((x) => u.startsWith(x)); return k ? Promise.resolve(cevap[k]!) : Promise.reject(Error('yok')); };
	assert.equal((await vakitCek(al({ [DIYANET]: sayfa('99001', '2026-12-31', 365) }), '99001', '2026-12-31'))!.k, 'd');
	assert.deepEqual(sorulan.splice(0), [DIYANET + '99001']);
	assert.equal((await vakitCek(al({ [DIYANET]: sayfa('9206', '2026-12-31', 365), [IMSAKIYEM]: ims('99001', '2026-12-01', 366) }), '99001', '2026-12-31'))!.k, 'i');
	assert.equal(sorulan.splice(0)[1], `${IMSAKIYEM}/times?district=99001&from=2026-12-01&to=2027-12-01`);
	assert.equal((await vakitCek(al({ [EZANVAKTI]: ez('2026-12-31', 30) }), '99001', '2026-12-31'))!.k, 'e');
	sorulan.length = 0;
	assert.equal((await vakitCek(al({ [IMSAKIYEM]: ims('100991', '2026-12-31', 1, { center_district_id: '99001' }), [DIYANET]: sayfa('99001', '2026-12-31', 365) }), '100991', '2026-12-31'))!.m, '99001');
	assert.equal(sorulan.length, 2);
	sorulan.length = 0;
	await vakitCek(al({ [DIYANET]: sayfa('99001', '2026-12-31', 365) }), '100991', '2026-12-31', '99001');
	assert.deepEqual(sorulan, [DIYANET + '99001'], 'merkez biliniyorsa yeniden sorulmaz');
	assert.equal(await vakitCek(al({}), '99001', '2026-12-31'), null);
});
test('vakitCek: Diyanet gecikirse yedek beklenmeden sorulur', async (c) => {
	c.mock.timers.enable({ apis: ['setTimeout'] });
	const al = (u: string): Promise<string> => (u.startsWith(DIYANET) ? new Promise(() => {}) : Promise.resolve(ims('99001', '2026-12-01', 366))), s = vakitCek(al, '99001', '2026-12-31');
	await Promise.resolve(); c.mock.timers.tick(9000);
	assert.equal((await s)!.k, 'i');
});

test('duvar saatinden gerçek an: her dilim, saat değişen günler', () => {
	assert.equal(an('2027-01-01', '06:50', IST), t('2027-01-01T03:50:00Z'));
	assert.equal(an('2027-03-28', '01:30', 'Europe/Berlin'), t('2027-03-28T00:30:00Z')); assert.equal(an('2027-03-28', '05:00', 'Europe/Berlin'), t('2027-03-28T03:00:00Z'));
	assert.equal(an('2027-10-31', '05:00', 'Europe/Berlin'), t('2027-10-31T04:00:00Z')); assert.equal(an('2027-03-14', '06:00', 'America/New_York'), t('2027-03-14T10:00:00Z'));
	assert.equal(an('2027-01-01', '05:00', 'Asia/Kathmandu'), t('2026-12-31T23:15:00Z'));
	assert.equal(yerGunu(t('2026-12-31T21:30:00Z'), IST), '2027-01-01'); assert.equal(yerGunu(t('2026-12-31T21:30:00Z'), 'America/New_York'), '2026-12-31');
	assert.ok(dilimVar('Europe/Oslo')); assert.ok(!dilimVar('Yok/Boyle')); assert.ok(!dilimVar(''));
});
test('sıradaki vakit: gün içi, gece yarısı, yılbaşı', () => {
	const b = (s: string) => { const a = anlik(hep, t(s), IST)!; return [a.gun, a.simdi, a.sira, a.saat, a.yarin, (a.hedef - t(s)) / 6e4]; };
	assert.deepEqual(b('2026-12-31T17:30:00+03:00'), ['2026-12-31', 3, 4, '18:30', false, 60]);
	assert.deepEqual(b('2026-12-31T18:30:00+03:00'), ['2026-12-31', 4, 5, '20:00', false, 90], 'vakit girdiği anda sıradakine geçer');
	assert.deepEqual(b('2026-12-31T23:59:00+03:00'), ['2026-12-31', 5, 0, '06:00', true, 361]);
	assert.deepEqual(b('2027-01-01T00:01:00+03:00'), ['2027-01-01', 5, 0, '06:00', false, 359]);
	assert.deepEqual(b('2027-01-01T06:30:00+03:00'), ['2027-01-01', 0, 1, '07:30', false, 60]);
	assert.equal(anlik(() => null, Date.now(), IST), null);
	/* tablo bugün bitiyorsa yarının vakti uydurulmaz */
	assert.equal(anlik((g) => (g === '2027-12-31' ? V : null), t('2027-12-31T21:00:00+03:00'), IST), null);
});
test('kuzeyde yatsı gece yarısından sonra: önceki günün satırına da bakılır', () => {
	const N: Vakitler = ['03:13', '04:15', '13:42', '18:20', '23:02', '00:10'], oku = (): Vakitler => N, z = 'Europe/Oslo', b = (s: string) => { const a = anlik(oku, t(s), z)!; return [a.gun, a.simdi, a.sira, new Date(a.hedef).toISOString().slice(0, 16)]; };
	assert.deepEqual(b('2027-06-05T23:30:00+02:00'), ['2027-06-05', 4, 5, '2027-06-05T22:10']);
	assert.deepEqual(b('2027-06-06T00:05:00+02:00'), ['2027-06-06', 4, 5, '2027-06-05T22:10']);
	assert.deepEqual(b('2027-06-06T00:11:00+02:00'), ['2027-06-06', 5, 0, '2027-06-06T01:13']);
});

test('hicri takvim: bilinen günler ve sınırlar', () => {
	const h = (g: string) => { const x = hicri(g); return x && `${x.gun}.${x.ay}.${x.yil}`; };
	assert.deepEqual(['2025-01-01', '2025-03-01', '2025-06-26', '2026-02-19', '2026-06-16', '2026-12-31', '2027-02-08', '2027-03-09', '2027-06-06'].map(h), ['1.7.1446', '1.9.1446', '1.1.1447', '1.9.1447', '1.1.1448', '22.7.1448', '1.9.1448', '1.10.1448', '1.1.1449']);
	assert.equal(hicri('2024-12-31'), null); assert.equal(hicri('2037-01-01'), null); assert.equal(hicriAy(1500, 1), null);
	assert.deepEqual(hicriAy(1448, 9), { bas: '2027-02-08', uzun: 29 });
	for (let g = '2025-01-01', o = hicri(g)!; g < '2035-12-01'; ) { g = gunEkle(g, 1); const x = hicri(g)!; assert.ok(x.gun === o.gun + 1 || (x.gun === 1 && o.gun === o.uzun), g); o = x; }
});
test('dini günler: 2025, 2026 ve 2027 Diyanet listesi', () => {
	const l = (y: number) => diniGunler(`${y}-01-01`, `${y}-12-31`).map((x) => `${x.gun.slice(5)} ${x.tur}`);
	assert.deepEqual(l(2027), ['01-04 mirac', '01-22 berat', '02-08 ramazan', '03-05 kadir', '03-08 rarefe', '03-09 rbayram', '05-15 karefe', '05-16 kbayram', '06-06 yil', '06-15 asure', '08-13 mevlid', '11-29 ucay', '12-02 regaib', '12-24 mirac']);
	const v = (y: number, tur: string) => diniGunler(`${y}-01-01`, `${y}-12-31`).filter((x) => x.tur === tur).map((x) => x.gun);
	assert.deepEqual([v(2025, 'ramazan'), v(2025, 'rbayram'), v(2025, 'kbayram'), v(2025, 'kadir')], [['2025-03-01'], ['2025-03-30'], ['2025-06-06'], ['2025-03-26']]);
	assert.deepEqual([v(2026, 'ramazan'), v(2026, 'rbayram'), v(2026, 'kbayram'), v(2026, 'kadir')], [['2026-02-19'], ['2026-03-20'], ['2026-05-27'], ['2026-03-16']]);
	assert.deepEqual([v(2027, 'mirac')[0], v(2027, 'berat')[0], v(2027, 'ramazan')[0], v(2027, 'kadir')[0], v(2027, 'rbayram')[0], v(2027, 'kbayram')[0]], ['2027-01-04', '2027-01-22', '2027-02-08', '2027-03-05', '2027-03-09', '2027-05-16']);
	const r = diniGunler('2026-12-01', '2028-01-31').filter((x) => x.tur === 'regaib');
	for (const x of r) { assert.equal(new Date(x.gun + 'T00:00:00Z').getUTCDay(), 4, 'Regaib perşembe akşamı'); assert.ok(x.gece); }
	assert.ok(diniGunler('2027-03-11', '2027-03-11').some((x) => x.tur === 'rbayram'), 'bayramın üçüncü günü sürüyor'); assert.ok(!diniGunler('2027-03-12', '2027-03-12').length);
	assert.ok(diniGunler('2027-05-19', '2027-05-19').some((x) => x.tur === 'kbayram')); assert.ok(!diniGunler('2027-05-20', '2027-05-20').length);
});
test('Ramazan: ilk sahurdan son iftara kendiliğinden', () => {
	const r = (s: string) => { const x = ramazan(hep, t(s + '+03:00'), IST); return x && [x.mod, x.n, x.toplam, Math.round((x.hedef - t(s + '+03:00')) / 6e4)]; };
	assert.equal(r('2027-02-07T18:29:00'), null, 'arife akşamı akşam girmeden');
	assert.deepEqual(r('2027-02-07T18:30:00'), ['sahur', 1, 29, 690]);
	assert.deepEqual(r('2027-02-08T00:30:00'), ['sahur', 1, 29, 330]);
	assert.deepEqual(r('2027-02-08T06:00:00'), ['iftar', 1, 29, 750]);
	assert.deepEqual(r('2027-02-10T17:30:00'), ['iftar', 3, 29, 60]); assert.deepEqual(r('2027-02-10T18:30:00'), ['sahur', 4, 29, 690]);
	assert.deepEqual(r('2027-03-08T18:29:00'), ['iftar', 29, 29, 1]); assert.equal(r('2027-03-08T18:30:00'), null, 'son iftardan sonra');
	for (const g of ['2026-12-31', '2027-03-09', '2027-05-16']) assert.equal(r(g + 'T12:00:00'), null);
});

test('çevrimdışı hesap: akla yakın, kuzeyin yazında imsak ve yatsı boş', () => {
	const dk = (s: string | null): number => +s!.slice(0, 2) * 60 + +s!.slice(3), v = hesap('2027-03-20', 39, 35, IST, true)!;
	assert.ok(v.every((x, i) => i === 0 || dk(x) > dk(v[i - 1]!)), v.join()); assert.ok(Math.abs(dk(v[1]!) + dk(v[4]!) - 2 * dk(v[2]!)) < 14);
	const k = hesap('2027-06-21', 52.5, 13.4, 'Europe/Berlin', false)!;
	assert.equal(k[0], null); assert.equal(k[5], null); assert.ok(k[1] && k[4]);
	assert.equal(hesap('2027-06-21', 69.6, 18.9, 'Europe/Oslo', false), null);
});
test('kıble açısı, kıble saati ve manyetik sapma', () => {
	for (const [en, boy, b] of [[51.5074, -0.1278, 118.99], [40.7128, -74.006, 58.48], [41.01, 28.95, 151.56]] as const) assert.ok(Math.abs(kible(en, boy) - b) < .1, String(kible(en, boy)));
	const s = kibleSaati('2027-01-01', 41.01, 28.95, IST)!; assert.equal(yerGunu(s, IST), '2027-01-01'); assert.ok(Math.abs(new Date(s).getUTCHours() + new Date(s).getUTCMinutes() / 60 - 8.2) < .15);
	/* Kâbe'nin tam üstünden geçen güneş: 28 Mayıs 12:18 TSİ, her yerde kıble saati */
	const m = kibleSaati('2027-05-28', 41.01, 28.95, IST)!; assert.ok(Math.abs(m - t('2027-05-28T09:18:00Z')) < 2 * 6e4, new Date(m).toISOString());
	assert.ok(sapma(41.01, 28.95, 2027) > 5 && sapma(41.01, 28.95, 2027) < 7.5); assert.ok(sapma(40.71, -74, 2027) < -11.5);
});

const yr = (o: object): object => ({ district_id: '99001', name: 'Örnekilçe', state: { id: '999', name: 'Örnekil' }, country: { id: '2' }, coordinates: { lat: 39, lon: 35, confidence: 'high' }, timezone: IST, ...o });
test('yer listesi: belirsiz ya da başka ülkeye düşen konum alınmaz', () => {
	const o = (x: object) => yerlerOku(JSON.stringify({ data: [yr(x)] }))![0]!;
	assert.deepEqual(o({}), { id: '99001', ad: 'Örnekilçe', il: 'Örnekil', ilNo: '999', ulke: '2', en: 39, boy: 35, tz: IST });
	for (const c of ['low', 'fuzzy']) assert.equal(o({ coordinates: { lat: 1, lon: 1, confidence: c } }).en, null);
	assert.equal(o({ coordinates: { lat: 1, lon: 1, confidence: 'osm' } }).en, 1); assert.deepEqual([o({ coordinates: null, timezone: null }).en, o({ coordinates: null, timezone: null }).tz], [null, '']);
	/* Guyana'daki New Amsterdam kaynakta New York'un konumunu taşıyor */
	const g = o({ country: { id: '82' }, coordinates: { lat: 40.7, lon: -74, confidence: 'high' }, timezone: 'America/New_York' });
	assert.deepEqual([ulke('82')![1], g.en, g.tz], ['GY', null, '']);
	assert.deepEqual([o({ country: { id: '15' }, name: 'Londra', names: { en: 'London' }, timezone: 'Europe/London' }).adEn, o({ names: { en: 'X' } }).adEn], ['London', undefined]);
	assert.equal(yerlerOku('{"data":{}}'), null); assert.equal(yerlerOku('<html>'), null); assert.deepEqual(yerlerOku('{"data":[{"district_id":"a","name":"x"}]}'), []);
	assert.ok(dilimUyar('Europe/Istanbul', 'TR')); assert.ok(!dilimUyar('America/New_York', 'GY')); assert.ok(dilimUyar('Europe/Berlin', '')); assert.equal(ulkeDilimi('TR'), IST); assert.equal(ulkeDilimi('US'), '');
});
test('ülke ve il listesi, Diyanet yedeği, konum araması', async () => {
	assert.equal(ULKELER[0]![0], '2'); assert.equal(new Set(ULKELER.map((x) => x[0])).size, ULKELER.length); assert.ok(ULKELER.length > 200);
	for (let i = 1; i <= 81; i++) assert.equal(ilPlaka(ilNo(i)), i);
	assert.equal(ilPlaka('999'), 0); assert.equal(ilNo(99), '');
	assert.deepEqual(eyaletOku('{"data":[{"id":"9","name":"A"},{"id":"x","name":"B"}]}'), [['9', 'A']]); assert.equal(eyaletOku('{"data":[]}'), null);
	const reg = JSON.stringify({ StateList: [{ SehirID: '7', SehirAdi: 'BAVYERA', SehirAdiEn: 'BAVARIA' }], StateRegionList: [{ IlceID: '99001', IlceAdi: 'ÖRNEKİLÇE' }, { IlceID: '99002', IlceAdi: 'BERLIN-MITTE' }] });
	assert.deepEqual([regOku(reg)!.eyalet[0]![1], regOku(reg, 'tr')!.eyalet[0]![1], regOku(reg, 'tr')!.ilce[0]![1], regOku(reg)!.ilce[1]![1]], ['Bavaria', 'Bavyera', 'Örnekilçe', 'Berlin-Mitte']);
	assert.equal(regOku('{}'), null);
	const yedek = (u: string): Promise<string> => (u.startsWith(DIYANET) ? Promise.resolve(reg) : Promise.reject(Error('yok')));
	assert.deepEqual((await ilceCek(yedek, '2', '999', 'Örnekil'))![0], { id: '99001', ad: 'Örnekilçe', il: 'Örnekil', ilNo: '999', ulke: '2', en: null, boy: null, tz: IST });
	assert.deepEqual(await eyaletCek(yedek, '13', false), [['7', 'Bavaria']]);
	const k = JSON.stringify({ results: [{ latitude: 1, longitude: 2, country_code: 'US', population: 9e6 }, { latitude: 3, longitude: 4, country_code: 'DE', population: 5, timezone: 'Europe/Berlin' }, { latitude: 5, longitude: 6, country_code: 'DE', population: 50, timezone: 'Europe/Berlin' }] });
	assert.deepEqual(koorOku(k, 'DE'), { en: 5, boy: 6, tz: 'Europe/Berlin' }); assert.equal(koorOku(k, 'FR'), null); assert.equal(koorOku('{}', 'DE'), null);
	assert.equal(gunFark('2026-12-31', '2027-03-01'), 60);
});
