/*
 * Ücretsiz oyunlar (Epic Games Store) ve Fab'ın süreli ücretsiz içerikleri.
 * Oyunlar: mağazanın freeGamesPromotions ucu (belgesiz). Fab: fab.com otomatik okumayı yasakladığı için Epic'in kendi forum duyurusu.
 * Normal fiyat gelmezse: GamerPower (yalnız fiyat, kaynağı ekranda bağlantıyla gösterilir).
 */
import { duz, varlik } from './html.ts';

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
const js = (m: string): any => { try { return JSON.parse(m); } catch { return undefined; } };
const dizi = (x: unknown): any[] => (Array.isArray(x) ? x : []);
const yaz = (x: unknown, n = 200): string => (typeof x === 'string' ? varlik(x).replace(/\s+/g, ' ').trim().slice(0, n) : '');
const zaman = (x: unknown): number => { const t = typeof x === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(x) ? Date.parse(x) : NaN; return Number.isFinite(t) ? t : 0; };

/* ---- Epic Games Store ---- */
export const epicUrl = (dil: 'tr' | 'en-US', ulke: string): string => `https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=${dil}&country=${ulke}&allowCountries=${ulke}`;
export const magaza = (yol: string, dil: string): string => `https://store.epicgames.com/${yol || 'free-games'}?lang=${dil}`;
const SLUG = /^[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)*$/i;
/** urlSlug kullanılmaz: tatil hediyelerinde "holidaysale-mysterygame…" gibi açılmayan bir addır. catalogNs en sondadır, ek içerikte ana oyunu gösterir. */
export function yol(e: any): string {
	const l = [...dizi(e?.offerMappings).map((m) => m?.pageSlug), e?.productSlug, ...dizi(e?.catalogNs?.mappings).filter((m) => m?.pageType === 'productHome').map((m) => m?.pageSlug)];
	const s = l.map((x) => (typeof x === 'string' ? x.replace(/\/home$/, '') : '')).find((x) => SLUG.test(x));
	return s ? `${e.offerType === 'BUNDLE' || dizi(e.categories).some((k) => k?.path === 'bundles') ? 'bundles' : 'p'}/${s}` : '';
}
const resim = (e: any, tur: string[]): string => { for (const t of tur) { const u = dizi(e?.keyImages).find((k) => k?.type === t && /^https:\/\/[a-z0-9-]+\.epicgames\.com\/[^\s"'<>?]+$/i.test(k?.url))?.url; if (u) return u; } return ''; };
/** Kaynak resim 300-700 KB'tır; resim sunucusu istenen genişliğe indirir. */
export const kucuk = (u: string, w: number): string => (u ? `${u}?quality=medium&resize=1&w=${w}` : '');
const ayni = (a: string, b: string): boolean => { const s = (x: string): string => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''); return s(a) === s(b); };

/** Süresi geçmemiş ücretsiz oyunlar, başlangıcına göre sıralı. null: yanıt güvenilir değil. */
export function epicOku(metin: string, simdi = Date.now()): Oyun[] | null {
	/* geçerli yanıtta da errors[] olabilir; ölçü listenin gelmiş olmasıdır */
	const el = js(metin)?.data?.Catalog?.searchStore?.elements;
	if (!Array.isArray(el)) return null;
	const l: Oyun[] = [];
	for (const e of el) {
		const ad = yaz(e?.title), p = e?.price?.totalPrice, p10 = p?.currencyInfo?.decimals, gorulen = new Set<string>();
		if (!ad) continue;
		/* discountPercentage ödenecek yüzdedir: yalnız 0 ücretsizdir. Aynı teklif iki listede ve birkaç kez gelebilir. */
		for (const o of [...dizi(e.promotions?.promotionalOffers), ...dizi(e.promotions?.upcomingPromotionalOffers)].flatMap((q) => dizi(q?.promotionalOffers))) {
			const bas = zaman(o?.startDate), bit = zaman(o?.endDate), k = `${bas}-${bit}`;
			if (o?.discountSetting?.discountPercentage !== 0 || !bas || bit <= bas || bit <= simdi || gorulen.has(k)) continue;
			gorulen.add(k);
			const surpriz = /^mystery\s+game/i.test(ad), aciklama = yaz(e.description, 400), satici = yaz(e.seller?.name, 60), y = yol(e);
			l.push({
				id: String(e.id ?? ad).slice(0, 60) + (gorulen.size > 1 ? '-' + gorulen.size : ''), ad, bas, bit, surpriz,
				aciklama: surpriz || aciklama.length < 24 || ayni(aciklama, ad) ? '' : aciklama,
				yapimci: surpriz || /^epic\b/i.test(satici) ? '' : satici,
				fiyat: !surpriz && Number.isInteger(p?.originalPrice) && p.originalPrice > 0 && /^[A-Z]{3}$/.test(p.currencyCode) ? p.originalPrice / 10 ** (Number.isInteger(p10) && p10 >= 0 && p10 < 5 ? p10 : 2) : 0, para: yaz(p?.currencyCode, 3),
				yol: surpriz ? '' : y, tur: /^(DLC|ADD_?ON)$/i.test(e.offerType) ? 'ek' : y.startsWith('bundles/') ? 'paket' : '',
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
	if (!Array.isArray(d) || (d.length && typeof d[0]?.title !== 'string')) return null;
	const s: Record<string, number> = {};
	for (const ad of adlar) {
		const f = d.filter((g) => typeof g?.title === 'string' && !/\(mobile\)/i.test(g.title) && anahtar(g.title) === anahtar(ad)).map((g) => /^\$(\d{1,4}\.\d\d)$/.exec(g.worth)?.[1]).find(Boolean);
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
	const d = js(metin), g = d?.post_stream?.posts;
	if (!Array.isArray(g) || !Number.isInteger(d.id)) return null;
	/* konu cevaplara açıksa yalnız konuyu açanın ve Epic çalışanlarının yazdıkları duyurudur */
	const p = g.filter((x) => typeof x?.cooked === 'string' && (d.closed === true || x.staff === true || x.user_id === d.user_id) && /fab\.com\/(?:[a-z-]{2,6}\/)?listings\//.test(x.cooked)).sort((a, b) => b.post_number - a.post_number).slice(0, 2);
	return { konu: d.id, donem: p.flatMap((x) => { const s = fabSure(x.cooked, zaman(x.created_at)), l = s ? fabOgeler(x.cooked) : []; return s && l.length ? [{ bas: s[0], bit: s[1], l }] : []; }) };
}
/** Konu değişirse duyurular bölümünde sabitlenmiş yenisi bulunur. */
export function konuBul(metin: string): number {
	const t = js(metin)?.topic_list?.topics;
	return Math.max(0, ...dizi(t).filter((k) => Number.isInteger(k?.id) && k.id >= KONU && /limited[- ]time free/i.test(yaz(k.title))).map((k) => k.id));
}
const fabSon = (f: Fab): number => Math.max(0, ...f.donem.map((d) => d.bit));
/** Günde bir okuma; duyuru üç günden eskiyse konunun yenisi açılmış mı diye bir istek daha. */
export async function fabCek(al: Al, bilinen = KONU, n = Date.now()): Promise<Fab | null> {
	let neden: unknown;
	const oku = (id: number): Promise<Fab | null> => al(konuUrl(id)).then(fabOku).catch((e: unknown) => { neden = e; return null; });
	const d = await oku(bilinen);
	if (d && fabSon(d) > n - 3 * GUN) return d;
	const y = await al(DUYURU_URL).then(konuBul).catch(() => 0), d2 = y && y !== bilinen ? await oku(y) : null;
	if (!d && !d2 && neden) throw neden;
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
