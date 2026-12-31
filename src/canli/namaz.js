/*
 * Namaz vakitleri. Vakitler Diyanet'in ilçe sayfasından yılda birkaç kez alınır; hicri takvim, dini günler, kıble ve geri sayım telefonda hesaplanır.
 * Kayıt (y.D): yer { id, ad, il, ilNo, ulke, en, boy, tz }. Geçici durum (y.T): sek açık sekme, ay gösterilen ay, hay hicri ay, pus pusulanın durumu.
 * Ramazan'da kart ve ekran kendiliğinden iftar ve sahur sayacına döner (veri/namaz.ts, ramazan).
 */
import { _t } from '../dil.ts';
import { DIYANET, KABE, TURKIYE, ULKELER, an, anlik, araUrl, diniGunler, eyaletCek, gunEkle, gunFark, hesap, hicri, hicriAy, ilNo, ilPlaka, ilceCek, kible, kibleSaati, koorOku, koorUrl, dilimVar, ramazan, tabloGun, tabloSon, ulke, ulkeDilimi, vakitCek, yerGunu, yerlerOku } from '../veri/namaz.ts';
import { sapma } from '../veri/namaz_sapma.ts';

const G = 864e5;
const VAKIT = () => [_t('İmsak'), _t('Güneş|vakit'), _t('Öğle|vakit'), _t('İkindi'), _t('Akşam|vakit'), _t('Yatsı')];
const KALAN = () => [_t('İmsaka kalan'), _t('Güneşe kalan'), _t('Öğleye kalan'), _t('İkindiye kalan'), _t('Akşama kalan'), _t('Yatsıya kalan')];
const HAY = () => [_t('Muharrem'), _t('Safer'), _t('Rebiülevvel'), _t('Rebiülahir'), _t('Cemaziyelevvel'), _t('Cemaziyelahir'), _t('Recep'), _t('Şaban'), _t('Ramazan'), _t('Şevval'), _t('Zilkade'), _t('Zilhicce')];
const DINI = () => ({ ucay: _t('Üç ayların başlangıcı'), regaib: _t('Regaib Kandili'), mirac: _t('Miraç Kandili'), berat: _t('Berat Kandili'), ramazan: _t('Ramazan başlangıcı'), kadir: _t('Kadir Gecesi'), rarefe: _t('Ramazan Bayramı arifesi'), rbayram: _t('Ramazan Bayramı'), karefe: _t('Kurban Bayramı arifesi'), kbayram: _t('Kurban Bayramı'), yil: _t('Hicri yılbaşı'), asure: _t('Aşure Günü'), mevlid: _t('Mevlid Kandili') });
const YON = () => [_t('Kuzey'), _t('Kuzeydoğu'), _t('Doğu'), _t('Güneydoğu'), _t('Güney'), _t('Güneybatı'), _t('Batı'), _t('Kuzeybatı')];
const HGUN = () => [_t('Pt'), _t('Sa'), _t('Ça'), _t('Pe'), _t('Cu'), _t('Ct'), _t('Pz')];

/* ---- çizimler ---- */
const svg = (ic, ek = '') => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" ${ek}>${ic}</svg>`;
/**
 * Güneşin o günkü yolu: yatay eksen yerel gece yarısından gece yarısına saat, dikey eksen güneşin yüksekliği.
 * sin(yükseklik) saat açısının kosinüsüyle değişir, ufku doğuş ve batış belirler: kışın gündüz alçak ve kısa, yazın yüksek ve uzundur. Süs çizimi yoktur.
 */
const yol = (d, k, W = 360, A = 40, U = 12) => {
	const dogus = d.t[1], batis = d.t[4], tam = dogus !== null && batis !== null, o = tam ? (dogus + batis) / 2 : d.t[2] ?? d.bas + G / 2, c0 = tam ? Math.cos(Math.PI * (batis - dogus) / G) : 0, H = U + A * (1 - c0);
	const X = (t) => Math.max(0, Math.min(1, (t - d.bas) / G)) * W, Y = (x) => H - A * (Math.cos(2 * Math.PI * (d.bas + x / W * G - o) / G) - c0), n = (v) => v.toFixed(1);
	const ciz = (a, b) => { const m = Math.max(1, Math.round((b - a) / 4)); return [...Array(m + 1)].map((_, i) => { const x = a + (b - a) * i / m; return `${n(x)} ${n(Y(x))}`; }).join('L'); };
	const x = X(d.n), gunduz = tam && d.n >= dogus && d.n < batis;
	return `<svg class="namaz-yo" viewBox="0 0 ${W} ${2 * A + 2 * U}" aria-hidden="true"><defs><linearGradient id="ny${k}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".26"/><stop offset="1" stop-color="#fff" stop-opacity=".04"/></linearGradient></defs>
${tam ? `<path d="M${ciz(X(dogus), X(batis))}z" fill="url(#ny${k})"/>` : ''}<path class="namaz-y0" d="M0 ${n(H)}H${W}"/><path class="namaz-y1" d="M${ciz(0, W)}"/>${x > 1 ? `<path class="namaz-y2" d="M${ciz(0, x)}"/>` : ''}
${d.t.map((t) => (t === null ? '' : `<circle cx="${n(X(t))}" cy="${n(Y(X(t)))}" r="2.400" fill="#fff" opacity="${t <= d.n ? 1 : .7}"/>`)).join('')}<circle class="namaz-gn" cx="${n(Math.min(W - 9, Math.max(9, x)))}" cy="${n(Y(x))}" r="${W > 300 ? 7.500 : 6}" fill="${gunduz ? '#ffd45c' : '#fff'}"/></svg>`;
};
const KABE_SVG = '<path d="M-11 -6L0 -11.500 11 -6V7L0 12.500-11 7z" fill="#17181d"/><path d="M-11 -6L0 -.5 11 -6 0 -11.500z" fill="#3a3c46"/><path d="M-11 -2.400L0 3.100V5.600L-11 .1zM11 -2.400L0 3.100V5.600L11 .1z" fill="#e8b84a"/><path d="M3.600 10.700V4.900l3-1.500v5.800z" fill="#e8b84a" opacity=".8"/>';

