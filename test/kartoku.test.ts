import test from 'node:test';
import eq from 'node:assert/strict';
import { AYRAC, ayracOku, kartlar } from '../src/veri/kartoku.ts';

/* K: eklenti yok, S: kart etiketli not, H: eklenti bütün notları okuyor (klasörler deste) */
const K = (m: string, a = AYRAC) => kartlar(m, a).map((q) => [q.soru, q.cevap]), S = (m: string, a = AYRAC) => K('#flashcards\n\n' + m, a), H = (m: string) => K(m, { ...AYRAC, hep: true });
test('bizim biçim eskisi gibi okunur: soru notta yazdığı gibidir', () => {
	eq.deepEqual(K('a :: b\n* **Kuvvet** birimi :: Newton\r\n  iç :: x y \n> alıntı :: z\n- [ ] iş :: cevap\n## Başlık :: değil\ndue :: 5'), [['a', 'b'], ['**Kuvvet** birimi', 'Newton'], ['iç', 'x y'], ['> alıntı', 'z'], ['[ ] iş', 'cevap'], ['due', '5']]);
	/* tırnaklı soru JSON sanılmaz */
	eq.deepEqual(K('"Carpe diem" :: günü yaşa\n"RAM" :: bellek\n"Kör topal": ne demek :: güç bela\n<!-- not --> soru :: cevap'), [['"Carpe diem"', 'günü yaşa'], ['"RAM"', 'bellek'], ['"Kör topal": ne demek', 'güç bela'], ['<!-- not --> soru', 'cevap']]);
});
test('Spaced Repetition notu değilse yalnız " :: " karttır', () => {
	/* günlük nottaki Dataview alanları ve düz yazıdaki kod adları */
	for (const s of ['sleep:: 7\nweight:: 81', 'water:: 3', 'calories:: 2000', 'phone:: 0532 111', 'email:: a@b.com', 'company:: Acme', 'uyku:: 7 saat', 'kilo:: 80', 'Next review:: 2027-01-05', 'Auth::user sınıfı kullanılır', 'Route::get ile rota', 'localhost ::1', 'soru::cevap', 'soru:::cevap', 'Ne yaptın\n?\nbilmem', '#flashcard\na::b', '---\ntags: [ders, kitap]\nkonu: flashcards\n---\na::b', 'metin#flashcards\na::b']) eq.deepEqual(K(s), [], s);
	eq.deepEqual(K('sleep:: 7\nCarpe diem :: günü yaşa\nS\n?\nörnek :: bir'), [['Carpe diem', 'günü yaşa'], ['örnek', 'bir']]);
	/* notun taşıdığı işaret: etiket yazıda ya da özelliklerde, tekrar kaydı */
	for (const s of ['a::b\n#flashcards', '#Flashcards/fizik a::b', '---\ntags: flashcards\n---\na::b', '---\ntags: [ders, "flashcards/dil"]\n---\na::b', '---\ntags:\n  - ders\n  - "#flashcards"\nx: 1\n---\na::b', 'a::b\n<!--SR:!2026-04-15,51,230-->']) eq.deepEqual(K(s), [['a', 'b']], s);
	/* eklentinin kendi etiketi, bütün notlar */
	const a = ayracOku({ flashcardTags: ['#kartlar', ' #dil '], convertFoldersToDecks: false });
	eq.deepEqual([a.etiket, a.hep], [['kartlar', 'dil'], false]); eq.deepEqual([K('#dil/en\na::b', a), K('#flashcards\na::b', a), K('a::b', ayracOku({ flashcardTags: ['#flashcards'], convertFoldersToDecks: true }))], [[['a', 'b']], [], [['a', 'b']]]);
});
test('bitişik ve iki yönlü kartlar', () => {
	eq.deepEqual(H('Kenya\'nın başkenti?::Nairobi\n1. apple::elma\n- önce:: before\n#flashcards/dil Hello:::Merhaba\nx ::: y'), [['Kenya\'nın başkenti?', 'Nairobi'], ['apple', 'elma'], ['önce', 'before'], ['Hello', 'Merhaba'], ['Merhaba', 'Hello'], ['x', 'y'], ['y', 'x']]);
});
test('çok satırlı kartlar, SR kaydı gizlenir', () => {
	eq.deepEqual(S('giriş yazısı\n\nÜç ana renk\nhangileri?\n?\nKırmızı, sarı\nve mavi\n<!--SR:!2026-04-15,51,230-->\n\nbaşka paragraf\n\n### Hücre nedir?\n??\nCanlının birimi'), [['Üç ana renk\nhangileri?', 'Kırmızı, sarı\nve mavi'], ['Hücre nedir?', 'Canlının birimi'], ['Canlının birimi', 'Hücre nedir?']]);
	eq.deepEqual(S('S::C <!--SR:!2026-04-15,51,230-->\neski :: cevap <!--SR:!fsrs,2026-04-15T09:00:00.000Z,12-->\nT::U\n> [!sr|card-metadata]\n> <!--SR:!2026-04-15,51,230-->\n'), [['S', 'C'], ['eski', 'cevap'], ['T', 'U']]);
	eq.deepEqual(S('Ne yazar?\n```js\nlog(1) // a :: b\n```\n?\n1'), [['Ne yazar?\nlog(1) // a :: b', '1']]);
	/* soru ya da cevap yoksa kart yoktur */
	eq.deepEqual(S('?\ncevap\n\nsoru\n?\n\nsonraki'), []);
	/* cevabın içindeki :: cevabı bölmez */
	eq.deepEqual(S('Kural\n?\n1. adım\nörnek: a :: b\nstd::vector\nc::d\n2. adım\n\nS2\n?\nC2\n\nx::y'), [['Kural', '1. adım\nörnek: a :: b\nstd::vector\nc::d\n2. adım'], ['S2', 'C2'], ['x', 'y']]);
});
test('Dataview alanı, kod, tablo, adres ve yorum kart notunda da kart değildir', () => {
	for (const s of ['due:: 2027-01-05', 'status::done', 'Due Date:: 2027-01-05', 'bitiş tarihi:: 2027-01-05', 'dependsOn:: x', '- [ ] iş [due:: 2027-01-05]', '- [ ] iş (scheduled:: 2027-01-05) 📅 2027-01-05', '| a::b | c |', 'std::vector', 'std::cout << x;', 'Vec::new() çağrılır', 'a::b::c', 'https://x.y/a::b', 'fe80::1', '`a::b` yazımı', '{{1::gizli}} kelime', '::: uyarı', 'x:: ', '"a::b": 1', '<!-- a :: b -->', '%% a::b %%', '<!-- x --> a::b', '**Status**:: open', 'rating:: 8', 'yazar:: Yaşar Kemal']) for (const o of [S, H]) eq.deepEqual(o(s), [], s);
	eq.deepEqual(H('---\nx:: y\n---'), []);
	/* kesin alanların yanındaki tek sözcük de alandır; kart notunda tek başınayken karttır, etiketsiz notta sayı değerliyse alandır */
	eq.deepEqual(S('status:: okunuyor\nsayfa:: 320'), []); eq.deepEqual(S('Malazgirt:: 1071'), [['Malazgirt', '1071']]); eq.deepEqual(H('sleep:: 7\nweight:: 81\nuyku:: 7 saat\nemail:: a@b.com'), []);
	/* "day::gün" sözcük kartı, "day:: 2027-01-05" alandır */
	eq.deepEqual(S('day::gün\nday:: 2027-01-05'), [['day', 'gün']]);
	eq.deepEqual(S('Diş kaç tane? [due:: x]::32'), [['Diş kaç tane? [due:: x]', '32']]);
});
test('sözlük listesindeki alana benzeyen sözcük listeyi yutmaz', () => {
	const ist = [['apple', 'elma'], ['time', 'zaman'], ['house', 'ev']];
	for (const o of [S, H]) { eq.deepEqual(o('apple:: elma\ntime:: zaman\nhouse:: ev'), ist); eq.deepEqual(o('day:: gün\ntime:: zaman\nyear:: yıl'), [['day', 'gün'], ['time', 'zaman'], ['year', 'yıl']]); eq.deepEqual(o('apple::elma\ntime::zaman\nstate::eyalet\nstatus::durum\ntags::etiketler'), [['apple', 'elma'], ['time', 'zaman'], ['state', 'eyalet'], ['status', 'durum'], ['tags', 'etiketler']]); }
	/* kartların arasındaki gerçek alan yine kart olmaz */
	eq.deepEqual(S('Soru bir::cevap\nSoru iki::cevap\nstatus:: done\ndate:: 2027-01-05'), [['Soru bir', 'cevap'], ['Soru iki', 'cevap']]);
});
test('çizimin ve panonun kendi verisi okunmaz', () => {
	eq.deepEqual(K('---\nexcalidraw-plugin: parsed\n---\na :: b\n# Excalidraw Data\n## Text Elements\nx::y ^abcdefgh'), []);
	eq.deepEqual(K('---\nkanban-plugin: board\n---\n## S\n- [ ] x\n- a :: b\n\n%% kanban:settings\nc :: d\n%%'), [['a', 'b']]);
});
test('kapanmayan yorum ve kod bloğu notun kalanını bozmaz', () => { eq.deepEqual(K('<!-- açık\na :: b'), [['a', 'b']]); eq.deepEqual(K('<!--\nx :: y\n-->\na :: b'), [['a', 'b']]); eq.deepEqual(K('a :: b\n```\nc :: d'), [['a', 'b']]); });
test('Spaced Repetition ayraçları', () => {
	const a = ayracOku({ singleLineCardSeparator: ';;', multilineCardSeparator: '--', multilineCardEndMarker: '+++', singleLineReversedCardSeparator: '' });
	eq.deepEqual(a, { tek: ';;', ters: ':::', cok: '--', cokTers: '??', son: '+++', etiket: ['flashcards'], hep: true });
	eq.deepEqual(K('elma;;apple\nbitişik::yok\nbizim :: kart\n\nS\n--\nbir\n\niki\n+++\nson', a), [['elma', 'apple'], ['bizim', 'kart'], ['S', 'bir\n\niki']]);
	for (const x of [null, undefined, 5, {}, { singleLineCardSeparator: 3 }]) eq.deepEqual(ayracOku(x), { ...AYRAC, hep: true });
});
test('uzun not hızlı okunur', () => { const t = performance.now(); kartlar(('uzun bir satır '.repeat(20) + '\n').repeat(8000) + '[[a'.repeat(3000) + '\n' + '(x:: '.repeat(3000)); eq.ok(performance.now() - t < 800); });
test('uzun sözcük listesi ve kapanmayan yorumlar donmaz', () => {
	const sure = (m: string, n: number) => { const t = performance.now(), l = S(m); eq.equal(l.length, n); const g = performance.now() - t; eq.ok(g < 700, g.toFixed(0) + ' ms'); };
	sure(Array.from({ length: 20000 }, (_, i) => `kelime${i}:: anlam ${i}`).join('\n'), 20000); sure('<!-- açık\n'.repeat(40000) + 'a :: b', 1);
});
