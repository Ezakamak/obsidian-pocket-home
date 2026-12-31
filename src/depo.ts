/**
 * Canlı kartların son başarılı yanıtı cihazda durur: uygulama kapanıp açılınca ya da bağlantı yokken kart boş kalmaz.
 * Kasaya ve ayar dosyasına yazılmaz, eşitlenmez. Yer dolmasın diye süresi geçen, sonra süresi en erken dolacak kayıtlar atılır: yıllık vakit tablosu günlük fiyatlardan önce silinmez.
 */
export interface Saklama { al(ad: string): unknown; yaz(ad: string, v: string | null): void }
const DIZIN = 'pocket-home-dizin', ON = 'pocket-home:', EN_COK = 80, BOY = 1_500_000, TEK = 300_000;
type Dizin = Record<string, [zaman: number, omur: number, boy: number]>;
export class Depo {
	private s: Saklama;
	constructor(s: Saklama) { this.s = s; }
	private json(ad: string): unknown { try { const v = this.s.al(ad); return typeof v === 'string' ? JSON.parse(v) : v; } catch { return null; } }
	private dizin(): Dizin { const d = this.json(DIZIN); return typeof d === 'object' && d !== null && !Array.isArray(d) ? (d as Dizin) : {}; }
	/** bicim: kaydın biçim numarası; eklenti güncellenip biçim değişince eski kayıt okunmaz. */
	oku<T>(ad: string, bicim: number): { zaman: number; deger: T } | null {
		const v = this.json(ON + ad) as { b?: unknown; z?: unknown; d?: unknown } | null;
		return v && v.b === bicim && typeof v.z === 'number' && v.z <= Date.now() + 60000 && v.d !== undefined && v.d !== null ? { zaman: v.z, deger: v.d as T } : null;
	}
	yaz(ad: string, bicim: number, zaman: number, omur: number, deger: unknown): void {
		try {
			const m = JSON.stringify({ b: bicim, z: zaman, d: deger }), d = this.dizin();
			if (m.length > TEK) return;
			delete d[ad];
			const l = Object.entries(d).filter(([k, [z, o]]) => zaman - z < o || (this.s.yaz(ON + k, null), false)).sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1]);
			let t = m.length, n = 1;
			const kalan = l.filter(([k, [, , b]]) => { if (n < EN_COK && t + b <= BOY) { n++; t += b; return true; } this.s.yaz(ON + k, null); return false; });
			this.s.yaz(ON + ad, m);
			this.s.yaz(DIZIN, JSON.stringify(Object.fromEntries([[ad, [zaman, omur, m.length]], ...kalan])));
		} catch (e) { console.warn('Pocket Home önbelleği', e); }
	}
	/** Kart kaldırılınca o karta ait kayıtlar silinir. */
	sil(on: string): void { const d = this.dizin(); for (const k of Object.keys(d)) if (k.startsWith(on)) { this.s.yaz(ON + k, null); delete d[k]; } this.s.yaz(DIZIN, JSON.stringify(d)); }
}
