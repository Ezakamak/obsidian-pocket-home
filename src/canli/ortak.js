import { _t, yer as dil, ingilizce } from '../dil.ts';
import { ilAdi, ilBul } from '../veri/iller.ts';
import { sade } from '../veri/html.ts';
/** İki nokta arası kuş uçuşu uzaklık, km. */
export const mesafe = (a, b) => { const r = Math.PI / 180, h = Math.sin((b.en - a.en) * r / 2) ** 2 + Math.cos(a.en * r) * Math.cos(b.en * r) * Math.sin((b.boy - a.boy) * r / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(h))); };
const iki = (n) => String(n).padStart(2, '0');
/** Her kartın elindeki araç takımı. m: modül, x: ekran.js'in X0'ı. */
export function takim(m, x) {
	const { S, esc, I, N, c, $, $$, two, toast, paint, calm } = x, id = m.id;
	S.d ??= {};
	const y = {
		id, esc, I, $, $$, c, two, toast, paint, calm, dil, ingilizce, ilAdi, ilBul, sade, mesafe,
		/** Uygulamanın gömülü resimleri (src/resim). */
		R: x.R,
		/** Kalıcı ayar (kullanıcının seçimleri). Değiştirdikten sonra y.kaydet(). Düz JSON olmalı. */
		get D() { const d = S.d[id]; return d && typeof d === 'object' && !Array.isArray(d) ? d : (S.d[id] = {}); },
		/** Geçici durum: açık sekme, açık satır. Uygulama kapanınca gider. */
		T: {},
		kaydet() { N.aracVeri(S.d); },
		/** Kartın kendi ürettiği kayıt (fiyat geçmişi, son istek anı): y.D'ye konmaz, yoksa kart kendiliğinden ayar dosyasını yazar ve öbür cihazın seçimini ezer. Yalnız bu cihazda durur, kart kaldırılınca silinir. y.sakli('gecmis') → nesne ya da null; değiştirince y.sakla('gecmis', nesne). omur: ms. */
		sakli: (ad) => N.kartSakli(`${id}/@${ad}`),
		sakla: (ad, deger, omur = 60 * 864e5) => N.kartSakla(`${id}/@${ad}`, deger, omur),
		/** Ayrıntı ekranı şu an açık mı. */
		acik: () => x.tool() === id,
		/* ---- ağ ---- */
		/** y.oku('takvim/2027', { taze, omur, bekle, bicim }, async (al) => ayristir(await al(url, istek))) → { deger, zaman, eski, hata, neden }. Hemen döner; yeni veri gelince ekran kendiliğinden çizilir. null dönen ya da hata atan cek "alınamadı" sayılır. */
		oku: (ad, s, cek) => N.kartOku(`${id}/${ad}`, s, cek),
		yeniden: (en) => N.yeniden(id + '/', en),
		/* ---- dokunma ---- */
		/** Düğmeye konacak nitelikler: <button ${y.ey('ac', 3)}> → eylem.ac('3') */
		ey: (ad, a) => `data-t2="${id}.${ad}"${a === undefined ? '' : ` data-a2="${esc(a)}"`}`,
		/** Kutu: y.kutu('ara', 'İlçe ara') ; değeri y.yazi('ara'), silmek için y.yaziSil('ara'). Yazılan her harfte ekran çizilmez; form gönderilince bakılır. */
		kutu: (k, ph, ek = '') => `<input data-fm="${id}_${k}" aria-label="${ph}" placeholder="${ph}" value="${esc(S.d.fm?.[`${id}_${k}`] ?? '')}" autocomplete="off" ${ek}>`,
		yazi: (k) => String(S.d.fm?.[`${id}_${k}`] ?? '').trim(),
		yaziSil: (k) => { if (S.d.fm) delete S.d.fm[`${id}_${k}`]; },
		form: (ad, ic) => `<form data-form="${id}.${ad}" class="fr in">${ic}</form>`,
		/** Arama satırı: kutu ve büyüteç. */
		arama: (ad, k, ph) => `<form data-form="${id}.${ad}" class="fr in">${y.kutu(k, ph, 'enterkeyhint="search"')}<button class="ib" aria-label="${_t('Ara')}">${I('ara')}</button></form>`,
		/** Sekmeler; seçilen y.T[k]'da durur. l: [[değer, yazı]…]; ilk değer varsayılandır. */
		sekme: (k, l) => { if (!l.some((q) => q[0] === y.T[k])) y.T[k] = l[0][0]; return `<div class="seg" role="tablist">${l.map((q) => `<button role="tab" data-t2="${id}.@" data-a2="${k},${q[0]}" aria-selected="${y.T[k] === q[0]}">${q[1]}</button>`).join('')}</div>`; },
		/** Yatay kaydırılan seçim düğmeleri; seçilen y.T[k]'da. */
		cipler: (k, l) => { if (!l.some((q) => q[0] === y.T[k])) y.T[k] = l[0]?.[0]; return `<div class="ch kay" data-kay="${id}-${k}">${l.map((q) => `<button data-t2="${id}.@" data-a2="${k},${esc(q[0])}" aria-pressed="${y.T[k] === q[0]}">${q[1]}</button>`).join('')}</div>`; },
		/** Seçim satırı (tik işaretli). */
		satir: (ad, a, yazi, alt, secili) => `<button class="rw cn-sc" ${y.ey(ad, a)} aria-pressed="${!!secili}"><i>${I('ok')}</i><span>${yazi}${alt ? `<small>${alt}</small>` : ''}</span></button>`,
		/** Ekranın başındaki yer/ayar düğmesi; ayarlar() ekranını açar. */
		yer: (yazi) => `<button class="cn-y" ${y.ey('ayar')} aria-expanded="${!!y.T.ayar}"><span>${yazi}</span><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg></button>`,
		basa: () => { const e = $('.ci', c); if (e) e.scrollTop = 0; },
		/* ---- zaman ---- */
		/** Canlı geri sayım yazısı. b: 'uzun' "2 sa 14 dk", 'saat' "2:14:05", 'G' 'S' 'D' 'N' tek tek gün, saat, dakika, saniye (iki basamak). Sıfırlanınca ekran bir kez yeniden çizilir. */
		geri: (t, b = 'uzun') => `<span class="cn-gs" data-gs="${Math.round(t)}" data-gb="${b}">${y.sure(t - Date.now(), b)}</span>`,
		sure(ms, b = 'uzun') {
			const s = Math.max(0, Math.ceil(ms / 1000)), g = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, d = Math.floor(s / 60) % 60, n = s % 60;
			if (b === 'G') return iki(g); if (b === 'S') return iki(h); if (b === 'D') return iki(d); if (b === 'N') return iki(n);
			if (b === 'saat') return g ? `${_t('{0} gün', g)} ${iki(h)}:${iki(d)}:${iki(n)}` : `${h}:${iki(d)}:${iki(n)}`;
			return g ? (h ? _t('{0} gün {1} sa', g, h) : _t('{0} gün', g)) : h ? _t('{0} sa {1} dk', h, d) : d ? _t('{0} dk', d) : _t('{0} sn', n);
		},
		/** tz verilmezse telefonun saat dilimi. */
		saat: (t, tz) => new Date(t).toLocaleTimeString(dil(), { hour: '2-digit', minute: '2-digit', timeZone: tz }),
		/** YYYY-AA-GG, verilen saat diliminde. */
		gunKod: (t = Date.now(), tz) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: tz }).format(new Date(t)),
		/** "Bugün", "Yarın" ya da "12 Mart Cuma". */
		gun: (t, tz) => { const k = y.gunKod(t, tz), n = Date.now(); return k === y.gunKod(n, tz) ? _t('Bugün') : k === y.gunKod(n + 864e5, tz) ? _t('Yarın') : new Date(t).toLocaleDateString(dil(), { day: 'numeric', month: 'long', weekday: 'long', timeZone: tz }); },
		tarih: (t, o = { day: 'numeric', month: 'long' }, tz) => new Date(t).toLocaleDateString(dil(), { ...o, timeZone: tz }),
		once: (t) => { const d = Math.floor((Date.now() - t) / 6e4); return d < 1 ? _t('az önce') : d < 60 ? _t('{0} dk önce', d) : d < 1440 ? _t('{0} sa önce', Math.floor(d / 60)) : _t('{0} gün önce', Math.floor(d / 1440)); },
		sayi: (n, b = 0) => n.toLocaleString(dil(), { minimumFractionDigits: b, maximumFractionDigits: b }),
		/* ---- görünüm ---- */
		/** Uzak resim: kaynağın kendi sunucusundan gösterilir, gelmezse yeri kalkar. Ekran yenilenince yeniden yüklenmez. */
		resim: (url, cls = '', alt = '', ek = '') => /^https:\/\//.test(url ?? '') ? `<img data-tut class="${cls}" src="${esc(url)}" alt="${esc(alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()" ${ek}>` : '',
		/** Tarayıcıda açılan bağlantı. */
		bag: (url, ic, cls = '') => /^(https:\/\/|tel:)/.test(url ?? '') ? `<a class="${cls}" href="${esc(url)}" ${url.startsWith('tel:') ? '' : 'target="_blank"'} rel="noopener">${ic}</a>` : '',
		/** Değer yokken gösterilecek parça: yükleniyor ya da alınamadı + yeniden dene. Değer varsa ''. */
		hal: (s, yok = _t('Bilgi şu an alınamıyor')) => (s.deger !== null ? '' : s.hata ? `<div class="cn-hal"><b>${yok}</b><small>${navigator.onLine === false ? _t('Bağlantı gelince kendiliğinden yenilenir') : _t('Kendiliğinden yeniden denenir')}</small><button class="ch dz" ${y.ey('yeniden')}>${_t('Yeniden dene')}</button></div>` : `<div class="cn-bk" role="status" aria-label="${_t('Yükleniyor')}"><i></i><i></i><i></i></div>`),
		/** Ekranın en altındaki kaynak satırı. ad: düz HTML (bağlantı olabilir). s: zamanı gösterilecek sonuç. */
		kaynak: (ad, s, ek = '') => `<p class="cn-k">${_t('Kaynak: {0}', ad)}${s?.zaman ? `<br>${s.hata ? _t('Şu an yenilenemiyor, bilgi {0} alındı', y.once(s.zaman)) : _t('{0} yenilendi', y.once(s.zaman))}` : ''}${ek ? `<br>${ek}` : ''}</p>`,
		/** Kart zemini: kartın renginin koyusu, düz. renk verilmezse kartın kendi rengi. */
		zemin: (renk = m.renk) => `<i class="cn-z" style="--r:${renk}"></i>`,
		/* ---- yer ---- */
		/** Havanın şehri ({ad,en,boy}) ya da null. Yalnız ilk seçimi önermek içindir. */
		havaYeri: () => N.yer(),
		/** Telefonun konumu; yalnız kullanıcı dokununca çağrılır, hiçbir yere yazılmaz ve gönderilmez. null: izin yok ya da bulunamadı. */
		konum: () => new Promise((ok) => { if (!navigator.geolocation) return ok(null); const z = setTimeout(() => ok(null), 15000); navigator.geolocation.getCurrentPosition((p) => { clearTimeout(z); ok({ en: p.coords.latitude, boy: p.coords.longitude, hata: p.coords.accuracy }); }, () => { clearTimeout(z); ok(null); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }); }),
		km: (k) => (k < 1 ? _t('{0} m', Math.max(10, Math.round(k * 100) * 10)) : _t('{0} km', y.sayi(k, k < 10 ? 1 : 0))),
		/** Harita bağlantısı: iPhone'da Apple Haritalar, diğerlerinde Google Haritalar. */
		harita: ({ en, boy, ad = '' }) => { const q = Number.isFinite(en) && Number.isFinite(boy) ? `${en},${boy}` : ''; return /iPhone|iPad|Macintosh/.test(navigator.userAgent) ? `https://maps.apple.com/?${q ? `ll=${q}&` : ''}q=${encodeURIComponent(ad || q)}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q || ad)}`; },
	};
	return y;
}
