/*
 * Nöbetçi eczaneler: nobetcieczane.org il sayfasını okur. Obsidian ve DOM yoktur.
 * Kaynağın kendi açıklaması: "Bakanlığın kamuya açık veri kaynaklarından alınmaktadır ve genel kullanıma açıktır."
 * Liste her ilde tam değildir (en belirgini İstanbul), bu yüzden her ilin eczacı odası sayfası bağlantı olarak hep verilir.
 * Kural: güvenilmeyen ya da boş sayfa null döner. Boş liste hiçbir zaman "nöbetçi yok" anlamına gelmez.
 */
import { baslik, sade, varlik } from './html.ts';
import { ILCELER } from './eczane_ilceler.ts';
import { ilAdi } from './iller.ts';

/** bas, bit: ms. icap: eczane kapalıdır, telefonla çağrılır. not: kaynağın o eczane için yazdığı bilgi. */
export interface Eczane { ad: string; ilce: string; semt?: string; adres: string; tarif?: string; tel?: string; en?: number; boy?: number; bas: number; bit: number; icap?: 1; not?: string }
/** gun: nöbetin başladığı gün. saatsiz: bütün satırlar 19.00–09.00 yazıyor, bu gerçek saat değil kaynağın varsayılanıdır. */
export interface Liste { gun: string; saatsiz?: 1; l: Eczane[] }

/* ---- zaman: Türkiye 2016'dan beri yıl boyu UTC+3 ---- */
const SAAT = 36e5, GUN = 864e5, TR = 3 * SAAT;
/** Türkiye'de o andaki gün, YYYY-AA-GG. */
export const trGun = (t: number): string => new Date(t + TR).toISOString().slice(0, 10);
export const gunEkle = (g: string, n: number): string => new Date(Date.parse(g + 'T00:00:00Z') + n * GUN).toISOString().slice(0, 10);
/** O günün Türkiye saatiyle s:d anı. s 24 ise ertesi gün 00.00. */
export const trAn = (g: string, s: number, d = 0): number => Date.parse(g + 'T00:00:00Z') - TR + s * SAAT + d * 6e4;
/** Nöbet sabah 09.00'da değişir: gece 02.00'de geçerli liste bir önceki akşamın listesidir. */
const DEGISIM = 9;
export const nobetGunu = (t: number): string => trGun(t - DEGISIM * SAAT);
export const nobetSonu = (g: string): number => trAn(gunEkle(g, 1), DEGISIM);
/** Yeni liste 09.00 sularında yavaş yavaş girer, o saatlerde daha sık bakılır; gerisinde üç saat yeter. */
export const tazelik = (t: number): number => (t - trAn(nobetGunu(t), DEGISIM) < 2 * SAAT ? 30 * 6e4 : 3 * SAAT);

