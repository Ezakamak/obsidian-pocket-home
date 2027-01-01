/*
 * Kasadaki tarihli görevlerin dizini. Hangi notta onay kutusu olduğu Obsidian'ın önbelleğinden bilinir, yalnız o notlar açılır:
 * ekran çizildikten sonra, azar azar. Notu değişmeyen dosya yeniden açılmaz, değişen tek dosya değişince okunur.
 * Öbür eklentilerin ayarına yalnız burada bakılır; eklenti yoksa ya da biçimi değişmişse varsayılanlar geçerlidir.
 */
import { type App, type CachedMetadata, type EventRef, TFile, moment as m_, normalizePath } from 'obsidian';
import type { Ayar } from './ayar.ts';
import type { Kasa } from './kasa.ts';
import { type Durum, type GorevKurali, type IsGunu, type Pano, VARSAYILAN, acikMi, degistir, duzIsaret, gorevCoz, gunMu, gunleri, panoAyari, panoKur, saatMi, satirlar, tasksGorur, tasksIsaret } from './veri/gorev.ts';
import { type TnAyar, type TnIz, fcKlasorleri, fullCalendar, taskNotes, tnAyari, tnIsaretle, tnIz } from './veri/gorev_not.ts';
import { GUNLU } from './veri/gunluk.ts';
import { alan, dizi, yaziya } from './veri/json.ts';

const moment = m_ as unknown as (d?: string | Date, f?: string, kesin?: boolean) => { format(f: string): string; isValid(): boolean };
/** satir: onay kutusu. not: notun kendisi görev. etkinlik: kutusu olmayan takvim kaydı. gec: geçince geciken sayılacağı gün. */
export interface Is { yol: string; not: string; tur: 'satir' | 'not' | 'etkinlik'; satir: number; ham: string; metin: string; durum: Durum; gunler: IsGunu[]; olur?: (gun: string) => boolean; s: string; b: string; gec: string; oncelik: number; tekrar: boolean; bag: string }
/** tamam: yazıldı. kayip: satır bulunamadı. tekrar: yinelenen görev, burada işaretlenirse sonraki tarihi yazılmaz. */
export type Sonuc = 'tamam' | 'kayip' | 'tekrar';
interface Kural { gorev: GorevKurali; tasks: { tarih: boolean; dataview: boolean }; kanban: Record<string, string>; tn: TnAyar | null; fc: string[]; sablon: string[]; sablonNot: string; atla: string[] }

const TASKS = 'obsidian-tasks-plugin', BOS: Is[] = [];
const TIP: Record<string, Durum> = { TODO: 'acik', IN_PROGRESS: 'suren', ON_HOLD: 'acik', DONE: 'bitti', CANCELLED: 'iptal', NON_TASK: 'degil' };
const KANBAN = ['date-trigger', 'time-trigger', 'date-format', 'time-format'] as const;
const klasor = (s: string): string => { const k = normalizePath(s.trim()); return s.trim() && k !== '/' ? k + '/' : ''; };
const ara = (ms: number): Promise<void> => new Promise((t) => { window.setTimeout(t, ms); });
const bugunu = (): string => moment().format('YYYY-MM-DD');

export class Dizin {
	private kayit = new Map<string, { t: number; l: Is[] }>();
	private sira = new Map<string, TFile>();
	/** Obsidian'ın henüz çözmediği notlar. */
	private eksik = new Set<string>();
	private kural: Kural = { gorev: VARSAYILAN, tasks: { tarih: false, dataview: false }, kanban: {}, tn: null, fc: [], sablon: [], sablonNot: '', atla: [] };
	private anahtar = '';
	private bakildi = 0;
	private hamAyar: unknown[] = [];
	private hazir: Promise<void> = Promise.resolve();
	private basladi = false;
	private suren = false;
	private tur = 0;
	/** Bu oturumda işaretlenenlerin önceki hâli. Satırda anahtar yol ve yazılan satır, görev notunda yol. */
	private geriSatir = new Map<string, { eski: string; t: number }>();
	private geriNot = new Map<string, { eski: TnIz; yeni: TnIz; t: number }>();
	/** Kural değişince artar; çözülmüş günlük notlar buna göre yenilenir. */
	surum = 0;
	constructor(private app: App, private ayar: () => Ayar, private kasa: Kasa, private haber: () => void) {}

