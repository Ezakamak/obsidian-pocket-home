/* Tekrar kartlarının ve QR kodun hesabı. Ekrandan bağımsızdır, test/kart.test.ts bunu sınar. */
import qrcode from 'qrcode-generator';

/** b: kutu, d: sonraki gün, t: son yanıtlanan gün, s: son yanıtın anı */
export interface Kayit { b: number; d: string; t: string; s: number }
export type Defter = Record<string, Kayit>;
export interface Kart { k: string; q: string; a: string; n: string }
/** Kutudaki kart kaç gün sonra gelir. 0: yeni ya da unutulmuş. */
export const KUTU = [0, 1, 3, 7, 16, 35];
const oku = (m: Defter, k: string): Kayit | null => { const r = Object.hasOwn(m, k) ? m[k] : null; return r && typeof r === 'object' && typeof r.d === 'string' ? r : null; };
const kutu = (r: Kayit | null): number => Math.min(5, Math.max(0, Math.trunc(Number(r?.b)) || 0));

/** Yanıttan sonraki kutu. g: 0 unuttum, 1 zor, 2 biliyorum */
export const sonrakiKutu = (m: Defter, k: string, g: number): number => { const b = kutu(oku(m, k)); return g === 0 ? 0 : g === 1 ? Math.max(1, b) : Math.min(5, b + 1); };
/** gun(n): bugünden n gün sonrası, YYYY-AA-GG */
export const yanitla = (m: Defter, k: string, g: number, gun: (n: number) => string, an: number): Kayit => { const b = sonrakiKutu(m, k, g); return { b, d: gun(KUTU[b]!), t: gun(0), s: an }; };
/** Bugün sorulacaklar: hiç sorulmamış olan ve en eskiden görülen önce. */
export const sira = (l: Kart[], m: Defter, bugun: string): Kart[] => l.filter((q) => !((oku(m, q.k)?.d ?? '') > bugun)).sort((a, b) => (oku(m, a.k)?.s || 0) - (oku(m, b.k)?.s || 0));

