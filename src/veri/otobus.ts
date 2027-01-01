/* Otobüs: bir durağa yaklaşan araçlar. Canlı araç ile planlanan saat ayrı tutulur. Obsidian'a bağlı değildir.
 * Ankara: EGO'nun uygulama servisi, belgesiz. Hat başına bir istek.
 * İzmir: belediyenin açık veri servisi (CC BY 4.0), https://acikveriwapi.izmir.bel.tr/docs/#eshot . Durağın bütün hatları tek yanıttadır.
 * İstanbul: İETT'nin kendi durak sayfasını besleyen adresler, belgesiz. Durağın bütün hatları tek yanıttadır. */
import { alan, dizi, jsonOku as js } from './json.ts';
import { baslik as buyuk, duz } from './html.ts';

export type Sehir = 'ankara' | 'izmir' | 'istanbul';
export const SEHIRLER: readonly Sehir[] = ['ankara', 'izmir', 'istanbul'];
/** varis: tahmini varış anı (ms). durak: kaç durak uzakta, bilinmiyorsa null. */
export interface Arac { plaka: string; varis: number; durak: number | null }
/** tarife: canlı olmayan, planlanan saat ("07:05"); yoksa boş. */
export interface Pano { ad: string; araclar: Arac[]; tarife: string }
export interface Hat { kod: string; ad: string }
/** yer: aynı adlı durakları ayırmaya yarayan ilçe; yon: durağın baktığı yön. Kaynak vermiyorsa boş. */
export interface Durak { ad: string; yer: string; yon: string; hatlar: Hat[] }
/** null: durak yok. 'hata': yanıt anlaşılamadı. */
export type DurakYeri = Omit<Durak, 'hatlar'> | null | 'hata';

const DK = 60000, EN_UZAK = 6 * 60 * DK, BAYAT = 10 * DK;
const say = (v: unknown): number | null => { const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v.replace(',', '.')) : NaN; return Number.isFinite(n) ? n : null; };
const yaz = (v: unknown): string => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s+/g, ' ').trim() : '');
const saat = (s: string): string => { const m = /(?:^|\D)([01]?\d|2[0-3]):([0-5]\d)(?!\d)/.exec(s); return m ? m[1]!.padStart(2, '0') + ':' + m[2] : ''; };
/** "ÜSKÜDAR  CAMİİ ÖNÜ" → "Üsküdar Camii Önü"; adın içindeki hat numarası büyük kalır: "Peron (40B)". */
const baslik = (v: unknown): string => buyuk(yaz(v)).replace(/(^|[^\p{L}\d])(\d+\p{L}{1,2}|\p{L}{1,2}\d+\p{L}?)(?![\p{L}\d])/gu, (_, a: string, b: string) => a + b.toLocaleUpperCase('tr'));