/* ---- telefon, konum, ad, adres ---- */
/** "0 (216) 555 01 02" → "2165550102". Eksik ya da uydurma görünen numara '' döner. */
export function telDuz(s: string): string {
	let t = s.replace(/\D/g, '');
	if (t.length === 14 && t.startsWith('0090')) t = t.slice(4); else if (t.length === 12 && t.startsWith('90')) t = t.slice(2); else if (t.length === 11 && t[0] === '0') t = t.slice(1);
	return t.length === 10 && /^[2-5]/.test(t) && !/^(\d)\1+$/.test(t.slice(3)) ? t : '';
}
/** "0216 555 01 02" */
export const telYaz = (t: string): string => `0${t.slice(0, 3)} ${t.slice(3, 6)} ${t.slice(6, 8)} ${t.slice(8)}`;
/** Türkiye'nin dışına düşen nokta yazım hatasıdır; enlem ile boylam yer değiştirmişse düzeltilir. */
export function nokta(a: string, b: string): { en: number; boy: number } | null {
	const x = a ? Number(a) : NaN, y = b ? Number(b) : NaN, ic = (e: number, l: number): boolean => e > 35.7 && e < 42.2 && l > 25.6 && l < 44.9, y5 = (n: number): number => Math.round(n * 1e5) / 1e5;
	return ic(x, y) ? { en: y5(x), boy: y5(y) } : ic(y, x) ? { en: y5(y), boy: y5(x) } : null;
}
const KUCUK = new Set(['ve', 'ile', 'veya']), ON = /[eiöü]/, UNLU = /[aıoueiöü]/;
/** "CADDESI" gibi noktasız yazılmış i'ler: Türkçede ince ünlüden sonra "ı" gelmez. Yalnız hiç "İ" kullanmayan metinde denenir. */
const noktala = (k: string): string => { let o = '', on = ''; for (let i = 0; i < k.length; i++) { let c = k[i]!; if (c === 'ı' && ON.test(on || [...k.slice(i + 1)].find((x) => UNLU.test(x)) || '')) c = 'i'; if (UNLU.test(c)) on = c; o += c; } return o; };
/** BÜYÜK HARFLE yazılmış metni okunur yapar; karışık yazılmışsa dokunmaz. */
export function okunur(s: string): string {
	const h = s.replace(/[^\p{L}]/gu, ''), b = h.replace(/[^\p{Lu}]/gu, ''), noktasiz = !s.includes('İ');
	if (h.length < 3 || b.length < h.length * 0.6) return s;
	return s.replace(/[\p{L}\d]+/gu, (k) => {
		if (/\d/.test(k) || (k.length === 1 && k !== 'I') || /^(?:AVM|TOKİ|TOKI|PTT|ASM|OSB|TRT|BP|SGK|AŞ|DSİ|TEB)$/.test(k)) return k;
		const y = k.toLocaleLowerCase('tr');
		return KUCUK.has(y) ? y : baslik(/[QWX]/.test(k) ? k.toLowerCase() : noktasiz ? noktala(y) : y);
	});
}
const topla = (s: string): string => s.replace(/\s+/g, ' ').replace(/\s+([,.;:)])/g, '$1').replace(/^[\s,;:/.–-]+|[\s,;:/–-]+$/g, '').trim();
const kisalt = (s: string, n = 180): string => (s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, '') + '…');
const duzelt = (s: string): string => kisalt(okunur(topla(s.replace(/(\p{L}{2})([.,])(?=[\p{L}\d])/gu, '$1$2 '))));
/** "00:00'A KADAR AÇIKTIR!!" → "00:00'a kadar açıktır"; "24:00'den sonra: ÇAMDİBİ" → "24:00'den sonra: Çamdibi". */
export function notDuz(s: string): string {
	const t = topla(s.replace(/!+/g, '')), i = t.indexOf(': '), h = t.replace(/[^\p{L}]/gu, '');
	if (i > 0) return kisalt(t.slice(0, i + 2) + okunur(t.slice(i + 2)));
	const k = h && h === h.toLocaleUpperCase('tr') ? t.toLocaleLowerCase('tr') : t;
	return kisalt(k.replace(/^\p{Ll}/u, (c) => c.toLocaleUpperCase('tr')));
}

/** Kartta yer dar: "Çınar Mah. Kule Cad. No:8" → "Kule Cad. No:8". */
export const sokak = (s: string): string => { const k = s.replace(/^.{2,40}?\sMah(?:allesi|\.)[\s,]*/, ''); return k.length > 5 ? k : s; };

/* ---- il ve ilçe ---- */
export const ilceler = (il: number): readonly string[] => ILCELER[il - 1] ?? [];
/** Kaynağın ilçe adı resmî ada bağlanır; tanınmayan ad olduğu gibi kalır. */
const ilceAdi = (il: number, s: string): string => { const k = sade(s); return ilceler(il).find((a) => sade(a) === k) ?? baslik(topla(s)); };
export const ilAdresi = (il: number): string => `https://nobetcieczane.org/${sade(ilAdi(il))}`;

