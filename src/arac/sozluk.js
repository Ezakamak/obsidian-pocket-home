import { _t, ingilizce } from '../dil.ts';
import { ingKucuk, ingYazim } from '../veri/ingilizce.ts';
import { sozlukAdaylari } from '../veri/sozluk.ts';
/* Sözlük: basılı sözlük maddesi gibi. Sayfalar yığındır: maddeden maddeye, Türkçeden İngilizceye gidilir, üstteki ok bir önceki sözcüğe döner.
 * Türkçe madde TDK'den gelir. İngilizcenin Türkçe karşılıkları eklentinin içindeki listedendir ve hemen çıkar (N.kelimeler), tanımı FreeDictionaryAPI.com'dandır.
 * Kalıcı: D.szs = [[madde, ilk anlamı]…], İngilizcede [madde, karşılığı, 'en', tür]; her dilde en çok 12. D.szd = son seçilen dil.
 * Maddelerin kendisi cihaz önbelleğindedir (hizmet.ts sozluk/son, sozluk/en). */
const OK = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.500 6l6 6-6 6"/></svg>', ASAGI = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>';
/* karta ekle: tekrar kartı simgesi, içinde artı */
const EKLE = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.500" y="7" width="13" height="13" rx="2.500"/><path d="M10 10.500v6M7 13.500h6M7.500 7V5.500a2 2 0 012-2H18a2.500 2.500 0 012.500 2.500v8.500a2 2 0 01-2 2h-2"/></svg>';
const ROMA = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const ILK = { anlam: 5, birlesik: 10, deyim: 5, es: 8 };
export function sozluk({ x, D, V, A, F, val, after, addCard }) {
	const { c, $, $$, esc, I, N, paint, toast, calm } = x, ci = () => $('.ci', c), dizi = (v) => (Array.isArray(v) ? v : []);
	D.sz = '';
	const gecmis = () => dizi(D.szs).filter((q) => Array.isArray(q) && typeof q[0] === 'string' && q[0]);
	/* s: { k: aranan, d: 'tr' | 'en', r: 'bekle' | 'hata' | 'yok' | Madde[], no: eş yazımlı sırası, ac: açılmış bölümler, y: kaydırma yeri, yakin }
	 * İngilizcede r: … | 'tr' (Türkçe sözcük, istek gitmez) | Ingilizce; ayrıca ad: basılan yazılış, b: Türkçe karşılıkları, t: Türkçe sözcükse İngilizcesi, kok: temel hâli */
	let yigin = [], gir = null, karttan = null, hepsi = 0;
	const son = () => yigin.at(-1), eklenen = new Set(), yonu = (q) => (q[2] === 'en' ? 'en' : 'tr');
	const dil = () => son()?.d ?? (D.szd === 'en' || D.szd === 'tr' ? D.szd : gecmis().length ? yonu(gecmis()[0]) : ingilizce() ? 'en' : 'tr');
	/* İngilizcenin edatı addan önce gelir: preposition, postposition değil */
	const SINIF = (s, d) => ({ isim: _t('isim'), sıfat: _t('sıfat'), zarf: _t('zarf'), fiil: _t('fiil'), zamir: _t('zamir'), edat: d === 'en' ? _t('edat|İngilizce') : _t('edat'), bağlaç: _t('bağlaç'), ünlem: _t('ünlem'), sayı: _t('sayı'), 'özel ad': _t('özel ad'), 'kalıp söz': _t('kalıp söz'), kısaltma: _t('kısaltma') })[s] ?? esc(s);
	const kisa = (m) => { const t = m.anlamlar[0]?.a ?? ''; return t.length > 110 ? t.slice(0, 108).replace(/\s+\S*$/, '') + '…' : t; };
	const yaz = () => N.aracVeri(D);
	const ani = (e) => { const g = [e, ...gecmis().filter((q) => q[0] !== e[0] || yonu(q) !== yonu(e))], n = { tr: 0, en: 0 }; D.szs = g.filter((q) => ++n[yonu(q)] <= 12); yaz(); };
	const sayfa = (k, d) => ({ k, d, y: 0, no: 0, ac: {} });
	/** Yanıt geldi: yalnız o sayfa hâlâ açıksa çizilir. Kutuya yeni sözcük yazılıyorsa yazma bitince, yoksa klavye kapanır. */
	const ciz = (s, sec) => {
		if (s !== son() || x.S.tool !== 'sozluk') return;
		const o = c.ownerDocument.activeElement;
		if (c.contains(o) && o.tagName === 'INPUT') return x.ciz();
		gir = { t: performance.now(), yon: 0, sec }; paint();
	};
	const SAG = '.sozluk-sag>*,.sozluk-bi,.sozluk-es,.sozluk-ic';
	/* paketteki liste ilk aramada açılır; açılınca sayfadaki eksik satır yerine gelir */
	const liste = (s) => { const L = N.kelimelerVar(); if (!L) void N.kelimeler().then((l) => { if (l) ciz(s, '.sozluk-ic,.sozluk-gn'); }); return L; };

	/* ---- gezinme ---- */
	const goster = (s, yon) => { D.sz = s?.k ?? ''; gir = { t: performance.now(), yon }; paint(); const e = ci(); if (e) e.scrollTop = s?.y ?? 0; };
	const geldi = (s, r) => {
		s.r = r === 'hata' ? r : r || 'yok'; s.no = 0;
		if (Array.isArray(s.r)) { const m = s.r[0]; ani([m.m, kisa(m)]); }
		/* İngilizce bir sözcükse yakın biçimleri TDK'ye sorulmaz, İngilizce maddesi önerilir */
		else if (s.r === 'yok') void N.kelimeler().then((L) => { if (L && ingVar(L, s.k)) { s.yakin = []; ciz(s, '.sozluk-yk>*'); } else void N.sozlukYakin(s.k).then((l) => { s.yakin = l; ciz(s, '.sozluk-yk>*'); }); });
	};
	const sor = async (s) => { s.r = 'bekle'; const r = await N.sozluk(s.k); geldi(s, r); ciz(s, SAG); };
	const turkceAc = (s) => { const v = N.sozlukVar(s.k); liste(s); if (v) geldi(s, v); else void sor(s); };

	/* ---- İngilizce ---- */
	const ingVar = (L, k) => L.ingilizce(k).length || L.kok(k).length;
	const ilkler = (b, n) => b.flatMap((q) => q.kume).slice(0, 1).flatMap((q) => q.l).slice(0, n).join(', ');
	/** Listede olmayan, yalnız kaynağın bildiği sözcük de geçmişe girer. */
	const kaynakAni = ({ r }) => { if (typeof r === 'object') { const b = r.bolum[0]; ani([r.m, b?.anlamlar[0].a ?? [...r.kok, ...r.yazim][0], 'en', b?.tur ?? '']); } };
	/** Listeden hemen çıkanlar. */
	const esle = (s, L) => {
		const k = ingKucuk(s.k);
		/* iki dilde aynı olan (blog) ikinci kez yazılmaz */
		s.b = L?.ingilizce(s.k) ?? []; s.t = (L?.turkce(s.k) ?? []).filter((b) => !s.b.length || b.kume.some((q) => q.l.some((w) => ingKucuk(w) !== k))); s.kok = L?.kok(s.k) ?? [];
		s.ad = (s.b[0] ?? s.t[0])?.k ?? (s.kok.length ? k : s.k);
		if (s.r === 'bekle' || s.ad !== s.k) s.r = N.ingilizceVar(s.ad) ?? 'bekle';
		const b = s.b.length ? s.b : s.t;
		if (b.length) ani([s.ad, ilkler(b, 3), 'en', b[0].kume[0]?.tur ?? '']); else if (s.kok.length) ani([s.ad, s.kok.join(', '), 'en']); else kaynakAni(s);
		if (s.t.length && !s.b.length && !s.kok.length && s.r === 'bekle') s.r = 'tr';
	};
	const ingSor = async (s) => {
		s.r = 'bekle';
		const r = await N.ingilizce(s.ad);
		s.r = r === 'hata' ? r : r ?? 'yok';
		if (!s.b.length && !s.t.length && !s.kok.length) kaynakAni(s);
		ciz(s, '.sozluk-se,.sozluk-tn>*,.sozluk-yk>*');
	};
	const ingAc = async (s) => {
		const L = N.kelimelerVar();
		s.r = N.ingilizceVar(s.k) ?? 'bekle'; s.yk = null; s.ad = s.k; s.b = []; s.t = []; s.kok = [];
		if (L) esle(s, L); else { esle(s, await N.kelimeler()); ciz(s, SAG); }
		if (s.r === 'bekle') void ingSor(s);
	};
	/** Bulunamayana yakın başlıklar; hepsi paketteki listeden. */
	const yakinlar = (k) => {
		const L = N.kelimelerVar(); if (!L) return [];
		const tr = [...new Map([...L.turkceYakin(k), ...sozlukAdaylari(k).flatMap((q) => L.turkce(q))].map((q) => [q.k, q])).values()].slice(0, 2).map((q) => [q.k, ilkler([q], 3), 'tr', 'en']), en = L.yakin(k).map((q) => [q.k, ilkler([q], 3), 'en', 'tr']);
		return (L.turkceYakin(k).length || /[çğıöşü]/i.test(k) ? [...tr, ...en] : [...en.slice(0, 5 - tr.length), ...tr]).slice(0, 5);
	};

	const git = (k, d = dil()) => {
		k = (d === 'en' ? ingYazim(k) : k.replace(/\s+/g, ' ').trim()).slice(0, 80);
		if (!k) return bas();
		const e = son(), s = e?.k === k && e.d === d ? e : sayfa(k, d);
		if (e && e !== s) e.y = ci()?.scrollTop ?? 0;
		if (e !== s) yigin = [...yigin.slice(-30), s];
		const o = c.ownerDocument.activeElement; if (c.contains(o)) o.blur?.();
		if (d === 'en') void ingAc(s); else turkceAc(s);
		goster(s, e === s ? 0 : 1);
	};
	const bas = () => { yigin = []; goster(null, -1); };

	/* ---- parçalar ---- */
	const ara = () => `<form data-form="sozluk" class="fr in sozluk-ara"><span><input data-fm="@sz" aria-label="${_t('Kelime')}" placeholder="${_t('Kelime ara')}" value="${esc(D.sz)}" maxlength="80" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search"><button type="button" data-t2="szt" aria-label="${_t('Aramayı temizle')}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8l8 8M16 8l-8 8"/></svg></button></span><button class="ib" aria-label="${_t('Ara')}">${I('ara')}</button></form><div class="seg sozluk-dl" role="tablist" aria-label="${_t('Sözlüğün dili')}">${[['tr', _t('Türkçe')], ['en', _t('İngilizce')]].map(([k, l]) => `<button role="tab" data-t2="szl" data-a2="${k}" aria-selected="${dil() === k}">${l}</button>`).join('')}</div>`;
	/* l: sözcüğün dili, al: altındaki yazının dili, t: sza açık sözlükte, szi İngilizcede, szk Türkçede arar */
	const satir = (k, alt, l = 'tr', al = l, t = 'sza') => `<button class="sozluk-r" data-t2="${t}" data-a2="${esc(k)}" lang="${l}"><span><b>${esc(k)}</b>${alt ? `<small lang="${al}">${esc(alt)}</small>` : ''}</span>${OK}</button>`;
	const kaynak = () => {
		const s = son(), wk = `<a href="${esc((typeof s?.r === 'object' && s.r.url) || 'https://en.wiktionary.org/')}">Wiktionary</a>`;
		return `<p class="cn-k">${dil() === 'en' ? `${_t('Türkçe karşılıklar eklentinin içinde: Wiktionary, DBnary, WikDict. Tanımlar: {0}, {1}. Hepsi CC BY-SA 4.0. Yazdığın kelime freedictionaryapi.com’a gider.', '<a href="https://freedictionaryapi.com/">FreeDictionaryAPI.com</a>', wk)}` : `${_t('Kaynak: TDK Güncel Türkçe Sözlük. Yazdığın kelime sozluk.gov.tr’ye gider.')}${s && Array.isArray(s.r) && ingilizcesi(s.r, s.r[s.no] ?? s.r[0]).length ? ` ${_t('İngilizcesi: Wiktionary, DBnary, WikDict (CC BY-SA 4.0).')}` : ''}`}</p>`;
	};
	const boy = (t) => { const n = Math.max(...t.split(' ').map((q) => q.length)), u = t.length; return n > 17 || u > 34 ? 's' : n > 12 || u > 20 ? 'm' : n > 8 ? 'l' : 'x'; };
	/* örnekte aranan sözcük öne çıkar: kökle başlayan her sözcük (kitap → kitabı, yazmak → yazdı) */
	const ornek = (t, m) => {
		const k = m.toLocaleLowerCase('tr').replace(/^(.{2,})m[ae]k$/, '$1'), y = { p: 'b', ç: 'c', t: 'd', k: 'ğ' }[k.at(-1)], l = y && k.length > 2 ? [k, k.slice(0, -1) + y] : [k];
		if (k.includes(' ')) return esc(t);
		return t.split(/([\p{L}’']+)/u).map((q, i) => (i % 2 && l.some((w) => q.toLocaleLowerCase('tr').startsWith(w)) ? `<b>${esc(q)}</b>` : esc(q))).join('');
	};
	const daha = (ad, n) => `<button class="sozluk-d" data-t2="szd" data-a2="${ad}">${ad === 'anlam' || ad === 'tanim' ? _t('{0} anlam daha', n) : _t('{0} tane daha', n)}${ASAGI}</button>`;
	const bol = (s, ad, l) => { const n = s.ac[ad] || l.length <= ILK[ad] + 2 ? l.length : ILK[ad]; return [l.slice(0, n), l.length - n]; };

	const karti = (on, ad) => { const v = eklenen.has(on) || dizi(x.v().kart).some((q) => q.soru === on); return `<button class="ib" data-t2="szc" aria-label="${ad}" aria-pressed="${v}">${v ? I('ok') : EKLE}</button>`; };
	/** TDK maddesinin İngilizcesi: aynı türden olanlar; eş yazımlılarda hangisinin olduğu bilinmediğinden her türün ilki önce. */
	const ingilizcesi = (r, m) => {
		const kume = (N.kelimelerVar()?.turkce(m.m) ?? []).filter((b) => b.k === m.m).flatMap((b) => b.kume), tur = new Set(m.anlamlar.map((a) => a.sinif)), uy = r.length > 1 ? [] : kume.filter((q) => tur.has(q.tur)), l = uy.length ? uy : kume;
		return [...new Set(r.length > 1 ? [0, 1, 2, 3].flatMap((i) => l.map((q) => q.l[i]).filter(Boolean)) : l.flatMap((q) => q.l))].slice(0, 4);
	};

	const madde = (s) => {
		const m = s.r[s.no] ?? s.r[0], [al, ak] = bol(s, 'anlam', m.anlamlar), [bl, bk] = bol(s, 'birlesik', m.birlesik), [dl, dk] = bol(s, 'deyim', m.deyim), tek = m.anlamlar.length < 2;
		let sinif = '', no = 0, h = '';
		for (const a of al) {
			no++;
			if (a.sinif && a.sinif !== sinif) { h += `${no > 1 ? '</ol>' : ''}<h4 class="sozluk-t">${SINIF(a.sinif)}</h4><ol>`; sinif = a.sinif; } else if (no === 1) h += '<ol>';
			h += `<li>${tek ? '' : `<i>${no}</i>`}<div>${a.etiket.length ? `<em>${a.etiket.map(esc).join(', ')}</em> ` : ''}${a.bak.length ? a.bak.map((q) => `<button class="sozluk-bk" data-t2="sza" data-a2="${esc(q)}">${esc(q)}${OK}</button>`).join('') : esc(a.a)}${a.ornek ? `<blockquote>${ornek(a.ornek, m.m)}${a.yazar ? `<cite>${esc(a.yazar)}</cite>` : ''}</blockquote>` : ''}</div></li>`;
		}
		const ig = ingilizcesi(s.r, m);
		return [`<div class="sozluk-ad"><h3 class="sozluk-m" data-boy="${boy(m.m)}" lang="tr">${esc(m.m)}${m.ek ? ` <small>-${esc(m.ek)}</small>` : ''}</h3>${karti(m.m, _t('Tekrar kartı yap'))}</div>${m.okunus || m.koken ? `<p class="sozluk-bi" lang="tr">${m.okunus ? `<span>(${esc(m.okunus)})</span>` : ''}${m.koken ? `<span>${esc(m.koken)}</span>` : ''}</p>` : ''}${s.r.length > 1 ? `<div class="seg sozluk-es" role="tablist" aria-label="${_t('Eş yazımlılar')}">${s.r.slice(0, 6).map((q, i) => `<button role="tab" data-t2="szn" data-a2="${i}" aria-selected="${q === m}">${esc(q.m)} <sup>${ROMA[i]}</sup></button>`).join('')}</div>` : ''}${ig.length ? `<p class="sozluk-ic"><small>${_t('İngilizcesi')}</small><span lang="en">${ig.map((q) => `<button data-t2="szi" data-a2="${esc(q)}">${esc(q)}</button>`).join(' ')}</span></p>` : ''}`,
			`<section class="sozluk-l" lang="tr">${h}</ol>${ak ? daha('anlam', ak) : ''}</section>${bl.length ? `<section><h3>${_t('Birleşik kelimeler')}</h3><div class="ch" lang="tr">${bl.map((q) => `<button data-t2="sza" data-a2="${esc(q)}">${esc(q)}</button>`).join('')}</div>${bk ? daha('birlesik', bk) : ''}</section>` : ''}${dl.length ? `<section><h3>${_t('Deyimler ve atasözleri')}</h3>${dl.map((q) => satir(q)).join('')}${dk ? daha('deyim', dk) : ''}</section>` : ''}`];
	};
	const aranan = (s, l = 'tr') => `<div class="sozluk-ad"><h3 class="sozluk-m sozluk-sn" data-boy="${boy(s.k)}" lang="${l}">${esc(s.k)}</h3></div>`;
	const ingSatir = (k) => { const L = N.kelimelerVar(), b = L?.ingilizce(k) ?? [], q = b.length ? b : (L?.kok(k) ?? []).flatMap((w) => L.ingilizce(w).slice(0, 1)); return q.length ? `<h3>${_t('İngilizce')}</h3>${satir(q[0].k, ilkler(q, 3), 'en', 'tr', 'szi')}` : ''; };
	const yok = (s) => [`${aranan(s)}<p class="sozluk-bi"><span>${_t('Bu kelime sözlükte yok.')}</span></p>`, `<section class="sozluk-yk">${s.yakin ? ingSatir(s.k) : ''}${s.yakin?.length ? `<h3>${_t('Yakın yazılışlar')}</h3>${s.yakin.map((m) => satir(m.m, kisa(m))).join('')}` : s.yakin && !ingSatir(s.k) ? `<p class="sub">${_t('Sözlükte kelimeler yalın hâliyle durur: kitaplar değil, kitap.')}</p>` : ''}</section>`];
	const bekleme = () => `<div class="sozluk-bkl" role="status" aria-label="${_t('Aranıyor')}"><i></i><i></i><i></i><i></i></div>`;
	const ulasilamadi = (t) => `<div class="cn-hal"><b>${t}</b><button class="ch dz" data-t2="szy">${_t('Yeniden dene')}</button></div>`;

	/* İngilizce madde: önce Türkçe karşılıkları, sonra İngilizce tanımları. Söyleyiş yolda iken yeri boş durur ki altı kaymasın. */
	const SES = () => ({ abd: _t('ABD|söyleyiş'), ing: _t('İngiliz|söyleyiş') });
	const sesler = (l) => l.map((q) => `<span>${q.y ? `<small>${SES()[q.y] ?? ''}</small> ` : ''}<bdi lang="en">${esc(q.t)}</bdi></span>`).join('');
	const karsilik = (b) => `<section class="sozluk-kk">${b.flatMap((q) => q.kume).map((q) => `<div><i>${q.tur ? SINIF(q.tur, 'en') : ''}</i><p lang="tr">${q.l.map((w) => `<button data-t2="szk" data-a2="${esc(w)}"${/^-|…/.test(w) ? ' disabled' : ''}>${esc(w)}</button>`).join(', ')}</p></div>`).join('')}</section>`;
	/* Türkçe sözcüğün İngilizceleri: her birinin altında hangi anlamda olduğunu gösteren Türkçeleri */
	const turkcesi = (s) => {
		const L = N.kelimelerVar(), alt = (w, tur) => { const q = (L?.ingilizce(w) ?? []).flatMap((b) => b.kume); return (q.find((k) => k.tur === tur) ?? q[0])?.l.slice(0, 4).join(', ') ?? ''; };
		return s.t[0].kume.map((q) => `${q.tur ? `<h4 class="sozluk-t">${SINIF(q.tur, 'en')}</h4>` : ''}${q.l.map((w) => satir(w, alt(w, q.tur), 'en', 'tr')).join('')}`).join('');
	};
	/* kok: sözcük bir çekimdir (went); o zaman yalnız eskimiş anlamları kalmışsa düğmenin ardında durur */
	const tanimlar = (s, kok) => {
		const r = s.r, l = r.bolum, yeni = l.filter((b) => !b.anlamlar[0].son), g = (yeni.length ? yeni : l).slice(0, 4), n = g.length > 2 ? 2 : g.length > 1 ? 3 : 5, hep = l.reduce((t, b) => t + b.anlamlar.length, 0);
		const gor = g.map((b) => b.anlamlar.filter((a, i) => i < n && (!a.son || (!yeni.length && !kok))).length), az = gor.reduce((a, b) => a + b, 0), ac = s.ac.tanim || (az && hep - az < 3);
		const ayni = JSON.stringify(l[0]?.ses);
		return `<section class="sozluk-l" lang="en">${(ac ? l : az ? g : []).map((b, i) => `${b.tur || b.cekim.length || i ? `<h4 class="sozluk-t">${b.tur ? `<span lang="${ingilizce() ? 'en' : 'tr'}">${SINIF(b.tur, 'en')}</span>` : ''}${b.cekim.length ? `<small>${b.cekim.map(esc).join(', ')}</small>` : ''}${JSON.stringify(b.ses) === ayni ? '' : `<small>${b.ses.map((q) => `<bdi>${esc(q.t)}</bdi>`).join(' ')}</small>`}</h4>` : ''}<ol>${(ac ? b.anlamlar : b.anlamlar.slice(0, gor[i])).map((a, k) => `<li${ac && (i >= g.length || k >= gor[i]) ? ' data-yn' : ''}>${b.anlamlar.length < 2 ? '' : `<i>${k + 1}</i>`}<div>${a.etiket ? `<em>${esc(a.etiket)}</em> ` : ''}${esc(a.a)}${a.ornek ? `<blockquote>${ornekEn(a.ornek, [r.m, ...b.cekim])}</blockquote>` : ''}</div></li>`).join('')}</ol>`).join('')}${ac ? '' : daha('tanim', hep - az)}</section>`;
	};
	const ornekEn = (t, l) => t.split(/([A-Za-z’'-]+)/).map((q, i) => (i % 2 && l.some((w) => { const a = ingKucuk(q), b = ingKucuk(w); return a === b || (b.length > 2 && a.length - b.length < 5 && (a.startsWith(b) || (/[ey]$/.test(b) && /^(?:ed|ing|ies|ied|ier|iest)$/.test(a.slice(b.length - 1)) && a.startsWith(b.slice(0, -1))))); }) ? `<b>${esc(q)}</b>` : esc(q))).join('');
	const ingMadde = (s) => {
		const r = typeof s.r === 'object' ? s.r : null, L = N.kelimelerVar(), ad = s.b.length || s.t.length ? s.ad : r?.m ?? s.ad;
		if (!s.b.length && !s.t.length && !s.kok.length && !r) {
			if (s.r === 'bekle') return [aranan(s, 'en'), bekleme()];
			const y = (s.yk ??= yakinlar(s.k)).map((q) => satir(...q)).join(''), l = y ? `<section class="sozluk-yk"><h3>${_t('Yakın yazılışlar')}</h3>${y}</section>` : '';
			return s.r === 'hata' ? [aranan(s, 'en'), ulasilamadi(_t('Sözlüğe ulaşılamadı.')) + l] : [`${aranan(s, 'en')}<p class="sozluk-bi"><span>${_t('Bu kelime sözlükte yok.')}</span></p>`, l || '<section></section>'];
		}
		const es = r ? [...r.es.filter((q) => L?.ingilizce(q).some((b) => b.yaygin)), ...r.es.filter((q) => !L?.ingilizce(q).length)].slice(0, 24) : [], [el, ek] = bol(s, 'es', es);
		/* temel hâl: kaynağın söylediği, yoksa listeden çıkan; sözcük ya da bir temel hâli listedeyse listede olmayan (childer; run için rin) yazılmaz */
		const var_ = (l) => l.filter((q) => L?.ingilizce(q).length), kv = [var_(r?.kok ?? []), s.kok].find((l) => l.length) ?? [], kokler = (kv.length || s.b.length ? kv : r?.kok ?? []).slice(0, 3); /* colour → color: tanımı öbür yazılışındadır */ const yazim = r && !r.bolum.length && !r.kok.length ? r.yazim : [];
		const tek = s.r === 'tr';
		return [`<div class="sozluk-ad"><h3 class="sozluk-m" data-boy="${boy(ad)}" lang="${tek ? 'tr' : 'en'}">${esc(ad)}</h3>${karti(ad, _t('Tekrar kartı yap'))}</div>${tek ? '' : s.r === 'bekle' ? '<p class="sozluk-bi sozluk-se"><i></i></p>' : r?.bolum[0]?.ses.length ? `<p class="sozluk-bi sozluk-se">${sesler(r.bolum[0].ses)}</p>` : ''}`,
			`${s.b.length ? karsilik(s.b.slice(0, 1)) : ''}${[[_t('Temel hâli'), kokler], [_t('Öbür yazılışı'), [...yazim, ...s.b.slice(1).map((b) => b.k)]]].map(([ad, l]) => (l.length ? `<section><h3>${ad}</h3>${l.map((q) => satir(q, ilkler(L?.ingilizce(q) ?? [], 4), 'en', 'tr')).join('')}</section>` : '')).join('')}${s.t.length ? `<section>${tek ? '' : `<h3>${_t('Türkçe “{0}”', esc(s.t[0].k))}</h3>`}${turkcesi(s)}</section>${s.t.length > 1 ? `<section><h3>${_t('Öbür yazılışı')}</h3>${s.t.slice(1).map((b) => satir(b.k, ilkler([b], 4), 'tr', 'en')).join('')}</section>` : ''}` : ''}${tek ? '' : `<div class="sozluk-tn">${s.r === 'bekle' ? bekleme() : s.r === 'hata' ? ulasilamadi(_t('İngilizce tanımlar için bağlantı gerekiyor.')) : s.r === 'yok' ? `<p class="sub">${_t('Bu kelimenin İngilizce tanımı kaynakta yok.')}</p>` : r.bolum.length ? tanimlar(s, kokler.length) : ''}${el.length ? `<section><h3>${_t('Eş anlamlılar')}</h3><div class="ch" lang="en">${el.map((q) => `<button data-t2="sza" data-a2="${esc(q)}">${esc(q)}</button>`).join('')}</div>${ek ? daha('es', ek) : ''}</section>` : ''}</div>`}`];
	};
	/** Listedeki bir sözcük, Türkçe karşılıklarıyla. Kaynak istemez. */
	const gunKelime = () => { const n = new Date(), g = N.kelimelerVar()?.gunun(Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5)), q = g?.kume[0]; return q ? `<section class="sozluk-gn"><h3>${_t('Günün kelimesi')}</h3><h4 class="sozluk-t">${SINIF(q.tur, 'en')}</h4><button class="sozluk-kr" data-t2="sza" data-a2="${esc(g.k)}"><b lang="en">${esc(g.k)}</b><span lang="tr">${q.l.map(esc).join(', ')}</span></button></section>` : ''; };

	const gunluk = () => {
		const r = N.sozlukGun(true), g = r.deger;
		/* dünkü köşe gösterilip hemen değişmesin: yenisi yoldayken boş durur, gelmezse eskisi çıkar */
		if (!g || (Date.now() - r.zaman > 864e5 && !r.hata)) return '';
		const cift = (q) => `<button data-t2="sza" data-a2="${esc(q)}">${esc(q)}</button>`;
		return `<section class="sozluk-gn"><h3>${_t('Bugün TDK’den')}</h3>${g.karsilik ? `<h4 class="sozluk-t">${_t('Türkçe karşılığı')}</h4><button class="sozluk-kr" lang="tr" data-t2="sza" data-a2="${esc(g.karsilik.k)}"><small>${esc(g.karsilik.k)}${g.karsilik.koken ? ` <i>${esc(g.karsilik.koken)}</i>` : ''}</small><b>${esc(g.karsilik.t)}</b>${g.karsilik.a ? `<span>${esc(g.karsilik.a)}</span>` : ''}</button>` : ''}${g.dogru.length ? `<h4 class="sozluk-t">${_t('Doğru yazılışı')}</h4><div lang="tr">${g.dogru.map((q) => `<button class="sozluk-r" data-t2="sza" data-a2="${esc(q[1])}"><span><b>${esc(q[1])}</b> <s>${esc(q[0])}</s></span>${OK}</button>`).join('')}</div>` : ''}${g.karisan.length ? `<h4 class="sozluk-t">${_t('Karıştırılanlar')}</h4><div lang="tr">${g.karisan.map((q) => `<p class="sozluk-cf">${cift(q[0])}${cift(q[1])}</p>`).join('')}</div>` : ''}</section>`;
	};
	const ilk = () => { const en = dil() === 'en', t = gecmis().filter((q) => yonu(q) === dil()), l = t.slice(0, hepsi || t.length < 5 ? 12 : 3); return [l.length ? `<section class="sozluk-gc"><div class="sozluk-bs"><h3>${_t('Son aradıkların')}</h3><button data-t2="szr">${_t('Temizle')}</button></div>${l.map((q) => satir(q[0], String(q[1] ?? ''), en ? 'en' : 'tr', 'tr')).join('')}${t.length > l.length ? daha('gecmis', t.length - l.length) : ''}</section>` : '', en ? gunKelime() : gunluk()]; };

	V.sozluk = () => {
		if (karttan && Date.now() - karttan.t < 600) { const { k, d } = karttan; karttan = null; if (son()?.k !== k || son().d !== d) { const s = sayfa(k, d); yigin = [s]; D.sz = k; gir = { t: performance.now(), yon: 0 }; if (d === 'en') void ingAc(s); else { const v = N.sozlukVar(k); liste(s); if (v) s.r = v; else void sor(s); } } }
		const s = son(); if (!s && dil() === 'en') liste(s);
		const [sol, sag] = !s ? ilk() : s.d === 'en' ? ingMadde(s) : s.r === 'bekle' ? [aranan(s), bekleme()] : s.r === 'hata' ? [aranan(s), `${ulasilamadi(_t('Sözlüğe ulaşılamadı.'))}<section>${ingSatir(s.k) || ((t) => (t.length ? `<h3>${_t('İngilizcesi')}</h3>${t.flatMap((b) => b.kume).slice(0, 1).flatMap((q) => q.l).slice(0, 4).map((w) => satir(w, ilkler(N.kelimelerVar().ingilizce(w), 3), 'en', 'tr', 'szi')).join('')}` : ''))(N.kelimelerVar()?.turkce(s.k) ?? [])}</section>`] : s.r === 'yok' ? yok(s) : madde(s);
		return `<div class="sozluk-sol">${ara()}${sol}</div><div class="sozluk-sag" data-sz>${sag}${kaynak()}</div>`;
	};
	/* yeni sayfa yana doğru süzülerek gelir; ekran bu sırada yeniden çizilirse hareket kaldığı yerden sürer */
	after.sozluk = () => {
		if (!gir) return;
		const g = gir, t = performance.now() - g.t;
		if (calm.matches || t > 420) { gir = null; return; }
		$$(g.sec ?? '.sozluk-ad,.sozluk-bi,.sozluk-es,.sozluk-ic,.sozluk-gc,.sozluk-sag>*', c).slice(0, 14).forEach((e, i) => {
			const a = e.animate([{ opacity: 0, transform: g.yon ? `translateX(${g.yon * 22}px)` : 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 280, delay: Math.min(i, 5) * 28, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
			a.currentTime = t;
		});
	};

	/* ---- dokunma ---- */
	F.sozluk = () => git(D.sz); A.sza = (k) => git(k); A.szi = (k) => git(k, 'en'); A.szk = (k) => git(k, 'tr');
	A.szy = () => { const s = son(); if (s) { void (s.d === 'en' ? ingSor(s) : sor(s)); paint(); } };
	/* dil değişince aynı sözcük öbür sözlükte aranır; yalnız İngilizce olan sözcükte Türkçe karşılığına gidilir */
	A.szl = (d) => {
		const s = son(); if (d === dil()) return;
		D.szd = d; hepsi = 0;
		if (!s) { gir = { t: performance.now(), yon: d === 'en' ? 1 : -1 }; paint(); const e = ci(); if (e) e.scrollTop = 0; return; }
		const q = d === 'tr' && s.b?.length && !s.t.length ? s.b.flatMap((b) => b.kume).flatMap((k) => k.l).find((w) => !/^-|…/.test(w)) : '';
		git(q || s.k, d);
	};
	A.szt = () => { D.szd = dil(); bas(); $('[data-fm="@sz"]', c)?.focus(); };
	A.szr = () => { const d = dil(); D.szs = gecmis().filter((q) => yonu(q) !== d); D.szd = d; gir = { t: performance.now(), yon: 0, sec: '.sozluk-sag>*' }; paint(); };
	A.szn = (i) => { const s = son(); if (!s || s.no === +i) return; gir = { t: performance.now(), yon: +i > s.no ? 1 : -1, sec: '.sozluk-bi,.sozluk-sag>*' }; s.no = +i; s.ac = {}; paint(); };
	A.szd = (ad) => { const s = son(); if (!s) { hepsi = 1; gir = { t: performance.now(), yon: 0, sec: '.sozluk-gc .sozluk-r:nth-child(n+5)' }; return paint(); } s.ac[ad] = 1; const q = { anlam: '.sozluk-l li', birlesik: '.sozluk-sag .ch button', deyim: '.sozluk-sag .sozluk-r', es: '.sozluk-sag .ch button' }[ad]; gir = { t: performance.now(), yon: 0, sec: ad === 'tanim' ? '.sozluk-l [data-yn]' : `:is(${q}):nth-child(n+${ILK[ad] + 1})` }; paint(); };
	/* kartın arkası: Türkçe karşılıkları, yoksa ilk tanımı */
	const kartYazi = (s) => {
		if (s.d !== 'en') { const m = Array.isArray(s.r) && (s.r[s.no] ?? s.r[0]); return m && [m.m, m.anlamlar[0].a]; }
		const L = N.kelimelerVar(), b = s.b.length || s.t.length ? [s.b[0] ?? s.t[0]] : s.kok.flatMap((q) => L?.ingilizce(q).slice(0, 1) ?? []), r = typeof s.r === 'object' ? s.r : null;
		const t = b.length ? b.flatMap((q) => q.kume).slice(0, 2).map((q) => q.l.slice(0, 3).join(', ')).join('; ') : r?.bolum[0]?.anlamlar[0]?.a ?? [...(r?.kok ?? []), ...(r?.yazim ?? [])][0];
		return t && [s.b.length || s.t.length ? s.ad : r?.m ?? s.ad, t];
	};
	A.szc = () => { const s = son(), q = s && kartYazi(s); if (!q) return; if (eklenen.has(q[0])) return toast(_t('Kartlara eklendi')); addCard(...q).then(() => { eklenen.add(q[0]); paint(); toast(_t('Kartlara eklendi')); }, () => toast(_t('Kaydedilemedi'))); };
	val.sozluk = () => gecmis()[0]?.[0] || _t('Kelime ara');

	/* ---- ana ekran kartı: son bakılan sözcük; hiç aranmadıysa günün karşılığı (eldeki, istek gitmez) ---- */
	const kart = (z, bos) => {
		const g = gecmis()[0], w = z === 'w';
		if (g && yonu(g) === 'en') {
			const r = N.ingilizceVar(g[0]), b = r?.bolum.find((q) => q.tur === g[3]) ?? r?.bolum[0], o = w && b?.anlamlar.slice(0, 5).find((a) => a.ornek && !a.son)?.ornek, ses = w && r?.bolum[0]?.ses[0]?.t, tur = typeof g[3] === 'string' ? g[3] : '';
			return `<div class="sozluk-w${w ? ' sozluk-ww' : ''}${o ? ' sozluk-wq' : ''}" data-sozluk="${esc(g[0])}" data-dil="en"><b data-boy="${boy(g[0])}" lang="en">${esc(g[0])}</b>${tur || ses ? `<em>${[tur && SINIF(tur, 'en'), ses && `<bdi lang="en">${esc(ses)}</bdi>`].filter(Boolean).join(' ')}</em>` : ''}<p lang="tr">${esc(g[1] ?? '')}</p>${o ? `<q lang="en">${ornekEn(o, [g[0], ...b.cekim])}</q>` : ''}</div>`;
		}
		if (g) {
			const m = N.sozlukVar(g[0])?.[0], a = m?.anlamlar[0], o = w && a?.ornek && a;
			return `<div class="sozluk-w${w ? ' sozluk-ww' : ''}${o ? ' sozluk-wq' : ''}" data-sozluk="${esc(g[0])}" lang="tr"><b data-boy="${boy(g[0])}">${esc(g[0])}${w && m?.ek ? ` <small>-${esc(m.ek)}</small>` : ''}</b>${a?.sinif || (w && m?.koken) ? `<em>${[a?.sinif && SINIF(a.sinif), w && esc(m.koken)].filter(Boolean).join(', ')}</em>` : ''}<p>${esc(a?.a ?? g[1] ?? '')}</p>${o ? `<q>${ornek(o.ornek, m.m)}</q>` : ''}</div>`;
		}
		const k = N.sozlukGun(false).deger?.karsilik;
		return k ? `<div class="sozluk-w${w ? ' sozluk-ww' : ''}" lang="tr"><em>${esc(k.k)}</em><b data-boy="${boy(k.t)}">${esc(k.t)}</b><p>${esc(k.a)}</p></div>` : bos;
	};
	/* karttan açılınca karttaki sözcük gelir, Araçlar'dan açılınca başlangıç sayfası */
	const dinle = (e) => { const k = e.target.closest?.('.wd[data-k=sozluk] .go')?.querySelector('[data-sozluk]')?.dataset; if (k) karttan = { k: k.sozluk, d: k.dil === 'en' ? 'en' : 'tr', t: Date.now() }; };
	c.addEventListener('click', dinle, true);
	return {
		kart,
		/** Üstteki ok: önceki sözcük, sonra başlangıç sayfası; false dönerse Araçlar. */
		geri() { if (!yigin.length) return false; yigin = yigin.slice(0, -1); goster(son() ?? null, -1); return true; },
		leave() { yigin = []; hepsi = 0; D.sz = ''; gir = null; },
		kapat() { c.removeEventListener('click', dinle, true); },
	};
}
