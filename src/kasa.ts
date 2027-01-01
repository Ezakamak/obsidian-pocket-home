import { type App, TFile, TFolder, moment as m_, normalizePath } from 'obsidian';
import { type Basliklar, type Gun, ekle, isaretle, kartlar, listeOku, oku, sil, uygun } from './veri/gunluk.ts';

const moment = m_ as unknown as (d?: Date | string, f?: string, kesin?: boolean) => { format(f: string): string; isValid(): boolean; toDate(): Date };
const BOS: Gun = { kutular: [], harcamalar: [], aliskanliklar: [] };
interface GunlukAyar { folder?: string; format?: string; template?: string }
/** Kasaya dokunan tek yer. Günlük notun yeri, Obsidian'ın kendi "Günlük notlar" ayarından alınır. */
export class Kasa {
	private acilan = new Map<string, Promise<TFile>>();
	private cozulen = new WeakMap<TFile, { m: string; t: number; dil: string; g: Gun }>();
	private aliSira: Promise<unknown> = Promise.resolve();
	constructor(private app: App, private baslik: () => Basliklar) {}

	private ayar(): GunlukAyar {
		const e = (this.app as unknown as { internalPlugins?: { getPluginById?(id: string): { instance?: { options?: GunlukAyar } } | null } }).internalPlugins;
		return e?.getPluginById?.('daily-notes')?.instance?.options ?? {};
	}
	yol(gun: Date): string {
		const a = this.ayar(), ad = moment(gun).format(a.format?.trim() || 'YYYY-MM-DD');
		return normalizePath(`${a.folder?.trim() ? a.folder.trim() + '/' : ''}${ad}.md`);
	}
	/** Günlük notların tarih biçimi. */
	bicim(): string { return this.ayar().format?.trim() || 'YYYY-MM-DD'; }
	/** Yol bir günlük notunsa günü (YYYY-MM-DD), değilse ''. */
	gunu(yol: string): string {
		const k = normalizePath(`${this.ayar().folder?.trim() || ''}/x`).slice(0, -1), m = yol.startsWith(k) && yol.endsWith('.md') ? moment(yol.slice(k.length, -3), this.bicim(), true) : null;
		return m?.isValid() && this.yol(m.toDate()) === yol ? m.format('YYYY-MM-DD') : '';
	}
	/** Günlük not şablonunun yolu, yoksa ''. */
	sablon(): string { const s = this.ayar().template?.trim(); return s ? normalizePath(s.endsWith('.md') ? s : s + '.md') : ''; }
	/** Metni değişmeyen not yeniden çözülmez, aynı nesne döner. eski: geçmiş günler için; tarihi değişmeyen dosya hiç açılmaz. */
	async gun(gun: Date, eski = false): Promise<Gun> {
		const f = this.app.vault.getFileByPath(this.yol(gun));
		if (!f) return BOS;
		const b = this.baslik(), o = this.cozulen.get(f), t = f.stat.mtime, dil = b.harcama;
		if (eski && o && o.t === t && o.dil === dil) return o.g;
		const m = await this.app.vault.cachedRead(f), g = o && o.m === m && o.dil === dil ? o.g : oku(m, uygun(m, b));
		this.cozulen.set(f, { m, t, dil, g });
		return g;
	}
	/** Günün notundaki "mood" özelliği, 1-5; yoksa 0. Dosya açılmaz, Obsidian'ın önbelleğinden okunur. */
	ruh(gun: Date): number {
		const f = this.app.vault.getFileByPath(this.yol(gun)), n: unknown = f && this.app.metadataCache.getFileCache(f)?.frontmatter?.mood;
		return typeof n === 'number' && n >= 1 && n <= 5 ? Math.round(n) : 0;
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
		const f = await this.dosya(gun);
		await this.app.vault.process(f, (m) => ekle(m, uygun(m, this.baslik())[baslik], satir));
		this.cozulen.delete(f);
	}
	/** false: satır bulunamadı, not değişmedi. */
	private async duzenle(gun: Date, is: (m: string) => string | null): Promise<boolean> {
		const f = this.app.vault.getFileByPath(this.yol(gun));
		if (!f) return false;
		let oldu = false;
		await this.app.vault.process(f, (m) => { const y = is(m); oldu = y !== null; return y ?? m; });
		this.cozulen.delete(f);
		return oldu;
	}
	isaretle(gun: Date, g: { satir: number; ham: string }, bitti: boolean): Promise<boolean> { return this.duzenle(gun, (m) => isaretle(m, g, bitti)); }
	sil(gun: Date, g: { satir: number; ham: string }): Promise<boolean> { return this.duzenle(gun, (m) => sil(m, g)); }

	/** Alışkanlık günün notunda yoksa ilk dokunuşta yazılır; boş güne kendiliğinden not açılmaz.
	 *  Art arda dokunuşlar sırayla yazılır: aynı alışkanlık için iki satır açılmaz. false: not arada değişti, yazılmadı. */
	aliskanlik(gun: Date, ad: string, bitti: boolean): Promise<boolean> {
		const p = this.aliSira.then(async () => {
			const l = (await this.gun(gun)).aliskanliklar.filter((a) => a.ad === ad), v = l.find((a) => a.bitti !== bitti);
			if (v) return this.isaretle(gun, v, bitti);
			if (bitti && !l.length) await this.satirEkle(gun, 'aliskanlik', `- [x] ${ad}`);
			return true;
		});
		this.aliSira = p.catch(() => {});
		return p;
	}
	/** Notun özelliklerini değiştirir; yalnız is'in dokunduğu alanlar yazılır. */
	async ozellik(yol: string, is: (f: Record<string, unknown>) => void): Promise<void> { const f = this.app.vault.getFileByPath(yol); if (f) await this.app.fileManager.processFrontMatter(f, is); }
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
