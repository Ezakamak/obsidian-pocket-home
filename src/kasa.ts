import { type App, TFile, TFolder, moment as m_, normalizePath } from 'obsidian';
import { type Basliklar, type Gun, ekle, isaretle, kartlar, listeOku, oku, sil, uygun } from './veri/gunluk.ts';

const moment = m_ as unknown as (d?: Date) => { format(f: string): string };
interface GunlukAyar { folder?: string; format?: string; template?: string }
/** Kasaya dokunan tek yer. Günlük notun yeri, Obsidian'ın kendi "Günlük notlar" ayarından alınır. */
export class Kasa {
	private acilan = new Map<string, Promise<TFile>>();
	constructor(private app: App, private baslik: () => Basliklar) {}

	private ayar(): GunlukAyar {
		const e = (this.app as unknown as { internalPlugins?: { getPluginById?(id: string): { instance?: { options?: GunlukAyar } } | null } }).internalPlugins;
		return e?.getPluginById?.('daily-notes')?.instance?.options ?? {};
	}
	yol(gun: Date): string {
		const a = this.ayar(), ad = moment(gun).format(a.format?.trim() || 'YYYY-MM-DD');
		return normalizePath(`${a.folder?.trim() ? a.folder.trim() + '/' : ''}${ad}.md`);
	}
	async gun(gun: Date): Promise<Gun> {
		const f = this.app.vault.getFileByPath(this.yol(gun));
		const m = f ? await this.app.vault.cachedRead(f) : '';
		return oku(m, uygun(m, this.baslik()));
	}
	private async klasor(yol: string): Promise<void> {
		let y = '';
		for (const p of yol.split('/').slice(0, -1)) { y = y ? `${y}/${p}` : p; if (!this.app.vault.getAbstractFileByPath(y)) await this.app.vault.createFolder(y); }
	}
	/** Aynı anda iki yazma gelirse not iki kez açılmaya çalışılmaz. */
	private dosya(gun: Date): Promise<TFile> {
		const yol = this.yol(gun), var_ = this.app.vault.getFileByPath(yol);
		if (var_) return Promise.resolve(var_);
		let p = this.acilan.get(yol);
		if (!p) { p = this.olustur(gun, yol).finally(() => this.acilan.delete(yol)); this.acilan.set(yol, p); }
		return p;
	}
	private async olustur(gun: Date, yol: string): Promise<TFile> {
		await this.klasor(yol);
		const s = this.ayar().template?.trim(), t = s ? this.app.vault.getFileByPath(normalizePath(s.endsWith('.md') ? s : s + '.md')) : null, m = moment(gun);
		const metin = t ? (await this.app.vault.cachedRead(t)).replace(/{{\s*(date|time|title)\s*(?::([^}]+))?}}/gi, (_, k: string, f?: string) => (k.toLowerCase() === 'title' ? yol.split('/').pop()!.slice(0, -3) : (k.toLowerCase() === 'time' ? moment() : m).format(f?.trim() || (k.toLowerCase() === 'time' ? 'HH:mm' : 'YYYY-MM-DD')))) : '';
		return this.app.vault.create(yol, metin);
	}
	async satirEkle(gun: Date, baslik: keyof Basliklar, satir: string): Promise<void> {
		await this.app.vault.process(await this.dosya(gun), (m) => ekle(m, uygun(m, this.baslik())[baslik], satir));
	}
	/** false: satır bulunamadı, not değişmedi. */
	private async duzenle(gun: Date, is: (m: string) => string | null): Promise<boolean> {
		const f = this.app.vault.getFileByPath(this.yol(gun));
		if (!f) return false;
		let oldu = false;
		await this.app.vault.process(f, (m) => { const y = is(m); oldu = y !== null; return y ?? m; });
		return oldu;
	}
	isaretle(gun: Date, g: { satir: number; ham: string }, bitti: boolean): Promise<boolean> { return this.duzenle(gun, (m) => isaretle(m, g, bitti)); }
	sil(gun: Date, g: { satir: number; ham: string }): Promise<boolean> { return this.duzenle(gun, (m) => sil(m, g)); }

	/** Alışkanlık günün notunda yoksa ilk dokunuşta yazılır; boş güne kendiliğinden not açılmaz. */
	async aliskanlik(gun: Date, ad: string, bitti: boolean): Promise<void> {
		const v = (await this.gun(gun)).aliskanliklar.find((a) => a.ad === ad);
		if (v) await this.isaretle(gun, v, bitti);
		else await this.satirEkle(gun, 'aliskanlik', `- [${bitti ? 'x' : ' '}] ${ad}`);
	}
	async ruhHali(gun: Date, n: number): Promise<void> {
		await this.app.fileManager.processFrontMatter(await this.dosya(gun), (f: Record<string, unknown>) => { f.mood = n; });
	}
	async not(ad: string, govde: string, klasor: string): Promise<TFile> {
		const t = ad.replace(/[\\/:*?"<>|#^[\]]/g, ' ').replace(/\s+/g, ' ').replace(/^\.+/, '').trim().slice(0, 120) || moment().format('YYYY-MM-DD HHmm'), kok = klasor.trim() ? normalizePath(klasor.trim()) + '/' : '';
		await this.klasor(kok + 'x');
		let y = `${kok}${t}.md`;
		for (let i = 2; this.app.vault.getAbstractFileByPath(y); i++) y = `${kok}${t} ${i}.md`;
		return this.app.vault.create(y, govde);
	}
	/** Listeler: her liste ayrı bir not, her madde bir yapılacak satırı. */
	async listeler(klasor: string): Promise<{ ad: string; yol: string; m: ReturnType<typeof listeOku> }[]> {
		const k = this.app.vault.getFolderByPath(normalizePath(klasor)), f = (k?.children ?? []).filter((c): c is TFile => c instanceof TFile && c.extension === 'md').sort((a, b) => a.basename.localeCompare(b.basename, 'tr'));
		return Promise.all(f.map(async (x) => ({ ad: x.basename, yol: x.path, m: listeOku(await this.app.vault.cachedRead(x)) })));
	}
	async listeYaz(yol: string, is: (m: string) => string | null): Promise<boolean> {
		const f = this.app.vault.getFileByPath(yol);
		if (!f) return false;
		let oldu = false;
		await this.app.vault.process(f, (m) => { const y = is(m); oldu = y !== null; return y ?? m; });
		return oldu;
	}
	klasorler(yol = '/'): { ad: string; yol: string; sayi: number }[] {
		const k = yol === '/' ? this.app.vault.getRoot() : this.app.vault.getFolderByPath(yol);
		return (k?.children ?? []).filter((c): c is TFolder => c instanceof TFolder).map((c) => ({ ad: c.name, yol: c.path, sayi: c.children.length })).sort((a, b) => a.ad.localeCompare(b.ad));
	}
	sonNotlar(n = 6): TFile[] { return this.app.vault.getMarkdownFiles().filter((f) => f.name !== 'album.md').sort((a, b) => b.stat.mtime - a.stat.mtime).slice(0, n); }
	async kartlar(klasor: string): Promise<{ soru: string; cevap: string; not: string }[]> {
		const k = klasor.trim() ? normalizePath(klasor.trim()) + '/' : '', o: { soru: string; cevap: string; not: string }[] = [];
		for (const f of this.app.vault.getMarkdownFiles()) if (f.path.startsWith(k)) for (const c of kartlar(await this.app.vault.cachedRead(f))) o.push({ ...c, not: f.path });
		return o;
	}
}
