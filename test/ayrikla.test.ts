import test from 'node:test';
import eq from 'node:assert/strict';
import { ayrikla as a } from '../src/ayrikla.ts';
import { VARSAYILAN, ayarOku } from '../src/ayar.ts';
test('hızlı ekle', () => {
	eq.deepEqual(a('18:00 fizik testi yarın'), { tur: 'is', metin: 'Fizik testi', saat: '18:00', ertesi: true });
	eq.deepEqual(a('market 1.250,50 tl'), { tur: 'para', metin: 'Market', tutar: 1250.5 });
	eq.deepEqual(a('45 TL ılık çay'), { tur: 'para', metin: 'Ilık çay', tutar: 45 });
	eq.deepEqual(a('not: fikir 5'), { tur: 'not', metin: 'fikir 5' });
	eq.deepEqual(a('3 soru çöz'), { tur: 'is', metin: '3 soru çöz', saat: '', ertesi: false });
	eq.deepEqual(a('notları topla'), { tur: 'is', metin: 'Notları topla', saat: '', ertesi: false });
	eq.equal(a('  '), null); eq.equal(a('yarın'), null);
});
test('bozuk ayar varsayılana döner', () => {
	for (const h of [null, [], 'x', { yerlesim: 'a', konum: { en: 999, boy: 0 }, haber: [{ ad: 'x', url: 'javascript:1' }], ligler: [1, 'eng.1', 'eng.1'] }]) eq.equal(ayarOku(h).konum, null);
	eq.deepEqual(ayarOku({ ligler: [1, 'a', 'a'] }).ligler, ['a']);
	eq.deepEqual(ayarOku({}), VARSAYILAN);
	eq.deepEqual(ayarOku({ yerlesim: [['a', 's'], ['a', 'w'], ['b', 'q']] }).yerlesim, [['a', 's']]);
});
