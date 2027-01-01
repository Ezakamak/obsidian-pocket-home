import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync, crc32 } from 'node:zlib';
import { KUTU, type Defter, matris, ozet, png, sade, sira, turu, wifi, yanitla, yol, type Matris } from '../src/arac/kart.veri.ts';
import { kartlar } from '../src/veri/kartoku.ts';

const gun = (n: number): string => new Date(Date.UTC(2027, 0, 1 + n)).toISOString().slice(0, 10), K = (...l: string[]) => l.map((k) => ({ k, q: k, a: k + '?', n: 'x.md' }));

test('kutular: biliyorum ilerletir, zor bekletir, unuttum başa alır', () => {
	const m: Defter = {};
	for (const [i, d] of [1, 3, 7, 16, 35, 35].entries()) { m.a = yanitla(m, 'a', 2, gun, i + 1); assert.deepEqual(m.a, { b: Math.min(5, i + 1), d: gun(d), t: gun(0), s: i + 1 }); }
	assert.equal(yanitla(m, 'a', 1, gun, 9).d, gun(35)); assert.equal(yanitla({}, 'a', 1, gun, 9).d, gun(1));
	assert.deepEqual(yanitla(m, 'a', 0, gun, 9), { b: 0, d: gun(0), t: gun(0), s: 9 });
});
test('sıra: yeni kart önce, unutulan sona, ileri tarihli gelmez', () => {
	const m: Defter = { a: { b: 0, d: gun(0), t: gun(0), s: 50 }, b: { b: 1, d: gun(1), t: gun(0), s: 40 }, c: { b: 2, d: gun(-4), t: gun(-7), s: 5 } };
	assert.deepEqual(sira(K('a', 'b', 'c', 'd'), m, gun(0)).map((q) => q.k), ['d', 'c', 'a']);
});
test('özet kayıttan hesaplanır; bozuk kayıt ve özel adlar ekranı bozmaz', () => {
	const m = { a: { b: 1, d: gun(1), t: gun(0), s: 1 }, b: { b: 2, d: gun(3), t: gun(0), s: 1 }, c: { b: 5, d: gun(30), t: gun(-5), s: 1 }, d: { b: 9 }, e: null, f: { b: 1, d: gun(1), t: gun(-1), s: 1 }, silinmis: { b: 3, d: gun(2), t: gun(0), s: 1 } } as unknown as Defter;
	assert.deepEqual(ozet(K('a', 'b', 'c', 'd', 'e', 'f', 'constructor'), m, gun), { kalan: 3, biten: 2, kutular: [3, 2, 1, 0, 0, 1], gelecek: [2, 0, 1, 0, 0, 0, 0], sonra: 1, ilk: { gun: gun(1), adet: 2 }, kayitli: 4 });
	assert.deepEqual(ozet([], {}, gun).ilk, null); assert.equal(KUTU.length, 6);
	assert.deepEqual(yanitla(m, 'd', 2, gun, 7), { b: 1, d: gun(1), t: gun(0), s: 7 });
});
test('kart yazısı işaretsiz gösterilir, anahtar notta yazdığı gibi kalır', () => {
	assert.equal(sade('**Kuvvet** [[Fizik/Birim|birimi]] `N` [bağ](https://x.y) 2*3*4 a_b'), 'Kuvvet birimi N bağ 2*3*4 a_b');
	assert.deepEqual(kartlar('- **Kuvvet** birimi :: Newton'), [{ soru: '**Kuvvet** birimi', cevap: 'Newton' }]);
});
test('Wi-Fi kaçışları', () => {
	assert.equal(wifi('Ev', 'gizli123'), 'WIFI:T:WPA;S:Ev;P:gizli123;;');
	assert.equal(wifi('a;b,c:d"e\\f', 'p;:\\'), 'WIFI:T:WPA;S:a\\;b\\,c\\:d\\"e\\\\f;P:p\\;\\:\\\\;;');
	assert.equal(wifi('Kafe', ''), 'WIFI:T:nopass;S:Kafe;;');
});
test('yazının türü', () => {
	assert.deepEqual(turu(' https://www.example.com/a?b=1 '), { tur: 'site', ad: 'example.com' }); assert.equal(turu('example.com/x').tur, 'eksik');
	for (const q of ['selam', 'a.b c.de', 'ad@example.com', '3.5', 'https://']) assert.equal(turu(q).tur, 'yazi', q);
});

