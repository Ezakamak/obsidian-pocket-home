/* Kısayollar: öbür eklentilerin komutları ana ekrandan çalışır. Liste ve ad işleri veri/komut.ts'te, ekranı arac/komut.js'te.
 * app.commands belgelenmemiştir; yoksa liste boş kalır. Hiçbir komut dokunulmadan çalışmaz. */
import { type App, FuzzySuggestModal, type FuzzyMatch, Notice, Platform, setIcon } from 'obsidian';
import type { Ayar } from './ayar.ts';
import { _t } from './dil.ts';
import { type Kisayol, type Komut, komutOku, komutlar, oneriler } from './veri/komut.ts';

interface Liste { commands?: Record<string, { checkCallback?(c: boolean): unknown } | undefined>; executeCommandById?(id: string): boolean }
/** var: eklentisi şu an açık. ikon: komutun kendi simgesi (svg), yoksa boş. */
export interface KisayolSatiri extends Kisayol { eklenti: string; var: boolean; ikon: string }

class Secici extends FuzzySuggestModal<Komut> {
	constructor(app: App, private l: Komut[], private olur: (k: Komut) => boolean, private sec: (k: Komut) => void) { super(app); this.setPlaceholder(_t('Komut ara')); this.emptyStateText = _t('Bulunamadı'); this.limit = 200; }
	getItems(): Komut[] { return this.l; }
	getItemText(k: Komut): string { return k.tam; }
	renderSuggestion(q: FuzzyMatch<Komut>, e: HTMLElement): void {
		super.renderSuggestion(q, e);
		if (!this.olur(q.item)) e.createEl('small', { text: _t('Ana ekrandayken çalışmaz'), cls: 'ph-komut-yok' });
	}
	onChooseItem(k: Komut): void { this.sec(k); }
}

export class Komutlar {
	constructor(private app: App, private ayar: Ayar, private kaydet: () => void) {}
	private get uc(): Liste { return (this.app as unknown as { commands?: Liste }).commands ?? {}; }
	private get bildirim(): unknown { return (this.app as unknown as { plugins?: { manifests?: unknown } }).plugins?.manifests; }
	private simgeler = new Map<string, string>();
	private simge(id: string): string {
		let s = id ? this.simgeler.get(id) : '';
		if (s === undefined) { const e = createSpan(); try { setIcon(e, id); } catch { /* simge yok */ } s = e.querySelector('svg')?.outerHTML ?? ''; /* eklentisi sonradan açılabilir */ if (s) this.simgeler.set(id, s); }
		return s;
	}
	/** Komut çalışabilir durumda mı: komut paletinin de sorduğu soru, hiçbir şey yapmaz. */
	private olur(id: string): boolean { const k = this.uc.commands?.[id]; try { return typeof k?.checkCallback !== 'function' || !!k.checkCallback(true); } catch { return false; } }
	liste(): KisayolSatiri[] {
		return this.ayar.komutlar.map(({ id, ad }) => { const k = this.uc.commands?.[id], o = k ? komutOku(k, id, this.bildirim) : null; return { id, ad, eklenti: o?.eklenti || 'Obsidian', var: !!k, ikon: o ? this.simge(o.ikon) : '' }; });
	}
	private hepsi(): Komut[] { return komutlar(this.uc.commands, this.bildirim, { mobil: Platform.isMobile, haric: this.ayar.komutlar.map((k) => k.id) }); }
	oneri(): (Komut & { svg: string })[] { return oneriler(this.hepsi()).map((k) => ({ ...k, svg: this.simge(k.ikon) })); }
	/** Obsidian'ın arama penceresi açılır; seçilince bitti çağrılır. */
	sec(bitti: (ad: string) => void): void { new Secici(this.app, this.hepsi(), (k) => this.olur(k.id), (k) => { this.ekle(k); bitti(k.ad); }).open(); }
	ekle(k: Kisayol, sira = this.ayar.komutlar.length): void { const l = this.ayar.komutlar; if (l.some((q) => q.id === k.id)) return; this.yaz([...l.slice(0, sira), { id: k.id, ad: k.ad }, ...l.slice(sira)]); }
	adlandir(id: string, ad: string): void { ad = ad.replace(/\s+/g, ' ').trim(); if (ad && this.ayar.komutlar.some((k) => k.id === id && k.ad !== ad)) this.yaz(this.ayar.komutlar.map((k) => (k.id === id ? { id, ad } : k))); }
	tasi(id: string, yon: number): void { const l = [...this.ayar.komutlar], i = l.findIndex((k) => k.id === id), j = i + yon; if (i < 0 || j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j]!, l[i]!]; this.yaz(l); }
	/** Kaldırır, geri koyan işlevi döner. */
	sil(id: string): (() => void) | null { const l = this.ayar.komutlar, i = l.findIndex((k) => k.id === id), k = l[i]; if (!k) return null; this.yaz(l.filter((q) => q !== k)); return () => this.ekle(k, i); }
	private yaz(l: Kisayol[]): void { this.ayar.komutlar = l; this.kaydet(); }
	/** Çalışmadıysa nedeni kısa bir bildirimle söylenir. */
	calistir(id: string): void {
		const k = this.ayar.komutlar.find((q) => q.id === id), u = this.uc;
		if (!k) return;
		if (!u.commands?.[id] || typeof u.executeCommandById !== 'function') { new Notice(_t('{0} çalışmadı: eklentisi kapalı.', k.ad)); return; }
		let oldu = false;
		try { oldu = u.executeCommandById(id) !== false; } catch (e) { console.error('Pocket Home kısayol', e); }
		if (!oldu) new Notice(_t('{0} ana ekrandayken çalışmıyor.', k.ad));
	}
}