/* ---- Ankara: EGO ---- */
const EGO = 'https://egocptsrvand.ego.gov.tr/';
export const hatUrl = (hat: string, durak: string): string => `${EGO}mblSrv14/service.asp?FNC=Otobus&VER=3.1.0&LAN=tr&HAT=${encodeURIComponent(hat)}&DURAK=${encodeURIComponent(durak)}`;
export const durakUrl = (durak: string): string => `${EGO}hibrit/action.asp?FNC=Durak&KOD=${encodeURIComponent(durak)}`;
export const hatlarUrl = (durak: string): string => `${EGO}hibrit/action.asp?FNC=DuraktanGecenHatlar&KOD=${encodeURIComponent(durak)}`;
const tablo = (metin: string): unknown[] | null => { const d = js(metin), t = alan(d, 'table'); return Array.isArray(t) && !(t.length === 0 && yaz(alan(d, 'status')).toUpperCase() === 'FALSE') ? t : null; };
export function panoOku(metin: string, simdi: number): Pano | null {
	const t = tablo(metin);
	if (!t) return null;
	const o: Pano = { ad: '', araclar: [], tarife: '' };
	for (const r of t) {
		const no = yaz(alan(r, 'arac_no')), id = yaz(alan(r, 'plaka_no')) || (no === '-' ? '' : no), s = say(alan(r, 'saniye')), a = say(alan(r, 'durak_sira_no')), b = say(alan(r, 'secili_durak_sira_no')), uzak = a !== null && b !== null ? b - a : null;
		o.ad ||= baslik(alan(r, 'hat_ad'));
		if (!id) o.tarife ||= saat(yaz(alan(r, 'sure')));
		else if (s !== null && s >= 0 && s * 1000 < EN_UZAK && yaz(alan(r, 'durum')) !== 'gecti' && !(uzak !== null && uzak < 0)) o.araclar.push({ plaka: id, varis: simdi + s * 1000, durak: uzak });
	}
	o.araclar.sort((x, y) => x.varis - y.varis);
	return o;
}
/** Boş: durak yok. null: yanıt anlaşılamadı. */
export const durakAdi = (metin: string): string | null => { const t = tablo(metin); return t ? baslik(alan(t[0], 'ad')) : null; };
const egoDurak = (metin: string): DurakYeri => { const ad = durakAdi(metin); return ad === null ? 'hata' : ad ? { ad, yer: '', yon: '' } : null; };
/** Raylı sistem ve banliyö hatları listelenmez: servis onlar için varış vermez. */
export const hatlar = (metin: string): Hat[] | null => tablo(metin)?.filter((r) => yaz(alan(r, 'kod')) && !/METRO|ANKARAY|BANL/.test(yaz(alan(r, 'tur')))).map((r) => ({ kod: yaz(alan(r, 'kod')), ad: baslik(alan(r, 'ad')) })) ?? null;

/* ---- Bir yanıtta bütün hatlar: İzmir ve İstanbul ---- */
/** Hat numarası → o hattın panosu. Yaklaşan aracı olmayan hat burada yoktur. */
export type Panolar = Map<string, Pano>;
const pano = (m: Panolar, kod: string, ad: string): Pano => { let p = m.get(kod); if (!p) { p = { ad: '', araclar: [], tarife: '' }; m.set(kod, p); } p.ad ||= ad; return p; };
const sirala = (m: Panolar): Panolar => { for (const p of m.values()) p.araclar.sort((a, b) => a.varis - b.varis); return m; };
/** Her hat bir kez, numara sırasıyla: 7, 14M, 121A. */
const tekil = (l: Hat[]): Hat[] => l.filter((h, i) => h.kod && l.findIndex((x) => x.kod === h.kod) === i).sort((a, b) => a.kod.localeCompare(b.kod, 'tr', { numeric: true }));

/* ---- İzmir: ESHOT, açık veri ---- */
const IZMIR = 'https://acikveriwapi.izmir.bel.tr/AcikVeriEshot/';
/** Sunucu numarayı tam sayı ister; baştaki sıfırlar sorguyu bozar. */
const sayi = (durak: string): string => encodeURIComponent(durak.replace(/^0+(?=\d)/, ''));
export const izmirUrl = (durak: string): string => `${IZMIR}Araclar/DuragaYaklasanOtobusler?durakKodu=${sayi(durak)}`;
/* süzgeçsiz liste 5 MB'tır */
export const izmirDurakUrl = (durak: string): string => `${IZMIR}Duraklar/DuraklariGetir?$filter=DurakKodu%20eq%20${sayi(durak)}&$select=DurakKodu,DurakAdi,IlceAdi`;
export const izmirHatlarUrl = (durak: string): string => `${IZMIR}Hatlar/DuraktanGecenHatlar?durakKodu=${sayi(durak)}`;
/** Süzgeçli yanıt {"value":[…]}, süzgeçsizi {"Kod":0,"Data":[…]} biçimindedir. */
const izmirListe = (metin: string): unknown[] | null => { const d = js(metin), v = alan(d, 'value'), l = Array.isArray(v) ? v : (say(alan(d, 'Kod')) ?? 0) === 0 ? alan(d, 'Data') : null; return Array.isArray(l) ? l : null; };
/** Konumun saati; bölgesi yazmıyorsa Türkiye saatidir. Okunamazsa null. */
const konumAni = (s: string): number | null => { const t = Date.parse(s && !/(?:Z|[+-]\d\d:?\d\d)$/i.test(s) ? s + '+03:00' : s); return Number.isFinite(t) ? t : null; };
/** Süre, aracın konumunun alındığı andan sayılır (sunucu yanıtı bir dakika saklar; aracın ardışık iki konumu aynı varış anını verir).
 * Konumu 10 dakikadan eski olan, durağı geçmiş olan ya da hesaplanan varışı 2 dakikadan çok geçmiş olan araç alınmaz.
 * Hat adı iki yönde de aynıdır, seferin yönünü başlangıç ve bitiş söyler. */
