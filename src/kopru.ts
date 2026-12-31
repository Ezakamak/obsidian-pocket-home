import { _t, ingilizce, yer } from './dil.ts';
import { notOzeti } from './veri/gunluk.ts';
import { type App, Notice, TFile, TFolder, normalizePath, Platform } from 'obsidian';
import type { Ayar } from './ayar.ts';
import { type Giris, ayrikla } from './ayrikla.ts';
import type { CanliAl, Hizmet, Secenek, Sonuc } from './hizmet.ts';
import type { Kasa } from './kasa.ts';
import { type Gorev, type Gun, type Harcama, gorevSatiri, harcamaSatiri, isaretle, sil } from './veri/gunluk.ts';
import { type Hava, LIGLER, type Mac } from './veri/ag.ts';
import { type AyEvresi, ayEvresi } from './veri/ay.ts';
import { dunyada, siradaki, ulkede, uluslararasi } from './veri/ozel.ts';

const iso = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const gunEkle = (n: number, d = new Date()): Date => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12); return x; };
const once = (t: number): string => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? _t('az önce') : m < 60 ? _t('{0} dk önce', m) : m < 1440 ? _t('{0} sa önce', Math.floor(m / 60)) : _t('{0} gün önce', Math.floor(m / 1440)); };
const FOTO = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'avif']);

export interface EkranGorev { id: number; d: string; t: string; h: string; ok: boolean; ham: Gorev; gun: Date }
interface Madde { t: string; ok: boolean; satir: number; ham: string }
export interface Liste { ad: string; yol: string; m: Madde[] }
const GALERI = 'album-gallery';
interface Klasor { ad: string; yol: string; sayi: number }
interface Not { yol: string; t: string; w: string; d: string }
export interface Durum {
	hava: (Hava & { kar: number }) | null; t: EkranGorev[]; p: { id: number; t: string; n: number; ham: Harcama }[]; onceki: number; butce: number;
	a: [string, string, number, number[]][]; mood: number; ozet: string; no: Not[]; klasor(yol: string): Klasor[]; notlar(yol: string): Not[];
	durak: string; durakAd: string; bus: { kod: string; ad: string; varis: number[]; tarife: string }[];
	mac: unknown[]; haber: [string, string, string, number, string][]; haberVar: boolean; kart: { soru: string; cevap: string; not: string }[];
	hata: { id: string; src: string; ad: string }[]; foto: { yil: { src: string; ad: string; yil: number } | null; albumler: { ad: string; src: string; sayi: number; yol: string }[]; durum: 'yok' | 'kapali' | 'bos' };
	sonra: unknown[]; bekliyor: boolean; macHata: boolean; ozelBugun: string; tatil: { ad: string; gun: number } | null; gizli: boolean; mobil: boolean;
	liste: Liste[];
	kur: { tarih: string; tl: Record<string, number>; altin: number | null } | null;
}
/** Cihazın bölgesi; bulunamazsa dilinden. */
function bolge(): string { const l = navigator.language || ''; return Intl.DateTimeFormat().resolvedOptions().timeZone === 'Europe/Istanbul' ? 'TR' : (/-([A-Z]{2})\b/.exec(l)?.[1] ?? (l.startsWith('tr') ? 'TR' : 'US')); }
export const ulkelerim = (a: Ayar): string[] => a.ulkeler ?? [bolge()];
export const ulkeAdi = (k: string): string => { try { return new Intl.DisplayNames([yer()], { type: 'region' }).of(k) ?? k; } catch { return k; } };
interface Sahip { app: App; ayar: Ayar; kasa: Kasa; hizmet: Hizmet; kaydet(): void; ayarAc(): void; ayarDegisti(): void }

