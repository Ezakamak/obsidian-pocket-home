/*
 * Templater ile sıra. Şablondaki <% %> komutlarını o eklenti çalıştırır: notu okur, hazırlar, sonra bütün metni geri yazar.
 * Arada yazdığımız satır silineceği için bizim satırımız onun işi bitince yazılır. Uçları belgelenmemiştir; yoksa ya da değiştiyse beklenmez.
 */
import type { App, TFile } from 'obsidian';
import { alan } from './veri/json.ts';

interface Uc { overwrite_file_commands?(f: TFile): Promise<void>; files_with_pending_templates?: { has?(y: string): boolean } }
interface Eklenti { templater?: Uc; settings?: Record<string, unknown> }
const uyu = (ms: number): Promise<void> => new Promise((ok) => { window.setTimeout(ok, ms); });
/** Yalnız özelliklerden oluşan not da boştur: Templater klasör şablonunu ona da koyar. */
const bos = (m: string): boolean => !m.replace(/^---[ \t]*\r?\n[\s\S]*?\n---[ \t]*(?:\r?\n|$)/, '').trim();
/** ADIM: bakma aralığı. BASLA: kendi 300 ms'lik beklemesinden sonra hâlâ başlamadıysa bu not için çalışmayacaktır. SINIR: soru penceresi açık kalabilir, bu kadar beklenir. */
const ADIM = 50, BASLA = 1500, SINIR = 90000, KOMUT = '<%';

export class Templater {
	/** Not yolu → süren iş. Hiç hata vermez, hep biter. */
	private isler = new Map<string, Promise<void>>();
	private denetim = new Map<string, Promise<void>>();
	constructor(private app: App) {}
	private al(): Eklenti | null {
		const e = (this.app as unknown as { plugins?: { plugins?: Record<string, Eklenti | undefined> } }).plugins?.plugins?.['templater-obsidian'];
		return e?.templater ? e : null;
	}
	/**
	 * Templater yeni dosyada kendiliğinden çalışır mı? komut: nottaki <% %> komutlarını işler, sablon: boş nota klasör (ya da ad) şablonu koyar.
	 * 2.21'den beri düğme cihazın deposunda, kip settings.trigger_on_file_creation_mode alanındadır ve eski alanlar silinmiştir; öncesinde hepsi settings içindeydi.
	 * 2.27: only_trigger_for_matching_files açıksa dolu nota dokunmaz.
	 */
	private tetik(): { komut: boolean; sablon: boolean } {
		try {
			const a = this.al()?.settings ?? {}, yeni = 'trigger_on_file_creation_mode' in a || 'data_version' in a;
			const acik = alan(yeni ? (this.app as unknown as { loadLocalStorage?(k: string): unknown }).loadLocalStorage?.('templater-local-settings') : a, 'trigger_on_file_creation') === true;
			const sablon = yeni ? a.trigger_on_file_creation_mode === 'folder' || a.trigger_on_file_creation_mode === 'regex' : a.enable_folder_templates === true || a.enable_file_templates === true;
			return { komut: acik && !(sablon && a.only_trigger_for_matching_files === true), sablon: acik && sablon };
		} catch { return { komut: false, sablon: false }; }
	}
	private surer(f: TFile): boolean { try { return this.al()?.templater?.files_with_pending_templates?.has?.(f.path) === true; } catch { return false; } }
	private tut(f: TFile, is: () => Promise<void>): Promise<void> {
		const y = f.path, p = (async () => { await is(); })().catch((e) => console.error('Pocket Home, Templater', e)).finally(() => { if (this.isler.get(y) === p) this.isler.delete(y); });
		this.isler.set(y, p);
		return p;
	}
	/** Templater'ın kendi başına çalışması beklenir. */
	private async izle(f: TFile, metin: string): Promise<void> {
		const t0 = Date.now();
		for (let basladi = false; this.app.vault.getFileByPath(f.path);) {
			await uyu(ADIM);
			const g = Date.now() - t0;
			if (this.surer(f)) { basladi = true; if (g > SINIR) return; continue; }
			if (basladi || g > BASLA) return;
			const m = await this.app.vault.cachedRead(f);
			if (m !== metin && m.trim() && !m.includes(KOMUT)) return;
		}
	}
	/** Yeni açtığımız not. sablon: metin kullanıcının günlük not şablonundan geldi, içindeki komutlar çalışmalıdır. */
	yeni(f: TFile, metin: string, sablon: boolean): Promise<void> {
		const e = this.al(), a = this.tetik(), k = metin.includes(KOMUT);
		if (!e) return Promise.resolve();
		/* kendi tetiği açık: komutları da boş notun şablonunu da kendisi işler, karışılmaz */
		if ((a.komut && k) || (a.sablon && bos(metin))) return this.tut(f, () => this.izle(f, metin));
		const t = e.templater!;
		if (!sablon || !k || typeof t.overwrite_file_commands !== 'function') return Promise.resolve();
		return this.tut(f, () => Promise.race([Promise.resolve(t.overwrite_file_commands!(f)), uyu(SINIR)]));
	}
	/** Yazmadan önce. Notu az önce başkası (Obsidian, Calendar) açmış da olabilir. */
	async bekle(f: TFile): Promise<void> {
		const p = this.isler.get(f.path); if (p) return p;
		if (!this.al()) return;
		if (this.surer(f)) return this.tut(f, () => this.izle(f, ''));
		const a = this.tetik();
		if ((!a.komut && !a.sablon) || Date.now() - f.stat.ctime > 1000) return;
		const m = await this.app.vault.cachedRead(f);
		if ((a.komut && m.includes(KOMUT)) || (a.sablon && bos(m))) return this.isler.get(f.path) ?? this.tut(f, () => this.izle(f, m));
	}
	/** Yazdıktan sonra: iş SINIR'dan uzun sürdüyse bitince satır yerinde mi diye bakılır. Yazılma sırasıyla: önce konan, sonra kaldırılan işaret kalkmış kalır. */
	sonra(f: TFile, bak: () => Promise<void>): void {
		if (!this.surer(f)) return;
		const y = f.path, once = this.denetim.get(y), p = (async () => { await once; for (let i = 0; i < 1200 && this.surer(f); i++) await uyu(500); await bak(); })().catch((e) => console.error('Pocket Home, Templater', e)).finally(() => { if (this.denetim.get(y) === p) this.denetim.delete(y); });
		this.denetim.set(y, p);
	}
}
