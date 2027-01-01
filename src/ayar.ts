import { type Sehir, SEHIRLER } from './veri/otobus.ts';
import { type Kisayol, kisayolOku } from './veri/komut.ts';
export type Dil = 'oto' | 'tr' | 'en';
export interface Ayar {
	surum: 2; dil: Dil; acilista: boolean;
	konum: { ad: string; en: number; boy: number } | null;
	birim: string; aliskanliklar: string[]; araclar: string[]; yerlesim: [string, 's' | 'w' | 'b'][];
	/** sehir: kayıtlı durağın şehri. 0.7.2'ye kadar yalnız Ankara vardı, alan yoksa odur. */
	otobus: { sehir: Sehir; durak: string; hatlar: string[]; yurume: number };
	ligler: string[]; haber: { ad: string; url: string }[];
	gelenKutusu: string; dersNotlari: string; hataKlasoru: string; listeKlasoru: string; albumKoku: string; butce: number;
	/** Takvimde öne çıkan ülkeler; null: henüz seçilmedi, cihazın bölgesi kullanılır. */
	ulkeler: string[] | null; uluslararasi: boolean; cubukGizle: boolean; hareketli: boolean;
	/** Planda kasanın tarihli görevleri, gecikenler ve virgülle ayrılmış atlanacak klasörler. */
	gorevKasa: boolean; gorevGec: boolean; gorevAtla: string;
	/** Tekrar kutuları: kart sorusu -> { kutu, sonraki gün }. */
	kartlar: Record<string, { k: number; g: string }>;
	/** Kısayollar: ana ekrandan çalışan komutlar, kullanıcının sırasıyla. */
	komutlar: Kisayol[];
	/** Araçların kendi verisi; araç kimliği -> düz JSON. */
	veri: Record<string, unknown>;
}
export const VARSAYILAN: Ayar = {
	surum: 2, dil: 'oto', acilista: false, konum: null, birim: 'TL', aliskanliklar: [], araclar: ['liste', 'zaman', 'zar'], yerlesim: [['hava', 'w'], ['is', 'w'], ['liste', 's'], ['zaman', 's'], ['kls', 'w'], ['haber', 'w'], ['not', 's'], ['yb', 's']],
	otobus: { sehir: 'ankara', durak: '', hatlar: [], yurume: 5 }, ligler: [], haber: [], gelenKutusu: '', dersNotlari: '', hataKlasoru: '', listeKlasoru: 'Listeler', albumKoku: 'Albümler', butce: 0, ulkeler: null, uluslararasi: true, cubukGizle: false, hareketli: true, kartlar: {}, komutlar: [], veri: {},
	gorevKasa: true, gorevGec: true, gorevAtla: '',
};
const ESKI: Record<string, string[]> = { birim: ['doviz'], abone: ['liste'], fiyat: ['liste'], dinle: ['liste'], tally: ['skor'], satranc: ['analiz'], krono: ['zaman'], say: ['zaman'], pomo: ['zaman'], sinav: [], ders: [], hata: [], nefes: [], cark: [], ortak: [] };
const nesne = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Yarım yazı ve çalışan sayaç bu cihazındır. */
const YEREL = new Set(['fm', 'tm']), ayni = (a: unknown, b: unknown): boolean => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
/** Araç verisi dışarıda değişti: dosyadaki alınır, burada değişip henüz yazılmamış olan (taban'dan farklı) kalır. yerel yerinde güncellenir, açık ekranlar onu paylaşır. */
export function veriBirles(yerel: Record<string, unknown>, taban: Record<string, unknown>, dis: Record<string, unknown>, ic = false): void {
	for (const k of new Set([...Object.keys(yerel), ...Object.keys(dis)])) {
		if (!ic && (YEREL.has(k) || !(k in dis))) continue;
		const a = yerel[k], b = taban[k], d = dis[k];
		if (!ic && nesne(a) && nesne(d)) veriBirles(a, nesne(b) ? b : {}, d, true);
		else if (ayni(a, b)) { if (k in dis) yerel[k] = d; else delete yerel[k]; }
	}
}
/** Kayıtlı veriyi varsayılanla birleştirir; türü tutmayan alan varsayılana döner, bozuk dosya eklentiyi açılmaz yapmaz. */
export function ayarOku(ham: unknown): Ayar {
	const o = structuredClone(VARSAYILAN), h = nesne(ham) ? ham : {}, m = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
	if (h.dil === 'tr' || h.dil === 'en') o.dil = h.dil;
	/* Dil seçeneği gelmeden kuranlar Türkçe kullanıyordu; güncelleme dili kendiliğinden değiştirmesin. */
	else if (h.surum === 1) o.dil = 'tr';
	for (const k of ['birim', 'gelenKutusu', 'dersNotlari', 'hataKlasoru', 'listeKlasoru', 'albumKoku'] as const) if (typeof h[k] === 'string') o[k] = h[k];
	o.acilista = h.acilista === true;
	o.cubukGizle = h.cubukGizle === true;
	o.uluslararasi = h.uluslararasi !== false;
	o.hareketli = h.hareketli !== false;
	o.gorevKasa = h.gorevKasa !== false; o.gorevGec = h.gorevGec !== false;
	if (typeof h.gorevAtla === 'string') o.gorevAtla = h.gorevAtla;
	if (Array.isArray(h.ulkeler)) o.ulkeler = [...new Set(m(h.ulkeler))].filter((x) => /^[A-Z]{2}$/.test(x));
	if (typeof h.butce === 'number' && h.butce >= 0) o.butce = h.butce;
	const k = h.konum;
	if (nesne(k) && typeof k.en === 'number' && typeof k.boy === 'number' && Math.abs(k.en) <= 90 && Math.abs(k.boy) <= 180) o.konum = { ad: typeof k.ad === 'string' ? k.ad : '', en: k.en, boy: k.boy };
	for (const a of ['aliskanliklar', 'araclar', 'ligler'] as const) if (Array.isArray(h[a])) o[a] = [...new Set(m(h[a]))];
	/* 0.2.0'da birleşen ve kalkan araçlar */
	const cev = (k: string): string[] => ESKI[k] ?? [k];
	o.araclar = [...new Set(o.araclar.flatMap(cev))];
	if (Array.isArray(h.yerlesim)) { const g = new Set<string>(); o.yerlesim = h.yerlesim.filter((x): x is [string, 's' | 'w' | 'b'] => Array.isArray(x) && typeof x[0] === 'string' && (['s', 'w', 'b'] as unknown[]).includes(x[1]) && !g.has(x[0]) && !!g.add(x[0])); }
	{ const g = new Set<string>(); o.yerlesim = o.yerlesim.flatMap(([k, z]): Ayar['yerlesim'] => cev(k).map((y) => [y, z])).filter((x) => !g.has(x[0]) && !!g.add(x[0])); }
	const b = h.otobus;
	if (nesne(b)) o.otobus = { sehir: SEHIRLER.find((x) => x === b.sehir) ?? 'ankara', durak: typeof b.durak === 'string' ? b.durak : '', hatlar: m(b.hatlar), yurume: typeof b.yurume === 'number' ? Math.max(0, Math.min(60, b.yurume)) : 5 };
	if (Array.isArray(h.haber)) o.haber = h.haber.filter((x): x is { ad: string; url: string } => nesne(x) && typeof x.ad === 'string' && typeof x.url === 'string' && /^https:\/\//.test(x.url));
	if (nesne(h.kartlar)) for (const [s, v] of Object.entries(h.kartlar)) if (nesne(v) && typeof v.k === 'number' && typeof v.g === 'string') o.kartlar[s] = { k: v.k, g: v.g };
	o.komutlar = kisayolOku(h.komutlar);
	if (nesne(h.veri)) o.veri = h.veri;
	return o;
}
