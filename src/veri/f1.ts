/*!
 * Race calendars (f1_takvim.json) from https://github.com/sportstimes/f1, unchanged except for removed fields.
 * Circuit outlines (f1_pist.json) from https://github.com/bacinger/f1-circuits, simplified and rescaled.
 *
 * MIT License
 *
 * Copyright (c) 2021 Andrew Yates, Si Jobling, Andy Higgs
 * Copyright (c) 2019-2025 Tomislav Bacinger
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
/*
 * Formula 1: takvim (sportstimes/f1), sonuç ve puan durumu (Jolpica), antrenman sonuçları (OpenF1) yanıtlarını okur; sezonun neresinde olunduğunu hesaplar.
 * Güvenilmeyen yanıt null döner. "Henüz yok" boş listedir, hata değildir.
 */
import takvimler from './f1_takvim.json' with { type: 'json' };
import pistler from './f1_pist.json' with { type: 'json' };

const DK = 60000, SA = 60 * DK, GUN = 24 * SA;
export type Kod = 'fp1' | 'fp2' | 'fp3' | 'sprintQualifying' | 'sprint' | 'qualifying' | 'gp';
/** Planlanan süre, dakika. Kaynakta bitiş saati yoktur. Sprint için kaynağın 30 dakikası kısa kalır: yağmurlu ya da durdurulan sprint 40 dakikayı buldu. */
export const SURE: Record<Kod, number> = { fp1: 60, fp2: 60, fp3: 60, sprintQualifying: 45, sprint: 60, qualifying: 60, gp: 120 };
/** t: başlangıç, b: planlanan bitiş */
export interface Seans { k: Kod; t: number; b: number }
export interface Hafta { yil: number; tur: number; slug: string; ad: string; yer: string; en: number; boy: number; o: Seans[]; gp: Seans; tbc: boolean; iptal: boolean }

type Nesne = Record<string, unknown>;
const nesne = (x: unknown): Nesne => (typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Nesne) : {});
const dizi = (x: unknown): Nesne[] => (Array.isArray(x) ? x.map(nesne) : []);
const yazi = (x: unknown): string => (typeof x === 'string' ? x.trim().slice(0, 80) : '');
/** Jolpica bütün sayıları metin olarak verir. */
const sayi = (x: unknown): number | null => { const n = typeof x === 'number' ? x : typeof x === 'string' && x.trim() ? Number(x) : NaN; return Number.isFinite(n) ? n : null; };

/* ---- takvim ---- */
export function takvimOku(metin: string | unknown, yil: number): Hafta[] | null {
	const l: Hafta[] = [];
	for (const r of dizi(nesne(typeof metin === 'string' ? JSON.parse(metin) : metin).races)) {
		const o = Object.entries(nesne(r.sessions)).flatMap(([k, v]): Seans[] => { const t = typeof v === 'string' ? Date.parse(v) : NaN, s = SURE[k as Kod]; return s && Number.isFinite(t) ? [{ k: k as Kod, t, b: t + s * DK }] : []; }).sort((a, b) => a.t - b.t);
		const gp = o.find((s) => s.k === 'gp'), slug = yazi(r.slug), ad = yazi(r.name), en = sayi(r.latitude), boy = sayi(r.longitude);
		/* bir yarış hafta sonu dört günü geçmez; geçiyorsa saatlerden biri yanlıştır */
		if (!gp || !slug || !ad || new Date(gp.t).getUTCFullYear() !== yil || gp.t - o[0]!.t > 4 * GUN) continue;
		l.push({ yil, tur: sayi(r.round) ?? 0, slug, ad, yer: yazi(r.location), en: en ?? NaN, boy: boy ?? NaN, o, gp, tbc: r.tbc === true, iptal: r.canceled === true || r.cancelled === true });
	}
	return l.length ? l.sort((a, b) => a.gp.t - b.gp.t) : null;
}
/** Eklentiyle gelen takvim: bağlantı yokken de saatler bellidir. */
export const gomulu = (yil: number): Hafta[] | null => { const t = (takvimler as Record<string, unknown>)[yil]; return t ? takvimOku(t, yil) : null; };

