/* Liste, skor ve saat hesapları. Obsidian'a ve ekrana bağlı değildir. */
import { sayi } from './gunluk.ts';
import { yer } from '../dil.ts';

export interface Satir { satir: number; ham: string }
const BIRIM: Record<string, string> = { tl: 'TL', '₺': 'TL', try: 'TL', '€': 'EUR', eur: 'EUR', $: 'USD', usd: 'USD', '£': 'GBP', gbp: 'GBP' };
const TUTAR = /^(.*?)([\s:,–-]*)(?:([$€£₺])\s?(\d[\d.,]*)|(\d[\d.,]*)\s*(tl|try|₺|eur|€|usd|\$|gbp|£))\s*$/i;
/** "Yumurta 85 TL" → ad "Yumurta", tutar 85. Para birimi yazılmamış sayı tutar değildir: "Yumurta 15". */
export function tutarAyir(t: string): { ad: string; n: number; b: string } {
	/* Tutar bir sayının ortasından başlamaz. Düzenli ifadede geriye bakılmaz: iOS 16.4 öncesinde eklenti hiç açılmaz. */
	const m = TUTAR.exec(t), n = m && !/[\d.,]$/.test(m[1]! + m[2]!) ? sayi((m[4] ?? m[5])!.replace(/[.,]$/, '')) : NaN;
	return m && Number.isFinite(n) ? { ad: m[1]!.trim() || t, n, b: BIRIM[(m[3] ?? m[6])!.toLowerCase()]! } : { ad: t, n: 0, b: '' };
}
export const fiyat = (n: number, b: string): string => { const k = Number.isInteger(+n.toFixed(2)) ? 0 : 2; return `${n.toLocaleString(yer(), { minimumFractionDigits: k, maximumFractionDigits: k })} ${b}`; };
/** Aynı para birimindekiler toplanır; birimler birbirine karıştırılmaz. */
export function toplam(l: string[]): string {
	const o = new Map<string, number>();
	for (const t of l) { const { n, b } = tutarAyir(t); if (n) o.set(b, (o.get(b) ?? 0) + n); }
	return [...o].map(([b, n]) => fiyat(n, b)).join(' + ');
}

/** Silinen satırlar eski yerlerine döner; başka satıra dokunulmaz. */
export function geriKoy(metin: string, l: Satir[]): string {
	const s = metin.split('\n'), r = metin.includes('\r\n') ? '\r' : '';
	for (const q of [...l].sort((a, b) => a.satir - b.satir)) s.splice(Math.min(q.satir, s.length), 0, q.ham + r);
	return s.join('\n');
}

/** Bir listeye eklenenlerin sayımı: [ad, kaç kez, son ekleme (saniye)]. */
export type Sayim = [string, number, number];
export const kucuk = (t: string): string => tutarAyir(t).ad.toLocaleLowerCase(yer()).replace(/\s+/g, ' ').trim();
export function say(g: Sayim[], t: string, sn: number, en = 60): Sayim[] {
	const k = kucuk(t), e = g.find((q) => kucuk(q[0]) === k);
	if (!k) return g;
	return [[tutarAyir(t).ad.slice(0, 80), (e?.[1] ?? 0) + 1, sn] as Sayim, ...g.filter((q) => q !== e)].slice(0, en);
}
/** Sık eklenenler: en az iki kez eklenmiş, şu an listede açık olmayanlar. Yazarken bir kez eklenenler de tamamlanır. */
export function siklar(m: { t: string; ok: boolean }[], g: Sayim[], q = '', en = 8): string[] {
	const o = new Map<string, { ad: string; n: number; s: number }>(), acik = new Set(m.filter((x) => !x.ok).map((x) => kucuk(x.t))), not = new Map<string, { ad: string; n: number }>();
	for (const x of m) { const k = kucuk(x.t); not.set(k, { ad: tutarAyir(x.t).ad, n: (not.get(k)?.n ?? 0) + 1 }); }
	for (const [k, x] of not) o.set(k, { ...x, s: 0 });
	for (const [ad, n, s] of g) { const k = kucuk(ad); o.set(k, { ad, n: Math.max(n, not.get(k)?.n ?? 0), s }); }
	const a = kucuk(q), l = [...o].filter(([k]) => k && !acik.has(k) && k !== a);
	const say_ = (x: { n: number; s: number }, y: { n: number; s: number }): number => y.n - x.n || y.s - x.s;
	return (a ? l.filter(([k]) => k.startsWith(a) || k.includes(' ' + a)) : l.filter(([, x]) => x.n > 1)).sort((x, y) => say_(x[1], y[1])).slice(0, en).map(([, x]) => x.ad);
}

