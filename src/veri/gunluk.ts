/*
 * Günlük not okuma ve yazma. Obsidian'a bağlı değildir: metin alır, metin döndürür.
 * Kural: yalnız ilgili satıra dokunulur, kullanıcının yazdığı başka hiçbir şey değişmez.
 */
import { kuyruk, panoMu } from './kuyruk.ts';
export interface Basliklar { plan: string; harcama: string; aliskanlik: string }
export const TR: Basliklar = { plan: 'Plan', harcama: 'Harcama', aliskanlik: 'Alışkanlık' };
export const EN: Basliklar = { plan: 'Plan', harcama: 'Spending', aliskanlik: 'Habits' };

/** Not öteki dilin başlığıyla yazılmışsa o kullanılır; dil değişince eski kayıtlar kaybolmaz, ikinci başlık açılmaz. */
export function uygun(metin: string, b: Basliklar): Basliklar {
	const v = new Set<string>(), o = b.harcama === TR.harcama ? EN : TR, s = { ...b };
	for (const g of gez(metin)) if (g.duzey < 0) v.add(g.baslik);
	for (const k of Object.keys(b) as (keyof Basliklar)[]) if (!v.has(b[k]) && v.has(o[k])) s[k] = o[k];
	return s;
}

export interface Harcama { satir: number; ham: string; ad: string; tutar: number }
export interface Aliskanlik { satir: number; ham: string; bitti: boolean; ad: string }
/** kutular: bütün onay kutuları, işareti ne olursa olsun; planda bunlar çözülür (gorev.ts). tarihli: alışkanlık ya da harcama başlığında, görevse ancak kendi tarihinde görünür. */
export interface Gun { kutular: { satir: number; ham: string; tarihli?: true }[]; harcamalar: Harcama[]; aliskanliklar: Aliskanlik[] }

const ALISKANLIK = /^\s*[-*+] \[(.)\] (.+?)\s*$/;
const KUTU = /^[\s>]*(?:[-*+]|\d+[.)])\s+\[.\]\s+\S/u;
/** İçinde tarih olabilecek satır. */
export const GUNLU = /\d{4}-\d{2}-\d{2}/;
const HARCAMA = /^\s*[-*+] (.+?):\s*(\d[\d.,]*)\s*(?:TL|₺|[A-Z]{3}|[$€£])?\s*$/;

/** "1.250,50", "1250.5" ve "1,250.50" aynı sayıya çıkar. */
export function sayi(s: string): number {
	const t = s.trim().replace(/\s/g, '');
	const v = t.lastIndexOf(','), n = t.lastIndexOf('.');
	let d: string;
	if (v >= 0 && n >= 0) d = v > n ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
	else if (v >= 0) d = t.split(',').length > 2 ? t.replace(/,/g, '') : t.replace(',', '.');
	else if (n >= 0 && /^\d{1,3}(\.\d{3})+$/.test(t)) d = t.replace(/\./g, '');
	else d = t;
	return /^-?\d+(\.\d+)?$/.test(d) ? Number(d) : NaN;
}

