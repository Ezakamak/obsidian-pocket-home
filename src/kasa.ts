import { type App, TFile, TFolder, moment as m_, normalizePath } from 'obsidian';
import { Templater } from './templater.ts';
import { type Tur, gorunur, turu } from './veri/dosya.ts';
import { type Basliklar, type Gun, ekle, isaretle, listeOku, oku, sil, uygun } from './veri/gunluk.ts';
import { type GunlukAyar, gunlukAyar } from './veri/gunluk_ayar.ts';
import { alan } from './veri/json.ts';
import { AYRAC, type Ayrac, type SoruCevap, ayracOku, kartlar } from './veri/kartoku.ts';

interface An { format(f: string): string; add(n: number, b: string): An; isValid(): boolean; toDate(): Date }
const moment = m_ as unknown as (d?: Date | string, f?: string, kesin?: boolean) => An;
const BOS: Gun = { kutular: [], harcamalar: [], aliskanliklar: [] };
const nefes = (): Promise<void> => new Promise((ok) => { window.setTimeout(ok, 0); });
/** Kasaya dokunan tek yer. Günlük notun yeri Periodic Notes'un, o yoksa Obsidian'ın kendi "Günlük notlar" ayarından alınır (veri/gunluk_ayar.ts). */
export class Kasa {
	private acilan = new Map<string, Promise<TFile>>();
	private cozulen = new WeakMap<TFile, { m: string; t: number; dil: string; g: Gun }>();
	private aliSira: Promise<unknown> = Promise.resolve();
	private templater: Templater;
	constructor(private app: App, private baslik: () => Basliklar) { this.templater = new Templater(app); }

