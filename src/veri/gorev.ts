/*
 * Görev satırı: Tasks (emoji ve Dataview biçimi), Kanban, Reminder ve Day Planner yazımları. Obsidian'a bağlı değildir.
 * Tarih 'YYYY-MM-DD' metnidir, takvim günüdür: saat dilimiyle kaymasın diye hiçbir yerde Date'e çevrilip geri yazılmaz.
 */
import { bul, gez } from './gunluk.ts';
import { jsonOku } from './json.ts';

/** suren: [/] gibi başlanmış, açık sayılır. degil: görev olmayan işaret. */
export type Durum = 'acik' | 'suren' | 'bitti' | 'iptal' | 'degil';
/** Tasks kuruluysa onun ayarı, değilse VARSAYILAN. serbest: tanınmayan işaret, satırın tarihi varsa açık görevdir (Tasks öyle sayar). */
export interface GorevKurali { suzgec: string; durum: Record<string, Durum>; serbest: boolean }
export const VARSAYILAN: GorevKurali = { suzgec: '', durum: { ' ': 'acik', x: 'bitti', X: 'bitti', '/': 'suren', '-': 'iptal' }, serbest: false };
/** Kanban panosunun tetikleri ve tarih okuyucusu. */
export interface Pano { gun: RegExp; saat: RegExp; gunCoz(s: string): string; saatCoz(s: string): string }
type Tarihli = 'son' | 'plan' | 'hatir' | 'bas';
export interface Cozum {
	isaret: string; durum: Durum; metin: string;
	/** Metin yalnız bir bağlantıysa bağlanan not, yazıldığı gibi ("Klasör/Ad"). */
	bag: string;
	/** 🏁 delete: bitince satır silinir. */
	sil: boolean;
	saat: string; bitis: string;
	/** son: bitmesi gereken gün, plan: planlanan, bas: başlangıç, hatir: hatırlatma, eklendi: satırın yazıldığı gün. */
	son: string; plan: string; bas: string; hatir: string; eklendi: string; bitti: string; iptal: string;
	/** Yineleme hangi yazımla verilmiş; yoksa ''. */
	tekrar: '' | 'emoji' | 'dataview' | 'reminder';
	/** 3 en yüksek, 2 yüksek, 1 orta, 0 yok, -1 düşük, -2 en düşük */
	oncelik: number; bicim: '' | 'tasks' | 'dataview' | 'kanban' | 'reminder' | 'planner';
	saatler: Partial<Record<Tarihli, string>>;
}
/** Görevin göründüğü bir gün. son: o gün son gündür ve görevin başka tarihi de vardır. */
export interface IsGunu { g: string; s: string; b: string; son: boolean }

const iki = (n: number): string => String(n).padStart(2, '0');
/** Var olmayan gün (31 Şubat) '' olur. */
export function gunMu(s: string): string {
	const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s), a = Number(m?.[2]), g = Number(m?.[3]);
	return m && a >= 1 && a <= 12 && g >= 1 && g <= new Date(Date.UTC(Number(m[1]), a, 0)).getUTCDate() ? s : '';
}
/** "9:05", "9.30", "2:30 pm" → "HH:mm"; saat değilse ''. 24:00 yalnız bitiştir. */
export function saatMi(s: string, bitis = false): string {
	const m = /^(\d{1,2})[:.](\d{2})(?::\d{2})?(?:\s?([ap])m)?$/i.exec(s.trim());
	if (!m) return '';
	const h = m[3] ? (Number(m[1]) % 12) + (/p/i.test(m[3]) ? 12 : 0) : Number(m[1]), d = Number(m[2]);
	return d < 60 && (h < 24 || (bitis && h === 24 && !d)) && !(m[3] && Number(m[1]) > 12) ? `${iki(h)}:${iki(d)}` : '';
}
/** "Klasör/2027-02-03.md" → "2027-02-03" */
const adi = (yol: string): string => (yol.split('/').pop() ?? '').replace(/\.md$/i, '').trim();
const kacir = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** gunTetik ve saatTetik panonun ayarından gelir; varsayılanları @ ve @@. */
export function panoKur(gunTetik: string, saatTetik: string, gunCoz: Pano['gunCoz'], saatCoz: Pano['saatCoz']): Pano {
	return { gun: new RegExp(`(^|\\s)${kacir(gunTetik)}(?:\\{([^}]+)\\}|\\[\\[([^\\]|]+)(?:\\|[^\\]]*)?\\]\\]|\\[([^\\]]+)\\]\\([^)]+\\))`, 'gu'), saat: new RegExp(`(^|\\s)${kacir(saatTetik)}\\{([^}]+)\\}`, 'gu'), gunCoz, saatCoz };
}
const PANO = panoKur('@', '@@', (s) => gunMu(s.trim()) || gunMu(adi(s)), (s) => saatMi(s));
/** Panonun kendi ayarı, notun sonundaki "%% kanban:settings" bölümünde JSON olarak durur. */
export function panoAyari(metin: string): Record<string, unknown> {
	const i = metin.lastIndexOf('%% kanban:settings'), m = i < 0 ? null : /```[^\n]*\n([\s\S]*?)```/.exec(metin.slice(i)), j = m && jsonOku(m[1]!);
	return j && typeof j === 'object' && !Array.isArray(j) ? (j as Record<string, unknown>) : {};
}