	private eklenti(id: string): Record<string, unknown> | null { const p = alan(this.app, 'plugins', 'plugins', id); return p && typeof p === 'object' ? (p as Record<string, unknown>) : null; }
	/** Açık eklentinin ayarı; kapalıysa null, okunamadıysa undefined. Tasks ayarını dışarı vermez, kendi dosyasından okunur. */
	private async eklentiAyari(id: string): Promise<unknown> {
		const p = this.eklenti(id);
		if (!p) return null;
		try { return p.settings && typeof p.settings === 'object' ? p.settings : typeof p.loadData === 'function' ? ((await (p.loadData as () => Promise<unknown>)()) ?? {}) : {}; } catch { return undefined; }
	}
	/** Tasks eklentisinin belgeli işaretleme işlevi (7.2 ve sonrası); yoksa null. */
	private tasksIslevi(): ((satir: string, yol: string) => unknown) | null {
		try { const a = this.eklenti(TASKS)?.apiV1, f = alan(a, 'executeToggleTaskDoneCommand'); return typeof f === 'function' ? (s, y) => (f as (s: string, y: string) => unknown).call(a, s, y) : null; } catch { return null; }
	}
	private cekirdek(id: string): unknown { try { return (this.app as unknown as { internalPlugins?: { getPluginById?(id: string): unknown } }).internalPlugins?.getPluginById?.(id); } catch { return null; } }
	/** Öbür eklentilerin ayarını okur, en çok on saniyede bir. Değiştiyse dizin baştan kurulur. Hata vermez: okunamayan ayar ekranı durdurmaz. */
	hazirla(hemen = false): Promise<void> {
		if (hemen || Date.now() - this.bakildi >= 10000) { this.bakildi = Date.now(); this.hazir = this.kuralOku().catch((e) => console.error('Pocket Home', e)); }
		return this.hazir;
	}
	private async kuralOku(): Promise<void> {
		const yeni = await Promise.all([TASKS, 'obsidian-kanban', 'tasknotes', 'obsidian-full-calendar', 'full-calendar-remastered', 'templater-obsidian'].map((x) => this.eklentiAyari(x)));
		/* ayar dosyası o an yazılıyor olabilir: okunamayanın yerine son bilinen konur */
		const [t, kb, tn, fc, fr, tp] = this.hamAyar = yeni.map((x, i) => (x === undefined ? this.hamAyar[i] ?? {} : x));
		const durum = { ...VARSAYILAN.durum }, metin = (x: unknown, k: string): string => { const v = alan(x, k); return typeof v === 'string' ? v : ''; };
		for (const s of [...dizi(alan(t, 'statusSettings', 'coreStatuses')), ...dizi(alan(t, 'statusSettings', 'customStatuses'))]) { const i = metin(s, 'symbol'), d = TIP[metin(s, 'type')]; if (i && d) durum[i] = d; }
		const k: Kural = {
			gorev: { suzgec: metin(t, 'globalFilter').trim(), durum, serbest: !!t }, tasks: { tarih: !!t && alan(t, 'setDoneDate') !== false, dataview: metin(t, 'taskFormat') === 'dataview' },
			kanban: Object.fromEntries(KANBAN.map((x) => [x, metin(kb, x)])), tn: tn ? tnAyari(tn) : null, fc: [...fcKlasorleri(fc), ...fcKlasorleri(fr)].map(klasor).filter(Boolean),
			sablon: [metin(alan(this.cekirdek('templates'), 'instance', 'options'), 'folder'), metin(tp, 'templates_folder')].map(klasor).filter(Boolean), sablonNot: this.kasa.sablon(), atla: this.ayar().gorevAtla.split(',').map(klasor).filter(Boolean),
		}, a = JSON.stringify(k);
		if (a === this.anahtar) return;
		this.anahtar = a; this.kural = k; this.surum++;
		this.kayit.clear();
		if (this.basladi) void this.tara();
	}
	/** Ekran ilk kez çizilince çağrılır. */
	basla(ms = 350): void {
		if (!this.ayar().gorevKasa) return;
		this.basladi = true;
		window.setTimeout(() => void this.tara(), ms);
	}
	/** Ayar değişti. */
	async yenile(): Promise<void> {
		if (!this.ayar().gorevKasa) { this.basladi = false; this.tur++; this.sira.clear(); this.kayit.clear(); }
		await this.hazirla(true);
		if (this.ayar().gorevKasa && !this.basladi) { this.basladi = true; void this.tara(); }
		this.haber();
	}
	dur(): void { this.basladi = false; this.tur++; this.sira.clear(); }
	olaylar(): EventRef[] {
		const { vault, metadataCache: mc } = this.app;
		return [
			mc.on('changed', (f, metin, c) => { if (!this.basladi) return; this.eksik.delete(f.path); this.sira.delete(f.path); if (typeof metin === 'string') { if (this.isle(f, metin, c)) this.haber(); } else { this.bak(f, true); void this.yuru(); } }),
			/* ilk açılışta Obsidian'ın önbelleği dolmadan bakılan notlar */
			mc.on('resolved', () => { if (!this.basladi || !this.eksik.size) return; for (const y of [...this.eksik]) { const f = vault.getFileByPath(y); if (f && !mc.getFileCache(f)) continue; this.eksik.delete(y); if (f) this.bak(f); } void this.yuru(); }),
			vault.on('delete', (f) => { this.sira.delete(f.path); this.eksik.delete(f.path); if (this.kayit.get(f.path)?.l.length) { this.kayit.delete(f.path); this.haber(); } else this.kayit.delete(f.path); }),
			vault.on('rename', (f, eski) => {
				if (!this.basladi || !(f instanceof TFile)) return;
				const k = this.kayit.get(eski);
				this.kayit.delete(eski); this.sira.delete(eski); this.eksik.delete(eski);
				/* içerik aynıdır, yeniden okunmaz; kuralı klasöre bağlı olan not (şablon, etkinlik, günlük) yeniden çözülür */
				if (k?.l.every((x) => x.tur === 'satir') && !this.kural.fc.length && !this.atlanir(f) && !this.kural.gorev.suzgec) this.kayit.set(f.path, { t: k.t, l: k.l.map((x) => ({ ...x, yol: f.path, not: f.basename })) }); else { this.bak(f); void this.yuru(); }
				if (k?.l.length) this.haber();
			}),
		];
	}

