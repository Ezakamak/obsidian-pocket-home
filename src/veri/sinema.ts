/*
 * Sinema: Sinemalar.com sayfalarından film, seans ve salon okuma. Sayfalar düz HTML'dir, telefon ve bilgisayar biçimleri aynı işaretlemeyi kullanır.
 * Adresler numarayladır: ada göre kurulan adres yanlış olursa site sonsuz yönlendirmeye girer.
 * Tanınmayan sayfada null döner (hata sayılır); sitenin "seans yok" dediği sayfa boş listedir.
 */
import { duz, sade, varlik } from './html.ts';

const KOK = 'https://m.sinemalar.com/mobileweb/';
export const ADRES = {
	vizyon: KOK + 'playingMovies',
	yakinda: KOK + 'soon',
	film: (f: number): string => `${KOK}movieInfo/${f}`,
	seans: (f: number, b: number): string => `${KOK}movieSeances/${f}/${b}`,
	bugun: (b: number): string => `${KOK}theatres/${b}/today`,
	salonlar: (b: number): string => `${KOK}theatres/${b}`,
	salon: (s: number): string => `${KOK}theatre/${s}`,
	/** Fragman için: kaynakta yoksa YouTube araması. */
	ara: (ad: string): string => `https://www.youtube.com/results?search_query=${encodeURIComponent(ad + ' fragman')}`,
};

/** afis: boyutsuz adres, afis() ile tamamlanır. gun: YYYY-AA-GG vizyon günü ya da ''. sure: dakika, bilinmiyorsa 0. eski: yeniden gösterim, gun o zaman ilk vizyon günüdür. */
export interface Film { id: number; ad: string; asil: string; gun: string; sure: number; tur: string[]; puan: number; oy: number; afis: string; eski?: true }
export interface Bugun { id: number; ad: string; afis: string; salon: number; seans: number }
export interface Salon { id: number; ad: string; ilce: string; film: number; ilk: string }
/** s: [saat, bilet adresi ya da ''] */
export interface Grup { bicim: string; dil: string; s: [string, string][] }
export interface Seanslar { salon: Record<string, { ad: string; ilce: string; adres: string }>; gun: { g: string; l: { id: number; grup: Grup[] }[] }[] }
export interface SalonGunu { ad: string; adres: string; tel: string; gun: { g: string; l: { film: Film; grup: Grup[] }[] }[] }
export interface Kunye { id: number; ad: string; gun: string; sure: number; tur: string[]; puan: number; oy: number; afis: string; ozet: string; kesik: boolean; yonetmen: string[]; oyuncu: string[]; fragman: boolean }

/** Kaynağın bölgeleri: İstanbul iki yakadır, plaka numarası değildir. */
export const BOLGELER: [id: number, ad: string][] = '63 Adana,161 Adıyaman,65 Afyonkarahisar,218 Ağrı,66 Aksaray,67 Amasya,68 Ankara,69 Antalya,181 Ardahan,70 Artvin,71 Aydın,72 Balıkesir,73 Bartın,74 Batman,219 Bayburt,75 Bilecik,76 Bingöl,183 Bitlis,77 Bolu,78 Burdur,79 Bursa,80 Çanakkale,162 Çankırı,81 Çorum,82 Denizli,83 Diyarbakır,84 Düzce,85 Edirne,86 Elazığ,87 Erzincan,88 Erzurum,89 Eskişehir,90 Gaziantep,91 Giresun,184 Gümüşhane,217 Hakkari,92 Hatay,185 Iğdır,93 Isparta,165 İstanbul Anadolu,164 İstanbul Avrupa,95 İzmir,97 Kahramanmaraş,98 Karabük,99 Karaman,163 Kars,100 Kastamonu,101 Kayseri,102 Kıbrıs,186 Kilis,160 Kırıkkale,103 Kırklareli,104 Kırşehir,96 Kocaeli,105 Konya,106 Kütahya,107 Malatya,108 Manisa,179 Mardin,109 Mersin,110 Muğla,187 Muş,126 Nevşehir,111 Niğde,112 Ordu,167 Osmaniye,113 Rize,64 Sakarya,114 Samsun,116 Şanlıurfa,169 Siirt,159 Sinop,188 Şırnak,115 Sivas,117 Tekirdağ,118 Tokat,119 Trabzon,171 Tunceli,120 Uşak,121 Van,122 Yalova,123 Yozgat,124 Zonguldak'.split(',').map((x) => [parseInt(x, 10), x.slice(x.indexOf(' ') + 1)]);
/** İl adından bölgeler (İstanbul için iki tane). */
export const bolgeBul = (il: string): number[] => { const k = sade(il); return k ? BOLGELER.filter(([, ad]) => sade(ad) === k || sade(ad).startsWith(k + '-')).map(([id]) => id) : []; };
/** Bölgenin saat dilimi: Kıbrıs'ın kuzeyi yaz saati uygular. */
export const dilim = (bolge: number): string => (bolge === 102 ? 'Asia/Famagusta' : 'Europe/Istanbul');