/* ---- sezonun neresindeyiz ---- */
/** Yarıştan sonra sonucun kartta kaldığı süre. */
export const KALIR = 50 * SA;
/** Yarış haftası, ilk oturumdan bu kadar önce başlar. */
const YAKIN = 3 * GUN;
export interface Durum {
	/** uzak: günler var. hafta: oturumlar başlamak üzere ya da arada. oturum: şu an pistteler. sonuc: yarış bitti. bitti: takvimde yarış kalmadı. */
	asama: 'uzak' | 'hafta' | 'oturum' | 'sonuc' | 'bitti';
	hafta: Hafta | null;
	/** sıradaki ya da süren oturum */
	seans: Seans | null;
	/** sonuç gösterilirken: bir sonraki yarış */
	sonraki: Hafta | null;
}
export function simdi(hepsi: Hafta[], n: number): Durum {
	const l = hepsi.filter((h) => !h.iptal).sort((a, b) => a.o[0]!.t - b.o[0]!.t), sonraki = l.find((h) => h.o[0]!.t > n) ?? null;
	for (const h of l) { const s = h.o.find((q) => q.t <= n && n < q.b); if (s) return { asama: 'oturum', hafta: h, seans: s, sonraki }; }
	const biten = l.filter((h) => h.gp.b <= n).at(-1);
	if (biten && n < biten.gp.t + KALIR && (!sonraki || n < sonraki.o[0]!.t - GUN)) return { asama: 'sonuc', hafta: biten, seans: biten.gp, sonraki };
	for (const h of l) { const s = h.o.find((q) => q.t > n); if (s) return { asama: h.o[0]!.t - n < YAKIN ? 'hafta' : 'uzak', hafta: h, seans: s, sonraki: l.find((q) => q.o[0]!.t > h.gp.t) ?? null }; }
	return { asama: 'bitti', hafta: null, seans: null, sonraki: null };
}
/** Puan veren son olay: yarış ya da sprint. */
export const sonPuan = (l: Hafta[], n: number): { h: Hafta; s: Seans } | null => { let e: { h: Hafta; s: Seans } | null = null; for (const h of l) if (!h.iptal) for (const s of h.o) if ((s.k === 'gp' || s.k === 'sprint') && s.b <= n && (!e || s.b > e.s.b)) e = { h, s }; return e; };
/** Sonuç ne sıklıkla sorulur. b: olayın planlanan bitişi, geldi: sonuç elde mi. Yeni sonuç sonradan ceza ile değişebilir. */
export const tazelik = (n: number, b: number, geldi: boolean): number => { const g = n - b; return geldi ? (g < 3 * GUN ? 6 * SA : g < 14 * GUN ? 2 * GUN : 180 * GUN) : g < 12 * SA ? 15 * DK : g < 3 * GUN ? 2 * SA : 12 * SA; };

/** Yılın listesi (puan durumu, kazananlar) ne zaman alınmışsa ona göre kesindir: yıl içinde alınanda son yarış ya da sonradan verilen ceza eksik olabilir. zaman: kaydın alındığı an */
export const kesin = (yil: number, zaman: number): boolean => zaman >= Date.UTC(yil + 1, 0, 1);

