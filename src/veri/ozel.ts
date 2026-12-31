/* Özel günler. Ülke günleri gunler.json'dan (2026-2036), uluslararası ve sevilen günler aşağıdaki listeden. */
import { ingilizce } from '../dil.ts';
import veri from './gunler.json' with { type: 'json' };
interface Veri { y0: number; y1: number; ad: string[]; en: (string | 0)[]; u: Record<string, (number | (number | number[])[])[][]> }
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
const ULUS_EN: Record<string, string> = {
	'0104': 'World Braille Day', '0124': 'International Day of Education', '0126': 'International Day of Clean Energy', '0127': 'Holocaust Remembrance Day',
	'0202': 'World Wetlands Day', '0204': 'World Cancer Day', '0210': 'World Pulses Day', '0211': 'Day of Women and Girls in Science', '0213': 'World Radio Day', '0214': "Valentine's Day", '0217': 'World Cat Day (Europe)', '0220': 'World Day of Social Justice', '0221': 'International Mother Language Day',
	'0303': 'World Wildlife Day', '0308': "International Women's Day", '0314': 'Pi Day and International Day of Mathematics', '0320': 'International Day of Happiness', '0321': 'World Poetry, Forest and Down Syndrome Day', '0322': 'World Water Day', '0323': 'World Meteorological Day', '0324': 'World Tuberculosis Day', '0327': 'World Theatre Day',
	'0401': "April Fools' Day", '0402': 'World Autism Awareness Day', '0407': 'World Health Day', '0412': 'International Day of Human Space Flight', '0415': 'World Art Day', '0418': 'International Day for Monuments and Sites', '0422': 'Earth Day', '0423': 'World Book and Copyright Day', '0425': 'World Malaria Day', '0426': 'World Intellectual Property Day', '0428': 'World Day for Safety and Health at Work', '0429': 'International Dance Day', '0430': 'International Jazz Day',
	'0503': 'World Press Freedom Day', '0504': 'Star Wars Day', '0508': 'World Red Cross and Red Crescent Day', '0512': 'International Nurses Day', '0515': 'International Day of Families', '0516': 'International Day of Light', '0517': 'World Telecommunication Day', '0518': 'International Museum Day', '0520': 'World Bee Day', '0521': 'Cultural Diversity Day and International Tea Day', '0522': 'International Day for Biological Diversity', '0525': 'Towel Day and World Football Day', '0531': 'World No Tobacco Day',
	'0601': 'World Milk Day', '0603': 'World Bicycle Day', '0605': 'World Environment Day', '0608': 'World Oceans Day', '0612': 'World Day Against Child Labour', '0614': 'World Blood Donor Day', '0617': 'World Day to Combat Desertification', '0620': 'World Refugee Day', '0621': 'World Music Day and Yoga Day', '0626': 'International Day Against Drug Abuse', '0630': 'International Asteroid Day',
	'0707': 'World Chocolate Day', '0711': 'World Population Day', '0717': 'World Emoji Day', '0718': 'Nelson Mandela International Day', '0720': 'World Chess Day and International Moon Day', '0728': 'World Hepatitis Day', '0729': 'International Tiger Day', '0730': 'International Day of Friendship',
	'0808': 'International Cat Day', '0809': "International Day of the World's Indigenous Peoples", '0812': 'International Youth Day', '0819': 'World Humanitarian Day and World Photography Day', '0826': 'International Dog Day', '0829': 'International Day against Nuclear Tests',
	'0905': 'International Day of Charity', '0908': 'International Literacy Day', '0910': 'World Suicide Prevention Day', '0915': 'International Day of Democracy', '0916': 'Ozone Layer Day', '0921': 'International Day of Peace', '0922': 'Car-Free Day', '0923': 'International Day of Sign Languages', '0926': 'European Day of Languages', '0927': 'World Tourism Day', '0928': 'Access to Information Day', '0929': 'World Heart Day', '0930': 'International Translation Day',
	'1001': 'Day of Older Persons, Coffee Day and Music Day', '1002': 'International Day of Non-Violence', '1004': 'World Animal Day', '1005': "World Teachers' Day", '1009': 'World Post Day', '1010': 'World Mental Health Day', '1011': 'International Day of the Girl Child', '1015': 'International Day of Rural Women', '1016': 'World Food Day', '1017': 'Day for the Eradication of Poverty', '1024': 'United Nations Day', '1031': 'Halloween',
	'1102': 'Day to End Impunity for Crimes against Journalists', '1110': 'World Science Day', '1114': 'World Diabetes Day', '1116': 'International Day for Tolerance', '1119': "International Men's Day", '1120': "World Children's Day", '1121': 'World Television Day', '1125': 'Day for the Elimination of Violence against Women',
	'1201': 'World AIDS Day', '1202': 'International Day for the Abolition of Slavery', '1203': 'International Day of Persons with Disabilities', '1205': 'World Soil Day and Volunteer Day', '1209': 'International Anti-Corruption Day', '1210': 'Human Rights Day', '1211': 'International Mountain Day', '1218': 'International Migrants Day', '1221': 'World Basketball Day', '1224': 'Christmas Eve', '1231': "New Year's Eve",
};
/** Resmî tatil olmayan, Türkiye'de bilinen günler. */
const TR_EN: Record<string, string> = { '0314': 'Medicine Day', '0318': 'Çanakkale Victory and Martyrs Day', '0410': 'Start of Police Week', '0701': 'Maritime and Cabotage Day', '0926': 'Turkish Language Day', '1006': 'Liberation of Istanbul', '1013': 'Ankara becomes the capital', '1110': 'Atatürk Memorial Day', '1124': "Teachers' Day", '1227': "Atatürk's arrival in Ankara" };
const TR: Record<string, string> = { '0314': 'Tıp Bayramı', '0318': "Çanakkale Zaferi ve Şehitleri Anma Günü", '0410': 'Polis Haftası başlangıcı', '0701': 'Denizcilik ve Kabotaj Bayramı', '0926': 'Türk Dil Bayramı', '1006': "İstanbul'un Kurtuluşu", '1013': "Ankara'nın Başkent Oluşu", '1110': "Atatürk'ü Anma Günü", '1124': 'Öğretmenler Günü', '1227': "Atatürk'ün Ankara'ya Gelişi" };
/** [ay, haftanın günü (0 pazar), kaçıncı, ad, İngilizcesi] */
const KAYAN: [number, number, number, string, string][] = [[5, 0, 2, 'Anneler Günü', "Mother's Day"], [6, 0, 3, 'Babalar Günü', "Father's Day"], [5, 2, 1, 'Dünya Astım Günü', "World Asthma Day"], [10, 1, 1, 'Dünya Konut ve Mimarlık Günü', "World Habitat Day and World Architecture Day"], [11, 4, 3, 'Dünya Felsefe Günü', "World Philosophy Day"], [11, 0, 3, 'Trafik Kazası Kurbanlarını Anma Günü', "Day of Remembrance for Road Traffic Victims"], [11, 5, 4, 'Kara Cuma', "Black Friday"]];

