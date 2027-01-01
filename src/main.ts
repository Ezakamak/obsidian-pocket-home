import { ItemView, Notice, Plugin, PluginSettingTab, Setting, View, type App, type SettingDefinitionItem, type WorkspaceLeaf, debounce, Platform, TFolder, normalizePath, requireApiVersion } from 'obsidian';
import { type Ayar, type Dil, ayarOku, veriBirles } from './ayar.ts';
import { type Ekran, ekran } from './ekran.js';
import { Depo } from './depo.ts';
import { Dizin } from './dizin.ts';
import { Hizmet } from './hizmet.ts';
import { Kasa } from './kasa.ts';
import { Kopru, ulkeAdi, ulkelerim } from './kopru.ts';
import { SEHIRLER, type Sehir } from './veri/otobus.ts';
import { ULKELER } from './veri/ozel.ts';
import { EN, TR } from './veri/gunluk.ts';
import { _t, dilSec, ingilizce, yer as bolge } from './dil.ts';
import resimVeri from 'resimler';
import { temaDurum, temaKur } from './tema.ts';

const GORUNUM = 'pocket-home';

const UZANTI = 'home';
const kopya = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
class PocketHomeView extends ItemView {
	private e: Ekran | null = null;
	kopru: Kopru;
	constructor(leaf: WorkspaceLeaf, private p: PocketHomePlugin) {
		super(leaf);
		this.navigation = false;
		this.kopru = new Kopru(p, () => this.e?.yenile());
	}
	getViewType(): string { return GORUNUM; }
	getDisplayText(): string { return 'Pocket Home'; }
	getIcon(): string { return 'house'; }
	async onOpen(): Promise<void> {
		this.containerEl.addClass('ph-gorunum');
		/* dosya listesindeki kısayoldan gelindiyse yan panel açık kalmasın */
		if (Platform.isMobile) this.app.workspace.leftSplit?.collapse();
		this.contentEl.empty();
		this.contentEl.addClass('pocket-home', 'ph-ekran');
		await this.kopru.topla(true);
		this.kutu = this.contentEl.createDiv({ cls: 'c' });
		this.yerles();
		this.belge = this.kutu.ownerDocument;
		this.e = ekran(this.kutu, this.kopru, this.p.resim());
		this.saat = window.setInterval(() => this.yerles(), 700);
		this.p.tabanEkle();
		this.p.dizin.basla();
	}
	private kutu: HTMLElement | null = null;
	private belge: Document | null = null;
	private saat = 0;
	private acilan: HTMLElement[] = [];
	/** Kaplar ve çubuk bütün sekmelerin ortağıdır. Onları açmamış sekme geri de almaz: arkadaki Pocket Home, öndekinin gizlediği çubuğu geri getirirdi. */
	private birak(): void {
		const l = this.acilan;
		if (!l.length) return;
		this.acilan = [];
		for (const e of l) e.classList.remove('ph-tam');
		this.contentEl.ownerDocument.body.classList.remove('ph-cubuksuz');
		/* öne başka bir Pocket Home geçtiyse kendi düzenini hemen kurar */
		this.p.yerles();
	}
	/** Telefonda üstteki boşluğu kapatır, alttaki çubuğun kapladığı yeri ölçüp düğmeleri üstüne alır.
	 *  Obsidian sürümleri bu ölçüleri farklı yerde tuttuğu için sabit sayı yerine ekrandan ölçülür. */
	yerles(): void {
		const k = this.kutu, b = this.contentEl.ownerDocument.body, yaz = (ad: string, v: string): void => { if (k && k.style.getPropertyValue(ad) !== v) k.style.setProperty(ad, v); };
		if (!k) return;
		/* Görünüm ayrı pencereye taşındı (ya da geri döndü): dinleyiciler eski pencerenin belgesindedir, ekran yenisinde baştan kurulur. */
		if (this.e && k.ownerDocument !== this.belge) { void this.yenidenKur(); return; }
		const r = this.contentEl.getBoundingClientRect();
		if (!b.classList.contains('is-phone') || !r.width || r.right <= 0 || r.left >= window.innerWidth) { this.birak(); return; }
		const yatay = window.innerWidth > window.innerHeight * 1.15, gizli = this.p.ayar.cubukGizle || yatay;
		b.classList.toggle('ph-cubuksuz', gizli);
		const kap: HTMLElement[] = [];
		for (let e: HTMLElement | null = this.contentEl; e && e !== b; e = e.parentElement) kap.push(e);
		for (const e of this.acilan) if (!kap.includes(e)) e.classList.remove('ph-tam');
		for (const e of kap) e.classList.add('ph-tam');
		this.acilan = kap;
		yaz('--ust', r.top > 0 && r.top < 200 ? `${-Math.round(r.top)}px` : '0px');
		yaz('--sol', yatay && r.left > 0 && r.left < 120 ? `${-Math.round(r.left)}px` : '0px');
		yaz('--sag', yatay && window.innerWidth - r.right > 0 && window.innerWidth - r.right < 120 ? `${-Math.round(window.innerWidth - r.right)}px` : '0px');
		const guvenli = this.olc('env(safe-area-inset-bottom, 0px)'), n = b.querySelector('.mobile-navbar')?.getBoundingClientRect(), dom = n && n.height > 0 && n.top < r.bottom ? r.bottom - n.top : 0;
		const yerel = b.classList.contains('has-native-chrome') ? Math.max(this.olc('var(--native-toolbar-clearance, 76px)'), this.olc('var(--view-bottom-spacing, 0px)')) : 0;
		/* Çubuk varken düğmeler ona yakın durur; yoksa yalnız ekranın yuvarlak kenarı kadar boşluk kalır. */
		yaz('--ab', `${Math.round(Math.max(guvenli, dom ? dom - 12 : 0, yerel ? yerel - 12 : 0))}px`);
	}
	private olc(v: string): number { const e = this.contentEl.createDiv(); e.style.cssText = `position:absolute;visibility:hidden;width:0;height:${v}`; const h = e.offsetHeight; e.remove(); return h; }
	onResize(): void { this.yerles(); this.e?.yenile(); }
	async onClose(): Promise<void> { window.clearInterval(this.saat); this.kutu = null; this.birak(); this.e?.kapat(); this.e = null; }
	yenile(): void { this.e?.yenile(); }
	tazele(): void { this.e?.tazele(); }
	uyan(): void { this.e?.uyan(); }
	async yenidenKur(): Promise<void> { await this.onClose(); await this.onOpen(); }
	git(b: string): void { this.e?.git(b); }
}

