/* Hesap makinesi ve çevirici: ekran ve hareket. İşlem ve kur geçmişinin okunması ../veri/hesap.ts içindedir. */
import { _t, ingilizce, yer } from '../dil.ts';
import { dilim, goster, hesapla, islemli, seriOku, seriUrl, tusla } from '../veri/hesap.ts';
import { htmlYaz } from '../cizim.js';
const YAY = 'cubic-bezier(.2,.9,.3,1)', COK = 20;
/* son: kalıcı araç verisi D'de, yazılmakta olan işlem S.hx'te durur; S.hz: sonuç az önce çıktı */
export function hesap({ x, D, V, A, Q, val, after, num }) {
	const { S, c, $, $$, esc, paint, toast, calm } = x, doc = c.ownerDocument, tr = () => !ingilizce(), yaz_ = (t) => goster(t, tr());

	/* ---- sayı geçişi: yalnız değişen basamaklar yerine oturur. Yazının kendisi hemen değişir. ---- */
	const yuvar = (el, t) => {
		const o = el.textContent;
		if (o === t) return;
		el.textContent = t;
		if (calm.matches || !o || !t) return;
		let i = 0;
		while (i < t.length && t[i] === o[i]) i++;
		if (i === t.length) return;
		const ek = [...t.slice(i)].map((h) => { const s = doc.createElement('span'); s.className = 'hesap-h'; s.textContent = h; return s; });
		el.replaceChildren(t.slice(0, i), ...ek);
		let a;
		ek.forEach((s, k) => { a = s.animate([{ opacity: 0, transform: 'translateY(.36em)' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: Math.min(k, 9) * 16, easing: YAY, fill: 'backwards' }); });
		a.onfinish = () => { if (el.contains(ek[0])) el.textContent = t; };
	};
	/* yazı kutuya sığana dek küçülür; ölçü tuvalde alınır, sayfa yeniden dizilmez */
	const tuval = doc.createElement('canvas').getContext('2d');
	const sigdir = (el, t, enCok, enAz, pay = 0) => {
		const g = getComputedStyle(el), en = el.clientWidth - pay;
		tuval.font = `${g.fontWeight} 100px ${g.fontFamily}`;
		/* rakamlar ekranda eşit enlidir */ const w = tuval.measureText(t.replace(/\d/g, '0')).width - t.length * 3;
		el.style.fontSize = Math.max(enAz, Math.min(enCok, en > 0 && w > 0 ? Math.floor(en / w * 98) : enCok)) + 'px';
	};

	/* ---------------------------------------------------------------- hesap makinesi */
	const GEC = () => (Array.isArray(D.hsl) ? D.hsl : []).filter((q) => Array.isArray(q) && typeof q[0] === 'string' && typeof q[1] === 'string');
	const TUS = ['C', '⌫', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', ',', '±', '='];
	const AD = () => ({ C: _t('Temizle'), '⌫': _t('Sil'), '%': _t('Yüzde'), '÷': _t('Böl'), '×': _t('Çarp'), '−': _t('Çıkar'), '+': _t('Topla'), '±': _t('Artı eksi'), '=': _t('Eşittir') });
	const SILGI = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h10a1.500 1.500 0 011.500 1.500v9A1.500 1.500 0 0119 18H9l-5.500-6zM11.500 9.700l4.600 4.600M16.100 9.700l-4.600 4.600"/></svg>', KOPYA = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="8.500" y="8.500" width="11.500" height="11.500" rx="2.500"/><path d="M15.500 8.500V6.500A2.500 2.500 0 0013 4H6.500A2.500 2.500 0 004 6.500V13a2.500 2.500 0 002.500 2.500h2"/></svg>';
	let hata = 0, seritte = null, yut = 0, bekle = 0;
	/* yazarken alttaki satır: işlem varsa sonucu */
	const canli = () => (hata ? _t('Tanımsız') : !S.hz && islemli(S.hx) ? ((r) => (r === null ? '' : '= ' + yaz_(r)))(hesapla(S.hx)) : '');
	const elde = () => (S.hz ? S.hx : hesapla(S.hx));
	const serit = () => { const l = GEC(); return l.length ? `<button class="hesap-gs" data-t2="hssil">${_t('Geçmişi sil')}</button>${l.map((q, i) => `<button class="hesap-g${!i && S.hz ? ' son' : ''}" data-t2="hsg" data-a2="${i}"><span>${esc(yaz_(q[0]))}</span><b><i>=</i>${esc(yaz_(q[1]))}</b></button>`).reverse().join('')}` : ''; };
	V.hesap = () => { const ad = AD(); return `<div class="hesap-kok" tabindex="-1"><div class="hesap-ek"><div class="hesap-s">${serit()}</div><output class="hesap-x">${esc(yaz_(S.hx)) || '0'}</output><div class="hesap-a"><button data-t2="hskp" aria-label="${_t('Sonucu kopyala')}">${KOPYA}</button><span class="hesap-c">${esc(canli())}</span></div></div><div class="hesap-t" data-sabit="hesap-t">${TUS.map((k) => `<button data-t2="hsk" data-a2="${k}" class="${/[÷×−+=]/.test(k) ? 'op' : ''}" ${/[÷×−+]/.test(k) ? 'aria-pressed="false"' : ''} ${ad[k] ? `aria-label="${ad[k]}"` : ''}>${k === '⌫' ? SILGI : k === ',' && !tr() ? '.' : k}</button>`).join('')}</div></div>`; };
	const kopyaGoster = () => $('.hesap-a button', c)?.toggleAttribute('data-yok', elde() === null || !(S.hz || islemli(S.hx)));
	/* yalnız ekran satırları değişir: tuş takımı yerinde kaldığı için parmağın altındaki tuşun yanıtı kesilmez */
	const ciz = (gecis = true) => {
		const e = $('.hesap-x', c), a = $('.hesap-c', c);
		if (!e) return;
		const t = yaz_(S.hx) || '0';
		sigdir(e, t, 60, 21);
		if (gecis) { yuvar(e, t); yuvar(a, canli()); } else { e.textContent = t; a.textContent = canli(); }
		e.scrollLeft = e.scrollWidth;
		$$('.hesap-t [aria-pressed]', c).forEach((b) => b.setAttribute('aria-pressed', String(!S.hz && S.hx.endsWith(b.dataset.a2))));
		$('.hesap-g.son', c)?.classList.toggle('son', !!S.hz);
		kopyaGoster();
	};
	const esit = () => {
		/* = üst üste: son işlem yinelenir, 5+3 = = → 11 */
		const once = S.hz && seritte ? S.hx + (/[+−×÷]−?[\d,]+%?$/.exec(seritte)?.[0] ?? '') : S.hx, r = hesapla(once);
		if (r === null) { if (once && !/^−?$/.test(once)) { hata = 1; ciz(); const e = $('.hesap-x', c); if (!calm.matches) e?.animate([0, -7, 6, -4, 2, 0].map((q) => ({ transform: `translateX(${q}px)` })), { duration: 340 }); } return; }
		if (!islemli(once)) return;
		const temiz = once.replace(/[+−×÷]$/, '');
		if (!islemli(temiz)) return;
		D.hsl = [[temiz, r], ...GEC()].slice(0, COK);
		S.hx = r; S.hz = 1; seritte = temiz;
		const e = $('.hesap-x', c), s = $('.hesap-s', c);
		if (!e) return;
		ciz(false);
		htmlYaz(s, serit()); s.scrollTop = s.scrollHeight;
		if (calm.matches) return;
		/* işlem şeride çıkar, alttaki canlı sonuç büyüyerek yerine geçer */
		const o = { duration: 340, easing: YAY }, l = [...s.children], n = l.pop();
		e.animate([{ transform: 'translateY(46px) scale(.4)', opacity: .7 }, { transform: 'none', opacity: 1 }], o);
		n?.animate([{ transform: 'translateY(40px) scale(1.9)', opacity: .9 }, { transform: 'none', opacity: 1 }], o);
		l.slice(-7).forEach((q) => q.animate([{ transform: 'translateY(44px)' }, { transform: 'none' }], o));
	};
	const bas = (k) => {
		hata = 0;
		if (k === '=') return esit();
		const y = tusla(S.hx, k, !!S.hz);
		if (y === S.hx && k !== '=' && !S.hz) { ciz(); return; }
		S.hx = y; S.hz = 0; seritte = null;
		ciz();
	};
	A.hsk = (k) => { if (yut && k === '⌫') { yut = 0; return; } bas(k); };
	/* yarım kalan işleme geçmişteki sonuç eklenir, yoksa işlemin kendisi geri gelir */
	A.hsg = (i) => { const q = GEC()[+i]; if (!q) return; hata = 0; S.hx = /[+−×÷]$/.test(S.hx) && !S.hz ? S.hx + q[1] : q[0]; S.hz = 0; seritte = null; ciz(); };
	A.hssil = () => { D.hsl = []; const s = $('.hesap-s', c), son = () => { htmlYaz(s, ''); }; if (calm.matches || !s) return s && son(); s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-out' }).onfinish = son; };
	A.hskp = async () => {
		const r = elde();
		if (r === null) return;
		try { await navigator.clipboard.writeText((tr() ? r : r.replace(',', '.')).replace('−', '-')); toast(_t('Kopyalandı')); } catch { toast(_t('Kopyalanamadı')); }
	};
	val.hesap = () => yaz_((S.hx && (elde() ?? S.hx)) || GEC()[0]?.[1] || '') || '0';
	let kay = null;
	after.hesap = () => {
		const s = $('.hesap-s', c), t = $('.hesap-t', c);
		ciz(false);
		/* arka plan yenilemesi şeridi okurken başa sarmasın */
		s.scrollTop = kay ?? s.scrollHeight;
		s.addEventListener('scroll', () => { kay = s.scrollHeight - s.clientHeight - s.scrollTop < 4 ? null : s.scrollTop; }, { passive: true });
		const bit = () => { window.clearTimeout(bekle); $('.bas', t)?.classList.remove('bas'); };
		/* tuş takımı yenilemede olduğu gibi kalır (data-sabit), bir kez bağlanır */
		if (!t.bagli) {
			t.bagli = 1;
			t.addEventListener('pointerdown', (e) => {
				const b = e.target.closest('button');
				bit(); yut = 0;
				if (!b) return;
				b.classList.add('bas');
				if (b.dataset.a2 === '⌫') bekle = window.setTimeout(() => { yut = 1; navigator.vibrate?.(12); bas('C'); }, 450);
			});
			for (const o of ['pointerup', 'pointercancel', 'pointerleave']) t.addEventListener(o, bit);
			t.addEventListener('contextmenu', (e) => e.preventDefault());
		}
		/* bilgisayarda klavyeyle yazılabilsin; panel açılırken henüz görünmez, odak bir an sonra verilir */
		if (matchMedia('(hover:hover) and (pointer:fine)').matches && !c.contains(doc.activeElement)) window.setTimeout(() => { if (x.tool() === 'hesap') $('.hesap-kok', c)?.focus({ preventScroll: true }); }, 0);
	};
	const KLAVYE = { '*': '×', x: '×', '/': '÷', '-': '−', '.': ',', Enter: '=', Backspace: '⌫', Delete: 'C', c: 'C' };
	c.addEventListener('keydown', (e) => {
		if (x.tool() !== 'hesap' || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
		const k = KLAVYE[e.key] ?? e.key;
		if (!TUS.includes(k) || (e.key === 'Enter' && e.target.closest('button') && !e.target.closest('.hesap-t'))) return;
		e.preventDefault(); bas(k); x.N.aracVeri(D);
		const b = $$('.hesap-t button', c).find((q) => q.dataset.a2 === k);
		b?.classList.add('bas'); window.setTimeout(() => b?.classList.remove('bas'), 90);
	});

	/* ---------------------------------------------------------------- çevirici */
	const PAD = { BTC: 'Bitcoin', ETH: 'Ethereum', XAU: _t('Gram altın') }, pad = new Intl.DisplayNames([yer()], { type: 'currency' }), padi = (k) => { if (PAD[k]) return PAD[k]; try { return pad.of(k) || k; } catch { return k; } };
	const BR = [[_t('Para'), null], [_t('Uzunluk'), { mm: .001, cm: .01, m: 1, km: 1e3, inç: .0254, fit: .3048, yarda: .9144, mil: 1609.344, 'deniz mili': 1852 }], [_t('Ağırlık'), { mg: 1e-6, g: .001, kg: 1, ton: 1e3, ons: .028349523, libre: .45359237 }], [_t('Sıcaklık'), { '°C': 1, '°F': 1, K: 1 }], [_t('Hacim'), { ml: .001, litre: 1, 'm³': 1e3, 'su bardağı': .2, 'yemek kaşığı': .015, 'çay kaşığı': .005, galon: 3.785411784 }], [_t('Alan'), { 'm²': 1, dönüm: 1e3, hektar: 1e4, 'km²': 1e6, 'fit²': .09290304, akre: 4046.8564224 }], [_t('Hız'), { 'km/sa': 1 / 3.6, 'm/sn': 1, 'mil/sa': .44704, knot: .514444 }], [_t('Zaman'), { saniye: 1, dakika: 60, saat: 3600, gün: 86400, hafta: 604800, yıl: 31557600 }], [_t('Veri'), { KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12 }]];
	const CV0 = [['USD', 'TRY'], ['cm', 'inç'], ['kg', 'libre'], ['°C', '°F'], ['litre', 'su bardağı'], ['m²', 'dönüm'], ['km/sa', 'mil/sa'], ['saat', 'dakika'], ['GB', 'MB']];
	D.cv ??= { t: 0, n: '1', s: CV0.map((q) => [...q]) };
	const toC = { '°C': (v) => v, '°F': (v) => (v - 32) / 1.8, K: (v) => v - 273.15 }, frC = { '°C': (v) => v, '°F': (v) => v * 1.8 + 32, K: (v) => v + 273.15 };
	const kur = () => { const k = x.v().kur; return k ? { ...k.tl, ...(k.altin ? { XAU: k.altin } : {}) } : null; };
	const cevir = (n, a, b, k = D.cv.t ? null : kur()) => { const t = D.cv.t; if (!Number.isFinite(n)) return null; if (t === 0) return k?.[a] && k[b] ? n * k[a] / k[b] : null; if (t === 3) return frC[b](toC[a](n)); return n * BR[t][1][a] / BR[t][1][b]; };
	const bic = (v, p = D.cv.t === 0) => { if (v === null) return '–'; if (p) return v.toLocaleString(yer(), Math.abs(v) >= 1 || v === 0 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumSignificantDigits: 4 }); v = +v.toPrecision(12); return v.toLocaleString(yer(), Math.abs(v) < 1 ? { maximumSignificantDigits: 6 } : { maximumFractionDigits: Math.abs(v) < 1e3 ? 4 : 3 }); };
	const birim = (q) => (D.cv.t ? _t(q) : q);
	const cvs = (i) => {
		const t = D.cv.t, s = D.cv.s[t][i], k = t ? null : kur(), o = (a) => a.map((q) => `<option value="${esc(q)}" ${q === s ? 'selected' : ''}>${esc(t ? _t(q) : q + ' · ' + padi(q))}</option>`).join('');
		let g;
		if (t) g = o(Object.keys(BR[t][1]));
		else { const h = Object.keys(k), z = ['TRY', 'USD', 'EUR', 'GBP', 'XAU'].filter((q) => h.includes(q)), d = h.filter((q) => !z.includes(q)).sort((a, b) => padi(a).localeCompare(padi(b), yer())); g = `<optgroup label="${_t('Sık kullanılan')}">${o(z)}</optgroup><optgroup label="${_t('Hepsi')}">${o(d)}</optgroup>`; }
		return `<label class="hesap-br"><b>${esc(birim(s))}<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg></b>${t ? '' : `<small>${esc(padi(s))}</small>`}<select data-cv="${i}" aria-label="${i ? _t('Hedef birim') : _t('Çevrilen birim')}">${g}</select></label>`;
	};
	const metin = () => { const t = D.cv.t, [a, b] = D.cv.s[t], bir = (p, q) => { const v = cevir(1, p, q); return v === null ? '' : `1 ${birim(p)} = ${bic(v)} ${birim(q)}`; }; return { o: bic(cevir(num(D.cv.n), a, b)), n: bir(a, b), r: a === b ? '' : bir(b, a) }; };
	/* aynı tutarın öteki karşılıkları; dokunulan, hedef olur */
	const digerleri = () => { const t = D.cv.t, s = D.cv.s[t]; if (t) return Object.keys(BR[t][1]).filter((q) => !s.includes(q)); const k = kur() ?? {}; return (tr() ? ['TRY', 'USD', 'EUR', 'XAU', 'GBP', 'CHF', 'SAR', 'JPY'] : ['USD', 'EUR', 'GBP', 'TRY', 'JPY', 'CHF', 'XAU', 'CAD']).filter((q) => k[q] && !s.includes(q)).slice(0, 5); };
	const listeSat = () => { const a = D.cv.s[D.cv.t][0], n = num(D.cv.n), k = D.cv.t ? null : kur(); return digerleri().map((q) => `<button class="hesap-l" data-t2="cvh" data-a2="${esc(q)}"><span>${esc(birim(q))}${D.cv.t ? '' : `<small>${esc(padi(q))}</small>`}</span><b data-yv="${esc(q)}">${bic(cevir(n, a, q, k))}</b></button>`).join(''); };

	/* ---- kur geçmişi ---- */
	const GUN = 864e5, ONS = 31.1034768;
	/** Bir çiftin serisi günde bir kez, yalnız bu ekran açıkken sorulur. Değerli olan başa alınır: iki yön aynı kaydı kullanır ve küçük kur yuvarlanmaz. */
	const seri = (a, b) => {
		const k = kur();
		if (a === b || !k?.[a] || !k[b]) return null;
		const ters = k[a] < k[b] || (k[a] === k[b] && a > b), [p, q] = ters ? [b, a] : [a, b];
		const s = x.N.kartOku(`doviz/${p}-${q}`, { taze: GUN, omur: 10 * GUN, bekle: 6e5, bicim: 1 }, async (al) => seriOku(await al(seriUrl(p, q, new Date(Date.now() - 92 * GUN).toISOString().slice(0, 10)), { bos: [404, 422] })));
		/* kaynak altını ons, ekran gram verir */
		return { ...s, ters, kat: (a === 'XAU' ? 1 / ONS : 1) * (b === 'XAU' ? ONS : 1) };
	};
	const tarih = (g, o = { day: 'numeric', month: 'short' }) => new Date(g + 'T12:00:00Z').toLocaleDateString(yer(), { ...o, timeZone: 'UTC' });
	const oran = (v) => Math.abs(v).toLocaleString(yer(), { style: 'percent', maximumFractionDigits: Math.abs(v) < .01 ? 2 : 1 });
	const ok = (v) => (v ? `<svg viewBox="0 0 10 9" aria-hidden="true"><path d="${v > 0 ? 'M5 .8L9.600 8.500H.4z' : 'M5 8.200L.4 .5h9.200z'}"/></svg>` : '');
	const egri = () => {
		if (D.cv.t) return '';
		const [a, b] = D.cv.s[0], s = seri(a, b), gun = D.cv.g === 30 ? 30 : 90;
		if (!s || (s.deger && !s.deger.g.length)) return '';
		const d = s.deger && dilim(s.deger, gun, s.ters, s.kat);
		if (!d) return s.deger ? '' : `<div class="hesap-e" data-hse="${a}${b}${s.hata ? 'x' : ''}"><div class="hesap-e0">${s.hata ? `<span>${_t('Geçmiş kurlar şu an alınamıyor')}</span><button data-t2="cvy">${_t('Yeniden dene')}</button>` : `<i role="status" aria-label="${_t('Yükleniyor')}"></i>`}</div></div>`;
		const z = d.g.map((q) => Date.parse(q)), enAz = Math.min(...d.d), enCok = Math.max(...d.d), aralik = enCok - enAz, W = 300, H = 100;
		const n = d.d.map((v, i) => [(z[i] - z[0]) / (z.at(-1) - z[0]) * W, aralik ? (enCok - v) / aralik * H : H / 2]), yol = 'M' + n.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L'), f = +((d.d.at(-1) - d.d[0]) / d.d[0]).toFixed(4);
		const ozet = f ? (f > 0 ? _t('Son {0} günde {1} arttı, en düşük {2}, en yüksek {3}', gun, oran(f), bic(enAz), bic(enCok)) : _t('Son {0} günde {1} azaldı, en düşük {2}, en yüksek {3}', gun, oran(f), bic(enAz), bic(enCok))) : _t('Son {0} günde değişmedi', gun), kod = `${a}${b}${gun}-${s.zaman}`;
		return `<div class="hesap-e" data-hse="${kod}" data-sabit="${kod}" data-n="${esc(JSON.stringify([d.g, d.d, n.map((q) => [+(q[0] / W * 100).toFixed(2), +(q[1] / H * 100).toFixed(2)])]))}" data-b="${b}"><div class="hesap-eb"><p><small>${_t('Son {0} gün', gun)}</small><b class="hesap-ed">${ok(f)}${oran(f)}</b></p><div class="hesap-eg">${[30, 90].map((q) => `<button data-t2="cvg" data-a2="${q}" aria-pressed="${q === gun}">${_t('{0} gün', q)}</button>`).join('')}</div></div><div class="hesap-ec"><div class="hesap-ep" role="img" aria-label="${esc(ozet)}"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="hesap-dol" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><path d="${yol}V${H + 14}H0z" fill="url(#hesap-dol)"/><path class="hesap-yol" d="${yol}" pathLength="1"/></svg><u></u><i style="left:100%;top:${(n.at(-1)[1] / H * 100).toFixed(2)}%"></i></div><p class="hesap-en" aria-hidden="true"><span>${bic(enCok)}</span>${aralik ? `<span>${bic(enAz)}</span>` : ''}</p></div><p class="hesap-et"><span>${tarih(d.g[0])}</span><span>${tarih(d.g.at(-1))}</span></p></div>`;
	};
	/* parmak ya da fare eğrinin üstünde gezerken o günün kuru okunur */
	const gezdir = (e) => {
		if (!e?.dataset.n || e.bagli) return;
		e.bagli = 1;
		const [g, d, n] = JSON.parse(e.dataset.n), p = $('.hesap-ep', e), cz = $('u', p), nk = $('i', p), bas_ = $('small', e), dg = $('.hesap-ed', e), i0 = [bas_.textContent, dg.innerHTML, nk.style.cssText];
		let son = -1;
		const git = (ev) => {
			const r = p.getBoundingClientRect(), o = (ev.clientX - r.left) / r.width * 100;
			let i = 0;
			n.forEach((q, k) => { if (Math.abs(q[0] - o) < Math.abs(n[i][0] - o)) i = k; });
			if (i === son) return;
			son = i; e.classList.add('gez');
			cz.style.left = nk.style.left = n[i][0] + '%'; nk.style.top = n[i][1] + '%';
			bas_.textContent = tarih(g[i], { day: 'numeric', month: 'long', weekday: 'long' }); dg.textContent = `${bic(d[i])} ${e.dataset.b}`;
		};
		const birak = () => { if (son < 0) return; son = -1; e.classList.remove('gez'); bas_.textContent = i0[0]; htmlYaz(dg, i0[1]); nk.style.cssText = i0[2]; };
		p.addEventListener('pointerdown', (ev) => { p.setPointerCapture?.(ev.pointerId); git(ev); });
		p.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse' || p.hasPointerCapture(ev.pointerId)) git(ev); });
		for (const o of ['pointerup', 'pointercancel', 'pointerleave']) p.addEventListener(o, (ev) => { if (o !== 'pointerup' || ev.pointerType !== 'mouse') birak(); });
		if (calm.matches) return;
		const y = $('.hesap-yol', p), s = { duration: 620, easing: 'cubic-bezier(.4,0,.2,1)' };
		y.classList.add('hesap-ciz');
		y.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], s).onfinish = () => { y.classList.remove('hesap-ciz'); };
		$('path', p).animate([{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1 }], { duration: 900 });
		nk.animate([{ opacity: 0, scale: .2 }, { opacity: 1, scale: 1 }], { duration: 260, delay: 560, easing: YAY, fill: 'backwards' });
	};
	/* kutuda yazarken ekran yenilenmez; bu arada gelen eğri yerine konur */
	const egriTaze = () => { const e = $('.hesap-e', c); if (!e || e.dataset.n) return; const d = doc.createElement('div'); htmlYaz(d, egri()); const y = d.firstChild; if (!y) e.remove(); else if (y.dataset.hse !== e.dataset.hse) { e.replaceWith(y); gezdir(y); } };

	V.doviz = () => {
		const t = D.cv.t, k = x.v().kur, m = t || k ? metin() : null, l = m ? listeSat() : '';
		return `<div class="ch kay" data-kay="cv">${BR.map((q, i) => `<button data-t2="cvt" data-a2="${i}" aria-pressed="${t === i}">${q[0]}</button>`).join('')}</div>${m ? `<div class="hesap-iki"><div><div class="hesap-cv"><div>${cvs(0)}<input data-fm="@cv" inputmode="${t === 3 ? 'text' : 'decimal'}" aria-label="${_t('Tutar')}" value="${esc(D.cv.n)}" autocomplete="off" enterkeyhint="done"></div><button data-t2="cvd" aria-label="${_t('Birimleri yer değiştir')}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 19.500v-15M4.500 8L8 4.500 11.500 8M16 4.500v15M12.500 16l3.500 3.500 3.500-3.500"/></svg></button><div>${cvs(1)}<output data-cvo>${m.o}</output></div></div><p class="hesap-bi"><span data-cvn>${esc(m.n)}</span><span data-cvr>${esc(m.r)}</span></p></div><div>${egri()}${l ? `<h3>${t ? _t('Öteki birimlerde') : _t('Öteki paralarda')}</h3>${l}` : ''}</div>${t ? '' : `<p class="hesap-k cn-k">${_t('Merkez Bankası satış kuru, {0}. Orada olmayan paralar piyasa ortalamasıdır. Gram altın ons fiyatından hesaplanır, kuyumcu fiyatı farklıdır.', esc(k.tarih))}${kaynak()}</p>`}</div>` : `<p class="tip">${_t('Kurlar şu an alınamıyor. Bağlantı gelince yenilenir.')}</p>`}`;
	};
	const kaynak = () => { const s = seri(...D.cv.s[0]); return s && (!s.deger || s.deger.g.length) ? ' ' + _t('Eğri, merkez bankaları ve resmî kaynakların günlük ortalamasıdır, üstteki kurdan biraz farklı olabilir: {0}.', '<a href="https://frankfurter.dev">Frankfurter</a>') : ''; };
	const cvOlc = () => { const i = $('.hesap-cv input', c), o = $('[data-cvo]', c); if (i) sigdir(i, i.value || '0', 38, 20, 2); if (o) sigdir(o, o.textContent, 38, 12, 2); };
	/* ekran yeniden çizilince eski değerden yenisine geçilir */
	let eski = {}, kod0 = '';
	const degerler = () => Object.fromEntries([['o', $('[data-cvo]', c)], ...$$('[data-yv]', c).map((e) => [e.dataset.yv, e])].filter((q) => q[1]));
	after.doviz = () => {
		const kod = String(D.cv.t), e = degerler(), i = $('.hesap-cv input', c);
		for (const k in e) { const y = e[k].textContent; if (kod === kod0 && eski[k] && eski[k] !== y) { e[k].textContent = eski[k]; yuvar(e[k], y); } eski[k] = y; }
		kod0 = kod;
		cvOlc(); gezdir($('.hesap-e', c));
		if (!i) return;
		/* dokununca eski tutar seçilir, yazılan onun yerine geçer */
		i.addEventListener('focus', () => window.setTimeout(() => { if (doc.activeElement === i) i.select(); }, 0));
		i.addEventListener('blur', egriTaze); i.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') i.blur(); });
		/* iki yana aynı birim seçilirse yer değiştirirler */
		$$('.hesap-cv select', c).forEach((s) => s.addEventListener('input', () => { const p = D.cv.s[D.cv.t], n = +s.dataset.cv; if (s.value === p[1 - n]) p[1 - n] = p[n]; }));
	};
	Q.cv = () => { const m = metin(), e = degerler(), a = D.cv.s[D.cv.t][0], n = num(D.cv.n), k = D.cv.t ? null : kur(); yuvar(e.o, m.o); eski.o = m.o; for (const q in e) if (q !== 'o') { eski[q] = bic(cevir(n, a, q, k)); yuvar(e[q], eski[q]); } cvOlc(); egriTaze(); };
	A.cvt = (i) => { D.cv.t = +i; eski = {}; paint(); };
	A.cvd = () => {
		D.cv.s[D.cv.t].reverse(); eski = {}; paint();
		if (calm.matches) return;
		const l = $$('.hesap-cv>div', c), o = { duration: 380, easing: YAY }, y = l[1]?.offsetTop - l[0]?.offsetTop;
		l.forEach((q, i) => [...q.children].forEach((z) => z.animate([{ transform: `translateY(${i ? -y : y}px)`, opacity: .35 }, { transform: 'none', opacity: 1 }], o)));
		$('.hesap-cv>button .i', c)?.animate([{ rotate: '-180deg' }, { rotate: '0deg' }], o);
	};
	A.cvh = (k) => { const s = D.cv.s[D.cv.t]; if (!digerleri().includes(k)) return; s[1] = k; paint(); const e = $('.ci', c); if (e?.scrollTop > 60) e.scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); };
	A.cvg = (g) => { D.cv.g = +g; paint(); };
	A.cvy = () => { x.N.yeniden('doviz/'); paint(); };
	val.doviz = () => { const k = kur(); return k?.USD ? k.USD.toLocaleString(yer(), { maximumFractionDigits: 2 }) + ' TL' : _t('Çevir'); };
}