	private atlanir(f: TFile, c: CachedMetadata | null = this.app.metadataCache.getFileCache(f)): boolean {
		const { sablon, sablonNot, atla } = this.kural, y = f.path;
		return f.extension !== 'md' || y.endsWith('.excalidraw.md') || !!c?.frontmatter?.['excalidraw-plugin'] || y === sablonNot || atla.some((k) => y.startsWith(k)) || (sablon.some((k) => y.startsWith(k)) && !this.kasa.gunu(y));
	}
	/** Notu açmadan bakar: gerekmiyorsa geçer, özellikleri yetiyorsa çözer, satırları gerekiyorsa sıraya koyar. */
	private bak(f: TFile, zorla = false): void {
		if (!zorla && this.kayit.get(f.path)?.t === f.stat.mtime) return;
		const c = this.app.metadataCache.getFileCache(f);
		if (!c) { this.eksik.add(f.path); return; }
		if (c.listItems?.some((x) => x.task !== undefined) && !this.atlanir(f, c)) this.sira.set(f.path, f); else this.isle(f, null, c);
	}
	private async tara(): Promise<void> {
		const n = ++this.tur;
		await this.hazirla();
		/* en son yazılan notlar önce */
		const l = this.app.vault.getMarkdownFiles().map((f) => [f.stat.mtime, f] as const).sort((a, b) => b[0] - a[0]);
		for (let i = 0; i < l.length; i++) {
			if (i % 250 === 249) await ara(0);
			if (n !== this.tur) return;
			this.bak(l[i]![1]);
		}
		await this.yuru();
		if (n === this.tur) this.haber();
	}
	/** Sıradaki notları küçük öbeklerle okur; aralarda ekran boş kalır. */
	private async yuru(): Promise<void> {
		if (this.suren) return;
		this.suren = true;
		/* ilk sonuç hemen görünür, sonra ekran gittikçe seyrek yenilenir */
		let degisti = false, bildi = Date.now(), aralik = 400;
		try {
			while (this.sira.size) {
				const p = [...this.sira.values()].slice(0, 10), tur = this.tur;
				await Promise.all(p.map(async (f) => {
					const t = f.stat.mtime, m = await this.app.vault.cachedRead(f).catch(() => '');
					if (this.sira.get(f.path) === f && tur === this.tur) { this.sira.delete(f.path); if (this.isle(f, m, this.app.metadataCache.getFileCache(f), t)) degisti = true; }
				}));
				if (degisti && Date.now() - bildi > aralik) { bildi = Date.now(); aralik *= 2; degisti = false; this.haber(); }
				await ara(4);
			}
		} finally { this.suren = false; }
		if (degisti) this.haber();
	}
	/** true: bu notun gösterilen işleri değişmiş olabilir. */
	private isle(f: TFile, metin: string | null, c: CachedMetadata | null, t = f.stat.mtime): boolean {
		const eski = this.kayit.get(f.path)?.l ?? BOS;
		let l = BOS;
		/* beklenmedik bir özellik yalnız o notu gizler, taramayı durdurmaz */
		try { if (!this.atlanir(f, c)) l = this.coz(f, metin, c); } catch (e) { console.error('Pocket Home', f.path, e); }
		if (l.length || metin !== null) this.kayit.set(f.path, { t, l }); else this.kayit.delete(f.path);
		return l.length > 0 || eski.length > 0;
	}
	private coz(f: TFile, metin: string | null, c: CachedMetadata | null, no: number[] | null = (c?.listItems ?? []).filter((x) => x.task !== undefined).map((x) => x.position.start.line)): Is[] {
		const k = this.kural, o: Is[] = [], fm: Record<string, unknown> | undefined = c?.frontmatter;
		if (fm) {
			const n = (k.tn && !k.tn.atla.some((x) => f.path.startsWith(x + '/')) ? taskNotes(fm, f.basename, k.tn) : null) ?? (k.fc.some((x) => f.path.startsWith(x)) ? fullCalendar(fm, f.basename) : null);
			if (n) o.push({ yol: f.path, not: f.basename, satir: -1, ham: '', bag: '', ...n });
		}
		if (!metin || (no && !no.length)) return o;
		const pano = !!fm?.['kanban-plugin'], p = pano ? this.pano(metin) : undefined, ozel = !!p, gunluk = k.gorev.suzgec !== '' && this.kasa.gunu(f.path) !== '';
		for (const s of satirlar(metin, no, pano)) {
			if (!ozel && !GUNLU.test(s.ham)) continue;
			if (k.gorev.suzgec && !gunluk && !s.ham.includes(k.gorev.suzgec)) continue;
			const x = this.satirdan(f.path, f.basename, s, p);
			if (x?.gunler.length) o.push(x);
		}
		return o.length ? o : BOS;
	}
	/** Görev olmayan ya da iptal edilen satır: null. gunler boşsa satırın kendi tarihi yoktur. */
	satirdan(yol: string, not: string, s: { satir: number; ham: string }, pano?: Pano): Is | null {
		const c = gorevCoz(s.ham, this.kural.gorev, pano);
		return c && (acikMi(c) || c.durum === 'bitti') ? { yol, not, tur: 'satir', satir: s.satir, ham: s.ham, metin: c.metin, durum: c.durum, gunler: gunleri(c), s: c.saat, b: c.bitis, gec: c.son || c.plan, oncelik: c.oncelik, tekrar: c.tekrar !== '', bag: c.bag } : null;
	}
	/** Panonun kendi ayarı eklentinin ayarından önce gelir. Tarih biçimi seçilmemişse Kanban günlük notun biçimini kullanır. undefined: her şey varsayılan. */
	private pano(metin: string): Pano | undefined {
		const a = panoAyari(metin), al = (k: (typeof KANBAN)[number]): string => yaziya(a[k]) || this.kural.kanban[k] || '', gt = al('date-trigger'), st = al('time-trigger'), gb = [al('date-format') || this.kasa.bicim(), 'YYYY-MM-DD'], sb = [al('time-format'), 'HH:mm', 'H:mm', 'h:mm a'];
		if ((!gt || gt === '@') && (!st || st === '@@') && gb[0] === gb[1] && (!sb[0] || sb[0] === sb[1])) return undefined;
		const dene = (s: string, l: string[], f: string): string => { for (const b of l) { const m = b ? moment(s, b, true) : null; if (m?.isValid()) return m.format(f); } return ''; };
		return panoKur(gt || '@', st || '@@', (s) => gunMu(dene(s.trim(), gb, 'YYYY-MM-DD') || dene((s.split('/').pop() ?? '').replace(/\.md$/, ''), gb, 'YYYY-MM-DD')), (s) => saatMi(dene(s.trim(), sb, 'HH:mm')));
	}
	/** Bilinen bütün işler: önce notun kendisi görev olanlar. */
	hepsi(): Is[] { const a: Is[] = [], b: Is[] = []; for (const { l } of this.kayit.values()) for (const x of l) (x.tur === 'satir' ? b : a).push(x); return a.concat(b); }
	/** Dizinin durumu; testler ve ölçüm için. */
	durum(): { not: number; is: number; bekleyen: number } { let n = 0; for (const { l } of this.kayit.values()) n += l.length; return { not: this.kayit.size, is: n, bekleyen: this.sira.size + this.eksik.size }; }