const SATIR = /^([\s>]*(?:[-*+]|\d+[.)])\s+\[)(.)\]\s+(\S.*?)\s*$/u, KUTU = /^([\s>]*(?:[-*+]|\d+[.)])\s+\[).(\])/u;
const SA = '\\d{1,2}:\\d{2}(?:\\s?[ap]m\\b)?';
const TARIH = new RegExp(`(📅|📆|🗓|⏳|⌛|🛫|➕|✅|❌|⏰)\\uFE0F?\\s*(\\d{4}-\\d{2}-\\d{2})(?!\\d)(?:[T ]+(${SA})(?!\\d))?`, 'giu');
const HATIR = new RegExp(`\\(\\s*(?:@\\[\\[([^\\]|]+)(?:\\|[^\\]]*)?\\]\\]|\\[\\[@([^\\]|]+)\\]\\]|@(\\d{4}-\\d{2}-\\d{2}))(?:[T ]+(${SA}))?\\s*(🔁[^)]*)?\\)`, 'iu');
const ALAN = /[[(]\s*(due|scheduled|start|reminder|created|completion|cancelled|priority|repeat|id|dependsOn|onCompletion|startTime|endTime|allDay)\s*::\s*((?:\[\[[^\]]*\]\]|[^\])])*)[\])]/giu;
const YINELE = /🔁\uFE0F?\s*(every\b[a-z0-9, !]*)/iu, SONRASI = /^(?:$|[#^[(\uE000]|📅|📆|🗓|⏳|⌛|🛫|➕|✅|❌|⏰|🔺|⏫|🔼|🔽|⏬|🆔|⛔|🏁)/u;
/** Tasks kimlik, bağımlılık, bitiş eylemi ve önceliği yalnız satırın sonunda okur; yazının ortasındaki emoji yazıdır. */
const KUYRUK = /(?:(🔺|⏫|🔼|🔽|⏬)\uFE0F?|(?:🆔\uFE0F?\s*[\w-]+|⛔\uFE0F?\s*[\w-]+(?:\s*,\s*[\w-]+)*)|🏁\uFE0F?\s*(keep|delete))(?=(?:\s+#\S+)*\s*$)/iu;
const ONCELIK: Record<string, number> = { '🔺': 3, '⏫': 2, '🔼': 1, '🔽': -1, '⏬': -2, highest: 3, high: 2, medium: 1, low: -1, lowest: -2 };
const TUR: Record<string, 'son' | 'plan' | 'bas' | 'hatir' | 'eklendi' | 'bitti' | 'iptal'> = { '📅': 'son', '📆': 'son', '🗓': 'son', '⏳': 'plan', '⌛': 'plan', '🛫': 'bas', '➕': 'eklendi', '✅': 'bitti', '❌': 'iptal', '⏰': 'hatir', due: 'son', scheduled: 'plan', start: 'bas', reminder: 'hatir', created: 'eklendi', completion: 'bitti', cancelled: 'iptal' };
const ZAMAN = /^((?:#\S+\s+)*)(\d{1,2})([:.])(\d{2})(\s?[ap]m\b)?(?:\s*[-–—]\s*(\d{1,2}[:.]\d{2}(?:\s?[ap]m\b)?))?(?:\s+|$)/i;
/** Noktalı aralığın arkasından gelince onun saat değil miktar olduğunu söyleyen birimler. */
const MIKTAR = /^(?:[₺$€£¥%°]|(?:TL|TRY|USD|EUR|GBP|lira|kuruş|dolar|euro|sterlin|[kmµ]?g|gr|gram|kilo|ton|[dcmk]?m[²³23]?|metre|[dcm]?l|lt|litre|inç|bin|milyon|milyar|puan|adet|kat|saat|dakika|dk|sn|gün|hafta|yıl|arası|arasında|hours?|minutes?|mins?|days?|weeks?|years?|dollars?|euros?|pounds?|points?)(?:l[ıiuü]k)?(?![\p{L}\p{N}]))/iu, AY = /^\d{1,2}\.(?:0[1-9]|1[0-2])$/;
/** "3.50-4.20 TL" fiyattır, "12.05-14.05 izin" gün aralığı da olabilir. Saat olduğu kesin değilse yazı olduğu gibi kalır. */
const saatliMi = (bas: string, son: string, kalan: string): boolean => !MIKTAR.test(kalan) && !(AY.test(bas) && AY.test(son));
/** Bağlantı adıyla ya da takma adıyla, vurgu işaretleri olmadan. Vurgu yalnız sözcük kenarında aranır: 2**3, a__b, __init__.py ve adresler bozulmaz. */
const sade = (t: string): string => t.replace(/!?\[\[([^\]|#^]*)(?:[#^]+([^\]|]*))?(?:\|([^\]]*))?\]\]/g, (_, y: string, b?: string, a?: string) => a?.trim() || adi(y) || (b ?? '')).replace(/!?\[([^\]]*)\]\((?:[^()\s]|\([^()\s]*\))*(?:\s"[^"]*")?\)/g, '$1').replace(/(\w+:\/\/\S+)|(^|[\s([{"'“‘«,;:!?–—-])(\*\*|__|==|~~)(\S(?:.*?\S)?)\3(?![\p{L}\p{N}_/]|[.:-][\p{L}\p{N}])/gu, (x: string, adres?: string, once?: string, _i?: string, ic?: string) => (adres ? x : once! + ic!));

/** Onay kutusu olmayan satır: null. Tarihi bozuk olan işaret metinde kalır ki yanlış yazıldığı görülsün. */
export function gorevCoz(ham: string, k: GorevKurali = VARSAYILAN, pano?: Pano): Cozum | null {
	const m = SATIR.exec(ham);
	if (!m) return null;
	const govde = m[3]!, kod: string[] = [], c: Cozum = { isaret: m[2]!, durum: 'degil', metin: '', bag: '', sil: false, saat: '', bitis: '', son: '', plan: '', bas: '', hatir: '', eklendi: '', bitti: '', iptal: '', tekrar: '', oncelik: 0, bicim: '', saatler: {} };
	const koy = (x: string, tur: (typeof TUR)[string], gun: string, saat: string | undefined, bicim: Cozum['bicim']): string => {
		if (!gun) return x;
		c[tur] ||= gun; c.bicim ||= bicim;
		const s = saat ? saatMi(saat) : '';
		if (s && (tur === 'son' || tur === 'plan' || tur === 'hatir' || tur === 'bas')) c.saatler[tur] ??= s;
		return ' ';
	};
	/* satır içi koddaki işaret tarih değildir: kod bir kenara alınır, sonda yerine döner */
	let t = govde.replace(/`[^`]+`/g, (x) => { kod.push(x.slice(1, -1)); return `\uE000${kod.length - 1}\uE001`; }).replace(/%%.*?%%|<!--.*?-->/g, ' ').replace(/\s\^[a-z0-9-]+$/i, '');
	t = t.replace(HATIR, (x: string, a?: string, b?: string, g?: string, s?: string, y?: string) => { const d = gunMu(g ?? adi(a ?? b ?? '')); if (d && y && /🔁\uFE0F?\s*\S/u.test(y)) c.tekrar = 'reminder'; return koy(x, 'hatir', d, s, 'reminder'); });
	t = t.replace(ALAN, (x: string, a: string, d: string) => {
		const ad = a.toLowerCase(), v = d.trim(), tur = TUR[ad];
		if (tur) { const y = /^(\d{4}-\d{2}-\d{2})(?:[T ]+(.+))?$/.exec(v.replace(/^\[\[|\]\]$/g, '')); return koy(x, tur, gunMu(y?.[1] ?? ''), y?.[2], 'dataview'); }
		if (ad === 'priority') c.oncelik = ONCELIK[v.toLowerCase()] ?? 0;
		else if (ad === 'repeat') { if (v) c.tekrar ||= 'dataview'; }
		else if (ad === 'oncompletion') c.sil = /^delete$/i.test(v);
		else if (ad === 'starttime') c.saat ||= saatMi(v);
		else if (ad === 'endtime') c.bitis ||= saatMi(v, true);
		c.bicim ||= 'dataview';
		return ' ';
	});
	t = t.replace(YINELE, (x: string, _k: string, i: number, hepsi: string) => { c.tekrar ||= 'emoji'; return SONRASI.test(hepsi.slice(i + x.length).trimStart()) ? ' ' : x.replace(/^🔁\uFE0F?\s*/u, ''); });
	t = t.replace(TARIH, (x: string, e: string, g: string, s?: string) => koy(x, TUR[e]!, gunMu(g), s, 'tasks'));
	for (const p of pano ? [pano, PANO] : [PANO]) {
		t = t.replace(p.saat, (x: string, _b: string, s: string) => { const y = p.saatCoz(s); if (!y) return x; c.saat ||= y; return ' '; });
		t = t.replace(p.gun, (x: string, _b: string, a?: string, b?: string, d?: string) => koy(x, c.son ? 'plan' : 'son', p.gunCoz((a ?? b ?? d)!), undefined, 'kanban'));
	}
	for (let u: RegExpExecArray | null; (u = KUYRUK.exec(t)); t = `${t.slice(0, u.index)} ${t.slice(u.index + u[0].length)}`) {
		if (u[1]) c.oncelik ||= ONCELIK[u[1]]!; else if (u[2]) c.sil ||= /delete/i.test(u[2]);
		/* Tasks kapalıysa ve satırda başka görev işareti yoksa "🆔 yenile" bir kimlik değil, yazıdır */
		else if (!k.serbest && !c.bicim && !c.tekrar && !c.oncelik && !c.sil) break;
	}
	if (k.suzgec) t = t.replace(new RegExp(`(^|\\s)${kacir(k.suzgec)}(?=\\s|$)`, 'gu'), '$1');
	t = t.replace(/\s+/g, ' ').trim();
	c.bag = /^\[\[([^\]|#^]+)(?:\|[^\]]*)?\]\]$/.exec(t)?.[1]?.trim() ?? '';
	t = sade(t).replace(/\uE000(\d+)\uE001/g, (_, i: string) => kod[Number(i)] ?? '').replace(/\s+/g, ' ').trim();
	const z = ZAMAN.exec(t);
	if (z) {
		const s = saatMi(z[2]! + ':' + z[4]! + (z[5] ?? '')), b = z[6] ? saatMi(z[6], true) : '', kalan = (z[1]! + t.slice(z[0].length)).trim();
		/* "3.50 TL" saat değildir: noktalı yazım yalnız aralıkta ve kesinse saat sayılır */
		if (s && kalan && (z[6] ? b && (z[3] === ':' || z[6].includes(':') || saatliMi(`${z[2]!}.${z[4]!}`, z[6], t.slice(z[0].length))) : z[3] === ':')) { c.saat = s; c.bitis = b; c.bicim ||= 'planner'; t = kalan; }
	}
	c.metin = t || govde;
	c.durum = k.durum[c.isaret] ?? (k.serbest && (c.son || c.plan || c.bas || c.hatir) ? 'acik' : 'degil');
	return c;
}
export const acikMi = (c: { durum: Durum }): boolean => c.durum === 'acik' || c.durum === 'suren';

/** Planlanan, hatırlatılan ve son gün; aynı güne denk gelenler tek satırdır. Başlangıç günü yalnız başka tarih yoksa. */
export function gunleri(c: Cozum): IsGunu[] {
	const o: IsGunu[] = [], tur: Tarihli[] = (['plan', 'hatir', 'son'] as const).filter((x) => c[x]);
	if (!tur.length && c.bas) tur.push('bas');
	tur.forEach((x, i) => {
		const g = c[x], s = c.saatler[x] ?? (i ? '' : c.saat), b = s && s === c.saat ? c.bitis : '', v = o.find((y) => y.g === g), son = x === 'son' && [c.plan, c.hatir, c.bas].some((y) => y && y !== g);
		if (v) { if (!v.s) { v.s = s; v.b = b; } v.son ||= son; } else o.push({ g, s, b, son });
	});
	return o;
}

/** Notun görev olabilecek satırları. no: Obsidian'ın önbelleğindeki satır numaraları (kod bloğu ve özellikler orada yoktur); verilmezse not burada gezilir.
 *  pano: Kanban panosu; "***" çizgisinden sonraki arşiv başlığı okunmaz. */
export function satirlar(metin: string, no: readonly number[] | null, pano = false): { satir: number; ham: string }[] {
	const l = metin.split('\n'), ham = (i: number): string => (l[i] ?? '').replace(/\r$/, ''), o: { satir: number; ham: string }[] = [];
	let son = l.length;
	if (pano) for (let i = 0; i < l.length; i++) if (ham(i).trim() === '***') { let j = i + 1; while (j < l.length && !ham(j).trim()) j++; if (/^#{1,6}\s/.test(ham(j))) son = i; }
	for (const i of no ?? [...gez(metin)].filter((g) => g.duzey >= 0).map((g) => g.i)) if (i < son && SATIR.test(ham(i))) o.push({ satir: i, ham: ham(i) });
	return o;
}

/** Satırın işaretsiz ve tamamlanma günsüz hâli. */
const isaretsiz = (ham: string): string => duzIsaret(ham, false, '-').trimEnd();
/** Yalnız g satırını değiştirir; satır metniyle yeniden bulunur. f '' döndürürse satır silinir, iki satır döndürebilir, null döndürürse not değişmez.
 *  Yerindeki satır aynı görevse ve yalnız işareti değişmişse (iki kez dokunuldu, başka cihaz işaretledi) eş metinli başka satıra gidilmez. */
export function degistir(metin: string, g: { satir: number; ham: string }, f: (ham: string) => string | null): string | null {
	const l = metin.split('\n'), o = (l[g.satir] ?? '').replace(/\r$/, ''), i = o !== g.ham && isaretsiz(o) === isaretsiz(g.ham) ? -1 : bul(l, g.satir, g.ham), y = i < 0 ? null : f(g.ham);
	if (y === null) return null;
	const cr = l[i]!.endsWith('\r') ? '\r' : '';
	l.splice(i, 1, ...(y ? y.split('\n').map((s) => s.replace(/\r$/, '') + cr) : []));
	return l.join('\n');
}
/** Yalnız kutudaki işaret değişir. bitti verilirse (Tasks açık ama işlevi yok) tamamlanma günü onun yazacağı biçimde eklenir, geri alınınca silinir. */
export function duzIsaret(ham: string, ok: boolean, bitti = '', dataview = false): string {
	const y = ham.replace(KUTU, (_, a: string, b: string) => a + (ok ? 'x' : ' ') + b);
	if (!bitti) return y;
	if (!ok) return y.replace(/\s*(?:✅\uFE0F?\s*\d{4}-\d{2}-\d{2}|[[(]completion::[^\])]*[\])])/u, '');
	const k = /\s\^[a-z0-9-]+\s*$/i.exec(y), i = k ? k.index : y.length;
	return `${y.slice(0, i).trimEnd()} ${dataview ? `[completion:: ${bitti}]` : `✅ ${bitti}`}${y.slice(i)}`;
}
/** Tasks bu satırı görev sayar mı. İmden sonra düz boşluk ister (sekme olmaz); tanımadığı satıra ikinci bir kutu ekler. */
export const tasksGorur = (ham: string, k: GorevKurali): boolean => /^[\s>]*(?:[-*+]|\d+[.)]) +\[.\]/u.test(ham) && (!k.suzgec || ham.includes(k.suzgec));
/** Tasks eklentisinin kendi işaretlemesi. Ara durumu olan düzende ([ ] → [/] → [x]) istenen hâle gelene kadar sürer.
 *  null: bu yolla istenen hâle gelmedi, yineleme kayboluyor ya da yanıt görevin yazısını bozuyor; alınmaz. */
export function tasksIsaret(ham: string, ok: boolean, k: GorevKurali, cevir: (s: string) => unknown): string | null {
	const ilk = tasksGorur(ham, k) ? gorevCoz(ham, k) : null;
	let s = ham;
	for (let i = 0; ilk && i < 5; i++) {
		const y = cevir(s);
		if (typeof y !== 'string') return null;
		/* boş metin yalnız 🏁 delete taşıyan görevde satırı siler */
		if (!y) return ok && ilk.sil ? y : null;
		const c = y.split('\n').map((x) => gorevCoz(x, k));
		if (c.some((x) => x?.metin !== ilk.metin)) return null;
		if (ok ? c.some((x) => x!.durum === 'bitti') : acikMi(c[0]!)) return ok && ilk.tekrar && c.length < 2 ? null : y;
		/* biterken silinen yinelenen görevden yalnız sonraki satır kalır */
		if (ok && ilk.sil && ilk.tekrar && c.length < 2 && (['son', 'plan', 'bas'] as const).some((t) => c[0]![t] !== ilk[t])) return y;
		if (c.length > 1 || y === s) return null;
		s = y;
	}
	return null;
}
