/* Özel günler. Ülke günleri gunler.json'dan (2026-2036), uluslararası ve sevilen günler aşağıdaki listeden. */
import veri from './gunler.json' with { type: 'json' };
interface Veri { y0: number; y1: number; ad: string[]; u: Record<string, (number | (number | number[])[])[][]> }
const V = veri as unknown as Veri;
export interface Ozel { ad: string; resmi: boolean; ulkeler: string[] }
export const ULKELER = Object.keys(V.u);
const iki = (n: number): string => String(n).padStart(2, '0');
const iso = (d: Date): string => `${d.getUTCFullYear()}-${iki(d.getUTCMonth() + 1)}-${iki(d.getUTCDate())}`;

/** Her yıl aynı gün. */
const ULUS: Record<string, string> = {
	'0104': 'Dünya Braille Günü', '0124': 'Uluslararası Eğitim Günü', '0126': 'Uluslararası Temiz Enerji Günü', '0127': 'Holokost Kurbanlarını Anma Günü',
	'0202': 'Dünya Sulak Alanlar Günü', '0204': 'Dünya Kanser Günü', '0210': 'Dünya Bakliyat Günü', '0211': 'Bilimde Kadınlar ve Kız Çocukları Günü', '0213': 'Dünya Radyo Günü', '0214': 'Sevgililer Günü', '0217': 'Dünya Kediler Günü (Avrupa)', '0220': 'Dünya Sosyal Adalet Günü', '0221': 'Uluslararası Ana Dili Günü',
	'0303': 'Dünya Yaban Hayatı Günü', '0308': 'Dünya Kadınlar Günü', '0314': 'Pi Günü ve Dünya Matematik Günü', '0320': 'Dünya Mutluluk Günü', '0321': 'Dünya Şiir, Orman ve Down Sendromu Günü', '0322': 'Dünya Su Günü', '0323': 'Dünya Meteoroloji Günü', '0324': 'Dünya Verem Günü', '0327': 'Dünya Tiyatro Günü',
	'0401': 'Şaka Günü (1 Nisan)', '0402': 'Dünya Otizm Farkındalık Günü', '0407': 'Dünya Sağlık Günü', '0412': 'Uluslararası İnsanlı Uzay Uçuşu Günü', '0415': 'Dünya Sanat Günü', '0418': 'Uluslararası Anıtlar ve Sitler Günü', '0422': 'Dünya Günü (Yeryüzü)', '0423': 'Dünya Kitap ve Telif Hakkı Günü', '0425': 'Dünya Sıtma Günü', '0426': 'Dünya Fikrî Mülkiyet Günü', '0428': 'İş Sağlığı ve Güvenliği Günü', '0429': 'Dünya Dans Günü', '0430': 'Uluslararası Caz Günü',
	'0503': 'Dünya Basın Özgürlüğü Günü', '0504': 'Yıldız Savaşları Günü', '0508': 'Dünya Kızılhaç ve Kızılay Günü', '0512': 'Dünya Hemşireler Günü', '0515': 'Uluslararası Aile Günü', '0516': 'Uluslararası Işık Günü', '0517': 'Dünya Telekomünikasyon Günü', '0518': 'Uluslararası Müzeler Günü', '0520': 'Dünya Arı Günü', '0521': 'Kültürel Çeşitlilik ve Uluslararası Çay Günü', '0522': 'Biyolojik Çeşitlilik Günü', '0525': 'Havlu Günü ve Dünya Futbol Günü', '0531': 'Dünya Tütünsüz Günü',
	'0601': 'Dünya Süt Günü', '0603': 'Dünya Bisiklet Günü', '0605': 'Dünya Çevre Günü', '0608': 'Dünya Okyanuslar Günü', '0612': 'Çocuk İşçiliğiyle Mücadele Günü', '0614': 'Dünya Kan Bağışçıları Günü', '0617': 'Çölleşmeyle Mücadele Günü', '0620': 'Dünya Mülteciler Günü', '0621': 'Dünya Müzik ve Yoga Günü', '0626': 'Uyuşturucuyla Mücadele Günü', '0630': 'Uluslararası Asteroit Günü',
	'0707': 'Dünya Çikolata Günü', '0711': 'Dünya Nüfus Günü', '0717': 'Dünya Emoji Günü', '0718': 'Nelson Mandela Günü', '0720': 'Dünya Satranç ve Ay Günü', '0728': 'Dünya Hepatit Günü', '0729': 'Dünya Kaplanlar Günü', '0730': 'Uluslararası Dostluk Günü',
	'0808': 'Dünya Kediler Günü', '0809': 'Dünya Yerli Halklar Günü', '0812': 'Uluslararası Gençlik Günü', '0819': 'Dünya İnsani Yardım ve Fotoğraf Günü', '0826': 'Dünya Köpekler Günü', '0829': 'Nükleer Denemelere Karşı Uluslararası Gün',
	'0905': 'Uluslararası Yardımseverlik Günü', '0908': 'Uluslararası Okuryazarlık Günü', '0910': 'Dünya İntiharı Önleme Günü', '0915': 'Uluslararası Demokrasi Günü', '0916': 'Ozon Tabakasını Koruma Günü', '0921': 'Uluslararası Barış Günü', '0922': 'Otomobilsiz Gün', '0923': 'Uluslararası İşaret Dilleri Günü', '0926': 'Avrupa Diller Günü', '0927': 'Dünya Turizm Günü', '0928': 'Bilgiye Erişim Günü', '0929': 'Dünya Kalp Günü', '0930': 'Uluslararası Çeviri Günü',
	'1001': 'Dünya Yaşlılar, Kahve ve Müzik Günü', '1002': 'Uluslararası Şiddete Hayır Günü', '1004': 'Dünya Hayvanları Koruma Günü', '1005': 'Dünya Öğretmenler Günü', '1009': 'Dünya Posta Günü', '1010': 'Dünya Ruh Sağlığı Günü', '1011': 'Dünya Kız Çocukları Günü', '1015': 'Dünya Kadın Çiftçiler Günü', '1016': 'Dünya Gıda Günü', '1017': 'Yoksulluğun Ortadan Kaldırılması Günü', '1024': 'Birleşmiş Milletler Günü', '1031': 'Cadılar Bayramı',
	'1102': 'Gazetecilere Karşı Suçlara Hayır Günü', '1110': 'Dünya Bilim Günü', '1114': 'Dünya Diyabet Günü', '1116': 'Uluslararası Hoşgörü Günü', '1119': 'Dünya Erkekler Günü', '1120': 'Dünya Çocuk Günü', '1121': 'Dünya Televizyon Günü', '1125': 'Kadına Yönelik Şiddete Karşı Mücadele Günü',
	'1201': 'Dünya AIDS Günü', '1202': 'Köleliğin Kaldırılması Günü', '1203': 'Dünya Engelliler Günü', '1205': 'Dünya Toprak ve Gönüllüler Günü', '1209': 'Yolsuzlukla Mücadele Günü', '1210': 'İnsan Hakları Günü', '1211': 'Uluslararası Dağlar Günü', '1218': 'Uluslararası Göçmenler Günü', '1221': 'Dünya Basketbol Günü', '1224': 'Noel Arifesi', '1231': 'Yılbaşı gecesi',
};
/** Resmî tatil olmayan, Türkiye'de bilinen günler. */
const TR: Record<string, string> = { '0314': 'Tıp Bayramı', '0318': "Çanakkale Zaferi ve Şehitleri Anma Günü", '0410': 'Polis Haftası başlangıcı', '0701': 'Denizcilik ve Kabotaj Bayramı', '0926': 'Türk Dil Bayramı', '1006': "İstanbul'un Kurtuluşu", '1013': "Ankara'nın Başkent Oluşu", '1110': "Atatürk'ü Anma Günü", '1124': 'Öğretmenler Günü', '1227': "Atatürk'ün Ankara'ya Gelişi" };
/** [ay, haftanın günü (0 pazar), kaçıncı, ad, yalnız bu ülke] */
const KAYAN: [number, number, number, string, string?][] = [[5, 0, 2, 'Anneler Günü'], [6, 0, 3, 'Babalar Günü'], [5, 2, 1, 'Dünya Astım Günü'], [10, 1, 1, 'Dünya Konut ve Mimarlık Günü'], [11, 4, 3, 'Dünya Felsefe Günü'], [11, 0, 3, 'Trafik Kazası Kurbanlarını Anma Günü'], [11, 5, 4, 'Kara Cuma']];

