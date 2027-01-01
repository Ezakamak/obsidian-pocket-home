/* Tekrar kartları ve QR kod. Hesap: kart.veri.ts. Kartlar notlardan okunur (../veri/kartoku.ts), ilerleme D.kd içinde soruyla saklanır. */
import { _t, yer } from '../dil.ts';
import { KUTU, matris, ozet, png, sade, sira, sonrakiKutu, turu, wifi, yanitla, yol } from './kart.veri.ts';
import { htmlYaz } from '../cizim.js';

export function kart({ x, D, V, A, F, Q, val, after, inp, form }) {
	const { c, $, $$, esc, I, paint, toast, key, calm } = x, ci = $('.ci', c), doc = c.ownerDocument;
	const canlan = (e, k, s) => (e && !calm.matches ? e.animate(k, { easing: 'cubic-bezier(.2,.9,.3,1)', ...s }) : null);
	if (!D.kd || typeof D.kd !== 'object') D.kd = {};

	/* ---------------------------------------------------------------- tekrar */
	/* geri: son yanıtın öncesi, yanlış kaydırma geri alınabilsin */
	const T = { not: '', yeni: false, sil: false, geri: null, oran: 0 };
	const gunAd = (d) => (d === key(1) ? _t('yarın') : new Date(d + 'T12:00').toLocaleDateString(yer(), d <= key(6) ? { weekday: 'long' } : { day: 'numeric', month: 'long' }));
	/* kasa değişince liste yeni gelir, o zamana dek bir kez hazırlanır */
	let ham = null, kartlar = [];
	const hepsi = () => { const l = x.v().kart, g = new Set(); if (l !== ham) { ham = l; kartlar = l.filter((q) => !g.has(q.soru) && g.add(q.soru)).map((q) => ({ k: q.soru, q: sade(q.soru), a: sade(q.cevap), n: q.not })); } return kartlar; };
	const notAd = (n) => n.split('/').pop().replace(/\.md$/, '');
	const secili = () => { const l = hepsi(), s = T.not ? l.filter((q) => q.n === T.not) : l; if (!s.length) T.not = ''; return s.length ? s : l; };
	const siradaki = () => sira(secili(), D.kd, key(0));
	const say = () => (D.kg?.g === key(0) ? D.kg.n : [0, 0, 0]);
	const sayac = (g, n) => { D.kg = { g: key(0), n: say().map((q, i) => (i === g ? Math.max(0, q + n) : q)) }; };

	const boy = (t) => { const n = t.length + 26 * (t.split('\n').length - 1); return n > 220 ? 'kart-b3' : n > 90 ? 'kart-b2' : n > 40 ? 'kart-b1' : ''; };
	const imza = (l) => [l[0].k, D.kd[l[0].k]?.s ?? 0, D.kq ? 1 : 0, Math.min(3, l.length), l[0].a, l[1]?.k, _t('Cevap')].join('\n');
	const deste = (l) => { const q = l[0]; return `<div class="kart-deste" data-sabit="${esc(imza(l))}">${l.length > 2 ? '<i class="kart-alt kart-a2"></i>' : ''}${l.length > 1 ? `<i class="kart-alt kart-a1" aria-hidden="true"><b class="${boy(l[1].q)}">${esc(l[1].q)}</b></i>` : ''}<button class="kart-ust ${D.kq ? 'on' : ''}" data-t2="kc" data-ignore-swipe="true"><span class="kart-yuz" aria-hidden="${!!D.kq}"><small>${esc(notAd(q.n))}</small><b class="${boy(q.q)}">${esc(q.q)}</b></span><span class="kart-yuz kart-arka" aria-hidden="${!D.kq}"><small>${esc(q.q)}</small><b class="${boy(q.a)}">${esc(q.a)}</b><em class="kart-bil">${_t('Biliyorum')}</em><em class="kart-unut">${_t('Unuttum')}</em></span></button></div>`; };
	const dugme = (q) => {
		const s = (g) => { const n = KUTU[sonrakiKutu(D.kd, q.k, g)]; return `<small>${n ? _t('{0} gün', n) : _t('bugün')}</small>`; };
		return D.kq ? [_t('Unuttum'), _t('Zor'), _t('Biliyorum')].map((a, g) => `<button data-t2="kr" data-a2="${g}" class="${g === 2 ? 'p' : ''}">${a}${s(g)}</button>`).join('') : `<button data-t2="kc" class="p">${_t('Çevir')}</button>`;
	};
	const son = (o) => {
		const n = say(), v = n[0] + n[1] + n[2];
		return `<div class="kart-son"><strong>${o.biten ? _t('Bugünlük bitti') : _t('Bugün tekrar yok')}</strong>${o.ilk ? `<p>${_t('Sıradaki {0}, {1} kart', gunAd(o.ilk.gun), o.ilk.adet)}</p>` : ''}${o.biten && v && !T.not ? `<dl>${[[n[2], _t('Biliyorum')], [n[1], _t('Zor')], [n[0], _t('Unuttum')]].map((q) => `<div><dd>${q[0]}</dd><dt>${q[1]}</dt></div>`).join('')}</dl>` : ''}</div>`;
	};
	const gelecek = (o) => {
		const en = Math.max(3, ...o.gelecek), ad = (i, s) => new Date(key(i + 1) + 'T12:00').toLocaleDateString(yer(), { weekday: s });
		return `<section class="kart-b"><h3>${_t('Önümüzdeki günler')}${o.sonra ? `<small>${_t('sonrası {0}', o.sonra)}</small>` : ''}</h3><div class="kart-gl">${o.gelecek.map((n, i) => `<div class="${n ? '' : 'kart-bos'}" role="img" aria-label="${ad(i, 'long')}: ${n}"><b>${n || ''}</b><i style="height:${n ? Math.max(6, Math.round((n / en) * 44)) : 2}px"></i><small>${ad(i, 'short')}</small></div>`).join('')}</div></section>`;
	};
	const kutular = (o, n) => `<section class="kart-b"><h3>${_t('Kutular')}<small>${_t('{0} kart', n)}</small></h3><div class="kart-ks" aria-hidden="true">${o.kutular.map((q, i) => (q ? `<i class="kart-k${i}" style="flex-grow:${q}"></i>` : '')).join('')}</div><div class="kart-kl">${o.kutular.map((q, i) => `<div class="${q ? '' : 'kart-bos'}"><i class="kart-k${i}"></i><span>${i ? _t('{0} gün', KUTU[i]) : _t('Yeni')}</span><b>${q}</b></div>`).join('')}</div></section>`;
	const ekleme = (n) => `${T.yeni || !n ? `<section class="kart-b"><h3>${_t('Yeni kart')}</h3>${form('kart', inp('kq', _t('Soru')) + inp('ka', _t('Cevap')))}</section>` : ''}`;
	const suzgec = (l) => {
		const m = new Map(); for (const q of l) m.set(q.n, (m.get(q.n) || 0) + (sira([q], D.kd, key(0)).length));
		if (m.size < 2) return '';
		const ad = [...m.keys()].map(notAd), t = [...m].sort((a, b) => a[0].localeCompare(b[0], yer()));
		return `<div class="ch kay kart-sz" data-kay="kart-not">${[['', _t('Hepsi'), t.reduce((a, q) => a + q[1], 0)], ...t.map(([n, k]) => [n, ad.filter((q) => q === notAd(n)).length > 1 ? n.split('/').slice(-2).join('/').replace(/\.md$/, '') : notAd(n), k])].map(([n, a, k]) => `<button data-t2="kn" data-a2="${esc(n)}" aria-pressed="${T.not === n}">${esc(a)}${k ? ` <small>${k}</small>` : ''}</button>`).join('')}</div>`;
	};

	V.kart = () => {
		/* yeni açılış: yarım kalan onay ve form kapanır */
		if (!c.classList.contains('s') || !$('.kart-kok', ci)) Object.assign(T, { yeni: false, sil: false, geri: null });
		const tum = hepsi();
		if (!x.v().kartHazir) return `<div class="kart-kok kart-ilk"><p class="sub" role="status">${_t('Yükleniyor')}</p></div>`;
		if (!tum.length) { const k = x.N.dersKlasoru(); return `<div class="kart-kok kart-ilk"><p>${k ? _t('{0} klasöründeki bir nota', esc(k)) : _t('Notuna')} <b>${_t('soru :: cevap')}</b> ${_t('yaz, kart olsun.')}</p>${ekleme(0)}</div>`; }
		const l = secili(), s = siradaki(), o = ozet(l, D.kd, key), t = o.biten + o.kalan;
		return `<div class="kart-kok"><div class="kart-bas">${suzgec(tum)}<div class="kart-gun"><span>${_t('Bugün')}</span>${T.geri ? `<button class="ib" data-t2="kgr" aria-label="${_t('Son yanıtı geri al')}">${I('geral')}</button>` : ''}<b>${o.biten}<small> / ${t}</small></b></div><div class="kart-cz"><i style="transform:scaleX(${t ? o.biten / t : 1})"></i></div></div><div class="kart-sol"><div class="kart-alan">${s.length ? deste(s) : son(o)}</div>${s.length ? `<div class="tb kart-dg">${dugme(s[0])}</div>` : ''}</div>
<div class="kart-sag">${o.kayitli && (o.ilk || o.sonra) ? gelecek(o) : ''}${kutular(o, l.length)}${ekleme(1)}<div class="kart-alt2">${T.sil ? `<p>${_t('{0} kartın ilerlemesi silinsin mi?', o.kayitli)}</p><button data-t2="ksv">${_t('Vazgeç')}</button><button data-t2="ksif" class="kart-kir">${_t('Temizle')}</button>` : `${T.yeni ? '' : `<button data-t2="kyn">${_t('Yeni kart')}</button>`}${o.kayitli ? `<button data-t2="ksor">${_t('Baştan dene')}</button>` : ''}`}</div></div></div>`;
	};
	const ust = () => $('.kart-deste>.kart-ust', ci);
	A.kc = () => {
		const u = ust(), l = siradaki(); if (!u || !l.length) return;
		const odak = doc.activeElement?.closest('.kart-dg');
		D.kq = D.kq ? 0 : 1; u.classList.toggle('on', !!D.kq);
		$$('.kart-yuz', u).forEach((e, i) => e.setAttribute('aria-hidden', !!D.kq !== !!i));
		/* yeniden çizimde dönmekte olan kart yerinde kalsın diye imzası da yenilenir */
		u.parentElement.dataset.sabit = imza(l);
		const d = $('.kart-dg', ci); htmlYaz(d, dugme(l[0]));
		canlan(d, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
		/* kısa ekranda düğmeler panelin altında kalmasın */
		const f = d.getBoundingClientRect().bottom + 14 - ci.getBoundingClientRect().bottom; if (f > 0) ci.scrollBy({ top: f, behavior: calm.matches ? 'auto' : 'smooth' });
		if (odak) $('.p', d).focus({ preventScroll: true });
	};
	/* yeni kart arkadan öne gelir, çubuk ilerler */
	const dizil = (nereden) => {
		const z = { duration: 340 }, u = ust();
		if (u) {
			canlan(u, nereden ? [{ transform: nereden }, { transform: 'none' }] : [{ transform: 'translateY(12px) scale(.95)' }, { transform: 'none' }], z);
			if (!nereden) { canlan($('.kart-yuz', u), [{ backgroundColor: '#c6cbd6' }, { backgroundColor: '#f4f5f8' }], z); canlan($('.kart-yuz>b', u), [{ opacity: .5 }, { opacity: 1 }], z); }
			canlan($('.kart-a1', ci), [{ transform: 'translateY(22px) scale(.9)' }, { transform: 'translateY(12px) scale(.95)' }], z);
			canlan($('.kart-a2', ci), [{ opacity: 0 }, { opacity: 1 }], z);
		} else canlan($('.kart-son', ci), [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 120, fill: 'backwards' });
	};
	const yanit = (g) => {
		const q = siradaki()[0]; if (!q || ![0, 1, 2].includes(g)) return paint();
		const u = ust(), h = u && !calm.matches ? { e: u.cloneNode(true), en: u.offsetWidth, boy: u.offsetHeight, t: u.style.transform || 'none' } : null;
		T.geri = { k: q.k, r: D.kd[q.k], g };
		D.kd[q.k] = yanitla(D.kd, q.k, g, key, Date.now()); sayac(g, 1); D.kq = 0;
		navigator.vibrate?.(8); paint(); dizil();
		const a = $('.kart-alan', ci); if (!h || !a) return;
		h.e.removeAttribute('data-t2'); h.e.className = `kart-ust on kart-ucan${u.classList.contains('kart-elde') ? ' kart-elde' : ''}`; h.e.setAttribute('aria-hidden', 'true'); h.e.tabIndex = -1;
		h.e.style.cssText += `;width:${h.en}px;height:${h.boy}px`; a.append(h.e);
		const w = canlan(h.e, [{ transform: h.t, opacity: 1 }, { opacity: 1, offset: .5 }, { transform: g === 1 ? 'translateY(-60%) scale(.9)' : `translateX(${g ? 115 : -115}%) rotate(${g ? 14 : -14}deg)`, opacity: 0 }], { duration: 360, easing: 'cubic-bezier(.35,0,.7,1)', fill: 'forwards' }), bit = () => h.e.remove();
		w.finished.then(bit, bit);
	};
	A.kr = (g) => yanit(+g);
	A.kgr = () => {
		const r = T.geri; if (!r) return; T.geri = null;
		if (r.r) D.kd[r.k] = r.r; else delete D.kd[r.k];
		sayac(r.g, -1); D.kq = 1; paint(); dizil(r.g === 1 ? 'translateY(-40%) scale(.9)' : `translateX(${r.g ? 110 : -110}%) rotate(${r.g ? 12 : -12}deg)`);
	};
	A.kn = (n) => { T.not = n; T.geri = null; T.sil = false; D.kq = 0; paint(); canlan($('.kart-alan', ci), [{ opacity: .3 }, { opacity: 1 }], { duration: 220 }); };
	A.kyn = () => { T.yeni = true; T.sil = false; paint(); $('[data-fm=kq]', ci)?.focus(); };
	A.ksor = () => { T.sil = true; paint(); $('.kart-alt2', ci)?.scrollIntoView({ block: 'nearest' }); };
	A.ksv = () => { T.sil = false; paint(); };
	/* yalnız süzgeçteki kartlar sıfırlanır; hepsi seçiliyken notu silinmiş kartların kaydı da gider */
	A.ksif = () => { if (!T.sil) return; if (T.not) for (const q of secili()) delete D.kd[q.k]; else D.kd = {}; delete D.kg; T.sil = false; T.geri = null; D.kq = 0; paint(); ci.scrollTop = 0; };
	F.kart = () => {
		const q = (D.fm.kq || '').trim(), a = (D.fm.ka || '').trim();
		if (!q || !a) return toast(_t('Soru ve cevap gerekli'));
		return x.N.kartEkle(q, a).then(() => { D.fm.kq = D.fm.ka = ''; T.yeni = true; paint(); toast(_t('Kart eklendi')); $('[data-fm=kq]', ci)?.focus(); }, () => toast(_t('Kaydedilemedi')));
	};
	after.kart = () => { const e = $('.kart-cz>i', ci), o = T.oran; if (!e) return; T.oran = +e.style.transform.slice(7, -1); if (o !== T.oran) canlan(e, [{ transform: `scaleX(${o})` }, { transform: `scaleX(${T.oran})` }], { duration: 420 }); };
	val.kart = () => sira(hepsi(), D.kd, key(0)).length + _t(' kart');

	/* Cevap açıkken yana kaydırma. Dikey hareket panelin kaydırmasıdır (touch-action: pan-y). Dinleyici paneldedir: kart yeniden çizilse de el kopmaz. */
	let s = null, yut = 0;
	const birak = () => { const u = s?.u; s = null; if (!u) return; u.classList.remove('kart-elde'); u.style.removeProperty('transform'); u.style.removeProperty('--bil'); u.style.removeProperty('--unut'); };
	ci.addEventListener('pointerdown', (e) => { yut = 0; if (s) birak(); if (!e.isPrimary || e.button > 0 || !D.kq || x.tool() !== 'kart') return; const u = e.target.closest?.('.kart-deste>.kart-ust'); if (u) s = { u, id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, v: 0, t: e.timeStamp, el: false }; });
	ci.addEventListener('pointermove', (e) => {
		if (!s || e.pointerId !== s.id) return;
		const dx = e.clientX - s.x, dy = e.clientY - s.y;
		if (!s.el) { if (Math.hypot(dx, dy) < 8) return; if (Math.abs(dy) > Math.abs(dx)) { s = null; return; } s.el = true; s.u.classList.add('kart-elde'); try { ci.setPointerCapture(s.id); } catch { /* işaretçi gitmiş */ } }
		const dt = Math.max(1, e.timeStamp - s.t), o = Math.min(1, Math.abs(dx) / 90);
		s.v = s.v * .4 + ((dx - s.dx) / dt) * .6; s.dx = dx; s.t = e.timeStamp;
		s.u.style.transform = `translateX(${dx.toFixed(1)}px) rotate(${(dx / 24).toFixed(2)}deg)`; s.u.style.setProperty('--bil', dx > 0 ? o : 0); s.u.style.setProperty('--unut', dx < 0 ? o : 0);
	});
	const bitir = (e) => {
		if (!s || e.pointerId !== s.id) return;
		const { el, dx, v } = s; if (!el) { s = null; return; }
		yut = 1; window.setTimeout(() => { yut = 0; }, 350);
		if (e.type === 'pointerup' && (Math.abs(dx) > 90 || (Math.abs(dx) > 32 && Math.abs(v) > .45 && v * dx > 0))) { s = null; yanit(dx > 0 ? 2 : 0); x.N.aracVeri(D); } else birak();
	};
	ci.addEventListener('pointerup', bitir); ci.addEventListener('pointercancel', bitir);
	/* sürüklemenin sonundaki dokunma kartı çevirmesin */
	ci.addEventListener('click', (e) => { if (yut) { yut = 0; e.stopPropagation(); e.preventDefault(); } }, true);

	/* ana ekran kartı: sıradaki soru, arkasında bekleyenler */
	V.kart.ev = (z) => {
		const l = hepsi(), s = sira(l, D.kd, key(0)), o = ozet(l, D.kd, key), n = s.length, kagit = `<span class="kart-evd" aria-hidden="true">${n > 2 ? '<i class="kart-e2"></i>' : ''}${n > 1 ? '<i class="kart-e1"></i>' : ''}<span><b>${esc(s[0]?.q ?? '')}</b></span></span>`;
		const ust = n ? `<strong>${n}</strong><span>${_t('kart bugün')}</span>` : `<strong class="m">${l.length ? _t('Bugünlük bitti') : _t('Tekrar kartları')}</strong><span>${o.ilk ? _t('Sıradaki {0}', gunAd(o.ilk.gun)) : l.length || !x.v().kartHazir ? '' : _t('soru :: cevap')}</span>`;
		return `<span class="kart-ev ${z === 'tek' ? 'kart-yan' : ''} ${n ? 'kart-var' : ''}"><span class="kart-evu">${ust}</span>${kagit}</span>`;
	};

	/* ---------------------------------------------------------------- QR */
	/* Wi-Fi adı ve parolası yalnız bu değişkendedir, data.json'a yazılmaz. */
	const W = { ad: '', p: '', yol: '', son: null, tam: null };
	const icerik = () => (D.qt ? (W.ad.trim() ? wifi(W.ad.trim(), W.p) : '') : (D.qr || '').trim());
	const bellek = new Map(), kod = (t) => { if (!t) return null; if (!bellek.has(t)) { if (bellek.size > 3) bellek.clear(); bellek.set(t, matris(t)); } return bellek.get(t); };
	const kare = (n, ic) => `<svg viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="${_t('QR kod')}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}h-${n + 8}z"/>${ic}</svg>`;
	const svg = (m) => kare(m.n, `<path d="${yol(m)}"/>`);
	/* kod yokken yalnız üç köşe durur: her kodda aynı yerdedirler */
	const iskelet = () => `<svg viewBox="0 0 29 29" aria-hidden="true">${[[4, 4], [18, 4], [4, 18]].map(([a, b]) => `<path fill-rule="evenodd" d="M${a} ${b}h7v7h-7zm1 1v5h5v-5zm1 1h3v3h-3z"/>`).join('')}</svg>`;
	const kisalt = (t, n) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);
	const bilgi = () => {
		const t = icerik(); if (!t) return '';
		if (!kod(t)) return _t('Bu yazı QR koda sığmaz.');
		if (D.qt) return W.p && W.p.length < 8 ? _t('Wi-Fi parolası en az 8 karakterdir') : _t('Okutan {0} ağına bağlanır', `<b>${esc(kisalt(W.ad.trim(), 32))}</b>`);
		const u = turu(t);
		return u.tur === 'site' ? _t('Okutunca {0} açılır', `<b>${esc(kisalt(u.ad, 40))}</b>`) : u.tur === 'eksik' ? `<button data-t2="qhttp">${_t('Bağlantı olması için https:// ekle')}</button>` : _t('Okutunca yazı görünür');
	};
	const dene = (is) => { try { return !!is(); } catch { return false; } };
	const paylasir = () => dene(() => navigator.canShare({ files: [new File(['x'], 'a.png', { type: 'image/png' })] })), kopyalar = () => dene(() => navigator.clipboard.write && ClipboardItem);
	const isler = () => (!W.son ? '' : `${paylasir() ? `<button data-t2="qpay">${_t('Paylaş')}</button>` : kopyalar() ? `<button data-t2="qkop">${_t('Kopyala')}</button>` : ''}${W.yol ? `<button data-t2="qac">${_t('Resmi aç')}</button>` : `<button data-t2="qkas">${_t('Kasaya kaydet')}</button>`}`);
	const alan = (k, ad, ek) => `<input data-qrf="${k}" aria-label="${ad}" placeholder="${ek || ad}" value="${esc(W[k])}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" data-1p-ignore data-lpignore="true">`;
	V.qr = () => {
		const t = icerik(), m = W.son = kod(t);
		return `<div class="kart-qk"><div class="kart-qg"><div class="seg" role="tablist">${[_t('Bağlantı, yazı'), 'Wi-Fi'].map((a, i) => `<button role="tab" data-t2="qt" data-a2="${i}" aria-selected="${!!D.qt === !!i}">${a}</button>`).join('')}</div>${D.qt ? `<div class="fr">${alan('ad', _t('Ağ adı'))}${alan('p', _t('Parola'), _t('Parola, yoksa boş bırak'))}</div>` : `<textarea data-fm="@qr" rows="1" aria-label="${_t('Yazı veya bağlantı')}" placeholder="${_t('Yazı veya bağlantı')}" autocapitalize="none">${esc(D.qr || '')}</textarea>`}</div>
<div class="kart-qa"><button class="kart-qr ${m ? '' : 'kart-qb'}" data-t2="qbuyut" aria-label="${m ? _t('Kodu büyüt') : _t('QR kod')}">${m ? svg(m) : iskelet()}</button><p class="kart-qn">${bilgi()}</p><div class="tb kart-qi">${isler()}</div></div>
<p class="sub kart-qd">${D.qt ? _t('Ağ adı ve parola kaydedilmez.') : _t('Kod telefonda üretilir, hiçbir yere gönderilmez.')}</p></div>`;
	};
	/* Yazdıkça yalnız değişen kareler geçiş yapar; boy değişirse eski kod yenisinin üstünde söner. */
	const tazele = () => {
		const e = $('.kart-qr', ci); if (!e) return;
		const o = W.son, m = W.son = kod(icerik()), z = { duration: 220, easing: 'ease-out' }; W.yol = '';
		e.classList.toggle('kart-qb', !m); e.setAttribute('aria-label', m ? _t('Kodu büyüt') : _t('QR kod'));
		if (!m) { htmlYaz(e, iskelet()); if (o) canlan(e, [{ opacity: .4 }, { opacity: 1 }], z); } else if (o?.n === m.n && !calm.matches) {
			htmlYaz(e, kare(m.n, `<path d="${yol(m, (i) => o.v[i])}"/><path class="kart-gel" d="${yol(m, (i) => !o.v[i])}"/><path class="kart-git" d="${yol(o, (i) => !m.v[i])}"/>`));
			canlan($('.kart-gel', e), [{ opacity: 0 }, { opacity: 1 }], z); const g = $('.kart-git', e), bit = () => { if (e.contains(g)) htmlYaz(e, svg(m)); };
			canlan(g, [{ opacity: 1 }, { opacity: 0 }], { ...z, fill: 'forwards' }).finished.then(bit, () => {});
		} else {
			const eski = $('svg', e); htmlYaz(e, svg(m));
			if (eski && !calm.matches) { eski.classList.add('kart-eski'); e.append(eski); const bit = () => eski.remove(); canlan(eski, [{ opacity: 1 }, { opacity: 0 }], { ...z, fill: 'forwards' }).finished.then(bit, bit); }
		}
		htmlYaz($('.kart-qn', ci), bilgi()); const b = $('.kart-qi', ci), h = isler(); const y = b.cloneNode(); htmlYaz(y, h); if (b.innerHTML !== y.innerHTML) b.replaceChildren(...y.childNodes);
	};
	const uza = () => { const e = $('textarea[data-fm="@qr"]', ci); if (e) { e.style.removeProperty('height'); e.style.height = Math.min(132, Math.max(52, e.scrollHeight)) + 'px'; } };
	let bekle = 0;
	Q.qr = () => { uza(); window.clearTimeout(bekle); if (D.qr.length > 300) bekle = window.setTimeout(tazele, 160); else tazele(); };
	/* parola olay zincirinden çıkmaz: üstteki dinleyiciler kutuları kaydeder */
	ci.addEventListener('input', (e) => { const k = e.target.dataset?.qrf; if (k !== 'ad' && k !== 'p') return; e.stopPropagation(); W[k] = e.target.value; tazele(); });
	after.qr = uza;
	A.qt = (i) => { const n = +i ? 1 : 0; if (n === (D.qt ? 1 : 0)) return; D.qt = n; W.yol = ''; paint(); canlan($('.kart-qa', ci), [{ opacity: .2 }, { opacity: 1 }], { duration: 240 }); };
	A.qhttp = () => { D.qr = 'https://' + D.qr.trim(); W.yol = ''; paint(); };
	const ad = () => (D.qt ? W.ad : turu(icerik()).ad).replace(/[\\/:*?"<>|#^[\]\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40).trim();
	const dosya = () => new File([png(W.son)], `QR ${ad()}.png`, { type: 'image/png' });
	A.qpay = () => { if (W.son) navigator.share({ files: [dosya()] }).catch((e) => { if (e?.name !== 'AbortError') toast(_t('Paylaşılamadı')); }); };
	A.qkop = () => { if (W.son) navigator.clipboard.write([new ClipboardItem({ 'image/png': new Blob([png(W.son)], { type: 'image/png' }) })]).then(() => toast(_t('Kopyalandı')), () => toast(_t('Kopyalanamadı'))); };
	A.qkas = () => { const m = W.son; if (m) x.N.resimKaydet(`QR ${ad()}.png`, png(m).buffer).then((y) => { toast(_t('Kasaya kaydedildi')); if (W.son !== m) return; W.yol = y; const e = $('.kart-qi', ci); if (e) htmlYaz(e, isler()); }, () => toast(_t('Kaydedilemedi'))); };
	A.qac = () => { if (W.yol) x.N.ac(W.yol); };
	A.qbuyut = () => {
		if (!W.son) { $('.kart-qg textarea,.kart-qg input', ci)?.focus(); return; }
		if (W.tam) return; doc.activeElement?.blur?.();
		const e = W.tam = doc.createElement('div'), t = kisalt(D.qt ? W.ad.trim() : icerik(), 90), k = $('.kart-qr', ci).getBoundingClientRect();
		e.className = 'kart-tam'; e.tabIndex = -1; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', _t('QR kod')); htmlYaz(e, `<div>${svg(W.son)}</div><p>${esc(t)}</p><button class="ib" aria-label="${_t('Kapat')}">${I('kapa')}</button>`); c.append(e);
		const b = e.firstChild, r = b.getBoundingClientRect(), bas = { transform: `translate(${k.left + k.width / 2 - r.left - r.width / 2}px,${k.top + k.height / 2 - r.top - r.height / 2}px) scale(${k.width / r.width})` }, ac = (g) => { const z = { duration: g ? 240 : 380, fill: 'both', direction: g ? 'reverse' : 'normal' }; canlan(b, [bas, { transform: 'none' }], z); return canlan(e, [{ backgroundColor: '#ffffff00', color: '#1c213000' }, { backgroundColor: '#fff', color: '#1c2130' }], z); };
		const kapat = () => { if (W.tam !== e) return; W.tam = null; const bit = () => e.remove(), a = ac(1); if (a) a.finished.then(bit, bit); else bit(); };
		ac(0); e.focus({ preventScroll: true });
		e.addEventListener('click', (q) => { q.stopPropagation(); kapat(); }); e.addEventListener('keydown', (q) => { if (q.key === 'Escape') { q.stopPropagation(); kapat(); } });
	};
	val.qr = () => 'QR';
	/* ana ekranda son yazının kodu, okutulabilir */
	V.qr.ev = (z) => { const t = (D.qr || '').trim(), m = kod(t), u = turu(t); return `<span class="kart-evq ${z === 'tek' ? 'kart-yan' : ''}"><span class="kart-evk ${m ? '' : 'kart-qb'}" aria-hidden="true">${m ? svg(m) : iskelet()}</span><span>${m ? esc(kisalt(u.ad, 60)) : _t('QR kod')}</span></span>`; };
}
