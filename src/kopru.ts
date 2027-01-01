import { _t, ingilizce, yer } from './dil.ts';
import { type Tur, dosyaOzeti, onizlemeler, sutunlar, temizAd } from './veri/dosya.ts';
import { Komutlar } from './komut.ts';
import { type App, Notice, TFile, TFolder, normalizePath, Platform } from 'obsidian';
import type { Ayar } from './ayar.ts';
import { type Giris, ayrikla } from './ayrikla.ts';
import type { CanliAl, Hizmet, Secenek, Sonuc } from './hizmet.ts';
import type { Dizin, Is } from './dizin.ts';
import type { Kasa } from './kasa.ts';
import { acikMi } from './veri/gorev.ts';
import { bul, type Gun, type Harcama, gorevSatiri, harcamaSatiri, isaretle, listeyeEkle, sil } from './veri/gunluk.ts';
import { type HarcamaOzeti, harcamaOzeti, seri } from './veri/gunluk_ozet.ts';
import { type Durak, type Hava, KAYNAK, LIGLER, type Mac, type Sehir } from './veri/ag.ts';
import { type AyEvresi, ayEvresi } from './veri/ay.ts';
import { geriKoy } from './veri/liste.ts';
import { dunyada, siradaki, ulkede, uluslararasi } from './veri/ozel.ts';

const iso = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const gunEkle = (n: number, d = new Date()): Date => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12); return x; };
const once = (t: number): string => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? _t('az önce') : m < 60 ? _t('{0} dk önce', m) : m < 1440 ? _t('{0} sa önce', Math.floor(m / 60)) : _t('{0} gün önce', Math.floor(m / 1440)); };
const FOTO = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'avif']);

/** h, b: saat ve bitişi. ac: başka nottan gelir, yazısı o notu açar; not: o notun adı (notun kendisi görevse adı zaten yazıdır, boştur). son: o gün son gündür. on: öncelik. ol: etkinlik, kutusu yoktur. */
export interface EkranGorev { id: number; d: string; t: string; h: string; b: string; ok: boolean; ac: boolean; not: string; son: boolean; on: number; ol: boolean; is: Is }
interface Madde { t: string; ok: boolean; satir: number; ham: string }
export interface Liste { ad: string; yol: string; m: Madde[] }
const GALERI = 'album-gallery';
/** gun: bugünden geriye 35 gün, yapıldıysa 1. seri: üst üste gün; geçmiş daha okunmadıysa null. */
export interface Aliskanlik { ad: string; ok: boolean; seri: number | null; gun: number[] }
interface Klasor { ad: string; yol: string; sayi: number }
/** tur: notsa boş; ad: türün adı (Çizim, Pano…); alt: panonun sütunları; resim: çizimin kaydedilmiş resmi, koyu: koyu zemin için çizilmiş. */
interface Not { yol: string; t: string; w: string; d: string; tur: Tur; ad: string; alt: string; resim: string; koyu: boolean }
export interface Durum {
	hava: (Hava & { kar: number }) | null; t: EkranGorev[]; /** Günü geçmiş açık görevler; d son gündür, en yenisi önde. */ gec: EkranGorev[]; p: { id: number; t: string; n: number; ham: Harcama }[]; butce: number;
	a: Aliskanlik[]; mood: number; ozet: string; no: Not[]; klasor(yol: string): Klasor[]; notlar(yol: string): Not[];
	/** hal: canlı bilgi neden yok. tam: kaynak yalnız tam dakika verir. */
	sehir: Sehir; durak: string; durakAd: string; bus: { kod: string; ad: string; varis: number[]; tarife: string; hal: '' | 'bekle' | 'hata'; tam: boolean }[];
	mac: unknown[]; haber: [string, string, string, number, string][]; haberVar: boolean; kart: { soru: string; cevap: string; not: string }[]; kartHazir: boolean;
	hata: { id: string; src: string; ad: string }[]; foto: { yil: { src: string; ad: string; yil: number } | null; albumler: { ad: string; src: string; sayi: number; yol: string }[]; durum: 'yok' | 'kapali' | 'bos' };
	sonra: unknown[]; bekliyor: boolean; macHata: boolean; ozelBugun: string; tatil: { ad: string; gun: number } | null; gizli: boolean; mobil: boolean;
	liste: Liste[];
	kur: { tarih: string; tl: Record<string, number>; altin: number | null } | null;
}
/** Cihazın bölgesi; bulunamazsa dilinden. */
function bolge(): string { const l = navigator.language || ''; return Intl.DateTimeFormat().resolvedOptions().timeZone === 'Europe/Istanbul' ? 'TR' : (/-([A-Z]{2})\b/.exec(l)?.[1] ?? (l.startsWith('tr') ? 'TR' : 'US')); }
export const ulkelerim = (a: Ayar): string[] => a.ulkeler ?? [bolge()];
export const ulkeAdi = (k: string): string => { try { return new Intl.DisplayNames([yer()], { type: 'region' }).of(k) ?? k; } catch { return k; } };
const yapildi = (g: Gun | undefined, ad: string): boolean => !!g?.aliskanliklar.some((x) => x.ad === ad && x.bitti);
interface Sahip { app: App; ayar: Ayar; kasa: Kasa; dizin: Dizin; hizmet: Hizmet; kaydet(kim?: Kopru): void; ayarAc(): void; cubuk(gizle: boolean): void; ayarDegisti(): void }

