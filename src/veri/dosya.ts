/*
 * Kasadaki dosyanın türü ve kartta gösterilecek özeti. Obsidian'a bağlı değildir.
 * Çizim (Excalidraw), pano (Kanban), tuval (.canvas) ve tablo (.base) kendi eklentisinin biçimidir: yalnız okunur, ham verisi hiç gösterilmez.
 */
import { gez, notOzeti } from './gunluk.ts';
import { alan, dizi, jsonOku, yaziya } from './json.ts';
import { kuyruk } from './kuyruk.ts';

export type Tur = '' | 'cizim' | 'pano' | 'tuval' | 'tablo';
const UZANTI: Record<string, Tur> = { md: '', excalidraw: 'cizim', canvas: 'tuval', base: 'tablo' };
/** Son notlarda ve klasörlerde görünen dosyalar. */
export const gorunur = (uzanti: string): boolean => Object.hasOwn(UZANTI, uzanti);
export const turu = (uzanti: string, ad: string, fm?: Record<string, unknown> | null): Tur => UZANTI[uzanti] || (fm?.['excalidraw-plugin'] !== undefined || /\.excalidraw$/i.test(ad) ? 'cizim' : fm?.['kanban-plugin'] !== undefined ? 'pano' : '');
export const temizAd = (ad: string): string => ad.replace(/\.excalidraw$/i, '') || ad;
/** Çizimin yanına kendiliğinden kaydedilen resmin olabileceği yollar, en uygunu önce. Zeminimiz koyudur: koyu tema için olan varsa o. */
export function onizlemeler(yol: string): { yol: string; koyu: boolean }[] {
	const b = yol.replace(/\.(?:md|excalidraw)$/i, ''), k = [...new Set([`${b.replace(/\.excalidraw$/i, '')}.excalidraw`, b.replace(/\.excalidraw$/i, '')])];
	return ['.dark', '', '.light'].flatMap((t) => k.flatMap((x) => ['svg', 'png'].map((u) => ({ yol: `${x}${t}.${u}`, koyu: t === '.dark' }))));
}

const kisa = (l: string[], n = 5): string => l.filter(Boolean).slice(0, n).join('\n').slice(0, 240);
/** Çizimin arkasındaki not, o da yoksa çizimin içindeki yazılar. */
function cizimOzeti(m: string): string {
	const o = notOzeti(m); if (o) return o;
	const l = m.split(/\r?\n/), y: string[] = [];
	for (let i = kuyruk(l), ic = false; i < l.length && y.length < 5; i++) {
		const s = l[i]!.trim();
		if (/^#{1,6}\s/.test(s)) { if (ic) break; ic = /^#+\s+Text Elements$/i.test(s); } else if (ic && s === '%%') break; else if (ic) y.push(s.replace(/\s*\^[\w-]{6,}$/, ''));
	}
	return kisa(y);
}
/** Sütunlar ve kart sayıları. baslik: sütun adı ve satırı; kart: en dıştaki madde satırları. */
export const sutunlar = (baslik: { ad: string; satir: number }[], kart: number[], son = Infinity): { ad: string; n: number }[] => baslik.filter((b) => b.satir < son).map((b, i, l) => ({ ad: b.ad.replace(/\s*\(\d+\)$/, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]|[*_`]/g, '$1').trim(), n: kart.filter((k) => k > b.satir && k < (l[i + 1]?.satir ?? son)).length })).filter((b) => b.ad);
function panoOzeti(m: string): string {
	const b: { ad: string; satir: number }[] = [], k: number[] = [];
	for (const g of gez(m)) if (g.duzey < 0) b.push({ ad: g.baslik, satir: g.i }); else if (/^[-*+]\s/.test(g.s)) k.push(g.i);
	return kisa(sutunlar(b, k).map((q) => `${q.ad} ${q.n}`));
}
function tuvalOzeti(m: string): string {
	if (m.length > 4e5) return '';
	const ad = (y: string): string => temizAd(y.split('/').pop()!.replace(/\.[^.]+$/, ''));
	return kisa(dizi(alan(jsonOku(m), 'nodes')).map((n) => { const t = yaziya(alan(n, 'type')); return t === 'text' ? notOzeti(yaziya(alan(n, 'text'))).split('\n')[0]! : t === 'file' ? ad(yaziya(alan(n, 'file'))) : t === 'group' ? yaziya(alan(n, 'label')) : ''; }));
}
/** .base dosyası YAML'dır; yalnız görünümlerin adları okunur. */
const tabloOzeti = (m: string): string => { const i = m.search(/^views:/m); return i < 0 ? '' : kisa([...m.slice(i).matchAll(/^\s{2,}(?:-\s+)?name:\s*(.+?)\s*$/gm)].map((q) => q[1]!.replace(/^(["'])(.*)\1$/, '$2'))); };
/** Yazısı olmayan notta özellikler, o da yoksa kodun ilk satırları. */
function bosOzet(m: string): string {
	const l = m.split(/\r?\n/), y: string[] = [], son = l[0]?.trimEnd() === '---' ? l.findIndex((s, i) => i > 0 && s.trimEnd() === '---') : -1;
	let liste = false;
	for (const s of l.slice(1, Math.max(1, son))) {
		const q = /^([^\s:#-][^:]*):\s*(.*)$/.exec(s), e = /^\s*-\s+(.+)$/.exec(s), de = (x: string): string => x.trim().replace(/^\[(?!\[)(.*)\]$/, '$1').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/^(["'])(.*)\1$/, '$2');
		if (q) { liste = !/^(?:cssclass(?:es)?|alias(?:es)?|u?id|position|publish|permalink)$|-plugin$/i.test(q[1]!); if (liste) y.push(`${q[1]}: ${de(q[2]!)}`); } else if (e && liste && y.length) y[y.length - 1] += `${y.at(-1)!.endsWith(': ') ? '' : ', '}${de(e[1]!)}`;
	}
	const o = y.filter((s) => !/:\s*$/.test(s)); if (o.length) return kisa(o);
	const a = l.findIndex((s, i) => i > son && /^\s{0,3}(?:`{3,}|~{3,})/.test(s)); if (a < 0) return '';
	const z = l.findIndex((s, i) => i > a && /^\s{0,3}(?:`{3,}|~{3,})\s*$/.test(s));
	return kisa(l.slice(a + 1, z < 0 ? undefined : z).map((s) => s.trim()));
}
/** Kartta gösterilecek birkaç satır. Büyük çizimin yalnız başı okunur: yazılar oradadır. */
export const dosyaOzeti = (m: string, t: Tur, uzanti = 'md'): string => (t === 'cizim' ? (uzanti === 'md' ? cizimOzeti(m.slice(0, 6e4)) : '') : t === 'pano' ? panoOzeti(m) : t === 'tuval' ? tuvalOzeti(m) : t === 'tablo' ? tabloOzeti(m) : notOzeti(m) || bosOzet(m));