/** Satırları, kod bloğu ve frontmatter dışında kalanların başlığıyla birlikte gezer. Başka eklentinin notun sonundaki verisine girmez. */
export function* gez(metin: string): Generator<{ i: number; s: string; baslik: string; duzey: number }> {
	const l = metin.split('\n');
	const n = kuyruk(l);
	let baslik = '', duzey = 0, cit = '', i = 0;
	if (l[0]?.trimEnd() === '---') {
		const son = l.findIndex((s, k) => k > 0 && s.trimEnd() === '---');
		if (son > 0) i = son + 1;
	}
	for (; i < n; i++) {
		const s = (l[i] ?? '').replace(/\r$/, '');
		const f = /^\s{0,3}(`{3,}|~{3,})/.exec(s)?.[1];
		if (cit) { if (f && f[0] === cit[0] && f.length >= cit.length) cit = ''; continue; }
		if (f) { cit = f; continue; }
		const h = /^(#{1,6})\s+(.+?)\s*#*$/.exec(s);
		if (h) { baslik = h[2]!; duzey = h[1]!.length; yield { i, s, baslik, duzey: -duzey }; continue; }
		yield { i, s, baslik, duzey };
	}
}

export function oku(metin: string, b: Basliklar): Gun {
	const gun: Gun = { kutular: [], harcamalar: [], aliskanliklar: [] };
	for (const { i, s, baslik, duzey } of gez(metin)) {
		if (duzey < 0) continue;
		if ((baslik === b.harcama || baslik === b.aliskanlik) && GUNLU.test(s) && KUTU.test(s)) gun.kutular.push({ satir: i, ham: s, tarihli: true });
		if (baslik === b.harcama) {
			const m = HARCAMA.exec(s), t = m ? sayi(m[2]!) : NaN;
			if (m && Number.isFinite(t)) gun.harcamalar.push({ satir: i, ham: s, ad: m[1]!, tutar: t });
			continue;
		}
		/* Başka başlıklardaki görevler de sayılır. */
		if (baslik !== b.aliskanlik) { if (KUTU.test(s)) gun.kutular.push({ satir: i, ham: s }); continue; }
		const m = ALISKANLIK.exec(s);
		if (m) gun.aliskanliklar.push({ satir: i, ham: s, bitti: m[1] === 'x' || m[1] === 'X', ad: m[2]!.replace(/^(\d{1,2}:\d{2})\s+/, '$1 ') });
	}
	return gun;
}

/** Satırı başlığın sonuna ekler; başlık yoksa notun sonunda açar. */
export function ekle(metin: string, baslik: string, satir: string): string {
	const eol = metin.includes('\r\n') ? '\r\n' : '\n';
	const l = metin.split(/\r?\n/), t = kuyruk(l);
	/* çizimin ya da pano ayarının önüne yazılır, sonrası olduğu gibi kalır */
	if (t < l.length) { const b = ekle(l.slice(0, t).join(eol) + eol, baslik, satir); return b + (b.endsWith(eol + eol) ? '' : eol) + l.slice(t).join(eol); }
	let bas = -1, duzey = 0, son = l.length;
	for (const g of gez(metin)) {
		if (g.duzey >= 0) continue;
		if (bas < 0 && g.baslik === baslik) { bas = g.i; duzey = -g.duzey; }
		else if (bas >= 0 && -g.duzey <= duzey) { son = g.i; break; }
	}
	if (bas < 0) {
		const govde = metin.replace(/\s+$/, '');
		return (govde ? govde + eol + eol : '') + `## ${baslik}${eol}${satir}${eol}`;
	}
	/* Alt başlık varsa onun önüne: satır doğru başlığın altında kalsın. */
	for (const g of gez(metin)) if (g.duzey < 0 && g.i > bas && g.i < son) { son = g.i; break; }
	let k = son;
	while (k > bas + 1 && !l[k - 1]?.trim()) k--;
	l.splice(k, 0, satir);
	if (l[k + 1] !== undefined && /^#{1,6}\s/.test(l[k + 1]!)) l.splice(k + 1, 0, '');
	return l.join(eol) + (k === l.length - 1 ? eol : '');
}

/** Satır arada değiştiyse aynı metni arar; bulamazsa null döner, yanlış satıra yazılmaz. */
export function bul(l: string[], satir: number, ham: string): number {
	const ayni = (s?: string): boolean => (s ?? '').replace(/\r$/, '') === ham;
	if (ayni(l[satir])) return satir;
	const hepsi = l.map((s, i) => (ayni(s) ? i : -1)).filter((i) => i >= 0);
	return hepsi.length === 1 ? hepsi[0]! : -1;
}
/** Bir notun yapılacak satırları; başlık ve düz yazı atlanır. */
export function listeOku(metin: string): { t: string; ok: boolean; satir: number; ham: string }[] {
	const l = metin.split(/\r?\n/);
	return l.slice(0, kuyruk(l)).flatMap((ham, satir) => { const m = /^\s*[-*+] \[(.)\]\s+(\S.*)$/.exec(ham); return m ? [{ t: m[2]!.trim(), ok: m[1] !== ' ', satir, ham }] : []; });
}
/** Listenin sonuna bir satır. Kanban panosunda ilk sütunun sonuna: pano, ayarından sonraki satırı okumaz. */
export function listeyeEkle(metin: string, satir: string): string {
	const eol = metin.includes('\r\n') ? '\r\n' : '\n', l = metin.split(/\r?\n/), t = kuyruk(l);
	if (panoMu(l)) for (const g of gez(metin)) if (g.duzey < 0) return ekle(metin, g.baslik, satir);
	if (t < l.length) return [l.slice(0, t).join(eol).trimEnd(), satir, '', ...l.slice(t)].join(eol);
	return (metin && !metin.endsWith('\n') ? metin + '\n' : metin) + satir + '\n';
}
export function isaretle(metin: string, g: { satir: number; ham: string }, bitti: boolean): string | null {
	const l = metin.split('\n'), i = bul(l, g.satir, g.ham);
	if (i < 0) return null;
	l[i] = l[i]!.replace(/^(\s*[-*+] \[).(\])/, `$1${bitti ? 'x' : ' '}$2`);
	return l.join('\n');
}
export function sil(metin: string, g: { satir: number; ham: string }): string | null {
	const l = metin.split('\n'), i = bul(l, g.satir, g.ham);
	if (i < 0) return null;
	l.splice(i, 1);
	return l.join('\n');
}

const tek = (s: string): string => s.replace(/\s+/g, ' ').trim();
export const gorevSatiri = (metin: string, saat = ''): string => `- [ ] ${saat ? saat + ' ' : ''}${tek(metin)}`;
export const harcamaSatiri = (ad: string, tutar: number, birim = 'TL'): string =>
	`- ${tek(ad.replace(/:/g, ' '))}: ${tutar.toFixed(2).replace(/\.00$/, '').replace('.', ',')} ${birim}`;

/** Kartta gösterilecek ilk satırlar: özellikler, kod, işaretleme ve boş satırlar atılır. */
export function notOzeti(metin: string): string {
	const o: string[] = [];
	for (const { s, duzey } of gez(metin)) {
		if (duzey < 0) { const b = s.replace(/^#+\s+/, '').trim(); if (o.length) o.push(b); continue; }
		/* Excalidraw'ın çizimin başına yazdığı uyarı */
		if (s.startsWith('==⚠')) continue;
		const t = s.replace(/%%.*?%%|!\[\[[^\]]*\]\]|!\[[^\]]*\]\([^)]*\)|<[^>]+>/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^\s*(?:[-*+]|\d+\.)\s+(?:\[.\]\s*)?|^\s*>\s?/, '').replace(/(^|\s)([*_~`=])(?=\s|$)|[*_~`=]+/g, '$1$2').trim();
		if (t && !/^[-|: ]+$/.test(t)) o.push(t);
		if (o.length >= 5) break;
	}
	return o.join('\n').slice(0, 240);
}
