import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onHamle } from '../src/veri/onhamle.ts';
import { dunyaMaclari } from '../src/veri/ag.ts';
const s = (l: string[]): string => [...l].sort().join(' ');
test('ön hamle kareleri', () => {
	assert.equal(s(onHamle('p', 'w', 'e2')), 'd3 e3 e4 f3');
	assert.equal(s(onHamle('p', 'b', 'a7')), 'a5 a6 b6');
	assert.equal(s(onHamle('p', 'w', 'e4')), 'd5 e5 f5');
	assert.equal(s(onHamle('n', 'w', 'g1')), 'e2 f3 h3');
	assert.equal(s(onHamle('k', 'w', 'e1')), 'c1 d1 d2 e2 f1 f2 g1');
	assert.equal(s(onHamle('k', 'b', 'e1')), 'd1 d2 e2 f1 f2');
	assert.equal(onHamle('r', 'w', 'a1').length, 14);
	assert.equal(onHamle('q', 'b', 'd4').length, 27);
	assert.equal(onHamle('b', 'b', 'd4').length, 13);
});
test('dünya maçları: tarihli istek geçmezse tarihsiz denenir, ikisi de olmazsa neden söylenir', async () => {
	const l: string[] = [], g = new Date('2026-12-31T21:00:00');
	assert.deepEqual(await dunyaMaclari(async (u) => { l.push(u); if (u.includes('dates')) throw new Error('HTTP 400'); return '{"events":[]}'; }, g), []);
	assert.equal(l.length, 2);
	await assert.rejects(dunyaMaclari(async () => { throw new Error('HTTP 503'); }, g), /503/);
});