/** Ekranın veri kapısı. al() her çizimde çağrılır ve hiç beklemez; kasa değişince topla() önbelleği tazeler. */
export class Kopru {
	private gunler: { tarih: Date; gun: Gun }[] = [];
	private ayGun: { tarih: Date; gun: Gun }[] = [];
	private acikAy: [number, number] | null = null;
	private mood = 0;
	private kart: Durum['kart'] = [];
	private liste: Liste[] = [];
	private foto: Omit<Durum['foto'], 'durum'> = { yil: null, albumler: [] };
	private hata: Durum['hata'] = [];
	private durakAd = '';
	private hatAd = new Map<string, string>();
	private sira = 0;
	private kayit = 0;
	readonly komut: Komutlar;
	constructor(private s: Sahip, private ciz: () => void) { this.komut = new Komutlar(s.app, s.ayar, () => s.kaydet(this)); }

	/** d kopya değildir: bütün görünümler aynı nesneyi kullanır, biri ötekinin verisini eski hâline döndüremez. */
	/** iPhone, iPad ya da Mac: harita bağlantısı Apple Haritalar'a gider. */
	get elma(): boolean { return Platform.isIosApp || Platform.isMacOS; }
	ilk(): Record<string, unknown> { const a = this.s.ayar; return { lay: a.yerlesim.map((x) => [...x]), tl: [...a.araclar], lg: [...a.ligler], walk: a.otobus.yurume, d: a.veri }; }
	konum(): string { return this.s.ayar.konum?.ad.split(',')[0] ?? ''; }
	/** Havanın şehri, varsa. Canlı kartlar ilk seçimi önermek için okur. */
	yer(): { ad: string; en: number; boy: number } | null { const k = this.s.ayar.konum; return k && { ...k }; }
	kartOku<T>(ad: string, s: Secenek, cek: (al: CanliAl) => Promise<T | null>): Sonuc<T> { return this.s.hizmet.canli(ad, s, cek); }
	kartSakli(ad: string): unknown { return this.s.hizmet.sakli(ad); }
	/** Araç kaldırıldıktan sonra gelen kayıt yazılmaz. */
	kartSakla(ad: string, d: unknown, omur: number): void { if (this.s.ayar.araclar.includes(ad.split('/')[0]!)) this.s.hizmet.sakla(ad, d, omur); }
	yeniden(on: string, en?: number): void { this.s.hizmet.yeniden(on, en); }
	coz(q: string | undefined): Giris | null { return ayrikla(q ?? ''); }
	ayar(): void { this.s.ayarAc(); }