/* ---- sayfa ---- */
const nitelik = (s: string, a: string): string => varlik(new RegExp(`data-eczane-${a}="([^"]*)"`).exec(s)?.[1] ?? '').trim();
/** İl sayfası → o nöbet gecesinin listesi. Sayfa başka gecenin listesini gösteriyorsa ya da biçimi değişmişse null: yanlış gecenin eczanesi gösterilmez. */
export function oku(il: number, gun: string, html: string): Liste | null {
	const k = [...html.matchAll(/<div class="pharm"(?:[^>"]|"[^"]*")*>/g)].map((m) => m[0]).filter((c) => /\sdata-pharm-card/.test(c)), n = /"numberOfItems":\s*(\d+)/.exec(html)?.[1];
	/* sayfa kaç kayıt olduğunu ayrıca yazar: az okunduysa biçim değişmiştir */
	if (!k.length || (n && k.length < +n)) return null;
	const o = new Map<string, Eczane>(); let yeni = false;
	for (const c of k) {
		const a = (x: string): string => nitelik(c, x), bas = Date.parse(a('baslangic')), bit = Date.parse(a('bitis')), ad = okunur(topla(a('ad'))), adres = duzelt(a('adres')), tel = telDuz(a('telefon'));
		if (a('nobetci') !== '1' || sade(a('il')) !== sade(ilAdi(il)) || !ad || (!adres && !tel) || !(bit > bas)) continue;
		/* önceki geceden süren uzun nöbet de geçerlidir, bitmiş ya da gelecek geceninki değildir */
		if (bas >= nobetSonu(gun) || bit <= trAn(gun, bas < trAn(gun, 0) ? 12 : DEGISIM)) continue;
		if (bas >= trAn(gun, 0)) yeni = true;
		const e: Eczane = { ad, ilce: ilceAdi(il, a('ilce')), adres, bas, bit, ...nokta(a('lat'), a('lon')) }, semt = okunur(topla(a('semt'))).replace(/ Mah(?:allesi|\.?)$/, ''), tarif = duzelt(a('tarif')), not = notDuz(a('bilgi'));
		/* semt çoğu satırda adresin ilk sözüdür, yinelenmez */
		if (semt && !sade(`${e.ilce} ${adres}`).replaceAll('-', '').includes(sade(semt).replaceAll('-', ''))) e.semt = semt;
		if (/\p{L}{3}/u.test(tarif)) e.tarif = tarif; if (tel) e.tel = tel; if (a('icap') === '1') e.icap = 1; if (not) e.not = not;
		const z = `${sade(ad)}|${tel || sade(adres)}|${e.ilce}`; if (!o.has(z)) o.set(z, e);
	}
	const l = [...o.values()];
	if (!l.length || !yeni) return null;
	return { gun, ...(l.length > 2 && l.every((e) => e.bas === trAn(gun, 19) && e.bit === trAn(gun, 33)) ? { saatsiz: 1 as const } : {}), l };
}

/* ---- resmî listeler: yalnız kullanıcının tarayıcısında açılan bağlantılar ---- */
const oda = (host: string, yol = 'nobetci-eczaneler'): string => `https://${host}/${yol}`;
const TRABZON = 'www.trabzoneczaciodasi.org.tr', ERZURUM = 'www.erzurumeo.org.tr', ELAZIG = 'www.elazigeczaciodasi.org.tr', KASTAMONU = 'kastamonueo.org.tr', VAN = 'www.vaneczaciodasi.org.tr', SAKARYA = 'www.seo.org.tr', BATMAN = 'batmaneczaciodasi.org.tr', ISTANBUL = oda('www.istanbuleczaciodasi.org.tr', 'nobetci-eczane/');
const ODA: string[] = [
	oda('www.adanaeo.org.tr'), oda('adiyamaneo.org.tr', 'nobetci-eczane'), oda('www.afyoneczaciodasi.org.tr'), oda('agrieo.org.tr'), oda('www.amasyaeo.org.tr', 'nobet-listesi/'), oda('www.aeo.org.tr'), oda('www.antalyaeo.org.tr', 'tr/nobetci-eczaneler'), oda(TRABZON, 'nobetci-eczaneler/8'), oda('www.aydineczaciodasi.org.tr'),
	oda('www.balikesireczaciodasi.org.tr'), oda('eskisehireo.org.tr', 'bilecik-nobetci-eczaneler'), oda(ELAZIG, 'nobetci-eczaneler/bingol'), oda(VAN), oda(SAKARYA, 'nobetci-eczaneler/14'), oda('www.burdureo.org.tr'), oda('www.beo.org.tr'), oda('www.canakkaleeo.org.tr'), oda(KASTAMONU, 'nobetci-eczaneler/18'), oda('www.corumeo.org.tr'),
	oda('denizlieczaciodasi.org.tr'), oda('diyarbakireo.org.tr'), oda('www.edirneeo.org.tr'), oda(ELAZIG, 'nobetci-eczaneler/elazig'), oda('erzincaneo.org.tr'), oda(ERZURUM, 'nobetci-eczaneler/25'), oda('eskisehireo.org.tr', 'eskisehir-nobetci-eczaneler'), oda('www.gaziantepeo.org.tr'), oda('giresuneczaciodasi.org.tr', 'nobetci-eczane'), oda(TRABZON, 'nobetci-eczaneler/29'),
	oda(VAN), oda('www.hatayeo.org.tr'), oda('www.ispartaeo.org.tr'), oda('www.mersineczaciodasi.org.tr'), ISTANBUL, 'https://izmireczaciodasi.org.tr', oda(ERZURUM, 'nobetci-eczaneler/36'), oda(KASTAMONU, 'nobetci-eczaneler/37'), oda('www.kayserieo.org.tr'), oda('www.kirklarelieo.org.tr'),
	oda('www.aksarayeo.org.tr'), oda('www.kocaelieo.org.tr'), 'https://konyanobetcieczaneleri.com/', oda('www.kutahyaeo.org.tr'), oda('www.malatyaeczaciodasi.org.tr'), oda('www.manisaeczaciodasi.org.tr'), oda('www.kahramanmaraseo.org.tr'), oda('www.mardineczaciodasi.org.tr'), oda('www.muglaeczaciodasi.org.tr'), oda(BATMAN, 'nobetci-eczaneler/49'),
	oda('nevsehireo.org.tr', 'nobetci-eczane'), oda('neo.org.tr'), oda('ordueczaciodasi.org.tr', 'nobetci-eczaneler/'), oda('rizeeczaciodasi.org.tr', 'nobetci-eczane'), oda(SAKARYA, 'nobetci-eczaneler/54'), oda('samsuneczaciodasi.org.tr'), oda('siirteo.org.tr'), oda('samsuneczaciodasi.org.tr'), oda('sivaseo.org.tr'), oda('www.teo.org.tr'),
	oda('tokateo.org', 'NobetciEczane.aspx'), oda(TRABZON, 'nobetci-eczaneler/61'), oda(ELAZIG, 'nobetci-eczaneler/tunceli'), 'https://www.sanliurfaeo.org.tr/', oda('usakeczaciodasi.org.tr', 'usak-nobetci-eczaneler'), oda(VAN), oda('www.yozgateo.org.tr'), oda('www.zeo.org.tr'), oda('www.aksarayeo.org.tr'), oda(ERZURUM, 'nobetci-eczaneler/69'),
	oda('karamaneo.org.tr', 'nobet-listesi'), oda('www.aeo.org.tr'), oda(BATMAN, 'nobetci-eczaneler/72'), oda('sirnakeo.org.tr'), oda('www.zeo.org.tr'), oda(ERZURUM, 'nobetci-eczaneler/75'), oda(ERZURUM, 'nobetci-eczaneler/76'), ISTANBUL, oda(KASTAMONU, 'nobetci-eczaneler/78'), oda('www.gaziantepeo.org.tr'), oda('www.osmaniyeeczaciodasi.org.tr'), oda('duzceeo.org'),
];
/* İstanbul odası (Yalova da onundur) ilçeyi numarayla açar */
const NO: Record<string, number> = { adalar: 1, avcilar: 2, bagcilar: 3, bakirkoy: 4, bahcelievler: 5, bayrampasa: 6, besiktas: 7, beykoz: 8, beyoglu: 9, buyukcekmece: 10, catalca: 11, eyupsultan: 13, esenler: 14, fatih: 15, gaziosmanpasa: 16, gungoren: 17, kadikoy: 18, kagithane: 19, kartal: 20, kucukcekmece: 21, maltepe: 22, pendik: 23, sariyer: 24, silivri: 25, sultanbeyli: 26, sile: 27, sisli: 28, tuzla: 29, umraniye: 30, uskudar: 31, zeytinburnu: 33, arnavutkoy: 34, beylikduzu: 35, esenyurt: 36, sultangazi: 37, atasehir: 38, basaksehir: 39, cekmekoy: 40, sancaktepe: 41, 'yalova-merkez': 32, 'yalova-altinova': 42, 'yalova-armutlu': 43, 'yalova-cinarcik': 44, 'yalova-ciftlikkoy': 45, 'yalova-termal': 46 };
export const EDEVLET = 'https://www.turkiye.gov.tr/saglik-titck-nobetci-eczane-sorgulama';
/** Eczacı odasının sayfası; İstanbul ve Yalova'da doğrudan ilçe açılır. */
export function resmi(il: number, ilce = ''): string { const k = NO[(il === 77 ? 'yalova-' : '') + sade(ilce)]; return ODA[il - 1] === ISTANBUL && k ? `${ISTANBUL}?ilce=${k}` : ODA[il - 1] ?? EDEVLET; }

/* ---- gösterim ---- */
/** Şu an: 'acik' nöbette, 'sonra' henüz başlamadı, 'bitti' bu geceki nöbeti bitti, 'icap' telefonla çağrılır. */
export const durum = (e: Eczane, t: number): 'acik' | 'sonra' | 'bitti' | 'icap' => (t >= e.bit ? 'bitti' : e.icap ? 'icap' : t < e.bas ? 'sonra' : 'acik');
/** Gece bitmeden kapanan (sabaha en az üç saat kala). */
export const erken = (e: Eczane, gun: string): boolean => e.bit < nobetSonu(gun) - 3 * SAAT;
/** Bütün gece açık olanlar önce; sonra erken kapananlar, telefonla çağrılanlar, bitenler. Uzaklık verilirse nöbette olanlar ona göre sıralanır. */
export function sira(l: Eczane[], t: number, uzaklik?: (e: Eczane) => number): Eczane[] {
	const g = nobetGunu(t), d = { acik: 0, sonra: 0, icap: 1, bitti: 2 } as const, u = (a: Eczane, b: Eczane): number => { if (!uzaklik) return +erken(a, g) - +erken(b, g); const p = uzaklik(a), q = uzaklik(b); return p === q ? 0 : p - q; };
	return [...l].sort((a, b) => d[durum(a, t)] - d[durum(b, t)] || u(a, b) || a.ilce.localeCompare(b.ilce, 'tr') || a.ad.localeCompare(b.ad, 'tr'));
}
