import test from 'node:test';
import eq from 'node:assert/strict';
import { acikMi, gorevCoz } from '../src/veri/gorev.ts';
import { TR, ekle, gorevSatiri, harcamaSatiri, isaretle, notOzeti, oku, sayi, sil } from '../src/veri/gunluk.ts';
import { kartlar } from '../src/veri/kartoku.ts';

/* planda görünen satırlar: kutular gorev.ts ile çözülür, iptal edilen sayılmaz */
const isler = (m: string) => oku(m, TR).kutular.flatMap((g) => { const c = gorevCoz(g.ham)!; return acikMi(c) || c.durum === 'bitti' ? [{ ...g, saat: c.saat, metin: c.metin, bitti: c.durum === 'bitti' }] : []; });
const NOT = `---\nmood: 4\n# yorum: başlık değil\n---\n# Bugün\n\nSerbest yazı.\n\n## Plan\n- [ ] 9:05 Ekmek al\n- [x] Fizik testi\n- [-] iptal\n\n### Alt\n- [ ] alt iş\n\n## Harcama\n- Market: 1.250,50 TL\n- Not: yarın öde\n\n\`\`\`\n- [ ] kod\n## Plan\n\`\`\`\n`;
test('günü okur', () => {
	const g = oku(NOT, TR);
	eq.deepEqual(isler(NOT).map((x) => [x.saat, x.metin, x.bitti]), [['09:05', 'Ekmek al', false], ['', 'Fizik testi', true], ['', 'alt iş', false]]);
	eq.deepEqual(g.harcamalar.map((x) => [x.ad, x.tutar]), [['Market', 1250.5]]);
});
test('alışkanlık ve harcama başlığındaki onay kutusu ancak tarihi varsa görevdir', () => {
	const g = oku('## Alışkanlık\n- [ ] Vitamin 📅 2027-01-07\n- [x] Spor\n## Harcama\n- [ ] Kirayı yatır 📅 2027-01-08\n- Market: 50 TL\n## Plan\n- [ ] a\n', TR);
	eq.deepEqual(g.kutular, [{ satir: 1, ham: '- [ ] Vitamin 📅 2027-01-07', tarihli: true }, { satir: 4, ham: '- [ ] Kirayı yatır 📅 2027-01-08', tarihli: true }, { satir: 7, ham: '- [ ] a' }]);
	eq.deepEqual([g.aliskanliklar.map((x) => x.bitti), g.harcamalar.length], [[false, true], 1]);
});
test('sayılar', () => {
	for (const [a, b] of [['1.250,50', 1250.5], ['1,250.50', 1250.5], ['12,5', 12.5], ['12.5', 12.5], ['1.250', 1250], ['45', 45]] as const) eq.equal(sayi(a), b, a);
	eq.ok(Number.isNaN(sayi('1.2.3')));
});
test('ekleme başka satırı bozmaz', () => {
	const y = ekle(NOT, 'Plan', gorevSatiri('Su  al\nhemen', '18:00'));
	const once = NOT.split('\n'), sonra = y.split('\n');
	const i = sonra.indexOf('- [ ] 18:00 Su al hemen');
	eq.equal(sonra[i - 1], '- [-] iptal');
	sonra.splice(i, 1);
	eq.deepEqual(sonra, once);
	eq.equal(isler(y).find((x) => x.saat === '18:00')?.metin, 'Su al hemen');
});
test('başlık yoksa açar', () => {
	eq.equal(ekle('', 'Plan', '- [ ] a'), '## Plan\n- [ ] a\n');
	eq.equal(ekle('yazı\n', 'Plan', '- [ ] a'), 'yazı\n\n## Plan\n- [ ] a\n');
	eq.equal(ekle('## Plan', 'Plan', '- [ ] a'), '## Plan\n- [ ] a\n');
	eq.equal(ekle('## Plan\n## Son\n', 'Plan', '- [ ] a'), '## Plan\n- [ ] a\n\n## Son\n');
});
test('windows satır sonu korunur', () => {
	eq.equal(ekle('## Plan\r\n- [ ] a\r\n', 'Plan', '- [ ] b'), '## Plan\r\n- [ ] a\r\n- [ ] b\r\n');
	const m = '## Plan\r\n- [ ] a\r\n', g = isler(m)[0]!;
	eq.equal(isaretle(m, g, true), '## Plan\r\n- [x] a\r\n');
});
test('işaretleme kayan satırı bulur, belirsizse yazmaz', () => {
	const g = isler(NOT)[0]!;
	eq.match(isaretle('yeni\n' + NOT, g, true)!, /- \[x\] 9:05 Ekmek al/);
	eq.equal(isaretle('başka', g, true), null);
	eq.equal(isaretle('x\n- [ ] a\n- [ ] a', { satir: 0, ham: '- [ ] a' }, true), null);
	eq.ok(!sil(NOT, g)!.includes('Ekmek'));
});
test('harcama gidiş dönüş', () => {
	const m = ekle('', TR.harcama, harcamaSatiri('Çay: demli', 1250.5));
	eq.deepEqual(oku(m, TR).harcamalar.map((x) => [x.ad, x.tutar]), [['Çay demli', 1250.5]]);
});
test('kartlar', () => {
	eq.deepEqual(kartlar('a :: b\n- soru iki :: cevap\nstd::vector\n```\nx :: y\n```'), [{ soru: 'a', cevap: 'b' }, { soru: 'soru iki', cevap: 'cevap' }]);
});
test('özet: işaretler silinir, iki yanı boş tek işaret yazıdır', () => {
	for (const [a, b] of [['**kalın** ve _eğik_', 'kalın ve eğik'], ['3 * 4 = 12', '3 * 4 = 12'], ['3* 4', '3 4'], ['3 *4', '3 4'], ['a ** b', 'a  b'], ['a *** b', 'a  b'], ['a ***** b', 'a  b'], ['a * * b', 'a * * b'], ['a =', 'a ='], ['a=', 'a'], ['= a', '= a'], ['~~x~~ `kod`', 'x kod'], ['2*3*4', '234']]) eq.equal(notOzeti(a!), b, a);
});
