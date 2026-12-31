import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { alan, dizi, hataya, jsonOku, tamSayi, yaziya } from '../src/veri/json.ts';
import { dunyaMaclari, macOku } from '../src/veri/ag.ts';
import { epicOku, fabCek } from '../src/veri/epic.ts';
test('alan: eksik ya da başka türdeki basamak hata vermez', () => {
	const x = jsonOku('{"a":[{"b":0}],"c":"yazı","d":null}');
	assert.equal(alan(x, 'a', 0, 'b'), 0); assert.equal(alan(x), x);
	for (const y of [['a', 1, 'b'], ['c', 'b', 'e'], ['d', 'b'], ['yok', 0]]) assert.equal(alan(x, ...y), undefined);
	for (const y of [null, undefined, 5, true]) assert.equal(alan(y, 'a', 'b'), undefined);
	assert.equal(jsonOku('<html>'), null); assert.equal(jsonOku(''), null);
	assert.deepEqual([dizi([1]), dizi({ length: 1 }), dizi(null)], [[1], [], []]);
	assert.deepEqual([3, 3.5, '3', null].map(tamSayi), [true, false, false, false]);
});
test('yaziya: tek değerli dizi açılır, nesne yazıya dökülmez', () => { assert.deepEqual([5, 'a', ['a'], ['a', 2], true, null, undefined, {}, [{}]].map(yaziya), ['5', 'a', 'a', 'a,2', 'true', '', '', '', '']); });
test('bağlantı hatasının iletisi korunur', async () => {
	const e = new TypeError('kopuk');
	assert.equal(hataya(e), e); assert.equal(hataya('zaman aşımı').message, 'zaman aşımı');
	await assert.rejects(dunyaMaclari(() => Promise.reject(e)), e); await assert.rejects(fabCek(() => Promise.reject(e)), e);
});
test('yarım yanıt: eksik alan varsayılana döner', () => {
	const m = macOku(JSON.stringify({ events: [null, 5, { competitions: [{ competitors: [{ homeAway: 'home' }, null, { homeAway: 'away', team: 'x', score: 2 }], details: [null, { redCard: true }] }] }] }), 'tur.1')!;
	assert.equal(m.length, 1); assert.deepEqual([m[0]!.dep.gol, m[0]!.ev.renk, m[0]!.durum, m[0]!.zaman, m[0]!.olaylar], ['2', '#3a4a6b', 'once', 0, [{ d: '', ad: '–', tur: 'kir', ev: true }]]);
	assert.deepEqual(epicOku('{"data":{"Catalog":{"searchStore":{"elements":[null,{"title":"A"},{"title":"B","promotions":{"promotionalOffers":[null,{"promotionalOffers":[null,{}]}]}}]}}}}'), []);
});
/* Safari 16.4'ten önce böyle bir ifade dosyanın tamamını okunmaz yapar. */
test('düzenli ifadelerde geriye bakış yok', () => {
	const K = new URL('../src/', import.meta.url), l = (readdirSync(K, { recursive: true }) as string[]).filter((f) => /\.(js|ts)$/.test(f) && !f.startsWith('satranc/'));
	assert.ok(l.length > 40); assert.deepEqual(l.filter((f) => /\(\?<[=!]/.test(readFileSync(new URL(f, K), 'utf8'))), []);
});
