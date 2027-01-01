/*
 * Kısayollar: Obsidian'daki komutların listesi, kısa adları ve kaydı. Obsidian'a bağlı değildir.
 * Komut listesi (app.commands) belgelenmemiştir: beklenmeyen kayıt atlanır, hata vermez.
 */
import { alan } from './json.ts';

/** id: komutun kimliği, ad: kullanıcının gördüğü kısa ad. */
export interface Kisayol { id: string; ad: string }
/** eklenti: komutun sahibi; Obsidian'ın kendi komutunda boş olabilir. tam: listede aranan ad. */
export interface Komut extends Kisayol { eklenti: string; tam: string; ikon: string }
const BIZ = 'pocket-home:';

export function kisayolOku(ham: unknown): Kisayol[] {
	const g = new Set<string>();
	return (Array.isArray(ham) ? ham : []).flatMap((x) => { const id = alan(x, 'id'), ad = alan(x, 'ad'); return typeof id === 'string' && id && !g.has(id) ? (g.add(id), [{ id, ad: typeof ad === 'string' && ad.trim() ? ad.trim() : id }]) : []; });
}
/** Eklentinin adı komutun başından alınır: "Excalidraw: Yeni çizim" → "Yeni çizim". */
function ayir(tam: string, eklenti: string): [string, string] {
	if (eklenti && tam.startsWith(eklenti + ': ')) return [eklenti, tam.slice(eklenti.length + 2).trim()];
	const i = tam.indexOf(': ');
	return i > 0 ? [eklenti || tam.slice(0, i), tam.slice(i + 2).trim()] : [eklenti, tam];
}
/** kayit: app.commands.commands, bildirim: app.plugins.manifests. Yalnız açık bir yazıda çalışanlar, bu cihazda olmayanlar ve kendi komutlarımız listelenmez. */
export function komutOku(k: unknown, id: string, bildirim: unknown): Komut | null {
	const tam = alan(k, 'name'), ikon = alan(k, 'icon'), e = alan(bildirim, id.split(':')[0]!, 'name');
	if (typeof tam !== 'string' || !tam.trim()) return null;
	const [eklenti, ad] = ayir(tam.trim(), typeof e === 'string' ? e : '');
	return { id, ad: ad || tam.trim(), eklenti, tam: tam.trim(), ikon: typeof ikon === 'string' ? ikon : '' };
}
export function komutlar(kayit: unknown, bildirim: unknown, o: { mobil: boolean; haric: readonly string[] }): Komut[] {
	const dis = new Set(o.haric), l: (Komut & { oz: boolean })[] = [];
	for (const [id, k] of Object.entries((kayit ?? {}) as Record<string, unknown>)) {
		if (id.startsWith(BIZ) || dis.has(id) || alan(k, 'editorCallback') || alan(k, 'editorCheckCallback')) continue;
		const b = alan(bildirim, id.split(':')[0]!);
		if (o.mobil ? alan(b, 'isDesktopOnly') === true : alan(k, 'mobileOnly') === true) continue;
		const y = komutOku(k, id, bildirim);
		if (y) l.push({ ...y, oz: !b });
	}
	/* eklentilerin komutları önce, Obsidian'ınkiler sonra */
	return l.sort((a, b) => Number(a.oz) - Number(b.oz) || a.tam.localeCompare(b.tam)).map(({ oz: _, ...q }) => q);
}
/** İlk açılışta önerilenler: bilinen eklentilerin en çok kullanılan komutu, kuruluysa. Kimlikler değişebildiği için eklentininkiler adıyla aranır. */
const ONERI: [string, RegExp][] = [['obsidian-excalidraw-plugin:', /new drawing|yeni çizim/i], ['quickadd:runQuickAdd', /./], ['omnisearch:', /vault search/i], ['templater-obsidian:', /new note from template/i], ['obsidian-git:', /commit-and-sync|create backup/i], ['obsidian-kanban:', /new .*board/i], ['periodic-notes:', /today|daily|bugün/i], ['daily-notes', /./], ['switcher:open', /./], ['global-search:open', /./], ['random-note', /./]];
export function oneriler(l: readonly Komut[], n = 4): Komut[] {
	const o: Komut[] = [];
	for (const [id, ad] of ONERI) { const k = l.find((q) => (id.endsWith(':') ? q.id.startsWith(id) : q.id === id) && ad.test(q.ad) && !o.includes(q)); if (k) o.push(k); if (o.length >= n) break; }
	return o;
}
