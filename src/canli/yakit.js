import { _t } from '../dil.ts';
import { ANADOLU, AVRUPA, IL, KODLAR, MARKA, buda, bultenOku, bultenSor, eksikGunler, gecerli, gecmisEkle, gunEkle, gunFark, ilIsmi, lpgKim, lpgOku, lpgSor, onceki, orta, ozet, petrolOku, petrolSor, plaka, seri, yakinGun } from '../veri/yakit.ts';

const TZ = 'Europe/Istanbul', DK = 6e4, SA = 36e5, GUN = 864e5;
const RENK = { b: '#23ad88', m: '#d07f1e', l: '#4c8df6' }, AD = { b: () => _t('Benzin'), m: () => _t('Motorin'), l: () => 'LPG' }, YK = ['b', 'm', 'l'];
/*
 * EPDK her servise dakikada bir sorgu ister. Servisler: p benzin ve motorin, l LPG, b Türkiye ortalaması. İstekler tek tek gider;
 * servisinin süresi dolmayan sırasını bekler, ekran yirmi saniyede bir çizildiği için sonra kendiliğinden gönderilir. Hata olunca ara uzar.
 */
const ARA = 61e3, KAPI = { p: {}, l: {}, b: {} };
let ucus = false;
const acikMi = (k) => { const n = Date.now(), a = KAPI[k].acilis ?? 0; return !ucus && (n >= a || a - n > 20 * DK); };

