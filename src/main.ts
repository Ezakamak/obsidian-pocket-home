import { ItemView, Notice, Plugin, PluginSettingTab, Setting, type App, type WorkspaceLeaf, debounce } from 'obsidian';
import { type Ayar, ayarOku } from './ayar.ts';
import { type Ekran, ekran } from './ekran.js';
import { Hizmet } from './hizmet.ts';
import { Kasa } from './kasa.ts';
import { Kopru } from './kopru.ts';
import { TR } from './veri/gunluk.ts';
import resimVeri from 'resimler';

const GORUNUM = 'pocket-home';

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
		this.contentEl.empty();
		this.contentEl.addClass('pocket-home', 'ph-ekran');
		await this.kopru.topla(true);
		this.e = ekran(this.contentEl.createDiv({ cls: 'c' }), this.kopru, this.p.resim());
	}
	onResize(): void { this.e?.yenile(); }
	async onClose(): Promise<void> { this.e?.kapat(); this.e = null; }
	yenile(): void { this.e?.yenile(); }
	git(b: string): void { this.e?.git(b); }
}

export default class PocketHomePlugin extends Plugin {
	ayar!: Ayar;
	kasa!: Kasa;
	hizmet!: Hizmet;
	private adresler: Record<string, string> | null = null;
	async onload(): Promise<void> {
		this.ayar = ayarOku(await this.loadData());
		this.kasa = new Kasa(this.app, () => TR);
		this.hizmet = new Hizmet(() => this.ayar, debounce(() => this.her((v) => v.yenile()), 150));
		this.registerView(GORUNUM, (leaf) => new PocketHomeView(leaf, this));
		this.addRibbonIcon('house', 'Pocket Home', () => void this.ac());
		this.addCommand({ id: 'open', name: 'Aç', callback: () => void this.ac() });
		this.addCommand({ id: 'quick-add', name: 'Hızlı ekle', callback: () => void this.ac('ekle') });
		this.addSettingTab(new AyarSekmesi(this.app, this));
		const topla = debounce(() => this.her((v) => void v.kopru.topla()), 400, true), hepsi = debounce(() => this.her((v) => void v.kopru.topla(true)), 800, true);
		this.app.workspace.onLayoutReady(() => {
			this.registerEvent(this.app.vault.on('modify', topla));
			for (const o of ['create', 'delete', 'rename'] as const) this.registerEvent(this.app.vault.on(o as 'create', hepsi));
			this.registerEvent(this.app.metadataCache.on('changed', topla));
			if (this.ayar.acilista) void this.ac();
		});
		/* Gün dönünce ve telefon uykudan uyanınca bugünün notu okunur. */
		let gun = new Date().toDateString();
		this.registerInterval(window.setInterval(() => { const g = new Date().toDateString(); if (g !== gun) { gun = g; topla(); } }, 30000));
		this.registerDomEvent(document, 'visibilitychange', () => { if (!document.hidden) topla(); });
	}
	onunload(): void { for (const u of Object.values(this.adresler ?? {})) URL.revokeObjectURL(u); }
	/** Gömülü resimler ilk açılışta bir kez açılır; her çizimde uzun metin taşınmaz. */
	resim(): Record<string, string> {
		return (this.adresler ??= Object.fromEntries(Object.entries(resimVeri).map(([k, b]) => [k, URL.createObjectURL(new Blob([Uint8Array.from(atob(b), (x) => x.charCodeAt(0))], { type: 'image/webp' }))])));
	}
	private her(is: (v: PocketHomeView) => void): void { for (const l of this.app.workspace.getLeavesOfType(GORUNUM)) if (l.view instanceof PocketHomeView) is(l.view); }
	async ac(bolum = ''): Promise<void> {
		const w = this.app.workspace;
		let l = w.getLeavesOfType(GORUNUM)[0];
		if (!l) { l = w.getLeaf(w.activeLeaf?.view.getViewType() === 'empty' ? false : 'tab'); await l.setViewState({ type: GORUNUM, active: true }); }
		await w.revealLeaf(l);
		if (bolum && l.view instanceof PocketHomeView) l.view.git(bolum);
	}
	kaydet(): void { void this.saveData(this.ayar).catch(() => new Notice('Pocket Home ayarları kaydedilemedi.')); }
	ayarAc(): void { const s = (this.app as unknown as { setting?: { open(): void; openTabById(id: string): void } }).setting; s?.open(); s?.openTabById(this.manifest.id); }
	ayarDegisti(): void { this.kaydet(); this.hizmet.temizle(); this.her((v) => { v.kopru.durakDegisti(); void v.kopru.topla(true); }); }
}

