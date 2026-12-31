import { test } from 'node:test';
import eq from 'node:assert/strict';
import { ayEvresi, uzanim } from '../src/veri/ay.ts';
/* Tutulmalar evre anını bağımsız olarak verir: güneş tutulması yeni ayda, ay tutulması dolunayda olur. */
const yakin = (t: string, h: number): void => { const f = Math.abs(((uzanim(Date.parse(t)) - h + 540) % 360) - 180); eq.ok(f < 1.6, `${t}: ${f}`); };
test('evre bilinen tutulmalarla tutar', () => {
	yakin('2024-04-08T18:18Z', 0); yakin('2026-08-12T17:46Z', 0); yakin('2027-08-02T10:07Z', 0); yakin('1999-08-11T11:03Z', 0);
	yakin('2025-03-14T06:59Z', 180); yakin('2026-03-03T11:34Z', 180); yakin('2025-09-07T18:12Z', 180);
});
test('31 Aralık 2026 akşamı son dördün', () => {
	const e = ayEvresi(Date.parse('2026-12-31T16:35Z')); eq.equal(e.artan, false); eq.ok(e.yuzde > 38 && e.yuzde < 56, String(e.yuzde)); eq.ok(e.dolunay > Date.parse('2027-01-21') && e.dolunay < Date.parse('2027-01-24')); eq.ok(e.yeniay > Date.parse('2027-01-06') && e.yeniay < Date.parse('2027-01-09')); console.log(e);
});