/** Skor geçmişi: [oyuncu, fark, saniye]. */
export type Hamle = [number, number, number];
export type Oyuncu = [string, number];
/** Eski ya da bozuk kayıt oyunu düşürmesin. */
export function oyuncular(v: unknown, ilk: Oyuncu[]): Oyuncu[] {
	const l = (Array.isArray(v) ? v : []).filter(Array.isArray).slice(0, 6).map((q): Oyuncu => [String(q[0] ?? ''), Number.isFinite(+q[1]) ? +q[1] : 0]);
	return l.length > 1 ? l : ilk.map((q) => [q[0], q[1]]);
}
export const hamleler = (v: unknown, n: number): Hamle[] => (Array.isArray(v) ? v : []).filter((q): q is Hamle => Array.isArray(q) && Number.isInteger(q[0]) && q[0] >= 0 && q[0] < n && Number.isFinite(q[1]) && Number.isFinite(q[2])).slice(-HAMLE);
export const HAMLE = 200;
/** Gidişat: başlangıçtan bugüne herkesin sayısı. Aynı oyuncuya art arda dokunuşlar tek adımdır. Başlangıç bugünkü sayıdan geriye hesaplanır, geçmiş kırpılsa da eğri doğru biter. */
export function adimlar(son: number[], g: Hamle[], ara = 3): number[][] {
	const l: Hamle[] = [];
	for (const [i, n, s] of g) { const o = l.at(-1); if (o && o[0] === i && s - o[2] <= ara) { o[1] += n; o[2] = s; } else l.push([i, n, s]); }
	let p = [...son];
	const o = [p];
	for (const [i, n] of l.reverse()) { p = [...p]; p[i]! -= n; o.unshift(p); }
	return o;
}
/** Önde olanın sırası ve farkı. Berabereyse -1. */
export function onde(l: number[]): [number, number] {
	const [a = 0, b = 0] = [...l].sort((x, y) => y - x);
	return a === b ? [-1, 0] : [l.indexOf(a), a - b];
}
/** Etiketler üst üste binmesin: istenen yerler (0-1, yukarıdan) sırayı bozmadan en az ara kadar açılır. */
export function ayir(y: number[], ara: number): number[] {
	const s = y.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v || a.i - b.i), o = [...y];
	for (let k = 1; k < s.length; k++) s[k]!.v = Math.max(s[k]!.v, s[k - 1]!.v + ara);
	const tas = (s.at(-1)?.v ?? 0) - 1;
	if (tas > 0) { s.at(-1)!.v -= tas; for (let k = s.length - 2; k >= 0; k--) s[k]!.v = Math.min(s[k]!.v, s[k + 1]!.v - ara); }
	for (const q of s) o[q.i] = q.v;
	return o;
}

/** Bugünün pomodoro turları: { g: gün, l: [[bitiş, dakika]] }. Gün değişince baştan başlar. */
export interface Turlar { g: string; l: [number, number][] }
const gunu = (t: number): string => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export const bugunku = (h: Turlar | undefined, t: number): [number, number][] => (h?.g === gunu(t) && Array.isArray(h.l) ? h.l : []);
export function turYaz(h: Turlar | undefined, bitis: number, dk: number): Turlar { return dk < 1 ? h ?? { g: gunu(bitis), l: [] } : { g: gunu(bitis), l: [...bugunku(h, bitis), [bitis, Math.round(dk)] as [number, number]].slice(-24) }; }
/** Son kullanılan süreler, yenisi başta. */
export const sureYaz = (l: number[] | undefined, s: number): number[] => [s, ...(Array.isArray(l) ? l : []).filter((q) => q !== s)].slice(0, 4);
