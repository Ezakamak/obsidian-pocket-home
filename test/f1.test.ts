import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { anahtarOku, gomulu, idmanOku, kazanan, kazananOku, kesin, pistBul, pistYolu, puanOku, simdi, siralamaOku, sonPuan, sonucOku, sureYaz, takim, takimlar, takvimOku, tazelik, type Hafta } from '../src/veri/f1.ts';
/* sürücü, takım ve sonuçlar uydurmadır */
const T = (s: string): number => Date.parse(s), SA = 36e5, GUN = 864e5;
const yaris = (slug: string, gp: string, ek = {}, o: Record<string, string> = {}): Record<string, unknown> => ({ name: slug, location: 'Örnekil', latitude: 1, longitude: 2, round: 1, slug, sessions: { gp, qualifying: new Date(T(gp) - GUN).toISOString(), fp1: new Date(T(gp) - 2 * GUN).toISOString(), ...o }, ...ek });
const mr = (o: object): string => JSON.stringify({ MRData: o }), GP = '2027-05-02T13:00:00Z';
const D = (n: number, soyad: string, code?: string): object => ({ driverId: 's' + n, givenName: 'Ada', familyName: soyad, ...(code && { code }) }), C = (id: string): object => ({ constructorId: id, name: id + ' F1 Team' });
const sonuc = (l: object[], tarih = '2027-05-02'): string => mr({ RaceTable: { Races: [{ round: '4', date: tarih, time: '13:00:00Z', Results: l }] } });

