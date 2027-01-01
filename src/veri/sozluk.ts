import { duz } from './html.ts';
import { alan, dizi, jsonOku as js } from './json.ts';
/* Sözlük: TDK Güncel Türkçe Sözlük yanıtları (sozluk.gov.tr/gts ve /icerik). */
export interface Anlam { a: string; /** "► kamelya": anlamı başka maddede */ bak: string[]; /** sözcük türü; boşsa bir öncekiyle aynıdır */ sinif: string; /** argo, denizcilik, -i, nesnesiz… */ etiket: string[]; ornek: string; yazar: string }
export interface Madde { m: string; ek: string; okunus: string; koken: string; anlamlar: Anlam[]; birlesik: string[]; deyim: string[] }
export interface SozlukGun { karsilik: { k: string; koken: string; t: string; a: string } | null; dogru: [yanlis: string, dogru: string][]; karisan: [string, string][] }
const yaz = (v: unknown): string => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s+/g, ' ').trim() : '');
export const sozlukAnahtar = (k: string): string => k.replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr');
export const sozlukUrl = (k: string): string => `https://sozluk.gov.tr/gts?ara=${encodeURIComponent(sozlukAnahtar(k))}`;
export const SOZLUK_GUN_URL = 'https://sozluk.gov.tr/icerik';
/* "► yaymak (I)" → yaymak; sıra numarası arama yazısı değildir */
const bakla = (a: string): string[] => (/^►/.test(a) ? a.slice(1).split(',').map((q) => q.replace(/\((?:[IVX]+)\)/g, '').trim()).filter(Boolean) : []);
function anlam(a: unknown): Anlam {
	const oz = dizi(alan(a, 'ozelliklerListe')).map((o) => [yaz(alan(o, 'tur')), yaz(alan(o, 'tam_adi'))]).filter((o) => o[1]), yon = (s: string): boolean => /^-|^nesnesiz$/.test(s);
	const sinif = oz.find((o) => o[0] === '3' && !yon(o[1]!))?.[1] ?? (yaz(alan(a, 'fiil')) === '1' ? 'fiil' : ''), t = yaz(alan(a, 'anlam'));
	const or = dizi(alan(a, 'orneklerListe')).map((o) => ({ s: +yaz(alan(o, 'ornek_sira')) || 0, ornek: yaz(alan(o, 'ornek')), yazar: yaz(alan(dizi(alan(o, 'yazar'))[0], 'tam_adi')) })).filter((o) => o.ornek).sort((x, y) => +!x.yazar - +!y.yazar || x.s - y.s)[0];
	return { a: t.replace(/^►\s*/, ''), bak: bakla(t), sinif, etiket: oz.map((o) => o[1]!).filter((o) => o !== sinif), ornek: or?.ornek ?? '', yazar: or?.yazar ?? '' };
}
/** [] : sözlükte yok. null: yanıt okunamadı (hata sayfası). Eş yazımlılar ayrı maddedir. */
export function sozlukOku(metin: string): Madde[] | null {
	const d = js(metin);
	if (!Array.isArray(d)) return d && typeof d === 'object' && 'error' in d ? [] : null;
	return dizi(d).map((m) => ({
		m: yaz(alan(m, 'madde')), ek: yaz(alan(m, 'taki')).replace(/^-/, ''), okunus: yaz(alan(m, 'telaffuz')).replace(/'/g, '’'), koken: yaz(alan(m, 'lisan')),
		anlamlar: dizi(alan(m, 'anlamlarListe')).map(anlam).filter((a) => a.a), birlesik: yaz(alan(m, 'birlesikler')).split(',').map((q) => q.trim()).filter(Boolean), deyim: dizi(alan(m, 'atasozu')).map((q) => yaz(alan(q, 'madde'))).filter(Boolean),
	})).filter((m) => m.m && m.anlamlar.length);
}
/** Cihazda saklanan kayıt bugünkü biçimde mi. Değilse kullanılmaz, yeniden sorulur. */
export const sozlukMu = (v: unknown): v is Madde[] => Array.isArray(v) && v.length > 0 && v.every((m) => typeof alan(m, 'm') === 'string' && Array.isArray(alan(m, 'birlesik')) && Array.isArray(alan(m, 'deyim')) && dizi(alan(m, 'anlamlar')).length > 0 && dizi(alan(m, 'anlamlar')).every((a) => typeof alan(a, 'a') === 'string' && Array.isArray(alan(a, 'bak')) && Array.isArray(alan(a, 'etiket'))));
/** Günün içeriği. Kaynak her istekte başka örnek verir; günde bir kez sorulur, o gün aynı kalır. */
export function sozlukGunOku(metin: string): SozlukGun | null {
	const d = js(metin), y = alan(d, 'yabanci'), t = (v: unknown): string => duz(yaz(v).replace(/<i>[^<]*<\/i>/gi, ' ')).replace(/\s+/g, ' ');
	/* ":" uzun okunuşu gösterir (tera:vih), yazıma girmez; yalnız okunuşu yanlış olanlar elenir */
	const im = (v: unknown): string => t(v).replace(/:/g, '');
	const o: SozlukGun = {
		karsilik: t(alan(y, 'kkelime')) && t(alan(y, 'kkarsilik')) ? { k: t(alan(y, 'kkelime')), koken: t(alan(y, 'kkoken')), t: t(alan(y, 'kkarsilik')), a: t(alan(y, 'anlam')) } : null,
		dogru: dizi(alan(d, 'syyd')).map((q): [string, string] => [im(alan(q, 'yanliskelime')), im(alan(q, 'dogrukelime'))]).filter((q) => q[0] && q[1] && q[0] !== q[1]).slice(0, 2),
		karisan: dizi(alan(d, 'karistirma')).map((q): [string, string] => [t(alan(q, 'yanlis')), t(alan(q, 'dogru'))]).filter((q) => q[0] && q[1]).slice(0, 3),
	};
	return o.karsilik || o.dogru.length || o.karisan.length ? o : null;
}

/* ---- bulunamayan yazılış için denenecek yakın biçimler ---- */
const YUMUSAK: Record<string, string> = { b: 'p', c: 'ç', d: 't', ğ: 'k' };
const SERT = (s: string): string[] => { const h = YUMUSAK[s.at(-1)!], k = s.endsWith('ng') ? s.slice(0, -1) + 'k' : h ? s.slice(0, -1) + h : ''; return k ? [k, s] : [s]; };
const mastar = (s: string): string => s + (/[eiöü][^aeıioöuü]*$/.test(s) ? 'mek' : 'mak');
const FIIL = /^(.{2,}?)[ıiuü]yor(?:um|sun|uz|sunuz|lar)?$|^(.{2,}?)(?:[dt][ıiuü](?:m|n|k|n[ıiuü]z|l[ae]r)?|m[ıiuü]ş(?:[ıiuü]m|s[ıiuü]n|l[ae]r)?|y?[ae]ca[kğ](?:[ıi]m|s[ıi]n|[ıi]z|lar)?|y?ece[kğ](?:im|sin|iz|ler)?)$/;
const COGUL = /^(.{2,}?)l[ae]r(?:[ıi]|[ıi]?m|[ıi]n|[ıi]m[ıi]z|[ıi]n[ıi]z|[ıi]?n?d[ae]n?|[ıi]?n?[ae]|[ıi]n[ıi]n?)?$/, HAL = /^(.{2,}?)(?:n?[dt][ae]n?|n?[ıiuü]n|y[ıiuüae]|s[ıiuü])$/, TEK = /^(.{2,}?)(?:[ıiuü]m|[ıiuüae])$/;
/** Ek almış, Türkçe harfsiz ya da yer değiştirmiş yazılış için en çok 5 aday. Aday sözlükte varsa gösterilir; tahmin olarak basılmaz. */
export function sozlukAdaylari(k: string): string[] {
	const s = sozlukAnahtar(k).replace(/’/g, "'"), o: string[] = [];
	if (!s || s.length > 40) return [];
	if (s.includes(' ')) o.push(...s.split(' ').filter((q) => q.length > 2));
	else {
		if (s.includes("'")) o.push(s.split("'")[0]!);
		if (/ln|nl/.test(s)) o.push(s.replace(/ln|nl/, (q) => (q === 'ln' ? 'nl' : 'ln')));
		const f = FIIL.exec(s), c = COGUL.exec(s), h = HAL.exec(s), t = TEK.exec(s), kok = f?.[1] ?? f?.[2];
		if (c) o.push(...SERT(c[1]!));
		if (kok) o.push(...SERT(kok).map(mastar), ...(f?.[1] ? [mastar(kok + (/[eiöü][^aeıioöuü]*$/.test(kok) ? 'e' : 'a'))] : []));
		if (s.length <= 4 && !/[aeıioöuü]$/.test(s)) o.push(mastar(s));
		if (!c && !kok && /^[a-z]+$/.test(s)) {
			const on = /[ei]/.test(s) && !/a/.test(s), ses = on || !/[aei]/.test(s) ? s.replace(/[uo]/g, (q) => (q === 'u' ? 'ü' : 'ö')) : s.replace(/i/g, 'ı'), un = (q: string): string => q.replace(/c/g, 'ç').replace(/s/g, 'ş').replace(/(?!^)g/g, 'ğ');
			o.push(ses, un(s), s.replace(/c/, 'ç'), un(ses));
		}
		if (h) o.push(...SERT(h[1]!));
		if (t) o.push(...SERT(t[1]!));
		if (s.includes('ı')) o.push(s.replace(/ı/g, 'i'));
	}
	return [...new Set(o)].filter((q) => q.length > 1 && q !== s).slice(0, 5);
}
