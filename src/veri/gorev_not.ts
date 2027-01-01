/*
 * Kendisi görev ya da etkinlik olan notlar: TaskNotes ve Full Calendar. Yalnız notun özelliklerine (frontmatter) bakılır, not açılmaz.
 * Alan adları ve kurallar iki eklentinin kaynağından okundu. Obsidian'a bağlı değildir.
 */
import { type Durum, type IsGunu, gunMu, saatMi } from './gorev.ts';
import { alan, dizi, yaziya } from './json.ts';

type Ozellik = Record<string, unknown>;
/** gec: geçince geciken sayılacağı gün. olur: yinelenen etkinlik, verilen günde var mı; gunler o zaman boştur. */
export interface NotIsi { tur: 'not' | 'etkinlik'; metin: string; durum: Durum; gunler: IsGunu[]; olur?: (gun: string) => boolean; s: string; b: string; gec: string; oncelik: number; tekrar: boolean }

/** YAML tarihi metin gelir; eski sürümlerde Date, tırnaksız saat (10:00) 60 tabanlı sayı olabilir. */
const metne = (x: unknown): string => (x instanceof Date ? (Number.isNaN(x.getTime()) ? '' : x.toISOString().slice(0, 10)) : yaziya(x).trim());
const gun = (x: unknown): string => gunMu(metne(x).replace(/^\[\[|\]\]$/g, '').slice(0, 10));
const saat = (x: unknown, bitis = false): string => (typeof x === 'number' && x > 0 && x < 1440 ? `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}` : saatMi(metne(x), bitis));
const liste = (x: unknown): string[] => (Array.isArray(x) ? x.map(yaziya) : yaziya(x).split(/[,\s]+/)).map((s) => s.trim().replace(/^#/, '')).filter(Boolean);
const etiketli = (e: string[], a: string): boolean => e.some((x) => x.toLowerCase() === a.toLowerCase() || x.toLowerCase().startsWith(a.toLowerCase() + '/'));

/* ---- TaskNotes ---- */
const ALANLAR = { title: 'title', status: 'status', priority: 'priority', due: 'due', scheduled: 'scheduled', completedDate: 'completedDate', recurrence: 'recurrence', completeInstances: 'complete_instances', skippedInstances: 'skipped_instances', archiveTag: 'archived' };
export interface TnAyar { etiket: string; ozellik: string; deger: string; alanlar: typeof ALANLAR; bitti: string[]; acik: string; oncelik: [string, number][]; atla: string[] }
/** Eklentinin ayarı; eksik alan onun kendi varsayılanına döner. */
export function tnAyari(a: unknown): TnAyar {
	const s = (k: string, v: string): string => { const x = alan(a, k); return typeof x === 'string' && x.trim() ? x.trim() : v; };
	const d = dizi(alan(a, 'customStatuses')), bitti = d.filter((x) => alan(x, 'isCompleted') === true).map((x) => yaziya(alan(x, 'value'))).filter(Boolean), acik = d.filter((x) => alan(x, 'isCompleted') !== true).map((x) => yaziya(alan(x, 'value'))).filter(Boolean), ilk = s('defaultTaskStatus', 'open');
	const alanlar = { ...ALANLAR }, f = alan(a, 'fieldMapping'), atla = alan(a, 'excludedFolders');
	for (const k of Object.keys(alanlar) as (keyof typeof ALANLAR)[]) { const x = alan(f, k); if (typeof x === 'string' && x.trim()) alanlar[k] = x; }
	return {
		etiket: s('taskTag', 'task'), ozellik: alan(a, 'taskIdentificationMethod') === 'property' ? s('taskPropertyName', '?') : '', deger: s('taskPropertyValue', ''), alanlar,
		bitti: bitti.length ? bitti : ['done'], acik: bitti.includes(ilk) ? acik[0] ?? 'open' : ilk,
		oncelik: dizi(alan(a, 'customPriorities')).map((x): [string, number] => [yaziya(alan(x, 'value')), Number(alan(x, 'weight')) || 0]),
		atla: (Array.isArray(atla) ? atla.map(yaziya) : yaziya(atla).split(',')).map((x) => x.trim().replace(/^\/+|\/+$/g, '')).filter(Boolean),
	};
}
/** Durum özelliği onay kutusuysa değer true/false olur. */
const ayni = (x: unknown, d: string): boolean => (typeof x === 'boolean' ? String(x) === d.toLowerCase() : yaziya(x) === d);
export function taskNotes(f: Ozellik, ad: string, a: TnAyar): NotIsi | null {
	const k = a.alanlar, e = liste(f.tags), v = f[a.ozellik];
	if (a.ozellik ? !(a.ozellik in f) || (a.deger !== '' && !(Array.isArray(v) ? v : [v]).some((x) => ayni(x, a.deger))) : !etiketli(e, a.etiket)) return null;
	if (etiketli(e, k.archiveTag) || f[k.archiveTag] === true) return null;
	const plan = gun(f[k.scheduled]), son = gun(f[k.due]), tekrar = yaziya(f[k.recurrence]).trim() !== '';
	/* yinelenen görevin son günü her turda değişmez, yalnız planlanan günü gösterilir */
	const g = tekrar ? plan || son : '', t = (x: unknown): string => saatMi(/^\d{4}-\d{2}-\d{2}[T ](\d{1,2}:\d{2})/.exec(metne(x))?.[1] ?? '');
	if (!plan && !son) return null;
	if (g && dizi(f[k.skippedInstances]).some((x) => gun(x) === g)) return null;
	const bitti = a.bitti.some((d) => ayni(f[k.status], d)) || (g !== '' && dizi(f[k.completeInstances]).some((x) => gun(x) === g));
	const gunler: IsGunu[] = [];
	if (plan) gunler.push({ g: plan, s: t(f[k.scheduled]), b: '', son: false });
	if (son && son !== plan && !(tekrar && plan)) gunler.push({ g: son, s: t(f[k.due]), b: '', son: plan !== '' });
	const o = yaziya(f[k.priority]), w = a.oncelik.find((x) => x[0] === o)?.[1], oncelik = /^(highest|urgent|critical)$/i.test(o) ? 3 : /^high$/i.test(o) || (w !== undefined && a.oncelik.length > 2 && w >= Math.max(...a.oncelik.map((x) => x[1]))) ? 2 : 0;
	return { tur: 'not', metin: metne(f[k.title]) || ad, durum: bitti ? 'bitti' : 'acik', gunler, s: '', b: '', gec: g || son || plan, oncelik, tekrar };
}
/** İşaretlemenin değiştirdiği iki özellik: durum ve tamamlanma günü. Yoksa undefined. */
export type TnIz = [durum: unknown, gun: unknown];
export const tnIz = (f: Ozellik, a: TnAyar): TnIz => [f[a.alanlar.status], f[a.alanlar.completedDate]];
/** Özellikleri yerinde değiştirir. Eklentinin kendisi gibi: ilk "tamamlandı" durumu ve tamamlanma günü; geri alınca gün silinir. geri: bu oturumda değiştirilmeden önceki hâli, istenen duruma uyuyorsa o konur.
 *  false: not artık görev değil ya da yineleniyor, yazılmadı. */
export function tnIsaretle(f: Ozellik, a: TnAyar, ok: boolean, bugun: string, geri?: TnIz): boolean {
	const k = a.alanlar, v = taskNotes(f, '', a), d = ok ? a.bitti[0]! : a.acik;
	if (!v || v.tekrar) return false;
	if (geri) {
		[k.status, k.completedDate].forEach((x, i) => { if (geri[i] === undefined) delete f[x]; else f[x] = geri[i]; });
		if ((taskNotes(f, '', a)?.durum === 'bitti') === ok) return true;
	}
	f[k.status] = /^(true|false)$/i.test(d) ? d.toLowerCase() === 'true' : d;
	if (ok) f[k.completedDate] = bugun; else delete f[k.completedDate];
	return true;
}

/* ---- Full Calendar ---- */
/** Etkinlik notlarının klasörleri. Eklenti yalnız bunlara bakar; yoksa etkinlik notu da yoktur. */
export const fcKlasorleri = (a: unknown): string[] => dizi(alan(a, 'calendarSources')).filter((x) => alan(x, 'type') === 'local').map((x) => yaziya(alan(x, 'directory')).trim().replace(/^\/+|\/+$/g, '')).filter(Boolean);
const gunNo = (s: string): number => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5), hafta = (n: number): number => (((n + 4) % 7) + 7) % 7;
const yaz = (n: number): string => new Date(n * 864e5).toISOString().slice(0, 10), HG = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
/** RRULE'un sık kullanılan bölümü: FREQ, INTERVAL, BYDAY, BYMONTHDAY, BYMONTH, COUNT, UNTIL. Başka kural varsa null: yalnız başlangıç günü gösterilir. */
export function kuralGunleri(bas: string, kural: string): ((gun: string) => boolean) | null {
	const r = Object.fromEntries((/(?:^|\n)RRULE:([^\n]+)/i.exec(kural)?.[1] ?? kural).trim().toUpperCase().split(';').filter(Boolean).map((x) => x.split('=') as [string, string])), F = r.FREQ;
	if (!['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(F ?? '') || Object.keys(r).some((k) => !['FREQ', 'INTERVAL', 'BYDAY', 'BYMONTHDAY', 'BYMONTH', 'COUNT', 'UNTIL', 'WKST'].includes(k))) return null;
	const ara = Math.max(1, Number(r.INTERVAL) || 1), b = gunNo(bas), B = new Date(b * 864e5), hg = (r.BYDAY ?? '').split(',').filter(Boolean).map((x) => /^([+-]?\d+)?([A-Z]{2})$/.exec(x)), ag = (r.BYMONTHDAY ?? '').split(',').filter(Boolean).map(Number), ay = (r.BYMONTH ?? '').split(',').filter(Boolean).map(Number), kac = Number(r.COUNT) || 0;
	if (hg.some((x) => !x || !HG.includes(x[2]!)) || (F === 'YEARLY' && hg.length && !ay.length)) return null;
	const u = /^(\d{4})(\d{2})(\d{2})/.exec(r.UNTIL ?? ''), son = u ? gunNo(`${u[1]}-${u[2]}-${u[3]}`) : Infinity, WK = Math.max(0, HG.indexOf(r.WKST ?? 'MO')), hb = (n: number): number => n - ((hafta(n) - WK + 7) % 7);
	const uyar = (n: number): boolean => {
		const d = new Date(n * 864e5), g = d.getUTCDate(), toplam = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(), gunu = hg.some((x) => HG[hafta(n)] === x![2] && (!x![1] || F === 'DAILY' || F === 'WEEKLY' || (Number(x![1]) > 0 ? Math.ceil(g / 7) === Number(x![1]) : Math.ceil((toplam - g + 1) / 7) === -Number(x![1]))));
		if (ay.length && !ay.includes(d.getUTCMonth() + 1)) return false;
		if (ag.length && !ag.some((x) => x === g || x === g - toplam - 1)) return false;
		if (hg.length && !gunu) return false;
		if (F === 'DAILY') return (n - b) % ara === 0;
		if (F === 'WEEKLY') return ((hb(n) - hb(b)) / 7) % ara === 0 && (hg.length > 0 || hafta(n) === hafta(b));
		const yilFark = d.getUTCFullYear() - B.getUTCFullYear(), ayri = hg.length > 0 || ag.length > 0 || g === B.getUTCDate();
		return F === 'MONTHLY' ? (yilFark * 12 + d.getUTCMonth() - B.getUTCMonth()) % ara === 0 && ayri : yilFark % ara === 0 && ayri && (ay.length > 0 || d.getUTCMonth() === B.getUTCMonth());
	};
	/* COUNT ilk günden saymayı gerektirir: son gün bir kez bulunur */
	let sinir = son;
	if (kac) { let n = b, k = 0; for (; k < kac && n < b + 36600 && n <= son; n++) if (uyar(n)) k++; sinir = Math.min(son, n - 1); }
	return (g) => { const n = gunNo(g); return n >= b && n <= sinir && uyar(n); };
}
export function fullCalendar(f: Ozellik, ad: string): NotIsi | null {
	const tur = yaziya(f.type) || 'single', tam = f.allDay === true || f.allDay === 'true', s = tam ? '' : saat(f.startTime), b = tam || !s ? '' : saat(f.endTime, true);
	const o: NotIsi = { tur: 'etkinlik', metin: metne(f.title) || ad, durum: gun(f.completed) ? 'bitti' : 'acik', gunler: [], s, b, gec: '', oncelik: 0, tekrar: false };
	if (tur === 'single') {
		const g = gun(f.date), e = gun(f.endDate);
		if (!g) return null;
		/* tam günlük etkinlikte endDate bitişten sonraki gündür (eklenti FullCalendar'ın bitişini yazar), saatlide son gündür */
		const n = gunNo(g), m = Math.min(n + 366, Math.max(n, e ? gunNo(e) - (tam ? 1 : 0) : n));
		for (let i = n; i <= m; i++) o.gunler.push({ g: yaz(i), s: i === n ? s : '', b: i === m ? b : '', son: false });
		return o;
	}
	if (tur === 'recurring') {
		/* U pazar, R perşembe. endRecur son günden sonraki gündür */
		const d = liste(f.daysOfWeek).map((x) => 'UMTWRFS'.indexOf(x.toUpperCase())), ilk = gun(f.startRecur), son = gun(f.endRecur);
		return d.some((x) => x >= 0) ? { ...o, olur: (g) => d.includes(hafta(gunNo(g))) && (!ilk || g >= ilk) && (!son || g < son) } : null;
	}
	const ilk = tur === 'rrule' ? gun(f.startDate) : '', k = ilk ? kuralGunleri(ilk, yaziya(f.rrule)) : null, atla = dizi(f.skipDates).map(gun);
	if (!ilk) return null;
	return k ? { ...o, olur: (g) => k(g) && !atla.includes(g) } : { ...o, gunler: [{ g: ilk, s, b, son: false }] };
}
