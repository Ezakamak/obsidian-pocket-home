import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { Kelimeler, ingilizceMi, ingilizceOku, ingilizceUrl } from '../src/veri/ingilizce.ts';
const metin = readFileSync(new URL('../src/veri/ingilizce.txt', import.meta.url), 'utf8'), L = new Kelimeler(metin);
const tr = (k: string): string[] => L.ingilizce(k).flatMap((b) => b.kume).map((q) => q.tur + ' ' + q.l[0]), en = (k: string): string[] => L.turkce(k).flatMap((b) => b.kume).map((q) => q.tur + ' ' + q.l[0]);
test('kelime listesi: her başlık bulunur, biçimi düzgün, boyu sınırda', () => {
	const [a, b] = metin.trimEnd().split('\n=\n').map((q) => q.split('\n')) as [string[], string[]];
	assert.ok(a.length > 30000 && b.length > 35000); assert.ok(gzipSync(metin, { level: 9 }).length < 900 * 1024);
	for (const [l, r, yay] of [[a, /^[^\t]+\t\d(?:\t[navdpebusok-][^\t|]+(?:\|[^\t|]+){0,5})+$/, 1], [b, /^[^\t]+(?:\t[navdpebusok-][^\t|]+(?:\|[^\t|]+){0,5})+$/, 0]] as const) {
		assert.deepEqual(l.filter((q) => !r.test(q) || /[<>{}[\]()]|�/.test(q)).slice(0, 5), []);
		const yok = l.map((q) => q.split('\t')[0]!).filter((k) => !(yay ? L.ingilizce(k) : L.turkce(k)).some((q) => q.k === k));
		assert.deepEqual(yok.slice(0, 5), []);
	}
});
test('İngilizceden Türkçeye: ilk karşılık', () => {
	for (const [k, ...v] of [['book', 'isim kitap'], ['run', 'fiil koşmak', 'isim koşu'], ['water', 'isim su', 'fiil sulamak'], ['light', 'isim ışık', 'sıfat hafif', 'fiil yakmak'], ['time', 'isim zaman'], ['forget', 'fiil unutmak'], ['environment', 'isim çevre'], ['school', 'isim okul'], ['appointment', 'isim randevu'], ['deadline', 'isim mühlet'], ['from', 'edat -dan'], ['both', 'sıfat her ikisi de'], ['large', 'sıfat büyük'], ['store', 'isim mağaza'], ['any', 'sıfat herhangi bir'], ['expect', 'fiil beklemek'], ['afford', 'fiil parası yetmek'], ['balance', 'isim denge'], ['extremely', 'zarf son derece']] as const) for (const q of v) assert.ok(tr(k).includes(q), `${k}: ${tr(k)}`);
	assert.deepEqual([tr('BOOK')[0], tr(' Book ')[0]], ['isim kitap', 'isim kitap']);
	/* büyük ve küçük harfli başlık ayrıdır: yazıldığı gibi olan önce */
	for (const [k, v] of [['turkey', 'turkey Turkey'], ['Turkey', 'Turkey turkey'], ['TURKEY', 'turkey Turkey'], ['May', 'May may'], ['China', 'China china'], ['March', 'March march'], ['polish', 'polish Polish']] as const) assert.equal(L.ingilizce(k).map((b) => b.k).join(' '), v);
	assert.deepEqual([tr('Turkey')[0], tr('May')[0], tr('China')[0], tr('March')[0]], ['özel ad Türkiye', 'özel ad mayıs', 'özel ad Çin', 'özel ad mart']); assert.equal(L.ingilizce('turkish')[0]!.k, 'Turkish');
	for (const k of ['', ' ', 'zzzxqv', '=', '\t', 'book\tx']) assert.deepEqual(L.ingilizce(k), [], k);
	/* kaba karşılık olağan sözcükte çıkmaz */
	assert.ok(!L.ingilizce('fruit')[0]!.kume[0]!.l.includes('ibne'));
});
test('sayfanın ilk sözcüğü günlük olanıdır: seyrek, eski ya da başka türden olan öne geçmez', () => {
	const l = { big: 'büyük', wife: 'karı', name: 'ad', cut: 'kesmek', sad: 'üzgün', rich: 'zengin', very: 'çok', before: 'önce', crowd: 'kalabalık', hill: 'tepe', health: 'sağlık', progress: 'ilerleme', evidence: 'delil', flood: 'sel', football: 'futbol', population: 'nüfus', economy: 'ekonomi', custom: 'adet', section: 'bölüm', work: 'çalışmak', phone: 'telefon', photo: 'fotoğraf', must: '-malı', fast: 'hızlı', down: 'aşağı', well: 'iyi', coat: 'palto', a: 'bir', black: 'siyah', good: 'iyi', house: 'ev', water: 'su', go: 'gitmek', one: 'bir', because: 'çünkü', with: 'ile', yes: 'evet', no: 'hayır', policy: 'politika', hospital: 'hastane', kitchen: 'mutfak', by: 'tarafından', judge: 'hâkim', 'New York': 'New York', London: 'Londra' };
	for (const [k, v] of Object.entries(l)) assert.equal(L.ingilizce(k)[0]?.kume[0]!.l[0], v, k);
	assert.deepEqual(L.ingilizce('must')[0]!.kume[0]!.l.slice(0, 2), ['-malı', '-meli']);
	const tl = { çalışmak: 'work', telefon: 'telephone', büyük: 'big', çok: 'very', hızlı: 'fast', doğru: 'correct', yol: 'path', köpek: 'dog', müşfik: 'tender', hemen: 'immediately', az: 'few', lazım: 'necessary', sağlık: 'health' };
	for (const [k, v] of Object.entries(tl)) assert.equal(L.turkce(k)[0]?.kume[0]!.l[0], v, k);
});
test('türü kaynakta eksik ya da yanlış olanlar doğru kümededir', () => {
	const var_ = (l: { kume: { tur: string; l: string[] }[] }[], t: string, k: string): boolean => l.some((b) => b.kume.some((q) => q.tur === t && q.l.includes(k)));
	for (const [e, tur, t] of [['work', 'fiil', 'çalışmak'], ['work', 'isim', 'iş'], ['race', 'fiil', 'yarışmak'], ['trace', 'fiil', 'izlemek'], ['phone', 'isim', 'telefon'], ['phone', 'fiil', 'aramak'], ['photo', 'isim', 'fotoğraf'], ['fall', 'isim', 'sonbahar'], ['own', 'isim', 'kendi'], ['kind', 'sıfat', 'kibar'], ['hero', 'isim', 'kahraman'], ['approach', 'isim', 'yaklaşım'], ['cast', 'fiil', 'alçıya almak']] as const) assert.ok(var_(L.ingilizce(e), tur, t), `${e} ${t}`);
	for (const [t, tur, ...l] of [['çalışmak', 'fiil', 'work', 'try'], ['işlemek', 'fiil', 'work'], ['yarışmak', 'fiil', 'race'], ['izlemek', 'fiil', 'trace'], ['telefon', 'isim', 'telephone', 'phone'], ['fotoğraf', 'isim', 'photo'], ['sonbahar', 'isim', 'autumn', 'fall'], ['mercimek', 'isim', 'lentil'], ['yemek', 'fiil', 'eat'], ['yemek', 'isim', 'food'], ['ekmek', 'fiil', 'sow'], ['ekmek', 'isim', 'bread']] as const) for (const e of l) assert.ok(var_(L.turkce(t), tur, e), `${t} ${e}`);
	/* mastar başlıkta isim kümesi kalmaz */
	const cift = new Set('yemek ekmek çakmak kaymak oymak yumak ilmek kaçamak'.split(' ')), ad = /(?:yemek|ekmek|[ıi]rmak|parmak|damak|tokmak|basamak|ahmak|çomak|mercimek|hamak|sumak|kaymak|ilmek)$/;
	assert.deepEqual(metin.split('\n=\n')[1]!.split('\n').filter((q) => /^[^\t]*[a-zçğıöşü]{2}m[ae]k\t/.test(q) && !/^[^\t]+(?:\t[v-][^\t]+)+$/.test(q)).map((q) => q.split('\t')[0]!).filter((k) => !cift.has(k) && !ad.test(k)), []);
});
test('yazım yanlışı, başka dil ve kaba sözcük karşılık olmaz', () => {
	const [a, b] = metin.trimEnd().split('\n=\n').map((q) => q.split('\n').map((w) => w.split('\t'))) as [string[][], string[][]];
	assert.deepEqual(b.filter((q) => q.slice(1).some((w) => /[ğışİ]/.test(w))).map((q) => q[0]), []);
	const hep = (l: { kume: { l: string[] }[] }[]): string[] => l.flatMap((q) => q.kume).flatMap((q) => q.l);
	for (const [k, ...y] of [['no', 'vowel harmony', 'mi', 'mu'], ['by', 'tamanından', 'tarafindan'], ['judge', 'hükmektmek'], ['ship', 'shiplemek'], ['nurse', 'tıp bacısı'], ['hospital', 'emlerge', 'sayrılarevi'], ['kitchen', 'kan'], ['snow', 'karınca'], ['last', 'lorta'], ['Jew', 'Çıfıt'], ['black', 'zenci'], ['gay', 'homo', 'ibne'], ['lesbian', 'sevici', 'ablacı'], ['woman', 'cıvır', 'gacı', 'karı'], ['bang', 'sikmek']] as const) { const l = hep(L.ingilizce(k)); assert.ok(l.length, k); for (const q of y) assert.ok(!l.includes(q), `${k}: ${q}`); }
	for (const [k, ...y] of [['hızlı', 'rápidamente'], ['lazım', 'intransitive'], ['hemen', 'sağ away'], ['müşfik', 'sevecen', 'şefkatli'], ['ayna', 'perfekt'], ['ay', 'holy', 'oops'], ['köpek', 'scoundrel'], ['yol', 'data bus']] as const) { const l = hep(L.turkce(k)); assert.ok(l.length, k); for (const q of y) assert.ok(!l.includes(q), `${k}: ${q}`); }
	/* yanlış yazılmış İngilizce başlık da yoktur */
	const e = new Set(a.map((q) => q[0])); for (const k of ['archieving', 'adversery', 'bekome merry']) assert.ok(!e.has(k), k);
});
test('Türkçeden İngilizceye: ilk karşılık', () => {
	for (const [k, ...v] of [['kitap', 'isim book'], ['koşmak', 'fiil run'], ['su', 'isim water'], ['gitmek', 'fiil go'], ['yüz', 'isim face', 'sayı hundred'], ['göz', 'isim eye'], ['araba', 'isim car'], ['güzel', 'sıfat beautiful'], ['okul', 'isim school'], ['ev', 'isim house'], ['dil', 'isim language'], ['tarih', 'isim date'], ['IŞIK', 'isim light']] as const) for (const q of v) assert.ok(en(k).includes(q), `${k}: ${en(k)}`);
	assert.deepEqual(L.turkceYakin('guzel').map((b) => b.k), ['güzel']); assert.deepEqual(L.turkceYakin('IGDIR zzz'), []);
	/* şapkasız yazılış aynı sözcüktür; ayrı sözcükse yazıldığı gibi olan önce */
	for (const [k, v] of [['dükkan', 'dükkân'], ['rüzgar', 'rüzgâr'], ['milli', 'millî'], ['zeka', 'zekâ'], ['imkan', 'imkân'], ['hala', 'hala hâlâ'], ['hâlâ', 'hâlâ hala'], ['bekar', 'bekar bekâr'], ['hükümet', 'hükümet']] as const) assert.equal(L.turkce(k).map((b) => b.k).join(' '), v);
	assert.deepEqual([en('dükkan')[0], en('rüzgar')[0], en('hâlâ')[0], en('hükümet')[0]], ['isim shop', 'isim wind', 'zarf still', 'isim government']);
});
test('çekimden temel hâle', () => {
	for (const [k, v] of [['went', 'go'], ['children', 'child'], ['better', 'good well'], ['left', 'leave'], ['was', 'be'], ['cities', 'city'], ['stopped', 'stop'], ['making', ''], ['boxes', 'box'], ['wolves', 'wolf'], ['happier', 'happy'], ['hoped', 'hope'], ['bus', ''], ['news', ''], ['book', ''], ['', ''], ['zzzs', ''], /* Türkçe sözcük ek almış İngilizce sayılmaz */ ['asker', ''], ['biber', ''], ['eyer', ''], ['lider', ''], ['gramer', ''], ['sent', 'send']] as const) assert.equal(L.kok(k).join(' '), v, k);
});
test('yakın yazılış: en çok beş, iyisi önce, çabuk', () => {
	for (const [k, v] of [['recieve', 'receive'], ['apointment', 'appointment'], ['enviroment', 'environment'], ['freind', 'friend'], ['tommorow', 'tomorrow'], ['definately', 'definitely'], ['scool', 'school'], ['langauge', 'language']] as const) { const l = L.yakin(k).map((b) => b.k); assert.equal(l[0], v, `${k}: ${l}`); assert.ok(l.length <= 5); }
	for (const k of ['', 'q', 'zzzxqvkk', 'x'.repeat(200), '???']) assert.deepEqual(L.yakin(k), [], k);
	const t = performance.now(); for (let i = 0; i < 10; i++) L.yakin('enviromentt'); assert.ok(performance.now() - t < 2500);
});
test('günün kelimesi gün boyunca aynı, ertesi gün başka', () => {
	const g = L.gunun(20800)!; assert.ok(g.kume[0]!.l.length > 1 && g.kume[0]!.tur); assert.deepEqual(L.gunun(20800), g); assert.notEqual(L.gunun(20801)!.k, g.k);
	assert.equal(new Kelimeler('').gunun(1), null);
});
test('açılamayan ya da boş liste düşürmez', () => { for (const s of ['', 'x', '<html>', '\n=\n', 'a\n=\nb']) { const k = new Kelimeler(s); assert.deepEqual([k.ingilizce('zz'), k.turkce('zz'), k.kok('went'), k.yakin('went')], [[], [], [], []]); } });

