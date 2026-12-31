/* Metronom ve akort ekranlarının hesabı: tempo, ölçü, sarkacın ses saatine göre yeri, sapma izi. */
export const EN_AZ = 40, EN_COK = 220;
/** Ölçüler ve ilk vurguları; 1 vurgulu vuruş. 6/8 üçerli iki gruptur. */
export const OLCU: Record<string, string> = { '2/4': '10', '3/4': '100', '4/4': '1000', '6/8': '100100' };
export const tempo = (b: unknown): number => { const n = Math.round(Number(b)); return Number.isFinite(n) && n > 0 ? Math.max(EN_AZ, Math.min(EN_COK, n)) : 100; };
export const tempoAdi = (b: number): string => ([[60, 'Largo'], [76, 'Adagio'], [108, 'Andante'], [120, 'Moderato'], [156, 'Allegro'], [176, 'Vivace']] as [number, string][]).find((q) => b < q[0])?.[1] ?? 'Presto';
/** Kayıtlı vurgu ölçüye uymuyorsa ölçünün kendisininki. */
export const vurgu = (olcu: string, kayit?: unknown): string => { const v = OLCU[olcu]!; return typeof kayit === 'string' && kayit.length === v.length && /^[01]+$/.test(kayit) ? kayit : v; };
export const vurguCevir = (v: string, i: number): string => [...v].map((q, k) => (k === i ? (q === '1' ? '0' : '1') : q)).join('');
/** Dokunuş anlarından (ms) tempo; üç dokunuştan azsa bilinmez. */
export const dokunTempo = (l: number[]): number | null => (l.length > 2 && l.at(-1)! > l[0]! ? tempo(6e4 * (l.length - 1) / (l.at(-1)! - l[0]!)) : null);
/* Ağırlık gerçek metronomdaki gibi: yavaşta çubuğun ucunda, hızlıda dibe yakın. Aralıklar oran olarak eşit, 40-80 ile 80-160 aynı boydadır. */
const ALT = 0.2, UST = 0.79, ORAN = Math.log(EN_COK / EN_AZ);
export const agirlik = (b: number): number => UST - (UST - ALT) * Math.log(b / EN_AZ) / ORAN;
export const agirliktan = (y: number): number => tempo(EN_AZ * Math.exp((UST - Math.max(ALT, Math.min(UST, y))) / (UST - ALT) * ORAN));
export interface Vurus { n: number; t: number; i: number }
/** t anında kaçıncı vuruştayız, kesirli. l: çalınan ya da çalınacak vuruşlar, sıralı; tempo değişince de sıçramaz çünkü iki vuruşun arası bölünür. */
export function faz(l: Vurus[], sonra: number, t: number): { f: number; i: number } | null {
	let k = l.length - 1;
	while (k >= 0 && l[k]!.t > t) k--;
	if (k < 0) return null;
	const a = l[k]!, b = l[k + 1]?.t ?? sonra;
	return { f: a.n + Math.max(0, Math.min(1, (t - a.t) / Math.max(0.05, b - a.t))), i: a.i };
}
/** Sarkaç her vuruşta ortadan geçer, iki vuruş arasında bir yana gider gelir. */
export const aci = (f: number, genlik: number): number => genlik * Math.sin(Math.PI * f);
export interface Olcum { t: number; s: number; n: number }
/** Son ölçümlerin izi: x 0..100 (50 tam, her birim bir sent), y 0..100 (0 şimdi). Ses kesilince ya da nota değişince çizgi kopar. */
export function izYolu(l: Olcum[], simdi: number, sure: number): string {
	let d = '', once: Olcum | null = null;
	for (const q of l) {
		const y = (simdi - q.t) / sure * 100;
		if (y > 100) continue;
		d += `${once && q.n === once.n && q.t - once.t < 260 ? 'L' : 'M'}${(50 + Math.max(-50, Math.min(50, q.s))).toFixed(1)} ${Math.max(0, y).toFixed(1)}`;
		once = q;
	}
	return d;
}
