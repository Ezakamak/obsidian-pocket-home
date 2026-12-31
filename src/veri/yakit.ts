/**
 * Akaryakıt fiyatları: EPDK'nın herkese açık web servisleri (lisansws.epdk.gov.tr). Fiyatlar dağıtım şirketlerinin EPDK'ya bildirdiği tavsiye (LPG'de tavan) fiyatlarıdır.
 * Yanıt, <return> içinde yazıya çevrilmiş ikinci bir XML'dir. Fiyatlar burada kuruş olarak tutulur: 77.41 → 7741.
 */
import { varlik } from './html.ts';
import { ilAdi } from './iller.ts';

export type Kurus = number | null;
/** Bir marka ya da şirket: kimlik, görünen ad, benzin, motorin. */
export type PetrolSatir = [kim: string, ad: string, benzin: Kurus, motorin: Kurus];
export interface Petrol { g: string; l: PetrolSatir[] }
export type LpgSatir = [kim: string, ad: string, fiyat: number];
export type Yakit = 'b' | 'm' | 'l';

/* ---- istek ---- */
const KOK = 'https://lisansws.epdk.gov.tr/services/';
export interface Sorgu { url: string; govde: string; tur: string; baslik: Record<string, string> }
const sorgu = (servis: string, no: number, ...p: (string | number)[]): Sorgu => ({
	url: KOK + servis, tur: 'text/xml; charset=utf-8', baslik: { SOAPAction: '"genelSorgu"' },
	govde: `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:gen="http://genel.service.ws.epvys.g222.tubitak.gov.tr/"><soapenv:Header/><soapenv:Body><gen:genelSorgu><sorguNo>${no}</sorguNo>${p.map((x) => `<parametreler>${x}</parametreler>`).join('')}</gen:genelSorgu></soapenv:Body></soapenv:Envelope>`,
});
const tersGun = (g: string): string => g.split('-').reverse().join('/');
export const petrolSor = (kod: number): Sorgu => sorgu('bildirimPetrolAkaryakitFiyatlari', 72, kod);
export const lpgSor = (kod: number, gun: string): Sorgu => sorgu('bildirimLPGTarife', 54, tersGun(gun), kod);
export const bultenSor = (gun: string): Sorgu => sorgu('bildirimPetrol8FirmaBulten', 71, tersGun(gun));

/* ---- yer: plaka kodu; İstanbul'un iki yakası ayrı fiyatlıdır (34 boş döner) ---- */
export const AVRUPA = 342, ANADOLU = 341;
export const KODLAR: number[] = Array.from({ length: 81 }, (_, i) => i).flatMap((i) => (i === 33 ? [AVRUPA, ANADOLU] : [i + 1]));
export const plaka = (kod: number): number => (kod === AVRUPA || kod === ANADOLU ? 34 : kod);
export const ilIsmi = (kod: number): string => ilAdi(plaka(kod));

