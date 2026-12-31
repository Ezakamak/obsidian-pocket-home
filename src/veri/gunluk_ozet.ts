/*
 * Günlük notlardan çıkan özetler: alışkanlık serisi, aylık harcama. Obsidian'a ve ekrana bağlı değildir.
 * Her sayı notlardaki satırlardan hesaplanır; kayıt yoksa sayı yerine null döner, tahmin yapılmaz.
 */
import type { Harcama } from './gunluk.ts';

/** Üst üste gün sayısı. g: bugünden geriye. Bugün henüz işaretlenmediyse seri dünden sayılır, gün bitmeden bozulmaz.
 *  dayandi: seri eldeki en eski güne ulaştı; gerçek uzunluğu için daha eskiye bakmak gerekir. */
export function seri(g: readonly unknown[]): { n: number; dayandi: boolean } {
	let i = g[0] ? 0 : 1, n = 0;
	for (; i < g.length && g[i]; i++) n++;
	return { n, dayandi: n > 0 && i >= g.length };
}

const kurus = (n: number): number => Math.round(n * 100) / 100, topla = (l: readonly number[]): number => kurus(l.reduce((a, x) => a + x, 0));
export interface Kalem { ad: string; tutar: number; adet: number }
export interface AyOzeti { yil: number; ay: number; toplam: number; gunler: number[]; kalemler: Kalem[] }
export type GunHarcama = (yil: number, ay: number, gun: number) => readonly Harcama[];

/** Bir ayın günlük toplamları ve kalemleri. son: bu günden sonrası sayılmaz. "market" ile "Market" aynı kalemdir (İngilizcede "Ice" ile "ice" de), en son yazılışı gösterilir. */
export function ayOzeti(yil: number, ay: number, al: GunHarcama, son = 31): AyOzeti {
	const k = new Map<string, Kalem>(), gunler = Array.from({ length: new Date(yil, ay + 1, 0).getDate() }, (_, i) => {
		const l = i < son ? al(yil, ay, i + 1) : [];
		for (const h of l) { const ad = h.ad.trim(), a = ad.toLocaleLowerCase('tr').replace(/ı/g, 'i'), o = k.get(a); k.set(a, { ad, tutar: kurus((o?.tutar ?? 0) + h.tutar), adet: (o?.adet ?? 0) + 1 }); }
		return topla(l.map((h) => h.tutar));
	});
	return { yil, ay, toplam: topla(gunler), gunler, kalemler: [...k.values()].sort((a, b) => b.tutar - a.tutar || b.adet - a.adet) };
}
export interface HarcamaOzeti {
	bu: AyOzeti; gecen: AyOzeti;
	/** Geçen ayın aynı gününe göre fark; geçen ay hiç kayıt yoksa null. */
	fark: number | null;
	/** Bütçe varsa kalan (aşıldıysa eksi), bugün dâhil kalan gün ve bir güne düşen pay (aşağı yuvarlanır). */
	kalan: number | null; kalanGun: number; pay: number | null;
	/** Ayın ilk gününden bugüne günlük ortalama. */
	ortalama: number;
}
export function harcamaOzeti(bugun: Date, butce: number, al: GunHarcama): HarcamaOzeti {
	const g = bugun.getDate(), o = new Date(bugun.getFullYear(), bugun.getMonth() - 1, 1), bu = ayOzeti(bugun.getFullYear(), bugun.getMonth(), al, g), gecen = ayOzeti(o.getFullYear(), o.getMonth(), al);
	const kalan = butce > 0 ? kurus(butce - bu.toplam) : null, kalanGun = bu.gunler.length - g + 1;
	return { bu, gecen, fark: gecen.toplam ? kurus(bu.toplam - topla(gecen.gunler.slice(0, g))) : null, kalan, kalanGun, pay: kalan !== null && kalan > 0 ? Math.floor(kalan / kalanGun) : null, ortalama: Math.round(bu.toplam / g) };
}