	/** İşaretler ya da geri alır. Yalnız o satır, görev notunda yalnız iki özellik değişir. */
	async isaretle(x: Is, ok: boolean): Promise<Sonuc> {
		await this.hazirla(true);
		/* İşareti kaldırmak önceki hâli geri getirir ([/], "in-progress"). Yeniden koymak ancak hemen ardındansa: sonradan bitirilen iş bugün biter */
		const k = this.kural, bugun = bugunu(), geri = <T extends { t: number }>(e: T | undefined): T | undefined => (e && (!ok || Date.now() - e.t < 60000) ? e : undefined);
		if (x.tur !== 'satir') {
			if (x.tekrar || x.tur === 'etkinlik') return 'tekrar';
			let oldu = false;
			const tn = k.tn, e = geri(this.geriNot.get(x.yol));
			if (tn) await this.kasa.ozellik(x.yol, (f) => {
				const eski = tnIz(f, tn);
				oldu = tnIsaretle(f, tn, ok, bugun, e && JSON.stringify(e.yeni) === JSON.stringify(eski) ? e.eski : undefined);
				if (oldu) this.geriNot.set(x.yol, { eski, yeni: tnIz(f, tn), t: Date.now() });
			});
			if (oldu) x.durum = ok ? 'bitti' : 'acik';
			return oldu ? 'tamam' : 'kayip';
		}
		const c = gorevCoz(x.ham, k.gorev), islev = this.tasksIslevi(), bizim = tasksGorur(x.ham, k.gorev), e = geri(this.geriSatir.get(`${x.yol}\n${x.ham}`));
		/* Tasks yinelemeyi yalnız kendi biçiminde ve tanıdığı satırda görür; göremezse sonraki tarih yazılmaz */
		if (!e && c?.tekrar && (c.tekrar === 'reminder' || !islev || !bizim || (c.tekrar === 'dataview') !== k.tasks.dataview)) return 'tekrar';
		let yeni = '', satir = '', kaldi = false;
		const oldu = await this.kasa.listeYaz(x.yol, (m) => {
			const y = degistir(m, x, (ham) => {
				let s: string | null = e?.eski ?? null;
				if (s === null && islev) try { s = tasksIsaret(ham, ok, k.gorev, (q) => islev(q, x.yol)); } catch (e) { console.error('Pocket Home', e); }
				if (s === null && c?.tekrar) { kaldi = true; return null; }
				return satir = s ?? duzIsaret(ham, ok, k.tasks.tarih && bizim ? bugun : '', k.tasks.dataview);
			});
			if (y !== null) yeni = y;
			return y;
		});
		if (!oldu) return kaldi ? 'tekrar' : 'kayip';
		/* yinelenip silinen görevden kalan satır bitmiş değildir, geri alınacak bir şey yoktur */
		const s = satir.includes('\n') ? null : gorevCoz(satir, k.gorev);
		if (s && (s.durum === 'bitti') === ok) this.geriSatir.set(`${x.yol}\n${satir}`, { eski: x.ham, t: Date.now() });
		/* Obsidian'ın önbelleği birazdan yenilenir; o zamana kadar yazılan metin geçerlidir */
		const f = this.app.vault.getFileByPath(x.yol), fc = f && this.app.metadataCache.getFileCache(f);
		if (f && this.basladi && !this.atlanir(f, fc)) this.kayit.set(f.path, { t: f.stat.mtime, l: this.coz(f, yeni, fc, null) });
		return 'tamam';
	}
}
