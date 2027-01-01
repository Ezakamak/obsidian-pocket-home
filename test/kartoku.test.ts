import test from 'node:test';
import eq from 'node:assert/strict';
import { AYRAC, ayracOku, kartlar } from '../src/veri/kartoku.ts';

const K = (m: string, a = AYRAC) => kartlar(m, a).map((q) => [q.soru, q.cevap]);
test('bizim biçim eskisi gibi okunur: soru notta yazdığı gibidir', () => {
	eq.deepEqual(K('a :: b\n* **Kuvvet** birimi :: Newton\r\n  iç :: x y \n> alıntı :: z\n- [ ] iş :: cevap\n## Başlık :: değil\ndue :: 5'), [['a', 'b'], ['**Kuvvet** birimi', 'Newton'], ['iç', 'x y'], ['> alıntı', 'z'], ['[ ] iş', 'cevap'], ['due', '5']]);
});
test('bitişik ve iki yönlü kartlar', () => {
	eq.deepEqual(K('Kenya\'nın başkenti?::Nairobi\n1. apple::elma\n- önce:: before\n#flashcards/dil Hello:::Merhaba\nx ::: y'), [['Kenya\'nın başkenti?', 'Nairobi'], ['apple', 'elma'], ['önce', 'before'], ['Hello', 'Merhaba'], ['Merhaba', 'Hello'], ['x', 'y'], ['y', 'x']]);
});
test('çok satırlı kartlar, SR kaydı gizlenir', () => {
	eq.deepEqual(K('giriş yazısı\n\nÜç ana renk\nhangileri?\n?\nKırmızı, sarı\nve mavi\n<!--SR:!2026-04-15,51,230-->\n\nbaşka paragraf\n\n### Hücre nedir?\n??\nCanlının birimi'), [['Üç ana renk\nhangileri?', 'Kırmızı, sarı\nve mavi'], ['Hücre nedir?', 'Canlının birimi'], ['Canlının birimi', 'Hücre nedir?']]);
	eq.deepEqual(K('S::C <!--SR:!2026-04-15,51,230-->\neski :: cevap <!--SR:!fsrs,2026-04-15T09:00:00.000Z,12-->\nT::U\n> [!sr|card-metadata]\n> <!--SR:!2026-04-15,51,230-->\n'), [['S', 'C'], ['eski', 'cevap'], ['T', 'U']]);
	eq.deepEqual(K('Ne yazar?\n```js\nlog(1) // a :: b\n```\n?\n1'), [['Ne yazar?\nlog(1) // a :: b', '1']]);
	/* soru ya da cevap yoksa kart yoktur */
	eq.deepEqual(K('?\ncevap\n\nsoru\n?\n\nsonraki'), []);
	eq.deepEqual(K('S1\n?\nC1\na :: b\nS2\n?\nC2'), [['S1', 'C1'], ['a', 'b'], ['S2', 'C2']]);
});
test('Dataview alanı, kod, tablo, adres ve yorum kart değildir', () => {
	for (const s of ['due:: 2027-01-05', 'status::done', 'Due Date:: 2027-01-05', 'bitiş tarihi:: 2027-01-05', 'dependsOn:: x', '- [ ] iş [due:: 2027-01-05]', '- [ ] iş (scheduled:: 2027-01-05) 📅 2027-01-05', '| a::b | c |', 'std::vector', 'std::cout << x;', 'Vec::new() çağrılır', 'a::b::c', 'https://x.y/a::b', 'fe80::1', '`a::b` yazımı', '{{1::gizli}} kelime', '::: uyarı', 'x:: ', '"a::b": 1', '<!-- a :: b -->', '%% a::b %%', '---\nx:: y\n---']) eq.deepEqual(K(s), [], s);
	/* alanların yanındaki tek sözcük de alandır, tek başınayken karttır */
	eq.deepEqual(K('status:: okunuyor\nsayfa:: 320'), []); eq.deepEqual(K('sayfa:: 320'), [['sayfa', '320']]);
	/* "day::gün" sözcük kartı, "day:: 2027-01-05" alandır */
	eq.deepEqual(K('day::gün\nday:: 2027-01-05'), [['day', 'gün']]);
	eq.deepEqual(K('Diş kaç tane? [due:: x]::32'), [['Diş kaç tane? [due:: x]', '32']]);
});
test('çizimin ve panonun kendi verisi okunmaz', () => {
	eq.deepEqual(K('---\nexcalidraw-plugin: parsed\n---\na :: b\n# Excalidraw Data\n## Text Elements\nx::y ^abcdefgh'), []);
	eq.deepEqual(K('---\nkanban-plugin: board\n---\n## S\n- [ ] x\n- a :: b\n\n%% kanban:settings\nc :: d\n%%'), [['a', 'b']]);
});
test('kapanmayan yorum ve kod bloğu notun kalanını bozmaz', () => { eq.deepEqual(K('<!-- açık\na :: b'), [['a', 'b']]); eq.deepEqual(K('<!--\nx :: y\n-->\na :: b'), [['a', 'b']]); eq.deepEqual(K('a :: b\n```\nc :: d'), [['a', 'b']]); });
test('Spaced Repetition ayraçları', () => {
	const a = ayracOku({ singleLineCardSeparator: ';;', multilineCardSeparator: '--', multilineCardEndMarker: '+++', singleLineReversedCardSeparator: '' });
	eq.deepEqual(a, { tek: ';;', ters: ':::', cok: '--', cokTers: '??', son: '+++' });
	eq.deepEqual(K('elma;;apple\nbitişik::yok\nbizim :: kart\n\nS\n--\nbir\n\niki\n+++\nson', a), [['elma', 'apple'], ['bizim', 'kart'], ['S', 'bir\n\niki']]);
	for (const x of [null, undefined, 5, {}, { singleLineCardSeparator: 3 }]) eq.deepEqual(ayracOku(x), AYRAC);
});
test('uzun not hızlı okunur', () => { const t = performance.now(); kartlar(('uzun bir satır '.repeat(20) + '\n').repeat(8000) + '[[a'.repeat(3000) + '\n' + '(x:: '.repeat(3000)); eq.ok(performance.now() - t < 800); });