const yillar = new Map<number, Map<string, Map<string, Ozel>>>();
function yil(y: number): Map<string, Map<string, Ozel>> {
	let g = yillar.get(y);
	if (g) return g;
	g = new Map();
	for (const [u, l] of Object.entries(V.u)) for (const e of l) for (const yy of [y - 1, y]) {
		const ham = e.slice(2), kayan = Array.isArray(ham[0]), v = kayan ? (yy < V.y0 || yy > V.y1 ? [] : [(ham[0] as (number | number[])[])[yy - V.y0]!].flat()) : (ham as number[]);
		for (const n of v) {
			if (!n) continue;
			const sure = Math.max(1, Math.floor(n / 1e4)), a = Math.floor((n % 1e4) / 100), d = n % 100;
			for (let i = 0; i < sure; i++) {
				const k = iso(new Date(Date.UTC(yy, a - 1, d + i)));
				if (!k.startsWith(String(y))) continue;
				const ad = V.ad[e[0] as number]!, m = g.get(k) ?? new Map<string, Ozel>(), o = m.get(ad);
				g.set(k, m);
				if (!o) m.set(ad, { ad, resmi: e[1] === 0, ulkeler: [u] });
				else { if (!o.ulkeler.includes(u)) o.ulkeler.push(u); o.resmi ||= e[1] === 0; }
			}
		}
	}
	yillar.set(y, g);
	return g;
}
/** O gün dünyada kutlananlar, en çok ülkeden en aza. */
export const dunyada = (gun: string): Ozel[] => [...(yil(Number(gun.slice(0, 4))).get(gun)?.values() ?? [])].sort((a, b) => b.ulkeler.length - a.ulkeler.length || a.ad.localeCompare(b.ad));
/** Seçili ülkelerin günleri. */
export function ulkede(gun: string, ulkeler: string[]): { ad: string; resmi: boolean }[] {
	const o = dunyada(gun).filter((x) => x.ulkeler.some((u) => ulkeler.includes(u))).map(({ ad, resmi }) => ({ ad, resmi })), t = ulkeler.includes('TR') ? TR[gun.slice(5, 7) + gun.slice(8)] : undefined;
	if (t) o.push({ ad: t, resmi: false });
	return o;
}
export function uluslararasi(gun: string): string[] {
	const [y, a, d] = gun.split('-').map(Number) as [number, number, number], h = new Date(Date.UTC(y, a - 1, d)).getUTCDay(), o = KAYAN.filter((k) => k[0] === a && k[1] === h && Math.ceil(d / 7) === k[2]).map((k) => k[3]), s = ULUS[iki(a) + iki(d)];
	return s ? [s, ...o] : o;
}
/** Seçili ülkelerde sıradaki resmî tatil; bir yıl içinde yoksa null. */
export function siradaki(bugun: string, ulkeler: string[]): { ad: string; gun: number } | null {
	const [y, a, d] = bugun.split('-').map(Number) as [number, number, number];
	for (let i = 1; i <= 366; i++) { const r = ulkede(iso(new Date(Date.UTC(y, a - 1, d + i))), ulkeler).find((x) => x.resmi); if (r) return { ad: r.ad, gun: i }; }
	return null;
}
