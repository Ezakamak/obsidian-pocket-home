/*
 * Namaz vakitleri: Diyanet sayfasının ve aynı veriyi veren yedeklerin okunması, hicri takvim, dini günler, kıble, çevrimdışı hesap.
 * Vakitler yerin kendi duvar saatidir. Tablo gün başına 24 rakamlık tek metindir, bir yıl yaklaşık 9 KB tutar.
 */
import { varlik } from './html.ts';
import { yaziya } from './json.ts';
import yer from './namaz_yer.json' with { type: 'json' };

export type Al = (url: string, i?: { sure?: number; tekrar?: boolean }) => Promise<string>;
/** b: ilk gün (YYYY-AA-GG). v: gün başına altı vakit, "SSDD"; olmayan "----". k: d Diyanet, i İmsakiyem, e Ezan Vakti API. m: vakitlerin alındığı Diyanet numarası. */
export interface Tablo { b: string; v: string; k: 'd' | 'i' | 'e'; m: string }
export type Vakitler = (string | null)[];
export const DIYANET = 'https://namazvakitleri.diyanet.gov.tr/tr-TR/', IMSAKIYEM = 'https://ezanvakti.imsakiyem.com/api/v2', EZANVAKTI = 'https://ezanvakti.emushaf.net/vakitler/';
const G = 864e5, R = Math.PI / 180, iki = (n: number): string => String(n).padStart(2, '0');

/* ---- gün ---- */
const ms = (gun: string): number => Date.parse(gun + 'T00:00:00Z');
export const gunEkle = (gun: string, n: number): string => new Date(ms(gun) + n * G).toISOString().slice(0, 10);
export const gunFark = (a: string, b: string): number => Math.round((ms(b) - ms(a)) / G);
const bicimler = new Map<string, Intl.DateTimeFormat>();
/** O anda saat diliminin UTC'den farkı, ms. */
function fark(t: number, tz?: string): number {
	const ad = tz ?? '';
	let f = bicimler.get(ad);
	if (!f) bicimler.set(ad, (f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })));
	const p: Record<string, number> = {};
	for (const x of f.formatToParts(t)) p[x.type] = +x.value;
	return Date.UTC(p.year!, p.month! - 1, p.day, p.hour, p.minute, p.second) - Math.floor(t / 1000) * 1000;
}
/** Yerin duvar saatinden gerçek an. Saat değişen gecelerde de doğrudur. */
export function an(gun: string, saat: string, tz?: string): number { const u = ms(gun) + (+saat.slice(0, 2) * 60 + +saat.slice(3, 5)) * 6e4, t = u - fark(u, tz); return u - fark(t, tz); }
/** Geçerli bir saat dilimi adı mı? */
export const dilimVar = (tz: unknown): tz is string => { if (typeof tz !== 'string' || !tz) return false; try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch { return false; } };
/* bir saat diliminin kış ve yaz farkı: iki dilimin aynı saati gösterip göstermediği adıyla değil bununla anlaşılır */
const izler = new Map<string, string>(), iz = (tz: string): string => { let v = izler.get(tz); if (v === undefined) izler.set(tz, (v = `${fark(Date.UTC(2027, 0, 15), tz)} ${fark(Date.UTC(2027, 6, 15), tz)}`)); return v; };
/* bilmeyen tarayıcıda boş döner */
const dilimler = (iso: string): string[] => { try { const z = new Intl.Locale('und', { region: iso }) as unknown as { getTimeZones?: () => string[]; timeZones?: string[] }; return (z.getTimeZones?.() ?? z.timeZones ?? []).filter(dilimVar); } catch { return []; } };
/** Saat dilimi o ülkede kullanılıyor mu? Kaynakta başka ülkedeki adaşının konumunu taşıyan yerler var. */
export const dilimUyar = (tz: string, iso: string): boolean => { const l = dilimler(iso); return !l.length || l.some((z) => iz(z) === iz(tz)); };
/** Tek saati olan ülkenin dilimi; birden çoksa boş. */
export const ulkeDilimi = (iso: string): string => { const l = dilimler(iso); return l.length && l.every((z) => iz(z) === iz(l[0]!)) ? l[0]! : ''; };

