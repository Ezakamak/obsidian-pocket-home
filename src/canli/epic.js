import { _t } from '../dil.ts';
import { FAB, FIYAT_URL, GUN, KONU, SAAT, ayir, epicOku, epicUrl, fabCek, fabDonem, fabTaze, fiyatOku, konuBag, kucuk, magaza, tazelik } from '../veri/epic.ts';
/* Epic'in kapakları depoda yoktur, kendi sunucusundan gösterilir. Epic ve Fab logosu kullanılmaz. */
const ULKE = ['TR', 'US', 'GB', 'DE', 'FR', 'NL', 'AT', 'BE', 'CH', 'SE', 'IT', 'ES', 'CA', 'AU'];
/* Epic Fan Content Policy 1.10: bu metin olduğu gibi gösterilir, çevrilmez */
const UYARI = 'Portions of the materials used are trademarks and/or copyrighted works of Epic Games, Inc. All rights reserved by Epic. This material is not official and is not endorsed by Epic.';
/* ---- çizimler: kapak gelmediğinde oyun kolu, sürpriz oyunda hediye, Fab'da küp ---- */
const DIS = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 16L17 7M9.500 7H17v7.500"/></svg>', SAG = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.500 6l6 6-6 6"/></svg>';
/** Kalan sürenin halkası: dolu yay, teklifin kalan bölümüdür. */
const halka = (o) => { const k = Math.min(1, Math.max(0, (o.bit - Date.now()) / (o.bit - o.bas))) * 100; return `<svg class="epic-ha" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.500"/><circle cx="10" cy="10" r="7.500" pathLength="100" stroke-dasharray="${k.toFixed(1)} 100" transform="rotate(-90 10 10)"/></svg>`; };

