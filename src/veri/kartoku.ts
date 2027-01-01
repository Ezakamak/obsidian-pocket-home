/*
 * Notlardaki tekrar kartları. Obsidian'a bağlı değildir.
 * "soru :: cevap" bizim biçimimizdir. Spaced Repetition kullananların kartları da okunur: soru::cevap, soru:::cevap (iki yönlü)
 * ve arasında "?" ya da "??" satırı olan çok satırlı kartlar. O eklentinin <!--SR:…--> kaydı ne gösterilir ne değiştirilir.
 * İlerleme soruyla saklanır (D.kd): " :: " biçiminde sorunun yazılışı değiştirilmez, yoksa eski ilerleme kaybolur.
 */
import { alan } from './json.ts';
import { cizimMi, kuyruk } from './kuyruk.ts';

export interface SoruCevap { soru: string; cevap: string }
/** son: çok satırlı kartı bitiren satır; boşsa boş satır bitirir. */
export interface Ayrac { tek: string; ters: string; cok: string; cokTers: string; son: string }
export const AYRAC: Ayrac = { tek: '::', ters: ':::', cok: '?', cokTers: '??', son: '' };
/** Spaced Repetition eklentisinin kayıtlı ayarları. Alan adları belgelenmemiştir: bulunmayan alan için varsayılan kalır. */
export function ayracOku(ham: unknown): Ayrac {
	const al = (k: string, v: string): string => { const x = alan(ham, k); return typeof x === 'string' && x.trim() ? x.trim() : v; };
	return { tek: al('singleLineCardSeparator', AYRAC.tek), ters: al('singleLineReversedCardSeparator', AYRAC.ters), cok: al('multilineCardSeparator', AYRAC.cok), cokTers: al('multilineReversedCardSeparator', AYRAC.cokTers), son: al('multilineCardEndMarker', '') };
}

/* Dataview alanı: "due:: 2027-01-05". KESIN her yazılışta alandır; ALAN yalnız öndekine bitişik, sonrası boşlukluysa: "day::gün" kart, "day:: 2027-01-05" alandır. */
const KESIN = new Set('due status tags cssclass cssclasses aliases durum etiketler'.split(' '));
const ALAN = new Set(('start starts end created updated modified completed completion cancelled scheduled done state tag type kind class category categories topic priority project area parent child up down next prev previous related source sources author authors url link date day time rating rank genre year pages id uid alias reminder repeat recurrence recurring effort estimate context depends progress cover image publish published mood isbn '
	+ 'tarih etiket tür öncelik proje kaynak yazar puan bitiş başlangıç kategori konu').split(' '));
