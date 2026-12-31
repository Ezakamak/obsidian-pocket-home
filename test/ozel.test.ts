import test from 'node:test';
import eq from 'node:assert/strict';
import { ULKELER, dunyada, siradaki, ulkede, uluslararasi } from '../src/veri/ozel.ts';
test('Türkiye günleri', () => {
	const t = (g: string): string[] => ulkede(g, ['TR']).map((x) => x.ad);
	eq.deepEqual(t('2027-01-01'), ['Yılbaşı']);
	eq.deepEqual(['2027-03-08', '2027-03-09', '2027-03-11', '2027-03-12'].map((g) => t(g).length), [0, 1, 1, 0]);
	eq.deepEqual(['2027-05-16', '2027-05-19'].map((g) => t(g).includes('Kurban Bayramı')), [true, true]);
	eq.deepEqual(t('2027-11-10'), ["Atatürk'ü Anma Günü"]);
	eq.deepEqual(t('2027-02-03'), []);
	eq.deepEqual(siradaki('2026-12-31', ['TR']), { ad: 'Yılbaşı', gun: 1 });
	eq.equal(siradaki('2027-01-01', []), null);
});
test('dünya', () => {
	eq.ok(ULKELER.length > 200);
	eq.ok(dunyada('2027-01-01')[0]!.ulkeler.length > 100);
	eq.ok(dunyada('2027-07-04').some((x) => x.ulkeler.includes('US')));
	eq.ok(dunyada('2050-12-25').length > 0);
	/* yılda iki Ramazan Bayramı ve yıl sonuna taşan bayram */
	eq.deepEqual(['2033-01-02', '2033-12-23'].map((g) => ulkede(g, ['TR']).length), [1, 1]);
});
test('kayan günler', () => {
	eq.ok(uluslararasi('2027-05-09').includes('Anneler Günü')); eq.ok(uluslararasi('2027-06-20').includes('Babalar Günü')); eq.ok(!uluslararasi('2027-05-16').includes('Anneler Günü'));
	eq.ok(uluslararasi('2027-11-26').includes('Kara Cuma'));
});
