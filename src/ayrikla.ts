/* Hızlı ekle: "18:00 fizik testi yarın", "market 125 tl", "not: fikir". */
import { sayi } from './veri/gunluk.ts';
export type Giris = { tur: 'not'; metin: string } | { tur: 'para'; metin: string; tutar: number } | { tur: 'is'; metin: string; saat: string; ertesi: boolean };
const buyuk = (s: string): string => s.slice(0, 1).toLocaleUpperCase('tr') + s.slice(1);
export function ayrikla(q: string): Giris | null {
	let t = q.replace(/\s+/g, ' ').trim(), m: RegExpExecArray | null;
	if (!t) return null;
	if ((m = /^not(?:e)?\s*:\s*(.+)/i.exec(t) ?? /^not\s+(.+)/i.exec(t))) return { tur: 'not', metin: m[1]! };
	const h = /(?:^|\s)([01]?\d|2[0-3])[:.]([0-5]\d)(?=\s|$)/.exec(t), S = '(\\d[\\d.,]*)', B = '(?:tl|₺|lira|usd|eur|[$€£])';
	if ((m = new RegExp(`^${S}\\s*${B}\\s+(.+)$`, 'i').exec(t))) m = [m[0], m[2], m[1]] as unknown as RegExpExecArray;
	m ??= new RegExp(`^(.+?)\\s+${S}\\s*${B}$`, 'i').exec(t);
	if (m) { const n = sayi(m[2]!); if (n > 0) return { tur: 'para', metin: buyuk(m[1]!.trim()), tutar: n }; }
	if (h) t = t.replace(h[0], ' ');
	const y = /(^|\s)(yarın|tomorrow)(?=\s|$)/i, ertesi = y.test(t);
	t = t.replace(y, ' ').replace(/\s+/g, ' ').trim();
	return t ? { tur: 'is', metin: buyuk(t), saat: h ? h[1]!.padStart(2, '0') + ':' + h[2] : '', ertesi } : null;
}
