/*
 * Ücretsiz oyunlar (Epic Games Store) ve Fab'ın süreli ücretsiz içerikleri.
 * Oyunlar: mağazanın freeGamesPromotions ucu (belgesiz). Fab: fab.com otomatik okumayı yasakladığı için Epic'in kendi forum duyurusu.
 * Normal fiyat gelmezse: GamerPower (yalnız fiyat, kaynağı ekranda bağlantıyla gösterilir).
 */
import { duz, varlik } from './html.ts';
import { alan, dizi, hataya, jsonOku as js, tamSayi, yaziya } from './json.ts';

type Al = (url: string) => Promise<string>;
export interface Oyun {
	id: string; ad: string; aciklama: string; yapimci: string;
	/** Ücretsiz olduğu süre, ms. */
	bas: number; bit: number;
	/** Normal fiyat; 0: bilinmiyor (tatil hediyelerinde mağaza 0 yazar). */
	fiyat: number; para: string;
	/** Mağaza sayfası; '' ise ücretsiz oyunlar sayfasına gidilir. */
	yol: string;
	yatay: string; dikey: string;
	tur: '' | 'ek' | 'paket';
	surpriz: boolean;
}
export interface FabOge { id: string; ad: string; satici: string; resim: string }
export interface Donem { bas: number; bit: number; l: FabOge[] }
/** donem: tarihi okunabilen son iki duyuru, yenisi önce. Yenisi bazen eskisi bitmeden yayımlanır. */
export interface Fab { konu: number; donem: Donem[] }

export const SAAT = 36e5, GUN = 864e5;
const yaz = (x: unknown, n = 200): string => (typeof x === 'string' ? varlik(x).replace(/\s+/g, ' ').trim().slice(0, n) : '');
const zaman = (x: unknown): number => { const t = typeof x === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(x) ? Date.parse(x) : NaN; return Number.isFinite(t) ? t : 0; };

