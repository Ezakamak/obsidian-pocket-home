import { alan, dizi, jsonOku } from './json.ts';
/* İngilizce sözlük. Türkçe karşılıklar pakettedir (ingilizce.txt, betik/ingilizce.py üretir), İngilizce tanımlar FreeDictionaryAPI.com'dan gelir (Wiktionary, CC BY-SA 4.0). */
const yaz = (v: unknown): string => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s+/g, ' ').trim() : '');
/** Aranan yazının düzgünü. iPhone kesme işaretini kıvrık yazar (don’t), liste de kaynak da düzünü ister. Büyük harf korunur: Turkey ile turkey ayrı maddedir. */
export const ingYazim = (k: string): string => k.replace(/\s+/g, ' ').replace(/[’‘ʼ]/g, "'").trim();
/** Küçük harflisi; İZMİR "i̇zmi̇r" olmaz. */
export const ingKucuk = (k: string): string => ingYazim(k).replace(/İ/g, 'I').toLowerCase();
/* rüzgar ile rüzgâr aynı anahtardır: şapka çoğu zaman yazılmaz */
const SAPKA: Record<string, string> = { â: 'a', î: 'i', û: 'u' };
const trAnahtar = (k: string): string => ingYazim(k).toLocaleLowerCase('tr').replace(/[âîû]/g, (c) => SAPKA[c]!);

