import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dilSec } from '../src/dil.ts';
import { isaretle, listeOku, sil } from '../src/veri/gunluk.ts';
import { type Hamle, type Sayim, adimlar, ayir, bugunku, geriKoy, hamleler, kucuk, onde, oyuncular, say, siklar, sureYaz, toplam, turYaz, tutarAyir } from '../src/veri/liste.ts';
dilSec('tr');
test('tutar satırın sonundan ayrılır, birimi olmayan sayı tutar değildir', () => {
	const t = (s: string): unknown[] => Object.values(tutarAyir(s));
	assert.deepEqual(t('Yumurta 85 TL'), ['Yumurta', 85, 'TL']); assert.deepEqual(t('Zeytinyağı: 1.250,50 ₺'), ['Zeytinyağı', 1250.5, 'TL']); assert.deepEqual(t('2 kg elma 60tl'), ['2 kg elma', 60, 'TL']);
	assert.deepEqual(t('Milk $3.50'), ['Milk', 3.5, 'USD']); assert.deepEqual(t('Bread 12.50 eur'), ['Bread', 12.5, 'EUR']);
	assert.deepEqual(t('Yumurta 15'), ['Yumurta 15', 0, '']); assert.deepEqual(t('Blade Runner 2049'), ['Blade Runner 2049', 0, '']); assert.deepEqual(t('Atl'), ['Atl', 0, '']); assert.deepEqual(t('85 TL'), ['85 TL', 85, 'TL']);
});
test('tutar bir sayının ortasından başlamaz', () => {
	const t = (s: string): unknown[] => Object.values(tutarAyir(s)), yok = (s: string): unknown[] => [s, 0, ''];
	for (const s of ['.5 TL', ',5 TL', 'Ekmek,85 TL', 'Ekmek.85 TL', '5$3', '5,$3', 'Süt 1.$3']) assert.deepEqual(t(s), yok(s), s);
	assert.deepEqual(t('Ekmek, 85 TL'), ['Ekmek', 85, 'TL']); assert.deepEqual(t('Ekmek85 TL'), ['Ekmek', 85, 'TL']); assert.deepEqual(t('Süt–85 TL'), ['Süt', 85, 'TL']); assert.deepEqual(t('Milk$3'), ['Milk', 3, 'USD']);
	assert.deepEqual(t('$3'), ['$3', 3, 'USD']); assert.deepEqual(t('5 $3'), ['5', 3, 'USD']); assert.deepEqual(t('Un 2,5 85 TL'), ['Un 2,5', 85, 'TL']); assert.deepEqual(t(' - 1.250,50 ₺ '), [' - 1.250,50 ₺ ', 1250.5, 'TL']);
});
test('toplam: para birimleri karışmaz', () => {
	assert.equal(toplam(['Yumurta 85,50 TL', 'Süt', 'Yağ 420 TL']), '505,50 TL'); assert.equal(toplam(['a 5 TL', 'b 3 eur']), '5 TL + 3 EUR'); assert.equal(toplam(['Süt']), '');
});
test('silinen satırlar eski yerine döner, not bire bir aynı kalır', () => {
	for (const m of ['# Alışveriş\n\n- [ ] Süt\nserbest yazı\n\t- [x] Ekmek\n- [ ] Süt\n\nson\n', 'a\r\n- [ ] Süt\r\n- [x] Ekmek\r\nson\r\n', '- [ ] a\n- [ ] b']) {
		const l = listeOku(m); assert.ok(l.length > 1);
		for (const g of [[l[0]!], l]) { const y = g.reduceRight<string | null>((s, q) => (s === null ? null : sil(s, q)), m); assert.ok(y !== null && y !== m); assert.equal(geriKoy(y!, g), l.length === g.length && !y!.trim() ? geriKoy(y!, g) : m); }
	}
	assert.equal(isaretle('- [ ] Süt\r\nx\r\n', listeOku('- [ ] Süt\r\nx\r\n')[0]!, true), '- [x] Süt\r\nx\r\n');
});
test('öneri gerçek sayımdan: en az iki kez eklenen, açık olmayan', () => {
	let g: Sayim[] = [];
	for (const [t, s] of [['Süt 40 TL', 1], ['süt 45 TL', 2], ['Ekmek', 3], ['Peynir', 4], ['Ekmek', 5], ['EKMEK', 6]] as [string, number][]) g = say(g, t, s);
	assert.deepEqual(g, [['EKMEK', 3, 6], ['Peynir', 1, 4], ['süt', 2, 2]]);
	const m = [{ t: 'Çay', ok: true }, { t: 'Çay 90 TL', ok: true }, { t: 'Dune', ok: true }];
	assert.deepEqual(siklar(m, g), ['EKMEK', 'süt', 'Çay 90 TL'.slice(0, 3)]);
	assert.deepEqual(siklar([...m, { t: 'ekmek 12 TL', ok: false }], g), ['süt', 'Çay']);
	assert.deepEqual(siklar(m, g, 'd'), ['Dune']); assert.deepEqual(siklar(m, g, 'pey'), ['Peynir']); assert.deepEqual(siklar([], []), []);
	assert.equal(kucuk('IŞIK  Ampul 30 TL'), 'ışık ampul'); assert.equal(say(Array.from({ length: 80 }, (_, i): Sayim => ['x' + i, 1, i]), 'y', 1).length, 60);
});
test('gidişat: bugünkü sayıdan geriye, art arda dokunuş tek adım', () => {
	const g: Hamle[] = [[0, 1, 10], [0, 1, 11], [1, 5, 60], [0, -1, 100], [0, 1, 200]];
	assert.deepEqual(adimlar([2, 5], g), [[0, 0], [2, 0], [2, 5], [1, 5], [2, 5]]); assert.deepEqual(adimlar([7, 3], []), [[7, 3]]); assert.deepEqual(g[0], [0, 1, 10]);
	/* kırpılmış geçmiş: başlangıç sıfır değildir ama son doğru */
	assert.deepEqual(adimlar([50, 40], [[1, 10, 5]]), [[50, 30], [50, 40]]);
	assert.deepEqual(onde([3, 9, 4]), [1, 5]); assert.deepEqual(onde([9, 9, 4]), [-1, 0]); assert.deepEqual(onde([-3, -1]), [1, 2]);
	const a = ayir([.5, .5, .98, 1], .2); assert.ok(a.every((v) => v >= 0 && v <= 1)); assert.deepEqual([...a].sort(), a); for (let i = 1; i < 4; i++) assert.ok(a[i]! - a[i - 1]! >= .199);
});
test('eski ve bozuk skor kaydı', () => {
	const ilk: [string, number][] = [['Biz', 0], ['Onlar', 0]];
	assert.deepEqual(oyuncular([['Ali', 3], ['Ece', 5]], ilk), [['Ali', 3], ['Ece', 5]]); assert.deepEqual(oyuncular(null, ilk), ilk); assert.deepEqual(oyuncular([['a', 'x'], [null, '4'], 5], ilk), [['a', 0], ['', 4]]);
	assert.deepEqual(hamleler([[0, 1, 2], [5, 1, 2], 'x', [0, null, 1], [1, 2]], 2), [[0, 1, 2]]); assert.equal(hamleler(Array(500).fill([0, 1, 2]), 2).length, 200);
});
test('saat: pomodoro turları güne göre, son süreler', () => {
	const t = new Date(2027, 0, 1, 10, 30).getTime(), h = turYaz(undefined, t, 25), i = turYaz(h, t + 36e5, 24.6);
	assert.deepEqual(bugunku(i, t).map((q) => q[1]), [25, 25]); assert.deepEqual(bugunku(i, t + 864e5), []); assert.equal(turYaz(i, t + 864e5, 25).l.length, 1); assert.equal(turYaz(i, t, .4), i); assert.deepEqual(bugunku(undefined, t), []);
	assert.deepEqual(sureYaz([300, 60, 90, 45], 60), [60, 300, 90, 45]); assert.deepEqual(sureYaz(undefined, 5), [5]);
});