	/** Çalışan bir topluluk eklentisinin nesnesi; kapalıysa ya da yoksa null. Alanları belgelenmemiştir, denetlenerek okunur. */
	private eklenti(id: string): unknown { return (this.app as unknown as { plugins?: { plugins?: Record<string, unknown> } }).plugins?.plugins?.[id] ?? null; }
	private ayar(): GunlukAyar {
		const e = (this.app as unknown as { internalPlugins?: { getPluginById?(id: string): { instance?: { options?: unknown } } | null } }).internalPlugins;
		return gunlukAyar(this.eklenti('periodic-notes'), e?.getPluginById?.('daily-notes')?.instance?.options);
	}
	yol(gun: Date): string {
		const a = this.ayar(), ad = moment(gun).format(a.bicim);
		return normalizePath(`${a.klasor ? a.klasor + '/' : ''}${/\.md$/i.test(ad) ? ad : ad + '.md'}`);
	}
	/** Günlük notların tarih biçimi. */
	bicim(): string { return this.ayar().bicim; }
	/** Yol bir günlük notunsa günü (YYYY-MM-DD), değilse ''. */
	gunu(yol: string): string {
		const { klasor, bicim } = this.ayar(), k = klasor ? normalizePath(klasor) + '/' : '', m = yol.startsWith(k) && yol.endsWith('.md') ? moment(yol.slice(k.length, /\.md$/i.test(bicim) ? undefined : -3), bicim, true) : null;
		return m?.isValid() && this.yol(m.toDate()) === yol ? m.format('YYYY-MM-DD') : '';
	}
	/** Günlük not şablonunun yolu, yoksa ''. */
	sablon(): string { const s = this.ayar().sablon; return s ? normalizePath(s.endsWith('.md') ? s : s + '.md') : ''; }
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
	/** Aynı anda iki yazma gelirse not iki kez açılmaya çalışılmaz. Notu Templater işliyorsa bitmesi beklenir. */
	private async dosya(gun: Date): Promise<TFile> {
		const yol = this.yol(gun), var_ = this.app.vault.getFileByPath(yol);
		if (var_ && !this.acilan.has(yol)) { await this.templater.bekle(var_); return var_; }
		let p = this.acilan.get(yol);
		if (!p) { p = this.olustur(gun, yol).finally(() => this.acilan.delete(yol)); this.acilan.set(yol, p); }
		return p;
	}
	private async olustur(gun: Date, yol: string): Promise<TFile> {
		await this.klasor(yol);
		const a = this.ayar(), s = a.sablon, t = s ? (this.app.vault.getFileByPath(normalizePath(s.endsWith('.md') ? s : s + '.md')) ?? this.app.metadataCache.getFirstLinkpathDest(s, '')) : null;
		const metin = t ? this.sablonYaz(await this.app.vault.cachedRead(t), gun, yol, a) : '', f = await this.app.vault.create(yol, metin);
		await this.templater.yeni(f, metin, !!t);
		return f;
	}
	/** Çekirdek şablon değişkenleri: date, time, title; Periodic Notes'un ekledikleri: yesterday, tomorrow ve {{date+1d:YYYY}} gibi kaydırma. */
	private sablonYaz(m: string, gun: Date, yol: string, a: GunlukAyar): string {
		const n = new Date(), an = new Date(gun.getFullYear(), gun.getMonth(), gun.getDate(), n.getHours(), n.getMinutes(), n.getSeconds());
		return m.replace(/{{\s*(date|time|title|yesterday|tomorrow)\s*(?:([+-]\d+)([yqmwdhs]))?\s*(?::([^}]+))?}}/gi, (_, k: string, s?: string, b?: string, f?: string) => {
			k = k.toLowerCase();
			if (k === 'title') return yol.split('/').pop()!.slice(0, -3);
			if (k === 'yesterday' || k === 'tomorrow') return moment(an).add(k === 'tomorrow' ? 1 : -1, 'd').format(a.bicim);
			return (s ? moment(an).add(Number(s), b!) : moment(an)).format(f?.trim() || (k === 'time' ? 'HH:mm' : a.pn ? a.bicim : 'YYYY-MM-DD'));
		});
	}
	async satirEkle(gun: Date, baslik: keyof Basliklar, satir: string): Promise<void> {
		const f = await this.dosya(gun), yaz = async (): Promise<void> => { await this.app.vault.process(f, (m) => ekle(m, uygun(m, this.baslik())[baslik], satir)); this.cozulen.delete(f); };
		await yaz();
		this.templater.sonra(f, async () => { if (!(await this.app.vault.cachedRead(f)).includes(satir)) await yaz(); });
	}
	/** false: satır bulunamadı, not değişmedi. */
	private async duzenle(gun: Date, is: (m: string) => string | null): Promise<boolean> {
		const f = this.app.vault.getFileByPath(this.yol(gun));
		if (!f) return false;
		let oldu = false;
		await this.templater.bekle(f);
		await this.app.vault.process(f, (m) => { const y = is(m); oldu = y !== null; return y ?? m; });
		this.cozulen.delete(f);
		return oldu;
	}
	isaretle(gun: Date, g: { satir: number; ham: string }, bitti: boolean): Promise<boolean> { return this.duzenle(gun, (m) => isaretle(m, g, bitti)); }
	sil(gun: Date, g: { satir: number; ham: string }): Promise<boolean> { return this.duzenle(gun, (m) => sil(m, g)); }

	/** Alışkanlık günün notunda yoksa ilk dokunuşta yazılır; boş güne kendiliğinden not açılmaz.
	 *  Satır, not açılıp şablon işlendikten sonra, yazılan metnin içinde aranır: şablon alışkanlığı zaten yazmışsa o işaretlenir, ikincisi eklenmez.
	 *  Art arda dokunuşlar sırayla yazılır. false: yazılmadı. */
	aliskanlik(gun: Date, ad: string, bitti: boolean): Promise<boolean> {
		const p = this.aliSira.then(async () => {
			if (!bitti && !this.app.vault.getFileByPath(this.yol(gun))) return true;
			const f = await this.dosya(gun), yaz = async (): Promise<boolean> => {
				let oldu = true;
				await this.app.vault.process(f, (m) => {
					const b = uygun(m, this.baslik()), l = oku(m, b).aliskanliklar.filter((a) => a.ad === ad), v = l.find((a) => a.bitti !== bitti), y = v ? isaretle(m, v, bitti) : bitti && !l.length ? ekle(m, b.aliskanlik, `- [x] ${ad}`) : m;
					oldu = y !== null;
					return y ?? m;
				});
				this.cozulen.delete(f);
				return oldu;
			}, oldu = await yaz();
			this.templater.sonra(f, async () => { await yaz(); });
			return oldu;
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
		const f = await this.app.vault.create(y, govde);
		void this.templater.yeni(f, govde, false);
		return f;
	}
	/** Listeler: her liste ayrı bir not, her madde bir yapılacak satırı. */
	async listeler(klasor: string): Promise<{ ad: string; yol: string; m: ReturnType<typeof listeOku> }[]> {
		const k = this.app.vault.getFolderByPath(normalizePath(klasor)), f = (k?.children ?? []).filter((c): c is TFile => c instanceof TFile && c.extension === 'md' && this.tur(c) !== 'cizim').sort((a, b) => a.basename.localeCompare(b.basename, 'tr'));
		return Promise.all(f.map(async (x) => ({ ad: x.basename, yol: x.path, m: listeOku(await this.app.vault.cachedRead(x)) })));
	}
	async listeYaz(yol: string, is: (m: string) => string | null): Promise<boolean> {
		const f = this.app.vault.getFileByPath(yol);
		if (!f) return false;
		let oldu = false;
		await this.templater.bekle(f);
		await this.app.vault.process(f, (m) => { const y = is(m); oldu = y !== null; return y ?? m; });
		return oldu;
	}
	klasorler(yol = '/'): { ad: string; yol: string; sayi: number }[] {
		const k = yol === '/' ? this.app.vault.getRoot() : this.app.vault.getFolderByPath(yol);
		return (k?.children ?? []).filter((c): c is TFolder => c instanceof TFolder).map((c) => ({ ad: c.name, yol: c.path, sayi: c.children.length })).sort((a, b) => a.ad.localeCompare(b.ad));
	}
	/** Dosyanın türü Obsidian'ın önbelleğinden anlaşılır, dosya açılmaz. */
	tur(f: TFile): Tur { return turu(f.extension, f.basename, f.extension === 'md' ? this.app.metadataCache.getFileCache(f)?.frontmatter : null); }
	/** Notlar, çizimler, tuvaller, tablolar; en son değişen önce. Her çizimde çağrılır: sıralamak yerine bir kez gezilir. */
	sonNotlar(n = 6): TFile[] {
		const o: TFile[] = [];
		for (const f of this.app.vault.getFiles()) {
			if (!gorunur(f.extension) || f.name === 'album.md') continue;
			const t = f.stat.mtime;
			if (o.length === n && o[n - 1]!.stat.mtime >= t) continue;
			let i = o.length; while (i && o[i - 1]!.stat.mtime < t) i--;
			o.splice(i, 0, f); if (o.length > n) o.pop();
		}
		return o;
	}
	notlar(yol: string): TFile[] { return (this.app.vault.getFolderByPath(yol)?.children ?? []).filter((c): c is TFile => c instanceof TFile && gorunur(c.extension)).sort((a, b) => b.stat.mtime - a.stat.mtime).slice(0, 100); }
	/** Spaced Repetition açıksa onun ayraçları ve kart etiketleri. Ayarın yeri: 1.15.4'te ve sonrasında dataManager.data.settings (eklenti hazır değilken hata verir), 1.14'te data.settings. */
	private ayrac(): Ayrac {
		const e = this.eklenti('obsidian-spaced-repetition');
		if (e) for (const y of [['dataManager', 'data', 'settings'], ['data', 'settings'], ['settings']]) try { const a = alan(e, ...y); if (a && typeof a === 'object') return ayracOku(a); } catch { /* öbür yere bakılır */ }
		return AYRAC;
	}
	private kartBellek = new WeakMap<TFile, { t: number; a: string; l: SoruCevap[] }>();
	/** Kendi yazdığımız not aynı anda yeniden okunabilsin. */
	kartUnut(f: TFile): void { this.kartBellek.delete(f); }
	/** Değişmeyen not ikinci kez okunmaz; büyük kasada okuma parça parça yapılır, ekran donmaz. */
	async kartlar(klasor: string): Promise<{ soru: string; cevap: string; not: string }[]> {
		const k = klasor.trim() ? normalizePath(klasor.trim()) + '/' : '', o: { soru: string; cevap: string; not: string }[] = [], y = this.ayrac(), a = JSON.stringify(y);
		let n = 0;
		for (const f of this.app.vault.getMarkdownFiles()) {
			if (!f.path.startsWith(k) || this.tur(f) === 'cizim') continue;
			const t = f.stat.mtime;
			let b = this.kartBellek.get(f);
			if (b?.t !== t || b.a !== a) {
				if (++n % 50 === 0) await nefes();
				b = { t, a, l: kartlar(await this.app.vault.cachedRead(f), y) };
				this.kartBellek.set(f, b);
			}
			for (const c of b.l) o.push({ ...c, not: f.path });
		}
		return o;
	}
}