/* ---- paketteki liste ---- */
/** tur: isim, fiil…; kaynakta yoksa boş. l: en iyi karşılık önce. */
export interface Kume { tur: string; l: string[] }
export interface Baslik { k: string; yaygin: number; kume: Kume[] }
const TUR: Record<string, string> = { n: 'isim', a: 'sıfat', v: 'fiil', d: 'zarf', p: 'zamir', e: 'edat', b: 'bağlaç', u: 'ünlem', s: 'sayı', o: 'özel ad', k: 'kalıp söz' };
/* Düzensiz çekimler. Kural dışı olduğu için listeden çıkarılamaz; bağlantı yokken de temel hâle götürür. */
const DUZENSIZ = 'be am is are was were been|have has had|do does did done|go went gone|say said|get got gotten|make made|know knew known|think thought|take took taken|see saw seen|come came|find found|give gave given|tell told|feel felt|leave left|bring brought|begin began begun|keep kept|hold held|write wrote written|stand stood|hear heard|mean meant|meet met|pay paid|sit sat|speak spoke spoken|lie lay lain|lead led|grow grew grown|lose lost|fall fell fallen|send sent|build built|understand understood|draw drew drawn|break broke broken|spend spent|rise rose risen|drive drove driven|buy bought|wear wore worn|choose chose chosen|seek sought|throw threw thrown|catch caught|deal dealt|win won|forget forgot forgotten|lay laid|sell sold|fight fought|bear bore born borne|teach taught|eat ate eaten|sing sang sung|strike struck stricken|hang hung|shake shook shaken|ride rode ridden|feed fed|shoot shot|drink drank drunk|hide hid hidden|fly flew flown|steal stole stolen|blow blew blown|sleep slept|sweep swept|swim swam swum|stick stuck|sink sank sunk|swing swung|bend bent|lend lent|freeze froze frozen|wake woke woken|tear tore torn|swear swore sworn|bite bit bitten|dig dug|shine shone|slide slid|wind wound|spin spun|creep crept|weep wept|flee fled|breed bred|bleed bled|sting stung|stink stank stunk|swell swollen|tread trod trodden|weave wove woven|forgive forgave forgiven|forbid forbade forbidden|overcome overcame|undergo underwent undergone|withdraw withdrew withdrawn|arise arose arisen|awake awoke awoken|bind bound|cling clung|fling flung|grind ground|kneel knelt|leap leapt|light lit|prove proven|ring rang rung|run ran|sew sewn|show shown|shrink shrank shrunk|spit spat|split|spring sprang sprung|strive strove striven|become became|learn learnt|burn burnt|dream dreamt|smell smelt|spell spelt|spill spilt|spoil spoilt|hurt|mistake mistook mistaken|will would|can could|shall should|may might|child children|man men|woman women|person people|foot feet|tooth teeth|goose geese|mouse mice|louse lice|ox oxen|die dice|penny pence|good better best|well better best|bad worse worst|far farther farthest further furthest|little less least|much more most|many more most';
const KOK = new Map<string, string[]>();
for (const q of DUZENSIZ.split('|')) { const [k, ...l] = q.split(' '); for (const c of l) KOK.set(c, [...(KOK.get(c) ?? []), k!]); }
/* Türkçe harfsiz yazılış da bulunsun: guzel → güzel */
const HARF: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };
const harfsiz = (s: string): string => trAnahtar(s).replace(/[çğıöşü]/g, (c) => HARF[c]!);
/** Yer değiştirmeli düzenleme uzaklığı; en çoğu aşınca en + 1 döner. */
function uzaklik(a: string, b: string, en: number): number {
	if (Math.abs(a.length - b.length) > en) return en + 1;
	let o: number[] = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; i++) {
		const s = [i]; let enAz = i;
		for (let j = 1; j <= b.length; j++) {
			const ayni = a[i - 1] === b[j - 1];
			let v = Math.min(p[j]! + 1, s[j - 1]! + 1, p[j - 1]! + (ayni ? 0 : 1));
			if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, o[j - 2]! + 1);
			s.push(v); if (v < enAz) enAz = v;
		}
		if (enAz > en) return en + 1;
		o = p; p = s;
	}
	return p[b.length]!;
}
export class Kelimeler {
	private en: string[];
	private tr: string[];
	private anahtar: string[] | null = null;
	/** metin: ingilizce.txt. İki bölüm "=" satırıyla ayrılır, ikisi de küçük harfli başlığa göre sıralıdır. */
	constructor(metin: string) { const i = metin.indexOf('\n=\n'); this.en = metin.slice(0, Math.max(0, i)).split('\n').filter(Boolean); this.tr = (i < 0 ? '' : metin.slice(i + 3)).split('\n').filter(Boolean); }
	get bos(): boolean { return !this.en.length; }
	private coz(satir: string, yay: number): Baslik { const p = satir.split('\t'); return { k: p[0]!, yaygin: yay ? +p[1]! || 0 : 0, kume: p.slice(1 + yay).map((q) => ({ tur: TUR[q[0]!] ?? '', l: q.slice(1).split('|') })) }; }
	/* ikili arama: anahtarı k olan bütün satırlar (Turkey ve turkey) */
	private ara(l: string[], k: string, f: (s: string) => string): string[] {
		const ad = (i: number): string => f(l[i]!.slice(0, l[i]!.indexOf('\t')));
		let a = 0, b = l.length;
		while (a < b) { const m = (a + b) >> 1; if (ad(m) < k) a = m + 1; else b = m; }
		const o: string[] = [];
		while (a < l.length && ad(a) === k) o.push(l[a++]!);
		return o;
	}
	/* aynı anahtarlı başlıklar: önce yazıldığı gibi olan (Turkey, hâlâ), sonra küçük harfli olan */
	private sirala(l: Baslik[], k: string): Baslik[] { const y = ingYazim(k), s = (b: Baslik): number => (b.k === y ? 0 : b.k[0] === b.k[0]!.toLowerCase() ? 1 : 2); return l.sort((a, b) => s(a) - s(b)); }
	/** İngilizce sözcüğün Türkçesi. */
	ingilizce(k: string): Baslik[] { return k.trim() ? this.sirala(this.ara(this.en, ingKucuk(k), (s) => s.toLowerCase()).map((q) => this.coz(q, 1)), k) : []; }
	/** Türkçe sözcüğün İngilizcesi. */
	turkce(k: string): Baslik[] { return k.trim() ? this.sirala(this.ara(this.tr, trAnahtar(k), trAnahtar).map((q) => this.coz(q, 0)), k) : []; }
	/** Listedeki temel hâller: went → go, cities → city, stopped → stop. Düzenli ekler yalnız sözcüğün kendisi iki listede de yoksa denenir (asker, ask değildir). */
	kok(k: string): string[] {
		const s = ingKucuk(k), var_ = (q: string): boolean => q.length > 1 && this.ingilizce(q).some((b) => b.k === q), d = (KOK.get(s) ?? []).filter(var_);
		if (d.length || s.length < 4 || this.ingilizce(s).length || this.turkce(k).length) return d;
		const o: string[] = [], cift = (q: string): string[] => (/([b-df-hj-np-tv-z])\1$/.test(q) ? [q.slice(0, -1), q] : /^[^aeiou]*[aeiou][^aeiouwxy]$/.test(q) ? [q + 'e', q] : [q, q + 'e']); /* hoped → hope, hopped → hop */
		if (/ies$|ied$|ier$|iest$/.test(s)) o.push(s.replace(/i(?:es|ed|er|est)$/, 'y'));
		if (/ves$/.test(s)) o.push(s.slice(0, -3) + 'f', s.slice(0, -3) + 'fe');
		if (/es$/.test(s)) o.push(s.slice(0, -1), s.slice(0, -2)); else if (/[^s]s$/.test(s)) o.push(s.slice(0, -1));
		if (/'s$/.test(s)) o.push(s.slice(0, -2));
		const e = /^(.{2,}?)(?:ed|ing|er|est)$/.exec(s);
		if (e) o.push(...cift(e[1]!));
		if (/ly$/.test(s)) o.push(s.slice(0, -2));
		return o.filter(var_).slice(0, 1);
	}
	/** Yanlış yazılmış İngilizce sözcüğe en yakın başlıklar. */
	yakin(k: string, kac = 5): Baslik[] {
		const s = ingKucuk(k), en = s.length < 3 ? 0 : s.length < 5 ? 1 : 2;
		if (!en || s.length > 30) return [];
		this.anahtar ??= this.en.map((q) => q.slice(0, q.indexOf('\t')).toLowerCase());
		const o: [number, number][] = [];
		for (let i = 0; i < this.anahtar.length; i++) {
			const b = this.anahtar[i]!, n = uzaklik(s, b, en);
			/* uzaklık eşitse ilk harfi tutan, aynı harflerden oluşan ve daha çok bilinen öne geçer */
			if (n && n <= en) o.push([n * 10 - (b[0] === s[0] ? 4 : 0) - (b.length === s.length && [...b].sort().join('') === [...s].sort().join('') ? 5 : 0) - +this.en[i]!.split('\t')[1]!, i]);
		}
		const gor = new Set<string>();
		return o.sort((a, b) => a[0] - b[0]).map(([, i]) => this.coz(this.en[i]!, 1)).filter((b) => b.yaygin && !gor.has(ingKucuk(b.k)) && gor.add(ingKucuk(b.k))).slice(0, kac);
	}
	/** Türkçe harfsiz yazılmış Türkçe sözcük: guzel → güzel. */
	turkceYakin(k: string): Baslik[] { const s = harfsiz(k); return s.length < 3 ? [] : this.tr.filter((q) => harfsiz(q.slice(0, q.indexOf('\t'))) === s).slice(0, 2).map((q) => this.coz(q, 0)); }
	/** Günün kelimesi: gün boyunca aynı kalır. Ne çok bilinen ne seyrek; yalnız ters yönde de başta gelen karşılıkları gösterilir, en az ikisi olmalıdır. */
	private gun: [number, Baslik | null] | null = null;
	gunun(gun: number): Baslik | null { if (this.gun?.[0] !== gun) this.gun = [gun, this.sec(gun)]; return this.gun[1]; }
	private sec(gun: number): Baslik | null {
		const l = this.en.filter((q) => /^[a-z]{5,}\t[567]\t[nva]\p{Ll}[^|\t]*\|/u.test(q));
		for (let i = 0; i < Math.min(l.length, 400); i++) {
			const b = this.coz(l[((gun * 7919 + i * 31) % l.length + l.length) % l.length]!, 1), k = b.kume[0]!, t = k.l.filter((q) => q.length < 20 && this.turkce(q).some((x) => x.kume.some((y) => y.tur === k.tur && y.l.slice(0, 2).includes(b.k))));
			if (t.length > 1) return { ...b, kume: [{ tur: k.tur, l: t.slice(0, 3) }] };
		}
		return null;
	}
}

/* ---- FreeDictionaryAPI.com ---- */
/** y: 'abd' | 'ing'; kaynak yer vermediyse boş. */
export interface Ses { y: string; t: string }
export interface IngAnlam { a: string; etiket: string; ornek: string; /** eskimiş, seyrek ya da incitici: sona kalır */ son: boolean }
/** Aynı türden, aynı okunan ve aynı çekilen maddeler tek bölümdür. */
export interface IngBolum { tur: string; ses: Ses[]; /** kural dışı çekimler: went, gone */ cekim: string[]; anlamlar: IngAnlam[] }
/** kok: çekim ise temel hâli (went → go). yazim: başka yazılış ise aslı (colour → color). */
export interface Ingilizce { m: string; bolum: IngBolum[]; es: string[]; kok: string[]; yazim: string[]; url: string }
const yazilar = (v: unknown): boolean => Array.isArray(v) && v.every((q) => typeof q === 'string');
/** Cihazda saklanan kayıt bugünkü biçimde mi. Değilse kullanılmaz, yeniden sorulur. */
export const ingilizceMi = (v: unknown): v is Ingilizce => typeof alan(v, 'm') === 'string' && typeof alan(v, 'url') === 'string' && ['es', 'kok', 'yazim'].every((k) => yazilar(alan(v, k))) && Array.isArray(alan(v, 'bolum')) && dizi(alan(v, 'bolum')).every((b) =>
	typeof alan(b, 'tur') === 'string' && yazilar(alan(b, 'cekim')) && Array.isArray(alan(b, 'ses')) && dizi(alan(b, 'ses')).every((q) => typeof alan(q, 't') === 'string') && dizi(alan(b, 'anlamlar')).length > 0 && dizi(alan(b, 'anlamlar')).every((a) => typeof alan(a, 'a') === 'string' && typeof alan(a, 'ornek') === 'string'));
export const ingilizceUrl = (k: string): string => `https://freedictionaryapi.com/api/v1/entries/en/${encodeURIComponent(ingYazim(k))}`;
const ATUR: Record<string, string> = { noun: 'isim', verb: 'fiil', adjective: 'sıfat', adverb: 'zarf', pronoun: 'zamir', preposition: 'edat', postposition: 'edat', conjunction: 'bağlaç', interjection: 'ünlem', name: 'özel ad', 'proper noun': 'özel ad', number: 'sayı', numeral: 'sayı', determiner: 'sıfat', article: 'sıfat', phrase: 'kalıp söz', 'prepositional phrase': 'kalıp söz', proverb: 'kalıp söz', particle: 'zarf', contraction: 'kısaltma', abbreviation: 'kısaltma', initialism: 'kısaltma', acronym: 'kısaltma' };
const SON = new Set(['obsolete', 'archaic', 'rare', 'dated', 'historical', 'nonstandard', 'dialectal', 'offensive', 'slur', 'derogatory', 'vulgar', 'pronunciation-spelling', 'misspelling']);
/* tanımın başındaki "(transitive, informal)": dil bilgisi olanlar atılır, kullanım yeri kalır */
const BILGI = /^(?:in)?transitive$|^ambitransitive$|^ditransitive$|^(?:un)?countable$|^(?:not |usually |chiefly |often )?(?:un)?(?:count|compar)able$|^uncountable|^attributive$|^copulative$|^reflexive$|^stative$|^ergative$|^auxiliary/;
const etiketler = (v: unknown): string[] => dizi(v).map(yaz).filter(Boolean);
const cumle = (s: string): string => { const t = s.replace(/[:;,]$/, '').trim(); return t && !/[.!?)]$/.test(t) ? t + '.' : t; };
function sesler(l: unknown): Ses[] {
	const s = dizi(l).filter((p) => yaz(alan(p, 'type')) === 'ipa').map((p) => ({ t: /^(?:\/[^/]+\/|\[[^\]]+\])/.exec(yaz(alan(p, 'text')))?.[0] ?? '', e: etiketler(alan(p, 'tags')) })).filter((p) => p.t && p.t.length < 40 && !/-\/?$/.test(p.t) && !p.e.some((e) => /dialect|regional|merger|Northern|Southern|Scotland|Ireland|Wales|nonstandard|obsolete|archaic|dated|rare|proscribed|weak|unstressed/i.test(e)));
	const bul = (f: (p: { t: string; e: string[] }) => boolean): string => (s.find((p) => p.t[0] === '/' && f(p)) ?? null)?.t ?? '', yer = (r: RegExp) => (p: { e: string[] }) => p.e.some((e) => r.test(e)), A = /^(?:US|General American|GenAm|North America)$/, B = /^(?:UK|Received Pronunciation|RP|British|England)$/;
	let abd = bul(yer(A)), ing = bul(yer(B));
	const duz = s.filter((p) => p.t[0] === '/' && !p.e.length);
	/* yeri yazılmamış tek okunuş ikisi için de geçerlidir; yoksa köşeli ayraçlı olan kullanılır */
	if (!abd && !ing && duz.length === 1) return [{ y: '', t: duz[0]!.t }];
	abd ||= s.find(yer(A))?.t ?? ''; ing ||= s.find(yer(B))?.t ?? '';
	if (abd && abd === ing) return [{ y: '', t: abd }];
	const o = [{ y: 'abd', t: abd }, { y: 'ing', t: ing }].filter((q) => q.t);
	return o.length ? o : duz.slice(0, 1).map((p) => ({ y: '', t: p.t }));
}
const CEKIM = new Set(['plural', 'past', 'present', 'participle', 'gerund', 'comparative', 'superlative']);
/* book → books, booked; city → cities kurallıdır, yazılmaz */
function cekimler(k: string, l: unknown): string[] {
	const e = k.replace(/e$/, ''), y = k.replace(/y$/, 'i'), kural = new Set([k + 's', k + 'es', y + 'es', k + 'ed', e + 'ed', y + 'ed', k + 'ing', e + 'ing', k + 'er', e + 'er', y + 'er', k + 'est', e + 'est', y + 'est']);
	const o = dizi(l).map((f) => ({ k: yaz(alan(f, 'word')), e: etiketler(alan(f, 'tags')) })).filter((f) => f.k && f.k.length < 30 && !/^(?:more|most) /.test(f.k) && f.e.length && f.e.every((e) => CEKIM.has(e)) && (f.k !== k || f.e.includes('past')) && !(f.e.length === 1 && f.e[0] === 'present')).map((f) => f.k), d = [...new Set(o)];
	return d.every((f) => kural.has(f) || f === k) ? [] : d.filter((f) => !kural.has(f)).slice(0, 5);
}
const BICIM = /\b(?:of|for) ((?:[A-Za-z][\w'’-]*)(?: (?!and\b|or\b)[a-z][\w'’-]*)?)(?: (?:and|or) ([A-Za-z][\w'’-]*))?(?=[.:;,(]| \(|$)/;
/** Bölümü olmayan yanıt: sözlükte yok. null: yanıt okunamadı (hata sayfası). */
export function ingilizceOku(metin: string): Ingilizce | null {
	const d = jsonOku(metin), l = alan(d, 'entries'), m = yaz(alan(d, 'word'));
	if (!Array.isArray(l) || !m) return null;
	let url = ''; try { const u = new URL(yaz(alan(d, 'source', 'url'))); if (u.protocol === 'https:' && u.hostname.endsWith('wiktionary.org')) url = u.href; } catch { /* adres yok */ }
	const bol = new Map<string, { b: IngBolum; kok: IngAnlam[][] }>(), kok: [string, boolean][] = [], yazim: string[] = [], es: string[] = [];
	for (const g of dizi(l)) {
		const kod = yaz(alan(g, 'language', 'code'));
		if (kod && kod !== 'en') continue;
		const ham = yaz(alan(g, 'partOfSpeech')).toLowerCase().replace(/_/g, ' '), ses = sesler(alan(g, 'pronunciations')), cekim = cekimler(m, alan(g, 'forms')), a: IngAnlam[] = [];
		const ekle = (s: unknown, ust: string, eski: boolean): void => {
			const t = etiketler(alan(s, 'tags')); let y = yaz(alan(s, 'definition')), e = ust;
			const p = /^\(([^()]{1,70})\)\s*/.exec(y), son = eski || t.some((q) => SON.has(q));
			if (p) { y = y.slice(p[0].length); e = [ust, ...p[1]!.split(/,\s*/).filter((q) => !BILGI.test(q))].filter(Boolean).join(', '); }
			const alt = dizi(alan(s, 'subsenses'));
			if (t.includes('form of') || t.includes('alt of') || /\bspelling of\b/i.test(y)) {
				const b = BICIM.exec(y.slice(Math.max(0, y.search(/\b(?:of|for)\b/))));
				if (b) { for (const q of [b[1]!, b[2]]) if (q && q !== m) { if (t.includes('form of') && !/\bspelling of\b/i.test(y)) kok.push([q, son]); else yazim.push(q); } return; }
			}
			/* "Of a person or an animal:" tanım değil, altındakilerin başlığıdır */
			const baslik = alt.length > 0 && /:$/.test(y) && /^(?:Of|In|With)\b/.test(y) && y.length < 60;
			if (y && !baslik && y.length > 2) a.push({ a: cumle(y), etiket: e, son, ornek: dizi(alan(s, 'examples')).map((q) => (typeof q === 'string' ? q : yaz(alan(q, 'text'))).split(/\n|\s*[\u2002\u2003]+\s*|\/\//)[0]!.replace(/\s+/g, ' ').trim()).find((q) => q.length > 5 && q.length < 150) ?? '' });
			for (const q of alt) ekle(q, baslik ? y.slice(0, -1) : '', son);
			if (!son) es.push(...etiketler(alan(s, 'synonyms')));
		};
		for (const s of dizi(alan(g, 'senses'))) ekle(s, '', false);
		if (a.some((q) => !q.son)) es.push(...etiketler(alan(g, 'synonyms')));
		if (!a.length) continue;
		/* tanınmayan tür (symbol, suffix…) İngilizce basılmaz, boş kalır */ const tur = ATUR[ham] ?? '', ad = JSON.stringify([tur, ses, cekim]), v = bol.get(ad) ?? { b: { tur, ses, cekim, anlamlar: [] }, kok: [] };
		v.kok.push(a); bol.set(ad, v);
	}
	/* Kökü ayrı eş yazımlılar (bank: kurum, kıyı) birer anlamla öne gelir; yalnız bir alana özgü olanın (golf, curling) sırası değişmez, sona kalır */
	const bolum = [...bol.values()].map(({ b, kok: k }) => {
		const genel = (x: IngAnlam[]): boolean => !x[0]!.son && !x[0]!.etiket, s = [...k.filter(genel), ...k.filter((x) => !genel(x))], bas = s.filter((x, i) => i < 3 && genel(x)).map((x) => x[0]!), h = [...bas, ...s.flat().filter((q) => !bas.includes(q))];
		return { ...b, anlamlar: [...h.filter((q) => !q.son), ...h.filter((q) => q.son)].slice(0, 60) };
	});
	const tek = (q: string[]): string[] => [...new Set(q)], yeni = kok.filter((q) => !q[1]), var_ = bolum.some((b) => !b.anlamlar[0]!.son);
	return { m, url, bolum: [...bolum.filter((b) => !b.anlamlar[0]!.son), ...bolum.filter((b) => b.anlamlar[0]!.son)], kok: tek((yeni.length || var_ ? yeni : kok).map((q) => q[0])).slice(0, 3), yazim: tek(yazim).slice(0, 2), es: tek(es).filter((q) => q.length < 30 && q.toLowerCase() !== m.toLowerCase() && !/thesaurus|[:()[\]{}<>]/i.test(q)).slice(0, 40) };
}