/* ---- sonuçlar (Jolpica) ---- */
/** sira: sıralamada. Ötekiler sıralama dışı: çekildi, start almadı, diskalifiye. */
export type Bitis = 'sira' | 'cekildi' | 'yok' | 'disk';
export interface Satir { s: number; d: Bitis; id: string; kod: string; ad: string; soyad: string; tk: string; ta: string; /** süre ya da fark; boş olabilir */ z: string; /** kaç tur geride */ geri: number; p: number; /** sıralama turlarında Q1, Q2, Q3 */ q?: string[]; /** takımın kaynaktan gelen rengi */ renk?: string; /** antrenmanda atılan tur */ n?: number }
/** t: kaynağın verdiği yarış günü, başka bir yarışın sonucu gösterilmesin diye karşılaştırılır. hiz: en hızlı tur. */
export interface Sonuc { l: Satir[]; hiz: { ad: string; z: string } | null }
const kisi = (r: Nesne): Pick<Satir, 'id' | 'kod' | 'ad' | 'soyad' | 'tk' | 'ta'> | null => {
	const d = nesne(r.Driver), t = nesne(r.Constructor), soyad = yazi(d.familyName);
	return soyad ? { id: yazi(d.driverId), kod: (yazi(d.code) || soyad.normalize('NFD').replace(/[^A-Za-z]/g, '').slice(0, 3)).toUpperCase(), ad: yazi(d.givenName), soyad, tk: yazi(t.constructorId), ta: yazi(t.name) } : null;
};
const mr = (metin: string): Nesne | null => { const m = nesne(JSON.parse(metin)).MRData; return m && typeof m === 'object' ? (m as Nesne) : null; };
/** Yarışlar dizisi; yanıt tanınmıyorsa null. */
const yarislar = (metin: string): Nesne[] | null => { const r = nesne(mr(metin)?.RaceTable).Races; return Array.isArray(r) ? r.map(nesne) : null; };
const gunu = (r: Nesne): number => Date.parse(`${yazi(r.date)}T${/^\d\d:\d\d/.test(yazi(r.time)) ? yazi(r.time) : '12:00:00Z'}`);
/** Tur numarası yıl içinde değişebilir (iptal, eklenen yarış); yarış tarihiyle doğrulanır. */
const ayni = (r: Nesne, t: number): boolean => Math.abs(gunu(r) - t) < 1.5 * GUN;
const sirala = (a: { s: number }, b: { s: number }): number => (a.s || 999) - (b.s || 999);

/** Yarış ve sprint. */
export function sonucOku(metin: string, t: number): Sonuc | null {
	const y = yarislar(metin);
	if (!y) return null;
	const r = y.find((q) => ayni(q, t)), ham = dizi(r?.Results ?? r?.SprintResults), tur = Math.max(0, ...ham.map((x) => sayi(x.laps) ?? 0));
	const l = ham.flatMap((x): Satir[] => {
		const k = kisi(x), pt = yazi(x.positionText).toUpperCase(), du = yazi(x.status), s = sayi(x.position);
		if (!k || s === null) return [];
		const d: Bitis = pt === 'D' || /disq/i.test(du) ? 'disk' : pt === 'W' || /did.?not.?(start|qualify)|withdr/i.test(du) ? 'yok' : /^\d+$/.test(pt) ? 'sira' : 'cekildi', geri = d === 'sira' ? tur - (sayi(x.laps) ?? tur) : 0;
		return [{ s, d, ...k, geri, z: d === 'sira' && !geri ? yazi(nesne(x.Time).time) : '', p: sayi(x.points) ?? 0 }];
	}).sort(sirala);
	const h = ham.find((x) => sayi(nesne(x.FastestLap).rank) === 1), hz = yazi(nesne(nesne(h?.FastestLap).Time).time);
	return { l, hiz: h && hz ? { ad: kisi(h)?.soyad ?? '', z: hz } : null };
}
/** Sıralama turları: elenenin sonraki bölümü yoktur, turu olmayanın metni boştur. */
export function siralamaOku(metin: string, t: number): Sonuc | null {
	const y = yarislar(metin);
	if (!y) return null;
	const l = dizi(y.find((q) => ayni(q, t))?.QualifyingResults).flatMap((x): Satir[] => { const k = kisi(x), s = sayi(x.position), q = [x.Q1, x.Q2, x.Q3].map(yazi); return k && s !== null ? [{ s, d: q[0] || q[1] || q[2] ? 'sira' : 'yok', ...k, geri: 0, z: q[2] || q[1] || q[0]!, p: 0, q }] : []; });
	return { l: l.sort(sirala), hiz: null };
}
export interface Kazanan { t: number; id: string; kod: string; soyad: string; tk: string; ta: string }
/** Sezonun bütün yarış birincileri tek istekte gelir. */
export function kazananOku(metin: string): Kazanan[] | null {
	return yarislar(metin)?.flatMap((r) => { const x = dizi(r.Results).find((q) => sayi(q.position) === 1), k = x && kisi(x), t = gunu(r); return k && Number.isFinite(t) ? [{ t, id: k.id, kod: k.kod, soyad: k.soyad, tk: k.tk, ta: k.ta }] : []; }) ?? null;
}
export const kazanan = (l: Kazanan[] | null, h: Hafta): Kazanan | null => l?.find((k) => Math.abs(k.t - h.gp.t) < 1.5 * GUN) ?? null;