/* ---- Epic Games Store ---- */
export const epicUrl = (dil: 'tr' | 'en-US', ulke: string): string => `https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=${dil}&country=${ulke}&allowCountries=${ulke}`;
export const magaza = (yol: string, dil: string): string => `https://store.epicgames.com/${yol || 'free-games'}?lang=${dil}`;
const SLUG = /^[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)*$/i;
/** urlSlug kullanılmaz: tatil hediyelerinde "holidaysale-mysterygame…" gibi açılmayan bir addır. catalogNs en sondadır, ek içerikte ana oyunu gösterir. */
export function yol(e: unknown): string {
	const l = [...dizi(alan(e, 'offerMappings')).map((m) => alan(m, 'pageSlug')), alan(e, 'productSlug'), ...dizi(alan(e, 'catalogNs', 'mappings')).filter((m) => alan(m, 'pageType') === 'productHome').map((m) => alan(m, 'pageSlug'))];
	const s = l.map((x) => (typeof x === 'string' ? x.replace(/\/home$/, '') : '')).find((x) => SLUG.test(x));
	return s ? `${alan(e, 'offerType') === 'BUNDLE' || dizi(alan(e, 'categories')).some((k) => alan(k, 'path') === 'bundles') ? 'bundles' : 'p'}/${s}` : '';
}
const resim = (e: unknown, tur: string[]): string => { for (const t of tur) { const u = dizi(alan(e, 'keyImages')).filter((k) => alan(k, 'type') === t).map((k) => yaziya(alan(k, 'url'))).find((q) => /^https:\/\/[a-z0-9-]+\.epicgames\.com\/[^\s"'<>?]+$/i.test(q)); if (u) return u; } return ''; };
/** Kaynak resim 300-700 KB'tır; resim sunucusu istenen genişliğe indirir. */
export const kucuk = (u: string, w: number): string => (u ? `${u}?quality=medium&resize=1&w=${w}` : '');
const ayni = (a: string, b: string): boolean => { const s = (x: string): string => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''); return s(a) === s(b); };

/** Süresi geçmemiş ücretsiz oyunlar, başlangıcına göre sıralı. null: yanıt güvenilir değil. */
export function epicOku(metin: string, simdi = Date.now()): Oyun[] | null {
	/* geçerli yanıtta da errors[] olabilir; ölçü listenin gelmiş olmasıdır */
	const el = alan(js(metin), 'data', 'Catalog', 'searchStore', 'elements');
	if (!Array.isArray(el)) return null;
	const l: Oyun[] = [];
	for (const e of dizi(el)) {
		const ad = yaz(alan(e, 'title')), p = alan(e, 'price', 'totalPrice'), p10 = alan(p, 'currencyInfo', 'decimals'), tam = alan(p, 'originalPrice'), para = alan(p, 'currencyCode'), gorulen = new Set<string>();
		if (!ad) continue;
		/* discountPercentage ödenecek yüzdedir: yalnız 0 ücretsizdir. Aynı teklif iki listede ve birkaç kez gelebilir. */
		for (const o of [...dizi(alan(e, 'promotions', 'promotionalOffers')), ...dizi(alan(e, 'promotions', 'upcomingPromotionalOffers'))].flatMap((q) => dizi(alan(q, 'promotionalOffers')))) {
			const bas = zaman(alan(o, 'startDate')), bit = zaman(alan(o, 'endDate')), k = `${bas}-${bit}`;
			if (alan(o, 'discountSetting', 'discountPercentage') !== 0 || !bas || bit <= bas || bit <= simdi || gorulen.has(k)) continue;
			gorulen.add(k);
			const surpriz = /^mystery\s+game/i.test(ad), aciklama = yaz(alan(e, 'description'), 400), satici = yaz(alan(e, 'seller', 'name'), 60), y = yol(e);
			l.push({
				id: yaziya(alan(e, 'id') ?? ad).slice(0, 60) + (gorulen.size > 1 ? '-' + gorulen.size : ''), ad, bas, bit, surpriz,
				aciklama: surpriz || aciklama.length < 24 || ayni(aciklama, ad) ? '' : aciklama,
				yapimci: surpriz || /^epic\b/i.test(satici) ? '' : satici,
				fiyat: !surpriz && tamSayi(tam) && tam > 0 && /^[A-Z]{3}$/.test(yaziya(para)) ? tam / 10 ** (tamSayi(p10) && p10 >= 0 && p10 < 5 ? p10 : 2) : 0, para: yaz(para, 3),
				yol: surpriz ? '' : y, tur: /^(DLC|ADD_?ON)$/i.test(yaziya(alan(e, 'offerType'))) ? 'ek' : y.startsWith('bundles/') ? 'paket' : '',
				yatay: surpriz ? '' : resim(e, ['OfferImageWide', 'DieselStoreFrontWide', 'featuredMedia']), dikey: surpriz ? '' : resim(e, ['OfferImageTall', 'DieselStoreFrontTall', 'Thumbnail', 'CodeRedemption_340x440']),
			});
		}
	}
	return l.sort((a, b) => a.bas - b.bas || +a.surpriz - +b.surpriz || a.bit - b.bit).slice(0, 24);
}
/** Saate göre ayırır: kaynağın hangi listede verdiğine bakılmaz. */
export const ayir = (l: Oyun[], n = Date.now()): { simdi: Oyun[]; sirada: Oyun[] } => ({ simdi: l.filter((o) => o.bas <= n && n < o.bit).sort((a, b) => a.bit - b.bit), sirada: l.filter((o) => o.bas > n) });
/**
 * Listenin tazelik süresi. Olağanda 6 saat; bir başlangıç ya da bitiş anı geçince iki dakika sonra hemen,
 * yeni oyun hâlâ gelmediyse ya da adı açılmadıysa altı saat boyunca yirmi dakikada bir sorulur.
 */
export function tazelik(l: Oyun[] | null, alindi: number, n = Date.now()): number {
	if (!l) return 6 * SAAT;
	const e = Math.max(0, ...l.flatMap((o) => [o.bas, o.bit]).filter((t) => t <= n));
	if (e && alindi < e + 12e4) return n >= e + 12e4 ? 0 : 6 * SAAT;
	return e && n - e < 6 * SAAT && ayir(l, n).simdi.every((o) => o.surpriz) ? SAAT / 3 : 6 * SAAT;
}

/* ---- GamerPower: yalnız mağazanın fiyat vermediği oyunlar ---- */
export const FIYAT_URL = 'https://www.gamerpower.com/api/giveaways?platform=epic-games-store&type=game';
const anahtar = (s: string): string => s.toLowerCase().replace(/\(epic games(?: store)?\)|\bgiveaway\b/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
/** Oyun adı → ABD doları fiyatı. Ad birebir tutmazsa fiyat yoktur. */
export function fiyatOku(metin: string, adlar: string[]): Record<string, number> | null {
	const d = js(metin);
	if (!Array.isArray(d) || (d.length && typeof alan(d, 0, 'title') !== 'string')) return null;
	const s: Record<string, number> = {};
	for (const ad of adlar) {
		const f = dizi(d).filter((g) => { const b = alan(g, 'title'); return typeof b === 'string' && !/\(mobile\)/i.test(b) && anahtar(b) === anahtar(ad); }).map((g) => /^\$(\d{1,4}\.\d\d)$/.exec(yaziya(alan(g, 'worth')))?.[1]).find(Boolean);
		if (f && +f > 0) s[ad] = +f;
	}
	return s;
}

/* ---- Fab: Epic'in forum duyurusu ---- */
export const KONU = 2738884, FAB = 'https://www.fab.com/limited-time-free';
export const konuUrl = (id: number): string => `https://forums.unrealengine.com/t/${id}/9999.json`;
export const DUYURU_URL = 'https://forums.unrealengine.com/c/general/announcements/49.json';
export const konuBag = (id: number): string => `https://forums.unrealengine.com/t/${id}`;
/** Duyuru elle yazılır: "October 6, 2026 10:00 AM ET", "Aug 25, 2026 …" ya da "11/19/2024 …". Saat New York saatidir. */
export function etZaman(s: string): number {
	const m = /(?:([A-Z][a-z]{2})[a-z]*\.?\s+(\d{1,2}),?\s+|(\d{1,2})\/(\d{1,2})\/)(20\d\d)\s+(\d{1,2}):(\d\d)\s*([AP])M\s*E[SD]?T/i.exec(s);
	if (!m) return 0;
	const ay = m[1] ? ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(m[1].toLowerCase()) : +m[3]! - 1, gun = +(m[2] ?? m[4]!), sa = +m[6]!, dk = +m[7]!;
	if (ay < 0 || ay > 11 || gun < 1 || gun > 31 || sa < 1 || sa > 12 || dk > 59) return 0;
	const u = Date.UTC(+m[5]!, ay, gun, (sa % 12) + (m[8]!.toUpperCase() === 'P' ? 12 : 0), dk);
	const fark = +new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', hour: 'numeric' }).format(new Date(u + 5 * SAAT)) - new Date(u).getUTCHours();
	return u + (((fark + 24) % 24) === 1 ? 4 : 5) * SAAT;
}
/** Bir duyurunun süresi; iki tarih de okunmalıdır. yazildi: gönderinin tarihi, yanlış yazılmış yılı yakalar. */
export function fabSure(cooked: string, yazildi: number): [number, number] | null {
	const t: Record<string, number> = {};
	for (const m of cooked.matchAll(/<span\b([^>]*\bdiscourse-local-date\b[^>]*)>([^<]*)</g)) { const k = /data-range="(from|to)"/.exec(m[1]!)?.[1]; if (k) t[k] ??= zaman(m[2]!.trim()); }
	let [a, b] = [t.from ?? 0, t.to ?? 0];
	if (!a || !b) { const m = /free from\s(.{8,40}?ET)\s+to\s(.{8,40}?ET)/i.exec(duz(cooked).replace(/\s+/g, ' ')); if (!m) return null; [a, b] = [etZaman(m[1]!), etZaman(m[2]!)]; }
	return a && b && b > a && Math.abs(b - yazildi) < 45 * GUN ? [a, b] : null;
}
const FR = /^https:\/\/[a-z0-9.-]+\.(?:cloudfront\.net|unrealengine\.com|epicgames\.com|discourse-cdn\.com)\/[^\s"'<>]+$/i;
export function fabOgeler(cooked: string): FabOge[] {
	const l = new Map<string, FabOge & { i: number }>(), hep = [...cooked.matchAll(/<a\b[^>]*href="https:\/\/www\.fab\.com\/(?:[a-z-]{2,6}\/)?listings\/([0-9a-f-]{36})[^"]*"[^>]*>([\s\S]*?)<\/a>/gi)];
	hep.forEach((m, k) => {
		const id = m[1]!.toLowerCase(), ad = duz(m[2]!).replace(/\s+/g, ' ').replace(/\s+by$/i, '').trim().slice(0, 140), v = l.get(id);
		/* eski duyurularda resim de aynı bağlantıyı taşır: ilk yazılı olan addır */
		if (v) { if (!v.ad) v.ad = ad; return; }
		const son = hep.slice(k + 1).find((x) => x[1]!.toLowerCase() !== id)?.index ?? cooked.length, p = cooked.slice(m.index, son);
		const r = varlik(/<img\b[^>]*?\ssrc="([^"]+)"/i.exec(p)?.[1] ?? '');
		l.set(id, { i: k, id, ad, satici: duz(/<a\b[^>]*href="https:\/\/www\.fab\.com\/(?:[a-z-]{2,6}\/)?sellers\/[^"]*"[^>]*>([\s\S]*?)<\/a>/i.exec(p)?.[1] ?? '').slice(0, 80), resim: FR.test(r) ? r : '' });
	});
	return [...l.values()].filter((o) => o.ad).slice(0, 12).map(({ id, ad, satici, resim: r }) => ({ id, ad, satici, resim: r }));
}
/** Konudaki son duyurular. Tarihi okunamayan duyuru yok sayılır, tahmin yapılmaz. */
export function fabOku(metin: string): Fab | null {
	const d = js(metin), g = alan(d, 'post_stream', 'posts'), konu = alan(d, 'id');
	if (!Array.isArray(g) || !tamSayi(konu)) return null;
	/* konu cevaplara açıksa yalnız konuyu açanın ve Epic çalışanlarının yazdıkları duyurudur */
	const p = dizi(g).flatMap((x) => { const c = alan(x, 'cooked'); return typeof c === 'string' && (alan(d, 'closed') === true || alan(x, 'staff') === true || alan(x, 'user_id') === alan(d, 'user_id')) && /fab\.com\/(?:[a-z-]{2,6}\/)?listings\//.test(c) ? [{ c, no: Number(alan(x, 'post_number')), z: zaman(alan(x, 'created_at')) }] : []; }).sort((a, b) => b.no - a.no).slice(0, 2);
	return { konu, donem: p.flatMap((x) => { const s = fabSure(x.c, x.z), l = s ? fabOgeler(x.c) : []; return s && l.length ? [{ bas: s[0], bit: s[1], l }] : []; }) };
}
/** Konu değişirse duyurular bölümünde sabitlenmiş yenisi bulunur. */
export function konuBul(metin: string): number {
	const t = alan(js(metin), 'topic_list', 'topics');
	return Math.max(0, ...dizi(t).flatMap((k) => { const id = alan(k, 'id'); return tamSayi(id) && id >= KONU && /limited[- ]time free/i.test(yaz(alan(k, 'title'))) ? [id] : []; }));
}
const fabSon = (f: Fab): number => Math.max(0, ...f.donem.map((d) => d.bit));
/** Günde bir okuma; duyuru üç günden eskiyse konunun yenisi açılmış mı diye bir istek daha. */
export async function fabCek(al: Al, bilinen = KONU, n = Date.now()): Promise<Fab | null> {
	let neden: unknown;
	const oku = (id: number): Promise<Fab | null> => al(konuUrl(id)).then(fabOku).catch((e: unknown) => { neden = e; return null; });
	const d = await oku(bilinen);
	if (d && fabSon(d) > n - 3 * GUN) return d;
	const y = await al(DUYURU_URL).then(konuBul).catch(() => 0), d2 = y && y !== bilinen ? await oku(y) : null;
	if (!d && !d2 && neden) throw hataya(neden);
	return d2 && (!d || fabSon(d2) >= fabSon(d)) ? d2 : d;
}
/** Şu an geçerli dönem, yoksa başlayacak olan, yoksa null. */
export const fabDonem = (f: Fab | null, n = Date.now()): Donem | null => f?.donem.find((d) => d.bas <= n && n < d.bit) ?? f?.donem.find((d) => d.bas > n) ?? null;
/** Günde bir. Süresi biten duyurunun yenisi çoğu kez iki saat içinde yazılır: o zaman bir kez, sonra on iki saatte bir. */
export function fabTaze(f: Fab | null, alindi: number, n = Date.now()): number {
	if (!f) return GUN;
	const b = fabSon(f), e = b + 2 * SAAT;
	return n < b ? GUN : b && n >= e && alindi < e ? 0 : GUN / 2;
}