/* FreeDictionaryAPI.com yanıtı; tanımlar deneme için yazıldı */
const ipa = (text: string, ...tags: string[]): object => ({ type: 'ipa', text, tags }), cek = (word: string, ...tags: string[]): object => ({ word, tags });
const an = (definition: string, tags: string[] = [], x: object = {}): object => ({ definition, tags, examples: [], quotes: [], synonyms: [], antonyms: [], subsenses: [], ...x });
const gir = (partOfSpeech: string, senses: object[], x: object = {}): object => ({ language: { code: 'en', name: 'English' }, partOfSpeech, pronunciations: [], forms: [], senses, synonyms: [], antonyms: [], ...x });
const yanit = (word: string, ...entries: object[]): string => JSON.stringify({ word, entries, source: { url: 'https://en.wiktionary.org/wiki/' + word, license: {} } });
test('adres', () => { assert.equal(ingilizceUrl(' ice  cream/? '), 'https://freedictionaryapi.com/api/v1/entries/en/ice%20cream%2F%3F'); assert.equal(ingilizceUrl('don’t'), ingilizceUrl("don't")); assert.ok(ingilizceUrl('Turkey').endsWith('/Turkey')); });
test('İngilizce madde: söyleyiş, çekim, etiket, örnek, eskimiş sona', () => {
	const r = ingilizceOku(yanit('run', gir('verb', [an('(obsolete) Old sense', ['obsolete']), an('(transitive, informal) To manage something:', ['transitive', 'informal'], { examples: ['', 'x'.repeat(200), 'She  runs a shop.\nsecond'] }), an('To move fast.', [], { synonyms: ['dash', 'run', 'Thesaurus:run'] })], { pronunciations: [ipa('/ɹʌn/', 'General American', 'Received Pronunciation'), ipa('/ɹʊn/', 'Ireland')], forms: [cek('runs', 'present', 'singular', 'third-person'), cek('running', 'participle', 'present'), cek('ran', 'past'), cek('run', 'participle', 'past'), cek('runned', 'past', 'nonstandard')], synonyms: ['sprint'] }), gir('noun', [an('An act of running')], { forms: [cek('runs', 'plural')] })))!;
	assert.deepEqual(r.bolum[0], { tur: 'fiil', ses: [{ y: '', t: '/ɹʌn/' }], cekim: ['running', 'ran', 'run'], anlamlar: [{ a: 'To manage something.', etiket: 'informal', ornek: 'She runs a shop.', son: false }, { a: 'To move fast.', etiket: '', ornek: '', son: false }, { a: 'Old sense.', etiket: 'obsolete', ornek: '', son: true }] });
	assert.deepEqual([r.bolum[1]!.tur, r.bolum[1]!.cekim, r.es, r.kok, r.url], ['isim', [], ['dash', 'sprint'], [], 'https://en.wiktionary.org/wiki/run']);
});
test('İngilizce madde: ABD ve İngiliz ayrı, yeri yazılmamış, köşeli', () => {
	const s = (...l: object[]): string => ingilizceOku(yanit('x', gir('noun', [an('Abc')], { pronunciations: l })))!.bolum[0]!.ses.map((q) => q.y + q.t).join(' ');
	assert.equal(s(ipa('/ɡəʊ/', 'Received Pronunciation', 'UK'), ipa('/ɡu/ [ɡʊw]', 'UK', 'West Midlands', 'dialectal'), ipa('/ɡoʊ/', 'General American')), 'abd/ɡoʊ/ ing/ɡəʊ/');
	assert.equal(s(ipa('/laɪt/'), ipa('[ɫɐɪt]', 'General American')), '/laɪt/');
	assert.equal(s(ipa('/a/'), ipa('/b/'), ipa('[c]', 'US'), ipa('[d]', 'UK')), 'abd[c] ing[d]');
	assert.equal(s({ type: 'enpr', text: 'x' }, ipa('bozuk'), ipa('/ɹə-/', 'UK')), '');
});
test('çekimli biçim ve başka yazılış aslına götürür', () => {
	const kok = (k: string, ...l: object[]): string => { const r = ingilizceOku(yanit(k, ...l))!; return [r.kok, r.yazim, r.bolum.length].join('|'); };
	assert.equal(kok('went', gir('verb', [an('simple past of go', ['form of', 'past']), an('(archaic) simple past and past participle of wend', ['archaic', 'form of'])]), gir('noun', [an('(obsolete) A way', ['obsolete'])], { synonyms: ['gaed'] })), 'go||1');
	assert.equal(kok('better', gir('adjective', [an('comparative degree of good and well', ['form of'])]), gir('adverb', [an('comparative form of well: more well', ['form of'])])), 'good,well||0');
	assert.equal(kok('colour', gir('noun', [an('Commonwealth and Ireland standard spelling of color.')])), '|color|0');
	assert.equal(kok('government', gir('noun', [an('A form of rule.')])), '||1');
	/* lehçedeki "book = bake geçmişi" gösterilmez */
	assert.equal(kok('book', gir('noun', [an('Pages.')]), gir('verb', [an('(dialectal) simple past of bake', ['dialectal', 'form of'])])), '||1');
});
test('İngilizce madde: başlık olan üst anlam, eş yazımlılar birer anlamla öne', () => {
	const r = ingilizceOku(yanit('good', gir('adjective', [an('Of a person:', [], { subsenses: [an('Kind.'), an('(obsolete) Rich.', ['obsolete'])] }), an('To move in space:', [], { subsenses: [an('To travel.')] })])))!.bolum[0]!.anlamlar;
	assert.deepEqual(r.map((a) => [a.etiket, a.a]), [['Of a person', 'Kind.'], ['', 'To move in space.'], ['', 'To travel.'], ['Of a person, obsolete', 'Rich.']]);
	const b = ingilizceOku(yanit('bank', gir('noun', [an('Place for money'), an('Its building')]), gir('noun', [an('Edge of a river'), an('A slope')]), gir('noun', [an('(curling) A stone')])))!.bolum;
	assert.deepEqual(b.map((q) => q.anlamlar.map((a) => a.a)), [['Place for money.', 'Edge of a river.', 'Its building.', 'A slope.', 'A stone.']]);
});
test('bilinmeyen sözcük ile okunamayan yanıt ayrılır, bozuk kayıt düşürmez', () => {
	const bos = ingilizceOku(yanit('zzz'))!; assert.deepEqual([bos.bolum, bos.kok, bos.yazim, bos.es], [[], [], [], []]);
	for (const s of ['', 'null', '3', '[]', '{}', '<html>Error</html>', '{"word":"x"}', '{"entries":[]}', '{"word":"x","entries":{}}']) assert.equal(ingilizceOku(s), null, s);
	const r = ingilizceOku(JSON.stringify({ word: 'x', entries: [null, 3, {}, { senses: [null, {}, { definition: 5 }, { definition: 'Good one', tags: 'a', examples: [null, { text: 'An example here.' }], subsenses: 7 }], pronunciations: {}, forms: 'x' }, { language: { code: 'tr' }, senses: [{ definition: 'başka dil' }] }], source: { url: 'javascript:alert(1)' } }))!;
	assert.deepEqual([r.url, r.bolum.map((b) => b.anlamlar.map((a) => a.a + a.ornek))], ['', [['Good one.An example here.']]]);
});
test('tanınmayan tür İngilizce basılmaz, kısaltma bilinir', () => {
	const r = ingilizceOku(yanit("it's", gir('contraction', [an('Contraction of it + is.')]), gir('symbol', [an('A sign.')])))!; assert.deepEqual(r.bolum.map((b) => b.tur), ['kısaltma', '']);
});
test('saklanan kayıt: bugünkü biçimde olmayan kullanılmaz', () => {
	const r = ingilizceOku(yanit('run', gir('noun', [an('An act.')], { pronunciations: [ipa('/a/')] }))); assert.ok(ingilizceMi(JSON.parse(JSON.stringify(r)))); assert.ok(ingilizceMi(ingilizceOku(yanit('went', gir('verb', [an('simple past of go', ['form of'])])))));
	for (const q of [null, 3, [], {}, { m: 'set' }, { ...r, bolum: {} }, { ...r, es: null }, { ...r, bolum: [{}] }, { ...r, bolum: [{ ...r!.bolum[0], anlamlar: [] }] }, { ...r, bolum: [{ ...r!.bolum[0], ses: [null] }] }]) assert.ok(!ingilizceMi(q), JSON.stringify(q));
});