	/** Kasadan okur. Art arda çağrılırsa yalnız sonuncusunun sonucu kullanılır. */
	async topla(tam = false): Promise<void> {
		const n = ++this.sira, { kasa, ayar, dizin } = this.s, bugun = new Date(), kural = dizin.hazirla();
		const gunler = await Promise.all([0, 1, 2, 3, 4, 5, 6].map(async (i) => { const tarih = gunEkle(i); return { tarih, gun: await kasa.gun(tarih) }; }));
		const ay = this.acikAy, ayGun = ay ? (await Promise.all(Array.from({ length: new Date(ay[0], ay[1] + 1, 0).getDate() }, async (_, i) => { const tarih = new Date(ay[0], ay[1], i + 1, 12); return { tarih, gun: await kasa.gun(tarih) }; }))).filter((g) => !gunler.some((x) => iso(x.tarih) === iso(g.tarih))) : [];
		/* ilk okuma bütün kasayı gezebilir: ekran çizildikten sonra yapılır */
		const kartVar = ayar.araclar.includes('kart'), kart = kartVar && this.kartHazir ? await kasa.kartlar(ayar.dersNotlari) : this.kart;
		const liste = ayar.araclar.includes('liste') ? await kasa.listeler(ayar.listeKlasoru) : [];
		const ozet = await this.ozetOku(kasa.sonNotlar(1)[0]);
		await kural;
		if (n !== this.sira) return;
		for (const [id, s] of this.yazilan) if (s < n) this.yazilan.delete(id);
		this.ozet = ozet;
		this.gunler = gunler; this.ayGun = ayGun; this.kart = kart; this.liste = liste; this.mood = kasa.ruh(bugun);
		this.islerKur();
		if (tam || !this.foto.albumler.length) this.fotoTopla();
		this.ciz();
		if (kartVar && !this.kartHazir) window.setTimeout(() => void this.kartIlk(), 60);
		if (this.eskiIstendi) void this.eskiOku();
		const { durak: d, sehir } = ayar.otobus;
		if (d && !this.durakAd && Date.now() - this.durakSon > 60000 && ayar.araclar.includes('bus')) { this.durakSon = Date.now(); void this.s.hizmet.durakBilgi(sehir, d).then((b) => { if (b && b !== 'hata' && ayar.otobus.durak === d && ayar.otobus.sehir === sehir) { this.durakOku(b); this.ciz(); } }); }
	}
	private kartHazir = false;
	private kartSuren = false;
	private async kartIlk(): Promise<void> {
		if (this.kartSuren) return;
		this.kartSuren = true;
		try { const l = await this.s.kasa.kartlar(this.s.ayar.dersNotlari); if (!this.kartHazir) { this.kart = l; this.kartHazir = true; this.ciz(); } } catch (e) { console.error('Pocket Home', e); } finally { this.kartSuren = false; }
	}
	private ozetSon = { yol: '', t: 0, o: '' };
	/** En son notun özeti. Resmi olan çizim açılmaz, değişmeyen dosya yeniden okunmaz. */
	private async ozetOku(f: TFile | undefined): Promise<string> {
		if (!f) return '';
		const tur = this.s.kasa.tur(f), t = f.stat.mtime, e = this.ozetSon;
		if (tur === 'cizim' && this.onizleme(f)) return '';
		if (e.yol === f.path && e.t === t) return e.o;
		const o = dosyaOzeti(await this.s.app.vault.cachedRead(f).catch(() => ''), tur, f.extension);
		this.ozetSon = { yol: f.path, t, o };
		return o;
	}
	/* Planın işleri: okunan günlük notlardan ve kasanın dizininden. Yalnız ekranda görünebilecek günler (bu hafta ve açık ay) ile gecikenler. */
	private isler: EkranGorev[] = [];
	private gec: EkranGorev[] = [];
	private kimlik = new Map<string, number>();
	private kimSon = 0;
	private satirlari = new WeakMap<Gun, { s: string; l: Is[] }>();
	/** Kasadaki görevler değişti. Gösterilen bir şey değişmediyse ekran yeniden çizilmez. */
	islerDegisti(): void { const iz = (): string => [...this.isler, ...this.gec].map((x) => `${x.id} ${x.d} ${x.ok} ${x.h} ${x.b} ${x.t} ${x.not} ${x.on}`).join('\n'), a = iz(); this.islerKur(); if (iz() !== a) this.ciz(); }
	private islerKur(): void {
		const { app, dizin, kasa, ayar } = this.s, bugun = iso(new Date()), t: EkranGorev[] = [], gec: EkranGorev[] = [], gunluk = [...this.gunler, ...this.ayGun].map((x) => ({ ...x, g: iso(x.tarih), yol: kasa.yol(x.tarih) })), G = new Set(gunluk.map((x) => x.g)), okunan = new Set(gunluk.map((x) => x.yol)), eski = this.kimlik, sirala = new Intl.Collator(yer());
		this.kimlik = new Map();
		/* numara işin kendisine bağlıdır: liste yenilenince ekrandaki düğme başka işi işaretlemez */
		const no = (x: Is): number => { const k = `${x.yol}\n${x.satir}\n${x.ham}`, n = this.kimlik.get(k) ?? eski.get(k) ?? ++this.kimSon; this.kimlik.set(k, n); return n; };
		const yap = (x: Is, d: string, h: string, b: string, son: boolean, ac = true): EkranGorev => ({ id: no(x), d, t: x.metin, h, b, ok: x.durum === 'bitti', ac, not: ac && x.tur === 'satir' ? x.not : '', son, on: x.oncelik, ol: x.tur === 'etkinlik', is: x });
		/* Görev notunun kendi kutusu ve yalnız o nota giden bağlantı satırı aynı iştir, notun göründüğü gün bir kez yazılır. Yazısı notun adından başkaysa ayrı iştir; not bittiyse açık satır saklanmaz */
		const l = ayar.gorevKasa ? dizin.hepsi() : [], notlar = new Map(l.flatMap((x) => (x.tur === 'not' ? [[x.yol, x] as const] : []))), adlar = new Set([...notlar.values()].flatMap((x) => [x.metin.toLowerCase(), x.not.toLowerCase()]));
		const tekle = (x: Is): Is => {
			const ad = adlar.size && x.tur === 'satir' ? x.metin.toLowerCase() : '', n = adlar.has(ad) ? notlar.get(x.bag ? app.metadataCache.getFirstLinkpathDest(x.bag, x.yol)?.path ?? '' : x.yol) : undefined;
			if (!n || (ad !== n.metin.toLowerCase() && ad !== n.not.toLowerCase()) || (acikMi(x) && !acikMi(n))) return x;
			const var_ = (g: string): boolean => n.gunler.some((y) => y.g === g);
			return { ...x, gunler: x.gunler.filter((g) => !var_(g.g)), gec: var_(x.gec) || var_(bugun) ? '' : x.gec };
		};
		const koy = (x: Is, kendi = ''): void => {
			if (x.olur) { for (const g of G) if (x.olur(g)) t.push(yap(x, g, x.s, x.b, false)); } else for (const g of x.gunler) if (G.has(g.g)) t.push(yap(x, g.g, g.s, g.b, g.son, g.g !== kendi));
			if (ayar.gorevGec && x.gec && x.gec < bugun && acikMi(x) && !x.gunler.some((g) => g.g === bugun)) gec.push(yap(x, x.gec, '', '', false));
		};
		for (const { g, gun, yol } of gunluk) {
			const iz = `${dizin.surum} ${ayar.gorevKasa} ${yol}`;
			let s = this.satirlari.get(gun);
			if (s?.s !== iz) this.satirlari.set(gun, s = { s: iz, l: gun.kutular.flatMap((k) => { const x = k.tarihli && !ayar.gorevKasa ? null : dizin.satirdan(yol, yol.split('/').pop()!.slice(0, -3), k); return x && (x.gunler.length || !k.tarihli) ? [x] : []; }) });
			/* kendi tarihi olan satır o güne aittir, tarihi olmayan notun gününde kalır */
			for (const x of s.l) if (ayar.gorevKasa && x.gunler.length) koy(tekle(x), g); else t.push(yap(x, g, x.s, x.b, false, false));
		}
		const n = t.length;
		for (const x of l) if (!okunan.has(x.yol) || x.tur !== 'satir') koy(tekle(x));
		t.push(...t.splice(n).sort((a, b) => sirala.compare(a.is.yol, b.is.yol) || a.is.satir - b.is.satir));
		this.isler = t; this.gec = gec.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0) || b.on - a.on || sirala.compare(a.t, b.t));
	}
	/* Alışkanlık, harcama ve ruh hâlinin geçmişi. Anahtar gün (iso), bugün burada değildir. */
	private eski = new Map<string, Gun>();
	private eskiRuh: number[] = [];
	private eskiIstendi = false;
	private eskiHazir = false;
	private eskiSuren = false;
	private eskiYine = false;
	private bekleyen = new Map<string, { ok: boolean }>();
	/** Geçmiş, onu gösteren kart ya da ekran ilk çizildikten sonra okunur: açılışı bekletmez, bu araçlar yoksa hiç okunmaz. */
	eskiIste(ms = 250): void { if (this.eskiIstendi) return; this.eskiIstendi = true; window.setTimeout(() => void this.eskiOku(), ms); }
	/** Açılamayan not o gün için kayıt yok sayılır, sonraki okumada yeniden denenir. Okuma sürerken yeniden istenirse bitince bir kez daha bakılır; aynı dosya iki kez birden açılmaz. */
	private async eskiOku(): Promise<void> {
		if (this.eskiSuren) { this.eskiYine = true; return; }
		this.eskiSuren = true;
		try { do { this.eskiYine = false; await this.eskiBak(); } while (this.eskiYine); } catch (e) { console.error('Pocket Home', e); } finally { this.eskiSuren = false; }
	}
	private async eskiBak(): Promise<void> {
		const { kasa, ayar } = this.s, b = new Date(), ali = ayar.araclar.includes('ali'), yeni = new Map<string, Gun>();
		const cek = (bas: number, son: number): Promise<unknown> => Promise.all(Array.from({ length: son - bas + 1 }, async (_, i) => { const t = gunEkle(-bas - i, b); const g = await kasa.gun(t, true).catch(() => null); if (g) yeni.set(iso(t), g); }));
		/* harcama geçen ayın birine kadar ister */
		let son = Math.max(ali ? 35 : 0, ayar.araclar.includes('para') ? b.getDate() - 1 + new Date(b.getFullYear(), b.getMonth(), 0).getDate() : 0);
		await cek(1, son);
		/* seri okunan günlerden uzunsa kırıldığı güne kadar geri gidilir */
		if (ali) while (son < 4000 && ayar.aliskanliklar.some((ad) => { for (let i = 1; i <= son; i++) if (!yapildi(yeni.get(iso(gunEkle(-i, b))), ad)) return false; return true; })) { await cek(son + 1, son + 35); son += 35; }
		const ruh = ali ? Array.from({ length: 13 }, (_, i) => kasa.ruh(gunEkle(i - 13, b))) : [];
		const ayni = this.eskiHazir && yeni.size === this.eski.size && [...yeni].every(([k, g]) => this.eski.get(k) === g) && String(ruh) === String(this.eskiRuh);
		this.eski = yeni; this.eskiRuh = ruh; this.eskiHazir = true;
		if (!ayni) this.ciz();
	}
	private bugun(): Date { return this.gunler[0]?.tarih ?? new Date(); }
	private aliskanliklar(): Aliskanlik[] {
		const b = this.bugun(), g = [this.gunler[0]?.gun, ...Array.from({ length: Math.max(34, this.eski.size) }, (_, i) => this.eski.get(iso(gunEkle(-i - 1, b))))];
		return this.s.ayar.aliskanliklar.map((ad) => { const ok = this.bekleyen.get(ad)?.ok ?? yapildi(g[0], ad), l = g.map((x, i) => ((i ? yapildi(x, ad) : ok) ? 1 : 0)), s = seri(l); return { ad, ok, seri: this.eskiHazir ? s.n : null, gun: l.slice(0, 35) }; });
	}
	/** Son 14 gün, eskiden bugüne; kayıt yoksa 0. */
	ruhlar(): number[] { return [...Array.from({ length: 13 }, (_, i) => this.eskiRuh[i] ?? 0), this.mood]; }
	/** hazir: geçmiş okundu mu. O güne kadar yalnız bugünün harcaması bellidir. */
	harcama(): { hazir: boolean; ozet: HarcamaOzeti; bugun: string } { const b = this.bugun(); return { hazir: this.eskiHazir, bugun: iso(b), ozet: harcamaOzeti(b, this.s.ayar.butce, (y, a, g) => this.harcamalar(iso(new Date(y, a, g, 12)))) }; }
	harcamalar(gun: string): readonly Harcama[] { return (gun === iso(this.bugun()) ? this.gunler[0]?.gun : this.eski.get(gun))?.harcamalar ?? []; }
	/** Harcama ekranındaki tutarlar, ayardaki para birimiyle. Kuruş varsa iki hane, yoksa hiç. */
	tutar(n: number): string { n = Math.round(n * 100) / 100; return `${n.toLocaleString(yer(), { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} ${this.s.ayar.birim}`; }
	private ozet = '';
	private durakSon = 0;
	durakDegisti(): void { this.durakAd = ''; this.durakSon = 0; this.hatAd.clear(); }
	private durakOku(b: Durak): void { this.durakAd = b.ad; this.hatAd = new Map(b.hatlar.map((h) => [h.kod, h.ad])); }
	/** Album Gallery kurulu mu, açık mı. Eklenti listesi belgelenmemiş bir uçtur; yoksa kurulu değil sayılır. */
	private galeri(): 'yok' | 'kapali' | 'bos' { const p = (this.s.app as unknown as { plugins?: { manifests?: Record<string, unknown>; enabledPlugins?: Set<string> } }).plugins; return !p?.manifests?.[GALERI] ? 'yok' : p.enabledPlugins?.has(GALERI) ? 'bos' : 'kapali'; }
	/** Kuruluysa galeriyi açar, değilse Obsidian'ın eklenti sayfasını. Kurma kararı orada kullanıcınındır. */
	albumGalerisi(): void {
		const { app } = this.s;
		if (this.galeri() !== 'bos') { window.open(`obsidian://show-plugin?id=${GALERI}`); return; }
		const f = app.vault.getFiles().find((x) => x.extension === 'gallery');
		if (f) void app.workspace.getLeaf('tab').openFile(f); else (app as unknown as { commands?: { executeCommandById(id: string): boolean } }).commands?.executeCommandById(`${GALERI}:create-gallery`);
	}
	private resimler(k: TFolder): TFile[] { const o: TFile[] = []; for (const c of k.children) if (c instanceof TFile) { if (FOTO.has(c.extension.toLowerCase())) o.push(c); } else if (c instanceof TFolder) o.push(...this.resimler(c)); return o; }
	private fotoTopla(): void {
		const { app, ayar } = this.s, bul = (y: string): TFolder | null => (y.trim() ? app.vault.getFolderByPath(normalizePath(y.trim())) : null), kok = bul(ayar.albumKoku) ?? app.vault.getMarkdownFiles().find((f) => f.name === 'album.md')?.parent?.parent ?? null, src = (f: TFile): string => app.vault.getResourcePath(f), b = new Date();
		const albumler = (kok?.children ?? []).filter((c): c is TFolder => c instanceof TFolder).map((k) => {
			const l = this.resimler(k), a = k.children.find((c): c is TFile => c instanceof TFile && c.name === 'album.md'), kp: unknown = a && app.metadataCache.getFileCache(a)?.frontmatter?.cover;
			const kapak = typeof kp === 'string' ? app.metadataCache.getFirstLinkpathDest(kp.replace(/^!?\[\[|\]\]$/g, '').split('|')[0]!, a!.path) : null;
			return { ad: k.name, yol: k.path, sayi: l.length, src: kapak ?? l[0] ? src((kapak ?? l[0])!) : '' };
		});
		const eski = kok ? this.resimler(kok).map((f) => ({ f, t: new Date(f.stat.ctime) })).filter(({ t }) => t.getDate() === b.getDate() && t.getMonth() === b.getMonth() && t.getFullYear() < b.getFullYear()).sort((x, y) => +y.t - +x.t)[0] : undefined;
		this.foto = { yil: eski ? { src: src(eski.f), ad: eski.f.parent?.name ?? '', yil: b.getFullYear() - eski.t.getFullYear() } : null, albumler };
		const h = bul(ayar.hataKlasoru);
		this.hata = h ? this.resimler(h).map((f) => ({ id: f.path, src: src(f), ad: f.basename })) : [];
	}
	/** Çizimin yanına (ya da aynı adla başka klasöre) kaydedilmiş resmi. */
	private onizleme(f: TFile): { resim: string; koyu: boolean } | null {
		const { vault, metadataCache } = this.s.app, l = onizlemeler(f.path);
		for (const q of l) { const r = vault.getFileByPath(q.yol); if (r) return { resim: vault.getResourcePath(r), koyu: q.koyu }; }
		for (const q of l) { const ad = q.yol.split('/').pop()!, r = /\.excalidraw\./i.test(ad) ? metadataCache.getFirstLinkpathDest(ad, f.path) : null; if (r) return { resim: vault.getResourcePath(r), koyu: q.koyu }; }
		return null;
	}
	/** Panonun sütunları ve kart sayıları, Obsidian'ın önbelleğinden: dosya açılmaz. */
	private sutun(f: TFile): string {
		const c = this.s.app.metadataCache.getFileCache(f), son = c?.sections?.find((x) => x.type === 'thematicBreak')?.position.start.line;
		return sutunlar((c?.headings ?? []).map((h) => ({ ad: h.heading, satir: h.position.start.line })), (c?.listItems ?? []).filter((x) => x.parent < 0).map((x) => x.position.start.line), son).slice(0, 4).map((q) => `${q.ad} ${q.n}`).join(', ');
	}
	private not = (f: TFile): Not => {
		const tur = this.s.kasa.tur(f), r = tur === 'cizim' ? this.onizleme(f) : null;
		return { yol: f.path, t: temizAd(f.basename), w: once(f.stat.mtime), d: f.parent?.path === '/' ? '' : (f.parent?.path ?? ''), tur, ad: { '': '', cizim: _t('Çizim'), pano: _t('Pano'), tuval: _t('Tuval'), tablo: _t('Tablo') }[tur], alt: tur === 'pano' ? this.sutun(f) : '', resim: r?.resim ?? '', koyu: r?.koyu ?? false };
	};

	al(): Durum {
		const { ayar, hizmet, kasa } = this.s, var_ = (k: string): boolean => ayar.araclar.includes(k), bugun = this.gunler[0]?.gun, h = hizmet.hava()?.deger ?? null;
		const mac: Mac[] = [], bekle: boolean[] = [], bozuk: boolean[] = [];
		if (var_('mac')) for (const lig of ayar.ligler) { const r = hizmet.maclar(lig, this.canli.has(lig)), l = r.deger ?? []; bekle.push(r.deger === null); bozuk.push(r.deger === null && r.hata); if (r.hata && r.neden) this.macNeden = r.neden; mac.push(...l); if (l.some((m) => m.durum === 'canli' || (m.durum === 'once' && m.zaman < Date.now() + 6e5 && m.zaman > Date.now() - 108e5))) this.canli.add(lig); else this.canli.delete(lig); }
		const e = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
		const bugunMu = (m: Mac): boolean => m.durum === 'canli' || new Date(m.zaman).toDateString() === new Date().toDateString(), u = ulkelerim(ayar), g0 = iso(new Date());
		return {
			hava: h && { ...h, kar: h.karKalinlik }, butce: ayar.butce, mood: this.mood,
			t: this.isler, gec: this.gec,
			p: (bugun?.harcamalar ?? []).map((x, i) => ({ id: i, t: x.ad, n: x.tutar, ham: x })),
			a: this.aliskanliklar(),
			ozet: this.ozet, no: kasa.sonNotlar().map(this.not), klasor: (y) => kasa.klasorler(y || '/'),
			notlar: (y) => kasa.notlar(y).map(this.not),
			sehir: ayar.otobus.sehir, durak: ayar.otobus.durak, durakAd: this.durakAd,
			bus: var_('bus') && ayar.otobus.durak ? ayar.otobus.hatlar.map((kod) => { const r = hizmet.hat(kod), p = r?.deger; return { kod, ad: p?.ad || (this.hatAd.get(kod) ?? ''), varis: p?.araclar.map((a) => a.varis) ?? [], tarife: p?.tarife ?? '', hal: p ? '' : r?.hata ? 'hata' : 'bekle', tam: KAYNAK[ayar.otobus.sehir].tam }; }) : [],
			mac: this.satir(mac.filter(bugunMu), e), bekliyor: bekle.length > 0 && bekle.every(Boolean), macHata: bozuk.length > 0 && bozuk.every(Boolean),
			sonra: this.satir(mac.filter((m) => m.durum === 'once' && m.zaman > Date.now() && !bugunMu(m)).sort((a, b) => a.zaman - b.zaman).slice(0, 40), e),
			ozelBugun: ulkede(g0, u)[0]?.ad ?? '', tatil: siradaki(g0, u), gizli: ayar.cubukGizle && Platform.isPhone, mobil: Platform.isPhone,
			haberVar: ayar.haber.length > 0, haber: ayar.haber.length ? (hizmet.haberler().deger ?? []).map((x) => [x.kaynak, x.baslik, x.link, x.zaman / 1000, x.resim ?? '']) : [],
			kart: this.kart, kartHazir: this.kartHazir, liste: this.liste, hata: this.hata, foto: { ...this.foto, durum: this.galeri() }, kur: var_('doviz') ? hizmet.kur().deger : null,
		};
	}
	private canli = new Set<string>();
	private satir(l: Mac[], e: (s: string) => string): unknown[] {
		const sira = { canli: 0, once: 1, bitti: 2 };
		return l.sort((a, b) => sira[a.durum] - sira[b.durum] || a.zaman - b.zaman).map((m) => [m.lig, e(m.ev.ad), e(m.ev.kisa), m.ev.renk, e(m.dep.ad), e(m.dep.kisa), m.dep.renk, e(m.ev.gol), e(m.dep.gol), m.durum === 'once' ? new Date(m.zaman).toLocaleTimeString(yer(), { hour: '2-digit', minute: '2-digit' }) : m.durum, e(m.dakika), iso(new Date(m.zaman)), m.ev.logo, m.dep.logo, m.olaylar, m.saha, m.id, m.zaman, m.dep.renk2]);
	}
	cubuk(): void { this.s.cubuk(!this.s.ayar.cubukGizle); }
	ligAdlari(): Record<string, string> { return LIGLER; }
	/** Dünya sekmesi açılınca sorulur. null: yükleniyor ya da ulaşılamadı. */
	macNeden = '';
	dunyaMac(): unknown[] | null | 'hata' { const r = this.s.hizmet.dunyaMaclari(), l = r.deger; if (!l) { this.macNeden = r.neden; return r.hata ? 'hata' : null; } return this.satir(l.filter((m) => m.durum === 'canli' || new Date(m.zaman).toDateString() === new Date().toDateString()), (x) => x.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)); }
	ozel(gun: string): { bizim: { ad: string; resmi: boolean }[]; ulus: string[]; dunya: { ad: string; ulkeler: string[] }[] } {
		const u = ulkelerim(this.s.ayar), bizim = ulkede(gun, u);
		return { bizim, ulus: this.s.ayar.uluslararasi ? uluslararasi(gun).filter((a) => !bizim.some((b) => b.ad === a) && !dunyada(gun).some((d) => d.ad === a)) : [], dunya: dunyada(gun).filter((x) => !bizim.some((b) => b.ad === x.ad)).map((x) => ({ ad: x.ad, ulkeler: x.ulkeler.map(ulkeAdi).sort((a, b) => a.localeCompare(b, yer())) })) };
	}
	tatilMi(gun: string): 0 | 1 | 2 { const l = ulkede(gun, ulkelerim(this.s.ayar)); return l.some((x) => x.resmi) ? 2 : l.length ? 1 : 0; }
	ay(y: number, a: number): void { if (this.acikAy?.[0] === y && this.acikAy[1] === a) return; this.acikAy = [y, a]; void this.topla(); }
	ay_(): AyEvresi { return ayEvresi(Date.now()); }
	/** Güney yarımkürede ay ters görünür. */
	guney(): boolean { return (this.s.ayar.konum?.en ?? 1) < 0; }
	yerler: { ad: string; en: number; boy: number }[] = [];
	async yerAra(q: string): Promise<number> { const l = await this.s.hizmet.yerAra(q, ingilizce() ? 'en' : 'tr'); this.yerler = l ?? []; return l ? l.length : -1; }
	yerSec(i: number): void { const y = this.yerler[i]; if (!y) return; this.s.ayar.konum = y; this.yerler = []; this.s.ayarDegisti(); }
	kaynaklar(): { ad: string; url: string }[] { return this.s.ayar.haber; }
	kaynak(ad: string, url: string, ac: boolean): void { const a = this.s.ayar; a.haber = [...a.haber.filter((h) => h.url !== url), ...(ac ? [{ ad, url }] : [])]; this.s.ayarDegisti(); }
	/** Aranıp bulunan durak; hatları seçmek için durur. */
	durakHat: (Durak & { sehir: Sehir; kod: string }) | null = null;
	/** Kayıtlı durağın hatlarını listelemek için okur, ayarı değiştirmez. null: bu arada durak değişti. */
	async durakYukle(): Promise<'var' | 'yok' | 'hata' | null> {
		const { durak: kod, sehir } = this.s.ayar.otobus, b = await this.s.hizmet.durakBilgi(sehir, kod), o = this.s.ayar.otobus;
		if (o.durak !== kod || o.sehir !== sehir) return null;
		if (!b || b === 'hata') return b ?? 'yok';
		this.durakHat = { sehir, kod, ...b };
		return 'var';
	}
	durakBirak(): void { this.s.hizmet.durakBirak(); }
	/** Kullanıcının araması. Kayıtlı durak, hatlar ve şehir yalnız durak bulununca değişir. null: arama yarıda bırakıldı. */
	async durakAra(kod: string, sehir: Sehir): Promise<'var' | 'yok' | 'hata' | null> {
		const b = await this.s.hizmet.durakAra(sehir, kod);
		if (!b || b === 'yok' || b === 'hata') return b;
		this.durakHat = { sehir, kod, ...b };
		const o = this.s.ayar.otobus;
		if (o.durak !== kod || o.sehir !== sehir) { Object.assign(o, { sehir, durak: kod, hatlar: b.hatlar.slice(0, 3).map((h) => h.kod) }); this.s.ayarDegisti(); }
		return 'var';
	}
	/** Hava için seçilmiş şehir bunlardan birine yakınsa o; yalnız ilk seçimi önermek içindir, hiçbir yere gitmez. */
	otobusSehri(): Sehir {
		const o = this.s.ayar.otobus, k = this.s.ayar.konum, M: [Sehir, number, number][] = [['ankara', 39.93, 32.86], ['izmir', 38.42, 27.14], ['istanbul', 41.01, 28.98]];
		return o.durak || !k ? o.sehir : (M.find(([, en, boy]) => Math.abs(k.en - en) < 0.7 && Math.abs(k.boy - boy) < 0.9)?.[0] ?? o.sehir);
	}
	hareketli(): boolean { return this.s.ayar.hareketli; }
	hatlar(): string[] { return this.s.ayar.otobus.hatlar; }
	/** Önbellek boşalmaz: eldeki yanıt öbür hatlar için de geçerlidir. */
	hat(kod: string): void { const o = this.s.ayar.otobus; o.hatlar = o.hatlar.includes(kod) ? o.hatlar.filter((x) => x !== kod) : [...o.hatlar, kod]; this.s.kaydet(this); }
	butce(n: number): void { this.s.ayar.butce = n; this.s.kaydet(); void this.topla(); }
	menu(): void { this.s.app.workspace.leftSplit.expand(); }

	private uyar(ok: boolean): void { if (!ok) new Notice(_t('Not bu arada değişti, işaretlenemedi. Yeniden dene.')); void this.topla(); }
	/** Yazılan işler. İkinci dokunuş, yazılan not okunup liste yenilenene kadar yok sayılır: yoksa eski satırla bir kez daha yazılır. Değer, yazma bittiğindeki okuma sırası. */
	private yazilan = new Map<number, number>();
	/** false: yazılmadı. Yinelenen görevin sonraki tarihini biz yazamayız: notu açılır. */
	async gorev(g: EkranGorev, ok: boolean): Promise<boolean> {
		if (this.yazilan.has(g.id)) return false;
		this.yazilan.set(g.id, Infinity);
		const s = await this.s.dizin.isaretle(g.is, ok).catch((e): 'kayip' => { console.error('Pocket Home', e); return 'kayip'; });
		if (s === 'tekrar') { new Notice(_t('Yinelenen görev. Sonraki tarihi yazılsın diye notunda işaretle.')); await this.gorevAc(g).finally(() => this.yazilan.delete(g.id)); return false; }
		this.yazilan.set(g.id, this.sira);
		this.uyar(s === 'tamam');
		return s === 'tamam';
	}
	/** Notu görevin satırında açar. */
	async gorevAc(g: EkranGorev): Promise<void> {
		const { app } = this.s, x = g.is, f = app.vault.getFileByPath(x.yol);
		if (!f) { void this.topla(); return; }
		const i = x.tur === 'satir' ? bul((await app.vault.cachedRead(f)).split('\n'), x.satir, x.ham) : -1;
		await app.workspace.getLeaf('tab').openFile(f, i < 0 ? undefined : { eState: { line: i } });
	}
	async harcamaSil(gun: string, h: Harcama): Promise<void> { this.uyar(await this.s.kasa.sil(new Date(gun + 'T12:00'), h)); }
	/** Ekran yazmayı beklemez: yeni durum hemen görünür, yazılamazsa eskisine döner. */
	async aliskanlik(ad: string, ok: boolean): Promise<void> {
		const { kasa } = this.s, t = new Date(), is = { ok }; let oldu = false;
		this.bekleyen.set(ad, is);
		try { oldu = await kasa.aliskanlik(t, ad, ok); } catch (e) { console.error('Pocket Home', e); }
		const g = this.gunler[0];
		if (g && iso(g.tarih) === iso(t)) this.gunler[0] = { tarih: g.tarih, gun: await kasa.gun(t) };
		if (this.bekleyen.get(ad) === is) this.bekleyen.delete(ad);
		this.uyar(oldu);
	}
	async ruh(n: number): Promise<void> { this.mood = n; await this.s.kasa.ruhHali(new Date(), n); }
	async ekle(g: Giris, gun = ''): Promise<void> {
		const k = this.s.kasa;
		if (g.tur === 'not') await k.not(g.metin, '', this.s.ayar.gelenKutusu);
		else if (g.tur === 'para') await k.satirEkle(new Date(), 'harcama', harcamaSatiri(g.metin, g.tutar, this.s.ayar.birim));
		else await k.satirEkle(g.gun !== null || !gun ? gunEkle(g.gun ?? 0) : new Date(gun + 'T12:00'), 'plan', gorevSatiri(g.metin, g.saat));
		await this.topla();
	}
	async listeAc(ad: string): Promise<string> { const f = await this.s.kasa.not(ad, '', this.s.ayar.listeKlasoru); await this.topla(); return f.path; }
	async listeEkle(yol: string, t: string): Promise<void> { await this.s.kasa.listeYaz(yol, (m) => listeyeEkle(m, `- [ ] ${t.replace(/\s+/g, ' ').trim()}`)); await this.topla(); }
	async listeIsaret(yol: string, g: Madde, ok: boolean): Promise<void> { this.uyar(await this.s.kasa.listeYaz(yol, (m) => isaretle(m, g, ok))); }
	/** false: satır bulunamadı, not değişmedi. */
	async listeTemizle(yol: string, l: { satir: number; ham: string }[]): Promise<boolean> { const ok = await this.s.kasa.listeYaz(yol, (m) => l.reduceRight<string | null>((s, g) => (s === null ? null : sil(s, g)), m)); this.uyar(ok); return ok; }
	/** Silinen satırlar eski yerlerine döner. */
	async listeGeri(yol: string, l: { satir: number; ham: string }[]): Promise<void> { await this.s.kasa.listeYaz(yol, (m) => geriKoy(m, l)); await this.topla(); }
	async aliskanlikEkle(ad: string): Promise<void> { const a = this.s.ayar; ad = ad.replace(/\s+/g, ' ').trim(); if (!ad || a.aliskanliklar.includes(ad)) return; a.aliskanliklar = [...a.aliskanliklar, ad]; this.s.kaydet(); await this.topla(); }
	async aliskanlikSil(ad: string): Promise<void> { const a = this.s.ayar; a.aliskanliklar = a.aliskanliklar.filter((x) => x !== ad); this.s.kaydet(); await this.topla(); }
	async notYaz(ad: string, govde: string, klasor: string): Promise<void> { await this.s.kasa.not(ad, govde, klasor); }
	async kartEkle(q: string, a: string): Promise<void> {
		const k = this.s.ayar.dersNotlari.trim(), yol = normalizePath(`${k ? k + '/' : ''}${_t('Kartlarım')}.md`), satir = `${q.replace(/\s+/g, ' ').replace(/::/g, ':').trim()} :: ${a.replace(/\s+/g, ' ').trim()}`, f = this.s.app.vault.getFileByPath(yol);
		if (f) { await this.s.app.vault.process(f, (m) => (m && !m.endsWith('\n') ? m + '\n' : m) + satir + '\n'); this.s.kasa.kartUnut(f); }
		else await this.s.kasa.not(_t('Kartlarım'), satir + '\n', k);
		await this.topla();
	}
	/** Tekrar kartlarının arandığı klasör; boşsa bütün kasa. */
	dersKlasoru(): string { return this.s.ayar.dersNotlari.trim(); }
	/** QR kodun resmini kasanın ek klasörüne yazar, yolunu döner. */
	async resimKaydet(ad: string, veri: ArrayBuffer): Promise<string> { const { app } = this.s, yol = await app.fileManager.getAvailablePathForAttachment(ad); await app.vault.createBinary(yol, veri); return yol; }
	ac(yol: string): void { const f = this.s.app.vault.getFileByPath(yol); if (f) void this.s.app.workspace.getLeaf('tab').openFile(f); }
	async yeniNot(klasor: string): Promise<void> { this.ac((await this.s.kasa.not(_t('Adsız'), '', klasor || this.s.ayar.gelenKutusu)).path); }
	/** Album Gallery'ye doğrudan albüm açma özelliği gelene kadar albüm klasörünün notu, yoksa ilk fotoğrafı açılır. */
	album(i: number): void { const a = this.foto.albumler[i]; if (!a) return; const n = `${a.yol}/album.md`; if (this.s.app.vault.getFileByPath(n)) this.ac(n); else { const k = this.s.app.vault.getFolderByPath(a.yol), f = k && this.resimler(k)[0]; if (f) this.ac(f.path); } }
	sozluk(k: string): ReturnType<Hizmet['sozluk']> { return this.s.hizmet.sozluk(k); }
	sozlukVar(k: string): ReturnType<Hizmet['sozlukVar']> { return this.s.hizmet.sozlukVar(k); }
	sozlukYakin(k: string): ReturnType<Hizmet['sozlukYakin']> { return this.s.hizmet.sozlukYakin(k); }
	kelimeler(): ReturnType<Hizmet['kelimeler']> { return this.s.hizmet.kelimeler(); }
	kelimelerVar(): ReturnType<Hizmet['kelimelerVar']> { return this.s.hizmet.kelimelerVar(); }
	ingilizce(k: string): ReturnType<Hizmet['ingilizce']> { return this.s.hizmet.ingilizce(k); }
	ingilizceVar(k: string): ReturnType<Hizmet['ingilizceVar']> { return this.s.hizmet.ingilizceVar(k); }
	sozlukGun(iste: boolean): ReturnType<Hizmet['sozlukGun']> { return this.s.hizmet.sozlukGun(iste); }
	yerlesim(l: Ayar['yerlesim']): void { this.s.ayar.yerlesim = l.map((x) => [x[0], x[1]]); this.s.kaydet(this); }
	araclar(l: string[]): void { for (const k of this.s.ayar.araclar) if (!l.includes(k)) this.s.hizmet.unut(k + '/'); this.s.ayar.araclar = [...l]; this.s.kaydet(this); void this.topla(); }
	ligler(l: string[]): void { this.s.ayar.ligler = [...l]; this.s.kaydet(this); }
	yurume(n: number): void { this.s.ayar.otobus.yurume = n; this.s.kaydet(this); }
	aracVeri(d: Record<string, unknown>): void { window.clearTimeout(this.kayit); this.kayit = window.setTimeout(() => { this.s.ayar.veri = d; this.s.kaydet(this); }, 600); }
}
