import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PitchDetector } from '../src/veri/pitch.ts';
import { CALGILAR, Takip, aralik, midi, notaAdi, sent, siklik, yakin } from '../src/veri/akortlar.ts';
const SR = 48000, N = 4096;
let tohum = 1; const rast = (): number => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
/* çekilmiş tel: harmonikleri ayrı ayrı söner; telefon mikrofonu 80 Hz altını zayıf duyar; üstünde hışırtı ve 50 Hz uğultu */
const tel = (f: number, ugultu = 0.002): Float32Array => {
	const d = new Float32Array(SR);
	for (let k = 1; k * f < 9000 && k <= 24; k++) {
		const w = 2 * Math.PI * k * f / SR, p = rast() * 6.28, a = 0.12 * Math.abs(Math.sin(Math.PI * k * 0.17)) / k * (k * f < 80 ? 0.12 : k * f < 140 ? 0.45 : 1), s = 1.6 / (1 + k * 0.25) * SR;
		for (let i = 0; i < d.length; i++) d[i]! += a * Math.sin(w * i + p) * Math.exp(-i / s);
	}
	for (let i = 0; i < d.length; i++) d[i]! += (rast() - 0.5) * 0.002 + ugultu * Math.sin(2 * Math.PI * 50 * i / SR);
	return d;
};
test('nota adları ve sıklıklar', () => {
	assert.equal(midi('A4'), 69); assert.equal(midi('F#3'), 54);
	assert.deepEqual([notaAdi(57, false), notaAdi(57, true)], [{ ad: 'La', oktav: 3 }, { ad: 'A', oktav: 3 }]);
	assert.ok(Math.abs(siklik(midi('E2')) - 82.407) < 0.01); assert.ok(Math.abs(siklik(57, 432) - 216) < 1e-9);
	assert.equal(yakin(223, [midi('A3'), midi('D4')]).n, 57); assert.ok(Math.abs(yakin(440 * 2 ** (10 / 1200), []).sent - 10) < 1e-6);
});
test('her çalgının her teli bulunur, sapma 3 sentin altında', () => {
	const b = new PitchDetector(N, SR);
	for (const c of CALGILAR) for (const d of c.duzen) for (const t of d.tel) for (const kay of [-35, 0, 20]) {
		const h = d.tel.map(midi), f = siklik(midi(t)) * 2 ** (kay / 1200), s = tel(f), ara = aralik(h, 440, null), tk = new Takip();
		let son = 0;
		for (let i = 2400; i + N < s.length; i += 2160) { const r = b.detect(s.subarray(i, i + N), ara); if (r && r.clarity > 0.86) son = tk.ekle(r.frequency, i / 48); }
		assert.ok(son, `${c.ad} ${d.ad} ${t} duyulmadı`);
		const y = yakin(son, h);
		assert.equal(y.n, midi(t), `${c.ad} ${d.ad} ${t}`); assert.ok(Math.abs(y.sent - kay) < 3, `${c.ad} ${t} ${kay}: ${y.sent.toFixed(1)}`);
	}
});
test('tek sıçrama atılır, kalıcı değişim izlenir, tam olması için beklenir', () => {
	const t = new Takip();
	for (let i = 0; i < 6; i++) t.ekle(220, i * 45);
	assert.equal(t.ekle(110, 300), 220); assert.equal(t.ekle(220, 345), 220);
	assert.equal(t.ekle(293.7, 400), 220); t.ekle(293.6, 445); assert.ok(Math.abs(sent(t.ekle(293.7, 490), 293.7)) < 1);
	assert.equal(t.tam(1, 500), false); assert.equal(t.tam(1, 900), false); assert.equal(t.tam(1, 1100), true); assert.equal(t.tam(9, 1150), false);
});