/** Ekranın veri kapısı. al() her çizimde çağrılır ve hiç beklemez; kasa değişince topla() önbelleği tazeler. */
export class Kopru {
	private gunler: { tarih: Date; gun: Gun }[] = [];
	private gecmis: Gun[] = [];
	private ayGun: { tarih: Date; gun: Gun }[] = [];
	private acikAy: [number, number] | null = null;
	private onceki = 0;
	private mood = 0;
	private kart: Durum['kart'] = [];
	private liste: Liste[] = [];
	private foto: Omit<Durum['foto'], 'durum'> = { yil: null, albumler: [] };
	private hata: Durum['hata'] = [];
	private durakAd = '';
	private sira = 0;
	private kayit = 0;
	constructor(private s: Sahip, private ciz: () => void) {}

	ilk(): Record<string, unknown> { const a = this.s.ayar; return { lay: a.yerlesim.map((x) => [...x]), tl: [...a.araclar], lg: [...a.ligler], walk: a.otobus.yurume, d: structuredClone(a.veri) }; }
	konum(): string { return this.s.ayar.konum?.ad.split(',')[0] ?? ''; }
	/** Havanın şehri, varsa. Canlı kartlar ilk seçimi önermek için okur. */
	yer(): { ad: string; en: number; boy: number } | null { const k = this.s.ayar.konum; return k && { ...k }; }
	kartOku<T>(ad: string, s: Secenek, cek: (al: CanliAl) => Promise<T | null>): Sonuc<T> { return this.s.hizmet.canli(ad, s, cek); }
	yeniden(on: string, en?: number): void { this.s.hizmet.yeniden(on, en); }
	coz(q: string | undefined): Giris | null { return ayrikla(q ?? ''); }
	ayar(): void { this.s.ayarAc(); }

	/** Kasadan okur. Art arda çağrılırsa yalnız sonuncusunun sonucu kullanılır. */
	async topla(tam = false): Promise<void> {
		const n = ++this.sira, { kasa, ayar, app } = this.s, bugun = new Date();
		const [gunler, gecmis] = await Promise.all([
			Promise.all([0, 1, 2, 3, 4, 5, 6].map(async (i) => { const tarih = gunEkle(i); return { tarih, gun: await kasa.gun(tarih) }; })),
			Promise.all([-6, -5, -4, -3, -2, -1].map((i) => kasa.gun(gunEkle(i)))),
		]);
		const ay = this.acikAy, ayGun = ay ? (await Promise.all(Array.from({ length: new Date(ay[0], ay[1] + 1, 0).getDate() }, async (_, i) => { const tarih = new Date(ay[0], ay[1], i + 1, 12); return { tarih, gun: await kasa.gun(tarih) }; }))).filter((g) => !gunler.some((x) => iso(x.tarih) === iso(g.tarih))) : [];
		let onceki = 0;
		if (ayar.araclar.includes('para')) for (const g of await Promise.all(Array.from({ length: bugun.getDate() - 1 }, (_, i) => kasa.gun(new Date(bugun.getFullYear(), bugun.getMonth(), i + 1, 12))))) onceki += g.harcamalar.reduce((a, h) => a + h.tutar, 0);
		const kart = ayar.araclar.includes('kart') ? await kasa.kartlar(ayar.dersNotlari) : [];
		const liste = ayar.araclar.includes('liste') ? await kasa.listeler(ayar.listeKlasoru) : [];
		const sn = kasa.sonNotlar()[0], ozet = sn ? notOzeti(await app.vault.cachedRead(sn).catch(() => '')) : '';
		if (n !== this.sira) return;
		this.ozet = ozet;
		const f = app.vault.getFileByPath(kasa.yol(bugun)), fm = f ? (app.metadataCache.getFileCache(f)?.frontmatter as Record<string, unknown> | undefined)?.mood : 0;
		this.gunler = gunler; this.ayGun = ayGun; this.gecmis = gecmis; this.onceki = onceki; this.kart = kart; this.liste = liste; this.mood = typeof fm === 'number' ? fm : 0;
		if (tam || !this.foto.albumler.length) this.fotoTopla();
		this.ciz();
		const d = ayar.otobus.durak;
		if (d && !this.durakAd && Date.now() - this.durakSon > 60000 && ayar.araclar.includes('bus')) { this.durakSon = Date.now(); void this.s.hizmet.durakBilgi(d).then((b) => { if (b && ayar.otobus.durak === d) { this.durakAd = b.ad; this.ciz(); } }); }
	}
	private ozet = '';
	private durakSon = 0;
	durakDegisti(): void { this.durakAd = ''; this.durakSon = 0; }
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
	private not = (f: TFile): Not => ({ yol: f.path, t: f.basename, w: once(f.stat.mtime), d: f.parent?.path === '/' ? '' : (f.parent?.path ?? '') });

