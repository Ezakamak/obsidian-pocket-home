/*
 * Günlük notun klasörü, adı ve şablonu. Obsidian'a bağlı değildir.
 * Periodic Notes günlük notları yönetiyorsa onun ayarı geçerlidir (Calendar ve öbür eklentiler de öyle yapar), yoksa Obsidian'ın kendi "Günlük notlar" ayarı.
 */
import { alan, dizi } from './json.ts';

/** pn: ayar Periodic Notes'tan geldi */
export interface GunlukAyar { klasor: string; bicim: string; sablon: string; pn: boolean }
const yazi = (x: unknown): string => (typeof x === 'string' ? x.trim() : '');
/** 1.0 denemesinde ayar bir svelte deposudur: değeri abone olununca hemen gelir. */
function deger(x: unknown): unknown {
	const o = x as { subscribe?: (f: (v: unknown) => void) => unknown } | null | undefined;
	if (typeof o?.subscribe !== 'function') return x;
	let v: unknown;
	const b = o.subscribe((y) => { v = y; });
	if (typeof b === 'function') (b as () => void)(); else (b as { unsubscribe?: () => void } | undefined)?.unsubscribe?.();
	return v;
}
/** periyodik: eklentinin nesnesi (kapalıysa boş), oz: çekirdek eklentinin seçenekleri. */
export function gunlukAyar(periyodik: unknown, oz: unknown): GunlukAyar {
	try {
		const a = deger(alan(periyodik, 'settings')), set = dizi(alan(a, 'calendarSets')), et = alan(a, 'activeCalendarSet');
		/* 0.0.17: settings.daily. 1.0 denemesi: seçili takvim kümesinin "day" bölümü; eski "daily" orada da durur ama artık geçersizdir */
		const g = set.length ? alan(set.find((s) => alan(s, 'id') === et) ?? set[0], 'day') : alan(a, 'daily');
		if (alan(g, 'enabled')) return { klasor: yazi(alan(g, 'folder')), bicim: yazi(alan(g, 'format')) || 'YYYY-MM-DD', sablon: yazi(alan(g, 'template')) || yazi(alan(g, 'templatePath')), pn: true };
	} catch (e) { console.error('Pocket Home, Periodic Notes', e); }
	return { klasor: yazi(alan(oz, 'folder')), bicim: yazi(alan(oz, 'format')) || 'YYYY-MM-DD', sablon: yazi(alan(oz, 'template')), pn: false };
}