/* ---- markalar ---- */
/** [görünen ad, renk]. Sıra, markaların ekrandaki sırasıdır; listede olmayanlar "diğer" sayılır. Logo kullanılmaz, yalnız baş harf. */
export const MARKA: Record<string, [ad: string, renk: string]> = {
	po: ['Petrol Ofisi', '#c8202f'], opet: ['Opet', '#1c4fa0'], shell: ['Shell', '#d99a00'], totalenergies: ['TotalEnergies', '#d6453d'], tp: ['Türkiye Petrolleri', '#b3202c'], aytemiz: ['Aytemiz', '#1d8a4e'],
	lukoil: ['Lukoil', '#a81e32'], alpet: ['Alpet', '#2a6fbf'], moil: ['M Oil', '#5b4bb5'], kadoil: ['Kadoil', '#c2511d'], go: ['GO', '#2f8f6b'], sunpet: ['Sunpet', '#c98a12'], turkpetrol: ['Türkpetrol', '#b5342c'], petroturk: ['Petrotürk', '#2c6aa8'], socar: ['Socar', '#1f7fa8'],
	aygaz: ['Aygaz', '#2c5fb8'], ipragaz: ['İpragaz', '#c0392b'], likitgaz: ['Likitgaz', '#24855c'],
};
/* Türkçe büyük harfte I "ı" okunur; markalarda ise çoğu yabancı addır (PETLINE). */
const anahtar = (s: string): string => s.toLocaleLowerCase('en').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, ' ').trim();
/* EPDK'daki "T", Türkiye Petrolleri'nin kendi listesiyle İstanbul'un iki yakasında da kuruşu kuruşuna aynıdır. */
const ES: Record<string, string> = { 'kadoil k': 'kadoil', t: 'tp', 'm oil': 'moil' }, DUZGUN: Record<string, string> = { '7kita': '7 Kıta', 'bpet energy': 'BPet Energy' };
const buyut = (s: string): string => (s.length < 4 ? s : s.replace(/İ/g, 'i').toLocaleLowerCase('en').normalize('NFC').replace(/(^|[^\p{L}])(\p{L})/gu, (_, a: string, b: string) => a + b.toLocaleUpperCase('en')));
const petrolMarka = (s: string): [string, string] => { const a = anahtar(s), k = ES[a] ?? a; return [k.replace(/ /g, '-'), MARKA[k]?.[0] ?? DUZGUN[k] ?? buyut(s.trim())]; };
/* LPG'de marka değil şirket unvanı gelir. Güzel Enerji: TotalEnergies ve M Oil'in dağıtıcısı. */
const SIRKET: [RegExp, string][] = [[/^petrol ofisi/, 'po'], [/^shell/, 'shell'], [/^aytemiz/, 'aytemiz'], [/^kadooglu/, 'kadoil'], [/^aygaz/, 'aygaz'], [/^ipragaz/, 'ipragaz'], [/^likitgaz/, 'likitgaz'], [/^socar/, 'socar'], [/^guzel enerji/, 'totalenergies'], [/^lukoil/, 'lukoil'], [/^opet /, 'opet'], [/^turkiye petrolleri|^tp petrol/, 'tp'], [/^alpet|^altinbas/, 'alpet']];
const GENEL = /^(akaryakit|dagitim|dagitimi|sanayi|sanayii|ve|ticaret|anonim|limited|sirketi|depolama|pazarlama|lpg|petrolculuk|petrol|insaat|tasimacilik|urunleri|ithalat|ihracat|endustri|anadolu|sinaigazlar|nakliye)$/;
function lpgSirket(s: string): [string, string] {
	const a = anahtar(s), k = SIRKET.find(([r]) => r.test(a))?.[1];
	if (k) return [k, k === 'totalenergies' ? 'TotalEnergies, M Oil' : MARKA[k]![0]];
	const l = s.trim().split(/\s+/), n = Math.max(1, l.findIndex((x, i) => i > 0 && GENEL.test(anahtar(x))));
	const ad = (l.some((x, i) => i > 0 && GENEL.test(anahtar(x))) ? l.slice(0, n) : l.slice(0, 2)).join(' ');
	return [anahtar(ad).replace(/ /g, '-'), DUZGUN[anahtar(ad)] ?? ad.toLocaleLowerCase('tr').replace(/(^|\s)(\p{L})/gu, (_, b: string, c: string) => b + c.toLocaleUpperCase('tr'))];
}
/** M Oil'in LPG'si Güzel Enerji adıyla, yani TotalEnergies satırında bildirilir. */
export const lpgKim = (kim: string): string => (kim === 'moil' ? 'totalenergies' : kim);

