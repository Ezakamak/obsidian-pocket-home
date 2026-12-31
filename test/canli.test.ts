import { test } from 'node:test';
import assert from 'node:assert/strict';
import { veriBirles } from '../src/ayar.ts';
import { Depo } from '../src/depo.ts';
import { baslik, duz, sade, varlik } from '../src/veri/html.ts';
import { ILLER, ilAdi, ilBul } from '../src/veri/iller.ts';
const kutu = (): { m: Map<string, string>; d: Depo } => { const m = new Map<string, string>(); return { m, d: new Depo({ al: (k) => m.get(k) ?? null, yaz: (k, v) => { if (v === null) m.delete(k); else m.set(k, v); } }) }; };
test('önbellek: biçim değişince eski kayıt okunmaz, gelecekten gelen kayıt sayılmaz', () => {
	const { d } = kutu(), n = Date.now();
	d.yaz('f1/2027', 1, n, 1e9, { a: [1] });
	assert.deepEqual(d.oku('f1/2027', 1), { zaman: n, deger: { a: [1] } }); assert.equal(d.oku('f1/2027', 2), null); assert.equal(d.oku('yok', 1), null);
	d.yaz('f1/ileri', 1, n + 1e7, 1e9, 1); assert.equal(d.oku('f1/ileri', 1), null);
});
test('önbellek: süresi geçen ve fazla kayıt atılır, kart kaldırılınca onunkiler silinir', () => {
	const { m, d } = kutu(), n = Date.now();
	d.yaz('a/eski', 1, n - 5000, 1000, 1); d.yaz('a/yeni', 1, n, 1e6, 1);
	assert.equal(d.oku('a/eski', 1), null);
	d.yaz('u/yillik', 1, n - 1e6, 4e8, 1);
	for (let i = 0; i < 120; i++) d.yaz('b/' + i, 1, n + i, 1e6, 'x'.repeat(10));
	assert.equal([...m.keys()].filter((k) => k.startsWith('pocket-home:')).length, 80); assert.ok(d.oku('b/119', 1)); assert.equal(d.oku('b/0', 1), null); assert.ok(d.oku('u/yillik', 1), 'uzun ömürlü kayıt kalır'); d.sil('u/');
	d.yaz('c/1', 1, n + 500, 1e6, 1); d.sil('b/'); assert.deepEqual([...m.keys()].sort(), ['pocket-home-dizin', 'pocket-home:c/1']);
	d.yaz('c/dev', 1, n, 1e6, 'x'.repeat(400_000)); assert.equal(d.oku('c/dev', 1), null);
});
test('önbellek: bozuk saklama alanı çökertmez', () => {
	const { m, d } = kutu(); m.set('pocket-home-dizin', '{bozuk'); m.set('pocket-home:x', '[]'); assert.equal(d.oku('x', 1), null); d.yaz('x', 1, Date.now(), 1e6, 2); assert.equal(d.oku<number>('x', 1)?.deger, 2);
	const dolu = new Depo({ al: () => null, yaz: () => { throw Error('dolu'); } }), w = console.warn; console.warn = () => {}; dolu.yaz('x', 1, 1, 1, 1); console.warn = w;
});
test('dışarıdan değişen araç verisi: dosyadaki gelir, burada yazılmayı bekleyen kalır', () => {
	const taban = { yakit: { il: 6, mk: 'po', sn: 1 }, sk: [['Biz', 0]], eczane: { il: 1, ilce: 'A' }, z3: 1 }, y: Record<string, unknown> = structuredClone(taban), ec = y.eczane;
	/* il burada değişti, sn taşınıp silindi, sinema için boş nesne açıldı */
	Object.assign(y, { yakit: { il: 34, mk: 'po' }, sinema: {}, fm: { q: 'yarım yazı' }, tm: { sy: 5 } });
	veriBirles(y, taban, { yakit: { il: 7, mk: 'opet', sn: 2 }, sk: [['Ayşe', 3]], eczane: { il: 1 }, sinema: { bolge: 63 }, epic: { ulke: 'US' }, fm: { q: 'başka' }, tm: { sy: 9 } });
	assert.deepEqual(y, { yakit: { il: 34, mk: 'opet' }, sk: [['Ayşe', 3]], eczane: { il: 1 }, z3: 1, sinema: { bolge: 63 }, epic: { ulke: 'US' }, fm: { q: 'yarım yazı' }, tm: { sy: 5 } });
	assert.equal(y.eczane, ec, 'açık ekranın tuttuğu nesne değişmez');
	const ayni = structuredClone(y); veriBirles(y, structuredClone(y), structuredClone(y)); assert.deepEqual(y, ayni);
});
test('sayfa metni ve yer adları', () => {
	assert.equal(varlik('&Ccedil;ar&#351;&#x131; &amp; &yok; &#0;'), 'Çarşı & &yok; '); assert.equal(duz('<p>Bir<br/> <b>iki</b></p><script>x<1</script>\n&nbsp;üç'), 'Bir\niki\nüç');
	assert.equal(sade('IĞDIR (Merkez) '), 'igdir-merkez'); assert.equal(sade('İSTANBUL'), 'istanbul'); assert.equal(baslik('IĞDIR/İÇEL'), 'Iğdır/İçel');
	assert.equal(ILLER.length, 81); assert.equal(ilAdi(34), 'İstanbul'); assert.equal(ilAdi(99), ''); assert.equal(ilBul('Bir Yer, Şanlıurfa, Türkiye'), 63); assert.equal(ilBul('Paris, France'), 0);
});