export default class PocketHomePlugin extends Plugin {
	ayar!: Ayar;
	kasa!: Kasa;
	dizin!: Dizin;
	hizmet!: Hizmet;
	private adresler: Record<string, string> | null = null;
	async onload(): Promise<void> {
		const ham: unknown = await this.loadData();
		this.ayar = ayarOku(ham);
		this.taban = kopya(this.ayar.veri);
		this.dilKur();
		/* ilk kurulumda klasör adları ve para birimi de dile uyar */
		if (!ham && ingilizce()) Object.assign(this.ayar, { listeKlasoru: 'Lists', albumKoku: 'Albums', birim: 'USD' });
		this.kasa = new Kasa(this.app, () => (ingilizce() ? EN : TR));
		this.dizin = new Dizin(this.app, () => this.ayar, this.kasa, debounce(() => this.her((v) => v.kopru.islerDegisti()), 120));
		this.hizmet = new Hizmet(() => this.ayar, debounce(() => this.her((v) => v.yenile()), 150), this.depo());
		this.registerView(GORUNUM, (leaf) => new PocketHomeView(leaf, this));
		this.addRibbonIcon('house', 'Pocket Home', () => void this.ac());
		this.addCommand({ id: 'open', name: _t('Aç'), callback: () => void this.ac() });
		this.addCommand({ id: 'quick-add', name: _t('Hızlı ekle'), callback: () => void this.ac('ekle') });
		/* Dosya listesindeki kısayol: bu uzantıya dokununca Pocket Home açılır. Uzantıyı başka eklenti almışsa kısayolsuz devam edilir. */
		try {
			this.registerExtensions([UZANTI], GORUNUM);
			this.registerEvent(this.app.workspace.on('file-menu', (menu, f) => { if (f instanceof TFolder) menu.addItem((o) => o.setSection('action-primary').setTitle(_t('Pocket Home kısayolu')).setIcon('house').onClick(() => void this.kisayol(f))); }));
		} catch (e) { console.error('Pocket Home kısayolu', e); }
		this.addSettingTab(new AyarSekmesi(this.app, this));
		const topla = debounce(() => this.her((v) => void v.kopru.topla()), 400, true), hepsi = debounce(() => this.her((v) => void v.kopru.topla(true)), 800, true);
		this.app.workspace.onLayoutReady(() => {
			this.registerEvent(this.app.vault.on('modify', topla));
			for (const o of ['create', 'delete', 'rename'] as const) this.registerEvent(this.app.vault.on(o as 'create', hepsi));
			this.registerEvent(this.app.metadataCache.on('changed', topla));
			/* kısayoldan açılan not öne gelince gizlediğimiz çubuk ve kaplar hemen eski hâline döner */
			this.registerEvent(this.app.workspace.on('layout-change', () => this.yerles()));
			for (const o of this.dizin.olaylar()) this.registerEvent(o);
			if (this.ayar.acilista) void this.ac();
		});
		const uyan = (): void => { this.hizmet.uyan(); this.her((v) => v.uyan()); };
		/* Gün dönünce ve telefon uykudan uyanınca bugünün notu okunur. */
		let gun = new Date().toDateString();
		this.registerInterval(window.setInterval(() => { const g = new Date().toDateString(); if (g !== gun) { gun = g; topla(); } }, 30000));
		const izle = (d: Document): void => this.registerDomEvent(d, 'visibilitychange', () => { if (!d.hidden) { topla(); uyan(); } });
		izle(this.app.workspace.containerEl.ownerDocument);
		this.registerEvent(this.app.workspace.on('window-open', (w) => izle(w.doc)));
		this.registerDomEvent(window, 'online', () => uyan());
	}
	/** Obsidian'ın bu cihaza ve kasaya özel saklama alanı. Eski sürümde yoksa önbellek yalnız bellekte kalır. */
	private depo(): Depo | null {
		const a = this.app as unknown as { loadLocalStorage?(k: string): unknown; saveLocalStorage?(k: string, v: string | null): void };
		return a.loadLocalStorage && a.saveLocalStorage ? new Depo({ al: (k) => a.loadLocalStorage!(k), yaz: (k, v) => a.saveLocalStorage!(k, v) }) : null;
	}
	onunload(): void { this.dizin.dur(); for (const u of Object.values(this.adresler ?? {})) URL.revokeObjectURL(u); }
	/** Gömülü resimler ilk açılışta bir kez açılır; her çizimde uzun metin taşınmaz. */
	resim(): Record<string, string> {
		return (this.adresler ??= Object.fromEntries(Object.entries(resimVeri).map(([k, b]) => [k, URL.createObjectURL(new Blob([Uint8Array.from(atob(b), (x) => x.charCodeAt(0))], { type: 'image/webp' }))])));
	}
	private her(is: (v: PocketHomeView) => void): void { for (const l of this.app.workspace.getLeavesOfType(GORUNUM)) if (l.view instanceof PocketHomeView) is(l.view); }
	async ac(bolum = ''): Promise<void> {
		const w = this.app.workspace;
		let l = w.getLeavesOfType(GORUNUM)[0];
		if (!l) { l = w.getLeaf(w.getActiveViewOfType(View)?.getViewType() === 'empty' ? false : 'tab'); await l.setViewState({ type: GORUNUM, active: true }); }
		await w.revealLeaf(l);
		if (bolum && l.view instanceof PocketHomeView) l.view.git(bolum);
	}
	private async kisayol(k: TFolder): Promise<void> {
		const yol = normalizePath(`${k.path === '/' ? '' : k.path + '/'}Pocket Home.${UZANTI}`);
		if (this.app.vault.getAbstractFileByPath(yol)) { new Notice(_t('Bu klasörde kısayol zaten var.')); return; }
		await this.app.vault.create(yol, '');
	}
	private dil = '';
	/** Dili uygular; açık ekranlar yeni dille baştan kurulur. "oto" Obsidian'ın kendi diline uyar. */
	dilKur(): void {
		const o = window.localStorage.getItem('language') ?? '', d = this.ayar.dil === 'oto' ? (o.startsWith('tr') ? 'tr' : 'en') : this.ayar.dil, eski = this.dil;
		this.dil = d; dilSec(d);
		if (eski && eski !== d) this.her((v) => void v.yenidenKur());
	}
	/** Araç verisinin dosyadaki son hâli; dışarıdan değişiklik gelince burada neyin yazılmadığı bundan anlaşılır. */
	private taban: Record<string, unknown> = {};
	/** Ekran kurulurken konan ilk değerler kullanıcının seçimi sayılmaz. */
	tabanEkle(): void { for (const [k, v] of Object.entries(this.ayar.veri)) if (!(k in this.taban)) this.taban[k] = kopya(v); }
	/** data.json eşitlemeyle ya da elle değişti. Nesneler yerinde güncellenir: açık ekranlar ve ayar sekmesi aynı nesneyi tutar. */
	async onExternalSettingsChange(): Promise<void> {
		const ham: unknown = await this.loadData().catch(() => null);
		/* yarım yazılmış ya da silinmiş dosya */
		if (!ham) return;
		const yeni = ayarOku(ham), a = this.ayar, giden = a.araclar.filter((k) => !yeni.araclar.includes(k)), durak = a.otobus.sehir + a.otobus.durak, taban = kopya(yeni.veri);
		veriBirles(a.veri, this.taban, yeni.veri);
		this.taban = taban;
		Object.assign(a, yeni, { veri: a.veri });
		for (const k of giden) this.hizmet.unut(k + '/');
		this.dilKur();
		void this.dizin.yenile();
		this.her((v) => { if (a.otobus.sehir + a.otobus.durak !== durak) v.kopru.durakDegisti(); v.tazele(); void v.kopru.topla(true); });
	}
	/** kim: değişikliği yapan görünüm; öbür açık görünümler ayarı yeniden okur. */
	kaydet(kim?: Kopru): void { this.taban = kopya(this.ayar.veri); if (kim) this.her((v) => { if (v.kopru !== kim) v.tazele(); }); void this.saveData(this.ayar).catch(() => new Notice(_t('Pocket Home ayarları kaydedilemedi.'))); }
	/** Yalnız görünüşü değiştiren ayar: önbellek boşalmaz, ağa çıkılmaz. */
	yenile(): void { this.her((v) => v.yenile()); }
	yerles(): void { this.her((v) => v.yerles()); }
	/** Telefonda alttaki Obsidian çubuğu; yalnız Pocket Home öndeyken gizlenir. */
	cubuk(gizle: boolean): void { this.ayar.cubukGizle = gizle; this.kaydet(); this.yerles(); this.yenile(); }
	ayarAc(): void { const s = (this.app as unknown as { setting?: { open(): void; openTabById(id: string): void } }).setting; s?.open(); s?.openTabById(this.manifest.id); }
	ayarDegisti(): void { this.kaydet(); this.hizmet.temizle(); this.her((v) => { v.kopru.durakDegisti(); void v.kopru.topla(true); }); }
}

