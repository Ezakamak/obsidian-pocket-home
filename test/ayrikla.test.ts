import test from 'node:test';
import eq from 'node:assert/strict';
import { ayrikla as a } from '../src/ayrikla.ts';
import { VARSAYILAN, ayarOku } from '../src/ayar.ts';
test('hızlı ekle', () => {
	eq.deepEqual(a('18:00 fizik testi yarın'), { tur: 'is', metin: 'Fizik testi', saat: '18:00', gun: 1 });
	eq.deepEqual(a('market 1.250,50 tl'), { tur: 'para', metin: 'Market', tutar: 1250.5 });
	eq.deepEqual(a('45 TL ılık çay'), { tur: 'para', metin: 'Ilık çay', tutar: 45 });
	eq.deepEqual(a('not: fikir 5'), { tur: 'not', metin: 'fikir 5' });
	eq.deepEqual(a('3 soru çöz'), { tur: 'is', metin: '3 soru çöz', saat: '', gun: null });
	eq.deepEqual(a('notları topla'), { tur: 'is', metin: 'Notları topla', saat: '', gun: null });
	const p = new Date(2026, 11, 31, 21), b = (q: string): unknown[] => { const r = a(q, p); return r?.tur === 'is' ? [r.metin, r.saat, r.gun] : [r]; };
	for (const [q, ...x] of [
		['salı 15:00 dişçi', 'Dişçi', '15:00', 5], ['cuma günü akşam 8\'de maç', 'Maç', '20:00', 1], ['perşembe rapor', 'Rapor', '', 7], ['haftaya salı sınav', 'Sınav', '', 12],
		['3 ocak sınav', 'Sınav', '', 3], ['15 mart 9.30 toplantı', 'Toplantı', '09:30', 74], ['öbür gün kargo', 'Kargo', '', 2], ['bugün saat 7\'de koşu', 'Koşu', '07:00', 0], ['sabah 8 ilaç', 'Ilaç', '08:00', null],
		['pazar alışverişi', 'Pazar alışverişi', '', null], ['piknik pazar', 'Piknik', '', 3], ['pazar 14:00 piknik', 'Piknik', '14:00', 3], ['30 şubat x', '30 şubat x', '', null], ['100 şınav', '100 şınav', '', null],
		['friday 6pm gym', 'Gym', '18:00', 1], ['call mom tomorrow at 9:15 am', 'Call mom', '09:15', 1], ['dentist on jan 4', 'Dentist', '', 4], ['gece 11 ilaç', 'Ilaç', '23:00', null],
	] as [string, ...unknown[]][]) eq.deepEqual(b(q).map((v) => (v === 'İlaç' ? 'Ilaç' : v)), x, q);
	eq.equal(a('  '), null); eq.equal(a('yarın'), null);
});
test('bozuk ayar varsayılana döner', () => {
	for (const h of [null, [], 'x', { yerlesim: 'a', konum: { en: 999, boy: 0 }, haber: [{ ad: 'x', url: 'javascript:1' }], ligler: [1, 'eng.1', 'eng.1'] }]) eq.equal(ayarOku(h).konum, null);
	eq.deepEqual(ayarOku({ ligler: [1, 'a', 'a'] }).ligler, ['a']);
	eq.deepEqual(ayarOku({}), VARSAYILAN);
	eq.deepEqual(ayarOku({ yerlesim: [['a', 's'], ['a', 'w'], ['b', 'q']] }).yerlesim, [['a', 's']]);
});