class AyarSekmesi extends PluginSettingTab {
	constructor(app: App, private p: PocketHomePlugin) { super(app, p); }
	display(): void {
		const { containerEl: c, p } = this, a = p.ayar, bitti = debounce(() => p.ayarDegisti(), 600, true);
		c.empty();
		const metin = (ad: string, ac: string, al: () => string, yaz: (v: string) => void, yer = ''): void => { new Setting(c).setName(ad).setDesc(ac).addText((t) => t.setPlaceholder(yer).setValue(al()).onChange((v) => { yaz(v.trim()); bitti(); })); };
		new Setting(c).setName('Obsidian açılınca göster').setDesc('Uygulama açıldığında ilk gördüğün ekran burası olur.').addToggle((t) => t.setValue(a.acilista).onChange((v) => { a.acilista = v; p.kaydet(); }));

		new Setting(c).setName('Hava').setHeading();
		const yer = new Setting(c).setName('Şehir').setDesc(a.konum ? a.konum.ad : 'Seçilmedi. Yalnız şehrin yaklaşık konumu Open-Meteo servisine gider.');
		let q = '';
		yer.addText((t) => t.setPlaceholder('Şehir adı').onChange((v) => { q = v.trim(); }));
		yer.addButton((b) => b.setButtonText('Ara').onClick(async () => {
			if (!q) return;
			const l = await p.hizmet.yerAra(q, 'tr');
			sonuc.empty();
			if (!l?.length) { sonuc.createEl('p', { text: l ? 'Şehir bulunamadı.' : 'Servise ulaşılamadı.' }); return; }
			for (const y of l) new Setting(sonuc).setName(y.ad).addButton((s) => s.setButtonText('Seç').onClick(() => { a.konum = y; p.ayarDegisti(); this.display(); }));
		}));
		if (a.konum) yer.addExtraButton((b) => b.setIcon('x').setTooltip('Şehri kaldır').onClick(() => { a.konum = null; p.ayarDegisti(); this.display(); }));
		const sonuc = c.createDiv();

		new Setting(c).setName('Günlük').setHeading();
		metin('Alışkanlıklar', 'Virgülle ayır. Ana kart ilk dördünü gösterir.', () => a.aliskanliklar.join(', '), (v) => { a.aliskanliklar = [...new Set(v.split(',').map((x) => x.trim()).filter(Boolean))]; }, 'Su, Okuma, Koşu');
		metin('Aylık bütçe', 'Boş bırakırsan yalnız harcama toplamı görünür.', () => (a.butce ? String(a.butce) : ''), (v) => { a.butce = Math.max(0, Number(v.replace(',', '.')) || 0); }, '4000');
		metin('Gelen kutusu klasörü', 'Yeni notlar buraya açılır. Boşsa kasanın köküne.', () => a.gelenKutusu, (v) => { a.gelenKutusu = v; }, 'Gelen kutusu');

		new Setting(c).setName('Ders ve albüm').setHeading();
		metin('Ders notları klasörü', 'Tekrar kartları bu klasördeki "soru :: cevap" satırlarından çıkar. Boşsa bütün kasa taranır.', () => a.dersNotlari, (v) => { a.dersNotlari = v; }, 'Dersler');
		metin('Hata defteri klasörü', 'Yanlış yaptığın soruların fotoğrafları.', () => a.hataKlasoru, (v) => { a.hataKlasoru = v; }, 'Albümler/Hata Defteri');
		metin('Album Gallery kök klasörü', 'Albüm klasörlerinin bulunduğu yer.', () => a.albumKoku, (v) => { a.albumKoku = v; }, 'Albümler');

		new Setting(c).setName('EGO otobüs (Ankara)').setHeading();
		const durak = new Setting(c).setName('Durak numarası').setDesc('Durağın tabelasında yazan numara. Yalnız bu numara ve hatlar EGO servisine gider.');
		let kod = a.otobus.durak;
		durak.addText((t) => t.setPlaceholder('10001').setValue(kod).onChange((v) => { kod = v.trim(); }));
		durak.addButton((b) => b.setButtonText('Bul').onClick(async () => {
			hat.empty();
			if (!/^\d{3,7}$/.test(kod)) { if (!kod) { a.otobus.durak = ''; a.otobus.hatlar = []; p.ayarDegisti(); } else hat.createEl('p', { text: 'Durak numarası yalnız rakamdan oluşur.' }); return; }
			const d = await p.hizmet.durakBilgi(kod);
			if (!d) { hat.createEl('p', { text: 'Durak bulunamadı ya da servise ulaşılamadı.' }); return; }
			if (a.otobus.durak !== kod) { a.otobus.durak = kod; a.otobus.hatlar = []; p.ayarDegisti(); }
			hat.createEl('p', { text: `${d.ad} durağı. Takip etmek istediğin hatları aç.` });
			for (const h of d.hatlar) new Setting(hat).setName(h.kod).setDesc(h.ad).addToggle((t) => t.setValue(a.otobus.hatlar.includes(h.kod)).onChange((v) => { a.otobus.hatlar = v ? [...a.otobus.hatlar, h.kod] : a.otobus.hatlar.filter((x) => x !== h.kod); if (v && !a.araclar.includes('bus')) a.araclar.push('bus'); bitti(); }));
		}));
		const hat = c.createDiv();
		if (a.otobus.hatlar.length) hat.createEl('p', { text: `Takip edilen hatlar: ${a.otobus.hatlar.join(', ')}` });

		new Setting(c).setName('Haber').setHeading().addExtraButton((b) => b.setIcon('plus').setTooltip('Kaynak ekle').onClick(() => { a.haber.push({ ad: '', url: '' }); this.display(); }));
		if (!a.haber.length) c.createEl('p', { text: 'Kaynak yok. Artıya dokunup bir RSS adresi yaz.', cls: 'setting-item-description' });
		a.haber.forEach((h, i) => new Setting(c).addText((t) => t.setPlaceholder('Ad').setValue(h.ad).onChange((v) => { h.ad = v.trim(); bitti(); })).addText((t) => t.setPlaceholder('https://…/rss.xml').setValue(h.url).onChange((v) => { h.url = v.trim(); if (/^https:\/\/\S+\.\S+/.test(h.url)) bitti(); })).addExtraButton((b) => b.setIcon('trash').setTooltip('Kaynağı sil').onClick(() => { a.haber.splice(i, 1); p.ayarDegisti(); this.display(); })));
	}
}
