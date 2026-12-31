import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dilim, goster, hesapla, islemli, seriOku, seriUrl, tusla } from '../src/veri/hesap.ts';
const bas = (s: string): string => [...s].reduce((x, k) => tusla(x, k), '');
test('işlem önceliği', () => {
	for (const [a, b] of [['2+3×4', '14'], ['2×3+4×5', '26'], ['10−4÷2', '8'], ['8÷4÷2', '1'], ['2−3−4', '−5'], ['5−−3', '8'], ['−2×−3', '6'], ['6÷−4', '−1,5'], ['7×8', '56'], ['5+', '5'], ['5+3×', '8'], ['12', '12']]) assert.equal(hesapla(a!), b, a);
});
test('yüzde telefon hesap makinesi gibi', () => {
	for (const [a, b] of [['100+10%', '110'], ['100−10%', '90'], ['200×10%', '20'], ['50%', '0,5'], ['200÷50%', '400'], ['100+10%+10%', '121'], ['50+50+10%', '110'], ['100+20×10%', '102'], ['100+10%×2', '100,2'], ['5%+5%', '0,0525'], ['−100+10%', '−110']]) assert.equal(hesapla(a!), b, a);
});
test('yuvarlama, büyük ve bozuk giriş', () => {
	for (const [a, b] of [['0,1+0,2', '0,3'], ['4,35×100', '435'], ['1÷3', '0,333333333333'], ['123456789012345+1', '123456789012346'], ['1÷10000000000000', '0,0000000000001'], ['5−5', '0'], ['0×−5', '0']]) assert.equal(hesapla(a!), b, a);
	for (const a of ['', '+', '5÷0', '0÷0', '50%7', 'abc', '5+x', '×5']) assert.equal(hesapla(a), null, a);
});
test('eksi: başta ve işlemden sonra sayının, rakamdan ve yüzdeden sonra işlemindir', () => {
	const d = (s: string): string => goster(s).replace(/\u2009/g, '_');
	for (const [a, b, c] of [['−5', '−5', '−5'], ['8−5', '3', '8_−_5'], ['8−−5', '13', '8_−_(−5)'], ['−8−−5', '−3', '−8_−_(−5)'], ['50%−1', '−0,5', '50%_−_1'], ['5,−3', '2', '5,_−_3'], ['1,5−2,5', '−1', '1,5_−_2,5'], ['2×−3−−4', '−2', '2_×_(−3)_−_(−4)']]) { assert.equal(hesapla(a!), b, a); assert.equal(d(a!), c, a); }
	assert.equal(hesapla('5−−−3'), null); assert.equal(hesapla('x−3'), null);
	assert.deepEqual(['−5', '−5−', '5−3', '−−5', '−50%'].map(islemli), [false, false, true, false, true]);
});
test('tuşlar', () => {
	for (const [a, b] of [['007', '7'], [',5', '0,5'], ['1,2,3', '1,23'], ['5+×3', '5×3'], ['5,+3', '5+3'], ['50%7', '50%×7'], ['5%%', '5%'], ['%', ''], ['+5', '5'], ['−5', '−5'], ['−+', ''], ['5−3±', '5−−3'], ['5−3±±', '5−3'], ['5−3±⌫', '5−'], ['12⌫⌫⌫', ''], ['12+3C', ''], ['5+,5', '5+0,5'], ['1234567890123456', '123456789012345']]) assert.equal(bas(a!), b, a);
	assert.equal(tusla('56', '7', true), '7'); assert.equal(tusla('56', '+', true), '56+'); assert.equal(tusla('56', ',', true), '0,'); assert.equal(tusla('56', '%', true), '56%');
	assert.ok(bas('123456789012+'.repeat(9)).length <= 61);
	assert.deepEqual(['5', '−5', '5+', '5+3', '50%'].map(islemli), [false, false, false, true, true]);
});
test('yazılış: binlik ayraç, eksi, üs', () => {
	const d = (s: string): string => s.replace(/\u2009/g, ' ');
	assert.equal(d(goster('1250000,50+−3')), '1.250.000,50 + (−3)'); assert.equal(d(goster('1250000,50×10%', false)), '1,250,000.50 × 10%');
	assert.equal(d(goster('−1234')), '−1.234'); assert.equal(d(goster('5,')), '5,'); assert.equal(goster(''), ''); assert.equal(d(goster('12+')), '12 +');
	assert.equal(d(goster('1' + '0'.repeat(30))), '1 × 10³⁰');
});
test('kur geçmişi', () => {
	assert.equal(seriUrl('USD', 'TRY', '2026-10-02'), 'https://api.frankfurter.dev/v2/rates?from=2026-10-02&base=USD&quotes=TRY');
	const g = [...Array(90)].map((_, i) => ({ date: new Date(Date.UTC(2026, 9, 3 + i)).toISOString().slice(0, 10), base: 'USD', quote: 'TRY', rate: 40 + i / 10 }));
	const s = seriOku(JSON.stringify([...g.slice(5), ...g.slice(0, 5), { date: 'x', rate: 1 }, { date: '2026-11-11', rate: 0 }, null]))!;
	assert.deepEqual([s.g.length, s.g[0], s.g.at(-1), s.d[0]], [90, '2026-10-03', '2026-12-31', 40]);
	assert.deepEqual([dilim(s, 30)!.g[0], dilim(s, 30)!.g.length], ['2026-12-01', 31]);
	assert.equal(dilim(s, 90, true, 2)!.d[0], 0.05);
	assert.deepEqual(seriOku(''), { g: [], d: [] }); assert.equal(dilim(seriOku('')!, 90), null); assert.equal(dilim(seriOku(JSON.stringify(g.slice(0, 4)))!, 90), null);
	assert.equal(seriOku('<html>'), null); assert.equal(seriOku('{"status":422}'), null);
});