export const yakit = {
	id: 'yakit', renk: '#e0862a', boy: 'ws',
	ikon: '<path d="M5 20.500V6a2.500 2.500 0 012.500-2.500h4A2.500 2.500 0 0114 6v14.500M3.500 20.500h12M7.500 7.500h4v3.500h-4zM14 12.500h1.500a1.500 1.500 0 011.500 1.500v2.500a1.500 1.500 0 003 0V9.500l-2.500-2.500"/>',
	ad: () => _t('Akaryakıt'), aciklama: () => _t('Benzin, motorin ve LPG fiyatları'),
	kur(y) {
		const { esc, I, T } = y;
		const bugun = (t = Date.now()) => y.gunKod(t, TZ), gunAd = (g, o = { day: 'numeric', month: 'long' }) => y.tarih(Date.parse(g + 'T12:00:00+03:00'), o, TZ);
		const yer = (kod) => (kod === AVRUPA ? _t('İstanbul, Avrupa') : kod === ANADOLU ? _t('İstanbul, Anadolu') : ilIsmi(kod));

		/* ---- veri ---- */
		const elle = y.yeniden;
		/**
		 * Cihazın kendi okumaları, ayar dosyasına yazılmaz: sn son istek anı, tr Türkiye ortalaması, gc marka, lg LPG geçmişi.
		 * 0.6'dan önce ayardaydı: buraya taşınır, ayardan kullanıcının sonraki kaydında düşer.
		 */
		const gecmis = () => {
			const D = y.D, eski = ['sn', 'tr', 'gc', 'lg'].filter((k) => D[k] !== undefined);
			let g = y.sakli('gecmis');
			if (!g || typeof g !== 'object') { g = Object.fromEntries(eski.filter((k) => D[k] && typeof D[k] === 'object').map((k) => [k, D[k]])); y.sakla('gecmis', g); }
			for (const k of eski) delete D[k];
			return g;
		};
		/* bağlantı yokken istek EPDK'ya varmamıştır: "Yeniden dene" beklemez; öbür hatalarda dakika dolunca gider */
		const kapiAc = () => { for (const k of Object.values(KAPI)) k.acilis = k.ulasmadi ? 0 : Math.min(k.acilis ?? 0, (k.son ?? 0) + ARA); };
		y.yeniden = (en) => { kapiAc(); elle(en); };
		const hic = async () => null;
		/** taze: ms ya da (eldeki sonuç) => ms. sorgu: gidecek istek, coz: metin → sonuç, sakla(sonuç, geçmiş): sonucu geçmişe yazar. */
		const iste = (ad, taze, sorgu, coz, sakla, omur = 2 * GUN) => {
			/* sonsuz tazelik: istek göndermeden eldekini okur */
			const k = KAPI[ad[0]], eldeki = y.oku(ad, { taze: Infinity, bekle: Infinity, omur, bicim: 1 }, hic);
			if (!acikMi(ad[0])) return eldeki;
			return y.oku(ad, { taze: eldeki.deger === null ? 0 : typeof taze === 'function' ? taze(eldeki) : taze, bekle: ARA, omur, bicim: 1 }, async (al) => {
				const t = Date.now();
				let geldi = false;
				ucus = true; k.son = t; k.acilis = t + ARA;
				/* yanıt gelmeden uygulama kapanırsa da dakika sayılır */
				{ const g = gecmis(); (g.sn ??= {})[ad[0]] = t; y.sakla('gecmis', g); }
				try {
					const s = sorgu(), m = await al(s.url, { govde: s.govde, tur: s.tur, baslik: s.baslik, tekrar: false, sure: 25000 });
					geldi = true;
					const r = coz(m);
					if (r === null) throw new Error(_t('yanıt okunamadı'));
					k.hata = 0; k.ulasmadi = false;
					if (sakla) { const g = gecmis(); sakla(r, g); y.sakla('gecmis', g); }
					return r;
				} catch (e) {
					k.hata = (k.hata ?? 0) + 1; k.ulasmadi = !geldi && !/^(HTTP|iptal)/.test(e?.message) && e?.message !== _t('zaman aşımı');
					k.acilis = t + Math.min(15 * DK, ARA * 2 ** (k.hata - 1));
					throw e;
				} finally { ucus = false; }
			});
		};
		const lpgOzet = (l) => { const o = { [IL]: orta(l.map((q) => q[2])) }; for (const q of l) if (q[0] in MARKA) o[q[0]] = q[2]; return o; };
		const lpgYaz = (G, kod, g, l) => { G.lg ??= {}; G.lg[kod] = buda({ ...G.lg[kod], [g]: lpgOzet(l) }, bugun()); };
		const lpgGunu = (kod, g) => iste(`l/${kod}/${g}`, GUN, () => lpgSor(kod, g), (m) => { const l = lpgOku(m); return l && { g, l }; }, (r, G) => lpgYaz(G, kod, g, r.l));
		const bulten = (g) => iste(`b/${g}`, g === bugun() ? SA : GUN, () => bultenSor(g), bultenOku, (r, G) => { if (r.length) G.tr = buda({ ...G.tr, [g]: r }, bugun()); });
		/** Ekranda gösterilecek her şey. ekran: false iken yalnız kart için gerekenler istenir. */
		function veri(ekran) {
			const D = y.D, G = gecmis(), kod = D.il, b = bugun(), dun = gunEkle(b, -1);
			/* uygulama kapanıp hemen açılsa da dakika kuralı sürer */
			for (const [k, t] of Object.entries(G.sn ?? {})) if (KAPI[k] && KAPI[k].acilis === undefined && t <= Date.now()) KAPI[k].acilis = t + ARA;
			/* fiyatlar gece değişir: bugününki gelene kadar iki saatte bir, geldikten sonra seyrek bakılır */
			const ps = iste(`p/${kod}`, (s) => (s.deger.g < b ? (bugun(s.zaman) < b ? SA : 2 * SA) : 12 * SA), () => petrolSor(kod), (m) => { const p = petrolOku(m); return p && { ...p, g: gecerli(p.g, bugun()) }; }, (p, H) => { H.gc ??= {}; H.gc[kod] = gecmisEkle(H.gc[kod] ?? [], p.g, ozet(p.l, D.mk)); }, 7 * GUN);
			/* bugünün LPG listesi alınamadıysa sıradaki istek dünkünedir; yoksa hep bugün denenir */
			if (KAPI.l.hata % 2 && !G.lg?.[kod]?.[dun]) lpgGunu(kod, dun);
			const ls = iste(`l/${kod}`, (s) => (s.deger.g < b ? SA : 12 * SA), () => lpgSor(kod, bugun()), (m) => { const l = lpgOku(m); return l && { g: bugun(), l }; }, (r, H) => lpgYaz(H, kod, r.g, r.l), 7 * GUN);
			if (!G.tr?.[b]) bulten(b);
			if (!G.tr?.[dun]) bulten(dun);
			const ld = G.lg?.[kod]?.[dun] && ls.deger ? ls : lpgGunu(kod, dun);
			if (ekran && ps.deger) { for (const g of eksikGunler(Object.keys(G.tr ?? {}), b)) bulten(g); if (T.yk === 'l') for (const g of eksikGunler(Object.keys(G.lg?.[kod] ?? {}), b)) lpgGunu(kod, g); }
			/* gece yarısından sonra bugünün LPG listesi henüz yoksa dünkü, günüyle gösterilir */
			const ln = ls.deger ? ls : ld.deger ? { ...ld, hata: ls.hata } : ls, p = ps.deger, l = ln.deger?.l ?? [], kim = p?.l.some((q) => q[0] === D.mk) ? D.mk : '';
			return { kod, b, ps, ls: ln, p, l, kim, g: p?.g ?? b, lg: ln.deger?.g ?? b };
		}
		/** Seçili markanın (yoksa ilin) üç fiyatı; null: o marka bildirmiyor. */
		const fiyat = (v) => {
			const o = ozet(v.p.l, v.kim)[v.kim || IL], k = lpgKim(v.kim);
			return { b: o[0] || null, m: o[1] || null, l: (v.kim ? v.l.find((q) => q[0] === k)?.[2] : orta(v.l.map((q) => q[2]))) ?? null };
		};
		/**
		 * Bir günlük değişim. Cihazda dünkü okuma varsa markanın kendisi, yoksa Türkiye ortalaması; LPG'de şirketin o günlere bildirdiği fiyat.
		 * tr: benzin ve motorin Türkiye ortalamasından, g: hangi günün değişimi.
		 */
		const fark = (v) => {
			const G = gecmis(), tr = G.tr ?? {}, lg = G.lg?.[v.kod] ?? {}, k = v.kim || IL, lk = lpgKim(k), e = onceki(G.gc?.[v.kod] ?? [], k, v.g), f = fiyat(v), dun = gunEkle(v.g, -1), r = { b: null, m: null, l: null, g: v.g, tr: false };
			if (e && e.g === dun && f.b && f.m && e.f[0] && e.f[1]) { r.b = f.b - e.f[0]; r.m = f.m - e.f[1]; }
			else { const g = [v.g, dun].find((q) => tr[q] && tr[gunEkle(q, -1)]); if (g) { const a = tr[g], z = tr[gunEkle(g, -1)]; r.b = a[0] - z[0]; r.m = a[1] - z[1]; r.g = g; r.tr = true; } }
			const a = lg[r.g]?.[lk], z = lg[gunEkle(r.g, -1)]?.[lk];
			if (a && z) r.l = a - z;
			return r;
		};

		/* ---- parçalar ---- */
		const tl = (k, b = 2) => y.sayi(k / 100, b), OK = (c) => `<svg class="yakit-ok" viewBox="0 0 10 10" aria-hidden="true"><path d="${c}"/></svg>`;
		/** Büyük fiyat: tabeladaki gibi kuruş küçük ve yukarıda. */
		const buyuk = (k) => { const s = tl(k); return `<b class="yakit-f${k >= 10000 ? ' yakit-uz' : ''}">${s.slice(0, -3)}<i>${s.slice(-3)}</i></b>`; };
		const degisim = (d) => (d === null ? '' : Math.abs(d) < 0.5 ? `<em class="yakit-g">${OK('M1.500 4h7v2h-7z')}${_t('aynı')}</em>` : `<em class="yakit-g ${d > 0 ? 'yakit-art' : 'yakit-az'}">${OK(d > 0 ? 'M5 1.500l4 7H1z' : 'M5 8.500l-4-7h8z')}${tl(Math.abs(d))}<span class="yakit-gz">${d > 0 ? _t('zam') : _t('indirim')}</span></em>`);
		const rozet = (kim, ad) => `<i class="yakit-r" style="--m:${MARKA[kim]?.[1] ?? '#5b6b86'}">${esc([...ad][0])}</i>`;
		const markaAd = (v) => (v.kim ? v.p.l.find((q) => q[0] === v.kim)[1] : _t('İl geneli'));

		/* ---- ana ekran kartı ---- */
		const sacak = (a, b = '', cls = '') => `<i class="yakit-z"></i><span class="yakit-s ${cls}"><b>${a}</b>${b ? `<small>${b}</small>` : ''}</span>`;
		const bosKart = (bas, b, alt) => `${sacak(bas)}<strong class="m yakit-bs">${b}</strong><span class="yakit-ba">${alt}</span>`;
		const kart = (z) => {
			if (!y.D.il) return bosKart(_t('Akaryakıt'), _t('İlini seç|yakıt'), z === 'w' ? _t('Benzin, motorin ve LPG fiyatları burada görünür') : _t('Fiyatlar burada görünür'));
			const v = veri(false), ad = esc(yer(v.kod));
			if (!v.p) return v.ps.hata ? bosKart(ad, _t('Fiyat alınamadı'), _t('Bağlantı gelince yenilenir')) : bosKart(ad, _t('Fiyatlar geliyor'), 'EPDK');
			const f = fiyat(v), d = fark(v), eski = v.g < v.b ? gunAd(v.g) : '', mk = v.kim ? esc(markaAd(v)) : '';
			if (z === 'w') { const l = YK.filter((q) => f[q]); return `${sacak(ad, eski || mk || _t('İl geneli'))}<span class="yakit-u${l.length < 3 ? ' yakit-iu' : ''}">${l.map((q) => `<span class="yakit-t" style="--y:${RENK[q]}"><small>${AD[q]()}</small>${buyuk(f[q])}${degisim(d[q])}</span>`).join('')}</span>`; }
			const ilk = f[y.D.yk] ? y.D.yk : 'b', son = ilk === 'b' ? 'm' : 'b';
			/* İstanbul'da fiyat yakaya göre değişir: önce yaka yazılır, dar kartta sığmayan il adı gizlenir */
			const [ilad, yaka] = ad.split(', ');
			return `${eski || mk || !yaka ? sacak(eski || mk || ad) : sacak(yaka, ilad, 'yakit-sy')}<span class="yakit-t yakit-tek" style="--y:${RENK[ilk]}"><small>${AD[ilk]()}</small>${buyuk(f[ilk] ?? 0)}${degisim(d[ilk])}</span>${f[son] ? `<span class="yakit-a${f[son] >= 10000 ? ' yakit-uz' : ''}" style="--y:${RENK[son]}"><small>${AD[son]()}</small><b>${tl(f[son])}</b></span>` : ''}`;
		};

		/* ---- ekran ---- */
		const cipler = (v) => {
			const s = Object.keys(MARKA), l = v.p.l.filter((q) => q[0] in MARKA || q[0] === v.kim).sort((a, b) => ((s.indexOf(a[0]) + 99) % 99) - ((s.indexOf(b[0]) + 99) % 99));
			return `<div class="ch kay yakit-c" data-kay="yakit-marka"><button ${y.ey('marka', '')} aria-pressed="${!v.kim}">${_t('İl geneli')}</button>${l.map((q) => `<button ${y.ey('marka', q[0])} aria-pressed="${v.kim === q[0]}">${rozet(q[0], q[1])}${esc(q[1])}</button>`).join('')}</div>`;
		};
		const pano = (v, f, d) => `<div class="yakit-u yakit-by" role="tablist" aria-label="${_t('Yakıt')}">${YK.map((q) => `<button role="tab" class="yakit-t" style="--y:${RENK[q]}" ${y.ey('yk', q)} aria-selected="${T.yk === q}"><small>${AD[q]()}</small>${f[q] ? buyuk(f[q]) + degisim(d[q]) : q === 'l' && !v.ls.deger ? `<span class="yakit-hy">${v.ls.hata ? _t('Fiyat alınamadı') : _t('Fiyat geliyor')}</span>` : `<b class="yakit-f yakit-yok">${_t('Yok')}</b>`}</button>`).join('')}</div>`;
		const altyazi = (v, f, d) => {
			const s = [];
			if (v.kim && !f.l && v.ls.deger) s.push(_t('{0} LPG fiyatı bildirmiyor.', esc(markaAd(v))));
			if (v.g < v.b) s.push(_t('{0} fiyatları.', gunAd(v.g)));
			if (f.l && v.lg < v.g) s.push(_t('LPG fiyatı {0} gününden.', gunAd(v.lg)));
			if (d.b !== null || d.l !== null) s.push(`${d.g === v.b ? _t('Oklar düne göre.') : _t('Oklar {0} değişimi.', gunAd(d.g))}${d.tr ? ' ' + _t('Benzin ve motorinde Türkiye ortalaması.') : ''}`);
			return s.length ? `<p class="yakit-n">${s.join(' ')}</p>` : '';
		};
		/** Seçili yakıtta markalar, ucuzdan pahalıya. */
		const satirlar = (v) => (T.yk === 'l' ? v.l.map((q) => [q[0], q[1], q[2]]) : v.p.l.map((q) => [q[0], q[1], q[T.yk === 'b' ? 2 : 3]]).filter((q) => q[2])).sort((a, b) => a[2] - b[2] || a[1].localeCompare(b[1], y.dil()));
		const karsilastir = (v) => {
			const h = satirlar(v), bil = h.filter((q) => q[0] in MARKA || q[0] === v.kim), l = T.tum || bil.length < 3 ? h : bil, k = h.length - bil.length;
			if (!h.length) return `<div class="kt yakit-k"><h4>${AD[T.yk]()}</h4>${y.hal(v.ls, _t('LPG fiyatları şu an alınamıyor'))}</div>`;
			const a = l[0][2], z = l.at(-1)[2], sec = T.yk === 'l' ? lpgKim(v.kim) : v.kim;
			return `<div class="kt yakit-k" style="--y:${RENK[T.yk]}"><h4>${_t('{0} fiyatı, markalara göre', AD[T.yk]())}</h4>${l.map((q) => {
				const tikla = v.p.l.some((x) => x[0] === q[0]), e = q[2] - a, ic = `${rozet(q[0], q[1])}<span class="yakit-m"><span>${esc(q[1])}</span><u><i style="width:${(z > a ? 6 + 94 * e / (z - a) : 6).toFixed(1)}%"></i></u></span><span class="yakit-p"><b>${tl(q[2])}</b><small>${e ? '+' + tl(e) : _t('en ucuz')}</small></span>`;
				return tikla ? `<button class="yakit-sr" ${y.ey('marka', q[0])} aria-pressed="${q[0] === sec}">${ic}</button>` : `<div class="yakit-sr">${ic}</div>`;
			}).join('')}${k > 0 && bil.length >= 3 ? `<button class="yakit-tm" ${y.ey('tum')} aria-expanded="${!!T.tum}">${T.tum ? _t('Yalnız bilinen markalar') : _t('{0} marka daha', k)}</button>` : ''}</div>`;
		};

		/* ---- değişim: son dört hafta ---- */
		const cizgi = (v) => {
			const G = gecmis(), i = T.yk === 'b' ? 0 : 1, lg = G.lg?.[v.kod] ?? {}, ilk = gunEkle(v.b, -28), lk = lpgKim(v.kim || IL), icinde = (l) => l.filter((q) => q[1] && q[0] >= gunEkle(ilk, -2) && q[0] <= v.b).sort((a, b) => a[0].localeCompare(b[0]));
			const dizi = (k) => icinde(Object.entries(lg).map(([g, o]) => [g, o[k]]));
			if (T.yk === 'l') { const a = dizi(IL), b = v.kim ? dizi(lk) : []; return b.length > 1 ? [[markaAd(v), b], [_t('İl geneli'), a]] : [[_t('İl geneli'), a]]; }
			const tr = icinde(Object.entries(G.tr ?? {}).map(([g, f]) => [g, f[i]])), kendi = icinde(seri(G.gc?.[v.kod] ?? [], v.kim || IL, i));
			/* markanın kendi çizgisi, birkaç günlük okuma birikince */
			return kendi.length > 2 && gunFark(kendi.at(-1)[0], kendi[0][0]) >= 3 ? [[_t('Türkiye ortalaması'), tr], [v.kim ? markaAd(v) : yer(v.kod), kendi]] : [[_t('Türkiye ortalaması'), tr]];
		};
		const grafik = (v, L) => {
			const [, a] = L[0], ek = L[1]?.[1] ?? [], hep = [...a, ...ek].map((q) => q[1]), W = 320, H = 128, X0 = 30, X1 = 308, Y0 = 14, Y1 = 104, ilk = a[0][0] < gunEkle(v.b, -28) ? a[0][0] : gunEkle(v.b, -28), n = gunFark(v.b, ilk);
			let en = Math.min(...hep), cok = Math.max(...hep);
			const adim = [50, 100, 200, 500, 1000, 2000].find((q) => (Math.ceil(cok / q) - Math.floor(en / q)) <= 3) ?? 5000;
			en = Math.floor(en / adim) * adim; cok = Math.max(Math.ceil(cok / adim) * adim, en + adim);
			const x = (g) => X1 - (X1 - X0) * gunFark(v.b, g) / n, yy = (k) => Y1 - (Y1 - Y0) * (k - en) / (cok - en), yol = (l) => 'M' + l.map((q) => `${x(q[0]).toFixed(1)} ${yy(q[1]).toFixed(1)}`).join('L'), son = a.at(-1), cz = [], sec = a.find((q) => q[0] === T.ng);
			for (let k = en; k <= cok; k += adim) cz.push(`<path class="yakit-iz" d="M${X0} ${yy(k).toFixed(1)}H${X1}"/><text x="${X0 - 6}" y="${(yy(k) + 3.5).toFixed(1)}" text-anchor="end">${tl(k, adim < 100 ? 1 : 0)}</text>`);
			const dok = a.map((q, i) => { const s = i ? (x(a[i - 1][0]) + x(q[0])) / 2 : X0 - 8, e = a[i + 1] ? (x(a[i + 1][0]) + x(q[0])) / 2 : W; return `<rect x="${s.toFixed(1)}" y="0" width="${(e - s).toFixed(1)}" height="${Y1 + 6}" fill="transparent" ${y.ey('ng', q[0])} role="button" aria-label="${gunAd(q[0])} ${tl(q[1])}"/>`; }).join('');
			const o = sec ?? son, ox = x(o[0]), oy = yy(o[1]), et = `${sec ? gunAd(o[0], { day: 'numeric', month: 'short' }) + '  ' : ''}${tl(o[1])}`, gen = et.length * 6.1 + 14, ex = Math.max(X0, Math.min(W - gen, ox - gen / 2)), ey = oy < 40 ? oy + 11 : oy - 31;
			return `<svg class="yakit-e" viewBox="0 0 ${W} ${H}" role="img" aria-label="${_t('Son dört haftanın fiyat eğrisi')}">${cz.join('')}<path class="yakit-dl" d="${yol(a)}L${x(son[0]).toFixed(1)} ${Y1}L${x(a[0][0]).toFixed(1)} ${Y1}Z"/>${ek.length ? `<path class="yakit-ck2" d="${yol(ek)}"/>` : ''}<path class="yakit-ck" d="${yol(a)}"/>${a.length < 12 ? a.map((q) => `<circle cx="${x(q[0]).toFixed(1)}" cy="${yy(q[1]).toFixed(1)}" r="2.600"/>`).join('') : ''}${sec ? `<path class="yakit-im" d="M${ox.toFixed(1)} ${Y0}V${Y1}"/>` : ''}<circle class="yakit-uc" cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="5"/><rect class="yakit-eb" x="${ex.toFixed(1)}" y="${ey.toFixed(1)}" width="${gen.toFixed(1)}" height="20" rx="10"/><text class="yakit-ey" x="${(ex + gen / 2).toFixed(1)}" y="${(ey + 14).toFixed(1)}" text-anchor="middle">${et}</text><text x="${X0}" y="${H - 6}">${gunAd(ilk, { day: 'numeric', month: 'short' })}</text><text x="${X1}" y="${H - 6}" text-anchor="end">${_t('Bugün')}</text>${dok}</svg>`;
		};
		const degisimler = (v) => {
			const L = cizgi(v), a = L[0][1], son = a.at(-1), gunler = a.map((q) => q[0]), bak = son ? [[_t('1 gün'), 1, 0], [_t('1 hafta'), 7, 2], [_t('4 hafta'), 28, 3]].map(([ad, n, pay]) => [ad, yakinGun(gunler.filter((g) => g < son[0]), gunEkle(son[0], -n), pay)]).filter((q) => q[1]) : [];
			/* tek başına "dün" üstteki oklarda zaten var */
			if (bak.length < 2) return '';
			const uzun = a.length > 2 && gunFark(son[0], a[0][0]) >= 6;
			return `<div class="kt yakit-k" style="--y:${RENK[T.yk]}"><h4>${_t('{0} fiyatının değişimi', AD[T.yk]())}</h4><div class="yakit-h">${bak.map(([ad, g]) => `<div><small>${ad}</small>${degisim(son[1] - a.find((q) => q[0] === g)[1])}<small>${gunAd(g, { day: 'numeric', month: 'short' })}</small></div>`).join('')}</div>${uzun ? grafik(v, L) : ''}<p class="yakit-l">${L.map((q, i) => `<span class="${i ? 'yakit-iki2' : ''}"><i></i>${esc(q[0])}</span>`).join('')}</p></div>`;
		};
		/* ---- depo ---- */
		const depo = (v, f) => {
			const n = y.D.lt ?? 50, l = satirlar(v).filter((q) => q[0] in MARKA), kendi = f[T.yk], fk = l.length && kendi ? (kendi - l[0][2]) * n : 0;
			return `<div class="kt yakit-k yakit-dk"><div class="yakit-dp"><button class="ib" ${y.ey('lt', -5)} aria-label="${_t('Azalt')}">${I('minus')}</button><span><b>${_t('{0} litre', n)}</b><small>${_t('depo tutarı')}</small></span><button class="ib" ${y.ey('lt', 5)} aria-label="${_t('Artır')}">${I('plus')}</button></div><div class="yakit-h">${YK.filter((q) => f[q]).map((q) => `<div class="${q === T.yk ? 'yakit-sc' : ''}" style="--y:${RENK[q]}"><small><i></i>${AD[q]()}</small><b>${_t('{0} ₺', tl(f[q] * n, 0))}</b></div>`).join('')}</div>${fk >= 100 ? `<p class="yakit-n">${_t('{0} markasında {1} ₺ daha az.', esc(l[0][1]), tl(fk, 0))}</p>` : ''}</div>`;
		};
		const kaynak = (s) => y.kaynak(`<span class="yakit-ky">${y.bag('https://www.epdk.gov.tr/Detay/Icerik/3-0-158/akaryakıtfiyat', 'EPDK')}</span>`, s, _t('Dağıtım şirketlerinin bildirdiği tavsiye fiyatlarının il ortalaması, LPG’de tavan fiyat. İstasyondaki fiyat farklı olabilir. Ortadan çok sapan bildirimler gösterilmez.'));
		const ekran = () => {
			T.yk ??= y.D.yk ?? 'b';
			const v = veri(true), bas = y.yer(esc(yer(v.kod)));
			if (!v.p) return bas + y.hal(v.ps, _t('Fiyatlar şu an alınamıyor')) + kaynak(null);
			const f = fiyat(v), d = fark(v);
			return `<div class="yakit-iki"><div>${bas}${cipler(v)}${pano(v, f, d)}${altyazi(v, f, d)}${depo(v, f)}</div><div>${degisimler(v)}${karsilastir(v)}${kaynak(v.ps)}</div></div>`;
		};

		/* ---- ayarlar ---- */
		const sirali = () => KODLAR.map((k) => [k, yer(k)]).sort((a, b) => a[1].localeCompare(b[1], 'tr'));
		const uyar = (ad, s) => y.sade(ad).includes(y.sade(s));
		const ayarlar = () => {
			const D = y.D, ara = y.yazi('il'), p = D.il ? 0 : y.ilBul(y.havaYeri()?.ad ?? ''), on = p ? KODLAR.filter((k) => plaka(k) === p) : [], d = (k, ad, c = '') => `<button class="yakit-i ${c}" ${y.ey('il', k)} data-ad="${esc(y.sade(ad))}" aria-pressed="${D.il === k}" ${ara && !uyar(ad, ara) && !c ? 'hidden' : ''}>${esc(ad)}</button>`;
			return `${D.il ? `<h4 class="yakit-b">${_t('Aracının yakıtı')}</h4><div class="seg yakit-sg">${YK.map((q) => `<button ${y.ey('ana', q)} aria-selected="${(D.yk ?? 'b') === q}">${AD[q]()}</button>`).join('')}</div><h4 class="yakit-b">${_t('İl')}</h4>` : `<p class="sub">${_t('Fiyatlar her ilde farklıdır. Hangi ilde yakıt aldığını seç.')}</p>`}${on.length ? `<div class="yakit-oz">${on.map((k) => d(k, yer(k), 'yakit-on')).join('')}</div>` : ''}${y.arama('ara', 'il', _t('İl ara|yakıt'))}<div class="yakit-il">${sirali().map(([k, ad]) => d(k, ad)).join('')}</div>${kaynak(null)}`;
		};
		const suz = (kap, s) => y.$$('.yakit-il .yakit-i', kap).forEach((e) => { e.hidden = !!s.trim() && !e.dataset.ad.includes(y.sade(s)); });
		const ilSec = (k) => {
			const D = y.D, G = gecmis(), tut = (o) => (o ? Object.fromEntries(Object.entries(o).filter(([q]) => +q === k || +q === D.il)) : o);
			G.gc = tut(G.gc); G.lg = tut(G.lg); y.sakla('gecmis', G); D.il = k;
			T.ayar = 0; T.tum = 0; y.yaziSil('il'); y.basa();
		};
		return {
			kart, ekran, ayarlar, ayarAd: () => (y.D.il ? _t('Akaryakıt ayarları') : _t('Akaryakıt')),
			hazir: () => KODLAR.includes(y.D.il),
			eylem: {
				il: (a) => ilSec(+a),
				marka: (a) => { y.D.mk = y.D.mk === a ? '' : a; },
				yk: (a) => { T.yk = a; T.ng = ''; },
				ana: (a) => { y.D.yk = T.yk = a; },
				lt: (a) => { y.D.lt = Math.max(5, Math.min(150, (y.D.lt ?? 50) + +a)); },
				tum: () => { T.tum = T.tum ? 0 : 1; },
				ng: (a) => { T.ng = T.ng === a ? '' : a; },
			},
			/* Enter: tek il kaldıysa seçilir */
			form: { ara: () => { const s = y.yazi('il'), l = s ? sirali().filter((q) => uyar(q[1], s)) : []; if (l.length === 1) ilSec(l[0][0]); } },
			sonra: (kap) => {
				const e = y.$('[data-fm="yakit_il"]', kap), s = y.$('.yakit-c', kap), b = s && y.$('[aria-pressed=true]', s);
				if (e) e.oninput = () => suz(kap, e.value);
				/* seçili marka şeridin görünen yerine gelir; yalnız seçim değişince, elle kaydırma bozulmaz */
				if (b && T.gor !== (y.D.mk ?? '')) { T.gor = y.D.mk ?? ''; const r = b.getBoundingClientRect(), k = s.getBoundingClientRect(); if (r.right > k.right - 30 || r.left < k.left) s.scrollLeft += r.left - k.left - 20; }
			},
			uyan: kapiAc,
			ayril: () => { T.ng = ''; T.tum = 0; T.gor = null; },
		};
	},
};