export const epic = {
	id: 'epic', renk: '#4458e0', boy: 'ws',
	ikon: '<path d="M7.500 8h9a4.500 4.500 0 014.300 5.800l-.8 2.700a2.300 2.300 0 01-4 .800L14.500 15.500h-5L8 17.300a2.300 2.300 0 01-4-.8l-.8-2.700A4.500 4.500 0 017.500 8zM8.500 10.500v3M7 12h3M15 11h.1M17 13h.1"/>',
	ad: () => _t('Ücretsiz oyunlar'), aciklama: () => _t('Epic Games ve Fab: bu haftanın ücretsizleri'),
	kur: (y) => {
		const { esc } = y, dil = () => (y.ingilizce() ? 'en-US' : 'tr'), ulke = () => (ULKE.includes(y.D.ulke) ? y.D.ulke : y.ingilizce() ? 'US' : 'TR'), fabVar = () => y.D.fab !== false;
		const ulkeAd = (k) => { try { return new Intl.DisplayNames(y.dil(), { type: 'region' }).of(k); } catch { return k; } };
		/* ---- veri ---- */
		/* önce istek göndermeden eldeki sonuca bakılır, tazelik ona göre hesaplanır */
		const taze = (sor, hesap) => { const s = sor(Infinity); return sor(hesap(s.deger, s.zaman), s); };
		const oyunlar = () => taze((t) => y.oku(`oyun/${dil()}-${ulke()}`, { taze: t, omur: 10 * GUN, bekle: 6e4 }, async (al) => epicOku(await al(epicUrl(dil(), ulke())))), tazelik);
		const fab = () => taze((t, s) => y.oku('fab', { taze: t, omur: 30 * GUN, bekle: SAAT / 4 }, (al) => fabCek(al, s?.deger?.konu)), fabTaze);
		/* yalnız ekran açıkken ve mağaza fiyat vermemişse sorulur */
		const dolar = (l) => { const ad = l.filter((o) => !o.fiyat && !o.surpriz).map((o) => o.ad).sort(); return ad.length ? y.oku('fiyat/' + ad.join('|').slice(0, 160), { taze: GUN, omur: 30 * GUN, bekle: SAAT }, async (al) => fiyatOku(await al(FIYAT_URL), ad)).deger ?? {} : {}; };
		/* ---- yazılar ---- */
		const para = (n, b) => { try { return new Intl.NumberFormat(y.dil(), { style: 'currency', currency: b, currencyDisplay: 'narrowSymbol', minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n); } catch { return `${y.sayi(n, 2)} ${b}`; } };
		const ad = (o) => (o.surpriz ? _t('Sürpriz oyun') : esc(o.ad));
		const kadar = (t) => { const k = y.gunKod(t), n = Date.now(); if (k === y.gunKod(n)) return _t('Bugün son gün'); if (k === y.gunKod(n + GUN)) return _t('Yarına kadar ücretsiz'); const g = y.tarih(t); return /^20\d\d-(09|10)/.test(k) ? _t('{0}\'e kadar ücretsiz', g) : _t('{0}\'a kadar ücretsiz', g); };
		const gunSaat = (t) => `${y.gun(t)} ${y.saat(t)}`, kisa = (t) => (t - Date.now() < 3 * GUN ? gunSaat(t) : `${y.tarih(t, { day: 'numeric', month: y.ingilizce() ? 'short' : 'long', weekday: 'short' })} ${y.saat(t)}`), kaldi = (t) => _t('{0} kaldı', y.geri(t));
		const kapak = (o, dik, w = 1080) => { const a = dik ? o.dikey : o.yatay; return a ? y.resim(kucuk(a, w), dik ? 'epic-r' : 'epic-r en') : ''; };
		/* yalnız dikey kapak varsa: büyütülmüş ve bulanık kopyasının önünde kendi oranında durur */
		const sahne = (o, ufak) => (o.surpriz ? `<i class="epic-s sur"></i>` : `<i class="epic-s">${ufak && o.dikey ? kapak(o, true, 480) : o.yatay ? kapak(o) : o.dikey ? y.resim(kucuk(o.dikey, 120), 'epic-bl') + y.resim(kucuk(o.dikey, 480), 'epic-di') : ''}</i>`);
		/* ---- ana ekran kartı ---- */
		const sure = (o, t = o.bit) => `<em class="epic-p">${t === o.bit ? halka(o) : ''}${y.geri(t)}</em>`;
		const kart = (z) => {
			const s = oyunlar(), { simdi, sirada } = s.deger ? ayir(s.deger) : { simdi: [], sirada: [] }, w = z === 'w', yazi = (b, k) => `<strong class="epic-b${b.length > (w ? 26 : 17) ? ' uz' : ''}">${b}</strong>${k ? `<span class="epic-k">${k}</span>` : ''}`;
			if (!simdi.length && !sirada.length) return `${y.zemin()}<i class="epic-s bos"></i><strong class="m">${_t('Ücretsiz oyunlar')}</strong><span class="epic-k">${s.deger ? _t('Şu an ücretsiz oyun yok') : s.hata ? _t('Bağlantı gelince yenilenir') : ''}</span>`;
			/* şimdi oyun yoksa sıradaki; aynı anda başlayanlar birlikte */
			const acik = simdi.length > 0, hep = acik ? simdi : sirada.filter((q) => q.bas === sirada[0].bas), o = hep[0], t = acik ? o.bit : o.bas, kac = hep.length, etiket = `<em class="epic-e">${acik ? _t('Ücretsiz') : _t('Sıradaki')}</em>`, alt = !acik ? gunSaat(t) : w ? kadar(t) : kaldi(t);
			if (kac < 2) return `${y.zemin()}${sahne(o, !w)}<i class="epic-g"></i>${w && acik ? '' : etiket}${w ? sure(o, t) : ''}${yazi(ad(o), alt)}`;
			/* birden çok oyun: yan yana kapaklar */
			const l = hep.slice(0, w ? 3 : 2), dik = !w || l.length > 2;
			return `${y.zemin()}<i class="epic-c">${l.map((q) => `<i>${q.surpriz ? '<b class="epic-so"></b>' : (kapak(q, dik, dik ? 480 : 1080) || kapak(q, !dik, 480))}${w ? `<b>${ad(q)}</b>` : ''}</i>`).join('')}</i><i class="epic-g"></i>${w && acik ? `<em class="epic-e">${kac > l.length ? _t('{0} oyun', kac) : _t('Ücretsiz')}</em>` : etiket}${w ? sure(o, t) : yazi(_t('{0} oyun', kac), alt)}`;
		};
		/* ---- ayrıntı ekranı ---- */
		const saatler = (t) => { const g = t - Date.now() >= GUN; return `<div class="epic-t" role="timer">${[g && ['G', _t('gün|sayaç')], ['S', _t('saat|sayaç')], ['D', _t('dk|sayaç')], !g && ['N', _t('sn|sayaç')]].filter(Boolean).map(([b, a]) => `<span><b>${y.geri(t, b)}</b>${a}</span>`).join('')}</div>`; };
		const buyuk = (o, dl, tek) => {
			const f = o.fiyat ? para(o.fiyat, o.para) : dl[o.ad] ? para(dl[o.ad], 'USD') : '', ust = [o.yapimci && esc(o.yapimci), o.tur === 'ek' ? _t('Ek içerik') : o.tur === 'paket' ? _t('Paket') : ''].filter(Boolean).join(' · ');
			return `<article class="epic-o${tek ? ' tek' : ''}">${sahne(o)}<div class="epic-i"><h2>${ad(o)}</h2>${ust ? `<small>${ust}</small>` : ''}<p class="epic-f"><b>${_t('Ücretsiz')}</b>${f ? `<s aria-label="${_t('Normal fiyat {0}', f)}">${f}</s>` : ''}${f && !o.fiyat && ulke() !== 'US' ? `<small>${_t('ABD fiyatı')}</small>` : ''}</p>${tek ? `${saatler(o.bit)}<p class="epic-bt">${_t('Bitiş: {0}', gunSaat(o.bit))}</p>` : `<p class="epic-l">${halka(o)}<span>${kaldi(o.bit)}</span><small class="epic-bt">${kisa(o.bit)}</small></p>`}${y.bag(magaza(o.yol, dil()), `${_t('Mağazada aç')}${DIS}`, 'epic-m')}${!o.aciklama ? '' : tek ? `<p class="epic-a">${esc(o.aciklama)}</p>` : `<button class="epic-a" ${y.ey('ac', o.id)} aria-expanded="${y.T.ac === o.id}"><span>${esc(o.aciklama)}</span></button>`}</div></article>`;
		};
		const sirali = (o) => {
			const ic = `${o.surpriz ? `<i class="epic-s sur"></i>` : `<i class="epic-s">${kapak(o, true, 240) || kapak(o, false, 480)}</i>`}<span><b>${ad(o)}</b><small>${kisa(o.bas)}</small>${o.fiyat ? `<small>${_t('Normalde {0}', para(o.fiyat, o.para))}</small>` : ''}</span>`;
			return o.yol ? y.bag(magaza(o.yol, dil()), ic + SAG, 'epic-n') : `<div class="epic-n">${ic}</div>`;
		};
		const fabBol = (s, ikisi) => {
			const f = fabDonem(s.deger), son = Math.max(0, ...(s.deger?.donem ?? []).map((d) => d.bit)), dugme = y.bag(FAB, `${_t('Fab\'da bak')}${DIS}`, 'epic-x');
			return `<section class="epic-fb"><h3>Fab</h3>${f ? `<p class="epic-l">${f.bas > Date.now() ? `<span>${_t('Başlangıç: {0}', gunSaat(f.bas))}</span>` : `${halka(f)}<span>${kadar(f.bit)}<small>${kaldi(f.bit)}</small></span>`}</p><div class="kay epic-ks" data-kay="epic-fab">${f.l.map((o) => y.bag(`https://www.fab.com/listings/${o.id}`, `<i class="epic-s">${y.resim(o.resim, 'epic-r')}</i><span><b>${esc(o.ad)}</b><small>${esc(o.satici)}</small></span>`, 'epic-kr')).join('')}</div>`
				: s.deger || s.hata ? `<div class="kt epic-yok"><div><b>${son ? _t('Son liste bitti: {0}', y.tarih(son)) : s.deger ? _t('Güncel liste yayımlanmadı') : _t('Fab listesi şu an okunamıyor')}</b><small>${son ? _t('Epic yenisini forumda henüz duyurmadı. Fab sayfasında çıkmış olabilir.') : `${_t('Oyun yapımı için iki haftada bir değişen ücretsiz içerikler.')} ${s.deger ? _t('Epic duyurunca burada görünür.') : _t('Bağlantı gelince yenilenir')}`}</small>${dugme}</div></div>` : ikisi ? '' : y.hal(s)}</section>`;
		};
		const ekran = () => {
			const s = oyunlar(), F = fabVar() ? fab() : null, { simdi, sirada } = s.deger ? ayir(s.deger) : { simdi: [], sirada: [] }, dl = dolar(simdi), gp = simdi.some((o) => !o.fiyat && dl[o.ad]);
			const sol = s.deger === null ? y.hal(s) : simdi.map((o) => buyuk(o, dl, simdi.length === 1)).join('') || `<div class="epic-bs"><b>${_t('Şu an ücretsiz oyun yok')}</b>${y.bag(magaza('', dil()), `${_t('Mağazada bak')}${DIS}`, 'epic-x')}</div>`;
			const sag = `${sirada.length ? `<section><h3>${_t('Sıradaki')}</h3><div class="kt">${sirada.map(sirali).join('')}</div></section>` : s.deger ? `<div class="kt epic-yok"><div><b>${_t('Sıradaki oyun')}</b><small>${_t('Epic henüz açıklamadı')}</small></div></div>` : ''}${F ? fabBol(F, s.deger === null) : ''}<button class="kt epic-ay" ${y.ey('ayar')}><span>${_t('Ayarlar')}</span><b>${_t('{0} mağazası', esc(ulkeAd(ulke())))}</b>${SAG}</button>`;
			const bg = (u, a) => y.bag(u, a);
			return `<div class="epic-w"><div class="epic-1">${sol}</div><div class="epic-2">${sag}</div>${y.kaynak([bg(magaza('', dil()), 'Epic Games Store'), F && bg(konuBag(F.deger?.konu ?? KONU), _t('Epic forumu')), gp && bg('https://www.gamerpower.com/', 'GamerPower.com')].filter(Boolean).join(', '), s, `<span class="epic-uy" lang="en">${UYARI}</span>`)}</div>`;
		};
		const ayarlar = () => {
			/* arayüz dilinin kendi ülkesi başta, gerisi ada göre */
			const ilk = y.ingilizce() ? 'US' : 'TR', l = ULKE.map((k) => [k, ulkeAd(k)]).sort((a, b) => (b[0] === ilk) - (a[0] === ilk) || a[1].localeCompare(b[1], y.dil()));
			return `<div class="kt">${y.satir('fab', '', _t('Fab içeriklerini göster'), _t('Oyun yapımı için modeller, ortamlar ve araçlar'), fabVar())}</div><h3>${_t('Mağaza ülkesi')}</h3><p class="sub">${_t('Fiyatlar ve oyun listesi seçtiğin ülkenin mağazasından gelir.')}</p><div class="kt">${l.map(([k, a]) => y.satir('ulke', k, esc(a), '', k === ulke())).join('')}</div>`;
		};
		return {
			kart, ekran, ayarlar, ayarAd: () => _t('Ayarlar'),
			eylem: { ac: (id) => { y.T.ac = y.T.ac === id ? '' : id; }, ulke: (k) => { y.D.ulke = k; y.kaydet(); y.T.ayar = 0; y.basa(); }, fab: () => { y.D.fab = !fabVar(); y.kaydet(); } },
		};
	},
};