const yillar = new Map<string, Map<string, Map<string, Ozel>>>();
function yil(y: number): Map<string, Map<string, Ozel>> {
	const an = y + (ingilizce() ? 'e' : 't');
	let g = yillar.get(an);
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
				const i_ = e[0] as number, ad = (ingilizce() && V.en[i_]) || V.ad[i_]!, m = g.get(k) ?? new Map<string, Ozel>(), o = m.get(ad);
				g.set(k, m);
				if (!o) m.set(ad, { ad, resmi: e[1] === 0, ulkeler: [u] });
				else { if (!o.ulkeler.includes(u)) o.ulkeler.push(u); o.resmi ||= e[1] === 0; }
			}
		}
	}
	yillar.set(an, g);
	return g;
}
/** O gün dünyada kutlananlar, en çok ülkeden en aza. */
export const dunyada = (gun: string): Ozel[] => [...(yil(Number(gun.slice(0, 4))).get(gun)?.values() ?? [])].sort((a, b) => b.ulkeler.length - a.ulkeler.length || a.ad.localeCompare(b.ad));
/** Seçili ülkelerin günleri. */
export function ulkede(gun: string, ulkeler: string[]): { ad: string; resmi: boolean }[] {
	const o = dunyada(gun).filter((x) => x.ulkeler.some((u) => ulkeler.includes(u))).map(({ ad, resmi }) => ({ ad, resmi })), t = ulkeler.includes('TR') ? (ingilizce() ? TR_EN : TR)[gun.slice(5, 7) + gun.slice(8)] : undefined;
	if (t) o.push({ ad: t, resmi: false });
	return o;
}
export function uluslararasi(gun: string): string[] {
	const [y, a, d] = gun.split('-').map(Number) as [number, number, number], h = new Date(Date.UTC(y, a - 1, d)).getUTCDay(), o = KAYAN.filter((k) => k[0] === a && k[1] === h && Math.ceil(d / 7) === k[2]).map((k) => k[ingilizce() ? 4 : 3]), s = (ingilizce() ? ULUS_EN : ULUS)[iki(a) + iki(d)];
	return s ? [s, ...o] : o;
}
/** Seçili ülkelerde sıradaki resmî tatil; bir yıl içinde yoksa null. */
export function siradaki(bugun: string, ulkeler: string[]): { ad: string; gun: number } | null {
	const [y, a, d] = bugun.split('-').map(Number) as [number, number, number];
	for (let i = 1; i <= 366; i++) { const r = ulkede(iso(new Date(Date.UTC(y, a - 1, d + i))), ulkeler).find((x) => x.resmi); if (r) return { ad: r.ad, gun: i }; }
	return null;
}
