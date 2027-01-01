import { requestUrl } from 'obsidian';
import kelimeler from 'kelimeler';
import { _t } from './dil.ts';
import * as ag from './veri/ag.ts';
import * as ing from './veri/ingilizce.ts';
import type { Ayar } from './ayar.ts';
import type { Depo } from './depo.ts';

/** uyan: bağlantı geldi ya da uygulama öne geldi, hata beklemesi dolmadan bir kez daha sorulur. */
interface Kayit<T> { zaman: number; deger: T | null; hata: number; is: Promise<T | null> | null; son: number; neden: string; uyan?: boolean }
export interface Sonuc<T> { deger: T | null; zaman: number; eski: boolean; hata: boolean; neden: string }
/** Düz GET dışındaki istekler. tekrar: false → sunucu ikinci kez hemen rahatsız edilmez. bos: "kayıt yok" anlamına gelen durum kodları, boş metin döner. harf: UTF-8 olmayan sayfanın karakter kümesi. */
export interface Istek { govde?: string; tur?: string; baslik?: Record<string, string>; tekrar?: boolean; sure?: number; bos?: number[]; harf?: string }
export type CanliAl = (url: string, i?: Istek) => Promise<string>;
/** taze, omur, bekle: ms. bekle: hata sonrası en az bekleme. bicim: saklanan değerin biçim numarası. */
export interface Secenek { taze: number; omur: number; bekle?: number; bicim?: number }
const DK = 60000, UYAN = 10000;
/** Ağ istekleri: her kaynak kendi süresinde tazelenir, aynı anda bir kez sorulur, hata olunca seyrekleşir. */
export class Hizmet {
	private k = new Map<string, Kayit<unknown>>();
	constructor(private ayar: () => Ayar, private degisti: () => void, private depo: Depo | null = null) {}
	private acik = 0;
	private sirada: (() => void)[] = [];
	/** Aynı anda en çok 5 istek: çok lig seçilince telefon ağı tıkanmasın. */
	private async al(url: string, i?: Istek, dur?: () => void): Promise<string> {
		if (this.acik >= 5) await new Promise<void>((ok) => this.sirada.push(ok));
		this.acik++;
		try { return await this.sor(url, false, i, dur); } finally { this.acik--; this.sirada.shift()?.(); }
	}
	/** Kopan bağlantı ve sunucu hatası bir kez hemen yeniden denenir, varsa ikinci adresten. Yanıt gelmezse 12 saniyede bırakılır. */
	private yedek = false;
	private async sor(url: string, son = false, i: Istek = {}, dur?: () => void): Promise<string> {
		dur?.();
		let kod = 0;
		const y = ag.yedekUrl(url), ilk = this.yedek ? y : url;
		url = son && y !== ilk ? y : ilk;
		try {
			const r = await Promise.race([requestUrl({ url, throw: false, ...(i.govde === undefined ? {} : { method: 'POST', body: i.govde, contentType: i.tur ?? 'application/x-www-form-urlencoded' }), ...(i.baslik && { headers: i.baslik }) }), new Promise<never>((_, no) => { window.setTimeout(() => no(new Error(_t('zaman aşımı'))), i.sure ?? 12000); })]);
			kod = r.status;
			if (i.bos?.includes(kod)) return '';
			if (kod >= 200 && kod < 300 && i.harf) return new TextDecoder(i.harf).decode(r.arrayBuffer);
			if (kod >= 200 && kod < 300) { if (son && url === y && url !== ilk) this.yedek = true; return r.text; }
			throw new Error(`HTTP ${kod}`);
		} catch (e) {
			if (son || i.tekrar === false || (kod >= 400 && kod < 500 && y === url)) { if (son) this.yedek = false; throw e; }
			await new Promise((ok) => { window.setTimeout(ok, 1200); });
			return this.sor(url, true, i, dur);
		}
	}
	/** Eldeki değeri hemen verir, süresi geçtiyse arkada yeniler. */
	private oku<T>(ad: string, taze: number, omur: number, cek: () => Promise<T | null>, kalici?: Secenek): Sonuc<T> {
		let e = this.k.get(ad) as Kayit<T> | undefined;
		if (!e) { const s = kalici ? this.depo?.oku<T>(ad, kalici.bicim ?? 1) : null; e = { zaman: s?.zaman ?? 0, deger: s?.deger ?? null, hata: 0, is: null, son: s?.zaman ?? 0, neden: '' }; this.k.set(ad, e); }
		const g = e, n = Date.now(), bekle = g.hata ? (g.uyan && kalici?.bekle !== Infinity) ? UYAN : Math.max(kalici?.bekle ?? 0, Math.min(15 * DK, 20000 * 2 ** Math.min(g.hata, 6))) : taze;
		if (!g.is && (n - g.son >= bekle || g.son > n)) {
			g.son = n;
			g.neden = ''; g.uyan = false;
			g.is = cek().catch((h: unknown) => { g.neden = h instanceof Error ? h.message : String(h); return null; }).then((d) => { if (d === null) { g.hata++; g.neden ||= _t('yanıt okunamadı'); } else { g.deger = d; g.zaman = Date.now(); g.hata = 0; g.uyan = false; if (kalici && this.k.get(ad) === (g as Kayit<unknown>)) this.depo?.yaz(ad, kalici.bicim ?? 1, g.zaman, omur, d); } g.is = null; g.son = Date.now(); this.degisti(); return d; });
		}
		return { deger: n - g.zaman > omur ? null : g.deger, zaman: g.zaman, eski: n - g.zaman > taze * 2, hata: g.hata > 0, neden: g.neden };
	}
	temizle(): void { this.k.clear(); }
	/** Canlı bilgi kartlarının (src/canli) ağ kapısı. Ad "kart/…" biçimindedir. */
	canli<T>(ad: string, s: Secenek, cek: (al: CanliAl) => Promise<T | null>): Sonuc<T> {
		/* araç kaldırılınca süren istek sonraki adıma, yedek sunucuya geçmez; geç gelen yanıt da işlenmez */
		return this.oku(ad, s.taze, s.omur, () => { const g = this.k.get(ad), dur = (): void => { if (this.k.get(ad) !== g) throw new Error('iptal'); }; return cek(async (u, i) => { const m = await this.al(u, i, dur); dur(); return m; }); }, s);
	}
	/** Kartın kendi ürettiği kayıt: cihazda durur, eşitlenmez. Bütün görünümler aynı nesneyi görür. */
	private s = new Map<string, unknown>();
	sakli<T>(ad: string): T | null { if (!this.s.has(ad)) this.s.set(ad, this.depo?.oku<T>(ad, 1)?.deger ?? null); return this.s.get(ad) as T | null; }
	sakla(ad: string, deger: unknown, omur: number): void { this.s.set(ad, deger); this.depo?.yaz(ad, 1, Date.now(), omur, deger); }
	/** Bağlantı gelince ve uygulama öne gelince: yalnız hatalı (ya da hataya düşebilecek süren) kayıtların beklemesi kısalır. Olaylar ne kadar sık gelirse gelsin bir kayıt UYAN'dan sık sorulmaz. */
	uyan(): void { for (const g of this.k.values()) if (g.hata || g.is) { g.uyan = true; g.hata = Math.min(g.hata, 1); } }
	/** "Yeniden dene": bekleme süresini beklemeden bir kez daha sorar. en: iki sorgu arasında en az süre. */
	yeniden(on: string, en = 5000): void { for (const [k, g] of this.k) if (k.startsWith(on) && !g.is && Date.now() - g.son >= en) { g.son = 0; } this.degisti(); }
	unut(on: string): void { for (const k of [...this.k.keys()]) if (k.startsWith(on)) this.k.delete(k); for (const k of [...this.s.keys()]) if (k.startsWith(on)) this.s.delete(k); this.depo?.sil(on); }
	hava(): Sonuc<ag.Hava> | null { const y = this.ayar().konum; return y && this.oku(`hava/${y.en}/${y.boy}`, 30 * DK, 180 * DK, async () => ag.havaOku(await this.al(ag.havaUrl(y.en, y.boy)))); }
	/** Ankara'da her hat için, İzmir ve İstanbul'da durak için bir istek: orada bütün hatlar aynı yanıttan okunur. */
	hat(hat: string): Sonuc<ag.Pano> | null {
		const { sehir, durak: d, hatlar } = this.ayar().otobus, h = ag.KAYNAK[sehir].hepsi, n = Date.now();
		if (!d) return null;
		if (!h) {
			const ad = `otobus/${sehir}/${d}/${hat}`, v = (this.k.get(ad)?.deger as ag.Pano | undefined)?.araclar[0]?.varis ?? 0;
			return this.oku(ad, ag.aralik(v, n, 0), 3 * DK, async () => ag.panoOku(await this.al(ag.hatUrl(hat, d)), Date.now()));
		}
		const ad = `otobus/${sehir}/${d}`, e = this.k.get(ad)?.deger as ag.Panolar | undefined, v = hatlar.map((x) => e?.get(x)?.araclar[0]?.varis ?? Infinity).reduce((a, b) => Math.min(a, b), Infinity);
		const r = this.oku(ad, ag.aralik(v < Infinity ? v : 0, n, 0), 3 * DK, async () => h.oku(await this.al(h.url(d)), Date.now()));
		return { ...r, deger: r.deger && (r.deger.get(hat) ?? { ad: '', araclar: [], tarife: '' }) };
	}
	/** Durağın adı ve hatları seyrek değişir: ayar değişip önbellek boşalınca yeniden sorulmaz. Hattı olmayan yanıt yalnız bir dakika, hata ve bulunamayan numara hiç tutulmaz; süren istek ikinci kez gönderilmez. */
	private duraklar = new Map<string, { son: number; is: Promise<ag.Durak | null | 'hata'> }>();
	/** null: bu numarada durak yok. 'hata': servise ulaşılamadı ya da yanıtı okunamadı. */
	durakBilgi(sehir: ag.Sehir, kod: string): Promise<ag.Durak | null | 'hata'> {
		const ad = `${sehir}/${kod}`, e = this.duraklar.get(ad);
		if (e && Date.now() < e.son) return e.is;
		const y = { son: Infinity, is: this.durakSor(sehir, kod) };
		this.duraklar.set(ad, y);
		return y.is.then((d) => { y.son = d && d !== 'hata' ? Date.now() + (d.hatlar.length ? 6 * 60 : 1) * DK : 0; return d; });
	}
	private arama = 0;
	/** Süren durak aramasının sonucu artık istenmiyor. */
	durakBirak(): void { this.arama++; }
	/** Kullanıcının başlattığı arama: durak ekranında ya da ayarlarda, yalnız sonuncusu geçerlidir. null: yerine yenisi başladı ya da bırakıldı. */
	async durakAra(sehir: ag.Sehir, kod: string): Promise<ag.Durak | 'yok' | 'hata' | null> { const n = ++this.arama, d = await this.durakBilgi(sehir, kod); return n === this.arama ? d ?? 'yok' : null; }
	private async durakSor(sehir: ag.Sehir, kod: string): Promise<ag.Durak | null | 'hata'> {
		const k = ag.KAYNAK[sehir];
		try {
			const [a, b] = await Promise.all([this.al(k.durak(kod)), this.al(k.hatlar(kod))]), y = k.durakOku(a, kod), hatlar = y && y !== 'hata' ? k.hatlarOku(b) : [];
			if (!y || y === 'hata') return y;
			if (!hatlar) return 'hata';
			return { ...y, hatlar };
		} catch { return 'hata'; }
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
	/* sözlük: bakılan son maddeler cihazda durur (sozluk/son Türkçe, sozluk/en İngilizce); geri dönünce ve bağlantı yokken yeniden sorulmaz */
	private szSon<T>(ad: 'sozluk/son' | 'sozluk/en'): [ad: string, d: T, zaman: number][] {
		let e = this.k.get(ad);
		if (!e) { const d = this.depo?.oku<unknown>(ad, 1)?.deger, mi = ad === 'sozluk/en' ? ing.ingilizceMi : ag.sozlukMu; e = { zaman: 0, deger: Array.isArray(d) ? d.filter((q) => Array.isArray(q) && typeof q[0] === 'string' && mi(q[1])) : [], hata: 0, is: null, son: 0, neden: '' }; this.k.set(ad, e); }
		return e.deger as [string, T, number][];
	}
	/** Saklananı verir, yoksa ya da bir aydan eskiyse sorar. sor: undefined → ulaşılamadı, null → sözlükte yok. */
	private async szSor<T>(ad: 'sozluk/son' | 'sozluk/en', a: string, sor: () => Promise<T | null | undefined>): Promise<T | null | 'hata'> {
		const l = this.szSon<T>(ad), v = l.find((q) => q[0] === a);
		if (v && Date.now() - v[2] < 30 * 24 * 60 * DK) return v[1];
		const r = await sor().catch(() => undefined); /* bağlantı yok: eldeki gösterilir */
		if (r === undefined) return v?.[1] ?? 'hata';
		if (r === null) return null;
		const o = l.findIndex((q) => q[0] === a);
		if (o >= 0) l.splice(o, 1);
		l.unshift([a, r, Date.now()]);
		let t = 0;
		l.splice(0, l.length, ...l.filter((q, i) => !i || (i < 20 && (t += JSON.stringify(q).length) < 150000)));
		this.depo?.yaz(ad, 1, Date.now(), 90 * 24 * 60 * DK, l);
		return r;
	}
	sozlukVar(k: string): ag.Madde[] | null { const a = ag.sozlukAnahtar(k); return this.szSon<ag.Madde[]>('sozluk/son').find((q) => q[0] === a)?.[1] ?? null; }
	/** null: sözlükte yok. */
	sozluk(k: string): Promise<ag.Madde[] | null | 'hata'> { return this.szSor('sozluk/son', ag.sozlukAnahtar(k), async () => { const r = ag.sozlukOku(await this.al(ag.sozlukUrl(k))); return r ? (r.length ? r : null) : undefined; }); }
	/* İngilizce-Türkçe liste eklentinin içindedir: istek gitmez, ilk gerektiğinde açılır */
	private kel: ing.Kelimeler | null = null;
	private kelIs: Promise<ing.Kelimeler | null> | null = null;
	kelimelerVar(): ing.Kelimeler | null { return this.kel; }
	/** null: cihaz açamadı; sonraki çağrıda yeniden denenir. */
	kelimeler(): Promise<ing.Kelimeler | null> {
		return (this.kelIs ??= (async () => {
			try { this.kel = new ing.Kelimeler(await new Response(new Blob([Uint8Array.from(atob(kelimeler), (c) => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); } catch (e) { console.error('Pocket Home', e); this.kelIs = null; }
			return this.kel;
		})());
	}
	ingilizceVar(k: string): ing.Ingilizce | null { const a = ing.ingYazim(k); return this.szSon<ing.Ingilizce>('sozluk/en').find((q) => q[0] === a)?.[1] ?? null; }
	/** İngilizce tanımlar. Kaynak büyük harfi ayırır (Turkey, turkey): önce verildiği gibi sorulur, yoksa küçük harflisi. null: sözlükte yok. */
	async ingilizce(k: string): Promise<ing.Ingilizce | null | 'hata'> {
		const sor = (a: string): Promise<ing.Ingilizce | null | 'hata'> => this.szSor('sozluk/en', a, async () => { const r = ing.ingilizceOku(await this.al(ing.ingilizceUrl(a))); return r ? (r.bolum.length || r.kok.length || r.yazim.length ? r : null) : undefined; });
		const a = ing.ingYazim(k), b = ing.ingKucuk(k), r = await sor(a);
		return a !== b && (r === null || (r === 'hata' && this.ingilizceVar(b))) ? sor(b) : r;
	}
	/** Bulunamayan yazılışa yakın biçimlerden sözlükte gerçekten olanlar. En çok 5 istek; yalnız kullanıcının araması boş dönünce. */
	async sozlukYakin(k: string): Promise<ag.Madde[]> { return (await Promise.all(ag.sozlukAdaylari(k).map((q) => this.al(ag.sozlukUrl(q)).then((m) => ag.sozlukOku(m)?.[0]).catch(() => undefined)))).filter((m) => m !== undefined).slice(0, 3); }
	/** TDK'nin günlük köşesi, günde bir istek. iste: false → yalnız eldeki (ana ekran kartı istek göndermez). */
	sozlukGun(iste: boolean): Sonuc<ag.SozlukGun> {
		const e = this.k.get('sozluk/gun') as Kayit<ag.SozlukGun> | undefined, s: Secenek = { taze: 24 * 60 * DK, omur: 10 * 24 * 60 * DK, bekle: 30 * DK };
		if (!iste) return { deger: e?.deger ?? this.depo?.oku<ag.SozlukGun>('sozluk/gun', 1)?.deger ?? null, zaman: e?.zaman ?? 0, eski: false, hata: false, neden: '' };
		return this.oku('sozluk/gun', s.taze, s.omur, async () => ag.sozlukGunOku(await this.al(ag.SOZLUK_GUN_URL)), s);
	}
	async yerAra(ad: string, dil: string): Promise<{ ad: string; en: number; boy: number }[] | null> {
		try { const d = JSON.parse(await this.al(`https://geocoding-api.open-meteo.com/v1/search?count=6&language=${dil}&name=${encodeURIComponent(ad)}`)) as { results?: { name: string; admin1?: string; country?: string; latitude: number; longitude: number }[] }; return (d.results ?? []).map((r) => ({ ad: [r.name, r.admin1 !== r.name ? r.admin1 : '', r.country].filter(Boolean).join(', '), en: Math.round(r.latitude * 100) / 100, boy: Math.round(r.longitude * 100) / 100 })); } catch { return null; }
	}
}