	al(): Durum {
		const { ayar, hizmet, kasa, app } = this.s, var_ = (k: string): boolean => ayar.araclar.includes(k), bugun = this.gunler[0]?.gun, h = hizmet.hava()?.deger ?? null;
		const mac: Mac[] = [], bekle: boolean[] = [], bozuk: boolean[] = [];
		if (var_('mac')) for (const lig of ayar.ligler) { const r = hizmet.maclar(lig, this.canli.has(lig)), l = r.deger ?? []; bekle.push(r.deger === null); bozuk.push(r.deger === null && r.hata); if (r.hata && r.neden) this.macNeden = r.neden; mac.push(...l); if (l.some((m) => m.durum === 'canli' || (m.durum === 'once' && m.zaman < Date.now() + 6e5 && m.zaman > Date.now() - 108e5))) this.canli.add(lig); else this.canli.delete(lig); }
		const e = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
		const bugunMu = (m: Mac): boolean => m.durum === 'canli' || new Date(m.zaman).toDateString() === new Date().toDateString(), u = ulkelerim(ayar), g0 = iso(new Date());
		return {
			hava: h && { ...h, kar: h.karKalinlik }, butce: ayar.butce, onceki: this.onceki, mood: this.mood,
			t: [...this.gunler, ...this.ayGun].flatMap(({ tarih, gun }, i) => gun.gorevler.map((g, k) => ({ id: i * 1000 + k, d: iso(tarih), t: g.metin, h: g.saat, ok: g.bitti, ham: g, gun: tarih }))),
			p: (bugun?.harcamalar ?? []).map((x, i) => ({ id: i, t: x.ad, n: x.tutar, ham: x })),
			a: ayar.aliskanliklar.map((ad) => [ad, '', bugun?.aliskanliklar.some((x) => x.ad === ad && x.bitti) ? 1 : 0, this.gecmis.map((g) => (g.aliskanliklar.some((x) => x.ad === ad && x.bitti) ? 1 : 0))]),
			ozet: this.ozet, no: kasa.sonNotlar().map(this.not), klasor: (y) => kasa.klasorler(y || '/'),
			notlar: (y) => (app.vault.getFolderByPath(y)?.children ?? []).filter((c): c is TFile => c instanceof TFile && c.extension === 'md').sort((a, b) => b.stat.mtime - a.stat.mtime).slice(0, 100).map(this.not),
			durak: ayar.otobus.durak, durakAd: this.durakAd,
			bus: var_('bus') && ayar.otobus.durak ? ayar.otobus.hatlar.map((kod) => { const p = hizmet.hat(kod)?.deger; return { kod, ad: p?.ad ?? '', varis: p?.araclar.map((a) => a.varis) ?? [], tarife: p?.tarife ?? '' }; }) : [],
			mac: this.satir(mac.filter(bugunMu), e), bekliyor: bekle.length > 0 && bekle.every(Boolean), macHata: bozuk.length > 0 && bozuk.every(Boolean),
			sonra: this.satir(mac.filter((m) => m.durum === 'once' && m.zaman > Date.now() && !bugunMu(m)).sort((a, b) => a.zaman - b.zaman).slice(0, 40), e),
			ozelBugun: ulkede(g0, u)[0]?.ad ?? '', tatil: siradaki(g0, u), gizli: ayar.cubukGizle, mobil: Platform.isMobile,
			haberVar: ayar.haber.length > 0, haber: ayar.haber.length ? (hizmet.haberler().deger ?? []).map((x) => [x.kaynak, x.baslik, x.link, x.zaman / 1000, x.resim ?? '']) : [],
			kart: this.kart, liste: this.liste, hata: this.hata, foto: { ...this.foto, durum: this.galeri() }, kur: var_('doviz') ? hizmet.kur().deger : null,
		};
	}
	private canli = new Set<string>();
	private satir(l: Mac[], e: (s: string) => string): unknown[] {
		const sira = { canli: 0, once: 1, bitti: 2 };
		return l.sort((a, b) => sira[a.durum] - sira[b.durum] || a.zaman - b.zaman).map((m) => [m.lig, e(m.ev.ad), e(m.ev.kisa), m.ev.renk, e(m.dep.ad), e(m.dep.kisa), m.dep.renk, e(m.ev.gol), e(m.dep.gol), m.durum === 'once' ? new Date(m.zaman).toLocaleTimeString(yer(), { hour: '2-digit', minute: '2-digit' }) : m.durum, e(m.dakika), iso(new Date(m.zaman)), m.ev.logo, m.dep.logo, m.olaylar, m.saha, m.id, m.zaman, m.dep.renk2]);
	}
	cubuk(): void { this.s.ayar.cubukGizle = !this.s.ayar.cubukGizle; this.s.ayarDegisti(); }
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
	/** EGO durağını arar; hatları seçmek için döner. */
	durakHat: { kod: string; ad: string; hatlar: { kod: string; ad: string }[] } | null = null;
	async durakAra(kod: string): Promise<boolean> { const b = await this.s.hizmet.durakBilgi(kod); if (!b) return false; this.durakHat = { kod, ...b }; const o = this.s.ayar.otobus; if (o.durak !== kod) { o.durak = kod; o.hatlar = b.hatlar.slice(0, 3).map((h) => h.kod); this.s.ayarDegisti(); } return true; }
	hatlar(): string[] { return this.s.ayar.otobus.hatlar; }
	hat(kod: string): void { const o = this.s.ayar.otobus; o.hatlar = o.hatlar.includes(kod) ? o.hatlar.filter((x) => x !== kod) : [...o.hatlar, kod]; this.s.ayarDegisti(); }
	butce(n: number): void { this.s.ayar.butce = n; this.s.kaydet(); void this.topla(); }
	menu(): void { this.s.app.workspace.leftSplit.expand(); }