const MADDE = /^\s*(?:>\s*)*(?:(?:[-*+]|\d+[.)])\s+)?/, ETIKET = /^(?:#[^\s#]+\s+)+/, SR = /\s*<!--SR:.*?(?:-->|$)/g;
/** Kod, bağlantı, köşeli alan ([due:: x], (due:: x)) ve boşluk doldurma ({{1::x}}) aynı uzunlukta örtülür: içlerindeki :: ayraç değildir, yerler kaymaz. */
const ort = (s: string): string => s.replace(/`[^`]*`|\b[a-z][\w+.-]*:\/\/\S+|\[\[[^\]]*\]\]|\{\{.*?\}\}|<!--.*?-->|[[(][^[\]():]{1,40}::[^\])]*[\])]/gi, (x) => '\0'.repeat(x.length));
/** Ayracın tek başına durduğu yer: "::" ararken ":::" sayılmaz. */
const yeri = (s: string, a: string): number => { for (let i = s.indexOf(a); i >= 0; i = s.indexOf(a, i + 1)) { if (s[i - 1] !== a[0] && s[i + a.length] !== a.at(-1)) return i; while (s[i + 1] === a[0]) i++; } return -1; };
/** Alan satırı mı? Öbür yazılışı belirsiz tek sözcükler (isbn2:: x) ancak yanlarında böyle bir satır varsa alan sayılır. */
function alanMi(q: string, bosluk: boolean): boolean {
	const k = q.toLocaleLowerCase('tr').replace(/[\s_-]+/g, ''), i = q.toLowerCase().replace(/[\s_-]+/g, '');
	if ([k, i, k.replace(/(?:date|on|at|tarihi)$/, '')].some((x) => KESIN.has(x) || (bosluk && ALAN.has(x)))) return true;
	/* dependsOn:: x, son_tarih:: x */
	return bosluk && /^[a-z]+(?:[A-Z_-][A-Za-z]*)+$/.test(q);
}
const alanSatiri = (s: string | undefined): boolean => { const m = /^\s*(?:[-*+]\s+)?([^\s:][^:]{0,30}?)::(\s|$)/.exec(s ?? ''); return !!m && alanMi(m[1]!, true); };
/** Bitişik yazılan "a::b" kart mı, yoksa Dataview alanı, kod ya da adres mi? yan: satır, alanların yazıldığı bir öbekte mi */
function kartMi(q: string, a: string, bosluk: boolean, yan: () => boolean): boolean {
	if (alanMi(q, bosluk) || (bosluk && !/\s/.test(q) && yan())) return false;
	/* std::vector, Vec::new(), a::b::c, fe80::1 */
	if (/^(?:std|boost|self|crate|super)$/i.test(q) || /^~?\w+(?:::\w+)*\s*[(<;]/.test(a) || /;\s*$/.test(a) || a.includes('::') || /[{}]\s*$/.test(a) || (/\d/.test(q + a) && /^[\da-f:]+$/i.test(q + a) && /^[\da-f:.]+$/i.test(a))) return false;
	return true;
}
function tekSatir(s: string, y: Ayrac, yan: () => boolean): SoruCevap[] {
	if (!s.includes('::') && !s.includes(y.tek) && !s.includes(y.ters)) return [];
	if (/^\s*(?:\||%%|[{[]?\s*"[^"]*"\s*:)/.test(s)) return [];
	const o = ort(s), kes = (x: string): string => x.replace(SR, '').trimEnd(), bas = /^\s*(?:[-*+] )?/.exec(s)![0].length, b = /\s+::\s+(?=\S)/.exec(o.slice(bas));
	if (b && b.index > 0) { const c = kes(s.slice(bas + b.index + b[0].length)); return c ? [{ soru: s.slice(bas, bas + b.index), cevap: c }] : []; }
	/* yapılacak satırı kart değildir */
	if (/^\s*[-*+] \[.\]/.test(s)) return [];
	const iki = yeri(o, y.ters), i = iki >= 0 ? iki : yeri(o, y.tek);
	if (i < 0) return [];
	const sol = s.slice(0, i).replace(MADDE, '').replace(ETIKET, '').trimEnd(), sag = s.slice(i + (iki >= 0 ? y.ters : y.tek).length), c = kes(sag).trim();
	if (!sol || !c) return [];
	if (iki >= 0) return [{ soru: sol, cevap: c }, { soru: c, cevap: sol }];
	return y.tek !== '::' || kartMi(sol, c, /^\s/.test(sag) && !/\s$/.test(s.slice(0, i)), yan) ? [{ soru: sol, cevap: c }] : [];
}

/** Notun bütün kartları. Kod bloğu ve başka eklentinin verisi sayılmaz; kod yalnız çok satırlı kartın içinde yazı olarak kalır. */
export function kartlar(metin: string, y: Ayrac = AYRAC): SoruCevap[] {
	const l = metin.split('\n').map((s) => s.replace(/\r$/, '')), o: SoruCevap[] = [];
	if (cizimMi(l)) return o;
	let i = 0, on: string[] = [], arka: string[] | null = null, ters = false;
	const n = kuyruk(l), yaz = (k: string[]): string => k.join('\n').replace(SR, '').trim();
	const bitir = (): void => {
		if (arka) { const q = yaz(on.length > 1 && /^#{1,6}\s/.test(on[0]!) ? on.slice(1) : on).replace(/^#{1,6}\s+/, '').replace(ETIKET, ''), c = yaz(arka); if (q && c) { o.push({ soru: q, cevap: c }); if (ters) o.push({ soru: c, cevap: q }); } }
		on = []; arka = null;
	};
	if (l[0]?.trimEnd() === '---') { const son = l.findIndex((s, k) => k > 0 && s.trimEnd() === '---'); if (son > 0) i = son + 1; }
	for (; i < n; i++) {
		const s = l[i]!, t = s.trim(), cit = /^\s{0,3}(`{3,}|~{3,})/.exec(s)?.[1];
		if (cit) { for (i++; i < n; i++) { const f = /^\s{0,3}(`{3,}|~{3,})\s*$/.exec(l[i]!)?.[1]; if (f && f[0] === cit[0] && f.length >= cit.length) break; (arka ?? on).push(l[i]!); } continue; }
		if (/^(?:>\s*)?<!--SR:/.test(t) || /^>\s*\[!sr\|/.test(t)) { bitir(); continue; }
		/* kapanmamış yorum yalnız kendi satırıdır, notun kalanı okunur */
		if (t.startsWith('<!--')) { let k = i; while (k < n && !l[k]!.includes('-->')) k++; if (k < n) i = k; continue; }
		if (y.son && t === y.son) { bitir(); continue; }
		if (!t) { if (!arka) on = []; else if (y.son) arka.push(''); else bitir(); continue; }
		const k = /^#{1,6}\s/.test(s) ? [] : tekSatir(s, y, () => { for (const d of [-1, 1]) for (let j = i + d; j >= 0 && j < n && l[j]!.trim(); j += d) if (alanSatiri(l[j])) return true; return false; });
		if (k.length) { bitir(); o.push(...k); continue; }
		if (arka) { arka.push(s.trimEnd()); continue; }
		if ((t === y.cok || t === y.cokTers) && on.some((q) => q.trim())) { arka = []; ters = t === y.cokTers; continue; }
		if (/^#{1,6}\s/.test(t)) on = [];
		on.push(t);
	}
	bitir();
	return o;
}
