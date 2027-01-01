/*
 * Başka eklentilerin notun sonuna yazdığı kendi verisi: Excalidraw çizimi, Kanban ayarı ve arşivi.
 * Orası okunmaz ve araya satır eklenmez: eklenti kaydederken o bölümü baştan yazar, eklenen satır kaybolur.
 */
const ozellik = (l: readonly string[], ad: string): boolean => {
	if (l[0]?.trimEnd() !== '---') return false;
	for (let i = 1; i < l.length && l[i]!.trimEnd() !== '---'; i++) if (l[i]!.startsWith(ad + ':')) return true;
	return false;
};
export const cizimMi = (l: readonly string[]): boolean => ozellik(l, 'excalidraw-plugin');
export const panoMu = (l: readonly string[]): boolean => ozellik(l, 'kanban-plugin');
/** Eklentinin bölümünün başladığı satır; yoksa satır sayısı. */
export function kuyruk(l: readonly string[]): number {
	const c = cizimMi(l), p = !c && panoMu(l);
	if (c || p) for (let i = 1; i < l.length; i++) {
		const s = l[i]!.trimEnd();
		if (p ? s === '***' || /^%%\s*kanban:settings/.test(s) : /^#{1,6}\s+(?:Excalidraw Data|Text Elements|Drawing)$/i.test(s)) {
			/* çizimin bölümü gizlenmişse açan %% de eklentinindir */
			let k = i; if (c) { while (k > 1 && !l[k - 1]!.trim()) k--; if (l[k - 1]!.trim() === '%%') return k - 1; }
			return i;
		}
	}
	return l.length;
}