/* ---- hesap ---- */
export function orta(l: number[]): Kurus { if (!l.length) return null; const s = [...l].sort((a, b) => a - b), n = s.length >> 1; return s.length % 2 ? s[n]! : Math.round((s[n - 1]! + s[n]!) / 2); }
/* litre fiyatı: 5 ile 5000 TL arası */
const kurus = (s: string): number => { const n = Math.round(Number(s.trim()) * 100); return Number.isFinite(n) && n >= 500 && n <= 500000 && /^\d+(\.\d+)?$/.test(s.trim()) ? n : 0; };
export const gunEkle = (g: string, n: number): string => new Date(Date.parse(g + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const gunFark = (a: string, b: string): number => Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 864e5);

/* ---- ayrıştırma ---- */
const ic = (m: string): string | null => { const r = /<return[^>]*>([\s\S]*?)<\/return>/.exec(m); return r && !/<(?:\w+:)?Fault>/.test(m) ? varlik(r[1]!) : null; };
/** Petrolde sapma sınırı %5: EPDK listesinde yanlış girilmiş ve unutulmuş fiyatlar da durur. */
export const SAPMA = 0.05, LPG_SAPMA = 0.12;

/** İldeki her markanın benzin ve motorini. Kapanmış markaların yıllar önceki satırları atılır. */
export function petrolOku(m: string): Petrol | null {
	const x = ic(m);
	if (!x) return null;
	const h: { g: string; i: 0 | 1; kim: string; ad: string; f: number }[] = [];
	for (const [, s] of x.matchAll(/<PetrolPiyasasiIllereGoreAkaryakitFiyatlari>([\s\S]*?)<\/PetrolPiyasasiIllereGoreAkaryakitFiyatlari>/g)) {
		const a = (k: string): string => new RegExp(`<${k}>([\\s\\S]*?)</${k}>`).exec(s!)?.[1]?.trim() ?? '', t = a('YakitTipi'), f = kurus(a('Fiyat')), g = a('Tarih').slice(0, 10);
		const i = t === 'Kurşunsuz Benzin 95 Oktan' ? 0 : t === 'Motorin' ? 1 : -1, ham = varlik(a('FirmaMarkasi'));
		if (i < 0 || !f || !ham || !/^\d{4}-\d\d-\d\d$/.test(g)) continue;
		const [kim, ad] = petrolMarka(ham);
		h.push({ g, i: i as 0 | 1, kim, ad, f });
	}
	const g = h.reduce((e, q) => (q.g > e ? q.g : e), '');
	if (!g) return null;
	const yeni = h.filter((q) => gunFark(g, q.g) <= 3), l = new Map<string, PetrolSatir>();
	for (const i of [0, 1] as const) {
		const s = yeni.filter((q) => q.i === i), o = orta(s.map((q) => q.f));
		if (o === null) continue;
		/* aynı marka iki kez gelebilir: en yeni günlü, sonra ortaya en yakın olan */
		for (const q of s.filter((q) => Math.abs(q.f - o) <= o * SAPMA).sort((a, b) => a.g.localeCompare(b.g) || Math.abs(b.f - o) - Math.abs(a.f - o))) { const e = l.get(q.kim) ?? [q.kim, q.ad, null, null]; e[2 + i] = q.f; l.set(q.kim, e); }
	}
	const r = [...l.values()];
	return r.some((q) => q[2]) && r.some((q) => q[3]) ? { g, l: r } : null;
}
/** Litreyle satılan otogaz; tüp ve dökme gaz atılır. */
export function lpgOku(m: string): LpgSatir[] | null {
	const x = ic(m), h: LpgSatir[] = [];
	if (!x) return null;
	for (const [, tur, ham, f] of x.matchAll(/<Row><c1>([^<]*)<\/c1><c2>([^<]*)<\/c2><c3>([^<]*)<\/c3><\/Row>/g)) { const k = kurus(f!), u = varlik(varlik(ham!)); if (tur!.trim() === 'Otogaz' && k && u.trim()) h.push([...lpgSirket(u), k]); }
	const o = orta(h.map((q) => q[2]));
	if (o === null) return null;
	const l = new Map<string, LpgSatir>();
	for (const q of h.filter((q) => Math.abs(q[2] - o) <= o * LPG_SAPMA).sort((a, b) => Math.abs(b[2] - o) - Math.abs(a[2] - o))) l.set(q[0], q);
	return [...l.values()];
}
/** En büyük 8 dağıtıcının Türkiye ortalaması: [benzin, motorin]. Gün henüz yayınlanmadıysa []. */
export function bultenOku(m: string): [number, number] | [] | null {
	const x = ic(m);
	if (!x) return null;
	const f = (t: string): number => { for (const [, s] of x.matchAll(/<PetrolPiyasasiEnYuksekHacimliSekizFirmaninAkaryakitFiyatlari>([\s\S]*?)<\/PetrolPiyasasiEnYuksekHacimliSekizFirmaninAkaryakitFiyatlari>/g)) if (/<YakitTipi>([^<]*)</.exec(s!)?.[1]?.trim() === t && /<Birim>\s*Litre/.test(s!)) return kurus(/<Fiyat>([^<]*)</.exec(s!)?.[1] ?? ''); return 0; };
	const b = f('Kurşunsuz Benzin 95 Oktan'), t = f('Motorin');
	return b && t ? [b, t] : /<PetrolPiyasasiEnYuksekHacimliSekizFirmaninAkaryakitFiyatlariResult\s*\/>/.test(x) ? [] : null;
}

/** Listedeki gün, taşıdığı fiyatın bir gün gerisindedir (30 Aralık yazan satırda 31 Aralık fiyatı). Okunduğu günü geçemez. */
export const gecerli = (g: string, okundu: string): string => { const y = gunEkle(g, 1); return y > okundu ? okundu : y; };

/* ---- cihazdaki geçmiş ---- */
/** İl geneli: markaların ortanca fiyatı bu kimlikle saklanır. */
export const IL = '_';
export type Fiyatlar = Record<string, [benzin: number, motorin: number]>;
/** Aynı fiyatların okunduğu aralık. */
export type Okuma = [ilk: string, son: string, f: Fiyatlar];
export const GUN_SINIRI = 60;
/** Saklanacak kısa özet: bilinen markalar, seçili marka ve il geneli. 0: fiyat yok. */
export function ozet(l: PetrolSatir[], secili = ''): Fiyatlar {
	const o: Fiyatlar = { [IL]: [orta(l.flatMap((q) => q[2] ?? [])) ?? 0, orta(l.flatMap((q) => q[3] ?? [])) ?? 0] };
	for (const q of l) if (q[0] in MARKA || q[0] === secili) o[q[0]] = [q[2] ?? 0, q[3] ?? 0];
	return o;
}
const ayni = (a: Fiyatlar, b: Fiyatlar): boolean => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every((x) => a[x]![0] === b[x]?.[0] && a[x]![1] === b[x]?.[1]); };
/** Günün okumasını ekler. Değişen bir şey yoksa aynı diziyi döner. */
export function gecmisEkle(l: Okuma[], gun: string, f: Fiyatlar): Okuma[] {
	const s = l.filter((q) => gunFark(gun, q[1]) <= GUN_SINIRI), e = s.at(-1);
	if (!e) return [[gun, gun, f]];
	if (gun < e[1]) return l;
	if (ayni(e[2], f)) return e[1] === gun ? l : [...s.slice(0, -1), [e[0], gun, e[2]]];
	if (e[1] < gun) return [...s, [gun, gun, f]];
	/* bugünkü önceki okumanın yerine geçer */
	if (e[0] < gun) return [...s.slice(0, -1), [e[0], gunEkle(gun, -1), e[2]], [gun, gun, f]];
	return s.length > 1 && ayni(s.at(-2)![2], f) ? [...s.slice(0, -2), [s.at(-2)![0], gun, f]] : [...s.slice(0, -1), [gun, gun, f]];
}
/** Markanın verilen günden önceki son okuması. */
export function onceki(l: Okuma[], kim: string, gun: string): { g: string; f: [number, number] } | null {
	for (const q of [...l].reverse()) { const f = q[2][kim]; if (!f) continue; if (q[0] < gun && q[1] >= gun) return { g: gunEkle(gun, -1), f }; if (q[1] < gun) return { g: q[1], f }; }
	return null;
}
/** Çizgi için noktalar: [gün, kuruş]. i: 0 benzin, 1 motorin. */
export const seri = (l: Okuma[], kim: string, i: 0 | 1): [string, number][] => l.flatMap((q): [string, number][] => { const f = q[2][kim]?.[i]; return !f ? [] : q[0] === q[1] ? [[q[0], f]] : [[q[0], f], [q[1], f]]; });

/** Güne göre saklanan değerlerden (Türkiye ortalaması, LPG) eskileri atar. */
export const buda = <T>(o: Record<string, T>, gun: string): Record<string, T> => Object.fromEntries(Object.entries(o).filter(([g]) => gunFark(gun, g) <= GUN_SINIRI && gunFark(gun, g) >= 0).sort((a, b) => a[0].localeCompare(b[0])));
/** Hedefe en yakın saklı gün (en çok pay gün uzakta) ya da ''. */
export function yakinGun(gunler: string[], hedef: string, pay: number): string { return gunler.filter((g) => Math.abs(gunFark(g, hedef)) <= pay).sort((a, b) => Math.abs(gunFark(a, hedef)) - Math.abs(gunFark(b, hedef)) || b.localeCompare(a))[0] ?? ''; }
/** Eğri için sorulacak eski günler: haftalık dört nokta, elde yakını olmayanlar. Önce en gerekli olan. */
export const eksikGunler = (var_: string[], bugun: string): string[] => [7, 28, 14, 21].map((n) => gunEkle(bugun, -n)).filter((g) => !yakinGun(var_, g, 2));
