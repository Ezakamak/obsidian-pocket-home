/* Listeler, skor ve saatin içeriği. Hesaplar ../veri/liste.ts'te, sayaçların kendisi ekran.js'te durur. */
import { _t, yer } from '../dil.ts';
import { HAMLE, adimlar, ayir, bugunku, fiyat, hamleler, kucuk, onde, oyuncular, say, siklar, toplam, tutarAyir } from '../veri/liste.ts';
import { htmlYaz } from '../cizim.js';
export { bugunku, sureYaz, turYaz } from '../veri/liste.ts';

const YAY = 'cubic-bezier(.2,.9,.25,1)', sy = (n) => String(n).replace('-', '−'), simdi = () => Math.floor(Date.now() / 1000);
/* Yalnız değişen basamak yuvarlanır. Eskisi sözde ögededir: ögenin yazısı hep yeni sayıdır. yon: 1 artış, -1 azalış */
const yuvarla = (e, eski, yeni, yon, az) => {
	e.textContent = yeni;
	if (az || eski === yeni) return;
	const o = [...eski], y = [...yeni], doc = e.ownerDocument;
	e.replaceChildren(...y.map((h, i) => { const k = doc.createElement('i'), p = o[o.length - y.length + i] ?? ''; if (p === h) k.textContent = h; else { const b = doc.createElement('b'); b.dataset.e = p; b.textContent = h; b.style.setProperty('--y', yon > 0 ? '-100%' : '100%'); k.append(b); } return k; }));
	const l = [...e.querySelectorAll('b')], son = l.map((b) => b.animate([{ transform: `translateY(${yon > 0 ? 100 : -100}%)` }, { transform: 'none' }], { duration: 340, easing: YAY })).at(-1);
	if (son) son.onfinish = () => { if (l[0].isConnected) e.textContent = yeni; };
};
/* bölüm: içeriği aynı kalan parça yeniden çizimde yerinde durur (ekran.js bas), süren hareket ve kaydırma bozulmaz */
const bolum = (esc) => ([id, k, h]) => `<div data-p="${id}" data-sabit="${esc(id + k)}">${h}</div>`;

/* ---- ana ekran kartları ---- */
const satirK = (q, esc) => { const { ad, n, b } = tutarAyir(q.t); return `<p><i></i><span>${esc(ad)}</span>${b ? `<b>${fiyat(n, b)}</b>` : ''}</p>`; };
export const listeKart = (l, genis, esc) => {
	const a = l.m.filter((q) => !q.ok), n = l.m.length;
	return `<div class="liste-kt ${genis ? 'w' : ''} ${a.length > 3 ? 'iki_' : ''}"><header><b>${esc(l.ad)}</b>${n ? `<small>${n - a.length}/${n}</small>` : ''}</header><hr style="--o:${n ? (n - a.length) / n : 0}">${a.length ? `<div>${a.slice(0, genis ? 6 : 3).map((q) => satirK(q, esc)).join('')}</div>` : `<em>${n ? _t('Hepsi bitti') : _t('Liste boş')}</em>`}</div>`;
};
const noktalar = (sk, g, hedef) => {
	const a = adimlar(sk.map((q) => q[1]), g), h = a.flat(), lo = Math.min(0, ...h), hi = Math.max(lo + 1, hedef || 0, ...h);
	return { a, y: sk.map((_, i) => a.map((p) => 1 - (p[i] - lo) / (hi - lo))), x: a.map((_, k) => k / Math.max(1, a.length - 1)), h: hedef ? 1 - (hedef - lo) / (hi - lo) : null, s: 1 + lo / (hi - lo) };
};
const yol = (x, y) => y.map((v, k) => `${k ? 'L' : 'M'}${(x[k] * 100).toFixed(2)} ${(v * 100).toFixed(2)}`).join('');
export const skorKart = (d, esc) => {
	const l = oyuncular(d.sk, [['', 0], ['', 0]]), g = hamleler(d.skg, l.length), [b] = onde(l.map((q) => q[1])), s = l.map((q, i) => ({ q, i })), sn = (i) => (i === b ? 'on' : b >= 0 ? 'ger' : '');
	if (l.length > 2) return `<div class="liste-ks cok">${s.sort((x, y) => y.q[1] - x.q[1]).slice(0, 4).map(({ q, i }) => `<p class="${sn(i)}"><span>${esc(q[0])}</span><b>${sy(q[1])}</b></p>`).join('')}</div>`;
	const p = noktalar(l, g, 0);
	return `<div class="liste-ks ${g.length ? 'eg' : ''}">${s.map(({ q, i }) => `<div class="${sn(i)}"><b style="--n:${Math.max(2, sy(q[1]).length)}">${sy(q[1])}</b><small>${esc(q[0])}</small></div>`).join('')}${g.length ? `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${p.y.map((y, i) => `<path class="${sn(i)}" d="${yol(p.x, y)}"/>`).join('')}</svg>` : ''}</div>`;
};