/* ---- puan durumu ---- */
export interface Puan { s: number; p: number; /** galibiyet */ g: number; id: string; kod: string; ad: string; soyad: string; tk: string; ta: string }
/** tur: tablonun kapsadığı son yarış, 0: henüz tablo yok */
export interface PuanDurumu { tur: number; l: Puan[] }
export function puanOku(metin: string): PuanDurumu | null {
	const t = nesne(mr(metin)?.StandingsTable), ls = t.StandingsLists;
	if (!Array.isArray(ls)) return null;
	const u = nesne(ls[0]), surucu = Array.isArray(u.DriverStandings);
	return { tur: sayi(u.round) ?? 0, l: dizi(u.DriverStandings ?? u.ConstructorStandings).flatMap((x): Puan[] => {
		const p = sayi(x.points), s = sayi(x.position) ?? 0, g = sayi(x.wins) ?? 0;
		/* Constructors sırası ilk görünüşe göredir, son öge şimdiki takım olmayabilir: takimlar() ile düzeltilir */
		const tk = surucu ? (Array.isArray(x.Constructors) ? nesne(x.Constructors.at(-1)) : {}) : nesne(x.Constructor), k = surucu ? kisi({ Driver: x.Driver, Constructor: tk }) : { id: yazi(tk.constructorId), kod: '', ad: '', soyad: yazi(tk.name), tk: yazi(tk.constructorId), ta: yazi(tk.name) };
		return p === null || !k?.soyad ? [] : [{ s, p, g, ...k }];
	}).sort(sirala) };
}
/** Sürücünün şimdiki takımı, son yarışın sonucundan. */
export const takimlar = (l: Puan[], son: Satir[] | undefined): Puan[] => { const m = new Map(son?.map((x) => [x.id, x])); return l.map((p) => { const x = m.get(p.id); return x ? { ...p, tk: x.tk, ta: x.ta } : p; }); };

/* ---- antrenman ve sprint sıralaması (OpenF1) ---- */
const OF1: Record<string, Kod> = { 'Practice 1': 'fp1', 'Practice 2': 'fp2', 'Practice 3': 'fp3', 'Sprint Qualifying': 'sprintQualifying', Sprint: 'sprint', Qualifying: 'qualifying', Race: 'gp' };
/** Oturum anahtarları. Kaynağın saatleri yaz saati değişen hafta sonunda bir saat kayar; yalnız eşleştirme için, geniş payla kullanılır. */
export function anahtarOku(metin: string, h: Hafta): Partial<Record<Kod, number>> | null {
	if (!metin) return {};
	const j: unknown = JSON.parse(metin);
	if (!Array.isArray(j)) return null;
	const o: Partial<Record<Kod, number>> = {};
	for (const x of dizi(j)) { const k = OF1[yazi(x.session_name)], s = k && h.o.find((q) => q.k === k), a = sayi(x.session_key); if (s && a !== null && x.is_cancelled !== true && Math.abs(Date.parse(yazi(x.date_start)) - s.t) < 6 * SA) o[k] = a; }
	return o;
}
/** 92.274 → "1:32.274" */
export const sureYaz = (sn: number): string => { const ms = Math.round(sn * 1000), d = Math.floor(ms / 60000), s = (ms % 60000) / 1000; return d ? `${d}:${s.toFixed(3).padStart(6, '0')}` : s.toFixed(3); };
export function idmanOku(metin: string, suruculer: string): Sonuc | null {
	if (!metin) return { l: [], hiz: null };
	const j: unknown = JSON.parse(metin);
	if (!Array.isArray(j)) return null;
	const d: unknown = suruculer ? JSON.parse(suruculer) : [], kim = new Map(dizi(d).map((x) => [sayi(x.driver_number), x]));
	const sure = (x: unknown): string => { const n = sayi(x); return n !== null && n > 0 ? sureYaz(n) : ''; };
	const l = dizi(j).flatMap((x): Satir[] => {
		const no = sayi(x.driver_number);
		if (no === null) return [];
		const k = kim.get(no) ?? {}, q = Array.isArray(x.duration) ? [0, 1, 2].map((i) => sure((x.duration as unknown[])[i])) : undefined, ta = yazi(k.team_name), r = yazi(k.team_colour), z = q ? q[2] || q[1] || q[0]! : sure(x.duration), n = sayi(x.number_of_laps);
		return [{ s: sayi(x.position) ?? 0, d: z ? 'sira' : 'yok', id: '', kod: yazi(k.name_acronym) || String(no), ad: yazi(k.first_name), soyad: yazi(k.last_name) || String(no), tk: TAKIM_AD.get(ta) ?? '', ta, z, geri: 0, p: 0, ...(q && { q }), ...(/^[0-9A-Fa-f]{6}$/.test(r) && { renk: '#' + r }), ...(n !== null && { n }) }];
	});
	return { l: l.sort(sirala), hiz: null };
}

