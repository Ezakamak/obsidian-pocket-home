import { sade } from './html.ts';
/** 81 il, plaka sırasıyla: ILLER[33] İstanbul (plaka 34). */
export const ILLER = 'Adana Adıyaman Afyonkarahisar Ağrı Amasya Ankara Antalya Artvin Aydın Balıkesir Bilecik Bingöl Bitlis Bolu Burdur Bursa Çanakkale Çankırı Çorum Denizli Diyarbakır Edirne Elazığ Erzincan Erzurum Eskişehir Gaziantep Giresun Gümüşhane Hakkari Hatay Isparta Mersin İstanbul İzmir Kars Kastamonu Kayseri Kırklareli Kırşehir Kocaeli Konya Kütahya Malatya Manisa Kahramanmaraş Mardin Muğla Muş Nevşehir Niğde Ordu Rize Sakarya Samsun Siirt Sinop Sivas Tekirdağ Tokat Trabzon Tunceli Şanlıurfa Uşak Van Yozgat Zonguldak Aksaray Bayburt Karaman Kırıkkale Batman Şırnak Bartın Ardahan Iğdır Yalova Karabük Kilis Osmaniye Düzce'.split(' ');
export const ilAdi = (plaka: number): string => ILLER[plaka - 1] ?? '';
/** Serbest yazılmış yer adından plaka: "Kadıköy, İstanbul, Türkiye" → 34. Bulunamazsa 0. */
export function ilBul(ad: string): number { for (const p of ad.split(',').map(sade).filter(Boolean).reverse()) { const i = ILLER.findIndex((x) => sade(x) === p); if (i >= 0) return i + 1; } return 0; }