export interface Ozet { kalan: number; biten: number; kutular: number[]; gelecek: number[]; sonra: number; ilk: { gun: string; adet: number } | null; kayitli: number }
/** gelecek[0] yarındır; yedi günden uzaktakiler "sonra"da toplanır. */
export function ozet(l: Kart[], m: Defter, gun: (n: number) => string): Ozet {
	const o: Ozet = { kalan: 0, biten: 0, kutular: KUTU.map(() => 0), gelecek: Array<number>(7).fill(0), sonra: 0, ilk: null, kayitli: 0 }, bugun = gun(0), gunler = o.gelecek.map((_, i) => gun(i + 1));
	for (const q of l) {
		const r = oku(m, q.k);
		o.kutular[kutu(r)]!++;
		if (r) o.kayitli++;
		if (!r || !(r.d > bugun)) { o.kalan++; continue; }
		if (r.t === bugun) o.biten++;
		const i = gunler.indexOf(r.d);
		if (i >= 0) o.gelecek[i]!++; else o.sonra++;
		if (!o.ilk || r.d < o.ilk.gun) o.ilk = { gun: r.d, adet: 1 }; else if (r.d === o.ilk.gun) o.ilk.adet++;
	}
	return o;
}
/** Kartta işaretsiz yazı durur; saklanan anahtar notta yazdığı gibidir. */
export const sade = (s: string): string => s.replace(/!?\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/(\*\*|__|==|~~|`)(?=\S)(.+?)\1/g, '$2');

/* ---- QR ---- */
/** Wi-Fi bağlantı kodu. Parola boşsa ağ açıktır. */
export const wifi = (ad: string, parola: string): string => { const e = (s: string): string => s.replace(/[\\;,:"]/g, '\\$&'); return `WIFI:T:${parola ? 'WPA' : 'nopass'};S:${e(ad)};${parola ? `P:${e(parola)};` : ''};`; };
export interface Matris { n: number; v: Uint8Array }
/** Yazının QR karesi; sığmıyorsa null. Uzun yazıda hata payı ortadan aza iner. */
export function matris(metin: string): Matris | null {
	qrcode.stringToBytes = (s: string) => [...new TextEncoder().encode(s)];
	for (const pay of ['M', 'L'] as const) try {
		const q = qrcode(0, pay);
		q.addData(metin); q.make();
		const n = q.getModuleCount(), v = new Uint8Array(n * n);
		for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) v[r * n + k] = q.isDark(r, k) ? 1 : 0;
		return { n, v };
	} catch { /* sığmadı */ }
	return null;
}
/** SVG yolu. Yan yana kareler tek parça çizilir, aralarında ince çizgi kalmaz. secim: hangi kareler. */
export function yol({ n, v }: Matris, secim: (i: number) => boolean = () => true): string {
	let p = '';
	for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) {
		let u = 0;
		while (k + u < n && v[r * n + k + u] && secim(r * n + k + u)) u++;
		if (u) { p += `M${k + 4} ${r + 4}h${u}v1h-${u}z`; k += u; }
	}
	return p;
}
/** Siyah beyaz PNG, dört karelik beyaz kenarla. Tuvalden okunmaz: iOS tuval okumasına gürültü katabiliyor. */
export function png({ n, v }: Matris, en = 900): Uint8Array<ArrayBuffer> {
	const kat = Math.max(4, Math.floor(en / (n + 8))), boy = (n + 8) * kat, gen = Math.ceil(boy / 8) + 1, ham = new Uint8Array(gen * boy).fill(255);
	for (let y = 0; y < boy; y++) {
		ham[y * gen] = 0;
		const r = Math.floor(y / kat) - 4;
		if (r < 0 || r >= n) continue;
		for (let x = 4 * kat; x < (n + 4) * kat; x++) if (v[r * n + Math.floor(x / kat) - 4]) ham[y * gen + 1 + (x >> 3)]! &= ~(128 >> (x & 7));
	}
	const s32 = (x: number): number[] => [x >>> 24, x >>> 16 & 255, x >>> 8 & 255, x & 255], z: number[][] = [[0x78, 1]];
	let a = 1, b = 0;
	for (let i = 0; i < ham.length; i++) { a = (a + ham[i]!) % 65521; b = (b + a) % 65521; }
	const govde = new Uint8Array(2 + Math.ceil(ham.length / 65535) * 5 + ham.length + 4);
	let o = 0;
	const ekle = (l: ArrayLike<number>): void => { govde.set(l, o); o += l.length; };
	ekle(z[0]!);
	for (let i = 0; i < ham.length; i += 65535) { const d = ham.subarray(i, i + 65535), u = d.length; ekle([i + 65535 >= ham.length ? 1 : 0, u & 255, u >> 8, ~u & 255, ~u >> 8 & 255]); ekle(d); }
	ekle(s32((b << 16 | a) >>> 0));
	const parca = (ad: string, d: Uint8Array): Uint8Array => {
		const p = new Uint8Array(d.length + 12), ic = p.subarray(4, 8 + d.length);
		p.set(s32(d.length)); for (let i = 0; i < 4; i++) p[4 + i] = ad.charCodeAt(i); p.set(d, 8);
		let c = -1;
		for (const x of ic) { c ^= x; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); }
		p.set(s32(~c >>> 0), 8 + d.length);
		return p;
	};
	const l = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), parca('IHDR', new Uint8Array([...s32(boy), ...s32(boy), 1, 0, 0, 0, 0])), parca('IDAT', govde), parca('IEND', new Uint8Array())], son = new Uint8Array(l.reduce((t, q) => t + q.length, 0));
	let y = 0;
	for (const q of l) { son.set(q, y); y += q.length; }
	return son;
}
/** Kod okutulunca ne olur. site: bağlantı, eksik: başında https olmayan site adresi */
export function turu(metin: string): { tur: 'site' | 'eksik' | 'yazi'; ad: string } {
	const m = metin.trim();
	if (/^https?:\/\/\S+$/i.test(m)) try { return { tur: 'site', ad: new URL(m).hostname.replace(/^www\./, '') }; } catch { /* yazı */ }
	return /^(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[/?#]\S*)?$/i.test(m) ? { tur: 'eksik', ad: m } : { tur: 'yazi', ad: m };
}