/* ---- takım adı ve rengi ---- */
/* 2026 boyaları; anahtar Jolpica'nın takım kimliği, üçüncü değer OpenF1'deki ad. 2027'nin ilk yarışından sonra gözden geçirilmeli. */
const TAKIM: Record<string, [ad: string, renk: string, of1?: string]> = {
	mercedes: ['Mercedes', '#00D7B6'], ferrari: ['Ferrari', '#ED1131'], red_bull: ['Red Bull', '#4781D7', 'Red Bull Racing'], mclaren: ['McLaren', '#F47600'], rb: ['Racing Bulls', '#6C98FF'], alpine: ['Alpine', '#00A1E8'],
	haas: ['Haas', '#9C9FA2', 'Haas F1 Team'], audi: ['Audi', '#F50537'], williams: ['Williams', '#1868DB'], aston_martin: ['Aston Martin', '#229971'], cadillac: ['Cadillac', '#909090'],
};
const TAKIM_AD = new Map(Object.entries(TAKIM).map(([k, [ad, , of1]]) => [of1 ?? ad, k]));
export const takim = (x: { tk: string; ta: string; renk?: string }): { ad: string; renk: string } => { const t = TAKIM[x.tk]; return { ad: t?.[0] ?? x.ta.replace(/ F1 Team$/, ''), renk: x.renk ?? t?.[1] ?? '#8a93a6' }; };

/* ---- pist ---- */
export interface Pist { id: string; ad: string; p: [number, number][] }
/** Koordinata en yakın pist. Takvimdeki koordinat bazen şehrin merkezidir (en çok 26 km), öteki pistler 70 km'den uzaktadır. */
export function pistBul(en: number, boy: number): Pist | null {
	let e: [string, number] = ['', 40];
	for (const [id, v] of Object.entries(pistler as unknown as Record<string, [string, number, number, string]>)) { const u = Math.hypot(v[1] - en, (v[2] - boy) * Math.cos(en * Math.PI / 180)) * 111.2; if (u < e[1]) e = [id, u]; }
	const v = e[0] && (pistler as unknown as Record<string, [string, number, number, string]>)[e[0]];
	if (!v) return null;
	const s = v[3].split(' ').map(Number), p: [number, number][] = [];
	for (let i = 0; i < s.length; i += 2) p.push([s[i]!, s[i + 1]!]);
	return { id: e[0], ad: v[0], p };
}
/** SVG yolu, uzun kenar 1000. Köşeler r kadar yuvarlanır. İnce uzun pist yatırılır, yoksa kartta çizgi gibi kalır. */
export function pistYolu(p: [number, number][], r = 16): { d: string; w: number; h: number } {
	const uc = (l: [number, number][]): [number, number] => [Math.max(...l.map((q) => q[0])), Math.max(...l.map((q) => q[1]))];
	let [w, h] = uc(p), l = p;
	if (w < h * 0.5) { l = p.map(([x, y]) => [y, w - x]); [w, h] = [h, w]; }
	const n = l.length, git = (a: [number, number], b: [number, number]): string => { const u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = Math.min(0.5, r / u); return `${Math.round(a[0] + (b[0] - a[0]) * k)} ${Math.round(a[1] + (b[1] - a[1]) * k)}`; };
	return { d: l.map((c, i) => `${i ? 'L' : 'M'}${git(c, l[(i + n - 1) % n]!)}Q${c.join(' ')} ${git(c, l[(i + 1) % n]!)}`).join('') + 'Z', w, h };
}
