import { _t } from '../dil.ts';
/* Sözlük: basılı sözlük maddesi gibi. Sayfalar yığındır: maddeden maddeye gidilir, üstteki ok bir önceki sözcüğe döner.
 * Kalıcı: D.szs = [[madde, ilk anlamı]…], en çok 12. Maddelerin kendisi cihaz önbelleğindedir (hizmet.ts sozluk/son). */
const OK = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.500 6l6 6-6 6"/></svg>', ASAGI = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>';
/* karta ekle: tekrar kartı simgesi, içinde artı */
const EKLE = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.500" y="7" width="13" height="13" rx="2.500"/><path d="M10 10.500v6M7 13.500h6M7.500 7V5.500a2 2 0 012-2H18a2.500 2.500 0 012.500 2.500v8.500a2 2 0 01-2 2h-2"/></svg>';
const ROMA = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const ILK = { anlam: 5, birlesik: 10, deyim: 5 };
export function sozluk({ x, D, V, A, F, val, after, addCard }) {
	const { c, $, $$, esc, I, N, paint, toast, calm } = x, ci = () => $('.ci', c), dizi = (v) => (Array.isArray(v) ? v : []);
	D.sz = '';
	const gecmis = () => dizi(D.szs).filter((q) => Array.isArray(q) && typeof q[0] === 'string' && q[0]);
	/* s: { k: aranan, r: 'bekle' | 'hata' | 'yok' | Madde[], no: eş yazımlı sırası, ac: açılmış bölümler, y: kaydırma yeri, yakin } */
	let yigin = [], gir = null, karttan = null, hepsi = 0;
	const son = () => yigin.at(-1), eklenen = new Set();
	const SINIF = (s) => ({ isim: _t('isim'), sıfat: _t('sıfat'), zarf: _t('zarf'), fiil: _t('fiil'), zamir: _t('zamir'), edat: _t('edat'), bağlaç: _t('bağlaç'), ünlem: _t('ünlem') })[s] ?? esc(s);
	const kisa = (m) => { const t = m.anlamlar[0]?.a ?? ''; return t.length > 110 ? t.slice(0, 108).replace(/\s+\S*$/, '') + '…' : t; };
	const yaz = () => N.aracVeri(D);

	/* ---- gezinme ---- */
	const goster = (s, yon) => { D.sz = s?.k ?? ''; gir = { t: performance.now(), yon }; paint(); const e = ci(); if (e) e.scrollTop = s?.y ?? 0; };
	const geldi = (s, r) => {
		s.r = r === 'hata' ? r : r || 'yok'; s.no = 0;
		if (Array.isArray(s.r)) { const m = s.r[0]; D.szs = [[m.m, kisa(m)], ...gecmis().filter((q) => q[0] !== m.m)].slice(0, 12); yaz(); }
		else if (s.r === 'yok') void N.sozlukYakin(s.k).then((l) => { s.yakin = l; if (s === son()) { gir = { t: performance.now(), yon: 0, sec: '.sozluk-yk>*' }; paint(); } });
	};
	const sor = async (s) => { s.r = 'bekle'; const r = await N.sozluk(s.k); geldi(s, r); if (s === son()) { gir = { t: performance.now(), yon: 0, sec: '.sozluk-sag>*,.sozluk-bi,.sozluk-es' }; paint(); } };
	const git = (k) => {
		k = k.replace(/\s+/g, ' ').trim().slice(0, 80);
		if (!k) return bas();
		const e = son(), s = e?.k === k ? e : { k, y: 0, no: 0, ac: {} }, v = N.sozlukVar(k);
		if (e && e !== s) e.y = ci()?.scrollTop ?? 0;
		if (e !== s) yigin = [...yigin.slice(-30), s];
		const o = c.ownerDocument.activeElement; if (c.contains(o)) o.blur?.();
		if (v) geldi(s, v); else void sor(s);
		goster(s, e === s ? 0 : 1);
	};
	const bas = () => { yigin = []; goster(null, -1); };

	/* ---- parçalar ---- */
	const ara = () => `<form data-form="sozluk" class="fr in sozluk-ara"><span><input data-fm="@sz" aria-label="${_t('Kelime')}" placeholder="${_t('Kelime ara')}" value="${esc(D.sz)}" maxlength="80" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search"><button type="button" data-t2="szt" aria-label="${_t('Aramayı temizle')}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8l8 8M16 8l-8 8"/></svg></button></span><button class="ib" aria-label="${_t('Ara')}">${I('ara')}</button></form>`;
	const satir = (k, alt) => `<button class="sozluk-r" data-t2="sza" data-a2="${esc(k)}" lang="tr"><span><b>${esc(k)}</b>${alt ? `<small>${esc(alt)}</small>` : ''}</span>${OK}</button>`;
	const kaynak = () => `<p class="cn-k">${_t('Kaynak: TDK Güncel Türkçe Sözlük. Yazdığın kelime sozluk.gov.tr’ye gider.')}</p>`;
	const boy = (t) => { const n = Math.max(...t.split(' ').map((q) => q.length)), u = t.length; return n > 17 || u > 34 ? 's' : n > 12 || u > 20 ? 'm' : n > 8 ? 'l' : 'x'; };
	/* örnekte aranan sözcük öne çıkar: kökle başlayan her sözcük (kitap → kitabı, yazmak → yazdı) */
	const ornek = (t, m) => {
		const k = m.toLocaleLowerCase('tr').replace(/^(.{2,})m[ae]k$/, '$1'), y = { p: 'b', ç: 'c', t: 'd', k: 'ğ' }[k.at(-1)], l = y && k.length > 2 ? [k, k.slice(0, -1) + y] : [k];
		if (k.includes(' ')) return esc(t);
		return t.split(/([\p{L}’']+)/u).map((q, i) => (i % 2 && l.some((w) => q.toLocaleLowerCase('tr').startsWith(w)) ? `<b>${esc(q)}</b>` : esc(q))).join('');
	};
	const daha = (ad, n) => `<button class="sozluk-d" data-t2="szd" data-a2="${ad}">${ad === 'anlam' ? _t('{0} anlam daha', n) : _t('{0} tane daha', n)}${ASAGI}</button>`;
	const bol = (s, ad, l) => { const n = s.ac[ad] || l.length <= ILK[ad] + 2 ? l.length : ILK[ad]; return [l.slice(0, n), l.length - n]; };

	const madde = (s) => {
		const m = s.r[s.no] ?? s.r[0], [al, ak] = bol(s, 'anlam', m.anlamlar), [bl, bk] = bol(s, 'birlesik', m.birlesik), [dl, dk] = bol(s, 'deyim', m.deyim), tek = m.anlamlar.length < 2;
		let sinif = '', no = 0, h = '';
		for (const a of al) {
			no++;
			if (a.sinif && a.sinif !== sinif) { h += `${no > 1 ? '</ol>' : ''}<h4 class="sozluk-t">${SINIF(a.sinif)}</h4><ol>`; sinif = a.sinif; } else if (no === 1) h += '<ol>';
			h += `<li>${tek ? '' : `<i>${no}</i>`}<div>${a.etiket.length ? `<em>${a.etiket.map(esc).join(', ')}</em> ` : ''}${a.bak.length ? a.bak.map((q) => `<button class="sozluk-bk" data-t2="sza" data-a2="${esc(q)}">${esc(q)}${OK}</button>`).join('') : esc(a.a)}${a.ornek ? `<blockquote>${ornek(a.ornek, m.m)}${a.yazar ? `<cite>${esc(a.yazar)}</cite>` : ''}</blockquote>` : ''}</div></li>`;
		}
		const kartta = eklenen.has(m.m) || dizi(x.v().kart).some((q) => q.soru === m.m);
		return [`<div class="sozluk-ad"><h3 class="sozluk-m" data-boy="${boy(m.m)}" lang="tr">${esc(m.m)}${m.ek ? ` <small>-${esc(m.ek)}</small>` : ''}</h3><button class="ib" data-t2="szc" aria-label="${_t('Tekrar kartı yap')}" aria-pressed="${kartta}">${kartta ? I('ok') : EKLE}</button></div>${m.okunus || m.koken ? `<p class="sozluk-bi" lang="tr">${m.okunus ? `<span>(${esc(m.okunus)})</span>` : ''}${m.koken ? `<span>${esc(m.koken)}</span>` : ''}</p>` : ''}${s.r.length > 1 ? `<div class="seg sozluk-es" role="tablist" aria-label="${_t('Eş yazımlılar')}">${s.r.slice(0, 6).map((q, i) => `<button role="tab" data-t2="szn" data-a2="${i}" aria-selected="${q === m}">${esc(q.m)} <sup>${ROMA[i]}</sup></button>`).join('')}</div>` : ''}`,
			`<section class="sozluk-l" lang="tr">${h}</ol>${ak ? daha('anlam', ak) : ''}</section>${bl.length ? `<section><h3>${_t('Birleşik kelimeler')}</h3><div class="ch" lang="tr">${bl.map((q) => `<button data-t2="sza" data-a2="${esc(q)}">${esc(q)}</button>`).join('')}</div>${bk ? daha('birlesik', bk) : ''}</section>` : ''}${dl.length ? `<section><h3>${_t('Deyimler ve atasözleri')}</h3>${dl.map((q) => satir(q)).join('')}${dk ? daha('deyim', dk) : ''}</section>` : ''}`];
	};
	const aranan = (s) => `<div class="sozluk-ad"><h3 class="sozluk-m sozluk-sn" data-boy="${boy(s.k)}">${esc(s.k)}</h3></div>`;
	const yok = (s) => [`${aranan(s)}<p class="sozluk-bi"><span>${_t('Bu kelime sözlükte yok.')}</span></p>`, `<section class="sozluk-yk">${s.yakin?.length ? `<h3>${_t('Yakın yazılışlar')}</h3>${s.yakin.map((m) => satir(m.m, kisa(m))).join('')}` : s.yakin ? `<p class="sub">${_t('Sözlükte kelimeler yalın hâliyle durur: kitaplar değil, kitap.')}</p>` : ''}</section>`];

	const gunluk = () => {
		const r = N.sozlukGun(true), g = r.deger;
		/* dünkü köşe gösterilip hemen değişmesin: yenisi yoldayken boş durur, gelmezse eskisi çıkar */
		if (!g || (Date.now() - r.zaman > 864e5 && !r.hata)) return '';
		const cift = (q) => `<button data-t2="sza" data-a2="${esc(q)}">${esc(q)}</button>`;
		return `<section class="sozluk-gn"><h3>${_t('Bugün TDK’den')}</h3>${g.karsilik ? `<h4 class="sozluk-t">${_t('Türkçe karşılığı')}</h4><button class="sozluk-kr" lang="tr" data-t2="sza" data-a2="${esc(g.karsilik.k)}"><small>${esc(g.karsilik.k)}${g.karsilik.koken ? ` <i>${esc(g.karsilik.koken)}</i>` : ''}</small><b>${esc(g.karsilik.t)}</b>${g.karsilik.a ? `<span>${esc(g.karsilik.a)}</span>` : ''}</button>` : ''}${g.dogru.length ? `<h4 class="sozluk-t">${_t('Doğru yazılışı')}</h4><div lang="tr">${g.dogru.map((q) => `<button class="sozluk-r" data-t2="sza" data-a2="${esc(q[1])}"><span><b>${esc(q[1])}</b> <s>${esc(q[0])}</s></span>${OK}</button>`).join('')}</div>` : ''}${g.karisan.length ? `<h4 class="sozluk-t">${_t('Karıştırılanlar')}</h4><div lang="tr">${g.karisan.map((q) => `<p class="sozluk-cf">${cift(q[0])}${cift(q[1])}</p>`).join('')}</div>` : ''}</section>`;
	};
	const ilk = () => { const t = gecmis(), l = t.slice(0, hepsi || t.length < 5 ? 12 : 3); return [l.length ? `<section class="sozluk-gc"><div class="sozluk-bs"><h3>${_t('Son aradıkların')}</h3><button data-t2="szr">${_t('Temizle')}</button></div>${l.map((q) => satir(q[0], String(q[1] ?? ''))).join('')}${t.length > l.length ? daha('gecmis', t.length - l.length) : ''}</section>` : '', gunluk()]; };

	V.sozluk = () => {
		if (karttan && Date.now() - karttan.t < 600) { const k = karttan.k; karttan = null; if (son()?.k !== k) { const v = N.sozlukVar(k), s = { k, y: 0, no: 0, ac: {}, r: v ?? 'bekle' }; yigin = [s]; D.sz = k; gir = { t: performance.now(), yon: 0 }; if (!v) void sor(s); } }
		const s = son(), [sol, sag] = !s ? ilk() : s.r === 'bekle' ? [aranan(s), `<div class="sozluk-bkl" role="status" aria-label="${_t('Aranıyor')}"><i></i><i></i><i></i><i></i></div>`] : s.r === 'hata' ? [aranan(s), `<div class="cn-hal"><b>${_t('Sözlüğe ulaşılamadı.')}</b><button class="ch dz" data-t2="szy">${_t('Yeniden dene')}</button></div>`] : s.r === 'yok' ? yok(s) : madde(s);
		return `<div class="sozluk-sol">${ara()}${sol}</div><div class="sozluk-sag" data-sz>${sag}${kaynak()}</div>`;
	};
	/* yeni sayfa yana doğru süzülerek gelir; ekran bu sırada yeniden çizilirse hareket kaldığı yerden sürer */
	after.sozluk = () => {
		if (!gir) return;
		const g = gir, t = performance.now() - g.t;
		if (calm.matches || t > 420) { gir = null; return; }
		$$(g.sec ?? '.sozluk-ad,.sozluk-bi,.sozluk-es,.sozluk-gc,.sozluk-sag>*', c).slice(0, 14).forEach((e, i) => {
			const a = e.animate([{ opacity: 0, transform: g.yon ? `translateX(${g.yon * 22}px)` : 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 280, delay: Math.min(i, 5) * 28, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
			a.currentTime = t;
		});
	};

	/* ---- dokunma ---- */
	F.sozluk = () => git(D.sz); A.sza = git; A.szy = () => { const s = son(); if (s) { void sor(s); paint(); } };
	A.szt = () => { bas(); $('[data-fm="@sz"]', c)?.focus(); };
	A.szr = () => { D.szs = []; gir = { t: performance.now(), yon: 0, sec: '.sozluk-sag>*' }; paint(); };
	A.szn = (i) => { const s = son(); if (!s || s.no === +i) return; gir = { t: performance.now(), yon: +i > s.no ? 1 : -1, sec: '.sozluk-bi,.sozluk-sag>*' }; s.no = +i; s.ac = {}; paint(); };
	A.szd = (ad) => { const s = son(); if (!s) { hepsi = 1; gir = { t: performance.now(), yon: 0, sec: '.sozluk-gc .sozluk-r:nth-child(n+5)' }; return paint(); } s.ac[ad] = 1; const q = { anlam: '.sozluk-l li', birlesik: '.sozluk-sag .ch button', deyim: '.sozluk-sag .sozluk-r' }[ad]; gir = { t: performance.now(), yon: 0, sec: `:is(${q}):nth-child(n+${ILK[ad] + 1})` }; paint(); };
	A.szc = () => { const s = son(), m = Array.isArray(s?.r) && (s.r[s.no] ?? s.r[0]); if (!m) return; if (eklenen.has(m.m)) return toast(_t('Kartlara eklendi')); addCard(m.m, m.anlamlar[0].a).then(() => { eklenen.add(m.m); paint(); toast(_t('Kartlara eklendi')); }, () => toast(_t('Kaydedilemedi'))); };
	val.sozluk = () => gecmis()[0]?.[0] || _t('Kelime ara');

	/* ---- ana ekran kartı: son bakılan sözcük; hiç aranmadıysa günün karşılığı (eldeki, istek gitmez) ---- */
	const kart = (z, bos) => {
		const g = gecmis()[0], w = z === 'w';
		if (g) {
			const m = N.sozlukVar(g[0])?.[0], a = m?.anlamlar[0], o = w && a?.ornek && a;
			return `<div class="sozluk-w${w ? ' sozluk-ww' : ''}${o ? ' sozluk-wq' : ''}" data-sozluk="${esc(g[0])}" lang="tr"><b data-boy="${boy(g[0])}">${esc(g[0])}${w && m?.ek ? ` <small>-${esc(m.ek)}</small>` : ''}</b>${a?.sinif || (w && m?.koken) ? `<em>${[a?.sinif && SINIF(a.sinif), w && esc(m.koken)].filter(Boolean).join(', ')}</em>` : ''}<p>${esc(a?.a ?? g[1] ?? '')}</p>${o ? `<q>${ornek(o.ornek, m.m)}</q>` : ''}</div>`;
		}
		const k = N.sozlukGun(false).deger?.karsilik;
		return k ? `<div class="sozluk-w${w ? ' sozluk-ww' : ''}" lang="tr"><em>${esc(k.k)}</em><b data-boy="${boy(k.t)}">${esc(k.t)}</b><p>${esc(k.a)}</p></div>` : bos;
	};
	/* karttan açılınca karttaki sözcük gelir, Araçlar'dan açılınca başlangıç sayfası */
	const dinle = (e) => { const k = e.target.closest?.('.wd[data-k=sozluk] .go')?.querySelector('[data-sozluk]')?.dataset.sozluk; if (k) karttan = { k, t: Date.now() }; };
	c.addEventListener('click', dinle, true);
	return {
		kart,
		/** Üstteki ok: önceki sözcük, sonra başlangıç sayfası; false dönerse Araçlar. */
		geri() { if (!yigin.length) return false; yigin = yigin.slice(0, -1); goster(son() ?? null, -1); return true; },
		leave() { yigin = []; hepsi = 0; D.sz = ''; gir = null; },
		kapat() { c.removeEventListener('click', dinle, true); },
	};
}