/** Ayar satırı: ad ve açıklama Obsidian'ın ayar aramasına da gider. render temizlik işlevi döndürebilir. */
interface Satir { name: string; id?: string; desc?: string; render(s: Setting): void | (() => void) }
interface Bolum { type: 'group' | 'list'; heading: string; items: Satir[]; emptyState?: string; addItem?: { name: string; action(): void } }
/** Satırın altında sonuçların yazıldığı yer; ilk sonuçta eklenir. */
const altYer = (s: Setting): { yeni: () => HTMLElement; sil: () => void } => { let e: HTMLElement | null = null; const sil = (): void => { e?.remove(); e = null; }; return { sil, yeni: () => { sil(); e = s.settingEl.createDiv(); s.settingEl.after(e); return e; } }; };
class AyarSekmesi extends PluginSettingTab {
	constructor(app: App, private p: PocketHomePlugin) { super(app, p); }
	/** 1.13 ve sonrası: satırları Obsidian çizer, ayar aramasında da gösterir. */
	getSettingDefinitions(): SettingDefinitionItem[] { return this.satirlar(); }
	/** 1.13 öncesi: aynı satırlar burada çizilir. */
	display(): void {
		const c = this.containerEl, ciz = (q: Satir): void => { const s = new Setting(c).setName(q.name); if (q.desc) s.setDesc(q.desc); q.render(s); };
		c.empty();
		for (const o of this.satirlar()) {
			if (!('items' in o)) { ciz(o); continue; }
			const b = new Setting(c).setName(o.heading).setHeading(), ek = o.addItem;
			if (ek) b.addExtraButton((d) => d.setIcon('plus').setTooltip(ek.name).onClick(() => ek.action()));
			if (!o.items.length && o.emptyState) c.createEl('p', { text: o.emptyState, cls: 'setting-item-description' });
			o.items.forEach(ciz);
		}
	}
	private tazele(): void { if (requireApiVersion('1.13.0')) this.update(); else this.display(); }
	private bitti = debounce(() => this.p.ayarDegisti(), 600, true);
	private satirlar(): (Satir | Bolum)[] {
		const { p, bitti } = this, a = p.ayar, simdi = (): void => { p.ayarDegisti(); this.tazele(); };
		/* görev ayarı ağa çıkmaz, yalnız dizini yeniler */
		const gorev = (): void => { p.kaydet(); void p.dizin.yenile(); }, atla = debounce(gorev, 600, true);
		const metin = (name: string, desc: string, al: () => string, yaz: (v: string) => void, yer = ''): Satir => ({ name, desc, render: (s) => { s.addText((t) => t.setPlaceholder(yer).setValue(al()).onChange((v) => { yaz(v.trim()); bitti(); })); } });
		const sec = ulkelerim(a);
		/* numaranın aranacağı şehir; kayıtlı şehir durak bulununca değişir */
		let sehir = a.otobus.sehir;
		return [
			{ name: _t('Dil'), render: (s) => { s.addDropdown((d) => d.addOption('oto', _t('Obsidian ile aynı')).addOption('tr', 'Türkçe').addOption('en', 'English').setValue(a.dil).onChange((v) => { a.dil = v as Dil; p.dilKur(); simdi(); })); } },
			{ name: _t('Obsidian açılınca göster'), desc: _t('Uygulama açıldığında ilk gördüğün ekran burası olur.'), render: (s) => { s.addToggle((t) => t.setValue(a.acilista).onChange((v) => { a.acilista = v; p.kaydet(); })); } },
			{ name: _t('Obsidian çubuğunu gizle'), desc: _t('Telefonda, yalnız Pocket Home açıkken alttaki çubuk gizlenir. Geri dönmek için sol üstte menü düğmesi çıkar.'), render: (s) => { s.addToggle((t) => t.setValue(a.cubukGizle).onChange((v) => p.cubuk(v))); } },
			{ name: _t('Hareketli arka plan'), desc: _t('Bulutlar yavaşça akar, yıldızlar titreşir. Pil kullanımını biraz artırır.'), render: (s) => { s.addToggle((t) => t.setValue(a.hareketli).onChange((v) => { a.hareketli = v; p.kaydet(); p.yenile(); })); } },
			{ name: _t('Uyumlu tema'), desc: _t('Notlar, dosya listesi ve ayarlar da ana ekranın renklerini ve köşelerini alır.'), render: (s) => {
				void temaDurum(this.app).then((d) => {
					if (d === 'acik') { s.setDesc(_t('Kullanılıyor. Ayarlar, Görünüm bölümünden değiştirebilirsin.')); return; }
					s.addButton((b) => b.setButtonText(d === 'yok' ? _t('Kur') : d === 'eski' ? _t('Güncelle') : _t('Kullan')).setCta().onClick(async () => {
						try { if (!(await temaKur(this.app))) new Notice(_t('Tema yazıldı. Ayarlar, Görünüm bölümünden Pocket Home temasını seç.')); } catch (e) { console.error('Pocket Home tema', e); new Notice(_t('Tema yazılamadı.')); }
						this.tazele();
					}));
				}).catch((e) => console.error('Pocket Home tema', e));
			} },

			{ type: 'group', heading: _t('Hava'), items: [
				{ name: _t('Şehir'), desc: a.konum ? a.konum.ad : _t('Seçilmedi. Yalnız şehrin yaklaşık konumu Open-Meteo servisine gider.'), render: (s) => {
					const sonuc = altYer(s);
					let q = '';
					s.addText((t) => t.setPlaceholder(_t('Şehir adı')).onChange((v) => { q = v.trim(); }));
					s.addButton((b) => b.setButtonText(_t('Ara')).onClick(async () => {
						if (!q) return;
						const l = await p.hizmet.yerAra(q, ingilizce() ? 'en' : 'tr'), k = sonuc.yeni();
						if (!l?.length) { k.createEl('p', { text: l ? _t('Şehir bulunamadı') : _t('Servise ulaşılamadı') }); return; }
						for (const y of l) new Setting(k).setName(y.ad).addButton((o) => o.setButtonText(_t('Seç')).onClick(() => { a.konum = y; simdi(); }));
					}));
					if (a.konum) s.addExtraButton((b) => b.setIcon('x').setTooltip(_t('Şehri kaldır')).onClick(() => { a.konum = null; simdi(); }));
					return sonuc.sil;
				} },
			] },

			{ type: 'group', heading: _t('Günlük'), items: [
				metin(_t('Alışkanlıklar'), _t('Virgülle ayır. Ana kart ilk dördünü gösterir.'), () => a.aliskanliklar.join(', '), (v) => { a.aliskanliklar = [...new Set(v.split(',').map((x) => x.trim()).filter(Boolean))]; }, _t('Su, Okuma, Koşu')),
				metin(_t('Aylık bütçe'), _t('Boş bırakırsan yalnız harcama toplamı görünür.'), () => (a.butce ? String(a.butce) : ''), (v) => { a.butce = Math.max(0, Number(v.replace(',', '.')) || 0); }, '4000'),
				metin(_t('Gelen kutusu klasörü'), _t('Yeni notlar buraya açılır. Boşsa kasanın köküne.'), () => a.gelenKutusu, (v) => { a.gelenKutusu = v; }, _t('Gelen kutusu')),
			] },

			{ type: 'group', heading: _t('Takvim ve görevler'), items: [
				{ name: _t('Kasadaki görevleri göster'), desc: _t('Tarihi olan görev, hangi notta yazılı olursa olsun o günde görünür.'), render: (s) => { s.addToggle((t) => t.setValue(a.gorevKasa).onChange((v) => { a.gorevKasa = v; gorev(); })); } },
				{ name: _t('Geciken görevleri göster'), desc: _t('Günü geçmiş, bitmemiş görevler bugünün altında toplanır.'), render: (s) => { s.addToggle((t) => t.setValue(a.gorevGec).onChange((v) => { a.gorevGec = v; gorev(); })); } },
				{ name: _t('Atlanacak klasörler'), desc: _t('Virgülle ayır. Bu klasörlerdeki görevler gösterilmez. Şablon klasörleri zaten atlanır.'), render: (s) => { s.addText((t) => t.setPlaceholder(_t('Arşiv, Eski')).setValue(a.gorevAtla).onChange((v) => { a.gorevAtla = v.trim(); atla(); })); } },
				{ name: _t('Ülkeler'), desc: _t('Bu ülkelerin tatilleri takvimde işaretlenir. Diğer ülkeler günün altında listelenir.'), render: (s) => {
					s.addDropdown((d) => { d.addOption('', _t('Ülke ekle')); for (const [k, ad] of ULKELER.map((k) => [k, ulkeAdi(k)] as const).sort((x, y) => x[1].localeCompare(y[1], bolge()))) if (!sec.includes(k)) d.addOption(k, ad); d.onChange((k) => { if (k) { a.ulkeler = [...sec, k]; simdi(); } }); });
				} },
				...sec.map((k): Satir => ({ name: ulkeAdi(k), id: 'ulke-' + k, render: (s) => { s.addExtraButton((b) => b.setIcon('x').setTooltip(_t('Kaldır')).onClick(() => { a.ulkeler = sec.filter((x) => x !== k); simdi(); })); } })),
				{ name: _t('Uluslararası günler'), desc: _t('Dünya Kitap Günü, Anneler Günü gibi.'), render: (s) => { s.addToggle((t) => t.setValue(a.uluslararasi).onChange((v) => { a.uluslararasi = v; p.ayarDegisti(); })); } },
			] },

			{ type: 'group', heading: _t('Ders ve albüm'), items: [
				metin(_t('Ders notları klasörü'), _t('Tekrar kartları bu klasördeki "soru :: cevap" satırlarından ve Spaced Repetition kartlarından çıkar. Boşsa bütün kasa taranır.'), () => a.dersNotlari, (v) => { a.dersNotlari = v; }, _t('Dersler')),
				metin(_t('Listeler klasörü'), _t('Her liste bu klasörde bir nottur.'), () => a.listeKlasoru, (v) => { a.listeKlasoru = v || _t('Listeler'); }, _t('Listeler')),
				metin(_t('Album Gallery kök klasörü'), _t('Albüm klasörlerinin bulunduğu yer.'), () => a.albumKoku, (v) => { a.albumKoku = v; }, _t('Albümler')),
			] },

			{ type: 'group', heading: _t('Otobüs'), items: [
				{ name: _t('Durağın şehri'), render: (s) => { s.addDropdown((d) => { for (const k of SEHIRLER) d.addOption(k, { ankara: 'Ankara', izmir: _t('İzmir'), istanbul: _t('İstanbul') }[k]); d.setValue(sehir).onChange((k) => { sehir = k as Sehir; p.hizmet.durakBirak(); }); }); } },
				{ name: _t('Durak numarası'), desc: _t('Durağın tabelasında yazan numara. Yalnız durak ve hat numarası, seçtiğin şehrin otobüs servisine gider.'), render: (s) => {
					const alt = altYer(s), yazi = (text: string): HTMLElement => { const e = alt.yeni(); e.createEl('p', { text }); return e; };
					let kod = a.otobus.durak;
					s.addText((t) => t.setPlaceholder('10001').setValue(kod).onChange((v) => { kod = v.trim(); }));
					s.addButton((b) => b.setButtonText(_t('Bul')).onClick(async () => {
						/* yanıt gelene kadar kutu ve şehir değişebilir: aranan numara neyse o kaydedilir, eski aramanın sonucu geçersizdir */
						const no = kod, y = sehir;
						p.hizmet.durakBirak(); alt.sil();
						if (!/^\d{3,7}$/.test(no)) { if (!no) { a.otobus.durak = ''; a.otobus.hatlar = []; p.ayarDegisti(); } else yazi(_t('Durak numarası yalnız rakamdan oluşur.')); return; }
						const bekle = yazi(_t('Aranıyor')), d = await p.hizmet.durakAra(y, no);
						bekle.remove();
						if (!d) return;
						if (d === 'hata' || d === 'yok') { yazi(d === 'hata' ? _t('Servise ulaşılamadı') : _t('Durak bulunamadı')); return; }
						if (a.otobus.durak !== no || a.otobus.sehir !== y) { Object.assign(a.otobus, { sehir: y, durak: no, hatlar: [] }); p.ayarDegisti(); }
						const hat = yazi(_t('{0} durağı. Takip etmek istediğin hatları aç.', d.ad));
						for (const h of d.hatlar) new Setting(hat).setName(h.kod).setDesc(h.ad).addToggle((t) => t.setValue(a.otobus.hatlar.includes(h.kod)).onChange((v) => { a.otobus.hatlar = v ? [...a.otobus.hatlar, h.kod] : a.otobus.hatlar.filter((x) => x !== h.kod); if (v && !a.araclar.includes('bus')) a.araclar.push('bus'); bitti(); }));
					}));
					if (a.otobus.hatlar.length) yazi(_t('Takip edilen hatlar: {0}', a.otobus.hatlar.join(', ')));
					return alt.sil;
				} },
			] },

			/* satırın adı yalnız aramada görünür, ekranda kutunun kendisi yeter */
			{ type: 'list', heading: _t('Haber'), emptyState: _t('Kaynak yok. Artıya dokunup bir RSS adresi yaz.'), addItem: { name: _t('Kaynak ekle'), action: () => { a.haber.push({ ad: '', url: '' }); this.tazele(); } }, items: a.haber.map((h, i): Satir => ({ name: h.ad || h.url || 'RSS', id: 'haber-' + i, render: (s) => {
				s.setName('').addText((t) => t.setPlaceholder(_t('Ad')).setValue(h.ad).onChange((v) => { h.ad = v.trim(); bitti(); })).addText((t) => t.setPlaceholder('https://…/rss.xml').setValue(h.url).onChange((v) => { h.url = v.trim(); if (/^https:\/\/\S+\.\S+/.test(h.url)) bitti(); })).addExtraButton((b) => b.setIcon('trash').setTooltip(_t('Kaynağı sil')).onClick(() => { a.haber.splice(i, 1); simdi(); }));
			} })) },
		];
	}
}