/* Kitaplıktan bağımsız küçük çözücü: biçim bilgisini, maskeyi ve bloklarını okuyup yazıyı geri verir (sürüm 1-10, orta hata payı). */
const BLOK: [number, number, number, number, number][] = [[10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0], [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]];
const HIZA = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
function coz({ n, v }: Matris): string {
	const s = (n - 17) / 4, al = (r: number, k: number): number => v[r * n + k]!, bicim = [0, 1, 2, 3, 4, 5, 7, 8].map((k) => al(8, k)).reduce((a, b) => a << 1 | b, 0) >> 3 ^ 0b10101, pay = bicim >> 3, maske = bicim & 7;
	assert.equal(pay, 0, 'orta hata payı');
	const M = [(r: number, k: number) => (r + k) % 2, (r: number) => r % 2, (_: number, k: number) => k % 3, (r: number, k: number) => (r + k) % 3, (r: number, k: number) => (Math.floor(r / 2) + Math.floor(k / 3)) % 2, (r: number, k: number) => r * k % 2 + r * k % 3, (r: number, k: number) => (r * k % 2 + r * k % 3) % 2, (r: number, k: number) => ((r + k) % 2 + r * k % 3) % 2][maske]!;
	const h = HIZA[s - 1]!, dolu = (r: number, k: number): boolean => (r < 9 && (k < 9 || k >= n - 8)) || (r >= n - 8 && k < 9) || r === 6 || k === 6 || (s > 6 && ((r < 6 && k >= n - 11) || (k < 6 && r >= n - 11))) || h.some((a) => h.some((b) => Math.abs(r - a) < 3 && Math.abs(k - b) < 3 && !((a === 6 && b === 6) || (a === 6 && b === n - 7) || (a === n - 7 && b === 6))));
	const bit: number[] = [];
	for (let k = n - 1, yukari = true; k > 0; k -= 2, yukari = !yukari) { if (k === 6) k--; for (let i = 0; i < n; i++) for (const c of [k, k - 1]) { const r = yukari ? n - 1 - i : i; if (!dolu(r, c)) bit.push(al(r, c) ^ (M(r, c) === 0 ? 1 : 0)); } }
	const soz = Array.from({ length: bit.length >> 3 }, (_, i) => bit.slice(i * 8, i * 8 + 8).reduce((a, b) => a << 1 | b, 0)), [, a1, u1, a2, u2] = BLOK[s - 1]!, boy = [...Array<number>(a1).fill(u1), ...Array<number>(a2).fill(u2)], blok: number[][] = boy.map(() => []);
	let o = 0;
	for (let i = 0; i < Math.max(...boy); i++) boy.forEach((u, b) => { if (i < u) blok[b]!.push(soz[o++]!); });
	const d = blok.flat().map((x) => x.toString(2).padStart(8, '0')).join(''), g = s < 10 ? 8 : 16;
	assert.equal(d.slice(0, 4), '0100', 'bayt kipi');
	const u = parseInt(d.slice(4, 4 + g), 2);
	return new TextDecoder().decode(Uint8Array.from({ length: u }, (_, i) => parseInt(d.slice(4 + g + i * 8, 12 + g + i * 8), 2)));
}
/** Beyaz kenarı da denetleyerek SVG yolundan kareye döner. */
function yoldan(p: string, n: number): Matris { const v = new Uint8Array(n * n); for (const m of p.matchAll(/M(\d+) (\d+)h(\d+)v1h-\3z/g)) for (let i = 0; i < +m[3]!; i++) { const k = +m[1]! - 4 + i, r = +m[2]! - 4; assert.ok(k >= 0 && k < n && r >= 0 && r < n, 'sessiz kenar'); v[r * n + k] = 1; } return { n, v }; }

test('kod çözülünce yazının kendisi çıkar: SVG de PNG de', () => {
	for (const t of ['https://example.com/a?b=1&c=ç', 'ĞÜŞİÖÇ ığüşöç ₺', wifi('Ev "5G"; üst\\kat', 'pa;ro,la:12"3\\'), 'x', 'uzun yazı '.repeat(19)]) {
		const m = matris(t)!;
		assert.equal(coz(m), t);
		assert.equal(coz(yoldan(yol(m), m.n)), t);
		const p = Buffer.from(png(m)), boy = p.readUInt32BE(16), parca: Record<string, Buffer> = {};
		for (let i = 8; i < p.length;) { const u = p.readUInt32BE(i), ad = p.toString('latin1', i + 4, i + 8); parca[ad] = p.subarray(i + 8, i + 8 + u); assert.equal(p.readUInt32BE(i + 8 + u), crc32(p.subarray(i + 4, i + 8 + u)) >>> 0, ad); i += u + 12; }
		const ham = inflateSync(parca.IDAT!), gen = Math.ceil(boy / 8) + 1, kat = boy / (m.n + 8), koyu = (r: number, k: number): number => { const x = Math.floor((k + 4.5) * kat), y = Math.floor((r + 4.5) * kat); return ham[y * gen + 1 + (x >> 3)]! >> 7 - (x & 7) & 1 ? 0 : 1; };
		assert.ok(Number.isInteger(kat) && kat >= 4 && boy > 700); assert.equal(ham.length, gen * boy);
		assert.equal(coz({ n: m.n, v: Uint8Array.from(m.v, (_, i) => koyu(Math.floor(i / m.n), i % m.n)) }), t);
		for (const i of [-1, -4, m.n, m.n + 3]) for (let k = -4; k < m.n + 4; k++) assert.equal(koyu(i, k) + koyu(k, i), 0, 'beyaz kenar');
	}
});
test('sığmayan yazı null; orta pay yetmezse düşük pay denenir', () => { assert.equal(matris('a'.repeat(3000)), null); assert.equal(matris('a'.repeat(2900))!.n, 177); });
test('yarım çizim: yalnız seçilen kareler', () => { const m = matris('x')!; assert.equal(yol(m, () => false), ''); assert.equal(yol(m, (i) => i === 0), 'M4 4h1v1h-1z'); });