/* ---- vakit tablosu ---- */
const SAAT = /^([01]\d|2[0-3]):[0-5]\d$/, TARIH = /^\d{4}-\d\d-\d\d$/;
/** Tek tek okunan günlerden bitişik tablo. Arada eksik gün kalırsa boş yazılır. */
function yap(g: Map<string, Vakitler>, k: Tablo['k'], m: string): Tablo | null {
	const l = [...g.keys()].filter((x) => TARIH.test(x) && !Number.isNaN(ms(x))).sort(), b = l[0], n = b ? gunFark(b, l[l.length - 1]!) + 1 : 0;
	if (!b || l.length < 7 || n > 800) return null;
	let v = '';
	for (let i = 0; i < n; i++) { const s = g.get(gunEkle(b, i)); v += s ? s.map((x) => (x ? x.slice(0, 2) + x.slice(3) : '----')).join('') : '-'.repeat(24); }
	return { b, v, k, m };
}
export const tabloSon = (t: Tablo): string => gunEkle(t.b, t.v.length / 24 - 1);
export function tabloGun(t: Tablo, gun: string): Vakitler | null {
	const i = gunFark(t.b, gun);
	if (i < 0 || (i + 1) * 24 > t.v.length) return null;
	const s = t.v.slice(i * 24, i * 24 + 24), l = [0, 1, 2, 3, 4, 5].map((k) => { const x = s.slice(k * 4, k * 4 + 4); return x[0] === '-' ? null : `${x.slice(0, 2)}:${x.slice(2)}`; });
	return l.some(Boolean) ? l : null;
}
/** Bir günün altı vakti güvenilir mi: güneş, öğle, ikindi, akşam sırayla. Kuzeyde ikindi öğleyle aynı olabilir, yatsı gece yarısını geçebilir. */
const duzgun = (v: Vakitler): boolean => { const [, g, o, i, a] = v; return v.filter(Boolean).length >= 4 && !(g && o && g >= o) && !(o && i && o > i) && !(i && a && i > a); };
const AYLAR = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
/** Sayfada haftalık, aylık ve yıllık üç tablo vardır; aynı günler birleşir. Yıllık tablo aralık sonunda yeni yıla geçer, bugün yalnız aylıkta kalır. */
export function diyanetOku(h: string, ilce: string): Tablo | null {
	/* bilinmeyen numarada başka bir şehrin sayfası gelebiliyor */
	if (/var\s+ilceId\s*=\s*"?(\d+)/.exec(h)?.[1] !== ilce) return null;
	const g = new Map<string, Vakitler>();
	for (const s of h.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
		const h2 = [...s[1]!.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((x) => varlik(x[1]!).trim());
		if (h2.length !== 8) continue;
		const t = /^(\d{1,2})\s+(\S+)\s+(\d{4})/.exec(h2[0]!), ay = t ? AYLAR.indexOf(t[2]!.toLocaleLowerCase('tr')) : -1, v = h2.slice(2).map((x) => (SAAT.test(x) ? x : null));
		if (t && ay >= 0 && duzgun(v)) g.set(`${t[3]}-${iki(ay + 1)}-${iki(+t[1]!)}`, v);
	}
	/* yıllık tablo gelmediyse sayfa yarımdır ya da biçimi değişmiştir: yedeğe geçilir */
	return g.size >= 365 ? yap(g, 'd', ilce) : null;
}
const json = (m: string): unknown => { try { return JSON.parse(m); } catch { return null; } };
interface ImsVakit { date?: string; imsak?: string; gunes?: string; ogle?: string; ikindi?: string; aksam?: string; yatsi?: string }
interface ImsYanit { success?: boolean; data?: { location?: { district_id?: unknown }; source?: { center_district_id?: unknown }; times?: ImsVakit[] } }
/** Aynanın kendi eklediği ilçeler (100xxx) il merkezinin vaktini kullanır: o merkezin Diyanet numarası. */
export function merkezOku(m: string): string | null { const c = (json(m) as ImsYanit | null)?.data?.source?.center_district_id; return /^\d{1,6}$/.test(String(c)) ? String(c) : null; }
export function imsakiyemOku(m: string, id: string): Tablo | null {
	const d = (json(m) as ImsYanit | null)?.data;
	if (!d || String(d.location?.district_id) !== id || !Array.isArray(d.times)) return null;
	const g = new Map<string, Vakitler>();
	for (const x of d.times) { const v = [x.imsak, x.gunes, x.ogle, x.ikindi, x.aksam, x.yatsi].map((s) => (typeof s === 'string' && SAAT.test(s) ? s : null)); if (typeof x.date === 'string' && duzgun(v)) g.set(x.date.slice(0, 10), v); }
	return yap(g, 'i', merkezOku(m) ?? id);
}
interface EzVakit { MiladiTarihKisa?: string; Imsak?: string; Gunes?: string; Ogle?: string; Ikindi?: string; Aksam?: string; Yatsi?: string }
export function ezanvaktiOku(m: string, id: string): Tablo | null {
	const d = json(m) as EzVakit[] | null, g = new Map<string, Vakitler>();
	if (!Array.isArray(d)) return null;
	for (const x of d) { const t = /^(\d\d)\.(\d\d)\.(\d{4})$/.exec(x.MiladiTarihKisa ?? ''), v = [x.Imsak, x.Gunes, x.Ogle, x.Ikindi, x.Aksam, x.Yatsi].map((s) => (typeof s === 'string' && SAAT.test(s) ? s : null)); if (t && duzgun(v)) g.set(`${t[3]}-${t[2]}-${t[1]}`, v); }
	return yap(g, 'e', id);
}
/** Önce Diyanet, olmazsa aynı veriyi veren iki yedek. merkez: önceki tablodan bilinen Diyanet numarası. */
export async function vakitCek(al: Al, id: string, gun: string, merkez?: string): Promise<Tablo | null> {
	const dene = async <T>(is: () => Promise<T | null>): Promise<T | null> => { try { return await is(); } catch { return null; } };
	const m = +id < 1e5 ? id : (merkez ?? (await dene(async () => merkezOku(await al(`${IMSAKIYEM}/times?district=${id}&date=${gun}`))))), ay = gun.slice(0, 8) + '01';
	const d = m ? dene(async () => diyanetOku(await al(DIYANET + m, { sure: 30000, tekrar: false }), m)) : Promise.resolve(null);
	/* sayfa 370 KB: yavaş bağlantıda gecikirse beklerken küçük yedek de sorulur */
	const sabir = new Promise<null>((r) => { const z = window.setTimeout(r, 9000, null); void d.then(() => { window.clearTimeout(z); }); });
	return (await Promise.race([d, sabir])) ?? (await dene(async () => imsakiyemOku(await al(`${IMSAKIYEM}/times?district=${id}&from=${ay}&to=${gunEkle(ay, 365)}`), id))) ?? (await d) ?? (m ? await dene(async () => ezanvaktiOku(await al(EZANVAKTI + m, { sure: 20000, tekrar: false }), m)) : null);
}

/* ---- şu anki ve sıradaki vakit ---- */
/** t: günün altı anı. simdi: içinde bulunulan vakit (0 imsak … 5 yatsı). sira: sıradaki vakit, yarin: ertesi günün vakti mi. */
export interface An { gun: string; s: Vakitler; t: (number | null)[]; simdi: number; sira: number; yarin: boolean; hedef: number; once: number | null; saat: string }
export type Oku = (gun: string) => Vakitler | null;
/** Vaktin gerçek anı: yatsı gece yarısından sonraysa ertesi güne, imsak gece yarısından önceyse önceki güne düşer. */
export const vakitAni = (gun: string, v: Vakitler, i: number, tz?: string): number | null => { const s = v[i]; if (!s) return null; const kay = i === 5 && v[4] && s < v[4] ? 1 : i === 0 && v[1] && s > v[1] ? -1 : 0; return an(kay ? gunEkle(gun, kay) : gun, s, tz); };
export const yerGunu = (t: number, tz?: string): string => new Date(t + fark(t, tz)).toISOString().slice(0, 10);
export function anlik(oku: Oku, simdi: number, tz?: string): An | null {
	const gun = yerGunu(simdi, tz), s = oku(gun);
	if (!s) return null;
	const l = [-1, 0, 1, 2].flatMap((k) => { const g = gunEkle(gun, k), v = k ? oku(g) : s; return v ? v.flatMap((x, i) => { const t = vakitAni(g, v, i, tz); return t === null ? [] : [{ t, i, g, s: x! }]; }) : []; }).sort((a, b) => a.t - b.t), n = l.findIndex((x) => x.t > simdi), y = l[n], o = l[n - 1];
	return y ? { gun, s, t: s.map((_, i) => vakitAni(gun, s, i, tz)), simdi: o ? o.i : 5, sira: y.i, yarin: y.g > gun, hedef: y.t, once: o ? o.t : null, saat: y.s } : null;
}

/* ---- hicri takvim ---- */
/* Diyanet'in ilan ettiği takvim, 2025-2035: 1 Recep 1446 = 1 Ocak 2025, sonra her ayın uzunluğu (1: 30, 0: 29 gün) */
const AYBAS = ((): string[] => { const l = ['2025-01-01']; for (const c of '1001001011011100100101011101010010101101101001010101101100101010101110010100110110101010101010110101010100110110101001010111010100101011') l.push(gunEkle(l[l.length - 1]!, c === '1' ? 30 : 29)); return l; })(), ILK = 1446 * 12 + 6;
export interface Hicri { yil: number; ay: number; gun: number; uzun: number }
/** Takvimin bilindiği aralığın dışında null: tahmin yazılmaz. */
export const hicriAy = (yil: number, ay: number): { bas: string; uzun: number } | null => { const i = yil * 12 + ay - 1 - ILK, b = AYBAS[i], s = AYBAS[i + 1]; return b && s ? { bas: b, uzun: gunFark(b, s) } : null; };
export function hicri(gun: string): Hicri | null {
	const n = AYBAS.length - 1;
	if (gun < AYBAS[0]! || gun >= AYBAS[n]!) return null;
	let i = Math.min(n - 1, Math.floor(gunFark(AYBAS[0]!, gun) / 29.6));
	while (AYBAS[i]! > gun) i--;
	while (AYBAS[i + 1]! <= gun) i++;
	return { yil: Math.floor((i + ILK) / 12), ay: ((i + ILK) % 12) + 1, gun: gunFark(AYBAS[i]!, gun) + 1, uzun: gunFark(AYBAS[i]!, AYBAS[i + 1]!) };
}
export type DiniTur = 'ucay' | 'regaib' | 'mirac' | 'berat' | 'ramazan' | 'kadir' | 'rarefe' | 'rbayram' | 'karefe' | 'kbayram' | 'yil' | 'asure' | 'mevlid';
/** gece: o günün akşamı başlar. sure: kaç gün sürer. */
export interface DiniGun { gun: string; tur: DiniTur; gece: boolean; sure: number }
/** Verilen günler arasında (ikisi de içinde) başlayan ya da süren dini günler. */
export function diniGunler(bas: string, son: string): DiniGun[] {
	const l: DiniGun[] = [];
	for (let i = 0; i + 1 < AYBAS.length; i++) {
		const b = AYBAS[i]!, s = AYBAS[i + 1]!, ay = ((i + ILK) % 12) + 1, koy = (n: number, tur: DiniTur, gece = false, sure = 1): void => { l.push({ gun: gunEkle(b, n - 1), tur, gece, sure }); };
		if (s < gunEkle(bas, -40) || b > gunEkle(son, 40)) continue;
		if (ay === 1) { koy(1, 'yil'); koy(10, 'asure'); }
		if (ay === 3) koy(11, 'mevlid', true);
		/* Regaib: Recep ayının ilk cumasına bağlanan perşembe akşamı; ayın ilk günü cumaysa bir önceki aya düşer */
		if (ay === 7) { koy(1, 'ucay'); koy(((5 - new Date(ms(b)).getUTCDay() + 7) % 7), 'regaib', true); koy(26, 'mirac', true); }
		if (ay === 8) koy(14, 'berat', true);
		if (ay === 9) { koy(1, 'ramazan', false, gunFark(b, s)); koy(26, 'kadir', true); koy(gunFark(b, s), 'rarefe'); }
		if (ay === 10) koy(1, 'rbayram', false, 3);
		if (ay === 12) { koy(9, 'karefe'); koy(10, 'kbayram', false, 4); }
	}
	return l.filter((x) => x.gun <= son && gunEkle(x.gun, x.sure - 1) >= bas).sort((a, b) => (a.gun < b.gun ? -1 : a.gun > b.gun ? 1 : 0));
}

/* ---- Ramazan ---- */
/** iftar: imsaktan akşama kadar. sahur: ilk orucun önceki akşamından başlayarak akşamdan imsaka kadar. n: tutulan ya da tutulacak oruç günü. */
export interface Ramazan { mod: 'iftar' | 'sahur'; n: number; toplam: number; hedef: number; bas: number | null; gun: string }
export function ramazan(oku: Oku, simdi: number, tz?: string): Ramazan | null {
	const bugun = yerGunu(simdi, tz), v = (g: string, i: number): number | null => { const x = oku(g); return x && vakitAni(g, x, i, tz); }, oruc = (g: string): Hicri | null => { const h = hicri(g); return h?.ay === 9 ? h : null; };
	const h = oruc(bugun), imsak = v(bugun, 0), aksam = v(bugun, 4);
	if (imsak === null || aksam === null) return null;
	if (h && simdi < imsak) return { mod: 'sahur', n: h.gun, toplam: h.uzun, hedef: imsak, bas: v(gunEkle(bugun, -1), 4), gun: bugun };
	if (h && simdi < aksam) return { mod: 'iftar', n: h.gun, toplam: h.uzun, hedef: aksam, bas: imsak, gun: bugun };
	const y = gunEkle(bugun, 1), hy = oruc(y), t = v(y, 0);
	return simdi >= aksam && hy && t !== null ? { mod: 'sahur', n: hy.gun, toplam: hy.uzun, hedef: t, bas: aksam, gun: y } : null;
}

/* ---- güneş: çevrimdışı hesap ve kıble saati ---- */
/* Meeus, kısa seri: d sapma (derece), E zaman denklemi (dakika) */
function gunes(t: number): { d: number; E: number } {
	const T = (t / G + 2440587.5 - 2451545) / 36525, L = 280.46646 + 36000.76983 * T + 0.0003032 * T * T, M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * R, e = 0.016708634 - 0.000042037 * T, om = (125.04 - 1934.136 * T) * R;
	const l = (L + (1.914602 - 0.004817 * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M) - 0.00569 - 0.00478 * Math.sin(om)) * R, ep = (23.4392911 - 0.0130042 * T + 0.00256 * Math.cos(om)) * R, y = Math.tan(ep / 2) ** 2, L2 = L * R;
	return { d: Math.asin(Math.sin(ep) * Math.sin(l)) / R, E: (4 / R) * (y * Math.sin(2 * L2) - 2 * e * Math.sin(M) + 4 * e * y * Math.sin(M) * Math.cos(2 * L2) - 0.5 * y * y * Math.sin(4 * L2) - 1.25 * e * e * Math.sin(2 * M)) };
}
/**
 * Diyanet'e ulaşılamayınca son çare. Güneşin 0 UT konumu ve Diyanet'in ihtiyat payları (temkin) kullanılır: Türkiye'de en çok bir dakika fark çıkar.
 * Yüksek enlemin yaz gecelerinde Diyanet başka bir kural uygular; orada imsak ve yatsı boş kalır, tahmin yazılmaz.
 */
export function hesap(gun: string, en: number, boy: number, tz: string | undefined, turkiye: boolean): Vakitler | null {
	const { d, E } = gunes(ms(gun)), o = 720 - 4 * boy - E, H = (a: number): number | null => { const c = (Math.sin(a * R) - Math.sin(en * R) * Math.sin(d * R)) / (Math.cos(en * R) * Math.cos(d * R)); return Math.abs(c) > 1 ? null : (4 * Math.acos(c)) / R; };
	const g = H(-0.8333), i = H(-18), y = H(turkiye ? -17 : -16), a = H(Math.atan(1 / (1 + Math.tan(Math.abs(en - d) * R))) / R);
	if (g === null || a === null || Math.abs(en) > 62) return null;
	const gece = 1440 - 2 * g - 14, uygun = (x: number | null): x is number => x !== null && (Math.abs(en) < 44 || (x - g) / gece < 0.17);
	const yaz = (x: number | null): string | null => { if (x === null) return null; const t = Math.round(x) * 6e4 + ms(gun), k = new Date(t + fark(t, tz)); return `${iki(k.getUTCHours())}:${iki(k.getUTCMinutes())}`; };
	return [uygun(i) ? o - i : null, o - g - 7, o + 5, o + a + 4, o + g + 7, uygun(y) ? o + y : null].map(yaz);
}
export const KABE = { en: 21.4225, boy: 39.8262 };
/** Gerçek kuzeyden saat yönünde derece. */
export const kible = (en: number, boy: number): number => { const d = (KABE.boy - boy) * R; return (Math.atan2(Math.sin(d) * Math.cos(KABE.en * R), Math.cos(en * R) * Math.sin(KABE.en * R) - Math.sin(en * R) * Math.cos(KABE.en * R) * Math.cos(d)) / R + 360) % 360; };
/** O gün güneşin tam kıble yönünde durduğu an; güneş ufka yakın ya da altındaysa null. */
export function kibleSaati(gun: string, en: number, boy: number, tz?: string): number | null {
	const b = kible(en, boy), bas = an(gun, '00:00', tz);
	let on: number | null = null;
	for (let i = 0; i <= 1440; i++) {
		const t = bas + i * 6e4, { d, E } = gunes(t), h = (((t % G) / 6e4 + E + 4 * boy) / 4 - 180) * R, az = Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(en * R) - Math.tan(d * R) * Math.cos(en * R)) / R + 180, f = ((az - b + 540) % 360) - 180;
		if (on !== null && Math.abs(f) < 90 && Math.abs(on) < 90 && on * f <= 0 && Math.asin(Math.sin(en * R) * Math.sin(d * R) + Math.cos(en * R) * Math.cos(d * R) * Math.cos(h)) / R > 2) return Math.abs(on) < Math.abs(f) ? t - 6e4 : t;
		on = f;
	}
	return null;
}

/* ---- yer seçimi ---- */
export const TURKIYE = '2';
/** Diyanet ülke numarası, iki harfli kod, Türkçe ve İngilizce ad. Türkiye başta. */
export const ULKELER = yer.ulke as [string, string, string, string][];
export const ulke = (id: string): [string, string, string, string] | undefined => ULKELER.find((x) => x[0] === id);
/** Plakadan Diyanet il numarası. */
export const ilNo = (plaka: number): string => String(yer.il[plaka - 1] ?? '');
export const ilPlaka = (no: string): number => yer.il.indexOf(+no) + 1;
/** en, boy: konum; adEn, ilEn: yurt dışında İngilizce ad (Londra, London). */
export interface Yer { id: string; ad: string; adEn?: string; il: string; ilEn?: string; ilNo: string; ulke: string; en: number | null; boy: number | null; tz: string }
interface ImsYer { district_id?: unknown; name?: unknown; names?: { en?: unknown }; state?: { id?: unknown; name?: unknown; names?: { en?: unknown } }; country?: { id?: unknown }; coordinates?: { lat?: unknown; lon?: unknown; confidence?: unknown } | null; timezone?: unknown }
/** İl içindeki yerler ya da arama sonucu. Konumu belirsiz ya da başka ülkeye düşen yerin koordinatı ve saati alınmaz: kıbleyi ve geri sayımı bozar. */
export function yerlerOku(m: string): Yer[] | null {
	const d = json(m) as { data?: ImsYer[] } | null;
	if (!Array.isArray(d?.data)) return null;
	return d.data.flatMap((x) => {
		const id = String(x.district_id), c = x.coordinates, tz = dilimVar(x.timezone) && dilimUyar(x.timezone, ulke(String(x.country?.id))?.[1] ?? '') ? x.timezone : '', iyi = tz && c && c.confidence !== 'low' && c.confidence !== 'fuzzy' && Number.isFinite(c.lat) && Number.isFinite(c.lon);
		const di = (a: unknown, b: unknown): string | undefined => (String(x.country?.id) !== TURKIYE && typeof a === 'string' && a !== b ? a : undefined), adEn = di(x.names?.en, x.name), ilEn = di(x.state?.names?.en, x.state?.name);
		return /^\d{1,6}$/.test(id) && typeof x.name === 'string' ? [{ id, ad: x.name, ...(adEn && { adEn }), ...(ilEn && { ilEn }), il: typeof x.state?.name === 'string' ? x.state.name : '', ilNo: yaziya(x.state?.id), ulke: yaziya(x.country?.id), en: iyi ? (c.lat as number) : null, boy: iyi ? (c.lon as number) : null, tz }] : [];
	});
}
/** [numara, ad] listesi: bir ülkenin eyaletleri. */
export function eyaletOku(m: string): [string, string][] | null { const d = json(m) as { data?: { id?: unknown; name?: unknown }[] } | null; return Array.isArray(d?.data) && d.data.length ? d.data.flatMap((x): [string, string][] => (/^\d+$/.test(String(x.id)) && typeof x.name === 'string' ? [[String(x.id), x.name]] : [])) : null; }
interface Reg { StateList?: { SehirID?: string; SehirAdi?: string; SehirAdiEn?: string }[] | null; StateRegionList?: { IlceID?: string; IlceAdi?: string }[] | null }
const REG = DIYANET + 'home/GetRegList?Culture=tr-TR&';
/* büyük harfli Diyanet adı: "ÇATALCA" → "Çatalca"; yurt dışında I noktasız ı olmaz */
const adYaz = (s: string, dil: string): string => s.toLocaleLowerCase(dil).replace(/i\u0307/g, 'i').replace(/(^|[\s\-/(.,])(\p{L})/gu, (_, a: string, b: string) => a + b.toLocaleUpperCase(dil));
/** Diyanet'in kendi seçim listesi: konum ve saat dilimi vermez, yedek olarak kullanılır. */
export function regOku(m: string, dil = 'en'): { eyalet: [string, string][]; ilce: [string, string][] } | null {
	const d = json(m) as Reg | null;
	if (!d || (!d.StateList && !d.StateRegionList)) return null;
	return { eyalet: (d.StateList ?? []).flatMap((x): [string, string][] => (x.SehirID && x.SehirAdi ? [[x.SehirID, adYaz((dil === 'en' && x.SehirAdiEn) || x.SehirAdi, dil)]] : [])), ilce: (d.StateRegionList ?? []).flatMap((x): [string, string][] => (x.IlceID && x.IlceAdi ? [[x.IlceID, adYaz(x.IlceAdi, dil)]] : [])) };
}
/** Ülkenin eyaletleri. Tek eyaletliyse ekran o adımı atlar. Ayna yalnız Türkçe ad verir, İngilizcede önce Diyanet'in listesi sorulur. */
export async function eyaletCek(al: Al, u: string, ing: boolean): Promise<[string, string][] | null> {
	const ayna = (): Promise<[string, string][] | null> => al(`${IMSAKIYEM}/countries/${u}/states`).then(eyaletOku), diyanet = async (): Promise<[string, string][] | null> => regOku(await al(`${REG}ChangeType=country&CountryId=${u}`))?.eyalet ?? null, [a, b] = ing ? [diyanet, ayna] : [ayna, diyanet];
	const l = await a().catch(() => null), s = l?.length ? l : await b();
	return s?.length ? s : null;
}
export async function ilceCek(al: Al, u: string, il: string, ilAd: string): Promise<Yer[] | null> {
	const a = await al(`${IMSAKIYEM}/locations/districts?countryId=${u}&stateId=${il}&page=1&limit=500`).then(yerlerOku).catch(() => null);
	if (a?.length) return a;
	const yap2 = (l?: [string, string][]): Yer[] | null => (l?.length ? l.map(([id, ad]) => ({ id, ad, il: ilAd, ilNo: il, ulke: u, en: null, boy: null, tz: u === TURKIYE ? 'Europe/Istanbul' : '' })) : null);
	return yap2(regOku(await al(`${REG}ChangeType=state&CountryId=${u}&StateId=${il}`), u === TURKIYE ? 'tr' : 'en')?.ilce) ?? yap2(regOku(await al(`${REG}ChangeType=country&CountryId=${u}`))?.ilce);
}
export const araUrl = (q: string): string => `${IMSAKIYEM}/locations/search?q=${encodeURIComponent(q)}`;
export const koorUrl = (ad: string): string => `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(ad)}&count=20&language=en&format=json`;
/** Kaynağın konumunu bilmediği yer için: aynı ülkedeki en kalabalık eşleşme. */
export function koorOku(m: string, iso: string): { en: number; boy: number; tz: string } | null {
	const d = json(m) as { results?: { latitude?: number; longitude?: number; country_code?: string; timezone?: string; population?: number }[] } | null;
	const x = (d?.results ?? []).filter((q) => q.country_code === iso && Number.isFinite(q.latitude) && Number.isFinite(q.longitude)).sort((a, b) => (b.population ?? 0) - (a.population ?? 0))[0];
	return x ? { en: x.latitude!, boy: x.longitude!, tz: dilimVar(x.timezone) ? x.timezone : '' } : null;
}
