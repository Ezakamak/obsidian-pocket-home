import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OLCU, aci, agirlik, agirliktan, dokunTempo, faz, izYolu, tempo, tempoAdi, vurgu, vurguCevir } from '../src/veri/ritim.ts';
test('tempo sınırları ve bozuk kayıt', () => {
	assert.deepEqual([tempo(12), tempo(999), tempo('90'), tempo(undefined), tempo('x'), tempo(0)], [40, 220, 90, 100, 100, 100]);
	assert.deepEqual([40, 60, 76, 100, 108, 120, 156, 176, 220].map(tempoAdi), ['Largo', 'Adagio', 'Andante', 'Andante', 'Moderato', 'Allegro', 'Vivace', 'Presto', 'Presto']);
});
test('dokunarak bulma', () => {
	assert.equal(dokunTempo([0, 500]), null); assert.equal(dokunTempo([0, 500, 1000]), 120); assert.equal(dokunTempo([0, 610, 1190, 1800]), 100); assert.equal(dokunTempo([5, 5, 5]), null);
});
test('ölçü ve vurgu: kayıt uymazsa ölçünün kendi vurgusu', () => {
	for (const [k, v] of Object.entries(OLCU)) assert.equal(v.length, +k[0]!);
	assert.equal(vurgu('3/4'), '100'); assert.equal(vurgu('3/4', '011'), '011'); assert.equal(vurgu('3/4', '1000'), '100'); assert.equal(vurgu('6/8', 'x00100'), '100100'); assert.equal(vurgu('4/4', 5), '1000');
	assert.equal(vurguCevir('1000', 2), '1010'); assert.equal(vurguCevir('1010', 0), '0010');
});
test('ağırlık hızla aşağı iner, yerinden aynı hıza dönülür', () => {
	let o = 1; for (let b = 40; b <= 220; b += 5) { assert.ok(agirlik(b) < o); o = agirlik(b); assert.equal(agirliktan(o), b); }
	assert.equal(agirliktan(2), 40); assert.equal(agirliktan(-1), 220);
	assert.ok(Math.abs((agirlik(40) - agirlik(80)) - (agirlik(80) - agirlik(160))) < 1e-9);
});
test('sarkaç vuruşta ortada, tempo ortada değişse de sıçramaz', () => {
	const l = [{ n: 0, t: 1, i: 0 }, { n: 1, t: 1.6, i: 1 }, { n: 2, t: 2.2, i: 2 }];
	assert.equal(faz(l, 2.8, 0.9), null); assert.deepEqual(faz(l, 2.8, 1), { f: 0, i: 0 }); assert.ok(Math.abs(faz(l, 2.8, 1.9)!.f - 1.5) < 1e-9); assert.ok(Math.abs(faz(l, 2.4, 2.3)!.f - 2.5) < 1e-9);
	for (const f of [0, 1, 2, 7]) assert.ok(Math.abs(aci(f, 30)) < 1e-9);
	assert.ok(aci(0.5, 30) === 30 && aci(1.5, 30) === -30);
	/* 100'den 180'e geçerken ardışık karelerin arası büyümez */
	const v = [...Array(12)].map((_, k) => ({ n: k, t: k < 6 ? k * 0.6 : 3 + (k - 5) / 3, i: k % 4 })); let o = 0;
	for (let t = 0; t < 4.5; t += 1 / 60) { const a = aci(faz(v, 9, t)!.f, 30); assert.ok(Math.abs(a - o) < 5.5, `${t}: ${o} → ${a}`); o = a; }
});
test('sapma izi: eski ölçüm düşer, ses kesilince ve nota değişince çizgi kopar', () => {
	assert.equal(izYolu([], 0, 4000), '');
	assert.equal(izYolu([{ t: 0, s: 1, n: 57 }, { t: 6000, s: -20, n: 57 }, { t: 6045, s: -10, n: 57 }, { t: 6090, s: 80, n: 59 }, { t: 8000, s: 0, n: 59 }], 8000, 4000), 'M30.0 50.0L40.0 48.9M100.0 47.8M50.0 0.0');
});
