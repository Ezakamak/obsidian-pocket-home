/* Hızlı ekle: "salı 18:00 fizik testi", "akşam 8'de annemi ara", "friday 6pm gym", "market 125 tl", "not: fikir". Türkçe ve İngilizce. */
import { yer } from './dil.ts';
import { sayi } from './veri/gunluk.ts';
export type Giris = { tur: 'not'; metin: string } | { tur: 'para'; metin: string; tutar: number } | { tur: 'is'; metin: string; saat: string; gun: number | null };
const buyuk = (s: string): string => s.slice(0, 1).toLocaleUpperCase(yer()) + s.slice(1);
const GUN = [['pazar', 'sunday'], ['pazartesi', 'monday'], ['salı', 'tuesday'], ['çarşamba', 'wednesday'], ['perşembe', 'thursday'], ['cuma', 'friday'], ['cumartesi', 'saturday']];
const AY = [['ocak', 'jan(?:uary)?'], ['şubat', 'feb(?:ruary)?'], ['mart', 'mar(?:ch)?'], ['nisan', 'apr(?:il)?'], ['mayıs', 'may'], ['haziran', 'june?'], ['temmuz', 'july?'], ['ağustos', 'aug(?:ust)?'], ['eylül', 'sep(?:t(?:ember)?)?'], ['ekim', 'oct(?:ober)?'], ['kasım', 'nov(?:ember)?'], ['aralık', 'dec(?:ember)?']];
const B0 = '(?:^|\\s)', S0 = '(?=\\s|$)', DE = "(?:['’]?(?:de|da|te|ta))?";
/** Metinden günü ayırır: bugünden kaç gün sonra, kalan metin. */
function gunu(t: string, simdi: Date): { gun: number | null; t: string } {
	const sil = (m: RegExpExecArray): string => (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim(), ara = (r: string): RegExpExecArray | null => new RegExp(B0 + r + S0, 'i').exec(t);
	let m: RegExpExecArray | null;
	if ((m = ara('(?:öbür gün|yarından sonra|(?:the )?day after tomorrow)'))) return { gun: 2, t: sil(m) };
	if ((m = ara('(?:yarın|tomorrow)'))) return { gun: 1, t: sil(m) };
	if ((m = ara('(?:bugün|today)'))) return { gun: 0, t: sil(m) };
	for (let a = 0; a < 12; a++) {
		const [tr, en] = AY[a]!;
		if ((m = ara(`(?:on )?(\\d{1,2}) (?:${tr}|${en})`) ?? ara(`(?:on )?(?:${en}) (\\d{1,2})(?:st|nd|rd|th)?`))) {
			const g = +m[1]!, d = new Date(simdi.getFullYear(), a, g, 12), bas = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate(), 12);
			if (d.getMonth() !== a || g < 1) continue;
			if (d < bas) d.setFullYear(d.getFullYear() + 1);
			return { gun: Math.round((+d - +bas) / 864e5), t: sil(m) };
		}
	}
	for (let g = 0; g < 7; g++) {
		const [tr, en] = GUN[g]!;
		/* "pazar alışverişi" gün değildir: pazar tek başına yalnız sonda, saatin yanında ya da "günü" ile gün sayılır */
		const k = tr === 'pazar' ? '(?:(?:haftaya |gelecek )?pazar günü|(?:haftaya|gelecek) pazar|pazar$|pazar(?= \\d{1,2}[:.]\\d\\d| saat | sabah| akşam))' : `(?:(?:haftaya|gelecek) )?${tr}(?: günü)?`;
		if ((m = ara(k) ?? ara(`(?:on |next )*${en}`))) return { gun: ((g - simdi.getDay() + 7) % 7 || 7) + (/haftaya|gelecek|next/i.test(m[0]) && (g - simdi.getDay() + 7) % 7 > 0 ? 7 : 0), t: sil(m) };
	}
	return { gun: null, t };
}
/** Saati ayırır: 18:00, akşam 8, saat 7'de, 6pm. */
function saati(t: string): { saat: string; t: string } {
	const son = (m: RegExpExecArray, s: number, d: string): { saat: string; t: string } | null => (s > 23 || +d > 59 ? null : { saat: `${String(s).padStart(2, '0')}:${d}`, t: (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim() });
	let m: RegExpExecArray | null, r = null as ReturnType<typeof son>;
	if ((m = new RegExp(`${B0}(?:bu )?(sabah|öğlen|akşam|gece) (?:saat )?(\\d{1,2})(?:[:.](\\d\\d))?${DE}${S0}`, 'i').exec(t))) { const v = m[1]!.toLocaleLowerCase('tr'), h = +m[2]!; r = son(m, h < 12 && (v === 'akşam' || (v === 'gece' && h > 5) || (v === 'öğlen' && h < 6)) ? h + 12 : v === 'gece' && h === 12 ? 0 : h, m[3] ?? '00'); }
	if (!r && (m = new RegExp(`${B0}(?:at )?(\\d{1,2})(?:[:.](\\d\\d))? ?(am|pm)${S0}`, 'i').exec(t)) && +m[1]! <= 12) r = son(m, (+m[1]! % 12) + (/pm/i.test(m[3]!) ? 12 : 0), m[2] ?? '00');
	if (!r && (m = new RegExp(`${B0}(?:saat |at )?([01]?\\d|2[0-3])[:.]([0-5]\\d)${DE}${S0}`, 'i').exec(t))) r = son(m, +m[1]!, m[2]!);
	if (!r && (m = new RegExp(`${B0}(?:saat (\\d{1,2})${DE}|(\\d{1,2})['’](?:de|da|te|ta))${S0}`, 'i').exec(t))) r = son(m, +(m[1] ?? m[2]!), '00');
	return r ?? { saat: '', t };
}
export function ayrikla(q: string, simdi = new Date()): Giris | null {
	const t = q.replace(/\s+/g, ' ').trim();
	let m: RegExpExecArray | null;
	if (!t) return null;
	if ((m = /^not(?:e)?\s*:\s*(.+)/i.exec(t) ?? /^not\s+(.+)/i.exec(t))) return { tur: 'not', metin: m[1]! };
	const S = '(\\d[\\d.,]*)', B = '(?:tl|₺|lira|usd|eur|[$€£])';
	if ((m = new RegExp(`^${S}\\s*${B}\\s+(.+)$`, 'i').exec(t))) m = [m[0], m[2], m[1]] as unknown as RegExpExecArray;
	m ??= new RegExp(`^(.+?)\\s+${S}\\s*${B}$`, 'i').exec(t);
	if (m) { const n = sayi(m[2]!); if (n > 0) return { tur: 'para', metin: buyuk(m[1]!.trim()), tutar: n }; }
	const g = gunu(t, simdi), s = saati(g.t);
	return s.t ? { tur: 'is', metin: buyuk(s.t), saat: s.saat, gun: g.gun } : null;
}
