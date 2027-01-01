/*
 * Notlardaki tekrar kartları. Obsidian'a bağlı değildir.
 * "soru :: cevap" bizim biçimimizdir, her notta okunur. Spaced Repetition'ın biçimleri de okunur: soru::cevap, soru:::cevap (iki yönlü)
 * ve arasında "?" ya da "??" satırı olan çok satırlı kartlar. Ama yalnız onun okuyacağı notta: günlük nottaki "sleep:: 7" Dataview alanıdır, kart değil.
 * O eklentinin <!--SR:…--> kaydı ne gösterilir ne değiştirilir. İlerleme soruyla saklanır (D.kd): " :: " biçiminde sorunun yazılışı değiştirilmez, yoksa eski ilerleme kaybolur.
 */
import { alan, dizi } from './json.ts';
import { cizimMi, kuyruk } from './kuyruk.ts';

export interface SoruCevap { soru: string; cevap: string }
/** son: çok satırlı kartı bitiren satır; boşsa boş satır bitirir. etiket: kart notunun etiketleri. hep: eklenti etikete bakmadan bütün notları okur. */
export interface Ayrac { tek: string; ters: string; cok: string; cokTers: string; son: string; etiket: string[]; hep: boolean }
export const AYRAC: Ayrac = { tek: '::', ters: ':::', cok: '?', cokTers: '??', son: '', etiket: ['flashcards'], hep: false };
/** Spaced Repetition eklentisinin kayıtlı ayarları. Alan adları belgelenmemiştir: bulunmayan alan için varsayılan kalır, etiket listesi bulunmazsa bütün notlar okunur. */
export function ayracOku(ham: unknown): Ayrac {
	const al = (k: string, v: string): string => { const x = alan(ham, k); return typeof x === 'string' && x.trim() ? x.trim() : v; };
	const e = alan(ham, 'flashcardTags'), l = dizi(e).flatMap((t) => (typeof t === 'string' && t.trim() ? [t.trim().replace(/^#/, '').toLowerCase()] : []));
	return { etiket: l.length ? l : AYRAC.etiket, hep: !Array.isArray(e) || alan(ham, 'convertFoldersToDecks') === true, tek: al('singleLineCardSeparator', AYRAC.tek), ters: al('singleLineReversedCardSeparator', AYRAC.ters), cok: al('multilineCardSeparator', AYRAC.cok), cokTers: al('multilineReversedCardSeparator', AYRAC.cokTers), son: al('multilineCardEndMarker', '') };
}

/** Not Spaced Repetition'ın işaretini taşıyor mu: tekrar kaydı, yazıda ya da özelliklerde kart etiketi (#flashcards, #flashcards/fizik) */
function isaretliMi(metin: string, l: string[], govde: number, y: Ayrac): boolean {
	if (metin.includes('<!--SR:')) return true;
	const var_ = (t: string): boolean => { t = t.toLowerCase(); return y.etiket.some((e) => t === e || t.startsWith(e + '/')); };
	for (let i = 1, ic = false; i < govde; i++) { const m = /^tags?\s*:(.*)$/i.exec(l[i]!); if (m) ic = true; else if (/^[^\s-]/.test(l[i]!)) ic = false; if (ic && (m ? m[1]! : l[i]!).split(/[\s,[\]"'#]+/).some(var_)) return true; }
	for (const m of metin.matchAll(/(?:^|\s)#([^\s#,;:.!?'"()[\]{}<>]+)/g)) if (var_(m[1]!)) return true;
	return false;
}

/*
 * Kart notundaki Dataview alanı. KESIN boşluklu yazılınca hep alandır. ALAN, değeri de alan değeriyse (VERI: tarih, sayı, bağlantı) ya da tek başına duruyorsa alandır:
 * "time:: zaman" bir sözlük listesinde karttır. Alt alta satırların çoğu kesin alansa (obek) yanlarındaki tek sözcükler de alandır.
 */
const KESIN = new Set('due status tags cssclass cssclasses aliases durum etiketler'.split(' '));
const ALAN = new Set(('start starts end created updated modified completed completion cancelled scheduled done state tag type kind class category categories topic priority project area parent child up down next prev previous related source sources author authors url link date day time rating rank genre year pages id uid alias reminder repeat recurrence recurring effort estimate context depends progress cover image publish published mood isbn '
	+ 'tarih etiket tür öncelik proje kaynak yazar puan bitiş başlangıç kategori konu').split(' '));
const VERI = /^(?:\[\[|#|https?:|\S+@\S+$|[+-]?\d[\d.,:/\sT-]*(?:%|\p{L}{1,6})?\.?$|(?:true|false|yes|no|evet|hayır)$)/iu;
const MADDE = /^\s*(?:>\s*)*(?:(?:[-*+]|\d+[.)])\s+)?/, ETIKET = /^(?:#[^\s#]+\s+)+/, SR = /\s*<!--SR:.*?(?:-->|$)/g;
/** Kod, bağlantı, köşeli alan ([due:: x], (due:: x)) ve boşluk doldurma ({{1::x}}) aynı uzunlukta örtülür: içlerindeki :: ayraç değildir, yerler kaymaz. */
const ort = (s: string): string => s.replace(/`[^`]*`|\b[a-z][\w+.-]*:\/\/\S+|\[\[[^\]]*\]\]|\{\{.*?\}\}|<!--.*?-->|[[(][^[\]():]{1,40}::[^\])]*[\])]/gi, (x) => '\0'.repeat(x.length));
/** Ayracın tek başına durduğu yer: "::" ararken ":::" sayılmaz. */
const yeri = (s: string, a: string): number => { for (let i = s.indexOf(a); i >= 0; i = s.indexOf(a, i + 1)) { if (s[i - 1] !== a[0] && s[i + a.length] !== a.at(-1)) return i; while (s[i + 1] === a[0]) i++; } return -1; };
/** 2: kesin alan adı, 1: alan olabilir (yalnız "ad:: değer" yazılışında), 0: değil */
function alanAdi(q: string, bosluk: boolean): 0 | 1 | 2 {
	const k = q.toLocaleLowerCase('tr').replace(/[\s*_-]+/g, ''), i = q.toLowerCase().replace(/[\s*_-]+/g, ''), l = [k, i, k.replace(/(?:date|on|at|tarihi)$/, '')];
	if (l.some((x) => KESIN.has(x))) return 2;
	/* dependsOn:: x, son_tarih:: x */
	return bosluk && (l.some((x) => ALAN.has(x)) || /^[a-z]+(?:[A-Z_-][A-Za-z]*)+$/.test(q)) ? 1 : 0;
}
/** Alt alta duran "ad::değer" satırları: n hepsi, k kesin alan olanları */
interface Obek { n: number; k: number }
const ALANLI = /^\s*(?:>\s*)*(?:(?:[-*+]|\d+[.)])\s+)?([^\s:][^:]{0,60}?)::(?!:)(\s*)(\S.*)$/;
function obekSay(l: string[], i: number, bas: number, n: number): Obek & { son: number } {
	const o = { n: 0, k: 0, son: i };
	while (i > bas && l[i - 1]!.trim()) i--;
	for (; i < n && l[i]!.trim(); i++) { const m = ALANLI.exec(l[i]!); if (!m) continue; const d = /\s$/.test(m[1]!) ? 0 : alanAdi(m[1]!, !!m[2]); o.n++; if (d === 2 || (d && VERI.test(m[3]!))) o.k++; }
	o.son = i;
	return o;
}
/** Kart notunda bitişik yazılan "a::b" kart mı, yoksa Dataview alanı, kod ya da adres mi? isaretli: not kart notu olduğunu kendi söylüyor */
function kartMi(q: string, a: string, bosluk: boolean, isaretli: boolean, obek: () => Obek): boolean {
	const d = alanAdi(q, bosluk), veri = VERI.test(a), tekSoz = bosluk && !/\s/.test(q);
	if ((bosluk && d === 2) || (d && veri && bosluk) || (tekSoz && veri && !isaretli)) return false;
	if (d || tekSoz) { const { n, k } = obek(); if ((k && k * 2 >= n) || (d === 1 && n < 2)) return false; }
	/* std::vector, Vec::new(), a::b::c, fe80::1 */
	if (/^(?:std|boost|self|crate|super)$/i.test(q) || /^~?\w+(?:::\w+)*\s*[(<;]/.test(a) || /;\s*$/.test(a) || a.includes('::') || /[{}]\s*$/.test(a) || (/\d/.test(q + a) && /^[\da-f:]+$/i.test(q + a) && /^[\da-f:.]+$/i.test(a))) return false;
	return true;
}
/** Spaced Repetition bu notu okur mu: kart notu olduğu belli, bütün notları okuyor, okumaz (yalnız " :: " geçerli) */
type Okur = 'isaretli' | 'hep' | '';
function tekSatir(s: string, y: Ayrac, sr: () => Okur, obek: () => Obek): SoruCevap[] {
	if ((!s.includes('::') && !s.includes(y.tek) && !s.includes(y.ters)) || (!/\s::\s/.test(s) && !sr())) return [];
	/* tablo, yorum, JSON satırı ("ad": 1,); tırnaklı soru ("Carpe diem" :: günü yaşa) karttır */
	if (/^\s*(?:\||%%)/.test(s) || (/^\s*[{[]?\s*"[^"]*"\s*:(?!:)\s*(?:["{[\d-]|true|false|null)/.test(s) && /(?:[,"{}[\]\d]|true|false|null)\s*$/.test(s))) return [];
	const o = ort(s), kes = (x: string): string => x.replace(SR, '').trimEnd(), bas = /^\s*(?:[-*+] )?/.exec(s)![0].length, b = /\s+::\s+(?=\S)/.exec(o.slice(bas));
	if (b && b.index > 0) { const c = kes(s.slice(bas + b.index + b[0].length)); return c ? [{ soru: s.slice(bas, bas + b.index), cevap: c }] : []; }
	/* yapılacak satırı ve yorumla başlayan satır kart değildir */
	if (/^\s*(?:<!--|[-*+] \[.\])/.test(s) || !sr()) return [];
	const iki = yeri(o, y.ters), i = iki >= 0 ? iki : yeri(o, y.tek);
	if (i < 0) return [];
	const sol = s.slice(0, i).replace(MADDE, '').replace(ETIKET, '').trimEnd(), sag = s.slice(i + (iki >= 0 ? y.ters : y.tek).length), c = kes(sag).trim();
	if (!sol || !c) return [];
	if (iki >= 0) return [{ soru: sol, cevap: c }, { soru: c, cevap: sol }];
	return y.tek !== '::' || kartMi(sol, c, /^\s/.test(sag) && !/\s$/.test(s.slice(0, i)), sr() === 'isaretli', obek) ? [{ soru: sol, cevap: c }] : [];
}

/** Notun bütün kartları. Kod bloğu ve başka eklentinin verisi sayılmaz; kod yalnız çok satırlı kartın içinde yazı olarak kalır. */
export function kartlar(metin: string, y: Ayrac = AYRAC): SoruCevap[] {
	const l = metin.split('\n').map((s) => s.replace(/\r$/, '')), o: SoruCevap[] = [];
	if (cizimMi(l)) return o;
	let i = 0, on: string[] = [], arka: string[] | null = null, ters = false, sr_: Okur | null = null, ob = { n: 0, k: 0, son: -1 }, acik = false;
	const n = kuyruk(l), yaz = (k: string[]): string => k.join('\n').replace(SR, '').trim();
	const bitir = (): void => {
		if (arka) { const q = yaz(on.length > 1 && /^#{1,6}\s/.test(on[0]!) ? on.slice(1) : on).replace(/^#{1,6}\s+/, '').replace(ETIKET, ''), c = yaz(arka); if (q && c) { o.push({ soru: q, cevap: c }); if (ters) o.push({ soru: c, cevap: q }); } }
		on = []; arka = null;
	};
	if (l[0]?.trimEnd() === '---') { const son = l.findIndex((s, k) => k > 0 && s.trimEnd() === '---'); if (son > 0) i = son + 1; }
	const bas = i, sr = (): Okur => (sr_ ??= isaretliMi(metin, l, bas, y) ? 'isaretli' : y.hep ? 'hep' : ''), obek = (): Obek => (i < ob.son ? ob : (ob = obekSay(l, i, bas, n)));
	for (; i < n; i++) {
		const s = l[i]!, t = s.trim(), cit = /^\s{0,3}(`{3,}|~{3,})/.exec(s)?.[1];
		if (cit) { for (i++; i < n; i++) { const f = /^\s{0,3}(`{3,}|~{3,})\s*$/.exec(l[i]!)?.[1]; if (f && f[0] === cit[0] && f.length >= cit.length) break; (arka ?? on).push(l[i]!); } continue; }
		if (/^(?:>\s*)?<!--SR:/.test(t) || /^>\s*\[!sr\|/.test(t)) { bitir(); continue; }
		/* kapanmamış yorum yalnız kendi satırıdır, notun kalanı okunur */
		if (t.startsWith('<!--')) {
			const b = t.indexOf('-->');
			if (b < 0) { let k = i; if (!acik) while (k < n && !l[k]!.includes('-->')) k++; if (k >= n) acik = true; else i = k; continue; }
			if (b + 3 === t.length) continue;
		}
		if (y.son && t === y.son) { bitir(); continue; }
		if (!t) { if (!arka) on = []; else if (y.son) arka.push(''); else bitir(); continue; }
		/* cevabın içindeki :: yeni kart açmaz */
		if (arka) { arka.push(s.trimEnd()); continue; }
		const k = /^#{1,6}\s/.test(s) ? [] : tekSatir(s, y, sr, obek);
		if (k.length) { bitir(); o.push(...k); continue; }
		if ((t === y.cok || t === y.cokTers) && on.some((q) => q.trim()) && sr()) { arka = []; ters = t === y.cokTers; continue; }
		if (/^#{1,6}\s/.test(t)) on = [];
		on.push(t);
	}
	bitir();
	return o;
}