const AY = 'ocak subat mart nisan mayis haziran temmuz agustos eylul ekim kasim aralik'.split(' ');
const kod = (y: number, a: number, g: number): string => { const d = new Date(Date.UTC(y, a - 1, g)); return y > 1890 && y < 2200 && d.getUTCMonth() === a - 1 && d.getUTCDate() === g ? d.toISOString().slice(0, 10) : ''; };
/** "04 Aralık 2026" ya da "04.12.2026" → 2026-12-04; değilse ''. */
export function gunOku(s: string): string {
	const a = /^\s*(\d{1,2})\s+(\p{L}+)\s+(\d{4})\s*$/u.exec(s), b = /^\s*(\d{1,2})\.(\d{1,2})\.(\d{4})\s*$/.exec(s);
	return a ? kod(+a[3]!, AY.indexOf(sade(a[2]!)) + 1, +a[1]!) : b ? kod(+b[3]!, +b[2]!, +b[1]!) : '';
}
/** "2 saat 17 dakika" → 137. */
export const sureOku = (s: string): number => { const h = /(\d+)\s*saat/.exec(s), d = /(\d+)\s*dakika/.exec(s), n = (h ? +h[1]! : 0) * 60 + (d ? +d[1]! : 0); return n > 0 && n < 1000 ? n : 0; };
const say = (s: string | undefined): number => { const n = parseInt((s ?? '').replace(/\./g, ''), 10); return Number.isFinite(n) && n >= 0 ? n : 0; };
const puanOku = (s: string | undefined): number => { const n = Number((s ?? '').trim().replace(',', '.')); return n > 0 && n <= 10 ? Math.round(n * 10) / 10 : 0; };
const metin = (s: string | undefined, en = 120): string => { const t = duz(s ?? '').replace(/\s+/g, ' '); return t.length > en ? t.slice(0, en - 1).trimEnd() + '…' : t; };
const filmNo = (s: string): number => +(/(?:\/film\/|movieInfo\/|\/seans\/|movieSeances\/)(\d{1,9})/.exec(s)?.[1] ?? 0);
const salonNo = (s: string): number => +(/(?:sinemasalonu\/|\/theatre\/)(\d{1,9})/.exec(s)?.[1] ?? 0);
/* Yalnız o filmin kendi afişi: son kartın ardından gelen yan sütundaki resim karışmasın. */
const afisOku = (s: string, id: number): string => new RegExp(`(https://cdn\\.sinemalar\\.com/images/movie/${id}/poster/[^"'\\s<>\\\\]+?)_\\d+x\\d+\\.jpg`).exec(s)?.[1] ?? '';
const BOY = { k: '225x336', o: '300x450', b: '450x672' };
export const afis = (kok: string, boy: keyof typeof BOY = 'o'): string => (kok ? `${kok}_${BOY[boy]}.jpg` : '');
const AYRAC = /<div class="card metadata-card">/;