export function izmirOku(metin: string, simdi: number): Panolar | null {
	const d = js(metin), l = alan(d, 'Data', 'data');
	if (!Array.isArray(l) || (say(alan(d, 'Kod')) ?? 0) !== 0 || (say(alan(d, 'Data', 'error', 'code')) ?? 0) !== 0) return null;
	const o: Panolar = new Map();
	for (const r of l) {
		const kod = yaz(alan(r, 'lineCode')), s = say(alan(r, 'durationToTarget')), a = say(alan(r, 'stationOrder')), b = say(alan(r, 'targetStationOrder')), uzak = a !== null && b !== null ? b - a : null, t = Math.min(simdi, konumAni(yaz(alan(r, 'gpsTime'))) ?? simdi);
		if (!kod || s === null || s < 0 || s * 1000 >= EN_UZAK || (uzak !== null && uzak < 0) || simdi - t > BAYAT || t + s * 1000 < simdi - 2 * DK) continue;
		const yol = [alan(r, 'starting'), alan(r, 'ending')].map(baslik);
		pano(o, kod, yol.every(Boolean) ? yol.join(' - ') : baslik(alan(r, 'lineName'))).araclar.push({ plaka: yaz(alan(r, 'plate')), varis: Math.max(simdi, t + s * 1000), durak: uzak });
	}
	return sirala(o);
}
export const izmirDurak = (metin: string, durak: string): DurakYeri => { const l = izmirListe(metin); if (!l) return 'hata'; const r = l.find((x) => say(alan(x, 'DurakKodu')) === Number(durak)), ad = baslik(alan(r, 'DurakAdi')); return ad ? { ad, yer: baslik(alan(r, 'IlceAdi')), yon: '' } : null; };
export const izmirHatlar = (metin: string): Hat[] | null => { const l = izmirListe(metin); return l && tekil(l.map((r) => ({ kod: yaz(alan(r, 'HatNo')), ad: baslik(alan(r, 'Adi')) }))); };

