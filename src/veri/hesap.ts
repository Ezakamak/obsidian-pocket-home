/*
 * Hesap makinesi ve çeviricinin ekransız kısmı: işlem, tuşlar, sayının yazılışı, kur geçmişi.
 * İşlem yazısı: rakamlar, ondalık virgülü, + − × ÷ ve %. "−3" sayının önündeki eksi de aynı karakterdir.
 */
const PARCA = /−?\d+(?:,\d*)?%?|[+−×÷]/g, ISLEM = /^[+−×÷]$/, US = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/* Rakamdan ya da yüzdeden sonraki − işlemdir, sayının eksisi değil. Düzenli ifadede geriye bakılmaz: iOS 16.4 öncesinde eklenti hiç açılmaz. */
const parcala = (t: string): string[] => [...t.matchAll(PARCA)].flatMap(({ 0: x, index: i }) => (x.length > 1 && x.startsWith('−') && i && !ISLEM.test(t[i - 1]!) ? ['−', x.slice(1)] : [x]));
const deger = (x: string): number => parseFloat(x.replace(',', '.').replace('−', '-')) / (x.endsWith('%') ? 100 : 1);
/** İkili kayan nokta artığı (0,1 + 0,2) görünmesin diye yuvarlanır; tam sayılara dokunulmaz. */
const duz = (n: number): string => ((Number.isSafeInteger(n) ? n : +n.toPrecision(Math.abs(n) < 1e6 ? 12 : 15)) + 0).toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 20 }).replace('.', ',').replace('-', '−');
/** Çarpma ve bölme önce. Toplama ya da çıkarmada tek başına duran yüzde, o ana kadarki toplamın yüzdesidir: 100+10% = 110. Hesaplanamıyorsa null. */
export function hesapla(t: string): string | null {
	const a = parcala(t);
	if (!a.length || a.join('') !== t) return null;
	if (ISLEM.test(a.at(-1)!)) a.pop();
	if (!a.length || a.some((x, i) => ISLEM.test(x) !== (i % 2 === 1))) return null;
	let top = 0;
	for (let i = 0; i < a.length;) {
		const is = i ? a[i++]! : '+', ilk = i === 0, x = a[i++]!;
		let v = deger(x), tek = x.endsWith('%');
		for (; a[i] === '×' || a[i] === '÷'; i += 2) { const w = deger(a[i + 1]!); v = a[i] === '×' ? v * w : v / w; tek = false; }
		if (tek && !ilk) v *= top;
		top = is === '−' ? top - v : top + v;
	}
	return Number.isFinite(top) ? duz(top) : null;
}
/** Yazıda yapılmış bir işlem var mı: tek başına sayı değilse. */
export const islemli = (t: string): boolean => parcala(t).length > 2 || /%$/.test(t);
/** Bir tuşa basılınca yazı ne olur. taze: az önce = basıldı; rakam yeni hesap başlatır, işlem sonuçtan sürer. */
export function tusla(x: string, k: string, taze = false): string {
	if (k === 'C') return '';
	if (k === '⌫') return x.slice(0, -1).replace(/(^|[+−×÷])−$/, '$1');
	if (k === '±') return x.replace(/(^|[+−×÷])(−?)(\d[\d,]*%?)$/, (_, a: string, n: string, d: string) => a + (n ? '' : '−') + d);
	if (ISLEM.test(k)) { const b = x.replace(/[+−×÷]$/, '').replace(/,$/, ''); return b ? b + k : k === '−' ? k : ''; }
	if (k === '%') return /[\d,]$/.test(x) ? x.replace(/,$/, '') + '%' : x;
	if (!/^[\d,]$/.test(k)) return x;
	const o = taze ? '' : x.endsWith('%') ? x + '×' : x, n = /[\d,]*$/.exec(o)![0];
	const y = k === ',' ? (n.includes(',') ? o : o + (n ? ',' : '0,')) : n === '0' ? o.slice(0, -1) + k : o + k;
	return y.length > 60 || (k !== ',' && n.replace(',', '').length >= 15) ? x : y;
}
/** Ekrandaki yazılış: binlik ayraç, işlemlerin çevresinde ince boşluk, işlemden sonraki eksi sayı ayraç içinde, çok uzun sayı 10 üssüyle. */
export function goster(t: string, tr = true): string {
	const [bin, on] = tr ? ['.', ','] : [',', '.'];
	return parcala(t).map((x, i) => {
		if (ISLEM.test(x)) return `\u2009${x}\u2009`;
		const m = /^(−?)(\d+)(,?)(\d*)(%?)$/.exec(x)!;
		let s = m[2]!.replace(/\B(?=(\d{3})+$)/g, bin) + (m[3] ? on + m[4]! : '');
		if (m[2]!.length > 18) { const [a, b] = Number(m[2]).toExponential(8).split('e+'); s = `${String(+a!).replace('.', on)}\u2009×\u200910${[...b!].map((q) => US[+q]).join('')}`; }
		s = m[1]! + s + m[5]!;
		return i && m[1] ? `(${s})` : s;
	}).join('').trimEnd();
}

/* ---- kur geçmişi: Frankfurter (frankfurter.dev), anahtarsız; merkez bankaları ve resmî kaynakların günlük ortalaması ---- */
export interface Seri { g: string[]; d: number[] }
/** bas: YYYY-AA-GG. 1 birim a kaç b eder. */
export const seriUrl = (a: string, b: string, bas: string): string => `https://api.frankfurter.dev/v2/rates?from=${bas}&base=${a}&quotes=${b}`;
/** Boş metin: kaynak bu parayı tanımıyor, eğri hiç gösterilmez. null: yanıt bozuk. */
export function seriOku(metin: string): Seri | null {
	if (!metin) return { g: [], d: [] };
	let j: unknown;
	try { j = JSON.parse(metin); } catch { return null; }
	if (!Array.isArray(j)) return null;
	const m = new Map<string, number>();
	for (const r of j as { date?: unknown; rate?: unknown }[]) if (typeof r?.date === 'string' && /^\d{4}-\d\d-\d\d$/.test(r.date) && typeof r.rate === 'number' && r.rate > 0 && Number.isFinite(r.rate)) m.set(r.date, r.rate);
	const l = [...m].sort((a, b) => (a[0] < b[0] ? -1 : 1));
	return { g: l.map((q) => q[0]), d: l.map((q) => q[1]) };
}
/** Son `gun` gün; ters: b'den a'ya; kat: ons altını grama çevirmek gibi. Eğri için en az beş gün gerekir. */
export function dilim(s: Seri, gun: number, ters = false, kat = 1): Seri | null {
	const son = Date.parse(s.g.at(-1) ?? ''), i = s.g.findIndex((q) => son - Date.parse(q) <= gun * 864e5);
	return i < 0 || s.g.length - i < 5 ? null : { g: s.g.slice(i), d: s.d.slice(i).map((v) => (ters ? 1 / v : v) * kat) };
}
