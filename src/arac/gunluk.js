/* Alışkanlık ve harcama: iki ekran, ana ekran kartları ve geçişleri. Veri kopru.ts'ten, hesap veri/gunluk_ozet.ts'ten gelir. */
import { _t, yer } from '../dil.ts';
import { sayi } from '../veri/gunluk.ts';
import { htmlKoy, htmlYaz } from '../cizim.js';

const RK = ['#ff5147', '#ff9a2e', '#ffd426', '#a8dc45', '#3ccb62'];
/* iPhone'da navigator.vibrate yoktur; anahtar biçimli kutu (iOS 17.4 ve sonrası) dokunuşla değişince sistem kendi küçük titreşimini verir. */
const titre = (doc) => { if (navigator.vibrate) return void navigator.vibrate(12); const l = doc.createElement('label'), k = doc.createElement('input'); k.type = 'checkbox'; k.setAttribute('switch', ''); l.hidden = true; l.append(k); doc.head.append(l); l.click(); l.remove(); };

export const gunluk = (x) => {
	const { S, c, $, $$, esc, I, paint, toast, N, calm, iso, dn } = x, tl = (n) => N.tutar(n), D = () => S.d.fm ?? {};
	const yuzde = (n) => n.toLocaleString(yer(), { style: 'percent', maximumFractionDigits: 0 }), tarih = (g, o) => new Date(g + 'T12:00').toLocaleDateString(yer(), o);
	const ci = () => $('.ci', c), acikMi = () => c.classList.contains('s') && !!$('.gunluk-kok', c);

	/* ------------------------------------------------------------ hareket
	 * Çizim anlıktır, hareket sonradan gelir: eski değer çizimden önce ekrandan okunur, yeni öge oradan başlar.
	 * data-sabit: aynı değerle yeniden çizilen öge yerinde kalır, süren hareketi kesilmez (bkz. ekran.js, bas). */
	const oyn = (e, k, s, o) => e?.animate(k, { duration: s, easing: 'cubic-bezier(.3,.9,.3,1)', fill: 'backwards', ...o });
	const yay = (e, a, b, g = 0, s = 520) => oyn($('.y', e), [{ strokeDashoffset: 1 - a, opacity: a ? 1 : 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .7 }, { strokeDashoffset: 1 - b, opacity: b ? 1 : 0 }], s, { delay: g });
	const H = {
		halka(e, a, b, i, ilk) { yay(e, a, b, ilk ? 160 + i * 40 : 0); if (b < 1) return; oyn($('.t', e), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 240, { delay: ilk ? 420 + i * 40 : 300 }); if (!ilk) oyn(e, [{ scale: 1 }, { scale: 1.1 }, { scale: 1 }], 380, { delay: 240, easing: 'ease-in-out' }); },
		gun(e, a, b, i, ilk) { const g = ilk ? 160 + i * 9 : 0; yay(e, a, b, g, 440); if (b === 1) { oyn($('.d', e), [{ opacity: 0, transform: 'scale(.55)' }, { opacity: 1, transform: 'none' }], 300, { delay: g + 200 }); oyn(e.nextElementSibling, [{ color: '#fff' }, { color: '#28304a' }], 200, { delay: g + 260 }); } },
		sut(e, a, b, i, ilk) { oyn(e, [{ height: a + '%' }, { height: b + '%' }], 460, { delay: (ilk ? 140 : 0) + i * 7 }); },
		en(e, a, b, i, ilk) { oyn(e, [{ width: a + '%' }, { width: b + '%' }], 620, { delay: ilk ? 160 + i * 30 : 0 }); },
		yazi(e, a, b, i, ilk) { if (!ilk) oyn(e, [{ opacity: 0, transform: `translateY(${b > a ? 7 : -7}px)` }, { opacity: 1, transform: 'none' }], 280, { delay: 120 }); },
		sayi(e, a, b, i, ilk) { if (ilk) return; const t0 = performance.now(), son = e.textContent, tam = Number.isInteger(a) && Number.isInteger(b), adim = (t) => { const f = Math.min(1, Math.max(0, t - t0) / 480), n = a + (b - a) * (1 - (1 - f) ** 3); e.textContent = f < 1 ? tl(tam || Math.abs(n) > 100 ? Math.round(n) : n) : son; if (f < 1) window.requestAnimationFrame(adim); }; adim(t0); },
	};
	const canlan = (kap, on, ilk = false) => {
		if (calm.matches || !kap) return;
		const q = `[data-g^="${on}."]`, eski = new Map($$(q, kap).map((e) => [e.dataset.g, +e.dataset.v]));
		queueMicrotask(() => { const say = {}; for (const e of $$(q, kap)) { const b = +e.dataset.v, t = e.dataset.g.split('.')[1], i = say[t] = (say[t] ?? -1) + 1, a = ilk ? 0 : eski.get(e.dataset.g); if (a !== undefined && a !== b) H[t](e, a, b, i, ilk); } });
	};
	/* yazı: sayı aynı kalıp yazının değişebildiği yerde (dün, bugün) eski öge tutulmasın */
	const oge = (ad, v, yazi = '') => `data-g="${ad}" data-v="${v}" data-sabit="${ad}.${v}.${yazi}"`;

	/* ------------------------------------------------------------ alışkanlık */
	const ARTI = '<svg class="gunluk-h" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><path d="M24 17v14M17 24h14"/></svg>';
	const halka = (i, v) => `<svg class="gunluk-h" ${oge('ali.halka.' + i, v)} viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><circle class="y" cx="24" cy="24" r="21" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="${1 - v}" opacity="${v ? 1 : 0}"/><path class="t" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="${1 - v}" opacity="${v ? 1 : 0}" d="M16.500 24.500l5.200 5.200L32 19.500"/></svg>`;
	const seriYazi = (a) => { if (a.seri === null) return '&nbsp;'; if (a.seri > 1) return _t('{0} gün üst üste', a.seri); if (a.seri) return a.ok ? _t('Bugün yapıldı') : _t('Dün yapıldı'); const n = a.gun.indexOf(1); return n < 0 ? _t('Henüz kayıt yok') : _t('En son {0} gün önce', n); };
	const topla = (l) => l.reduce((a, n) => a + n, 0), hafta = (a) => topla(a.gun.slice(0, 7));
	const satir = (a, i) => `<div class="gunluk-al ${S.als === undefined || S.als === i ? '' : 'sol'}"><button data-hab="${i}" aria-pressed="${a.ok}" aria-label="${esc(a.ad)}">${halka(i, a.ok ? 1 : 0)}</button><button class="gunluk-ad" data-t2="alsec" data-a2="${i}" aria-pressed="${S.als === i}"><b>${esc(a.ad)}</b><small ${oge('ali.yazi.' + i, a.seri ?? 0, seriYazi(a))}>${seriYazi(a)}</small></button>${S.aled ? `<button class="ib" data-t2="ahs" data-a2="${esc(a.ad)}" aria-label="${_t('{0} kaldır', esc(a.ad))}">${I('minus')}</button>` : `<p><em>${hafta(a)}<small>/7</small></em><span aria-hidden="true">${a.gun.slice(0, 7).reverse().map((d) => `<i class="${d ? 'y' : ''}"></i>`).join('')}</span></p>`}</div>`;
	/* bu haftayla birlikte beş hafta; halka o gün yapılanların payı */
	const takvim = () => {
		const l = S.a[S.als] ? [S.a[S.als]] : S.a, g0 = (dn(0).getDay() + 6) % 7, oran = (bas) => topla(l.map((a) => topla(a.gun.slice(bas, bas + 7)))) / l.length / 7;
		const kare = (_, i) => {
			const o = g0 + 28 - i, t = dn(-o), k = iso(t);
			if (o < 0) return `<span class="gunluk-g"><b>${t.getDate()}</b></span>`;
			const n = l.filter((a) => a.gun[o]).length, v = +(n / l.length).toFixed(3);
			return `<button class="gunluk-g ${v === 1 ? 'tam' : ''} ${o ? '' : 'bu'}" data-t2="algun" data-a2="${k}" aria-pressed="${S.alg === k}" aria-label="${tarih(k, { day: 'numeric', month: 'long' })}, ${n}/${l.length}"><svg ${oge('ali.gun.' + k, v)} viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><circle class="y" cx="20" cy="20" r="17" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="${1 - v}" opacity="${v ? 1 : 0}"/><circle class="d" cx="20" cy="20" r="18.700" opacity="${v === 1 ? 1 : 0}"/></svg><b>${t.getDate()}</b></button>`;
		};
		const o = S.alg ? Math.round((dn(0) - new Date(S.alg + 'T12:00')) / 864e5) : -1, y = o >= 0 ? S.a.filter((a) => a.gun[o]).map((a) => esc(a.ad)) : [], s7 = `<b>${yuzde(oran(0))}</b>`, o7 = oran(7);
		return `<h3>${l.length < S.a.length ? esc(l[0].ad) : _t('Son 5 hafta')}</h3><div class="gunluk-t">${[_t('Pt'), _t('Sa'), _t('Ça'), _t('Pe'), _t('Cu'), _t('Ct'), _t('Pz')].map((h) => `<small>${h}</small>`).join('')}${Array.from({ length: 35 }, kare).join('')}</div><p class="gunluk-n">${o >= 0 ? `<b>${tarih(S.alg, { day: 'numeric', month: 'long', weekday: 'long' })}</b> ${y.join(', ') || _t('Kayıt yok')}` : o7 ? _t('Son 7 gün {0}, önceki 7 gün {1}', s7, `<b>${yuzde(o7)}</b>`) : _t('Son 7 gün {0}', s7)}</p>`;
	};

	const yuzAd = () => [_t('Berbat'), _t('Kötü'), _t('İdare eder'), _t('İyi'), _t('Harika')];
	const yuz = (n) => { const a = [31, 30, 29, 28, 27][n - 1], b = [23, 26, 29, 34, 38][n - 1]; return `<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" fill="#fff"/><circle cx="15.500" cy="18.500" r="2.500" fill="#28304a"/><circle cx="28.500" cy="18.500" r="2.500" fill="#28304a"/><path d="M14 ${a}Q22 ${b} 30 ${a}" fill="none" stroke="#28304a" stroke-width="2.800" stroke-linecap="round"/></svg>`; };
	const yuzler = () => `<div class="q f">${yuzAd().map((m, i) => `<button data-mood="${i + 1}" aria-label="${m}" aria-pressed="${S.mood === i + 1}" style="--rk:${RK[i]}">${yuz(i + 1)}</button>`).join('')}</div>`;
	/* son 14 günün ruh hâli; yalnız art arda iki kayıt çizgiyle bağlanır */
	const ruhSerit = () => {
		const l = N.ruhlar(); if (l.filter(Boolean).length < 2) return '';
		const X = (i) => (i + .5) / 14 * 100, Y = (n) => 90 - (n - 1) * 20, yol = l.map((n, i) => (n && l[i - 1] ? `M${X(i - 1).toFixed(2)} ${Y(l[i - 1])}L${X(i).toFixed(2)} ${Y(n)}` : '')).join('');
		return `<div class="gunluk-r"><h3>${_t('Ruh hali')}</h3><div role="img" aria-label="${_t('Son 14 gün')}: ${l.filter(Boolean).map((n) => yuzAd()[n - 1]).join(', ')}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${yol}"/></svg>${l.map((n, i) => `<i style="left:${X(i).toFixed(2)}%;top:${n ? Y(n) : 90}%${n ? `;--rk:${RK[n - 1]}` : ''}" class="${n ? 'y' : ''}"></i>`).join('')}</div><p><span>${dn(-13).toLocaleDateString(yer(), { day: 'numeric', month: 'short' })}</span><span>${_t('Bugün')}</span></p></div>`;
	};

	const oneri = () => [_t('Su iç'), _t('Kitap oku'), _t('Yürüyüş'), _t('Erken yat')].filter((q) => !S.a.some((a) => a.ad === q));
	const yeni = () => `<form data-form="ali" class="fr in"><input data-fm="ah" aria-label="${_t('Yeni alışkanlık')}" placeholder="${_t('Yeni alışkanlık')}" value="${esc(D().ah ?? '')}" autocomplete="off"><button class="ib" aria-label="${_t('Ekle')}">${I('plus')}</button></form>`;
	const ali = () => {
		N.eskiIste(0); const ilk = !acikMi(); if (ilk) { S.als = S.alg = undefined; S.aled = 0; } if (!S.a[S.als]) S.als = undefined; canlan(ci(), 'ali', ilk);
		const n = S.a.length, b = S.a.filter((a) => a.ok).length, ruh = `<h3>${_t('Bugün nasıldı?')}</h3>${yuzler()}`;
		if (!n) return `<div class="gunluk-kok"><section><div class="big"><strong>${_t('Alışkanlık')}</strong></div><p class="sub">${_t('Her gün yapmak istediğin bir şeyle başla')}</p><div class="gunluk-o">${oneri().map((q) => `<button data-t2="aho" data-a2="${q}">${ARTI}${q}</button>`).join('')}</div>${yeni()}</section><section>${ruh}${ruhSerit()}</section></div>`;
		return `<div class="gunluk-kok"><section><div class="big"><strong>${_t('Alışkanlık')}</strong><button class="ch dz" data-t2="aled">${S.aled ? _t('Bitti') : _t('Düzenle')}</button></div><p class="sub">${b === n ? _t('Bugünküler tamam') : _t('Bugün {0}/{1}', b, n)}</p>${S.a.map(satir).join('')}${S.aled ? yeni() : ''}${ruh}</section><section>${takvim()}${ruhSerit()}${S.aled ? '' : yeni()}${n < 3 ? `<div class="ch">${oneri().map((q) => `<button data-t2="aho" data-a2="${q}">${q}</button>`).join('')}</div>` : ''}</section></div>`;
	};
	const aliKart = () => {
		if (!S.a.length) return `<button class="go gunluk-bos" data-m="ali"><strong class="m">${_t('Alışkanlık ekle')}</strong><span>${_t('Her gün yapmak istediğin şeyi yaz')}</span>${ARTI}</button>`;
		N.eskiIste(); canlan($('.gr', c), 'ali');
		const yz = (a) => (S.a.length < 3 ? seriYazi(a) : a.seri ? _t('{0} gün', a.seri) : '&nbsp;');
		return `<div class="q gunluk-q ${S.a.length < 3 ? 'az' : ''}" style="--n:${Math.min(4, S.a.length)}">${S.a.slice(0, 4).map((a, i) => `<button data-hab="${i}" aria-pressed="${a.ok}">${halka(i, a.ok ? 1 : 0)}<b>${esc(a.ad)}</b><small ${oge('ali.yazi.' + i, a.seri ?? 0, yz(a))}>${yz(a)}</small></button>`).join('')}</div>`;
	};

	/* ------------------------------------------------------------ harcama */
	const gunKey = (o, i) => iso(new Date(o.yil, o.ay, i + 1, 12)), boyu = (s) => (s.length < 9 ? 52 : s.length < 10 ? 46 : s.length < 12 ? 40 : s.length < 14 ? 33 : 27);
	/* seçili gün gösterilen aya ait değilse: bu ayda bugün, geçen ayda en çok harcanan gün */
	const paraSec = ({ ozet, bugun }) => { const o = S.pay === 'gecen' && ozet.gecen.toplam ? ozet.gecen : ozet.bu; if (!S.pag?.startsWith(gunKey(o, 0).slice(0, 8)) || S.pag > bugun) S.pag = o === ozet.bu ? bugun : gunKey(o, o.gunler.indexOf(Math.max(...o.gunler))); return o; };
	const gunListe = (bugun) => { const l = N.harcamalar(S.pag), t = l.reduce((a, q) => a + q.tutar, 0); return `<div class="gunluk-gb"><h3>${S.pag === bugun ? _t('Bugün') : tarih(S.pag, { day: 'numeric', month: 'long', weekday: 'long' })}</h3>${l.length > 1 ? `<b>${tl(t)}</b>` : ''}</div>${l.map((q, i) => `<div class="rw"><span>${esc(q.ad)}</span><b>${tl(q.tutar)}</b><button class="ib" data-t2="pasil" data-a2="${S.pag},${i}" aria-label="${_t('{0} sil', esc(q.ad))}">${I('minus')}</button></div>`).join('') || `<p class="gunluk-n">${S.pag === bugun ? _t('Bugün harcama yok') : _t('Harcama yok')}</p>`}`; };
	const sutunlar = (o, bugun) => { const mx = Math.max(...o.gunler) || 1; return `<div class="gunluk-c" data-gunluk-c>${o.gunler.map((n, i) => { const k = gunKey(o, i), y = n ? Math.max(5, +(n / mx * 100).toFixed(1)) : 0; return `<button data-t2="pagun" data-a2="${k}" class="${n ? 'v' : ''} ${k === bugun ? 'bu' : ''} ${k > bugun ? 'ile' : ''}" aria-pressed="${k === S.pag}" ${k > bugun ? 'disabled' : ''} aria-label="${tarih(k, { day: 'numeric', month: 'long' })}, ${tl(n)}"><i ${oge('para.sut.' + i, y)} style="height:${y}%"></i>${i % 7 ? '' : `<small>${i + 1}</small>`}</button>`; }).join('')}</div>`; };
	const cubuk = (ad, toplam, kalan) => { const y = +Math.min(100, toplam / (toplam + kalan) * 100).toFixed(1); return `<div class="gunluk-b ${kalan < 0 ? 'as' : ''}"><i ${oge('para.en.' + ad, y)} style="width:${y}%"></i></div>`; };
	const kaldi = (k) => (k >= 0 ? _t('{0} kaldı', tl(k)) : _t('{0} aşıldı', tl(-k)));
	const para = () => {
		N.eskiIste(0); const ilk = !acikMi(); if (ilk) S.pag = S.pay = undefined; canlan(ci(), 'para', ilk); queueMicrotask(kaydir);
		const h = N.harcama(), z = h.ozet, o = paraSec(h), bu = o === z.bu, k = z.kalan, but = x.v().butce, ust = o.kalemler.slice(0, 5), pay = (q) => (o.toplam ? q.tutar / o.toplam * 100 : 0).toFixed(1);
		const fark = z.fark === null ? '' : z.fark < 0 ? _t('Geçen ayın aynı gününden {0} az', tl(-z.fark)) : z.fark ? _t('Geçen ayın aynı gününden {0} fazla', tl(z.fark)) : _t('Geçen ayın aynı günüyle eşit');
		const alt = !bu ? _t('Günde ortalama {0}', tl(Math.round(o.toplam / o.gunler.length))) : !h.hazir ? '&nbsp;' : fark || (o.toplam ? _t('Günde ortalama {0}', tl(z.ortalama)) : _t('Henüz harcama yok'));
		return `<div class="gunluk-kok"><section><div class="gunluk-u">${z.gecen.toplam ? `<div class="seg" role="tablist">${[['bu', _t('Bu ay')], ['gecen', _t('Geçen ay')]].map((q) => `<button role="tab" data-sg="pay,${q[0]}" aria-selected="${(q[0] === 'bu') === bu}">${q[1]}</button>`).join('')}</div>` : `<strong>${_t('Bu ay')}</strong>`}<button class="ib" data-m="ekle" aria-label="${_t('Harcama ekle')}">${I('plus')}</button></div>
<strong class="gunluk-s" style="font-size:${boyu(tl(o.toplam))}px" ${oge('para.sayi.t', o.toplam)}>${tl(o.toplam)}</strong><p class="sub">${alt}</p>${bu && k !== null ? `${cubuk('b', o.toplam, k)}<p class="gunluk-k"><b>${kaldi(k)}</b>${z.pay === null ? '' : `<span>${z.kalanGun > 1 ? _t('{0} gün, günde {1}', z.kalanGun, tl(z.pay)) : _t('Ayın son günü')}</span>`}</p>` : ''}${sutunlar(o, h.bugun)}</section><section><div data-gunluk-gun>${gunListe(h.bugun)}</div>${ust.length ? `<h3>${_t('En çok harcanan')}</h3>${ust.map((q, i) => `<div class="gunluk-e"><span>${esc(q.ad)}${q.adet > 1 ? `<small>${_t('{0} kez', q.adet)}</small>` : ''}</span><b>${tl(q.tutar)}</b><i><u ${oge('para.en.' + i, pay(q))} style="width:${pay(q)}%"></u></i></div>`).join('')}` : ''}<h3>${_t('Aylık bütçe')}</h3><form data-form="butce" class="fr in"><input data-fm="bt" aria-label="${_t('Aylık bütçe')}" placeholder="${but ? tl(but) : _t('Örneğin 15.000')}" inputmode="decimal" value="${esc(D().bt ?? '')}" autocomplete="off"><button class="ib" aria-label="${_t('Kaydet')}">${I('ok')}</button></form></section></div>`;
	};
	const paraKart = (z) => {
		N.eskiIste(); canlan($('.gr', c), 'para');
		const { hazir, ozet: o, bugun } = N.harcama(), t = o.bu.gunler[+bugun.slice(8) - 1], ay = !t && o.bu.toplam > 0, n = ay ? o.bu.toplam : t, s = tl(n), k = o.kalan;
		return `<button class="go" data-m="para"><strong ${oge('para.sayi.k', n)} style="${s.length > (z === 'w' ? 10 : 7) ? `font-size:${s.length > 11 ? 23 : 29}px` : ''}">${s}</strong><span>${ay ? _t('bu ay') : _t('bugün')}</span>${z !== 'w' ? `<img class="o" src="${x.R.coins}" alt="" style="right:-16px;bottom:-26px;width:72%">` : `${k === null ? `<em class="gunluk-ke">${ay || !hazir ? '' : _t('Bu ay {0}', tl(o.bu.toplam))}</em>` : `${cubuk('k', o.bu.toplam, k)}<em>${kaldi(k)}</em>`}<img class="o" src="${x.R.coins}" alt="" style="right:8px;bottom:-8px;height:138px">`}</button>`;
	};
	/* Sütunlar parmak ucundan dardır: parmak yatay gezdirilince gün gün ilerler, dokununca yakındaki dolu gün seçilir. */
	let bas = null;
	const gunSec = (b) => {
		if (!b || b.disabled || b.dataset.a2 === S.pag) return;
		S.pag = b.dataset.a2; for (const q of b.parentElement.children) q.setAttribute('aria-pressed', q === b);
		const e = $('[data-gunluk-gun]', c); htmlYaz(e, gunListe(N.harcama().bugun)); if (!calm.matches) oyn(e, [{ opacity: .2 }, { opacity: 1 }], 200);
	};
	const kaydir = () => {
		const e = $('[data-gunluk-c]', c); if (!e) return;
		const l = [...e.children], bul = (cx) => { const r = e.getBoundingClientRect(); return Math.max(0, Math.min(l.length - 1, Math.floor((cx - r.left) / r.width * l.length))); };
		e.onpointerdown = (q) => { bas = { x: q.clientX, t: Date.now(), en: e.clientWidth / l.length }; };
		e.onpointerup = e.onpointercancel = () => { if (bas?.s) window.setTimeout(() => { bas = null; }); };
		e.onpointermove = (q) => { if (bas && q.buttons && (bas.s ||= Math.abs(q.clientX - bas.x) > 8)) gunSec(l[Math.min(bul(q.clientX), l.findLastIndex((b) => !b.disabled))]); };
	};
	const pagun = (k) => {
		const l = $$('[data-gunluk-c]>button', c), i = l.findIndex((b) => b.dataset.a2 === k), p = bas && Date.now() - bas.t < 900 ? bas : null; bas = null; if (p?.s) return;
		const n = p ? Math.floor(16 / p.en) : 0, yakin = l.map((b, j) => [Math.abs(j - i), j]).filter(([u, j]) => u <= n && l[j].classList.contains('v')).sort((a, b) => a[0] - b[0])[0];
		gunSec(l[yakin ? yakin[1] : i]);
	};

	/* ------------------------------------------------------------ dokunuşlar */
	const isaret = (i) => { const a = S.a[i]; if (!a) return; titre(c.ownerDocument); void N.aliskanlik(a.ad, !a.ok); paint(); };
	const ruh = (n) => { S.mood = n; titre(c.ownerDocument); void N.ruh(n); $$('[data-mood]', c).forEach((q) => q.setAttribute('aria-pressed', +q.dataset.mood === n)); const e = $('.gunluk-r', c); if (e) htmlKoy(e, ruhSerit()); };
	const eylem = {
		aho: (ad) => { titre(c.ownerDocument); void N.aliskanlikEkle(ad).then(paint); },
		ahs: (ad) => void N.aliskanlikSil(ad).then(() => { S.als = undefined; paint(); toast(_t('Kaldırıldı, eski kayıtlar notlarında duruyor')); }),
		aled: () => { S.aled = S.aled ? 0 : 1; paint(); },
		alsec: (i) => { S.als = S.als === +i || S.a.length < 2 ? undefined : +i; paint(); if (S.als !== undefined) $('.gunluk-n', ci())?.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); },
		algun: (k) => { S.alg = S.alg === k ? undefined : k; paint(); },
		pagun, pasil: (a) => { const [g, i] = a.split(','), h = N.harcamalar(g)[+i]; if (h) void N.harcamaSil(g, h); },
	};
	const form = {
		ali: () => { const n = (D().ah || '').trim(); if (!n) return toast(_t('Bir ad yaz')); D().ah = ''; void N.aliskanlikEkle(n).then(paint); },
		butce: () => { const n = sayi(String(D().bt ?? '')); if (!(n >= 0)) return toast(_t('Bir tutar yaz, kaldırmak için 0')); delete D().bt; N.butce(n); c.ownerDocument.activeElement?.blur?.(); toast(n ? _t('Bütçe kaydedildi') : _t('Bütçe kaldırıldı')); },
	};
	return { gorunum: { ali, aliKart, para, paraKart, yuzler, isaret, ruh }, eylem, form };
};