/** Film kartı: vizyondakiler, yakındakiler ve salon sayfasında aynıdır. */
function kart(h: string): Film | null {
	const id = filmNo(h), b = /<h([23])>([\s\S]*?)<\/h\1>/.exec(h), ad = metin(b?.[2]);
	if (!id || !ad) return null;
	const son = h.slice(b!.index), sinir = son.search(/card-excerpt|class="seance"/), g = sinir > 0 ? son.slice(0, sinir) : son.slice(0, 5000);
	const oy = /class="value">\s*([\d.,]+)\s*<\/div>\s*<div>\s*\/10\s*\(([\d.]+) oy\)/.exec(g), vizyon = gunOku(metin(/Vizyon Tarihi:<\/b>([^<]*)/.exec(g)?.[1])), yeniden = /Yeniden Vizyona Gir/.test(g);
	/* "04.12.2026 • 2 saat 17 dakika • Türkiye • Komedi"; süre, ülke ya da tür eksik olabilir, tür ayrı satırda da gelebilir */
	const satir = [...g.matchAll(/<div class="card-info">\s*([^<]+?)\s*<\/div>/g)].map((m) => varlik(m[1]!)), p = (satir[0] ?? '').split('•').map((x) => x.trim()), tarih = gunOku(p[0] ?? '');
	const tur = (satir[1] ?? (p.length > 2 && !/saat|dakika/.test(p.at(-1)!) ? p.at(-1)! : '')).split(',').map((x) => metin(x, 24)).filter((x) => /^\p{L}[\p{L}\s\-/]*$/u.test(x)).slice(0, 4);
	const f: Film = { id, ad, asil: metin(/<div class="card-info dark">([^<]*)/.exec(g)?.[1]), gun: yeniden ? tarih : vizyon || tarih, sure: sureOku(satir[0] ?? ''), tur, puan: puanOku(oy?.[1]), oy: say(oy?.[2]), afis: afisOku(h, id) };
	if (sade(f.asil) === sade(ad)) f.asil = '';
	if (yeniden) f.eski = true;
	return f;
}
const tekil = <T extends { id: number }>(l: T[]): T[] => { const g = new Set<number>(); return l.filter((x) => !g.has(x.id) && g.add(x.id)); };
/** Vizyondaki filmler, sitenin sırasıyla. */
export function vizyonOku(h: string): Film[] | null {
	const i = h.indexOf('id="results"');
	const l = i < 0 ? [] : tekil(h.slice(i).split('<aside')[0]!.split(AYRAC).slice(1).map(kart).filter((x): x is Film => x !== null));
	return l.length ? l : null;
}
/** Yakındakiler: tarih kartta değil bölüm başlığındadır. Yalnız önümüzdeki haftalar alınır; sayfa iki yıl ileriye gider. */
export function yakindaOku(h: string, bugun: string, hafta = 8): Film[] | null {
	const i = h.indexOf('<div id="theatres-results"');
	if (i < 0) return null;
	const s = h.indexOf('<div id="platforms-results"', i), son = new Date(Date.parse(bugun + 'T00:00:00Z') + hafta * 6048e5).toISOString().slice(0, 10), l: Film[] = [];
	let tarihli = 0;
	for (const b of h.slice(i, s < 0 ? undefined : s).split('<div class="section-title">').slice(1)) {
		const gun = gunOku(metin(/<h2>([\s\S]*?)<\/h2>/.exec(b)?.[1]));
		if (!gun) continue;
		tarihli++;
		if (gun < bugun || gun > son) continue;
		for (const k of b.split(AYRAC).slice(1)) { const f = kart(k); if (f) { delete f.eski; l.push({ ...f, gun }); } }
	}
	return tarihli ? tekil(l).slice(0, 150) : null;
}
/* Sayfada süzgeç için hep duran "eşleşen bir seans bulunmamaktadır" yazısı bununla karışmamalı. */
const BOS = /gösterimde olan seansı bulunmuyor|seans bilgisi bulunmuyor/i;
/** Bir şehirde bugün oynayan filmler, en çok salondan aza. */
export function bugunOku(h: string): Bugun[] | null {
	const l = tekil(h.split(/<article class="today-movie-item"/).slice(1).map((k) => { const id = filmNo(k), oku = (a: string): number => say(new RegExp(`data-${a}="(\\d+)"`).exec(k)?.[1]); return { id, ad: metin(/<h3>([\s\S]*?)<\/h3>/.exec(k)?.[1]), afis: afisOku(k, id), salon: oku('salon'), seans: oku('seans') }; }).filter((x) => x.id && x.ad));
	return l.length || /id="today-movies-list"[^>]*>\s*<\/div>/.test(h) || BOS.test(h) ? l : null;
}
/** Bir şehrin salonları; ilçesi bilinmeyen '' olur. */
export function salonlarOku(h: string): Salon[] | null {
	const l = tekil(h.split(/<div class="city-cinema-item"/).slice(1).map((k) => {
		const ilce = metin(varlik(/data-town="([^"]*)"/.exec(k)?.[1] ?? ''), 40);
		return { id: salonNo(k), ad: metin(/<h3>([\s\S]*?)<\/h3>/.exec(k)?.[1], 80), ilce: /^diğer$/i.test(ilce) ? '' : ilce, film: say(/Bugün (\d+) film/.exec(k)?.[1]), ilk: /İlk Seans (\d{2}:\d{2})/.exec(k)?.[1] ?? '' };
	}).filter((x) => x.id && x.ad));
	return l.length || /id="city-cinemas-list"[^>]*>\s*<\/div>/.test(h) ? l : null;
}
const SAAT = /^([01]?\d|2[0-3])[:.]([0-5]\d)$/;
function gruplar(k: string): Grup[] {
	return k.split(/<div class="seance"/).slice(1).map((x) => {
		const oz = (a: string): string => metin(varlik(new RegExp(`data-${a}="([^"]*)"`).exec(x.slice(0, 400))?.[1] ?? ''), 24), yazi = metin(/<div class="mb-8">([\s\S]*?)<\/div>/.exec(x)?.[1], 60).split(' - ');
		/* film sayfasında nitelik, salon sayfasında yalnız "2D - Altyazılı" yazısı vardır */
		const ekran = oz('screen-type') || (yazi.length > 2 ? yazi[1]! : ''), boyut = oz('dimension') || (yazi.length > 1 ? yazi[0]! : ''), dil = oz('language') || (yazi.length > 1 ? yazi.at(-1)! : '');
		const s: [string, string][] = [];
		for (const m of x.matchAll(/<div class="chip">\s*([\d:.]+)\s*<\/div>|<a\s([^>]*)>\s*<span>\s*([\d:.]+)\s*<\/span>/g)) {
			const t = SAAT.exec(m[1] ?? m[3] ?? ''), u = varlik(/href="(https:\/\/[^"]+)"/.exec(m[2] ?? '')?.[1] ?? '');
			if (t) s.push([t[1]!.padStart(2, '0') + ':' + t[2], u.length < 600 ? u : '']);
		}
		return { bicim: [boyut, /^standar/i.test(ekran) ? '' : ekran].filter((v, i, l) => v && l.indexOf(v) === i).join(' '), dil, s };
	}).filter((g) => g.s.length);
}
/** Gece yarısından sonraki seans (00:15) önceki günün programındadır. */
export const gece = (s: string): boolean => s < '05:00';
const gunler = (h: string): [string, string][] => h.split(/<div class="seance-day/).slice(1).map((d): [string, string] => [/data-day="(\d{4}-\d{2}-\d{2})"/.exec(d.slice(0, 200))?.[1] ?? '', d]).filter((d) => d[0]);
const YOL = /^(?:avm|no|kat|cad(?:de(?:si)?)?|sok(?:ak|ağı)?|mah(?:alle(?:si)?)?|bulvar[ıi]|merkezi|park[ıi]?|plaza|center|yolu|sitesi|karşısı|üstü|yanı|altı)$/i;
/** Adresin sonundaki ilçe: "… Örnekilçe/Örnekil", "… Örnekilçe – ÖRNEKİL", "… Örnekilçe, Örnekil". Emin değilse ''. */
export function ilceBul(adres: string, il: string): string {
	const p = adres.match(/[\p{L}\d]+/gu) ?? [], son = sade(p.at(-1) ?? ''), t = p.at(-2) ?? '';
	return son.length > 2 && sade(il).startsWith(son) && t.length > 2 && /^\p{L}+$/u.test(t) && !YOL.test(t) ? t.charAt(0).toLocaleUpperCase('tr') + t.slice(1).toLocaleLowerCase('tr') : '';
}
/** Bir filmin bir şehirdeki seansları, gün gün. il: adresten ilçeyi ayırmak için. */
export function seansOku(h: string, il = ''): Seanslar | null {
	const r: Seanslar = { salon: {}, gun: [] }, g = gunler(h);
	for (const [gun, d] of g) {
		const l: { id: number; grup: Grup[] }[] = [];
		for (const k of d.split(AYRAC).slice(1)) {
			const id = salonNo(k), ad = metin(/<h3>([\s\S]*?)<\/h3>/.exec(k)?.[1], 80), grup = gruplar(k);
			if (!id || !ad || !grup.length) continue;
			const adres = metin(/<div class="card-info dark">([^<]*)<\/div>/.exec(k)?.[1], 160);
			r.salon[id] = { ad, adres, ilce: ilceBul(adres, il) };
			l.push({ id, grup });
		}
		if (l.length) r.gun.push({ g: gun, l });
	}
	return r.gun.length || BOS.test(h) ? r : null;
}
/** Bir salonun kendi sayfası. */
export function salonOku(h: string): SalonGunu | null {
	const ad = metin(/<h1>([\s\S]*?)<\/h1>/.exec(h)?.[1], 90).replace(/ Sinema Salonu$/, ''), t = /href="tel:([^"]+)"/.exec(h.slice(Math.max(0, h.indexOf('<h1>'))))?.[1] ?? '';
	if (!ad) return null;
	const gun = gunler(h).map(([g, d]) => ({ g, l: d.split(AYRAC).slice(1).flatMap((k) => { const film = kart(k), grup = gruplar(k); return film && grup.length ? [{ film: { ...film, eski: undefined }, grup }] : []; }) })).filter((x) => x.l.length);
	if (!gun.length && !BOS.test(h)) return null;
	return { ad, adres: metin(/<b>Adres:<\/b>([^<]*)/.exec(h)?.[1], 160), tel: /^[\d\s()+-]{7,24}$/.test(t) ? t : '', gun };
}
/** Uzun özetten ilk cümleler; sığmazsa kelimede keser. */
export function kisalt(s: string, en = 300): { t: string; kesik: boolean } {
	const m = s.replace(/''+/g, '"').replace(/\s+/g, ' ').trim();
	if (m.length <= en) return { t: m, kesik: false };
	const b = m.slice(0, en), c = Math.max(...['. ', '! ', '? '].map((x) => b.lastIndexOf(x)));
	return c > en * 0.35 ? { t: b.slice(0, c + 1), kesik: true } : { t: b.slice(0, b.lastIndexOf(' ')) + '…', kesik: true };
}
const adlar = (v: unknown): string[] => (Array.isArray(v) ? v : v ? [v] : []).map((x) => metin(typeof x === 'string' ? x : String((x as { name?: unknown })?.name ?? ''), 60)).filter(Boolean);
/** Film sayfası: içindeki yapılandırılmış veri (JSON-LD, Movie). */
export function kunyeOku(h: string, id: number): Kunye | null {
	for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
		let j: Record<string, unknown>;
		try { j = JSON.parse(m[1]!) as Record<string, unknown>; } catch { continue; }
		if (j?.['@type'] !== 'Movie' || typeof j.name !== 'string' || !j.name.trim()) continue;
		const p = (j.aggregateRating ?? {}) as Record<string, unknown>, s = /^PT(?:(\d+)H)?(?:(\d+)M)?/.exec(String(j.duration ?? '')), o = kisalt(duz(typeof j.description === 'string' ? j.description : '')), g = /^\d{4}-\d{2}-\d{2}/.exec(String(j.datePublished ?? ''))?.[0] ?? '', dk = s ? +(s[1] ?? 0) * 60 + +(s[2] ?? 0) : 0;
		return { id, ad: metin(j.name), gun: g, sure: dk < 1000 ? dk : 0, tur: adlar(j.genre).slice(0, 4), puan: puanOku(String(p.ratingValue ?? '')), oy: say(String(p.ratingCount ?? '')), afis: afisOku(String(j.image ?? ''), id), ozet: o.t, kesik: o.kesik, yonetmen: adlar(j.director).slice(0, 3), oyuncu: adlar(j.actor).slice(0, 8), fragman: !!j.trailer };
	}
	return null;
}

