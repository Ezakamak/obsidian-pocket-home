import test from 'node:test';
import eq from 'node:assert/strict';
import { EN, TR, oku, uygun } from '../src/veri/gunluk.ts';
import { ayOzeti, harcamaOzeti, seri } from '../src/veri/gunluk_ozet.ts';

const iso = (y: number, a: number, g: number): string => `${y}-${String(a + 1).padStart(2, '0')}-${String(g).padStart(2, '0')}`;
/* gün -> notun metni; gerçekte olduğu gibi metinden okunur */
const kasa = (n: Record<string, string>) => (y: number, a: number, g: number) => { const m = n[iso(y, a, g)] ?? ''; return oku(m, uygun(m, TR)).harcamalar; };
const h = (...s: string[]): string => `## Harcama\n${s.map((x) => '- ' + x).join('\n')}\n`;

test('seri: bugün işaretlenmediyse dünden sayılır, gün bitmeden bozulmaz', () => {
	eq.deepEqual(seri([1, 1, 1, 0, 1]), { n: 3, dayandi: false });
	eq.deepEqual(seri([0, 1, 1, 0, 1]), { n: 2, dayandi: false });
	eq.deepEqual(seri([0, 0, 1]), { n: 0, dayandi: false });
	eq.deepEqual(seri([0, 1, 1]), { n: 2, dayandi: true }); eq.deepEqual(seri([1]), { n: 1, dayandi: true });
	eq.deepEqual(seri([]), { n: 0, dayandi: false }); eq.deepEqual(seri([0]), { n: 0, dayandi: false });
});
test('ay özeti: kalemler birleşir, kuruş kaymaz, eski biçimler okunur', () => {
	const o = ayOzeti(2027, 0, kasa({ '2027-01-03': h('market: 0,10 TL', 'Market: 0,20 TL'), '2027-01-05': '## Spending\n- Market: 1,250.50 USD\n- Kahve: 45\n', '2027-01-31': h('Kira: 1.000 ₺') }));
	eq.equal(o.gunler.length, 31); eq.equal(o.gunler[2], 0.3); eq.equal(o.gunler[4], 1295.5); eq.equal(o.toplam, 2295.8);
	eq.deepEqual(o.kalemler, [{ ad: 'Market', tutar: 1250.8, adet: 3 }, { ad: 'Kira', tutar: 1000, adet: 1 }, { ad: 'Kahve', tutar: 45, adet: 1 }]);
	eq.equal(EN.harcama, 'Spending');
});
test('büyük I ve İ aynı kalemde kalır', () => { eq.deepEqual(ayOzeti(2027, 0, kasa({ '2027-01-01': h('ILIK SÜT: 1', 'ılık süt: 2', 'İçecek: 3', 'içecek: 4') })).kalemler.map((k) => [k.ad, k.tutar]), [['içecek', 7], ['ılık süt', 3]]); });
test('harcama özeti: fark, kalan, günlük pay', () => {
	const n = kasa({ '2026-12-02': h('a: 300'), '2026-12-18': h('a: 100'), '2026-12-19': h('a: 999'), '2027-01-01': h('a: 250'), '2027-01-18': h('b: 50'), '2027-01-19': h('ileri: 70') });
	const o = harcamaOzeti(new Date(2027, 0, 18, 12), 1000, n);
	eq.equal(o.bu.toplam, 300); eq.equal(o.gecen.toplam, 1399); eq.equal(o.fark, -100); eq.equal(o.kalan, 700); eq.equal(o.kalanGun, 14); eq.equal(o.pay, 50); eq.equal(o.ortalama, 17);
	eq.equal(harcamaOzeti(new Date(2027, 0, 18, 12), 0, n).kalan, null);
	const a = harcamaOzeti(new Date(2027, 0, 18, 12), 200, n); eq.equal(a.kalan, -100); eq.equal(a.pay, null);
});
test('ay sınırları: ayın son günü, şubat, ocaktan aralığa, geçen ay kaydı yokken', () => {
	const s = harcamaOzeti(new Date(2027, 0, 31, 12), 100, kasa({})); eq.equal(s.kalanGun, 1); eq.equal(s.pay, 100); eq.equal(s.fark, null); eq.equal(s.gecen.yil, 2026); eq.equal(s.gecen.ay, 11);
	/* 31 Mart: şubat 28 gün, karşılaştırma bütün şubatladır */
	eq.equal(harcamaOzeti(new Date(2027, 2, 31, 12), 0, kasa({ '2027-02-28': h('a: 10'), '2027-03-31': h('a: 25') })).fark, 15);
	eq.equal(harcamaOzeti(new Date(2027, 2, 1, 12), 0, kasa({ '2027-02-28': h('a: 10') })).fark, 0);
	eq.equal(harcamaOzeti(new Date(2028, 1, 1, 12), 0, kasa({})).bu.gunler.length, 29);
});