/* ---- İstanbul: İETT ---- */
const IETT = 'https://iett.istanbul/tr/';
export const istanbulUrl = (durak: string): string => `${IETT}RouteStation/GetStationInfo?dcode=${encodeURIComponent(durak)}&langid=1`;
export const istanbulDurakUrl = (durak: string): string => `${IETT}RouteStation/GetSearchItems?key=${encodeURIComponent(durak)}&langid=1`;
export const istanbulHatlarUrl = (durak: string): string => `${IETT}RouteStationAgent/GetRouteByStation?dcode=${encodeURIComponent(durak)}&langid=1`;
/** Satırlar: <div class="line-item"> … <span>14M</span><p>KADIKÖY - YENİ CAMİİ <b>(12:15) 1 dk</b></p>. Son: adın ardındaki kalın yazı. */
const satirlar = (h: string): { kod: string; ad: string; son: string }[] => h.split(/<div\b[^>]*\bclass="line-item[^>]*>/i).slice(1).flatMap((b) => {
	const kod = duz(/<span\b[^>]*>([\s\S]*?)<\/span>/i.exec(b)?.[1] ?? ''), m = /<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(b), p = m?.[1] ?? '', i = p.search(/<b\b/i);
	return kod && m ? [{ kod, ad: baslik(duz(i < 0 ? p : p.slice(0, i))), son: i < 0 ? '' : duz(p.slice(i)) }] : [];
});
/** Dakika tamdır, saniye yoktur. Sayfanın açıklaması: "B işaretli saatler henüz sefere başlamamış veya sinyal sorunlu olan araçları ifade eder"; bunlar canlı sayılmaz, saati planlanan saat olarak kalır. */
export function istanbulOku(metin: string, simdi: number): Panolar | null {
	/* hata sayfası tam bir sayfadır, yanıt yalnız bir parçadır */
	if (/<html\b|<!doctype/i.test(metin) || !/class=["']line-list["']/i.test(metin)) return null;
	const l = satirlar(metin), o: Panolar = new Map();
	if (!l.length && /live-data-unavailable/.test(metin)) return null;
	for (const { kod, ad, son } of l) {
		const dk = /(\d{1,3})\s*(?:dk|dak)/i.exec(son), p = pano(o, kod, ad);
		if (/(?:^|[^\p{L}])B(?![\p{L}])/u.test(son)) p.tarife ||= saat(son);
		else if (dk && Number(dk[1]) * DK < EN_UZAK) p.araclar.push({ plaka: '', varis: simdi + Number(dk[1]) * DK, durak: null });
	}
	return sirala(o);
}
/** Aramada durağın adı "AD - İlçe - ÖBÜR DURAK Yönü" biçimindedir. Numaranın kendisi tutmayan sonuçlar alınmaz. */
export function istanbulDurak(metin: string, durak: string): DurakYeri {
	const l = alan(js(metin), 'list');
	if (!Array.isArray(l)) return 'hata';
	const ham = duz(yaz(alan(dizi(l).find((x) => say(alan(x, 'Stationcode')) === Number(durak)), 'Name')));
	if (!ham) return null;
	const m = /^(.+?) - ([^-]+) - (.+?)\s+Yönü$/iu.exec(ham);
	return m ? { ad: baslik(m[1]), yer: baslik(m[2]), yon: baslik(m[3]) } : { ad: baslik(ham), yer: '', yon: '' };
}
export const istanbulHatlar = (metin: string): Hat[] | null => { const h = alan(js(metin), 'html'); return typeof h === 'string' ? tekil(satirlar(h).map(({ kod, ad }) => ({ kod, ad }))) : null; };

/* ---- Şehre göre ---- */
/** tam: kaynak yalnız tam dakika verir. hepsi: durağın bütün hatlarını veren tek istek; yoksa hat başına sorulur. */
export const KAYNAK: Record<Sehir, { durak(d: string): string; hatlar(d: string): string; durakOku(m: string, d: string): DurakYeri; hatlarOku(m: string): Hat[] | null; tam: boolean; hepsi: { url(d: string): string; oku(m: string, simdi: number): Panolar | null } | null }> = {
	ankara: { durak: durakUrl, hatlar: hatlarUrl, durakOku: egoDurak, hatlarOku: (m) => hatlar(m) ?? [], tam: false, hepsi: null },
	izmir: { durak: izmirDurakUrl, hatlar: izmirHatlarUrl, durakOku: izmirDurak, hatlarOku: izmirHatlar, tam: false, hepsi: { url: izmirUrl, oku: izmirOku } },
	istanbul: { durak: istanbulDurakUrl, hatlar: istanbulHatlarUrl, durakOku: istanbulDurak, hatlarOku: istanbulHatlar, tam: true, hepsi: { url: istanbulUrl, oku: istanbulOku } },
};
/** Sorma aralığı (ms): araç yakınken sık, hata olunca giderek seyrek. */
export function aralik(varis: number, simdi: number, hata: number): number {
	if (hata) return Math.min(300, 20 * 2 ** (Math.min(hata, 5) - 1)) * 1000;
	const dk = varis ? (varis - simdi) / 60000 : 99;
	return (varis ? (dk < 6 ? 20 : dk < 16 ? 30 : 60) : 90) * 1000;
}