/* Kültür ve Turizm Bakanlığı film sınıflandırması: yaş işareti, içerik uyarısı, süre ve YouTube fragmanı. Anahtarsızdır ama belgesizdir ve her filmi içermez. */
const KT = 'https://filmsiniflandirmapanel.ktb.gov.tr/filmsiniflandirmawebapi/api/';
export const KTB = { ara: KT + 'home/search', film: (u: string): string => `${KT}detail/index/${encodeURIComponent(u)}` };
export interface Sinif { yas: string[]; uyari: string[]; sure: number; video: string }
const nesne = (m: string): Record<string, unknown> => { try { const j = JSON.parse(m) as unknown; return j && typeof j === 'object' ? (j as Record<string, unknown>) : {}; } catch { return {}; } };
/** Arama sonucundan adı birebir aynı filmlerin sayfaları; "Finnick 2" aranırken "Finnick" kabul edilmez. Yanıt tanınmazsa null. */
export function ktbSec(m: string, adlar: string[]): string[] | null {
	const l = (nesne(m).data as { list?: unknown } | undefined)?.list, a = new Set(adlar.flatMap((x) => [x, ...x.split(' / ')]).map(sade).filter(Boolean));
	return Array.isArray(l) ? (l as Record<string, unknown>[]).filter((x) => x?.categoryName === 'Film' && typeof x.url === 'string' && x.url && a.has(sade(String(x.name ?? '')))).map((x) => x.url as string) : null;
}
/** Sınıflandırma kaydı. Aynı adlı başka film olmasın diye yönetmen, o bilinmiyorsa vizyon yılı karşılaştırılır. */
export function ktbOku(m: string, f: { yonetmen: string[]; gun: string }): Sinif | null {
	const d = (nesne(m).data as { applicationDetail?: Record<string, unknown> } | undefined)?.applicationDetail;
	if (!d || !Array.isArray(d.classifications)) return null;
	const parca = (l: string[]): Set<string> => new Set(l.flatMap((x) => sade(x).split('-')).filter((x) => x.length > 2)), a = parca(f.yonetmen), b = parca(adlar(d.directorName)), yil = +gunOku(String(d.visionDate ?? '')).slice(0, 4);
	if (a.size && b.size ? ![...a].some((x) => b.has(x)) : !(yil && Math.abs(yil - +f.gun.slice(0, 4)) <= 1)) return null;
	const s = adlar(d.classifications), yas = s.filter((x) => /^(?:\d{1,2}[+A]|Genel İzleyici.*)$/.test(x)), v = (Array.isArray(d.detailVideoObjects) ? (d.detailVideoObjects as Record<string, unknown>[]) : []).filter((x) => /^[\w-]{11}$/.test(String(x?.videoId ?? ''))), dk = parseInt(String(d.footage ?? ''), 10);
	return { yas, uyari: s.filter((x) => !yas.includes(x)).slice(0, 4), sure: dk >= 30 && dk < 400 ? dk : 0, video: String((v.find((x) => /fragman|trailer/i.test(String(x.name ?? ''))) ?? v[0])?.videoId ?? '') };
}
/** Kaynak, süresi girilmemiş filmlere aynı sayıyı basıyor: üç filmde birden görünen süre güvenilmezdir. */
export const dolgu = (sure: number, l: Iterable<{ sure: number }>): boolean => { let n = 0; for (const f of l) if (f.sure === sure) n++; return n > 2; };

