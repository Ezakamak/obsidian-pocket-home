import ligler from './ligler.json' with { type: 'json' };
import { alan, dizi, hataya, jsonOku as js } from './json.ts';
/* Ağ katmanı. Eklentide Obsidian requestUrl, testte fetch verilir. */
export interface Yanit { metin: string; tarih: string }
export type Getir = (url: string) => Promise<Yanit>;
const say = (v: unknown): number | null => { const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v.replace(',', '.')) : NaN; return Number.isFinite(n) ? n : null; };
const yaz = (v: unknown): string => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '');
/** Yalnız http(s); haber ve maç bağlantıları dışarıdan gelir. */
const adres = (s: string): string => { try { const u = new URL(s); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : ''; } catch { return ''; } };

/* ---- Hava: Open-Meteo ---- */
export type HavaTuru = 'acik' | 'az' | 'bulut' | 'sis' | 'yagmur' | 'firtina' | 'kar';
export interface Hava { tur: HavaTuru; derece: number; gece: boolean; karKalinlik: number; dogus: string; batis: string; saatler: { saat: string; tur: HavaTuru; derece: number }[]; gunler: { gun: string; tur: HavaTuru; enAz: number; enCok: number; yagis: number }[] }
export function havaTuru(k: number): HavaTuru {
	if (k === 0 || k === 1) return 'acik';
	if (k === 2) return 'az';
	if (k === 45 || k === 48) return 'sis';
	if ((k >= 71 && k <= 77) || k === 85 || k === 86) return 'kar';
	if (k >= 95) return 'firtina';
	return k >= 51 ? 'yagmur' : 'bulut';
}
export const havaUrl = (en: number, boy: number): string =>
	`https://api.open-meteo.com/v1/forecast?latitude=${en.toFixed(2)}&longitude=${boy.toFixed(2)}&current=temperature_2m,weather_code,is_day,snow_depth&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto&forecast_days=5`;
export function havaOku(metin: string): Hava | null {
	const d = js(metin), c = alan(d, 'current'), g = alan(d, 'daily'), h = alan(d, 'hourly'), t = say(alan(c, 'temperature_2m')), k = say(alan(c, 'weather_code'));
	if (t === null || k === null) return null;
	const simdi = yaz(alan(c, 'time')).slice(0, 13), bas = Math.max(0, dizi(alan(h, 'time')).findIndex((x) => yaz(x).slice(0, 13) === simdi) + 1);
	return {
		tur: havaTuru(k), derece: Math.round(t), gece: alan(c, 'is_day') === 0, karKalinlik: say(alan(c, 'snow_depth')) ?? 0,
		dogus: yaz(dizi(alan(g, 'sunrise'))[0]).slice(11, 16), batis: yaz(dizi(alan(g, 'sunset'))[0]).slice(11, 16),
		saatler: dizi(alan(h, 'time')).slice(bas, bas + 12).map((s, i) => ({ saat: yaz(s).slice(11, 16), tur: havaTuru(say(alan(h, 'weather_code', bas + i)) ?? 3), derece: Math.round(say(alan(h, 'temperature_2m', bas + i)) ?? t) })),
		gunler: dizi(alan(g, 'time')).map((s, i) => ({ gun: yaz(s), tur: havaTuru(say(alan(g, 'weather_code', i)) ?? 3), enAz: Math.round(say(alan(g, 'temperature_2m_min', i)) ?? t), enCok: Math.round(say(alan(g, 'temperature_2m_max', i)) ?? t), yagis: say(alan(g, 'precipitation_probability_max', i)) ?? 0 })),
	};
}