	private uyar(ok: boolean): void { if (!ok) new Notice(_t('Not bu arada değişti, işaretlenemedi. Yeniden dene.')); void this.topla(); }
	async gorev(g: EkranGorev, ok: boolean): Promise<void> { this.uyar(await this.s.kasa.isaretle(g.gun, g.ham, ok)); }
	async harcamaSil(h: Durum['p'][number]): Promise<void> { this.uyar(await this.s.kasa.sil(new Date(), h.ham)); }
	async aliskanlik(ad: string, ok: boolean): Promise<void> { await this.s.kasa.aliskanlik(new Date(), ad, ok); await this.topla(); }
	async ruh(n: number): Promise<void> { this.mood = n; await this.s.kasa.ruhHali(new Date(), n); }
	async ekle(g: Giris, gun = ''): Promise<void> {
		const k = this.s.kasa;
		if (g.tur === 'not') await k.not(g.metin, '', this.s.ayar.gelenKutusu);
		else if (g.tur === 'para') await k.satirEkle(new Date(), 'harcama', harcamaSatiri(g.metin, g.tutar, this.s.ayar.birim));
		else await k.satirEkle(g.gun !== null || !gun ? gunEkle(g.gun ?? 0) : new Date(gun + 'T12:00'), 'plan', gorevSatiri(g.metin, g.saat));
		await this.topla();
	}
	async listeAc(ad: string): Promise<string> { const f = await this.s.kasa.not(ad, '', this.s.ayar.listeKlasoru); await this.topla(); return f.path; }
	async listeEkle(yol: string, t: string): Promise<void> { await this.s.kasa.listeYaz(yol, (m) => (m && !m.endsWith('\n') ? m + '\n' : m) + `- [ ] ${t.replace(/\s+/g, ' ').trim()}\n`); await this.topla(); }
	async listeIsaret(yol: string, g: Madde, ok: boolean): Promise<void> { this.uyar(await this.s.kasa.listeYaz(yol, (m) => isaretle(m, g, ok))); }
	async listeTemizle(yol: string, l: Madde[]): Promise<void> { this.uyar(await this.s.kasa.listeYaz(yol, (m) => l.reduceRight<string | null>((s, g) => (s === null ? null : sil(s, g)), m))); }
	async aliskanlikEkle(ad: string): Promise<void> { const a = this.s.ayar; ad = ad.replace(/\s+/g, ' ').trim(); if (!ad || a.aliskanliklar.includes(ad)) return; a.aliskanliklar = [...a.aliskanliklar, ad]; this.s.kaydet(); await this.topla(); }
	async aliskanlikSil(ad: string): Promise<void> { const a = this.s.ayar; a.aliskanliklar = a.aliskanliklar.filter((x) => x !== ad); this.s.kaydet(); await this.topla(); }
	async notYaz(ad: string, govde: string, klasor: string): Promise<void> { await this.s.kasa.not(ad, govde, klasor); }
	async kartEkle(q: string, a: string): Promise<void> {
		const k = this.s.ayar.dersNotlari.trim(), yol = normalizePath(`${k ? k + '/' : ''}${_t('Kartlarım')}.md`), satir = `${q.replace(/\s+/g, ' ').replace(/::/g, ':').trim()} :: ${a.replace(/\s+/g, ' ').trim()}`, f = this.s.app.vault.getFileByPath(yol);
		if (f) await this.s.app.vault.process(f, (m) => (m && !m.endsWith('\n') ? m + '\n' : m) + satir + '\n');
		else await this.s.kasa.not(_t('Kartlarım'), satir + '\n', k);
		await this.topla();
	}
	ac(yol: string): void { const f = this.s.app.vault.getFileByPath(yol); if (f) void this.s.app.workspace.getLeaf('tab').openFile(f); }
	async yeniNot(klasor: string): Promise<void> { this.ac((await this.s.kasa.not(_t('Adsız'), '', klasor || this.s.ayar.gelenKutusu)).path); }
	/** Album Gallery'ye doğrudan albüm açma özelliği gelene kadar albüm klasörünün notu, yoksa ilk fotoğrafı açılır. */
	album(i: number): void { const a = this.foto.albumler[i]; if (!a) return; const n = `${a.yol}/album.md`; if (this.s.app.vault.getFileByPath(n)) this.ac(n); else { const k = this.s.app.vault.getFolderByPath(a.yol), f = k && this.resimler(k)[0]; if (f) this.ac(f.path); } }
	sozluk(k: string): ReturnType<Hizmet['sozluk']> { return this.s.hizmet.sozluk(k); }
	yerlesim(l: Ayar['yerlesim']): void { this.s.ayar.yerlesim = l.map((x) => [x[0], x[1]]); this.s.kaydet(); }
	araclar(l: string[]): void { for (const k of this.s.ayar.araclar) if (!l.includes(k)) this.s.hizmet.unut(k + '/'); this.s.ayar.araclar = [...l]; this.s.kaydet(); void this.topla(); }
	ligler(l: string[]): void { this.s.ayar.ligler = [...l]; this.s.kaydet(); }
	yurume(n: number): void { this.s.ayar.otobus.yurume = n; this.s.kaydet(); }
	aracVeri(d: Record<string, unknown>): void { window.clearTimeout(this.kayit); this.kayit = window.setTimeout(() => { this.s.ayar.veri = JSON.parse(JSON.stringify(d)) as Record<string, unknown>; this.s.kaydet(); }, 600); }
}