/** Yerin saatiyle verilen gün ve saat → an. */
export function an(gun: string, saat: string, tz: string): number {
	const t = Date.parse(`${gun}T${saat}:00Z`) + (gece(saat) ? 864e5 : 0), fark = (x: number): number => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date(x)).map((q) => [q.type, +q.value])); return Date.UTC(p.year!, p.month! - 1, p.day, p.hour, p.minute) - Math.floor(x / 6e4) * 6e4; };
	/* iki adım: saat değişim gününde ilk tahmin bir saat şaşabilir */
	return t - fark(t - fark(t));
}
/** Verilen andan sonraki ilk seans. */
export function siradaki(l: Grup[], gun: string, tz: string, simdi: number): { t: number; s: string } | null { let r: { t: number; s: string } | null = null; for (const g of l) for (const [s] of g.s) { const t = an(gun, s, tz); if (t > simdi && (!r || t < r.t)) r = { t, s }; } return r; }
/** Az oyla çıkan puan yanıltır (tek oyla 10,0 olur): en az on oy. */
export const puanVar = (f: { puan: number; oy: number }): boolean => f.puan > 0 && f.oy >= 10;
/** Vizyona son yedi günde girdi. */
export const yeni = (gun: string, bugun: string): boolean => { const f = (Date.parse(bugun) - Date.parse(gun)) / 864e5; return f >= 0 && f < 7; };
