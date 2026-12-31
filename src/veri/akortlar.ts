/* Çalgılar, düzenler ve nota hesabı. Tel adları bilimsel yazımla: A3 = 220 Hz (La 440 iken). Sıra, çalarken üstten alta. */
export interface Duzen { ad: string; tel: string[]; bam?: string[] }
export interface Calgi { id: string; ad: string; harf: boolean; duzen: Duzen[] }
export const CALGILAR: Calgi[] = [
	{ id: 'kromatik', ad: 'Kromatik', harf: false, duzen: [] },
	/* Bağlamada üst, orta, alt tel. "bam" olanlar aynı gruptaki bir oktav pes teldir. */
	{ id: 'baglama', ad: 'Bağlama', harf: false, duzen: [
		{ ad: 'Bozuk (kara)', tel: ['G2', 'G3', 'D3', 'A2', 'A3'], bam: ['G2', 'A2'] },
		{ ad: 'Bağlama (kısa sap)', tel: ['A2', 'A3', 'G3', 'D3', 'D4'], bam: ['A2', 'D3'] },
		{ ad: 'Misket', tel: ['F#2', 'F#3', 'D3', 'A2', 'A3'], bam: ['F#2', 'A2'] },
		{ ad: 'Müstezat', tel: ['F2', 'F3', 'D3', 'A2', 'A3'], bam: ['F2', 'A2'] },
		{ ad: 'Abdal', tel: ['G3', 'A2', 'A3'], bam: ['A2'] },
	] },
	{ id: 'gitar', ad: 'Gitar', harf: true, duzen: [
		{ ad: 'Standart', tel: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
		{ ad: 'Drop D', tel: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
	] },
	{ id: 'ukulele', ad: 'Ukulele', harf: true, duzen: [
		{ ad: 'Standart', tel: ['G4', 'C4', 'E4', 'A4'] },
		{ ad: 'Pes Sol', tel: ['G3', 'C4', 'E4', 'A4'] },
		{ ad: 'Bariton', tel: ['D3', 'G3', 'B3', 'E4'] },
	] },
	{ id: 'bas', ad: 'Bas', harf: true, duzen: [
		{ ad: '4 tel', tel: ['E1', 'A1', 'D2', 'G2'] },
		{ ad: '5 tel', tel: ['B0', 'E1', 'A1', 'D2', 'G2'] },
	] },
	{ id: 'keman', ad: 'Keman', harf: false, duzen: [{ ad: 'Standart', tel: ['G3', 'D4', 'A4', 'E5'] }] },
];
const HARF = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], HECE = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
/** "F#3" → 54 */
export const midi = (ad: string): number => { const m = /^([A-G])(#?)(-?\d)$/.exec(ad)!; return { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1] as 'C']! + (m[2] ? 1 : 0) + (+m[3]! + 1) * 12; };
export const notaAdi = (n: number, harf: boolean): { ad: string; oktav: number } => ({ ad: (harf ? HARF : HECE)[((n % 12) + 12) % 12]!, oktav: Math.floor(n / 12) - 1 });
export const siklik = (n: number, la = 440): number => la * 2 ** ((n - 69) / 12);
export const sent = (f: number, hedef: number): number => 1200 * Math.log2(f / hedef);
/** Sesin en yakın olduğu hedef. Hedef yoksa en yakın yarım ses. */
export function yakin(f: number, hedefler: number[], la = 440): { n: number; sent: number } {
	const n = hedefler.length ? hedefler.reduce((a, b) => (Math.abs(sent(f, siklik(b, la))) < Math.abs(sent(f, siklik(a, la))) ? b : a)) : Math.round(69 + 12 * Math.log2(f / la));
	return { n, sent: sent(f, siklik(n, la)) };
}
/** Aranacak ses aralığı. Kilitli telde dardır; oktav karışması ve şebeke uğultusu böyle dışarıda kalır. */
export function aralik(hedefler: number[], la: number, kilit: number | null): { minFrequency: number; maxFrequency: number } {
	const h = kilit !== null ? [kilit] : hedefler;
	return h.length ? { minFrequency: siklik(Math.min(...h) - 6, la), maxFrequency: siklik(Math.max(...h) + 7, la) } : { minFrequency: 40, maxFrequency: 1600 };
}
/**
 * Okumaları yatıştırır: son yedi okumanın ortancası gösterilir. Tek tük sıçrama (oktav, tırnak sesi) atılır,
 * art arda üç okuma yeni sesi gösterirse ona geçilir.
 */
export class Takip {
	private l: number[] = [];
	private aday: number[] = [];
	private tamT = 0;
	son = 0;
	ekle(f: number, t: number): number {
		if (t - this.son > 900) this.l = [];
		this.son = t;
		const o = this.ortanca();
		if (o && Math.abs(sent(f, o)) > 70) {
			this.aday = this.aday.filter((a) => Math.abs(sent(a, f)) < 50);
			this.aday.push(f);
			if (this.aday.length < 3) return o;
			this.l = this.aday; this.aday = [];
		} else { this.aday = []; this.l.push(f); if (this.l.length > 7) this.l.shift(); }
		return this.ortanca();
	}
	private ortanca(): number { const s = [...this.l].sort((a, b) => a - b), k = s.length >> 1; return !s.length ? 0 : s.length % 2 ? s[k]! : (s[k - 1]! + s[k]!) / 2; }
	/** Ses hedefte yeterince (yarım saniye) durdu mu? */
	tam(s: number, t: number, sinir = 4): boolean {
		if (this.l.length < 3 || Math.abs(s) > sinir) { this.tamT = 0; return false; }
		this.tamT ||= t;
		return t - this.tamT > 500;
	}
	sifirla(): void { this.l = []; this.aday = []; this.tamT = 0; this.son = 0; }
}