test('takvim: oturumlar zamana göre sıralanır, bozuk kayıt atılır', () => {
	const l = takvimOku(JSON.stringify({ races: [yaris('b', '2027-06-06T13:00:00Z', { tbc: true }), yaris('a', GP, { canceled: true }), yaris('yil', '2028-06-06T13:00:00Z'), { name: 'gpsiz', slug: 'x', sessions: { fp1: GP } }, yaris('uzak', '2027-08-01T13:00:00Z', {}, { fp1: '2027-07-01T13:00:00Z' }), { ...yaris('bozuk', GP), sessions: { gp: 'yakında', fp1: GP } }, yaris('tanimsiz', '2027-09-05T13:00:00Z', {}, { testing: '2027-09-01T13:00:00Z' }), null] }), 2027)!;
	assert.deepEqual(l.map((h) => [h.slug, h.tbc, h.iptal]), [['a', false, true], ['b', true, false], ['tanimsiz', false, false]]);
	assert.deepEqual(l[0]!.o.map((s) => s.k), ['fp1', 'qualifying', 'gp']);
	assert.equal(l[0]!.gp.b - l[0]!.gp.t, 2 * SA);
	assert.equal(takvimOku('{"races":[]}', 2027), null); assert.equal(takvimOku('{}', 2027), null); assert.throws(() => takvimOku('<html>', 2027));
});
test('eklentiyle gelen takvimler tam, her yarışın pisti var', () => {
	const a = gomulu(2026)!, b = gomulu(2027)!;
	assert.deepEqual([a.length, b.length, gomulu(2030)], [23, 24, null]);
	for (const h of [...a, ...b]) { assert.ok([5].includes(h.o.length), h.slug); assert.equal(h.o.at(-1)!.k, 'gp'); assert.ok(pistBul(h.en, h.boy), h.slug); }
	assert.equal(pistBul(b[16]!.en, b[16]!.boy)!.id, 'tr-2005'); assert.equal(b[16]!.gp.t, T('2027-10-03T12:00:00Z'));
	assert.equal(pistBul(0, 0), null); assert.equal(pistBul(NaN, NaN), null);
});
test('sezonun aşamaları', () => {
	const l = [...gomulu(2026)!, ...gomulu(2027)!], d = (s: string): unknown[] => { const x = simdi(l, T(s)); return [x.asama, x.hafta?.slug.split('-')[0], x.seans?.k, x.sonraki?.slug.split('-')[0]]; };
	assert.deepEqual(d('2026-12-31T20:00:00Z'), ['uzak', 'bahrain', 'fp1', 'saudi']);
	assert.deepEqual(d('2027-01-01T00:00:00Z'), ['uzak', 'bahrain', 'fp1', 'saudi']);
	assert.deepEqual(d('2027-03-09T11:31:00Z'), ['hafta', 'bahrain', 'fp1', 'saudi']);
	assert.deepEqual(d('2027-03-12T11:30:00Z'), ['oturum', 'bahrain', 'fp1', 'saudi']);
	assert.deepEqual(d('2027-03-12T12:30:00Z'), ['hafta', 'bahrain', 'sprintQualifying', 'saudi']);
	assert.deepEqual(d('2027-03-13T12:45:00Z'), ['oturum', 'bahrain', 'sprint', 'saudi']);
	assert.deepEqual(d('2027-03-14T16:59:00Z'), ['oturum', 'bahrain', 'gp', 'saudi']);
	assert.deepEqual(d('2027-03-14T17:00:00Z'), ['sonuc', 'bahrain', 'gp', 'saudi']);
	/* kürsü yarış başladıktan 50 saat sonra kalkar; o an sıradaki yarışa üç günden az vardır */
	assert.deepEqual(d('2027-03-16T16:59:00Z'), ['sonuc', 'bahrain', 'gp', 'saudi']);
	assert.deepEqual(d('2027-03-16T17:01:00Z'), ['hafta', 'saudi', 'fp1', 'australian']);
	assert.deepEqual(d('2027-03-24T00:00:00Z'), ['uzak', 'australian', 'fp1', 'japanese']);
	assert.deepEqual(d('2027-12-20T00:00:00Z'), ['bitti', undefined, undefined, undefined]);
	assert.equal(simdi([], 0).asama, 'bitti');
	/* arka arkaya hafta sonu: yeni hafta başlarken eski sonuç kalmaz. iptal edilen atlanır */
	const k = takvimOku({ races: [yaris('a', GP), yaris('iptal', '2027-05-09T13:00:00Z', { canceled: true }), yaris('b', '2027-05-06T13:00:00Z')] }, 2027)!;
	assert.equal(simdi(k, T('2027-05-03T14:00:00Z')).hafta!.slug, 'b'); assert.equal(simdi(k, T('2027-05-08T20:00:00Z')).asama, 'bitti');
	assert.equal(sonPuan(l, T('2027-03-13T13:00:00Z'))!.s.k, 'sprint'); assert.equal(sonPuan(gomulu(2027)!, T('2027-03-13T12:59:00Z')), null);
});
test('sonuç gelmeden sık, gelince seyrek sorulur', () => { assert.equal(tazelik(SA, 0, false), 15 * 6e4); assert.ok(tazelik(20 * SA, 0, false) >= 2 * SA); assert.ok(tazelik(SA, 0, true) >= 6 * SA); assert.ok(tazelik(60 * GUN, 0, true) > 100 * GUN); });
test('yılın listesi ancak yıl bittikten sonra alındıysa kesindir', () => { for (const y of [2026, 2027]) { const b = gomulu(y)!.at(-1)!.gp.b; assert.equal(kesin(y, b - GUN), false); assert.equal(kesin(y, b + GUN), false); assert.equal(kesin(y, T(`${y + 1}-01-01T00:00:00Z`)), true); } assert.equal(kesin(2026, 0), false); });
test('yarış sonucu: tur farkı, çekilen, start almayan, diskalifiye, boş süre', () => {
	const r = sonucOku(sonuc([
		{ position: '2', positionText: '2', points: '18', Driver: D(2, 'Öztürkmen'), Constructor: C('y'), laps: '50', status: 'Finished', Time: { time: '+1.672' } },
		{ position: '1', positionText: '1', points: '25', Driver: D(1, 'Birinci', 'BRN'), Constructor: C('x'), laps: '50', status: 'Finished', Time: { time: '1:27:36.635' }, FastestLap: { rank: '1', Time: { time: '1:27.335' } } },
		{ position: '3', positionText: '3', points: '15', Driver: D(3, 'Turlanan'), Constructor: C('x'), laps: '48', status: 'Lapped', Time: { time: '+25.512' } },
		{ position: '4', positionText: '4', points: '0', Driver: D(4, 'Yarımkalan'), Constructor: C('x'), laps: '49', status: 'Retired', Time: { millis: '1', time: '' } },
		{ position: '5', positionText: 'R', points: '0', Driver: D(5, 'Çekilen'), Constructor: C('x'), laps: '3', status: 'Retired' },
		{ position: '6', positionText: 'W', points: '0', Driver: D(6, 'Başlamayan'), Constructor: C('x'), laps: '0', status: 'Did not start' },
		{ position: '7', positionText: 'D', points: '0', Driver: D(7, 'Diskalifiye'), Constructor: C('x'), laps: '50', status: 'Disqualified' },
		{ position: '8', positionText: '8', Driver: {}, laps: '1' },
	]), T(GP))!;
	assert.deepEqual(r.l.map((x) => [x.s, x.d, x.z, x.geri, x.p]), [[1, 'sira', '1:27:36.635', 0, 25], [2, 'sira', '+1.672', 0, 18], [3, 'sira', '', 2, 15], [4, 'sira', '', 1, 0], [5, 'cekildi', '', 0, 0], [6, 'yok', '', 0, 0], [7, 'disk', '', 0, 0]]);
	assert.deepEqual([r.l[0]!.kod, r.l[1]!.kod, r.hiz], ['BRN', 'OZT', { ad: 'Birinci', z: '1:27.335' }]);
	/* başka yarışın sonucu, henüz koşulmamış yarış, tanınmayan yanıt */
	assert.equal(sonucOku(sonuc([{ position: '1', positionText: '1', Driver: D(1, 'A'), Constructor: C('x') }], '2027-05-16'), T(GP))!.l.length, 0);
	assert.deepEqual(sonucOku(mr({ RaceTable: { Races: [] } }), T(GP)), { l: [], hiz: null });
	assert.equal(sonucOku('{"detail":"x"}', T(GP)), null); assert.equal(sonucOku(mr({ RaceTable: {} }), T(GP)), null); assert.throws(() => sonucOku('<html>', T(GP)));
});
test('sıralama turları', () => {
	const r = siralamaOku(mr({ RaceTable: { Races: [{ date: '2027-05-02', time: '13:00:00Z', QualifyingResults: [{ position: '1', Driver: D(1, 'A'), Constructor: C('x'), Q1: '1:33.2', Q2: '1:32.1', Q3: '1:31.3' }, { position: '11', Driver: D(2, 'B'), Constructor: C('x'), Q1: '1:33.9', Q2: '1:32.7' }, { position: '22', Driver: D(3, 'C'), Constructor: C('x'), Q1: '' }] }] } }), T(GP))!;
	assert.deepEqual(r.l.map((x) => [x.s, x.d, x.z, x.q]), [[1, 'sira', '1:31.3', ['1:33.2', '1:32.1', '1:31.3']], [11, 'sira', '1:32.7', ['1:33.9', '1:32.7', '']], [22, 'yok', '', ['', '', '']]]);
});
test('puan durumu: boş sezon, küsurat, sırasız sürücü, şimdiki takım', () => {
	assert.deepEqual(puanOku(mr({ StandingsTable: { season: '2027', round: null, StandingsLists: [] } })), { tur: 0, l: [] });
	assert.equal(puanOku(mr({})), null); assert.equal(puanOku('{}'), null);
	const s = puanOku(mr({ StandingsTable: { StandingsLists: [{ round: '5', DriverStandings: [{ positionText: '-', points: '0', wins: '0', Driver: D(3, 'Sırasız'), Constructors: [] }, { position: '2', points: '12.5', wins: '0', Driver: D(2, 'İkinci'), Constructors: [C('x'), C('y')] }, { position: '1', points: '40', wins: '1', Driver: D(1, 'Birinci'), Constructors: [C('z')] }] }] } }))!;
	assert.deepEqual([s.tur, ...s.l.map((x) => [x.s, x.p, x.soyad, x.tk])], [5, [1, 40, 'Birinci', 'z'], [2, 12.5, 'İkinci', 'y'], [0, 0, 'Sırasız', '']]);
	/* geçici takımdan dönen sürücü: listenin sonu değil, son yarış geçerlidir */
	const son = sonucOku(sonuc([{ position: '1', positionText: '1', Driver: D(2, 'İkinci'), Constructor: C('x'), laps: '1' }]), T(GP))!.l;
	assert.deepEqual(takimlar(s.l, son).map((x) => x.tk), ['z', 'x', '']); assert.deepEqual(takimlar(s.l, undefined), s.l);
	const t = puanOku(mr({ StandingsTable: { StandingsLists: [{ round: '5', ConstructorStandings: [{ position: '1', points: '80', wins: '2', Constructor: C('ferrari') }, { position: '2', points: '8', wins: '0', Constructor: C('yeni') }] }] } }))!.l;
	assert.deepEqual(t.map(takim), [{ ad: 'Ferrari', renk: '#ED1131' }, { ad: 'yeni', renk: '#8a93a6' }]);
});
test('kazananlar yarışa tarihle bağlanır', () => {
	const l = kazananOku(mr({ RaceTable: { Races: [{ date: '2027-05-02', time: '17:00:00Z', Results: [{ position: '1', Driver: D(1, 'A', 'AAA'), Constructor: C('x') }] }, { date: '2027-05-09', Results: [] }] } }))!, h = takvimOku({ races: [yaris('a', GP), yaris('b', '2027-05-09T13:00:00Z')] }, 2027) as Hafta[];
	assert.deepEqual([kazanan(l, h[0]!)?.kod, kazanan(l, h[1]!), kazanan(null, h[0]!)], ['AAA', null, null]); assert.equal(kazananOku('{}'), null);
});
test('antrenman: anahtar bir saatlik kaymaya dayanır, iptal ve deneme günü alınmaz', () => {
	const h = takvimOku({ races: [yaris('a', GP)] }, 2027)![0]!, s = (session_name: string, d: number, ek = {}): object => ({ session_name, session_key: 7, date_start: new Date(h.o[0]!.t + d).toISOString(), ...ek });
	assert.deepEqual(anahtarOku(JSON.stringify([s('Practice 1', SA), s('Day 1', 0), s('Qualifying', GUN, { is_cancelled: true })]), h), { fp1: 7 });
	assert.deepEqual(anahtarOku(JSON.stringify([s('Practice 1', 7 * GUN)]), h), {}); assert.deepEqual(anahtarOku('', h), {}); assert.equal(anahtarOku('{"detail":"x"}', h), null);
	const l = idmanOku(JSON.stringify([{ position: null, driver_number: 9, duration: null }, { position: 2, driver_number: 5, duration: 92.4725, number_of_laps: 20 }, { position: 1, driver_number: 3, duration: [93.4, 92.7, 91.156] }]), JSON.stringify([{ driver_number: 3, name_acronym: 'AAA', first_name: 'Ada', last_name: 'Örnek', team_name: 'Örnek Takım', team_colour: '1f7aec' }, { driver_number: 5, last_name: 'İki', team_colour: '"><b>' }]))!.l;
	assert.deepEqual(l.map((x) => [x.s, x.d, x.kod, x.soyad, x.z, x.renk, x.n]), [[1, 'sira', 'AAA', 'Örnek', '1:31.156', '#1f7aec', undefined], [2, 'sira', '5', 'İki', '1:32.473', undefined, 20], [0, 'yok', '9', '9', '', undefined, undefined]]);
	assert.deepEqual(idmanOku('', ''), { l: [], hiz: null }); assert.equal(idmanOku('{}', ''), null);
	assert.deepEqual([sureYaz(59.9996), sureYaz(60.05), sureYaz(119.9999)], ['1:00.000', '1:00.050', '2:00.000']);
});
test('pist yolu: kapalı, ince uzun olan yatırılır', () => {
	const u = pistYolu([[0, 0], [200, 0], [200, 1000], [0, 1000]]), k = pistYolu([[0, 0], [800, 0], [800, 1000]]);
	assert.deepEqual([u.w, u.h, k.w, k.h], [1000, 200, 800, 1000]); assert.match(k.d, /^M[\d ]+Q0 0 [\d ]+(L[\d ]+Q[\d ]+){2}Z$/); assert.doesNotMatch(u.d, /NaN|-/);
});
test('pilot fotoğrafları: her gömülü portrenin çekeni, lisansı ve NOTICE satırı var', () => {
	const oku = (y: string): string => readFileSync(new URL('../' + y, import.meta.url), 'utf8'), f = JSON.parse(oku('src/veri/f1_foto.json')) as Record<string, { k: string; a: string; y: string; l: string; u: string; d: string }>;
	const gomulu = readdirSync(new URL('../src/resim/', import.meta.url)).filter((x) => x.startsWith('y_')).map((x) => x.slice(2, -5)).sort();
	assert.deepEqual(Object.keys(f).sort(), gomulu);
	const not = oku('NOTICE.md');
	for (const [id, x] of Object.entries(f)) { assert.match(x.k, /^[A-Z]{3}$/, id); assert.ok(x.a && x.y && not.includes(x.d), id); assert.match(x.l, /^(CC BY(-SA)? [234]\.0|CC0)$/, id); assert.match(x.u, /^https:\/\/creativecommons\.org\//, id); }
	assert.equal(new Set(Object.values(f).map((x) => x.k)).size, gomulu.length);
});