export const namaz = {
	id: 'namaz', renk: '#1f8a70', boy: 'ws',
	ikon: '<path d="M3 20.500h18M4.500 20.500V14h10.500v6.500M5.500 14c0-3.400 2.400-4.400 4.250-6.500C11.600 9.600 14 10.600 14 14M9.750 7.500V5M8.250 20.500v-2.300a1.500 1.500 0 013 0v2.300M17.500 20.500V8.500l1.250-3 1.250 3v12M17 12h3.500"/>',
	ad: () => _t('Namaz vakitleri'), aciklama: () => _t('Vakitler, geri sayım, hicri takvim ve kıble'),
	kur: (y) => {
		const T = y.T, esc = y.esc;
		/* ---- yer ve vakitler ---- */
		const yer = () => { const q = y.D.yer; return q && typeof q === 'object' && /^\d{1,6}$/.test(q.id) && typeof q.ad === 'string' ? q : null; };
		const ulkeAd = (id) => { const u = ulke(id); return u ? u[y.ingilizce() ? 3 : 2] : ''; };
		const ilYazi = (q) => (q.ulke === TURKIYE && ilPlaka(q.ilNo) ? y.ilAdi(ilPlaka(q.ilNo)) : (y.ingilizce() && q.ilEn) || (q.il ?? ''));
		const ad1 = (q) => (y.ingilizce() && q.adEn) || q.ad;
		const adi = (q) => { const i = ilYazi(q), u = ulkeAd(q.ulke); const a = ad1(q); return [a, i && i !== a ? i : '', q.ulke === TURKIYE && i !== a ? '' : u].filter(Boolean).slice(0, 2).join(', '); };
		/* kaynak yerin konumunu bilmiyorsa bir kez adıyla sorulur */
		const koor = (q) => (Number.isFinite(q.en) && Number.isFinite(q.boy) ? { en: q.en, boy: q.boy, tz: q.tz } : ulke(q.ulke)?.[1] ? y.oku('koor/' + q.id, { taze: 300 * G, omur: 400 * G }, async (al) => koorOku(await al(koorUrl(q.adEn ?? q.ad)), ulke(q.ulke)[1])).deger : null);
		const dilim = (q) => (dilimVar(q.tz) ? q.tz : q.ulke === TURKIYE ? 'Europe/Istanbul' : koor(q)?.tz || ulkeDilimi(ulke(q.ulke)?.[1] ?? '') || undefined);
		const tablo = (q, tz) => {
			const gun = yerGunu(Date.now(), tz), oku = (taze, m) => y.oku('vakit/' + q.id, { taze: taze * G, omur: 420 * G, bekle: 60000 }, (al) => vakitCek(al, q.id, gun, m));
			const s = oku(30), t = s.deger;
			/* yedekten geldiyse birkaç günde bir yeniden Diyanet denenir; tablonun son günlerinde her gün sorulur */
			return t && (t.k !== 'd' || gunFark(gun, tabloSon(t)) < 12) ? oku(gunFark(gun, tabloSon(t)) < 4 ? 1 : 5, t.m) : s;
		};
		/** Kartın ve ekranın o anki hali. null: yer seçilmemiş. */
		const hal = () => {
			const q = yer();
			if (!q) return null;
			const n = Date.now(), tz = dilim(q), s = tablo(q, tz), gun = yerGunu(n, tz), var_ = (g) => (s.deger ? tabloGun(s.deger, g) : null);
			/* son çare: Diyanet'e ulaşılamıyorsa hesaplanır ve ekranda öyle yazar */
			const kendi = !var_(gun) && (s.hata || s.deger), k = kendi ? koor(q) : null, oku = (g) => var_(g) ?? (k ? hesap(g, k.en, k.boy, tz, q.ulke === TURKIYE) : null), a = anlik(oku, n, tz);
			if (!a) return { q, tz, s, gun, n, a: null };
			const r = ramazan(oku, n, tz), g = a.simdi, t = [...a.t], gunduz = t[1] !== null && t[4] !== null && n >= t[1] && n < t[4];
			const faz = g === 0 ? (t[1] !== null && t[1] - n > 40 * 6e4 ? 'gece' : 'imsak') : !gunduz && g !== 4 ? 'gece' : g === 4 ? 'aksam' : g === 1 ? (n - t[1] < 54e5 ? 'sabah' : 'ogle') : t[4] - n < 45 * 6e4 ? 'aksam' : g === 3 ? 'ikindi' : 'ogle';
			const h = hicri(gun);
			return { q, tz, s, gun, n, a, r, oku, hs: !var_(gun), d: { t: a.t, n, faz, bas: an(gun, '00:00', tz) }, h, oruc: h?.ay === 9 };
		};
		/** Bugünün ya da bu akşamın özel yanı. kisa: küçük karta sığan hâli. */
		const ozel = (z, kisa) => {
			const l = diniGunler(z.gun, gunEkle(z.gun, 1)), D = DINI(), b = l.find((x) => x.sure > 1 && x.tur !== 'ramazan' && x.gun <= z.gun), gece = l.find((x) => x.gun === z.gun && x.gece), y1 = l.find((x) => x.gun > z.gun && x.sure > 1), g = l.find((x) => x.gun === z.gun && x.sure === 1 && !x.gece);
			if (b) return kisa ? _t('Bayram, {0}. gün', gunFark(b.gun, z.gun) + 1) : _t('{0}, {1}. gün', D[b.tur], gunFark(b.gun, z.gun) + 1);
			if (gece) return kisa ? D[gece.tur] : _t('Bu akşam {0}', D[gece.tur]);
			if (y1?.tur === 'ramazan') return z.r ? '' : kisa ? _t('Yarın Ramazan') : _t('Yarın Ramazan başlıyor');
			/* arife akşamından sonra bayram */
			if (y1 && (z.a.simdi > 3 || z.a.yarin)) return kisa ? _t('Yarın bayram') : _t('Yarın {0}', D[y1.tur]);
			return !g ? '' : !kisa ? D[g.tur] : g.tur === 'ucay' ? '' : /arefe/.test(g.tur) ? _t('Bayram arifesi') : D[g.tur];
		};
		const hicriYaz = (h) => (h ? `${h.gun} ${HAY()[h.ay - 1]} ${h.yil}` : '');
		/** Büyük sayaç: üst yazı, hedef an, hedefin saati. Ramazan'da iftar ya da sahur. */
		const sayac = (z) => {
			const { a, r } = z;
			return r ? { ust: r.mod === 'iftar' ? _t('İftara kalan') : _t('Sahurun bitmesine kalan'), kisa: r.mod === 'iftar' ? _t('İftara kalan') : _t('Sahur bitimine'), t: r.hedef, saat: z.oku(r.gun)?.[r.mod === 'iftar' ? 4 : 0] ?? '' } : { ust: KALAN()[a.sira], kisa: KALAN()[a.sira], t: a.hedef, saat: a.saat };
		};
		const tarihYaz = (gun, o) => y.tarih(Date.parse(gun + 'T12:00:00Z'), o, 'UTC');

		/* ---- ana ekran kartı ---- */
		/* arka plan, ana ekrandaki gerçek gökyüzü fotoğraflarının o vakte uyanı */
		const GOK = { gece: 'gece', imsak: 'safak', sabah: 'safak', ogle: 'gun', ikindi: 'gun', aksam: 'alaca' }, zemin = (faz) => `<i class="namaz-z" style="background-image:linear-gradient(#0b142640,#0b142666),url(${y.R['F_sky_acik_' + GOK[faz]]})"></i>`;
		const serit = (z) => { const A = VAKIT(), { a, oruc } = z; return `<span class="namaz-s">${a.s.map((s, i) => `<span class="${i === a.simdi ? 'namaz-on' : ''}${oruc && (i === 0 || i === 4) ? ' namaz-rm' : ''}"><small>${oruc && i === 4 ? _t('İftar') : A[i]}</small><b>${s ?? '·'}</b></span>`).join('')}</span>`; };
		const olcu = (b) => (b === 'w' ? [138, 32, 9] : [174, 21, 9]);
		const kart = (b) => {
			const z = hal(), bosluk = (bas, alt) => `${zemin('gece')}${yol(ornek(), 'k' + b, ...olcu(b))}<strong class="m namaz-m">${bas}</strong><span class="namaz-a">${alt}</span>`;
			if (!z) return bosluk(_t('Namaz vakitleri'), _t('Şehrini seç'));
			if (!z.a) return bosluk(z.s.hata ? _t('Vakitler alınamadı') : esc(ad1(z.q)), z.s.hata ? _t('Bağlantı gelince yenilenir') : _t('Vakitler geliyor'));
			const c = sayac(z), o = ozel(z, b !== 'w'), ram = !z.r ? '' : b === 'w' ? _t('Ramazan {0}. gün', z.r.n) : _t('{0}. gün', z.r.n), alt = z.hs ? _t('Hesaplanan vakit') : o || ram || esc(ad1(z.q));
			return `${zemin(z.d.faz)}${yol(z.d, 'k' + b, ...olcu(b))}<span class="namaz-b">${b === 'w' ? c.ust : c.kisa}</span><strong class="namaz-k${y.sure(c.t - Date.now()).length > 9 ? ' uz' : ''}">${y.geri(c.t)}</strong>${b === 'w' ? `<span class="namaz-a"><b>${c.saat}</b><wbr>${alt}</span>${serit(z)}` : `<span class="namaz-a"><b>${c.saat}</b><wbr>${alt}</span>`}`;
		};
		/* veri yokken yalnız eğri: gece ile gündüzün eşit olduğu gün, vakit noktası konmaz */
		const ornek = () => { const n = Date.now(), bas = new Date(n).setHours(0, 0, 0, 0); return { t: [null, bas + G / 4, null, null, bas + 3 * G / 4, null], n, bas, faz: 'gece' }; };

		/* ---- ekran: bugün ---- */
		const bugun = (z) => {
			const { a, r, d } = z, A = VAKIT(), c = sayac(z), o = ozel(z), dil = z.tz && y.saat(z.n, z.tz) !== y.saat(z.n) ? y.saat(z.n, z.tz) : '';
			const sonraki = diniGunler(gunEkle(z.gun, 1), gunEkle(z.gun, 400)).find((x) => x.gun > z.gun), kac = sonraki ? gunFark(z.gun, sonraki.gun) : 0;
			const ust = `<section class="namaz-h">${zemin(d.faz)}<div><small>${c.ust}</small><strong>${y.geri(c.t, 'saat')}</strong><span><b>${c.saat}</b>${dil ? _t('Orada saat {0}', dil) : z.hs ? _t('Hesaplanan vakit') : a.yarin && !r ? _t('yarın') : ''}</span></div>${yol(d, 'e')}</section>`;
			const oruc = r ? (() => { const f = r.bas === null ? 0 : Math.max(0, Math.min(1, (z.n - r.bas) / (r.hedef - r.bas))), v = z.oku(r.gun), im = v?.[0], ak = v?.[4]; return `<section class="kt namaz-r"><h4>${r.mod === 'iftar' ? _t('Ramazan {0}. gün', r.n) : _t('Ramazan {0}. günün sahuru', r.n)}</h4><div class="namaz-g" aria-hidden="true">${[...Array(r.toplam)].map((_, i) => `<i class="${i + 1 < r.n || (i + 1 === r.n && r.mod === 'iftar') ? 'namaz-on' : ''}"></i>`).join('')}</div><div class="namaz-o"><span>${_t('İmsak')}<b>${im ?? '·'}</b></span><p><i style="width:${r.mod === 'iftar' ? (f * 100).toFixed(1) : 0}%"></i></p><span>${_t('İftar')}<b>${ak ?? '·'}</b></span></div></section>`; })() : '';
			const liste = `<section class="kt namaz-l">${a.s.map((s, i) => `<div class="namaz-v ${i === a.simdi ? 'namaz-on' : ''} ${a.t[i] !== null && a.t[i] < z.n && i !== a.simdi ? 'namaz-gec' : ''}"><small>${z.oruc && i === 4 ? _t('İftar') : A[i]}</small><b>${s ?? _t('Yok|vakit')}</b></div>`).join('')}</section>`;
			const iki = `<div class="iki"><button class="kt" ${y.ey('git', 'dini')}><h4>${_t('Hicri')}</h4><b>${z.h ? `${z.h.gun} ${HAY()[z.h.ay - 1]}` : _t('Takvim bilinmiyor')}</b><small>${z.h ? z.h.yil : ''}</small></button>${sonraki ? `<button class="kt" ${y.ey('git', 'dini')}><h4>${_t('Sıradaki dini gün')}</h4><b>${DINI()[sonraki.tur]}</b><small>${kac === 1 ? _t('Yarın') : _t('{0} gün sonra', kac)}</small></button>` : ''}</div>`;
			return `<div class="namaz-2"><div>${ust}</div><div>${o ? `<p class="tip namaz-t">${svg('<path d="M18.500 14.800A7.800 7.800 0 119.200 5.500a6.200 6.200 0 009.300 9.300z"/>')}${o}</p>` : ''}${oruc}${liste}${iki}</div></div>`;
		};

		/* ---- ekran: aylık çizelge ve imsakiye ---- */
		const ayGun = (g) => `${tarihYaz(g, { day: 'numeric', month: 'short' })}`;
		const aylik = (z) => {
			const t = z.s.deger, ilk = t ? t.b : z.gun, son = t ? tabloSon(t) : gunEkle(z.gun, 60), buAy = z.gun.slice(0, 7), h = z.h ?? { yil: 0, ay: 0 };
			/* sıradaki ya da içinde olunan Ramazan */
			const ry = z.h ? (h.ay > 9 ? h.yil + 1 : h.yil) : 0, ra = ry ? hicriAy(ry, 9) : null, rvar = ra && z.oku(ra.bas) && z.oku(gunEkle(ra.bas, ra.uzun - 1)), rs = rvar && (T.ims ?? (z.r ? 1 : 0)) === 1;
			const ayi = (m) => [...Array(new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate())].map((_, i) => `${m}-${y.two(i + 1)}`).filter((g) => g >= ilk && g <= son), ayEk = (m, k) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1 + k, 1)).toISOString().slice(0, 7);
			const ay_ = T.ay && T.ay >= ilk.slice(0, 7) && T.ay <= son.slice(0, 7) ? T.ay : buAy, l = rs ? [...Array(ra.uzun)].map((_, i) => gunEkle(ra.bas, i)) : ayi(ay_);
			/* tablo ayın sonunda başlıyorsa (yeni yıl tablosu) çizelge bir iki satır kalmasın, sonraki ay da eklenir */
			if (!rs && l.length < 10 && ayEk(ay_, 1) <= son.slice(0, 7)) l.push(...ayi(ayEk(ay_, 1)));
			const bas = l[0], bit = l[l.length - 1], A = VAKIT(), o = new Set(diniGunler(bas, bit).filter((x) => x.tur !== 'ramazan').flatMap((x) => [...Array(x.sure)].map((_, i) => gunEkle(x.gun, i)))), ayAd = (g) => tarihYaz(g, { month: 'long', year: 'numeric' });
			const h1 = hicri(bas), h2 = hicri(bit), H = HAY(), hy = rs ? _t('{0} - {1}', ayGun(bas), ayGun(bit)) : h1 && h2 ? (h1.ay === h2.ay ? `${H[h1.ay - 1]} ${h1.yil}` : `${H[h1.ay - 1]} - ${H[h2.ay - 1]} ${h2.yil}`) : '', kay = (k) => { const x = ayEk(ay_, k); return x >= ilk.slice(0, 7) && x <= son.slice(0, 7) ? x : ''; };
			const ok = (k, ad) => { const x = kay(k); return rs || !x ? '<span class="namaz-bs"></span>' : `<button class="ib" ${y.ey('ay', x)} aria-label="${ad}"${k > 0 ? ' style="transform:scaleX(-1)"' : ''}>${y.I('back')}</button>`; };
			return `<div class="namaz-2 namaz-ay"><div><div class="namaz-ab">${ok(-1, _t('Önceki ay'))}<p><b>${rs ? _t('Ramazan {0}', ra ? ry : '') : ayAd(bas)}</b><small>${hy}</small></p>${ok(1, _t('Sonraki ay'))}</div>${rvar ? `<div class="ch namaz-c"><button ${y.ey('ims', 0)} aria-pressed="${!rs}">${_t('Aylık çizelge')}</button><button ${y.ey('ims', 1)} aria-pressed="${!!rs}">${_t('İmsakiye')}</button></div>` : ''}</div>
<div class="kt namaz-tb ${rs ? 'namaz-im' : ''}" role="table" aria-label="${_t('Vakit çizelgesi')}"><div class="namaz-tr namaz-tb1" role="row"><span></span>${A.map((x, i) => `<span class="${rs && (i === 0 || i === 4) ? 'namaz-rm' : ''}">${rs && i === 4 ? _t('İftar') : x}</span>`).join('')}</div>${l.map((g, i) => { const v = z.oku(g), c = new Date(g + 'T12:00:00Z').getUTCDay(); return `${!rs && i && g.endsWith('-01') ? `<h4>${ayAd(g)}</h4>` : ''}<div class="namaz-tr ${g === z.gun ? 'namaz-on' : g < z.gun ? 'namaz-gec' : ''} ${c === 5 ? 'namaz-cm' : ''}" role="row"><span class="${o.has(g) ? 'namaz-oz' : ''}"><b>${rs ? i + 1 : +g.slice(8)}</b><small>${rs ? ayGun(g) : tarihYaz(g, { weekday: 'short' })}</small></span>${v ? v.map((s, k) => `<span class="${rs && (k === 0 || k === 4) ? 'namaz-rm' : ''}">${s ?? '·'}</span>`).join('') : `<span class="namaz-yk">${_t('Vakit yok')}</span>`}</div>`; }).join('')}</div></div>`;
		};

		/* ---- ekran: hicri takvim ve dini günler ---- */
		const gunAdi = (x) => { const t = tarihYaz(x.gun, { day: 'numeric', month: 'long', weekday: 'long' }); return x.gece ? _t('{0} akşamı', t) : x.sure > 1 && x.tur !== 'ramazan' ? _t('{0}, {1} gün', t, x.sure) : t; };
		const dini = (z) => {
			const D = DINI(), H = HAY(), h = z.h, l = diniGunler(gunEkle(z.gun, 0), gunEkle(z.gun, T.dhep ? 1100 : 400)).filter((x) => x.gun >= z.gun || (x.sure > 1 && x.tur !== 'ramazan')), i0 = l[0];
			const [yl, ay_] = (T.hay ?? (h ? `${h.yil}-${h.ay}` : '')).split('-').map(Number), m = yl ? hicriAy(yl, ay_) : null, oz = new Map(m ? diniGunler(m.bas, gunEkle(m.bas, m.uzun - 1)).flatMap((x) => (x.tur === 'ramazan' ? [[x.gun, x]] : [...Array(x.sure)].map((_, i) => [gunEkle(x.gun, i), x]))) : []);
			const sec = m && T.hgun >= m.bas && T.hgun < gunEkle(m.bas, m.uzun) ? T.hgun : m && z.gun >= m.bas && z.gun < gunEkle(m.bas, m.uzun) ? z.gun : m?.bas, kay = (k) => { const i = yl * 12 + ay_ - 1 + k, a = [Math.floor(i / 12), (i % 12) + 1]; return hicriAy(...a) ? a.join('-') : ''; }, ok = (k, ad) => { const x = kay(k); return x ? `<button class="ib" ${y.ey('hay', x)} aria-label="${ad}"${k > 0 ? ' style="transform:scaleX(-1)"' : ''}>${y.I('back')}</button>` : '<span class="namaz-bs"></span>'; };
			const bos = m ? (new Date(m.bas + 'T12:00:00Z').getUTCDay() + 6) % 7 : 0, sh = sec ? hicri(sec) : null, so = sec ? oz.get(sec) : null;
			const takvim = m ? `<section class="kt namaz-tk"><div class="namaz-ab">${ok(-1, _t('Önceki ay'))}<p><b>${H[ay_ - 1]} ${yl}</b><small>${_t('{0} - {1}', tarihYaz(m.bas, { day: 'numeric', month: 'long' }), tarihYaz(gunEkle(m.bas, m.uzun - 1), { day: 'numeric', month: 'long', year: 'numeric' }))}</small></p>${ok(1, _t('Sonraki ay'))}</div><div class="namaz-tg">${HGUN().map((x) => `<span>${x}</span>`).join('')}${'<u></u>'.repeat(bos)}${[...Array(m.uzun)].map((_, i) => { const g = gunEkle(m.bas, i); return `<button ${y.ey('hgun', g)} class="${g === z.gun ? 'namaz-bg' : ''} ${oz.has(g) ? 'namaz-oz' : ''}" aria-pressed="${g === sec}" aria-label="${i + 1} ${H[ay_ - 1]}, ${tarihYaz(g, { day: 'numeric', month: 'long' })}"><b>${i + 1}</b><small>${+g.slice(8)}</small></button>`; }).join('')}</div>${sh ? `<p class="namaz-sg"><b>${hicriYaz(sh)}</b><span>${tarihYaz(sec, { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })}</span>${so ? `<em>${D[so.tur]}</em>` : ''}</p>` : ''}</section>` : '';
			const kac = i0 ? gunFark(z.gun, i0.gun) : 0, bas = i0 ? `<section class="namaz-n">${zemin('gece')}<div><strong>${D[i0.tur]}</strong><span>${gunAdi(i0)}</span><span>${hicriYaz(hicri(i0.gun))}</span></div>${kac > 1 ? `<p><b>${kac}</b>${_t('gün|kalan')}</p>` : `<p class="namaz-by">${kac <= 0 ? _t('Bugün') : _t('Yarın')}</p>`}</section>` : '';
			const satir = (x) => { const k = gunFark(z.gun, x.gun); return `<div class="namaz-d"><i><b>${+x.gun.slice(8)}</b>${tarihYaz(x.gun, { month: 'short' })}</i><span>${D[x.tur]}<small>${gunAdi(x)}</small></span><em>${k <= 0 ? _t('Sürüyor') : k === 1 ? _t('Yarın') : _t('{0} gün', k)}</em></div>`; };
			let yil = z.gun.slice(0, 4); const kalan = l.filter((x) => x !== i0);
			return `<div class="namaz-2"><div>${bas}${takvim}</div><div><section class="kt namaz-dl">${kalan.map((x) => { const yy = x.gun.slice(0, 4), b = yy !== yil ? `<h4>${yy}</h4>` : ''; yil = yy; return b + satir(x); }).join('')}</section>${T.dhep ? '' : `<button class="ch dz namaz-dh" ${y.ey('dhep')}>${_t('Sonraki yıllar')}</button>`}</div></div>`;
		};

		/* ---- ekran: kıble ---- */
		let don = 0, hizali = false, dinle = null, kb = 0;
		const kapat = () => { if (dinle) { window.removeEventListener('deviceorientationabsolute', dinle); window.removeEventListener('deviceorientation', dinle); dinle = null; } T.pus = ''; hizali = false; don = 0; };
		const yerNok = (z) => T.kon || koor(z.q);
		/** Telefonun baktığı yön ile kıble arasındaki fark: artı sağa, eksi sola. */
		const farkA = (b) => ((b - don) % 360 + 540) % 360 - 180;
		const yonYazi = (b) => { const f = Math.round(farkA(b)); return Math.abs(f) <= 4 ? _t('Kıble yönündesin') : f > 0 ? _t('{0}° sağa dön', f) : _t('{0}° sola dön', -f); };
		/* kadran ekranı yeniden çizmeden döner */
		const cevir = () => {
			const e = T.sek === 'kible' && y.$('.namaz-ac', y.c);
			if (!e) return;
			const r = -don, dg = Math.abs(farkA(kb)) <= 4, t = y.$('.namaz-yn', y.c), m = yonYazi(kb);
			y.$('.namaz-dn', e).setAttribute('transform', `rotate(${r.toFixed(1)} 150 150)`); y.$('.namaz-kb', e).setAttribute('transform', `rotate(${(-kb - r).toFixed(1)})`); y.$$('.namaz-hf', e).forEach((q) => q.setAttribute('transform', `rotate(${(-r).toFixed(1)})`));
			e.classList.toggle('namaz-dg', dg);
			if (t && t.textContent !== m) t.textContent = m;
			if (dg && !hizali) navigator.vibrate?.(18);
			hizali = dg;
		};
		const kibleEk = (z) => {
			const k = yerNok(z);
			if (!k) { const s = y.oku('koor/' + z.q.id, { taze: 300 * G, omur: 400 * G }, async (al) => koorOku(await al(koorUrl(z.q.adEn ?? z.q.ad)), ulke(z.q.ulke)?.[1] ?? '')); return `<div class="cn-hal"><b>${s.hata ? _t('Bu yerin konumu bilinmiyor') : _t('Yer aranıyor')}</b><small>${_t('Kıble telefonun konumuyla da bulunur. Konumun hiçbir yere gönderilmez.')}</small><button class="ch dz" ${y.ey('konum')}>${_t('Konumumu kullan')}</button></div>`; }
			const b = kible(k.en, k.boy), km = y.mesafe(k, KABE), ac = T.pus === 'acik', ks = kibleSaati(z.gun, k.en, k.boy, z.tz), Y = [_t('K|yön'), _t('D|yön'), _t('G|yön'), _t('B|yön')], r = ac ? -don : 0;
			const cizgi = [...Array(72)].map((_, i) => { const a = i * 5 * Math.PI / 180, u = i % 18 === 0 ? 0 : i % 6 === 0 ? 11 : 6, p = (q) => `${(150 + q * Math.sin(a)).toFixed(1)} ${(150 - q * Math.cos(a)).toFixed(1)}`; return u ? `<path d="M${p(134)}L${p(134 - u)}" opacity="${i % 6 ? .4 : .8}"/>` : ''; }).join('');
			const harf = Y.map((x, i) => { const a = i * Math.PI / 2; if (Math.abs((b - i * 90 + 540) % 360 - 180) < 15) return ''; return `<g transform="translate(${(150 + 122 * Math.sin(a)).toFixed(1)} ${(150 - 122 * Math.cos(a)).toFixed(1)})"><text class="namaz-hf" text-anchor="middle" y="6.500" font-size="${i ? 17 : 19}" font-weight="700" fill="${i ? '#fff' : '#ff8f7a'}" transform="rotate(${(-r).toFixed(1)})">${x}</text></g>`; }).join('');
			const kadran = `<div class="namaz-p ${ac ? 'namaz-ac' : ''} ${ac && Math.abs(farkA(b)) <= 4 ? 'namaz-dg' : ''}"><svg viewBox="0 0 300 300" role="img" aria-label="${_t('Kıble {0}°', Math.round(b))}"><circle cx="150" cy="150" r="146" class="namaz-p0"/><g class="namaz-dn" transform="rotate(${r.toFixed(1)} 150 150)"><g stroke="#fff" stroke-width="2" stroke-linecap="round">${cizgi}</g>${harf}<g transform="rotate(${b.toFixed(1)} 150 150)"><path d="M150 101V84" stroke="#ffd45c" stroke-width="6" stroke-linecap="round"/><path d="M150 61l13 25h-26z" fill="#ffd45c" stroke="#ffd45c" stroke-width="2" stroke-linejoin="round"/><g transform="translate(150 36)"><circle r="21" fill="#ffd45c"/><g class="namaz-kb" transform="rotate(${(-b - r).toFixed(1)})">${KABE_SVG}</g></g></g></g><circle cx="150" cy="150" r="50" class="namaz-p1"/>${ac ? '<path d="M150 1l8 14h-16z" fill="#fff"/>' : ''}</svg><p><b>${Math.round(b)}°</b><small>${YON()[Math.round(b / 45) % 8]}</small></p></div>`;
			const dugme = T.pus === 'bekle' ? `<p class="namaz-yn">${_t('Pusula açılıyor')}</p>` : ac ? `<p class="namaz-yn" role="status">${yonYazi(b)}</p>` : T.pus === 'yok' ? `<p class="tip">${_t('Bu cihaz yön bilgisi vermiyor. Yukarı kuzeydir: açıyı bir haritayla ya da kıble saatiyle bulabilirsin.')}</p><button class="ch dz namaz-dh" ${y.ey('pusula')}>${_t('Yeniden dene')}</button>` : T.pus === 'izin' ? `<p class="tip">${_t('Pusula için yön izni verilmedi. Uygulamayı kapatıp açınca yeniden sorulur.')}</p>` : `<button class="sv" ${y.ey('pusula')}>${_t('Pusulayı aç')}</button>`;
			return `<div class="namaz-2 namaz-kk"><div>${kadran}</div><div>${dugme}<div class="iki"><section class="kt"><h4>${_t('Kâbe uzaklığı')}</h4><b>${y.km(km)}</b><small>${T.kon ? _t('Konumundan') : esc(ad1(z.q))}</small></section><section class="kt"><h4>${_t('Kıble saati')}</h4><b>${ks ? y.saat(ks, z.tz) : _t('Bugün yok')}</b><small>${ks ? _t('Güneş kıble yönünde') : _t('Güneş ufkun altında')}</small></section></div><p class="sub namaz-ac1">${ac ? _t('Telefonu yere paralel tut. Metal ve mıknatıs pusulayı şaşırtır; ok titriyorsa telefonu havada sekiz çizerek gezdir.') : ks ? _t('Kıble saatinde yüzünü güneşe dönersen kıbleye dönmüş olursun.') : _t('Açı, kuzeyden saat yönünde ölçülür.')}</p></div></div>`;
		};

		/* ---- yer seçimi ---- */
		const bulunan = new Map();
		const yerSatir = (q, alt) => { bulunan.set(q.id, q); return y.satir('sec', q.id, esc(ad1(q)), alt, yer()?.id === q.id); };
		const ileri = (ey, a, ad) => `<button class="rw namaz-il" ${y.ey(ey, a)}><span>${ad}</span>${svg('<path d="M9.500 5l7 7-7 7"/>')}</button>`;
		const yerAlt = (q) => (+q.id >= 1e5 ? _t('Vakitler il merkezinden') : '');
		const ayarlar = () => {
			const q = yer(), hv = y.havaYeri(), hp = hv ? y.ilBul(hv.ad) : 0, hAd = hv ? (hp ? y.ilAdi(hp) : hv.ad.split(',')[0].trim()) : '';
			const bas = `<p class="sub">${_t('İlçeni seç. Vakitler Diyanet\'ten alınır, konumun gönderilmez.')}</p>${y.arama('ara', 'ara', _t('İlçe ya da şehir ara'))}`;
			if (T.q) {
				const aranan = T.q, s = y.oku('ara/' + encodeURIComponent(T.q.trim().toLocaleLowerCase('tr')), { taze: 30 * G, omur: 60 * G }, async (al) => yerlerOku(await al(araUrl(aranan)))), k = y.sade(T.q), u = k.length > 1 ? ULKELER.filter((x) => y.sade(x[2]).startsWith(k) || y.sade(x[3]).startsWith(k)).slice(0, 5) : [];
				return `${bas}<div class="cr"><button ${y.ey('kok')}>${_t('Bütün yerler')}</button><i>/</i><span>${esc(T.q)}</span></div>${u.map((x) => ileri('ulke', x[0], x[y.ingilizce() ? 3 : 2])).join('')}${s.deger ? s.deger.slice(0, 40).map((x) => yerSatir(x, [ilYazi(x) === ad1(x) ? '' : ilYazi(x), ulkeAd(x.ulke)].filter(Boolean).map(esc).join(', ') + (yerAlt(x) && '. ' + yerAlt(x)))).join('') || (u.length ? '' : `<p class="sub namaz-yb">${_t('Bu adla yer bulunamadı. İli ya da ülkeyi listeden seçebilirsin.')}</p>`) : y.hal(s, _t('Arama şu an yapılamıyor'))}`;
			}
			if (T.ilk) {
				const u = T.ulk, no = T.ilk, ia = T.ilAd ?? '', s = y.oku(`ilce/${u}/${no}`, { taze: 90 * G, omur: 400 * G }, (al) => ilceCek(al, u, no, ia)), l = s.deger ? [...s.deger].sort((a, b) => (y.sade(b.ad) === y.sade(T.ilAd ?? '')) - (y.sade(a.ad) === y.sade(T.ilAd ?? '')) || a.ad.localeCompare(b.ad, 'tr')) : [];
				return `${bas}<div class="cr"><button ${y.ey('kok')}>${_t('Bütün yerler')}</button>${T.ulk === TURKIYE ? '' : `<i>/</i><button ${y.ey('ulke', T.ulk)}>${esc(ulkeAd(T.ulk))}</button>`}<i>/</i><span>${esc(T.ilAd ?? '')}</span></div>${s.deger ? l.map((x) => yerSatir(x, T.ulk === TURKIYE && y.sade(x.ad) === y.sade(T.ilAd ?? '') ? _t('İl merkezi') : yerAlt(x))).join('') : y.hal(s)}`;
			}
			if (T.ulk && T.ulk !== TURKIYE) {
				const s = (() => { const u = T.ulk, e = y.ingilizce(); return y.oku(`il/${u}${e ? '/en' : ''}`, { taze: 90 * G, omur: 400 * G }, (al) => eyaletCek(al, u, e)); })();
				/* tek eyaletli ülkede ara adım yok */
				if (s.deger?.length === 1) { [T.ilk, T.ilAd] = s.deger[0]; return ayarlar(); }
				return `${bas}<div class="cr"><button ${y.ey('kok')}>${_t('Bütün yerler')}</button><i>/</i><span>${esc(ulkeAd(T.ulk))}</span></div>${s.deger ? s.deger.map((x) => ileri('il', x.join('|'), esc(x[1]))).join('') : y.hal(s)}`;
			}
			const sk = y.sekme('yr', [['tr', _t('Türkiye')], ['dis', _t('Yurt dışı')]]), sira = y.ingilizce() ? 3 : 2;
			return `${bas}${q ? `<p class="tip namaz-t">${y.I('ok')}<span>${esc(adi(q))}</span></p>` : ''}${hAd && y.sade(hAd) !== y.sade(q?.ad ?? '') ? `<div class="ch"><button ${y.ey('oner', hp || hAd)}>${_t('Havadaki şehrin: {0}', esc(hAd))}</button></div>` : ''}<div class="namaz-sk">${sk}</div>${T.yr === 'tr' ? [...Array(81)].map((_, i) => [ilNo(i + 1), y.ilAdi(i + 1)]).sort((a, b) => a[1].localeCompare(b[1], 'tr')).map(([no, ad]) => ileri('il', `${no}|${ad}`, ad)).join('') : ULKELER.filter((x) => x[0] !== TURKIYE).sort((a, b) => a[sira].localeCompare(b[sira], y.dil())).map((x) => ileri('ulke', x[0], x[sira])).join('')}`;
		};
		const kok = () => { if (T.q) y.yaziSil('ara'); T.q = T.ulk = T.ilk = ''; y.basa(); };

		return {
			kart,
			hazir: () => !!yer(),
			ayarAd: () => _t('Yer seç'),
			ayarlar,
			/* ilk seçimde ilçe listesinden geri: il ve ülke listesine döner */
			geri() { if (yer() || !(T.q || T.ulk || T.ilk)) return false; kok(); return true; },
			ekran() {
				if (T.q) y.yaziSil('ara');
				T.q = T.ulk = T.ilk = '';
				const z = hal();
				if (!z.a) return `${y.yer(esc(adi(z.q)))}${y.hal(z.s.deger ? { deger: null, hata: true } : z.s, _t('Vakitler şu an alınamıyor'))}`;
				const ic = { bugun, ay: aylik, dini, kible: kibleEk }, sk = y.sekme('sek', [['bugun', _t('Bugün')], ['ay', _t('Aylık')], ['dini', _t('Dini günler')], ['kible', _t('Kıble')]]), t = z.s.deger;
				const dy = _t('Diyanet İşleri Başkanlığı'), kay = z.hs && !t ? _t('telefonda hesaplandı, Diyanet verisi değildir') : `${y.bag(DIYANET + (t?.m ?? ''), dy)}${t?.k === 'i' ? `, ${y.bag('https://ezanvakti.imsakiyem.com/', 'İmsakiyem API')}` : t?.k === 'e' ? ', ezanvakti.emushaf.net' : ''}`;
				const ek = [z.hs ? _t('Diyanet\'e şu an ulaşılamıyor. Hesaplanan vakitler bir iki dakika farklı olabilir; oruç için ezanı ya da yerel takvimi esas al.') : '', +z.q.id >= 1e5 ? _t('Diyanet {0} için ayrı vakit yayınlamıyor, il merkezinin vakitleri gösteriliyor.', esc(ad1(z.q))) : ''].filter(Boolean).join('<br>');
				/* takvim ile kıble indirilmez, telefondaki tablo ve hesapla çizilir */
				const alt = T.sek === 'dini' ? y.kaynak(_t('Diyanet dini günler takvimi'), null) : T.sek === 'kible' ? y.kaynak(_t('Telefonda hesaplanır. Manyetik sapma: WMM2025, NOAA'), null) : y.kaynak(kay, z.s, ek);
				return `<div class="namaz-ub">${y.yer(esc(adi(z.q)))}${sk}</div>${ic[T.sek](z)}${alt}`;
			},
			eylem: {
				git(a) { T.sek = a; y.basa(); },
				ay(a) { T.ay = a; T.kaydi = 1; },
				ims(a) { T.ims = +a; T.kaydi = 0; },
				hay(a) { T.hay = a; }, hgun(a) { T.hgun = a; }, dhep() { T.dhep = 1; },
				kok, ulke(a) { T.q = T.ilk = ''; T.ulk = a; if (a === TURKIYE) { T.ulk = ''; T.yr = 'tr'; } y.basa(); },
				il(a) { const [no, ...ad] = a.split('|'); T.q = ''; T.ulk = T.ulk && T.ulk !== TURKIYE ? T.ulk : TURKIYE; T.ilk = no; T.ilAd = ad.join('|'); y.basa(); },
				oner(a) { if (/^\d+$/.test(a)) { T.ulk = TURKIYE; T.ilk = ilNo(+a); T.ilAd = y.ilAdi(+a); } else T.q = a; y.basa(); },
				sec(id) { const q = bulunan.get(id); if (!q) return; y.D.yer = q; y.kaydet(); bulunan.clear(); y.yaziSil('ara'); kapat(); for (const k of ['q', 'ulk', 'ilk', 'ilAd', 'ay', 'hay', 'hgun', 'kon', 'ims', 'ayar', 'kaydi']) delete T[k]; T.sek = 'bugun'; y.basa(); },
				async konum() { const k = await y.konum(); if (k) T.kon = k; else y.toast(_t('Konum alınamadı')); y.paint(); },
				pusula() {
					/* iOS izni yalnız dokunuşun içinde sorar */
					const O = globalThis.DeviceOrientationEvent, z = hal(), k = z && yerNok(z);
					if (!O || !k) { T.pus = 'yok'; return; }
					/* süre izin penceresi kapanınca başlar */
					T.pus = 'bekle'; T.pz = Infinity;
					const basla = () => {
						if (T.pus !== 'bekle' || dinle) return;
						/* pusula manyetik kuzeyi ve telefonun üst kenarını verir */
						const sp = sapma(k.en, k.boy, new Date().getFullYear() + new Date().getMonth() / 12);
						kb = kible(k.en, k.boy); T.pz = Date.now();
						dinle = (e) => {
							const ios = typeof e.webkitCompassHeading === 'number', h = ios ? (e.webkitCompassHeading >= 0 && !(e.webkitCompassAccuracy < 0) ? e.webkitCompassHeading : null) : (e.absolute || e.type === 'deviceorientationabsolute') && typeof e.alpha === 'number' ? 360 - e.alpha : null;
							/* iOS yönü bilmeyince doğruluğu -1 yollar: eski yön doğruymuş gibi kalmasın */
							if (h === null) { if (ios && T.pus === 'acik') { T.pus = 'bekle'; T.pz = Date.now(); y.paint(); } return; }
							const g = h + (screen.orientation?.angle ?? window.orientation ?? 0) + sp, f = ((g - don) % 360 + 540) % 360 - 180;
							if (T.pus !== 'acik') { don = g; T.pus = 'acik'; y.paint(); } else don += f * (Math.abs(f) > 40 ? 1 : .2);
							cevir();
						};
						window.addEventListener('deviceorientationabsolute', dinle); window.addEventListener('deviceorientation', dinle);
					};
					if (typeof O.requestPermission === 'function') O.requestPermission().then((r) => { if (r === 'granted') basla(); else { T.pus = 'izin'; y.paint(); } }).catch(() => { T.pus = 'izin'; y.paint(); }); else basla();
				},
			},
			form: { ara() { const q = y.yazi('ara'); if (q.length < 2) return false; T.q = q; T.ulk = T.ilk = ''; y.basa(); } },
			sonra(kap) {
				if (T.sek !== 'kible' && dinle) kapat();
				if (T.sek !== 'ay') T.kaydi = 0;
				/* çizelge açılınca bir kez bugüne iner */
				else if (!T.kaydi && !T.ayar) { const e = kap.querySelector('.namaz-tr.namaz-on'); T.kaydi = 1; if (e) { const r = e.getBoundingClientRect(), q = kap.getBoundingClientRect(); if (r.bottom > q.bottom - 60) kap.scrollTop += r.top - q.top - q.height * .4; } }
			},
			tik() { if (T.pus === 'bekle' && Date.now() - T.pz > 2500) { kapat(); T.pus = 'yok'; y.paint(); } },
			ayril() { kapat(); T.kaydi = 0; T.kon = 0; T.q = T.ulk = T.ilk = ''; },
		};
	},
};