/* ---- saat ---- */
/** Geri sayım: son kullanılan süreler. Dokununca hemen başlar. */
export const sonSureler = (l, ms, bit, I) => (Array.isArray(l) && l.length ? `<h3>${_t('Son kullanılanlar')}</h3>${l.map((s) => `<button class="liste-sn" data-syb="${+s}" aria-label="${_t('{0} başlat', ms(s * 1e3))}"><strong>${ms(s * 1e3)}</strong><small>${bit(s * 1e3)}${_t(' biter')}</small><i>${I('oynat')}</i></button>`).join('')}` : '');
/** Kronometre: süren tur en üstte, her turun en hızlıya farkı ve o ana kadarki toplam. */
export const turlar = (k, ms2) => {
	const T = k.tur, su = T.map((t, i) => t - (T[i + 1] || 0)), az = Math.min(...su), cok = Math.max(...su), f = (n) => `+${(n / 1000).toLocaleString(yer(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
	return !k.t && !k.ac ? '' : `<div class="rw liste-tr"><span>${_t('Tur {0}', T.length + 1)}</span><b data-lt></b></div>${T.map((t, i) => `<div class="rw liste-tr ${T.length > 2 ? (su[i] === az ? 'hiz' : su[i] === cok ? 'yav' : '') : ''}"><span>${_t('Tur {0}', T.length - i)}<small>${ms2(t)}</small></span>${T.length > 1 ? `<em>${su[i] === az ? _t('En hızlı') : f(su[i] - az)}</em>` : ''}<b>${ms2(su[i])}</b></div>`).join('')}`;
};
/** Pomodoro: bugünün turları saat şeridinde. */
export const pomoGun = (h, t = Date.now()) => {
	const l = bugunku(h, t); if (!l.length) return '';
	const g0 = new Date(t).setHours(0, 0, 0, 0), sa = (q) => Math.max(0, (q - g0) / 36e5), a = Math.floor(sa(l[0][0] - l[0][1] * 6e4)), z = Math.min(24, Math.max(a + 4, Math.ceil(sa(t)))), n = z - a, top = l.reduce((s, q) => s + q[1], 0), ad = Math.ceil(n / 6), yz = (q) => new Date(q).toLocaleTimeString(yer(), { hour: '2-digit', minute: '2-digit' });
	return `<div class="liste-bas"><h3>${_t('Bugün')}</h3><span>${_t('{0} tur|odak', l.length)}, ${top < 60 ? _t('{0} dk', top) : _t('{0} sa {1} dk', Math.floor(top / 60), top % 60)}</span></div><div class="liste-gn" aria-hidden="true">${l.map(([b, d]) => `<i style="left:${((sa(b - d * 6e4) - a) / n * 100).toFixed(2)}%;width:${(d / 60 / n * 100).toFixed(2)}%"></i>`).join('')}${[...Array(n + 1)].map((_, i) => (i % ad ? '' : `<small style="left:${(i / n * 100).toFixed(2)}%">${String((a + i) % 24).padStart(2, '0')}</small>`)).join('')}</div>${l.slice(-4).reverse().map(([b, d]) => `<div class="rw"><span>${yz(b - d * 6e4)} – ${yz(b)}</span><b>${_t('{0} dk', d)}</b></div>`).join('')}`;
};

/* silme ve sıfırlama hemen olur; geri alma 5 sn elde durur */
export const bildirKur = ({ c, $, esc, N }, D) => (yazi, geri) => {
	$('.ts', c)?.remove();
	const e = c.ownerDocument.createElement('div'); e.className = 'ts liste-bil'; e.setAttribute('role', 'status'); htmlYaz(e, `<span>${esc(yazi)}</span><button>${_t('Geri al')}</button>`);
	e.lastChild.addEventListener('click', (o) => { o.stopPropagation(); e.remove(); geri(); N.aracVeri(D); });
	c.append(e); window.setTimeout(() => e.remove(), 5000);
};

/* ---- araçlar: listeler ve skor ---- */
export function liste({ x, D, V, A, F, Q, val, after, inp, go2, form }) {
	const { c, $, $$, esc, I, paint, toast, calm } = x, ci = $('.ci', c), doc = c.ownerDocument, bol = bolum(esc);
	const parcaEl = (id) => $(`[data-p=${id}]`, ci), anahtar = (id, k) => { const e = parcaEl(id); if (e) e.dataset.sabit = id + k; };
	/* yazarken kutu yerinde kalsın: yalnız değişen bölüm yenilenir */
	const taz = (l) => { for (const [id, k, h] of l) { const e = parcaEl(id); if (e && e.dataset.sabit !== id + k) { htmlYaz(e, h); e.dataset.sabit = id + k; } } };
	const yaziyor = () => ci.contains(doc.activeElement) && doc.activeElement.tagName === 'INPUT';
	const bildir = bildirKur(x, D);

	/* -------- listeler: her liste kasada bir not -------- */
	if (!D.lsy || typeof D.lsy !== 'object' || Array.isArray(D.lsy)) D.lsy = {};
	const LF = () => x.v().liste, LS = () => LF().find((l) => l.yol === D.ls) || LF()[0];
	/* bek: işaretlenen satır, not yazılıp veri gelene kadar yeni hâliyle ve kısa süre eski yerinde durur. gizli: silinen satır (aynı yazıdan kaç tane vardı) */
	const bek = new Map(), gizli = new Map(); let bz = 0, once = null, hepsi = false;
	const maddeler = (s) => {
		const n = new Map(), l = s.m.map((q) => { const i = n.get(q.t) ?? 0; n.set(q.t, i + 1); return { ...q, k: `${q.t}\n${i}` }; });
		for (const [k, v] of gizli) if ((n.get(k.split('\n')[0]) ?? 0) < v) gizli.delete(k);
		return l.filter((q) => !gizli.has(q.k)).map((q) => { const b = bek.get(q.k); if (b?.bitti && b.ok === q.ok) bek.delete(q.k); return b && bek.has(q.k) ? { ...q, ham: b.ham, ok: b.ok, alt: b.bitti ? b.ok : b.alt } : { ...q, alt: q.ok }; });
	};
	const satir = (q) => { const { ad, n, b } = tutarAyir(q.t); return `<div class="liste-st" data-k="${esc(q.k)}"><button class="liste-r" data-t2="lt" data-a2="${esc(q.k)}" aria-pressed="${q.ok}"><i>${I('ok')}</i><span><u>${esc(ad)}</u></span>${b ? `<b>${fiyat(n, b)}</b>` : ''}</button><button class="liste-sil" data-t2="lx" data-a2="${esc(q.k)}" aria-label="${_t('{0} sil', esc(ad))}"><span>${_t('Sil')}</span></button></div>`; };
	const akey = (l) => JSON.stringify(l.map((q) => [q.k, q.ok])), DON = 6;
	const parca = (s) => {
		const m = maddeler(s), a = m.filter((q) => !q.alt), b = m.filter((q) => q.alt), ok = m.filter((q) => q.ok).length, n = m.length, tp = toplam(m.filter((q) => !q.ok).map((q) => q.t)), on = siklar(m, D.lsy[s.yol] ?? [], D.fm.le ?? '');
		return {
			us: ['us', JSON.stringify([s.yol, n - ok, LF().map((q) => [q.ad, q.m.length])]), `<div class="ch kay" data-kay="ls">${LF().map((q) => { const k = q === s ? n - ok : q.m.filter((z) => !z.ok).length; return go2('ls', q.yol, `${esc(q.ad)}${k ? ` <small>${k}</small>` : ''}`, q === s); }).join('')}<button class="ib" data-t2="lyy" aria-label="${_t('Yeni liste')}">${I('plus')}</button></div>`],
			oz: ['oz', JSON.stringify([ok, n, tp]), n ? `<div class="liste-oz"><p><strong class="liste-y">${ok}</strong><small>/${n}</small></p><p>${tp ? `<small>${_t('Toplam')}</small> <b class="liste-y">${tp}</b>` : ok === n ? `<small>${_t('Hepsi bitti')}</small>` : ''}</p></div><div class="liste-cz" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${ok}" aria-label="${_t('Tamamlanan')}"><i style="width:${ok / n * 100}%"></i></div>` : ''],
			fr: ['fr', s.yol, `<form data-form="liste" class="fr in">${inp('le', _t('Ekle'), 'enterkeyhint="done"')}<button class="ib" aria-label="${_t('Ekle')}">${I('plus')}</button></form>`],
			on: ['on', JSON.stringify(on), on.length ? `<div class="ch kay" data-kay="lo">${on.map((q) => go2('lon', q, `${I('plus')}${esc(q)}`)).join('')}</div>` : ''],
			ac: ['ac', akey(a), a.map(satir).join('') || (n ? '' : `<div class="liste-bos"><b>${_t('Liste boş')}</b><span>${_t('Yazdığın her satır notuna eklenir')}</span></div>`)],
			/* işaretlenen satır daha yerindeyken başlık gelir, satırlar kaymaz */
			bt: ['bt', String(!!ok), ok ? `<div class="liste-bas" data-k="#"><h3>${_t('Tamamlanan')}</h3><button data-t2="lsil" aria-label="${_t('Tamamlananları sil')}">${_t('Temizle')}</button></div>` : ''],
			al: ['al', akey(b) + hepsi, (hepsi ? b : b.slice(0, DON)).map(satir).join('') + (!hepsi && b.length > DON ? `<button class="sub liste-no" data-t2="lhp">${_t('Hepsini göster')}</button>` : '')],
		};
	};
	/* yeniden çizimden önce satırların yeri ve sayılar alınır, sonra aradaki fark oynatılır */
	const yakala = (s) => { const k = $('.liste-kok', ci); once = k && s && k.dataset.l === s.yol ? { yer: new Map($$('[data-k]', k).map((e) => [e.dataset.k, e.offsetTop])), sayi: $$('.liste-y', k).map((e) => [e, e.textContent]), en: $('.liste-cz i', k)?.style.width } : null; };
	const oynat = () => {
		const o = once; once = null; if (!o || calm.matches) return;
		$$('[data-k]', ci).forEach((e) => { const y = o.yer.get(e.dataset.k), d = y === undefined ? null : y - e.offsetTop; if (d === 0) return; const uz = d !== null && Math.abs(d) > 260; e.animate([{ transform: `translateY(${d === null ? -10 : uz ? Math.sign(d) * 90 : d}px)`, opacity: d === null || uz ? 0 : 1 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: YAY }); });
		$$('.liste-y', ci).forEach((e, i) => { const q = o.sayi[i]; if (!q || q[0] === e || q[1] === e.textContent) return; const y = e.textContent; yuvarla(e, q[1], y, parseFloat(y) >= parseFloat(q[1]) ? 1 : -1); });
		const z = $('.liste-cz i', ci); if (z && o.en && o.en !== z.style.width) z.animate([{ width: o.en }, { width: z.style.width }], { duration: 400, easing: YAY });
	};
	/* kutuya yazılırken panel yeniden çizilmez (odak gider), yalnız bölümler */
	const ciz = () => { const s = LS(); if (s && yaziyor() && $('.liste-kok', ci)?.dataset.l === s.yol) { yakala(s); taz(Object.values(parca(s))); oynat(); } else paint(); };
	V.liste = () => {
		const l = LF(), s = LS();
		if (D.fm.ly !== undefined || !s) return `<p class="sub">${l.length ? _t('Yeni listenin adı') : _t('İlk listeni aç. Kasanda bir not olur, Obsidian\'da da düzenleyebilirsin.')}</p>${form('listey', inp('ly', _t('Liste adı')), _t('Liste aç'))}<div class="liste-yn">${[_t('Alışveriş'), _t('İzlenecekler'), _t('Okunacaklar')].filter((q) => !l.some((z) => z.ad === q)).map((q) => `<button class="rw" data-t2="lyo" data-a2="${esc(q)}"><span>${q}</span>${I('plus')}</button>`).join('')}</div>${l.length ? `<div class="ch">${go2('lyx', '', _t('Vazgeç'))}</div>` : ''}`;
		yakala(s);
		const p = parca(s);
		return `<div class="liste-kok" data-l="${esc(s.yol)}">${bol(p.us)}<div class="liste-sol">${bol(p.oz)}${bol(p.fr)}${bol(p.on)}</div><div class="liste-sag">${bol(p.ac)}${bol(p.bt)}${bol(p.al)}<button class="sub liste-no" data-no="${esc(s.yol)}">${_t('Notu aç')}</button></div></div>`;
	};
	after.liste = oynat;
	val.liste = () => { const s = LS(); return s ? s.m.filter((q) => !q.ok).length + ' ' + s.ad : _t('Liste aç'); };
	const birak = () => { window.clearTimeout(bz); for (const b of bek.values()) b.bitti = true; };
	const yerles = () => { birak(); ciz(); /* not yazılamadıysa satır eski hâline döner */window.setTimeout(() => { if ([...bek].filter(([k, b]) => b.bitti && bek.delete(k)).length && x.tool() === 'liste') ciz(); }, 2500); };
	const isle = (s, q, ok) => {
		const b = bek.get(q.k) ?? { ham: q.ham, alt: q.alt, is: Promise.resolve() }; Object.assign(b, { ok, bitti: false }); bek.set(q.k, b);
		b.is = b.is.then(() => x.N.listeIsaret(s.yol, { ...q, ham: b.ham }, ok)).then(() => { b.ham = b.ham.replace(/^(\s*[-*+] \[).(\])/, `$1${ok ? 'x' : ' '}$2`); }, () => toast(_t('Kaydedilemedi')));
	};
	const bul = (k) => { const s = LS(); return s ? [s, maddeler(s).find((q) => q.k === k)] : []; };
	A.lt = (k) => {
		const [s, q] = bul(k); if (!q) return;
		isle(s, q, !q.ok); window.clearTimeout(bz);
		if (calm.matches) return yerles();
		const e = $$('.liste-st', ci).find((z) => z.dataset.k === k), m = maddeler(s);
		if (e) {
			$('.liste-r', e).setAttribute('aria-pressed', !q.ok);
			const b = [{ backgroundSize: '0% 1.5px' }, { backgroundSize: '100% 1.5px' }]; $('u', e).animate(q.ok ? b.reverse() : b, { duration: 260, easing: 'ease-out' });
			anahtar('ac', akey(m.filter((z) => !z.alt))); anahtar('al', akey(m.filter((z) => z.alt)) + hepsi);
		}
		/* art arda işaretlerken satırlar parmağın altından kaymasın */
		bz = window.setTimeout(yerles, 900); ciz();
	};
	const kaldir = (s, l) => {
		if (!l.length) return;
		for (const q of l) { gizli.set(q.k, s.m.filter((z) => z.t === q.t).length); if (q.ok && !(D.lsy[s.yol] ?? []).some((z) => kucuk(z[0]) === kucuk(q.t))) D.lsy[s.yol] = say(D.lsy[s.yol] ?? [], q.t, simdi()); }
		let g = [];
		/* not yazılamadıysa geri konacak satır da yoktur */
		const is = Promise.all(l.map((q) => bek.get(q.k)?.is)).then(async () => { const h = l.map((q) => ({ satir: q.satir, ham: bek.get(q.k)?.ham ?? q.ham })).sort((a, b) => a.satir - b.satir); for (const q of l) bek.delete(q.k); if (await x.N.listeTemizle(s.yol, h)) g = h; else { $('.liste-bil', c)?.remove(); gizli.clear(); ciz(); } }).catch(() => { gizli.clear(); toast(_t('Kaydedilemedi')); ciz(); });
		ciz(); window.setTimeout(() => { if (l.filter((q) => gizli.delete(q.k)).length) ciz(); }, 3000);
		bildir(l.length > 1 ? _t('{0} madde silindi', l.length) : _t('{0} silindi', tutarAyir(l[0].t).ad), () => is.then(() => g.length && x.N.listeGeri(s.yol, g)).then(() => { gizli.clear(); ciz(); }, () => toast(_t('Kaydedilemedi'))));
	};
	A.lx = (k) => { const [s, q] = bul(k); if (q) kaldir(s, [q]); };
	A.lsil = () => { const s = LS(); if (s) kaldir(s, maddeler(s).filter((q) => q.ok)); };
	A.lhp = () => { hepsi = true; ciz(); };
	const listeAc = (ad) => x.N.listeAc(ad).then((y) => { D.ls = y; delete D.fm.ly; paint(); }, () => toast(_t('Liste açılamadı')));
	A.ls = (y) => { D.ls = y; birak(); bek.clear(); gizli.clear(); hepsi = false; paint(); }; A.lyy = () => { D.fm.ly = ''; paint(); }; A.lyx = () => { delete D.fm.ly; paint(); }; A.lyo = listeAc;
	F.listey = () => { const n = (D.fm.ly || '').trim(); if (n) listeAc(n); else toast(_t('Bir ad yaz')); };
	const kutuBos = () => { D.fm.le = ''; const e = $('[data-fm=le]', ci); if (e) e.value = ''; };
	const sayildi = (s, t) => { D.lsy[s.yol] = say(D.lsy[s.yol] ?? [], t, simdi()); const v = new Set(LF().map((q) => q.yol)); for (const k of Object.keys(D.lsy)) if (!v.has(k)) delete D.lsy[k]; };
	const ekle = (s, t) => { sayildi(s, t); kutuBos(); return x.N.listeEkle(s.yol, t).then(() => { ciz(); $('[data-p=ac] .liste-st:last-child', ci)?.scrollIntoView({ block: 'nearest' }); }, () => toast(_t('Kaydedilemedi'))); };
	F.liste = () => { const t = (D.fm.le || '').trim(), s = LS(); if (t && s) void ekle(s, t); };
	/* öneri: tamamlananlarda duruyorsa ikinci bir satır yazılmaz, o satır yeniden açılır */
	A.lon = (ad) => { const s = LS(), q = s && maddeler(s).findLast((z) => z.ok && kucuk(z.t) === kucuk(ad)); if (!s) return; if (!q) return void ekle(s, ad); sayildi(s, ad); kutuBos(); isle(s, q, false); yerles(); };
	ci.addEventListener('input', (e) => { const k = e.target.dataset.fm, s = LS(); if (k === 'le' && s) { D.fm.le = e.target.value; taz([parca(s).on]); } });

	/* -------- sola kaydırınca silme; skorda yukarı aşağı kaydırma -------- */
	let kay = null, acik = null, yut = 0;
	const kapat = () => { acik?.style.removeProperty('--d'); acik = null; };
	ci.addEventListener('pointerdown', (e) => {
		if (acik && !acik.contains(e.target)) kapat();
		if (e.button) return;
		const o = e.target.closest('.liste-oy>button:not(.ib)'), r = e.target.closest('.liste-r')?.parentElement, g = e.target.closest('.liste-eg');
		kay = o ? { t: 'oy', i: +o.parentElement.dataset.oy, n: 0, r: o } : r ? { t: 'st', r, b: acik === r ? -88 : 0, d: 0 } : g ? { t: 'eg', r: g } : null;
		if (kay) Object.assign(kay, { x: e.clientX, y: e.clientY, id: e.pointerId, on: false });
		if (g) { kay.on = true; gez(e); }
	});
	ci.addEventListener('pointermove', (e) => {
		if (!kay || e.pointerId !== kay.id) return;
		const dx = e.clientX - kay.x, dy = e.clientY - kay.y, u = kay.t === 'oy' ? Math.abs(dy) : Math.abs(dx), v = kay.t === 'oy' ? Math.abs(dx) : Math.abs(dy);
		if (kay.t === 'eg') return gez(e);
		if (!kay.on) { if (v > 12 && v > u) { kay = null; return; } if (u < 10) return; kay.on = true; kay.r.setPointerCapture?.(e.pointerId); kay.r.classList.add('tut'); }
		if (kay.t === 'oy') { const n = Math.trunc(-dy / 26); if (n !== kay.n) { const k = kay; k.oldu = artir(k.i, (n - k.n) * adim(), k.oldu); k.n = n; navigator.vibrate?.(6); } return; }
		kay.d = Math.min(0, kay.b + dx); kay.r.style.setProperty('--d', kay.d + 'px'); kay.r.classList.toggle('tam', -kay.d > kay.r.offsetWidth * .5);
	});
	const birakti = (e, ip) => {
		const q = kay; if (!q || e.pointerId !== q.id) return; kay = null;
		if (q.t === 'eg') return void ($('.liste-eg', ci) && durumYaz());
		q.r.classList.remove('tut', 'tam'); if (!q.on) return; yut = performance.now();
		if (q.t !== 'st') return;
		if (!ip && -q.d > q.r.offsetWidth * .5) { q.r.setCssProps({ '--d': '-100%' }); A.lx(q.r.dataset.k); x.N.aracVeri(D); } else if (!ip && q.d < -44) { acik = q.r; q.r.setCssProps({ '--d': '-88px' }); } else { q.r.style.removeProperty('--d'); acik = null; }
	};
	ci.addEventListener('pointerup', (e) => birakti(e, false)); ci.addEventListener('pointercancel', (e) => birakti(e, true));
	/* kaydırmanın sonunda gelen dokunuş sayılmaz */
	ci.addEventListener('click', (e) => { if (e.detail && performance.now() - yut < 120) { e.stopPropagation(); e.preventDefault(); } else if (acik && e.target.closest('.liste-r')) { e.stopPropagation(); kapat(); } }, true);
	ci.addEventListener('keydown', (e) => { const o = e.target.closest?.('.liste-oy>button'); if (o && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); artir(+o.parentElement.dataset.oy, (e.key === 'ArrowUp' ? 1 : -1) * adim()); x.N.aracVeri(D); } });

	/* -------- skor: D.sk [[ad, sayı]], D.skg geçmiş, D.skh hedef, D.ska adım, D.sks son oyunlar, D.sko sıfırlanan oyun -------- */
	const ADIM = [1, 5, 10], ilkS = () => [[_t('Biz'), 0], [_t('Onlar'), 0]];
	D.sk = oyuncular(D.sk, ilkS()); D.skg = hamleler(D.skg, D.sk.length); D.sks = (Array.isArray(D.sks) ? D.sks : []).filter((q) => Array.isArray(q) && Array.isArray(q[1])).slice(0, 5); D.skh = Number(D.skh) > 0 ? Math.floor(Number(D.skh)) : 0;
	const adim = () => (ADIM.includes(D.ska) ? D.ska : 1), adi = (i, l = D.sk) => l[i]?.[0].trim() || _t('{0}. oyuncu', i + 1), sayilar = () => D.sk.map((q) => q[1]);
	let sonN = null, onS = null, cizim = 0;
	const durum = () => { const l = sayilar(), [b, f] = onde(l), u = D.skh ? l.findIndex((n) => n >= D.skh && n === Math.max(...l)) : -1; return u >= 0 ? _t('{0} hedefe ulaştı', adi(u)) : l.every((n) => !n) && !D.skg.length ? _t('Dokununca artar, aşağı kaydırınca azalır') : b < 0 ? _t('Berabere') : _t('{0} {1} önde', adi(b), f); };
	const gecen = () => { const g = D.skg, m = g.length ? Math.floor((g.at(-1)[2] - g[0][2]) / 60) : 0; return m < 1 ? '' : m < 60 ? _t('{0} dk', m) : _t('{0} sa {1} dk', Math.floor(m / 60), m % 60); };
	const egri = () => {
		const p = noktalar(D.sk, D.skg, D.skh), [b] = onde(sayilar()), s = (i) => (b < 0 || i === b ? 'on' : ''), e = ayir(p.y.map((y) => y.at(-1)), .2);
		return `<div class="liste-eg"><div><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="sf" d="M0 ${(p.s * 100).toFixed(2)}H100"/>${p.h === null ? '' : `<path class="hd_" d="M0 ${(p.h * 100).toFixed(2)}H100"/>`}${p.y.map((y, i) => `<path class="${s(i)}" data-e="${i}" d="${yol(p.x, y)}"/>`).join('')}</svg>${p.y.map((y, i) => `<i class="${s(i)}" data-e="${i}" style="top:${(y.at(-1) * 100).toFixed(2)}%"></i><b class="${s(i)}" data-e="${i}" style="top:${(e[i] * 100).toFixed(2)}%">${esc(adi(i))}</b>`).join('')}${p.h === null ? '' : `<small style="top:${(p.h * 100).toFixed(2)}%">${D.skh}</small>`}<u hidden></u></div></div>`;
	};
	const oyun = (q, i) => { const [b] = onde(sayilar()), y = sy(q[1]); return `<div class="liste-oy ${i === b ? 'on' : b >= 0 ? 'ger' : ''}" data-oy="${i}"><input data-fm="@sk${i}" aria-label="${_t('Oyuncu adı')}" value="${esc(q[0])}" autocomplete="off" maxlength="24"><button data-t2="skp" data-a2="${i},1" aria-label="${_t('{0} artır', esc(adi(i)))}, ${y}"><span class="liste-y" style="--n:${Math.max(2, y.length)}">${y}</span></button><button class="ib" data-t2="skp" data-a2="${i},-1" aria-label="${_t('{0} azalt', esc(adi(i)))}">${I('minus')}</button></div>`; };
	const skParca = () => {
		const geri = D.skg.length || D.sko, bos = !D.skg.length && sayilar().every((n) => !n), tr = (t) => new Date(t * 1e3).toLocaleDateString(yer(), { day: 'numeric', month: 'short' });
		return {
			sy: ['sy', JSON.stringify([D.sk]), `<div class="liste-oyl n${D.sk.length}">${D.sk.map(oyun).join('')}</div>`],
			eg: ['eg', JSON.stringify([D.sk, D.skg.length, D.skh]), `<p class="liste-du"><b>${esc(durum())}</b><span>${gecen()}</span></p>${D.skg.length ? egri() : ''}`],
			dg: ['dg', JSON.stringify([!!geri, bos]), `<div class="tb"><button data-t2="sku" ${geri ? '' : 'disabled'}>${_t('Geri al')}</button><button data-t2="sks" ${bos ? 'disabled' : ''}>${_t('Sıfırla')}</button></div>`],
			ay: ['ay', JSON.stringify([D.sk.length, adim()]), `<div class="rw"><span>${_t('Kişi')}</span><div class="stp"><button data-t2="skc" aria-label="${_t('Kişi çıkar')}" ${D.sk.length > 2 ? '' : 'disabled'}>${I('minus')}</button><output>${D.sk.length}</output><button data-t2="ske" aria-label="${_t('Kişi ekle')}" ${D.sk.length < 6 ? '' : 'disabled'}>${I('plus')}</button></div></div><div class="rw"><span>${_t('Adım')}</span><div class="ch">${ADIM.map((n) => go2('ska', n, '+' + n, adim() === n)).join('')}</div></div><label class="rw"><span>${_t('Hedef puan')}</span><input class="liste-hp" data-fm="skh" inputmode="numeric" maxlength="5" placeholder="–" value="${D.skh || ''}" autocomplete="off"></label>`],
			so: ['so', JSON.stringify(D.sks), D.sks.length ? `<h3>${_t('Son oyunlar')}</h3>${D.sks.map(([t, l]) => { const s = oyuncular(l, ilkS()), [b] = onde(s.map((q) => q[1])); return `<div class="rw liste-ge"><span>${s.map((q, i) => (i === b ? `<b>${esc(adi(i, s))} ${sy(q[1])}</b>` : `${esc(adi(i, s))} ${sy(q[1])}`)).join(' <i></i> ')}</span><small>${tr(t)}</small></div>`; }).join('')}` : ''],
		};
	};
	V.skor = () => { const l = $$('.liste-oy .liste-y', ci); onS = l.length === D.sk.length ? l.map((e) => [e, e.textContent]) : null; const p = skParca(); return `<div class="liste-sk">${bol(p.sy)}<div>${bol(p.eg)}${bol(p.dg)}${bol(p.ay)}${bol(p.so)}</div></div>`; };
	/* eğri yeni adıma yumuşak geçer: eski noktalar yeni yerlerine kayar */
	const egriOynat = () => {
		const e = $('.liste-eg', ci), p = e && noktalar(D.sk, D.skg, D.skh), o = sonN; window.cancelAnimationFrame(cizim); sonN = p || null;
		if (!e || !o || calm.matches || o.y.length !== p.y.length || (o.x.length === p.x.length && JSON.stringify(o.y) === JSON.stringify(p.y))) return;
		const t0 = performance.now(), M = o.x.length - 1, L = p.y.map((_, i) => $$(`[data-e="${i}"]`, e)), et = L.map((l) => parseFloat(l[2].style.top)), et0 = ayir(o.y.map((y) => y.at(-1)), .2);
		const kare = (t) => {
			if (!e.isConnected) return;
			const f = Math.min(1, (t - t0) / 320), k = 1 - (1 - f) ** 3, ar = (a, b) => a + (b - a) * k, X = p.x.map((v, j) => ar(o.x[Math.min(j, M)], v));
			p.y.forEach((y, i) => { const Y = y.map((v, j) => ar(o.y[i][Math.min(j, M)], v)); L[i][0].setAttribute('d', yol(X, Y)); L[i][1].style.top = Y.at(-1) * 100 + '%'; L[i][2].style.top = ar(et0[i] * 100, et[i]) + '%'; });
			if (f < 1) cizim = window.requestAnimationFrame(kare);
		};
		kare(t0);
	};
	after.skor = () => { const o = onS; onS = null; if (o) $$('.liste-oy .liste-y', ci).forEach((e, i) => { if (o[i][0] !== e && o[i][1] !== e.textContent) { const y = e.textContent; yuvarla(e, o[i][1], y, Number(y.replace('−', '-')) >= Number(o[i][1].replace('−', '-')) ? 1 : -1, calm.matches); } }); egriOynat(); };
	const durumYaz = () => { const e = $('.liste-du b', ci), u = $('.liste-eg u', ci); if (e) e.textContent = durum(); if (u) u.hidden = true; };
	/* eğride parmak gezdirince o anki sayılar */
	const gez = (e) => { const k = $('.liste-eg>div', ci), u = k && $('u', k); if (!u) return; const r = k.getBoundingClientRect(), a = adimlar(sayilar(), D.skg), i = Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (a.length - 1)); u.hidden = false; u.style.left = i / Math.max(1, a.length - 1) * 100 + '%'; $('.liste-du b', ci).textContent = a[i].map((n, j) => `${adi(j)} ${sy(n)}`).join(', '); };
	/* sayı yerinde değişir, panel yeniden çizilmez: art arda dokunuş ve süren kaydırma bozulmaz. ayni: aynı kaydırma tek hamledir */
	const skTaz = () => { const p = skParca(), [b] = onde(sayilar()); $$('.liste-oy', ci).forEach((e, i) => { e.classList.toggle('on', i === b); e.classList.toggle('ger', b >= 0 && i !== b); }); anahtar('sy', p.sy[1]); taz([p.eg, p.dg, p.so]); egriOynat(); };
	const artir = (i, n, ayni) => {
		const q = D.sk[i], g = D.skg, o = g.at(-1), e = $(`[data-oy="${i}"] .liste-y`, ci); if (!q || !n) return;
		q[1] += n; if (ayni && o?.[0] === i) { o[1] += n; o[2] = simdi(); if (!o[1]) g.pop(); } else g.push([i, n, simdi()]); if (g.length > HAMLE) g.shift();
		if (e) { const y = sy(q[1]); e.style.setProperty('--n', Math.max(2, y.length)); yuvarla(e, e.textContent, y, n, calm.matches); e.parentElement.setAttribute('aria-label', `${_t('{0} artır', adi(i))}, ${y}`); }
		skTaz(); if (kay?.t === 'oy') x.N.aracVeri(D);
		return !ayni || g.at(-1) === o;
	};
	const cop = () => D.sk.map((q) => [...q]);
	A.skp = (a) => { const [i, n] = a.split(',').map(Number); artir(i, n * adim()); };
	const donus = () => { const o = D.sko; if (!o) return; if (D.sks[0]?.[0] === o.t) D.sks.shift(); D.sk = oyuncular(o.sk, ilkS()); D.skg = hamleler(o.g, D.sk.length); delete D.sko; paint(); };
	A.sku = () => { const o = D.skg.pop(); if (!o) return donus(); D.sk[o[0]][1] -= o[1]; paint(); };
	A.sks = () => { if (!D.skg.length && sayilar().every((n) => !n)) return; const t = simdi(); D.sko = { t, sk: cop(), g: D.skg }; D.sks = [[t, cop()], ...D.sks].slice(0, 5); D.sk = D.sk.map((q) => [q[0], 0]); D.skg = []; paint(); bildir(_t('Skor sıfırlandı'), donus); };
	A.ske = () => { if (D.sk.length < 6) D.sk.push([_t('{0}. oyuncu', D.sk.length + 1), 0]); paint(); };
	A.skc = () => { if (D.sk.length < 3) return; const sk = cop(), g = D.skg, [ad, n] = D.sk.pop(); D.skg = hamleler(g, D.sk.length); paint(); if (n) bildir(_t('{0} çıkarıldı', ad.trim() || _t('{0}. oyuncu', sk.length)), () => { D.sk = sk; D.skg = g; paint(); }); };
	A.ska = (n) => { D.ska = +n; paint(); };
	ci.addEventListener('input', (e) => { if (e.target.dataset.fm !== 'skh') return; const n = Math.floor(Number(e.target.value.replace(/\D/g, ''))); D.skh = n > 0 ? n : 0; taz([skParca().eg]); egriOynat(); });
	for (let i = 0; i < 6; i++) Q['sk' + i] = () => { taz([skParca().eg]); };
	val.skor = () => sayilar().slice(0, 3).join(' - ');
	return { LS, ayril() { birak(); kapat(); kay = null; hepsi = false; } };
}
