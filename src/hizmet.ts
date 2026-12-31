import { requestUrl } from 'obsidian';
import { _t } from './dil.ts';
import * as ag from './veri/ag.ts';
import type { Ayar } from './ayar.ts';

interface Kayit<T> { zaman: number; deger: T | null; hata: number; is: Promise<T | null> | null; son: number; neden: string }
export interface Sonuc<T> { deger: T | null; zaman: number; eski: boolean; hata: boolean; neden: string }
const DK = 60000;
/** Ağ istekleri: her kaynak kendi süresinde tazelenir, aynı anda bir kez sorulur, hata olunca seyrekleşir. */
export class Hizmet {
	private k = new Map<string, Kayit<unknown>>();
	constructor(private ayar: () => Ayar, private degisti: () => void) {}
	private acik = 0;
	private sirada: (() => void)[] = [];
	/** Aynı anda en çok 5 istek: çok lig seçilince telefon ağı tıkanmasın. */
	private async al(url: string): Promise<string> {
		if (this.acik >= 5) await new Promise<void>((ok) => this.sirada.push(ok));
		this.acik++;
		try { return await this.sor(url); } finally { this.acik--; this.sirada.shift()?.(); }
	}
	/** Kopan bağlantı ve sunucu hatası bir kez hemen yeniden denenir, varsa ikinci adresten. Yanıt gelmezse 12 saniyede bırakılır. */
	private yedek = false;
	private async sor(url: string, son = false): Promise<string> {
		let kod = 0;
		const y = ag.yedekUrl(url), ilk = this.yedek ? y : url;
		url = son && y !== ilk ? y : ilk;
		try {
			const r = await Promise.race([requestUrl({ url, throw: false }), new Promise<never>((_, no) => { setTimeout(() => no(new Error(_t('zaman aşımı'))), 12000); })]);
			kod = r.status;
			if (kod >= 200 && kod < 300) { if (son && url === y && url !== ilk) this.yedek = true; return r.text; }
			throw new Error(`HTTP ${kod}`);
		} catch (e) {
			if (son || (kod >= 400 && kod < 500 && y === url)) { if (son) this.yedek = false; throw e; }
			await new Promise((ok) => { setTimeout(ok, 1200); });
			return this.sor(url, true);
		}
	}
	/** Eldeki değeri hemen verir, süresi geçtiyse arkada yeniler. */
	private oku<T>(ad: string, taze: number, omur: number, cek: () => Promise<T | null>): Sonuc<T> {
		let e = this.k.get(ad) as Kayit<T> | undefined;
		if (!e) { e = { zaman: 0, deger: null, hata: 0, is: null, son: 0, neden: '' }; this.k.set(ad, e as Kayit<unknown>); }
		const g = e, n = Date.now(), bekle = g.hata ? Math.min(15 * DK, 20000 * 2 ** Math.min(g.hata, 6)) : taze;
		if (!g.is && (n - g.son >= bekle || g.son > n)) {
			g.son = n;
			g.neden = '';
			g.is = cek().catch((h: unknown) => { g.neden = h instanceof Error ? h.message : String(h); return null; }).then((d) => { if (d === null) { g.hata++; g.neden ||= _t('yanıt okunamadı'); } else { g.deger = d; g.zaman = Date.now(); g.hata = 0; } g.is = null; g.son = Date.now(); this.degisti(); return d; });
		}
		return { deger: n - g.zaman > omur ? null : g.deger, zaman: g.zaman, eski: n - g.zaman > taze * 2, hata: g.hata > 0, neden: g.neden };
	}
	temizle(): void { this.k.clear(); }
	hava(): Sonuc<ag.Hava> | null { const y = this.ayar().konum; return y && this.oku(`hava/${y.en}/${y.boy}`, 30 * DK, 180 * DK, async () => ag.havaOku(await this.al(ag.havaUrl(y.en, y.boy)))); }
	hat(hat: string): Sonuc<ag.Pano> | null {
		const d = this.ayar().otobus.durak;
		if (!d) return null;
		const ad = `ego/${d}/${hat}`, v = (this.k.get(ad)?.deger as ag.Pano | undefined)?.araclar[0]?.varis ?? 0;
		return this.oku(ad, ag.aralik(v, Date.now(), 0), 3 * DK, async () => ag.panoOku(await this.al(ag.hatUrl(hat, d)), Date.now()));
	}
	durakBilgi(kod: string): Promise<{ ad: string; hatlar: { kod: string; ad: string }[] } | null> {
		return Promise.all([this.al(ag.durakUrl(kod)), this.al(ag.hatlarUrl(kod))]).then(([a, b]) => { const ad = ag.durakAdi(a); return ad ? { ad, hatlar: ag.hatlar(b) ?? [] } : null; }).catch(() => null);
	}
	kur(): Sonuc<ag.Kur & { altin: number | null }> {
		return this.oku('kur', 60 * DK, 96 * 60 * DK, async () => { const k = ag.kurOku(await this.al(ag.KUR_URL)); if (!k) return null; const [a, tl] = await Promise.all([this.al(ag.ONS_URL).then((m) => ag.gramAltin(m, k.tl.USD!)).catch(() => null), this.al(ag.DUNYA_KUR_URL).then((m) => ag.dunyaKur(m, k.tl)).catch(() => k.tl)]); return { ...k, tl, altin: a }; });
	}
	haberler(): Sonuc<ag.Haber[]> {
		const l = this.ayar().haber;
		return this.oku('haber/' + l.map((h) => h.url).join(' '), 15 * DK, 24 * 60 * DK, async () => { const r = await Promise.all(l.map((h) => this.al(h.url).then((m) => ag.haberOku(m, h.ad)).catch(() => null))); return l.length && r.every((x) => x === null) ? null : ag.harmanla(r.map((x) => x ?? [])); });
	}
	maclar(lig: string, canli: boolean): Sonuc<ag.Mac[]> { return this.oku(`mac/${lig}/${new Date().toDateString()}`, canli ? 30000 : 15 * DK, 24 * 60 * DK, () => ag.ligMaclari((u) => this.al(u), lig)); }
	dunyaMaclari(): Sonuc<ag.Mac[]> { return this.oku(`mac/all/${new Date().toDateString()}`, 60000, 60 * DK, () => ag.dunyaMaclari((u) => this.al(u))); }
	async sozluk(k: string): Promise<{ kelime: string; anlamlar: string[] } | null | 'hata'> { try { return ag.sozlukOku(await this.al(ag.sozlukUrl(k))); } catch { return 'hata'; } }
	async yerAra(ad: string, dil: string): Promise<{ ad: string; en: number; boy: number }[] | null> {
		try { const d = JSON.parse(await this.al(`https://geocoding-api.open-meteo.com/v1/search?count=6&language=${dil}&name=${encodeURIComponent(ad)}`)) as { results?: { name: string; admin1?: string; country?: string; latitude: number; longitude: number }[] }; return (d.results ?? []).map((r) => ({ ad: [r.name, r.admin1 !== r.name ? r.admin1 : '', r.country].filter(Boolean).join(', '), en: Math.round(r.latitude * 100) / 100, boy: Math.round(r.longitude * 100) / 100 })); } catch { return null; }
	}
}
