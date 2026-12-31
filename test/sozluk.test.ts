import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sozlukAdaylari, sozlukGunOku, sozlukOku, sozlukUrl } from '../src/veri/sozluk.ts';
const madde = (m: string, x: object = {}): object => ({ madde: m, taki: null, telaffuz: null, lisan: '', birlesikler: null, anlamlarListe: [{ anlam: 'bir anlam', fiil: '0' }], ...x });
test('sözlük adresi küçük harfe Türkçe kuralla çevrilir', () => { assert.equal(sozlukUrl('  IĞDIR  İli '), 'https://sozluk.gov.tr/gts?ara=' + encodeURIComponent('ığdır ili')); });
test('sözlük maddesi: ek, okunuş, köken, tür, örnek, birleşikler', () => {
	const l = sozlukOku(JSON.stringify([madde('kalem', { kac: '1', taki: 'bı', telaffuz: "ka'lem", lisan: 'Arapça ḳalem', birlesikler: 'kalem ucu, kurşun kalem, ', atasozu: [{ madde: 'kalem oynatmak' }, { madde: '' }, null], anlamlarListe: [
		{ anlam: 'Yazma  aracı', fiil: '0', ozelliklerListe: [{ tur: '3', tam_adi: 'isim' }, { tur: '1', tam_adi: 'denizcilik' }], orneklerListe: [{ ornek: 'Yazarsız cümle.', ornek_sira: '1' }, { ornek: 'Yazarlı cümle.', ornek_sira: '2', yazar: [{ tam_adi: 'Deneme Yazarı' }] }] },
		{ anlam: '► yazgaç (II)', fiil: '0' }, { anlam: '', fiil: '0' }] }), madde('kalem', { anlamlarListe: [{ anlam: 'Yazmak işi', fiil: '1', ozelliklerListe: [{ tur: '3', tam_adi: '-i' }, { tur: '3', tam_adi: 'nesnesiz' }] }, { anlam: 'x', fiil: '1', ozelliklerListe: [{ tur: '3', tam_adi: 'yardımcı  fiil' }] }] })]))!;
	assert.equal(l.length, 2);
	assert.deepEqual([l[0]!.m, l[0]!.ek, l[0]!.okunus, l[0]!.koken, l[0]!.birlesik, l[0]!.deyim], ['kalem', 'bı', 'ka’lem', 'Arapça ḳalem', ['kalem ucu', 'kurşun kalem'], ['kalem oynatmak']]);
	assert.deepEqual(l[0]!.anlamlar, [{ a: 'Yazma aracı', bak: [], sinif: 'isim', etiket: ['denizcilik'], ornek: 'Yazarlı cümle.', yazar: 'Deneme Yazarı' }, { a: 'yazgaç (II)', bak: ['yazgaç'], sinif: '', etiket: [], ornek: '', yazar: '' }]);
	assert.deepEqual(l[1]!.anlamlar.map((a) => [a.sinif, a.etiket]), [['fiil', ['-i', 'nesnesiz']], ['yardımcı fiil', []]]);
});
test('sözlük: yok ile okunamadı ayrılır, bozuk kayıt düşürmez', () => {
	assert.deepEqual(sozlukOku('{"error":"Sonuç bulunamadı"}'), []);
	for (const s of ['', '<html>Bakım</html>', 'null', '3', '{}']) assert.equal(sozlukOku(s), null, s);
	assert.deepEqual(sozlukOku('[null,{},{"madde":"x"},{"madde":"y","anlamlarListe":[null,{"anlam":5}]}]')!.map((m) => [m.m, m.anlamlar[0]!.a]), [['y', '5']]);
});
test('günün içeriği: etiketler, okunuş işareti, yalnız okunuşu yanlış olan', () => {
	const g = sozlukGunOku(JSON.stringify({ yabanci: { kkelime: 'demo', kkoken: 'İng. demo', kkarsilik: '<i>bilişim </i>tanıtım &amp; deneme', anlam: 'Bir  anlam.' }, syyd: [{ yanliskelime: 'ya:rın', dogrukelime: 'yarın' }, { yanliskelime: 'teravi, terevi', dogrukelime: 'tera:vih' }], karistirma: [{ yanlis: 'uhde', dogru: 'ukde ' }, { yanlis: '', dogru: 'x' }, null] }))!;
	assert.deepEqual(g, { karsilik: { k: 'demo', koken: 'İng. demo', t: 'tanıtım & deneme', a: 'Bir anlam.' }, dogru: [['teravi, terevi', 'teravih']], karisan: [['uhde', 'ukde']] });
	for (const s of ['', '{}', '[]', '{"yabanci":[[]],"syyd":[[]],"karistirma":null}', '<html>']) assert.equal(sozlukGunOku(s), null, s);
});
test('bulunamayan yazılış: denenecek biçimler', () => {
	const var_ = (k: string, q: string): void => assert.ok(sozlukAdaylari(k).includes(q), `${k} → ${q}: ${sozlukAdaylari(k)}`);
	for (const [k, q] of [['kitaplar', 'kitap'], ['kitaplarımız', 'kitap'], ['kitabı', 'kitap'], ['evde', 'ev'], ['Ankara’da', 'ankara'], ['git', 'gitmek'], ['gidiyor', 'gitmek'], ['geldim', 'gelmek'], ['arıyorum', 'aramak'], ['gelecek', 'gelmek'], ['guzel', 'güzel'], ['cocuk', 'çocuk'], ['sicak', 'sıcak'], ['dogru', 'doğru'], ['sozluk', 'sözlük'], ['yalnış', 'yanlış'], ['yanlız', 'yalnız'], ['KITAP', 'kitap'], ['rengi', 'renk'], ['mavi deniz', 'deniz']] as const) var_(k, q);
	for (const k of ['', ' ', 'x'.repeat(60), 'q', '???']) assert.ok(sozlukAdaylari(k).length <= 5);
	assert.ok(['kitaplarımızdan', 'gidiyorlar', 'a b c d e f gelmiş geçmiş en uzun söz'].every((k) => sozlukAdaylari(k).length <= 5));
});
