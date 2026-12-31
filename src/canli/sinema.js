import { _t } from '../dil.ts';
import * as v from '../veri/sinema.ts';
/*
 * Sinema: vizyondakiler, yakındakiler ve şehrin salonları. Kaynak Sinemalar.com; yaş sınırı ve YouTube fragmanı Bakanlığın film sınıflandırmasından.
 * Sayfalar yalnız açılınca istenir: ana ekran kartı tek liste, film ve salon sayfası dokununca, "yakında" kendi sekmesinde.
 * Ekranın içinde gezinme y.T.yol yığınıdır: ['f', film] ya da ['s', salon], yanında dönülecek kaydırma yeri.
 */
const SV = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">', DK = 6e4, SA = 60 * DK, GUN = 24 * SA;
const YILDIZ = '<path d="M12 3.600l2.500 5.300 5.800.800-4.200 4 1 5.700-5.100-2.800-5.100 2.800 1-5.700-4.200-4 5.800-.800z"/>';
const S_ = {
	yildiz: `${SV.replace('"i"', '"i sinema-do"')}${YILDIZ}</svg>`, bos: `${SV}${YILDIZ}</svg>`,
	oynat: `${SV.replace('"i"', '"i sinema-do"')}<path d="M8 5.200l11 6.800-11 6.800z"/></svg>`,
	geri: `${SV}<path d="M14.500 5l-7 7 7 7"/></svg>`, ileri: `${SV}<path d="M9.500 5l7 7-7 7"/></svg>`,
	bilet: `${SV}<path d="M4 7h16v3.200a1.800 1.800 0 000 3.600V17H4v-3.200a1.800 1.800 0 000-3.600zM14 7.500v1.500M14 11.300v1.400M14 15v1.500"/></svg>`,
	tel: `${SV}<path d="M6.500 4h3l1.500 4-2 1.500a12 12 0 005.500 5.500l1.500-2 4 1.500v3a1.800 1.800 0 01-2 1.800A15.800 15.800 0 014.700 6a1.800 1.800 0 011.800-2z"/></svg>`,
	yer: `${SV}<path d="M12 21s-6.500-5.700-6.500-11a6.500 6.500 0 0113 0c0 5.300-6.500 11-6.500 11z"/><circle cx="12" cy="10" r="2.300"/></svg>`,
	dis: `${SV}<path d="M9 5H5.500v13.500H19V15M13 5h6v6M19 5l-8.500 8.500"/></svg>`,
};
const turAd = (t) => ({ Aksiyon: _t('Aksiyon'), Animasyon: _t('Animasyon'), Aile: _t('Aile|film'), Belgesel: _t('Belgesel'), 'Bilim Kurgu': _t('Bilim Kurgu'), Biyografi: _t('Biyografi'), Dram: _t('Dram'), Fantastik: _t('Fantastik'), Gerilim: _t('Gerilim'), Gizem: _t('Gizem'), Komedi: _t('Komedi'), Korku: _t('Korku'), Macera: _t('Macera'), Müzik: _t('Müzik|film'), Müzikal: _t('Müzikal'), Romantik: _t('Romantik'), Savaş: _t('Savaş|film'), Spor: _t('Spor|film'), Suç: _t('Suç'), Tarih: _t('Tarih|film'), Western: _t('Western') }[t] ?? t);
const dilAd = (d) => (/dublaj/i.test(d) ? _t('Dublaj') : /altyaz/i.test(d) ? _t('Altyazılı') : /^türkçe$/i.test(d) ? _t('Türkçe') : d);
const yasAd = (q) => { const n = parseInt(q, 10); return !n ? _t('Genel izleyici kitlesi') : q.endsWith('A') ? _t('{0} yaşından küçükler ailesiyle izleyebilir', n) : _t('{0} yaş ve üzeri', n); };
const uyariAd = (q) => ({ 'Şiddet veya Korku': _t('Şiddet veya korku'), 'Olumsuz Örnek': _t('Olumsuz örnek oluşturabilecek davranış'), 'Cinsellik veya Çıplaklık': _t('Cinsellik veya çıplaklık') }[q] ?? q);
const TR = 'Europe/Istanbul';
export const sinema = {
	id: 'sinema', renk: '#8a3ffc', boy: 'ws',
	ikon: '<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><path d="M8 5v14M16 5v14M3.500 9.700H8M3.500 14.300H8M16 9.700h4.500M16 14.300h4.500"/>',
	ad: () => _t('Sinema'), aciklama: () => _t('Vizyondaki filmler, yakında ve seanslar'),
	kur(y) {
		const { esc } = y, T = y.T, bugun = () => y.gunKod(Date.now(), TR), ogle = (g) => Date.parse(g + 'T12:00:00Z');
		const D = () => y.D, sev = () => (Array.isArray(D().sev) ? D().sev : []), sehir = () => (Number.isInteger(D().bolge) ? D().bolge : 0), sehirAd = () => String(D().ad ?? '') || (v.BOLGELER.find((b) => b[0] === sehir())?.[1] ?? '');
		/* ---- veri ---- */
		const O = {
			vizyon: () => y.oku('vizyon', { taze: 6 * SA, omur: 7 * GUN, bicim: 1 }, async (al) => v.vizyonOku(await al(v.ADRES.vizyon, { sure: 20000 }))),
			yakinda: () => y.oku('yakinda', { taze: GUN, omur: 14 * GUN, bekle: 10 * DK, bicim: 1 }, async (al) => v.yakindaOku(await al(v.ADRES.yakinda, { sure: 30000 }), bugun())),
			bugun: () => { const b = sehir(); return y.oku(`bugun/${b}/${bugun()}`, { taze: 6 * SA, omur: GUN, bicim: 1 }, async (al) => v.bugunOku(await al(v.ADRES.bugun(b)))); },
			salonlar: () => { const b = sehir(); return y.oku(`salonlar/${b}`, { taze: 6 * SA, omur: 30 * GUN, bicim: 1 }, async (al) => { const g = bugun(), l = v.salonlarOku(await al(v.ADRES.salonlar(b))); return l && { g, l }; }); },
			film: (f) => y.oku(`film/${f}`, { taze: GUN, omur: 30 * GUN, bicim: 1 }, async (al) => v.kunyeOku(await al(v.ADRES.film(f)), f)),
			seans: (f) => { const b = sehir(), il = sehirAd().split(' ')[0]; return y.oku(`seans/${f}/${b}`, { taze: SA, omur: 7 * GUN, bicim: 1 }, async (al) => v.seansOku(await al(v.ADRES.seans(f, b)), il)); },
			salon: (s) => y.oku(`salon/${s}`, { taze: SA, omur: 7 * GUN, bicim: 1 }, async (al) => v.salonOku(await al(v.ADRES.salon(s)))),
		};
		/* Bakanlık kaydı yalnız film açılınca, bulunmazsa sessizce boş. Özgün adla, sonra Türkçe adla aranır. */
		const sinif = (f) => y.oku(`sinif/${f.id}`, { taze: 7 * GUN, omur: 60 * GUN, bekle: 3 * SA, bicim: 1 }, async (al) => {
			for (const ad of new Set([f.asil.split(' / ')[0], f.ad].filter(Boolean))) {
				const l = v.ktbSec(await al(v.KTB.ara, { govde: JSON.stringify({ searchText: ad }), tur: 'application/json', tekrar: false, sure: 15000 }), [f.ad, f.asil]);
				if (!l) return null;
				for (const u of l.slice(0, 2)) { const d = v.ktbOku(await al(v.KTB.film(u), { tekrar: false, sure: 15000 }), f); if (d) return d; }
			}
			return { yas: [], uyari: [], sure: 0, video: '' };
		}).deger;
		/* Ekranda görünmüş filmler: film sayfası açılırken adı ve afişi hemen dursun. */
		const G = new Map(), gor = (f) => { const e = G.get(f.id); if (!e || f.gun || !e.gun) G.set(f.id, { ...e, ...f }); return G.get(f.id); };
		/* ---- parçalar ---- */
		/* y.cipler gibi, ama seçince ekran başa sarmaz: seansların ortasında gün değiştirilir */
		const cipler = (k, l) => { if (!l.some((q) => q[0] === T[k])) T[k] = l[0]?.[0]; return `<div class="ch kay" data-kay="sinema-${k}">${l.map((q) => `<button ${y.ey('sec', `${k},${q[0]}`)} aria-pressed="${T[k] === q[0]}">${q[1]}</button>`).join('')}</div>`; };
		const afis = (f, boy = 'o', cls = '', ic = '') => `<span class="sinema-af ${cls}" style="--h:${(f.id * 47) % 360}"><b>${esc(f.ad)}</b>${y.resim(v.afis(f.afis, boy))}${ic}</span>`;
		const puan = (f) => (v.puanVar(f) ? `<em class="sinema-pu">${S_.yildiz}${y.sayi(f.puan, 1)}</em>` : '');
		const bulut = (f, cls = 'sinema-bl') => `<i class="${cls}">${y.resim(v.afis(f.afis, 'k'))}</i>`;
		const oyla = (f) => `<span class="sinema-hp">${S_.yildiz}<b>${y.sayi(f.puan, 1)}</b><small>${_t('{0} oy', y.sayi(f.oy))}</small></span>`;
		const turler = (f, n = 2) => f.tur.slice(0, n).map((t) => esc(turAd(t))).join(', ');
		const kare = (f, alt, yeni) => `<button class="sinema-f" ${y.ey('film', f.id)}>${afis(f, 'o', '', `${yeni ? `<em class="sinema-ye">${_t('Yeni|film')}</em>` : ''}${puan(f)}`)}<strong>${esc(f.ad)}</strong>${alt ? `<small>${alt}</small>` : ''}</button>`;
		const izgara = (l, alt) => (l.length ? `<div class="sinema-iz">${l.map((f) => kare(f, alt(f), v.yeni(f.gun, bugun()))).join('')}</div>` : '');
		const baslik = (a, b = '') => `<h3 class="sinema-ba"><span>${a}</span>${b ? `<small>${b}</small>` : ''}</h3>`;
		const bekle = () => `<div class="sinema-iz sinema-bk" role="status" aria-label="${_t('Yükleniyor')}">${'<i></i>'.repeat(9)}</div>`;
		const hal = (s, yok, is = bekle) => (s.deger !== null ? '' : s.hata ? y.hal(s, yok) : is());
		const kaynak = (s, ek) => y.kaynak(y.bag('https://www.sinemalar.com/', 'Sinemalar.com', 'sinema-kb'), s, ek);
		const manset = (f, ust, alt) => `<button class="sinema-ma" ${y.ey('film', f.id)}>${bulut(f)}${afis(f, 'o')}<span class="sinema-my"><small>${ust}</small><strong>${esc(f.ad)}</strong><span>${alt}</span>${v.puanVar(f) ? oyla(f) : ''}</span></button>`;

		/* ---- ana ekran kartı ---- */
		const kart = (z) => {
			const s = O.vizyon(), l = (s.deger ?? []).filter((f) => f.afis).slice(0, 8), n = l.length;
			if (!n) return `${y.zemin()}<i class="sinema-by" aria-hidden="true">${'<i></i>'.repeat(4)}</i><strong class="m">${_t('Sinema')}</strong><span class="sinema-ka">${s.hata ? _t('Film listesi alınamadı') : _t('Yükleniyor')}</span>`;
			/* filmler sırayla öne gelir. Hepsi baştan çizilir, geçişte yalnız sınıflar değişir; data-sabit: ekran yenilense de geçiş kesilmez */
			const on = (T.on ?? 0) % n, w = z === 'w';
			const yazi = (f, i) => `<span class="sinema-ky${i === on ? ' sinema-on' : ''}" aria-hidden="${i !== on}"><small>${v.yeni(f.gun, bugun()) ? _t('Bu hafta vizyonda') : _t('Vizyonda')}</small><strong class="m">${esc(f.ad)}</strong>${w ? `<span class="sinema-ka">${puan(f) || (f.tur[0] ? esc(turAd(f.tur[0])) : '')}</span>` : puan(f)}</span>`;
			const dizi = () => `<span class="sinema-sr" aria-hidden="true">${l.map((f, i) => `<span class="sinema-sk" data-s="${sira(i, on, n)}">${afis(f, 'o')}</span>`).join('')}</span>`;
			return `<span class="sinema-gc" data-sabit="sinema ${z} ${y.dil()} ${bugun()} ${l.map((f) => f.id)}">${l.map((f, i) => `<span class="sinema-kr${i === on ? ' sinema-on' : ''}" aria-hidden="true">${w ? bulut(f) : afis(f, 'o', 'sinema-tam', bulut(f, 'sinema-fl'))}</span>`).join('')}${w ? dizi() : ''}${l.map(yazi).join('')}</span>`;
		};
		/* dizideki yer: 0 önde; u arkada, görünmez; c öne çıkıp ayrılan. Az filmde öndeki doğrudan arkaya geçer */
		const sira = (i, on, n) => { const s = (i - on + n) % n; return n > 6 && s === n - 1 ? 'c' : s > 4 ? 'u' : s; };
		const kartTik = () => {
			const t = Date.now(), ilk = !T.gecis;
			if (!ilk && t < T.gecis) return;
			T.gecis = t + 6500;
			const g = y.$('.wd .sinema-gc', y.c), a = g ? y.$$('.sinema-ky', g) : [], n = a.length;
			if (ilk || n < 2 || y.calm.matches) return;
			const on = T.on = ((T.on ?? 0) + 1) % n;
			a.forEach((e, i) => { e.classList.toggle('sinema-on', i === on); e.setAttribute('aria-hidden', String(i !== on)); });
			y.$$('.sinema-kr', g).forEach((e, i) => e.classList.toggle('sinema-on', i === on));
			y.$$('.sinema-sk', g).forEach((e, i) => { e.dataset.s = sira(i, on, n); });
		};

		/* ---- vizyonda ---- */
		const vizyonda = () => {
			const s = O.vizyon(), b = sehir() ? O.bugun() : null, yer = b?.deger ?? null;
			if (s.deger === null && !yer?.length) return hal(s, _t('Film listesi alınamıyor')) + kaynak(s);
			const l = (s.deger ?? []).map(gor), ad = new Map(l.map((f) => [f.id, f]));
			const burada = (yer ?? []).map((q) => ({ ...(ad.get(q.id) ?? gor({ asil: '', gun: '', sure: 0, tur: [], puan: 0, oy: 0, id: q.id, ad: q.ad, afis: q.afis })), salon: q.salon }));
			const hepsi = [...burada, ...l.filter((f) => !burada.some((q) => q.id === f.id))], say = new Map();
			for (const f of hepsi) for (const t of f.tur) say.set(t, (say.get(t) ?? 0) + 1);
			const tl = [...say].filter((q) => q[1] > 1).sort((x, z) => z[1] - x[1]).map((q) => [q[0], esc(turAd(q[0]))]);
			const cip = tl.length > 2 ? cipler('tur', [['', _t('Tümü|film')], ...tl]) : '', sec = tl.length > 2 ? T.tur : '', uy = (q) => !sec || q.tur.includes(sec);
			const bu = burada.filter(uy), di = hepsi.filter((f) => !burada.includes(f) && uy(f)), m = sec ? null : (bu[0] ?? di[0]), ayir = (q) => q.filter((f) => f !== m), sinemaSay = (n) => _t('{0} sinemada', n);
			const ust = m && (m.salon ? _t('Bugün {0} sinemada', m.salon) : v.yeni(m.gun, bugun()) ? _t('Bu hafta vizyonda') : _t('Vizyonda'));
			return `<div class="sinema-dz">${m ? manset(m, ust, turler(m, 3)) : ''}<div>${cip}${
				yer ? (burada.length ? `${bu.length ? baslik(_t('{0}, bugün', esc(sehirAd())), _t('{0} film', bu.length)) + izgara(ayir(bu), (f) => sinemaSay(f.salon)) : ''}${di.length ? baslik(_t('Diğer şehirlerde'), _t('{0} film', di.length)) : ''}` : `<p class="sinema-no">${_t('Bu şehirde bugün için seans açıklanmamış.')}</p>`) : b?.hata ? `<p class="sinema-no">${_t('{0} programı şu an alınamıyor, bütün filmler gösteriliyor.', esc(sehirAd()))}</p>` : ''
			}${izgara(ayir(di), (f) => (f.eski ? _t('Yeniden gösterimde') : turler(f, 1)))}</div></div>${kaynak(s.deger === null ? b : s)}`;
		};

		/* ---- yakında ---- */
		const yakinda = () => {
			const s = O.yakinda(), g = bugun();
			if (s.deger === null) return hal(s, _t('Yakındaki filmler alınamıyor')) + kaynak(s);
			const l = s.deger.filter((f) => f.gun > g).map(gor), gunler = [...new Set(l.map((f) => f.gun))].sort();
			if (!gunler.length) return `<div class="cn-hal"><b>${_t('Tarihi açıklanmış yeni film yok')}</b></div>${kaynak(s)}`;
			/* uzak tarihler istenince çizilir: bir açılışta yüz afiş yüklenmesin */
			return `<div class="sinema-yk">${gunler.slice(0, T.ileri ? 99 : 5).map((k, i) => { const q = l.filter((f) => f.gun === k), n = Math.round((Date.parse(k) - Date.parse(g)) / GUN), t = ogle(k);
				return `<section>${baslik(n === 1 ? _t('Yarın') : y.tarih(t, { day: 'numeric', month: 'long' }, 'UTC'), n === 1 ? y.tarih(t, { day: 'numeric', month: 'long', weekday: 'long' }, 'UTC') : _t('{0} gün sonra|film', n))}<div class="kay sinema-se ${i ? '' : 'sinema-ilk'}" data-kay="sinema-${k}">${q.map((f) => kare(f, turler(f, 1))).join('')}</div></section>`; }).join('')}</div>${gunler.length > 5 && !T.ileri ? `<button class="sinema-ss" ${y.ey('sec', 'ileri,1')}><span>${_t('Daha ileri tarihler')}</span>${S_.ileri}</button>` : ''}${kaynak(s)}`;
		};

		/* ---- salonlar ---- */
		const uyar = (ad, q) => !q || y.sade(ad).includes(q);
		const yildizD = (id, ad) => { const a = sev().includes(id); return `<button class="ib sinema-yl" ${y.ey('sev', id)} aria-pressed="${a}" aria-label="${esc(a ? _t('{0}, favorilerden çıkar', ad) : _t('{0}, favorilere ekle', ad))}">${a ? S_.yildiz : S_.bos}</button>`; };
		const once = (l) => [...l].sort((a, b) => sev().includes(b.id) - sev().includes(a.id));
		const ilceler = (k, l) => { const m = new Map(); for (const x of l) if (x) m.set(x, (m.get(x) ?? 0) + 1); return m.size > 2 && l.length > 5 ? cipler(k, [['', _t('Tümü|film')], ...[...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr')).map((q) => [q[0], esc(q[0])])]) : ((T[k] = ''), ''); };
		const salonlar = () => {
			if (!sehir()) return `<p class="sinema-no">${_t('Salonları ve seansları görmek için şehrini seç. Seçimin yalnız Sinemalar.com sitesine gönderilir.')}</p>${secim()}`;
			const s = O.salonlar();
			if (s.deger === null) return y.hal(s, _t('Salonlar alınamıyor')) + kaynak(s);
			const l = s.deger.l, taze = s.deger.g === bugun(), bu = once(l), q0 = y.sade(y.yazi('salon'));
			return `${bu.length > 8 ? y.arama('salonAra', 'salon', _t('Salon ya da semt ara')) : ''}${bu.length ? `<div class="kt sinema-sa">${bu.map((q) => `<div class="sinema-st" data-sinema-ara="${y.sade(`${q.ad} ${q.ilce}`)}" ${uyar(`${q.ad} ${q.ilce}`, q0) ? '' : 'hidden'}><button ${y.ey('salon', q.id)}><b>${esc(q.ad)}</b><small>${[q.ilce && !q.ad.startsWith(q.ilce) ? esc(q.ilce) : '', taze ? (q.film ? _t('Bugün {0} film', q.film) : _t('Bugün seans yok')) : '', taze && q.ilk ? _t('ilk seans {0}', q.ilk) : ''].filter(Boolean).join(' · ')}</small></button>${yildizD(q.id, q.ad)}</div>`).join('')}</div>` : `<p class="sinema-no">${_t('Bu şehirde kayıtlı salon yok.')}</p>`}${kaynak(s)}`;
		};

		/* ---- seans parçaları ---- */
		const saatler = (gr, g, tz) => { const n = Date.now(), ilk = g === bugun() ? v.siradaki(gr, g, tz, n) : null; return gr.map((q) => `<div class="sinema-gr"><small>${[esc(q.bicim), esc(dilAd(q.dil))].filter(Boolean).join(' · ')}</small><div>${q.s.map(([s, u]) => { const t = v.an(g, s, tz), c = `sinema-t ${t <= n ? 'g' : ilk && t === ilk.t ? 's' : ''}`; return t > n && u ? y.bag(u, `${s}${S_.bilet}<span class="sinema-gz">${_t('Bilet al')}</span>`, c) : `<span class="${c}">${s}</span>`; }).join('')}</div></div>`).join(''); };
		/* Bugünün seansları bittiyse ilk açık gün seçili gelir. */
		const gunSec = (gunler, bitti) => { const g = bugun(), l = gunler.filter((q) => q.g >= g); if (l.length && !l.some((q) => q.g === T.gun)) T.gun = (l[0].g === g && l.length > 1 && bitti(l[0]) ? l[1] : l[0]).g; return { l, cip: l.length > 1 || (l[0] && l[0].g !== g) ? cipler('gun', l.map((q) => [q.g, q.g === g ? _t('Bugün') : y.gunKod(ogle(g) + GUN, 'UTC') === q.g ? _t('Yarın') : y.tarih(ogle(q.g), { day: 'numeric', month: 'short', weekday: 'short' }, 'UTC')])) : '' }; };
		const biletVar = (l) => l.some((q) => q.grup.some((g) => g.s.some((x) => x[1])));
		const seanslar = (id) => {
			if (!sehir()) return `<button class="sinema-ss" ${y.ey('ayar')}><span>${_t('Seanslar için şehir seç')}</span>${S_.ileri}</button>`;
			const s = O.seans(id), tz = v.dilim(sehir()), n = Date.now();
			if (s.deger === null) return y.hal(s, _t('Seanslar alınamıyor'));
			const { l, cip } = gunSec(s.deger.gun, (d) => !d.l.some((q) => v.siradaki(q.grup, d.g, tz, n))), d = l.find((q) => q.g === T.gun);
			if (!d) return `<p class="sinema-no">${_t('{0} için açıklanmış seans yok.', esc(sehirAd()))}</p>`;
			const sl = s.deger.salon, ic = ilceler('ilce', d.l.map((q) => sl[q.id]?.ilce)), bu = once(d.l.filter((q) => !T.ilce || sl[q.id]?.ilce === T.ilce)).map((q) => ({ ...q, sn: v.siradaki(q.grup, d.g, tz, n) })), acik = bu.filter((q) => q.sn), biten = bu.filter((q) => !q.sn), ilk = acik.reduce((a, q) => (!a || q.sn.t < a.sn.t ? q : a), null);
			const satir = (q) => `<div class="kt sinema-sl"><div class="sinema-st"><button ${y.ey('salon', q.id)}><b>${esc(sl[q.id].ad)}</b>${sl[q.id].ilce && !sl[q.id].ad.startsWith(sl[q.id].ilce) ? `<small>${esc(sl[q.id].ilce)}</small>` : ''}</button>${yildizD(q.id, sl[q.id].ad)}</div>${saatler(q.grup, d.g, tz)}</div>`;
			return `${cip}${ic}${ilk && d.g === bugun() ? `<div class="sinema-sn"><strong>${ilk.sn.s}</strong><span><b>${_t('{0} sonra|film', y.geri(ilk.sn.t))}</b><small>${esc(sl[ilk.id].ad)}</small></span></div>` : ''}${acik.slice(0, T.hepsi || acik.length <= 6 ? 99 : 5).map(satir).join('')}${acik.length > 6 && !T.hepsi ? `<button class="sinema-ss" ${y.ey('sec', 'hepsi,1')}><span>${_t('{0} salon daha', acik.length - 5)}</span>${S_.ileri}</button>` : ''}${biten.length && (T.hepsi || acik.length <= 6) ? `<button class="sinema-ss" ${y.ey('biten')} aria-expanded="${!!T.biten}"><span>${_t('Bugünkü seansları biten {0} salon', biten.length)}</span>${S_.ileri}</button>${T.biten ? biten.map(satir).join('') : ''}` : ''}${!acik.length && !T.ilce ? `<p class="sinema-no">${_t('Bugünkü seanslar bitti.')}</p>` : ''}<p class="sinema-no">${[d.g > bugun() ? _t('İleri günlerde yalnız seansını erken açıklayan salonlar görünür.') : '', biletVar(d.l) ? _t('Bilet simgeli saatlerde satış sayfası açılır.') : ''].filter(Boolean).join(' ')}</p>`;
		};

		/* ---- film ---- */
		const geri = () => { const o = T.yol.at(-2), q = o ? (o[0] === 'f' ? G.get(o[1])?.ad : T.salonAd) : null; return `<button class="sinema-ge" ${y.ey('geri')} aria-label="${_t('Geri')}">${S_.geri}<span>${esc(q || { yakinda: _t('Yakında'), salon: _t('Salonlar') }[T.sek] || _t('Vizyonda'))}</span></button>`; };
		const kadro = (k, sn) => { const l = [sn?.yas.length ? [_t('Yaş sınırı'), sn.yas.map(yasAd).join('<br>')] : 0, sn?.uyari.length && sn.yas.length ? [_t('İçerik uyarısı'), sn.uyari.map((q) => esc(uyariAd(q))).join('<br>')] : 0, k?.yonetmen.length ? [_t('Yönetmen'), k.yonetmen.map(esc).join(', ')] : 0, k?.oyuncu.length ? [_t('Oyuncular'), k.oyuncu.map(esc).join(', ')] : 0].filter(Boolean); return l.length ? `<div class="kt sinema-ek">${l.map((q) => `<h4>${q[0]}</h4><p>${q[1]}</p>`).join('')}</div>` : ''; };
		const filmSayfa = (id) => {
			const s = O.film(id), k = s.deger, o = G.get(id);
			if (k) gor({ ...o, ...k, asil: o?.asil ?? '', eski: o?.eski });
			const f = k ? { ...k, asil: o?.asil ?? '', eski: o?.eski, afis: k.afis || o?.afis || '', gun: (!o?.eski && k.gun) || o?.gun || '', sure: k.sure || o?.sure || 0, ...(o && o.oy > k.oy ? { oy: o.oy, puan: o.puan } : {}) } : o;
			if (!f) return `<div class="sinema-fv"><div>${geri()}</div><div>${y.hal(s, _t('Film bilgisi alınamıyor'))}</div></div>${kaynak(s)}`;
			const sn = k ? sinif(f) : null, dk = sn?.sure || (v.dolgu(f.sure, O.vizyon().deger ?? []) ? 0 : f.sure), video = sn?.video ? `https://www.youtube.com/watch?v=${sn.video}` : k?.fragman ? v.ADRES.film(id) : v.ADRES.ara(f.ad);
			const g = bugun(), tarih = f.gun ? (f.gun > g ? _t('{0} vizyonda', y.tarih(ogle(f.gun), { day: 'numeric', month: 'long' }, 'UTC')) : f.eski ? `${_t('Yeniden gösterimde')} · ${f.gun.slice(0, 4)}` : y.tarih(ogle(f.gun), { day: 'numeric', month: 'long', year: 'numeric' }, 'UTC')) : '';
			return `<div class="sinema-fv"><div class="sinema-hr">${afis(f, 'b', '', bulut(f, 'sinema-fl'))}${geri()}<div class="sinema-hy"><h2>${esc(f.ad)}</h2>${f.asil ? `<i>${esc(f.asil)}</i>` : ''}<p>${tarih}</p><p>${[dk ? y.sure(dk * DK) : '', turler(f, 3)].filter(Boolean).join(' · ')}</p>${v.puanVar(f) || sn?.yas.length ? `<div class="sinema-pr">${v.puanVar(f) ? oyla(f) : ''}${(sn?.yas ?? []).map((q) => `<em>${esc(/^Genel/.test(q) ? _t('Genel izleyici') : q)}</em>`).join('')}</div>` : ''}</div></div>
<div class="sinema-ic"><div class="sinema-dg">${k ? y.bag(video, `${S_.oynat}<span>${_t('Fragman')}</span>`, 'sinema-d a') : ''}${y.bag(v.ADRES.film(id), `${S_.dis}<span>${_t('Film sayfası')}</span>`, 'sinema-d')}</div>${
				k ? `${k.ozet ? `<div class="kt sinema-oz"><h4>${_t('Konusu')}</h4><p>${esc(k.ozet)}</p>${k.kesik ? y.bag(v.ADRES.film(id), _t('Devamını oku|film')) : ''}</div>` : ''}` : y.hal(s, _t('Film bilgisi alınamıyor'))
			}${f.gun > bugun() && !sehir() ? '' : `${baslik(_t('Seanslar'), sehir() ? `<button class="sinema-ye2" ${y.ey('ayar')}>${esc(sehirAd())}</button>` : '')}${seanslar(id)}`}${kadro(k, sn)}</div></div>${kaynak(sehir() && !(f.gun > g && !O.seans(id).zaman) ? O.seans(id) : s, sn?.yas.length || sn?.sure || sn?.video ? _t('Yaş sınırı ve süre: {0}', y.bag('https://filmsiniflandirma.ktb.gov.tr/', _t('Kültür ve Turizm Bakanlığı'), 'sinema-kb')) : '')}`;
		};

		/* ---- salon ---- */
		const salonSayfa = (id) => {
			const s = O.salon(id), d = s.deger, tz = v.dilim(sehir()), n = Date.now();
			if (!d) return `${geri()}${y.hal(s, _t('Salon bilgisi alınamıyor'))}${kaynak(s)}`;
			const { l, cip } = gunSec(d.gun, (q) => !q.l.some((x) => v.siradaki(x.grup, q.g, tz, n))), g = l.find((q) => q.g === T.gun);
			T.salonAd = d.ad;
			return `<div class="sinema-sv"><div>${geri()}<div class="sinema-sb"><h2>${esc(d.ad)}</h2>${yildizD(id, d.ad)}</div>${d.adres ? `<p class="sinema-ad">${esc(d.adres)}</p>` : ''}<div class="sinema-dg">${d.adres ? y.bag(y.harita({ ad: `${d.ad}, ${d.adres}` }), `${S_.yer}<span>${_t('Harita|film')}</span>`, 'sinema-d a') : ''}${d.tel ? y.bag('tel:' + d.tel.replace(/[^\d+]/g, ''), `${S_.tel}<span>${_t('Telefon|film')}</span>`, 'sinema-d') : ''}</div></div><div>${cip}${g ? g.l.map((q) => { const f = gor(q.film); return `<div class="kt sinema-sf"><button ${y.ey('film', f.id)} aria-label="${esc(f.ad)}">${afis(f, 'k')}</button><div><button ${y.ey('film', f.id)}><b>${esc(f.ad)}</b><small>${turler(f, 3)}</small></button>${saatler(q.grup, g.g, tz)}</div></div>`; }).join('') : `<p class="sinema-no">${_t('Bu salon için açıklanmış seans yok.')}</p>`}${g && !g.l.some((q) => v.siradaki(q.grup, g.g, tz, n)) ? `<p class="sinema-no">${_t('Bugünkü seanslar bitti.')}</p>` : ''}${g && biletVar(g.l) ? `<p class="sinema-no">${_t('Bilet simgeli saatlerde satış sayfası açılır.')}</p>` : ''}</div></div>${kaynak(s)}`;
		};

		/* ---- şehir seçimi ---- */
		const secim = () => {
			const q = y.sade(y.yazi('sehir')), h = y.havaYeri(), oneri = h && !sehir() ? v.bolgeBul(y.ilAdi(y.ilBul(h.ad))) : [], dg = (b) => `<button data-sinema-ara="${y.sade(b[1])}" ${y.ey('sehir', b[0])} aria-pressed="${b[0] === sehir()}" ${uyar(b[1], q) ? '' : 'hidden'}>${b[1]}</button>`;
			return `${oneri.length ? `<div class="sinema-on">${oneri.map((i) => { const b = v.BOLGELER.find((x) => x[0] === i); return `<button ${y.ey('sehir', i)}>${S_.yer}<span>${b[1]}</span>${S_.ileri}</button>`; }).join('')}</div>` : ''}${y.arama('ara', 'sehir', _t('Şehir ara'))}<div class="sinema-il">${v.BOLGELER.map(dg).join('')}</div>`;
		};
		const ayarlar = () => `<p class="sinema-no">${_t('Salonlar ve seanslar bu şehre göre gelir. Seçimin yalnız Sinemalar.com sitesine gönderilir.')}</p>${secim()}${sehir() ? `<button class="ch dz sinema-ka2" ${y.ey('sehir', 0)}>${_t('Şehri kaldır')}</button>` : ''}`;

		const secSehir = (a) => { const b = v.BOLGELER.find((x) => x[0] === +a); if (b) Object.assign(D(), { bolge: b[0], ad: b[1] }); else { delete D().bolge; delete D().ad; } y.yaziSil('sehir'); y.yaziSil('salon'); T.ayar = 0; T.ilce = T.gun = ''; y.kaydet(); y.basa(); };
		const don = () => { const a = T.yol?.pop(); T.don = a?.[2] ?? 0; T.gun = T.ilce = T.hepsi = ''; T.biten = 0; };
		const ac = (t, id) => { const e = y.$('.ci', y.c); T.yol = [...(T.yol ?? []), [t, +id, e?.scrollTop ?? 0]].slice(-12); T.gun = T.ilce = T.hepsi = ''; T.biten = 0; y.basa(); };
		return {
			kart, kartTik,
			ekran() {
				const a = T.yol?.at(-1);
				if (a) return a[0] === 'f' ? filmSayfa(a[1]) : salonSayfa(a[1]);
				const sek = y.sekme('sek', [['vizyon', _t('Vizyonda')], ['yakinda', _t('Yakında')], ['salon', _t('Salonlar')]]);
				return `${y.yer(sehir() ? esc(sehirAd()) : _t('Şehir seç|film'))}${sek}${T.sek === 'yakinda' ? yakinda() : T.sek === 'salon' ? salonlar() : vizyonda()}`;
			},
			ayarlar, ayarAd: () => _t('Şehir'),
			eylem: {
				film: (a) => ac('f', a), salon: (a) => ac('s', a),
				geri: don,
				sec(a) { const i = a.indexOf(','); T[a.slice(0, i)] = a.slice(i + 1); },
				biten() { T.biten = T.biten ? 0 : 1; },
				sev(a) { const i = +a; D().sev = sev().includes(i) ? sev().filter((x) => x !== i) : [i, ...sev()].slice(0, 20); y.kaydet(); },
				sehir: secSehir,
			},
			/* büyüteç: tek sonuç kaldıysa seçilir */
			form: { ara() { const q = y.sade(y.yazi('sehir')), l = v.BOLGELER.filter((b) => uyar(b[1], q)); if (q && l.length === 1) secSehir(l[0][0]); }, salonAra() {} },
			sonra(kap) {
				if (T.don !== undefined) { kap.scrollTop = T.don; delete T.don; }
				/* yazdıkça süzülür; ekran yeniden çizilmez, imleç yerinde kalır */
				const e = y.$('[data-fm^="sinema_"]', kap);
				e?.addEventListener('input', () => { const q = y.sade(e.value); y.$$('[data-sinema-ara]', kap).forEach((b) => { b.hidden = !!q && !b.dataset.sinemaAra.includes(q); }); });
			},
			/* üstteki geri oku da önce filmden ya da salondan çıkar */
			geri: () => !!T.yol?.length && (don(), true),
			ayril() { T.yol = []; T.gun = T.ilce = T.hepsi = ''; T.biten = 0; delete T.don; },
		};
	},
};