/* ---- Otobüs: EGO Ankara (belgesiz servis). Canlı araç ile tarife ayrı tutulur. ---- */
export interface Arac { plaka: string; varis: number; durak: number | null }
export interface Pano { ad: string; araclar: Arac[]; tarife: string }
const EGO = 'https://egocptsrvand.ego.gov.tr/';
export const hatUrl = (hat: string, durak: string): string => `${EGO}mblSrv14/service.asp?FNC=Otobus&VER=3.1.0&LAN=tr&HAT=${encodeURIComponent(hat)}&DURAK=${encodeURIComponent(durak)}`;
export const durakUrl = (durak: string): string => `${EGO}hibrit/action.asp?FNC=Durak&KOD=${encodeURIComponent(durak)}`;
export const hatlarUrl = (durak: string): string => `${EGO}hibrit/action.asp?FNC=DuraktanGecenHatlar&KOD=${encodeURIComponent(durak)}`;
const baslik = (s: unknown): string => yaz(s).toLocaleLowerCase('tr').replace(/(^|[\s\-/(.,])(\p{L})/gu, (_, a: string, b: string) => a + b.toLocaleUpperCase('tr'));
const tablo = (metin: string): unknown[] | null => { const d = js(metin), t = alan(d, 'table'); return Array.isArray(t) && !(t.length === 0 && yaz(alan(d, 'status')).toUpperCase() === 'FALSE') ? t : null; };
export function panoOku(metin: string, simdi: number): Pano | null {
	const t = tablo(metin);
	if (!t) return null;
	const o: Pano = { ad: '', araclar: [], tarife: '' };
	for (const r of t) {
		const no = yaz(alan(r, 'arac_no')), id = yaz(alan(r, 'plaka_no')) || (no === '-' ? '' : no), s = say(alan(r, 'saniye')), a = say(alan(r, 'durak_sira_no')), b = say(alan(r, 'secili_durak_sira_no')), uzak = a !== null && b !== null ? b - a : null;
		o.ad ||= baslik(alan(r, 'hat_ad'));
		if (!id) { const m = /(\d{1,2}):(\d{2})/.exec(yaz(alan(r, 'sure'))); if (m && !o.tarife) o.tarife = m[1]!.padStart(2, '0') + ':' + m[2]; }
		else if (s !== null && s >= 0 && s < 21600 && yaz(alan(r, 'durum')) !== 'gecti' && !(uzak !== null && uzak < 0)) o.araclar.push({ plaka: id, varis: simdi + s * 1000, durak: uzak });
	}
	o.araclar.sort((x, y) => x.varis - y.varis);
	return o;
}
export const durakAdi = (metin: string): string | null => { const t = tablo(metin); return t ? baslik(alan(t[0], 'ad')) : null; };
export const hatlar = (metin: string): { kod: string; ad: string }[] | null => tablo(metin)?.filter((r) => yaz(alan(r, 'kod')) && !/METRO|ANKARAY|BANL/.test(yaz(alan(r, 'tur')))).map((r) => ({ kod: yaz(alan(r, 'kod')), ad: baslik(alan(r, 'ad')) })) ?? null;
/** Sorma aralığı (ms): araç yakınken sık, hata olunca giderek seyrek. */
export function aralik(varis: number, simdi: number, hata: number): number {
	if (hata) return Math.min(300, 20 * 2 ** (Math.min(hata, 5) - 1)) * 1000;
	const dk = varis ? (varis - simdi) / 60000 : 99;
	return (varis ? (dk < 6 ? 20 : dk < 16 ? 30 : 60) : 90) * 1000;
}

/* ---- Döviz: TCMB ---- */
export interface Kur { tarih: string; tl: Record<string, number> }
export const KUR_URL = 'https://www.tcmb.gov.tr/kurlar/today.xml', ONS_URL = 'https://api.gold-api.com/price/XAU';
export function kurOku(xml: string): Kur | null {
	const tl: Record<string, number> = { TRY: 1 };
	for (const m of xml.matchAll(/<Currency\b[^>]*\bCurrencyCode="([A-Z]{3})"[^>]*>([\s\S]*?)<\/Currency>/g)) {
		const al = (ad: string): number => Number(new RegExp(`<${ad}>\\s*([\\d.]+)\\s*</${ad}>`).exec(m[2]!)?.[1] ?? NaN), f = al('ForexSelling'), a = al('ForexBuying'), v = (f > 0 ? f : a) / (al('Unit') || 1);
		if (v > 0) tl[m[1]!] = v;
	}
	return tl.USD ? { tarih: /\bTarih="([\d.]+)"/.exec(xml)?.[1] ?? '', tl } : null;
}
/* TCMB'nin yayımlamadığı para birimleri buradan gelir: fawazahmed0/exchange-api, CC0. */
export const DUNYA_KUR_URL = 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json';
export const PARA = 'AED AFN ALL AMD AOA ARS AUD AWG AZN BAM BBD BDT BHD BIF BMD BND BOB BRL BSD BTN BWP BYN BZD CAD CDF CHF CLP CNY COP CRC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB EUR FJD GBP GEL GHS GIP GMD GNF GTQ GYD HKD HNL HTG HUF IDR ILS INR IQD IRR ISK JMD JOD JPY KES KGS KHR KMF KPW KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SEK SGD SHP SLE SOS SRD SSP SYP SZL THB TJS TMT TND TOP TRY TTD TWD TZS UAH UGX USD UYU UZS VES VND VUV WST XAF XCD XOF XPF YER ZAR ZMW BTC ETH'.split(' ');
/** 1 birimin TL karşılığı; Merkez Bankası'nda olan birimlerde onun kuru kalır. */
export function dunyaKur(metin: string, tl: Record<string, number>): Record<string, number> {
	const u = alan(js(metin), 'usd'), o = { ...tl };
	if (tl.USD) for (const k of PARA) { const v = say(alan(u, k.toLowerCase())); if (!o[k] && v && v > 0) o[k] = tl.USD / v; }
	return o;
}
export const gramAltin = (metin: string, dolar: number): number | null => { const p = say(alan(js(metin), 'price')); return p && p > 0 ? (p / 31.1034768) * dolar : null; };

/* ---- Haber: RSS ---- */
export interface Haber { baslik: string; link: string; zaman: number; kaynak: string; resim?: string }
const HTML: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const coz = (s: string): string => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (h, k: string) => { if (k[0] !== '#') return HTML[k.toLowerCase()] ?? h; const n = /^#x/i.test(k) ? parseInt(k.slice(2), 16) : Number(k.slice(1)); return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ''; });
const duz = (s: string): string => { const c = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(s)?.[1]; return coz(coz(c ?? s).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim(); };
/* Kaynaklar aynı görselin telefona fazla büyük halini verir; adresindeki ölçü bilinenlerde küçüğü istenir. */
const kucult = (u: string): string => u
	.replace(/(ichef\.bbci\.co\.uk\/ace\/\w+)\/240\//, '$1/640/').replace(/(im\.haberturk\.com\/.+\/jpg)\/1920x1080$/, '$1/640x360')
	.replace(/(npr\.brightspotcdn\.com\/.+?\/resize)\/(\d+)x(\d+)!/, (_, a: string, g: string, y: string) => `${a}/800x${Math.round((800 * Number(y)) / Number(g))}!`)
	.replace(/^(https:\/\/images\.ntv\.com\.tr\/[^?]+)$/, '$1?width=640')
	.replace(/^(https:\/\/platform\.theverge\.com\/[^?]+\?)(?!.*[?&]w=)/, '$1w=800&');
/** Haberin görseli: ölçüsü yazanlardan karta yeten en küçüğü, yoksa ilk bulunan. İzleme pikselleri ve https olmayanlar alınmaz. */
export function haberResim(g: string): string {
	const l: [string, number][] = [], ek = (u: string | undefined, en = 0): void => { const a = adres(coz(u ?? '').trim()); if (a.startsWith('https:') && !/pixel|\.gif(?:$|\?)|\.svg(?:$|\?)|\.mp[34](?:$|\?)/i.test(a)) l.push([a, en]); };
	for (const m of g.matchAll(/<(media:content|media:thumbnail|enclosure)\b([^>]*)>/g)) {
		const n = (ad: string): string | undefined => new RegExp(`\\b${ad}="([^"]*)"`).exec(m[2]!)?.[1], tur = `${n('type') ?? ''} ${n('medium') ?? ''}`.trim();
		if (!tur || /image/.test(tur)) ek(n('url'), Number(n('width')) || 0);
	}
	if (!l.length) for (const m of g.matchAll(/<(image|imageUrl|ipimage)>\s*(?:<!\[CDATA\[)?\s*(https?:[^<\]\s]+)/g)) ek(m[2]);
	if (!l.length) for (const m of coz(g).matchAll(/<img\b[^>]*?\bsrc=["']([^"']+)["']/g)) ek(m[1]);
	const o = l.filter((x) => x[1]).sort((a, b) => a[1] - b[1]);
	return kucult((o.find((x) => x[1] >= 440) ?? (l.some((x) => !x[1]) ? l.find((x) => !x[1]) : o.at(-1)))?.[0] ?? '');
}
export function haberOku(xml: string, kaynak: string): Haber[] {
	const o: Haber[] = [];
	for (const m of xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
		const g = m[2]!, al = (ad: string): string => duz(new RegExp(`<${ad}\\b[^>]*>([\\s\\S]*?)</${ad}>`).exec(g)?.[1] ?? '');
		const link = adres(al('link') || coz(/<link\b[^>]*\bhref="([^"]+)"/.exec(g)?.[1] ?? '')), b = al('title'), z = Date.parse(al('pubDate') || al('updated') || al('published') || al('dc:date'));
		if (b && link) { const r = haberResim(g); o.push({ baslik: b, link, zaman: Number.isFinite(z) ? z : 0, kaynak, ...(r ? { resim: r } : {}) }); }
	}
	return o;
}
/** Kaynakları birleştirir: yeniden eskiye, aynı başlık bir kez. */
export function harmanla(l: Haber[][], en = 10): Haber[] {
	const g = new Set<string>();
	return l.flat().sort((a, b) => b.zaman - a.zaman).filter((h) => { const k = h.baslik.toLocaleLowerCase('tr').replace(/[^\p{L}\d]/gu, ''); return g.has(k) ? false : (g.add(k), true); }).slice(0, en);
}

/* ---- Maç: ESPN ---- */
export interface Mac { id: string; lig: string; ligAd: string; zaman: number; durum: 'once' | 'canli' | 'bitti'; dakika: string; ev: Takim; dep: Takim; olaylar: Olay[]; saha: string }
/** Gol, penaltı, kendi kalesine, kırmızı kart. ev: gol hanesine yazılan (kartta: gören) taraf ev sahibi mi. */
export interface Olay { d: string; ad: string; tur: 'gol' | 'pen' | 'kk' | 'kir'; ev: boolean }
export interface Takim { ad: string; kisa: string; gol: string; renk: string; renk2: string; logo: string }
const ymd = (d: Date): string => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
/* Kaynak tek gün kabul eder, tarih aralığına 400 döner. Tarihsiz istek o günü, maç yoksa en yakın maç gününü verir. */
export const macUrl = (lig: string, gun?: Date): string => `https://site.api.espn.com/apis/site/v2/sports/soccer/${encodeURIComponent(lig)}/scoreboard${gun ? `?dates=${ymd(gun)}&limit=400` : ''}`;
/** Aynı veriyi veren, ayrı altyapıdaki ikinci adres. Bazı hatlardan birincisine ulaşılamıyor. */
export const yedekUrl = (url: string): string => url.replace('//site.api.espn.com/', '//site.web.api.espn.com/');
/** Yalnız kaynağın kendi resim adresi kabul edilir; küçük boyu istenir. */
const logoUrl = (u: string): string => { const m = /^https:\/\/a\.espncdn\.com(\/i\/[\w\-/.]+\.png)$/.exec(u); return m ? `https://a.espncdn.com/combiner/i?img=${m[1]}&w=144&h=144&transparent=true` : ''; };
const LIG_ID = new Map(Object.entries(ligler as unknown as Record<string, [number, string]>).map(([k, v]) => [String(v[0]), k]));
export const LIGLER = Object.fromEntries(Object.entries(ligler as unknown as Record<string, [number, string]>).map(([k, v]) => [k, v[1]]));
export function macOku(metin: string, lig: string): Mac[] | null {
	const d = js(metin), l = alan(d, 'events');
	if (!Array.isArray(l)) return null;
	const ligAd = yaz(alan(d, 'leagues', 0, 'name')) || lig, renk = (s: unknown, y: string): string => (/^[\da-f]{6}$/i.test(yaz(s)) ? '#' + yaz(s) : y);
	return dizi(l).flatMap((e): Mac[] => {
		const c = alan(e, 'competitions', 0), y = (w: string): unknown => dizi(alan(c, 'competitors')).find((x) => alan(x, 'homeAway') === w), ev = y('home'), dep = y('away'), st = alan(e, 'status', 'type', 'state');
		if (!ev || !dep) return [];
		const tk = (x: unknown): Takim => { const t = alan(x, 'team'); return { ad: yaz(alan(t, 'shortDisplayName')) || yaz(alan(t, 'displayName')), kisa: yaz(alan(t, 'abbreviation')).slice(0, 3), gol: st === 'pre' ? '' : yaz(alan(x, 'score')), renk: renk(alan(t, 'color'), '#3a4a6b'), renk2: renk(alan(t, 'alternateColor'), '#ffffff'), logo: logoUrl(yaz(alan(t, 'logo'))) }; };
		const olaylar = dizi(alan(c, 'details')).flatMap((o): Olay[] => { const tur = alan(o, 'redCard') ? 'kir' : !alan(o, 'scoringPlay') || alan(o, 'shootout') ? '' : alan(o, 'ownGoal') ? 'kk' : alan(o, 'penaltyKick') ? 'pen' : 'gol', p = dizi(alan(o, 'athletesInvolved'))[0]; return tur ? [{ d: yaz(alan(o, 'clock', 'displayValue')), ad: yaz(alan(p, 'shortName')) || yaz(alan(p, 'displayName')) || '–', tur, ev: yaz(alan(o, 'team', 'id')) === yaz(alan(ev, 'team', 'id')) }] : []; });
		const k = lig === 'all' ? (LIG_ID.get(/\bl:(\d+)/.exec(yaz(alan(e, 'uid')))?.[1] ?? '') ?? 'diger') : lig;
		return [{ id: yaz(alan(e, 'id')), lig: k, ligAd: LIGLER[k] ?? ligAd, zaman: Date.parse(yaz(alan(e, 'date'))) || 0, durum: st === 'in' ? 'canli' : st === 'post' ? 'bitti' : 'once', dakika: yaz(alan(e, 'status', 'type', 'shortDetail')) || yaz(alan(e, 'status', 'displayClock')), ev: tk(ev), dep: tk(dep), olaylar, saha: yaz(alan(c, 'venue', 'fullName')) || yaz(alan(e, 'venue', 'displayName')) }];
	});
}

/** Lig takvimindeki sıradaki maç günü; takvim gün gün değilse null. */
export function sonrakiGun(metin: string, simdi: number): Date | null {
	const l = dizi(alan(js(metin), 'leagues', 0, 'calendar')).filter((x): x is string => typeof x === 'string').map((x) => Date.parse(x)).filter((t) => t > simdi - 12 * 36e5).sort((a, b) => a - b);
	return l[0] === undefined ? null : new Date(l[0]);
}
type Al = (url: string) => Promise<string>;
/** Bir ligin bugünkü ve sıradaki maçları. */
export async function ligMaclari(al: Al, lig: string, simdi = Date.now()): Promise<Mac[] | null> {
	const m = await al(macUrl(lig)), l = macOku(m, lig);
	if (!l || l.some((x) => x.durum !== 'bitti')) return l;
	const g = sonrakiGun(m, simdi), t = g && macOku(await al(macUrl(lig, new Date(g.getUTCFullYear(), g.getUTCMonth(), g.getUTCDate()))).catch(() => ''), lig);
	return t ? [...l, ...t.filter((x) => !l.some((y) => y.id === x.id))] : l;
}
/** Dünyadaki maçlar. Kaynağın günü ABD saatiyledir; sabah saatlerinde bir önceki gün de sorulur. */
export async function dunyaMaclari(al: Al, simdi = new Date()): Promise<Mac[] | null> {
	let neden: unknown;
	const sor = (g?: Date): Promise<Mac[] | null> => al(macUrl('all', g)).then((m) => macOku(m, 'all')).catch((e: unknown) => { neden = e; return null; });
	const l: (Mac[] | null)[] = await Promise.all([simdi, ...(simdi.getHours() < 12 ? [new Date(+simdi - 864e5)] : [])].map(sor));
	/* tarihli istek geçmezse tarihsiz olanı da o günü verir */
	if (!l.some(Boolean)) l.push(await sor());
	if (neden && !l.some(Boolean)) throw hataya(neden);
	return !l.some(Boolean) ? null : [...new Map(l.flatMap((x) => x ?? []).map((x) => [x.id, x])).values()];
}

/* ---- Sözlük: TDK ---- */
export { sozlukUrl, sozlukOku, sozlukMu, sozlukGunOku, sozlukAdaylari, sozlukAnahtar, SOZLUK_GUN_URL, type Madde, type SozlukGun } from './sozluk.ts';
