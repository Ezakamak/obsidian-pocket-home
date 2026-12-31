/* Nöbetçi eczane kartı: gece yanan eczane tabelası, seçili ilçenin nöbetçileri, arama ve harita. Kaynak ve ayrıştırma: ../veri/eczane.ts */
import { _t } from '../dil.ts';
import { ILLER } from '../veri/iller.ts';
import { EDEVLET, durum, erken, ilAdresi, ilceler, nobetGunu, oku, resmi, sira, sokak, tazelik, telYaz, trAn } from '../veri/eczane.ts';

const TZ = 'Europe/Istanbul', SAAT = 36e5, DK = 6e4;
const sm = (d, ek = '') => `<svg class="i ${ek}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const YER = '<path d="M12 21c4.500-4.700 6.800-8.200 6.800-11.200A6.800 6.800 0 0012 3a6.800 6.800 0 00-6.800 6.800C5.200 12.800 7.500 16.300 12 21z"/><circle cx="12" cy="9.800" r="2.400"/>', OKU = '<path d="M20.500 3.500L3.500 10.600l7.300 2.600 2.600 7.300z"/>', DIS = '<path d="M9 6h9v9M18 6L7 17"/>';
/** Işıklı tabela: kırmızı kutuda beyaz E. */
const tabela = (cls = '') => `<svg class="eczane-sg ${cls}" viewBox="0 0 64 64" aria-hidden="true"><rect x="1" y="1" width="62" height="62" rx="15" fill="#df1b2f"/><rect x="5.500" y="5.500" width="53" height="53" rx="11" fill="none" stroke="#fff" stroke-width="2.600"/><path d="M21.500 16.500h22v8.200H31.200v3.700h11v7.300h-11v3.700h12.700v8.100H21.500z" fill="#fff"/></svg>`;

export const eczane = {
	id: 'eczane', renk: '#d5152b', boy: 'ws',
	ikon: '<rect x="4" y="4" width="16" height="16" rx="4.500"/><path d="M14.800 8H9.300v8h5.500M9.300 12h4.700"/>',
	ad: () => _t('Nöbetçi eczane'), aciklama: () => _t('İl ve ilçene göre bu gece açık olanlar'),
	kur(y) {
		const { esc, T } = y, il = () => +y.D.il || 0, ilce = () => y.D.ilce || '', suzgec = () => (T.hepsi ? '' : ilce());
		/* yer değişince eski konumla "en yakın" yanlış eczaneyi gösterir: konum 3 dakika geçerlidir, açık duran sıralamada 15 dakika */
		const konum = () => (T.konum && Date.now() - T.konum.an < (T.yakin ? 15 : 3) * DK ? T.konum : null);
		const uzak = (e) => { const k = konum(); return k && e.en !== undefined ? y.mesafe(k, e) : Infinity; };
		/* ---- veri ---- */
		/** Her nöbet gecesinin listesi ayrı saklanır: kaynak gece yarısı ertesi geceye geçse de akşam alınan liste sabaha kadar geçerlidir. */
		const liste = () => { const p = il(), g = nobetGunu(Date.now()); return y.oku(`liste/${p}/${g}`, { taze: tazelik(Date.now()), omur: 36 * SAAT, bekle: 45000, bicim: 1 }, async (al) => oku(p, g, await al(ilAdresi(p)))); };
		/** Ekranda gösterilecekler: seçili ilçe, durumuna ve istenirse uzaklığa göre sıralı. */
		const goster = (l, yakin = T.yakin) => { const p = suzgec(); return sira(p ? l.filter((e) => e.ilce === p) : l, Date.now(), yakin ? uzak : undefined); };
		const nobette = (l) => l.filter((e) => durum(e, Date.now()) !== 'bitti').length;
		/** Bütün ilde kart, alfabenin başındaki ilçeyi değil en çok nöbetçisi olan üç ilçeden birer eczane gösterir. */
		const kartta = (l) => {
			if (suzgec() || konum()) return l;
			const m = new Map(); for (const e of l) m.set(e.ilce, [...(m.get(e.ilce) ?? []), e]);
			return m.size < 3 ? l : [...m.values()].sort((a, b) => b.length - a.length).map((a) => a[0]);
		};
		const ilAd = () => esc(y.ilAdi(il()));
		/* ---- zaman ---- */
		/** Listede en çok geçen başlangıç ve bitiş. Gece boyu açık olan varsa bitiş onlardan alınır: Kayseri'de çoğu 01.00'de kapanır, sabaha kadar açık olan yine vardır. */
		const ortak = (l) => { const m = (k, a) => { const s = new Map(); for (const e of a) s.set(e[k], (s.get(e[k]) ?? 0) + 1); return [...s].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0; }, g = l.filter((e) => !e.icap && !erken(e, nobetGunu(Date.now()))); return { bas: m('bas', l), bit: m('bit', g.length ? g : l) }; };
		const saat = (t) => y.saat(t, TZ);
		const gece = () => { const t = Date.now(), g = nobetGunu(t); return t < trAn(g, 18) ? _t('Bugün') : _t('Bu gece'); };
		const tarih = () => { const t = Date.now(), g = nobetGunu(t), d = y.tarih(trAn(g, 12), { day: 'numeric', month: 'long', weekday: 'long' }, TZ); return t < trAn(g, 18) ? d : _t('{0} gecesi', d); };
		/* ---- parçalar ---- */
		const etiket = (e, o) => {
			const d = durum(e, Date.now());
			if (d === 'icap') return `<em class="eczane-e ic">${_t('Telefonla çağrılır')}</em>`;
			if (d === 'sonra' && e.bas !== o.bas) return `<em class="eczane-e">${_t('Başlangıç {0}', saat(e.bas))}</em>`;
			return erken(e, nobetGunu(Date.now())) ? `<em class="eczane-e er">${_t('Kapanış {0}', saat(e.bit))}</em>` : '';
		};
		const yerAdi = (e, tek) => [tek ? '' : e.ilce, e.semt].filter(Boolean).map(esc).join(', ');
		const satir = (e, o, tek) => {
			const k = uzak(e), t = etiket(e, o), yr = yerAdi(e, tek), tel = e.tel ? y.bag('tel:+90' + e.tel, `${y.I('tel')}<span><b>${_t('Ara|telefon')}</b><small>${telYaz(e.tel)}</small></span>`, 'eczane-b br') : '';
			return `<article class="kt eczane-k"><header><h3>${esc(e.ad)}</h3>${k < 1e4 ? `<b class="eczane-u">${sm(OKU)}${y.km(k)}</b>` : ''}</header>${yr || t ? `<p class="eczane-y">${yr ? `<span>${yr}</span>` : ''}${t}</p>` : ''}${e.adres ? `<p class="eczane-a">${esc(e.adres)}${e.tarif ? `<small>${esc(e.tarif)}</small>` : ''}</p>` : ''}${e.not ? `<p class="eczane-m">${esc(e.not)}</p>` : ''}<div class="eczane-d">${tel}${y.bag(y.harita({ en: e.en, boy: e.boy, ad: `${e.ad} ${e.en === undefined ? e.adres.slice(0, 60) + ' ' : ''}${e.ilce} ${y.ilAdi(il())}` }), `${sm(YER)}<b>${_t('Harita')}</b>`, 'eczane-b')}</div></article>`;
		};
		/** Gece yarısında kapananlar aranmaz, yalnız yerine hangi bölgenin baktığı için kısaca durur. */
		const bitenler = (l, tek) => (l.length ? `<h4 class="eczane-g">${_t('Nöbeti bitenler')}</h4><div class="kt eczane-bt">${l.map((e) => `<p><b>${esc(e.ad)}</b><span>${[tek ? '' : esc(e.ilce), esc(e.not ?? '')].filter(Boolean).join(', ') || _t('Kapanış {0}', saat(e.bit))}</span></p>`).join('')}</div>` : '');
		/** Konum verilince: ortada sen, çevrede nöbetçiler. Kuzey yukarıdadır, halkalar uzaklıktır. */
		const radar = (l) => {
			const a = l.filter((e) => uzak(e) < 1e4 && durum(e, Date.now()) !== 'bitti').slice(0, 9); if (!a.length) return '';
			/* ölçek en yakını görünür kılar; dışarıda kalanlar kenarda soluk durur */
			const enUzak = Math.min(uzak(a[Math.min(a.length, 5) - 1]), Math.max(uzak(a[0]) * 3, 0.4)), olcek = [0.5, 1, 2, 3, 5, 10, 20, 30, 50, 100, 200, 500, 1000, 2000].find((x) => x >= enUzak) ?? 5000, r = Math.PI / 180;
			const n = a.map((e, i) => { const k = Math.min(1.06, uzak(e) / olcek), dx = (e.boy - T.konum.boy) * Math.cos(T.konum.en * r), dy = e.en - T.konum.en, h = Math.hypot(dx, dy) || 1; return { x: 60 + dx / h * k * 50, y: 60 - dy / h * k * 50, i, d: k > 1 }; }).reverse();
			return `<svg class="eczane-r" viewBox="0 0 120 120" role="img" aria-label="${_t('Çevrendeki nöbetçiler, kuzey yukarıda')}"><circle cx="60" cy="60" r="58" class="z"/><circle cx="60" cy="60" r="50"/><circle cx="60" cy="60" r="25"/><path d="M60 2v7M60 111v7M2 60h7M111 60h7"/>${n.map((p) => (p.i ? `<circle class="n ${p.d ? 'd' : ''}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.200"/>` : `<path class="h" d="M60 60L${p.x.toFixed(1)} ${p.y.toFixed(1)}"/><circle class="en" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="6.500"/>`)).join('')}<circle class="sen" cx="60" cy="60" r="4.800"/><text x="60" y="${60 + 50 - 4}">${y.km(olcek)}</text></svg>`;
		};
		const bas = (l, L) => {
			const o = ortak(l), t = Date.now(), ilki = T.yakin && uzak(l[0] ?? {}) < 1e4 ? l[0] : null, bek = !L.saatsiz && t < o.bas; /* varsayılan 19.00 da gerçek değildir: pazar ve bayramda nöbet sabah başlar */
			const zaman = bek ? `<b>${saat(o.bas)}</b><small>${_t('nöbet başlıyor')}</small>` : L.saatsiz ? `<b>${_t('Saat belirsiz')}</b><small>${_t('arayıp sorun')}</small>` : `<b>${saat(o.bit)}</b><small>${o.bit > t ? _t('nöbet bitiyor') : _t('nöbet bitti')}</small>`, kalan = bek ? o.bas : L.saatsiz || o.bit <= t ? 0 : o.bit;
			return `<section class="eczane-h ${ilki ? 'rd' : ''}"><i class="eczane-z"></i>${ilki ? radar(l) : tabela()}<div class="eczane-ha">${ilki ? `<small>${_t('Sana en yakın')}</small><strong>${y.km(uzak(ilki))}</strong><span>${esc(ilki.ad)}</span>` : `<small>${gece()}</small><strong>${y.sayi(nobette(l))}</strong><span>${nobette(l) > 1 ? _t('nöbetçi eczane') : _t('nöbetçi eczane|tek')}</span>`}</div><footer><b>${tarih()}</b><small>${kalan ? _t('{0} kaldı', y.geri(kalan)) : ''}</small><span>${zaman}</span></footer></section>`;
		};
		/** Resmî listeyi kullanıcının tarayıcısında açar. */
		const baglar = (ad = '', ana = false) => `<div class="eczane-l">${y.bag(resmi(il(), ad), `<span>${_t('Eczacı odası')}</span>${sm(DIS)}`, `eczane-b ${ana ? 'br' : ''}`)}${y.bag(EDEVLET, `<span>e-Devlet</span>${sm(DIS)}`, 'eczane-b')}</div>`;
		const kaynak = (s) => y.kaynak(y.bag(ilAdresi(il()), 'NobetciEczane.org', 'eczane-kb'), s, [_t('Liste eksik olabilir'), konum() ? (T.konum.hata > 1000 ? _t('Konumun yaklaşık, uzaklıklar da öyle') : _t('Uzaklıklar kuş uçuşudur')) : ''].filter(Boolean).join('. '));
		/** İlçe şeridi: listede olanlar, seçili ilçe başta. */
		const serit = (L) => {
			const p = suzgec(), s = new Map();
			for (const e of L.l) if (e.ilce) s.set(e.ilce, (s.get(e.ilce) ?? 0) + (durum(e, Date.now()) === 'bitti' ? 0 : 1));
			T.ilk ??= ilce(); if (T.ilk && !s.has(T.ilk)) s.set(T.ilk, 0);
			const a = [...s].sort((q, w) => (w[0] === T.ilk) - (q[0] === T.ilk) || q[0].localeCompare(w[0], 'tr')), d = (ad, yz, n) => `<button ${y.ey('ilce', ad)} aria-pressed="${p === ad}">${yz}${n ? `<small>${n}</small>` : ''}</button>`;
			return `<div class="ch kay eczane-c" data-kay="eczane-ilce">${d('', _t('Bütün il'), nobette(L.l))}${a.map(([k, n]) => d(k, esc(k), n)).join('')}</div>`;
		};
		/* en büyük açık İstanbul'da: 39 ilçenin 14'ü vardı */
		const istanbul = () => (il() === 34 ? `<div class="eczane-n">${sm('<path d="M12 8v5M12 16.500h.01"/><circle cx="12" cy="12" r="8.500"/>')}<p>${_t('Bu kaynakta İstanbul’un bütün ilçeleri yok. Tam liste eczacı odasında.')}</p></div>` : '');
		const govde = (s) => {
			const L = s.deger, hepsi = goster(L.l), l = hepsi.filter((e) => durum(e, Date.now()) !== 'bitti'), bt = hepsi.slice(l.length), p = suzgec(), o = ortak(l), konumlu = L.l.some((e) => e.en !== undefined);
			/* bütün ilde ilçe ilçe, uzaklığa göre sıralıyken düz */
			const m = new Map(); for (const e of l) m.set(e.ilce, [...(m.get(e.ilce) ?? []), e]);
			const grup = !p && !T.yakin && l.length > 6 ? [...m].sort((a, b) => !a[0] - !b[0] || a[0].localeCompare(b[0], 'tr')) : null;
			const eksik = l.length && !p ? istanbul() : '';
			const icerik = !hepsi.length ? `<div class="kt eczane-yok"><b>${_t('{0} için kayıt yok', esc(p))}</b><p>${_t('Bu, nöbetçi eczane olmadığı anlamına gelmez. Resmî listeye bak ya da bütün ili aç.')}</p>${baglar(p, true)}</div>` : grup ? grup.map(([k, a]) => `${k ? `<h4 class="eczane-g">${esc(k)}</h4>` : ''}<div class="eczane-i">${a.map((e) => satir(e, o, true)).join('')}</div>`).join('') : `<div class="eczane-i">${l.map((e) => satir(e, o, !!p)).join('')}</div>`;
			const son = !l.length && bt.length ? `<div class="kt eczane-yok"><b>${_t('Gece nöbeti bitti')}</b><p>${_t('Yeni liste sabah 9’dan sonra gelir.')}</p></div>` : '';
			return `<div class="eczane-sol">${l.length ? bas(l, L) : ''}<div class="eczane-s">${konumlu ? `<button class="eczane-b eczane-yk" ${y.ey('yakin')} aria-pressed="${!!T.yakin}" ${T.bek ? 'aria-busy="true"' : ''}>${sm(OKU)}<b>${T.bek ? _t('Konumun aranıyor') : T.yakin ? _t('Yakına göre sıralı') : _t('Yakına göre sırala')}</b></button>` : ''}${l.length ? `<p class="eczane-o">${y.I('tel')}<span>${_t('Gitmeden önce arayın')}</span></p>` : ''}</div></div><div class="eczane-sag">${serit(L)}${eksik}${son || icerik}${bitenler(bt, !!p)}${hepsi.length ? `<h4 class="eczane-g">${_t('Resmî listeler')}</h4>${p ? istanbul() : ''}${baglar(p)}` : ''}</div>${kaynak(s)}`;
		};
		/* ---- il ve ilçe seçimi ---- */
		const plaka = (n) => `<i class="eczane-p">${String(n).padStart(2, '0')}</i>`;
		/* iki uzun ad dar sütunda hecesinden bölünsün */
		const ilDugme = (n, ek = '') => `<button ${y.ey('sec', n)} data-ad="${y.sade(ILLER[n - 1])}" aria-pressed="${il() === n}">${plaka(n)}<span>${esc(ILLER[n - 1]).replace(/^(Afyon|Kahraman)/, '$1&shy;')}</span>${ek}</button>`;
		const ilSec = () => {
			const h = !il() && y.ilBul(y.havaYeri()?.ad ?? '');
			return `<div class="eczane-kur">${il() ? '' : tabela()}<p>${_t('İlini seç, bu gece nöbetçi olan eczaneler burada görünsün.')}</p></div>${y.arama('bul', 'il', _t('İl ara'))}${h ? `<div class="eczane-il on">${ilDugme(h, `<small>${_t('Hava durumundaki il')}</small>`)}</div>` : ''}<div class="eczane-il" data-iller>${ILLER.map((_, i) => ilDugme(i + 1)).join('')}</div><p class="eczane-yb" hidden>${_t('Bulunamadı')}</p><p class="cn-k">${_t('Yalnız seçtiğin ilin sayfası istenir. Konumun hiçbir yere gönderilmez.')}</p>`;
		};
		const ilceSec = () => {
			const p = ilce(), l = ilceler(il());
			return `<button class="eczane-ild" ${y.ey('ilsec')}>${plaka(il())}<strong>${ilAd()}</strong><span>${_t('İli değiştir')}</span></button>${istanbul()}<p class="sub">${_t('İlçeni seç, sonra istediğin an değiştir.')}</p><div class="eczane-ilc"><button ${y.ey('ilce', '')} aria-pressed="${!p}">${_t('Bütün il')}</button>${l.map((a) => `<button ${y.ey('ilce', a)} aria-pressed="${p === a}">${esc(a)}</button>`).join('')}</div>`;
		};
		const sec = (n) => { y.D.il = +n; y.D.ilce = ''; T.ayar = 1; T.ilsec = T.hepsi = T.yakin = 0; T.ilk = undefined; y.yaziSil('il'); y.kaydet(); y.basa(); };
		return {
			hazir: () => !!il(), ayarAd: () => (il() && !T.ilsec ? _t('İlçe seç') : _t('İl seç')),
			ayarlar: () => (il() && !T.ilsec ? ilceSec() : ilSec()),
			ekran() {
				if (T.yakin && !konum()) T.yakin = T.hepsi = 0;
				const s = liste(), p = suzgec(), ust = y.yer(`${p ? esc(p) + ', ' : ''}${ilAd()}`);
				if (s.deger) return `${ust}<div class="eczane-t">${govde(s)}</div>`;
				return `${ust}${s.hata ? `<div class="eczane-t iki"><div>${y.hal(s, _t('Bu gecenin listesi şu an alınamıyor'))}</div><div class="kt eczane-yok"><p>${_t('Resmî listeler tarayıcıda açılır.')}</p>${baglar(p, true)}</div></div>` : y.hal(s)}`;
			},
			kart(z) {
				const w = z === 'w', zm = '<i class="eczane-z"></i>';
				if (!il()) return `${zm}${tabela('bos')}<strong class="m">${_t('Nöbetçi eczane')}</strong><span class="eczane-ks">${_t('İlini seç')}</span>`;
				const s = liste(), p = suzgec(), yr = p ? esc(p) : ilAd();
				if (!s.deger) return `${zm}${tabela('bos')}<strong class="m">${yr}</strong><span class="eczane-ks">${s.hata ? _t('Liste şu an alınamıyor') : _t('Yükleniyor')}</span>`;
				const l = goster(s.deger.l, konum()), n = nobette(l), a = kartta(l.filter((e) => durum(e, Date.now()) !== 'bitti')), k = (e) => (uzak(e) < 1e4 ? y.km(uzak(e)) : '');
				if (!a.length) return `${zm}${tabela('bos')}<strong class="m">${yr}</strong><span class="eczane-ks">${l.length ? _t('Gece nöbeti bitti') : _t('Bu kaynakta kayıt yok')}</span>`;
				const ust = `<div class="eczane-ku">${tabela()}<strong>${y.sayi(n)}</strong></div>`, alt = (e) => [k(e), p ? '' : esc(e.ilce), esc(sokak(e.adres))].filter(Boolean).join(', ');
				if (!w) return `${zm}${ust}<span class="eczane-ky">${yr}</span><em class="eczane-ka">${esc(a[0].ad)}</em><span class="eczane-ks tek">${alt(a[0])}</span>`;
				return `${zm}<div class="eczane-kw"><div>${ust}<span class="eczane-ky">${yr}</span><span class="eczane-ks">${_t('nöbetçi eczane|kart')}</span></div><ul class="${n < 3 ? 'az' : ''}">${a.slice(0, 3).map((e) => `<li><b>${esc(e.ad)}</b><small>${alt(e)}</small>${n === 1 && e.tel ? `<small>${telYaz(e.tel)}</small>` : ''}</li>`).join('')}</ul></div>`;
			},
			eylem: {
				sec,
				ilsec() { T.ilsec = 1; T.ayar = 1; y.basa(); },
				ilce(a) { if (T.ayar) { T.ayar = T.ilsec = 0; T.ilk = undefined; y.basa(); } y.D.ilce = a; T.hepsi = 0; y.kaydet(); },
				/* en yakın eczane komşu ilçede olabilir: sıralama açılınca bütün ile bakılır, seçili ilçe unutulmaz */
				yakin() {
					if (T.yakin) { T.yakin = T.hepsi = 0; return; }
					if (konum()) { T.yakin = T.hepsi = 1; return; }
					if (T.bek) return;
					/* ekrandan çıkılınca sıra ilerler: geç gelen konum ana ekrandaki kartı değiştirmez */
					const no = T.sor = (T.sor ?? 0) + 1;
					T.bek = 1;
					void y.konum().then((k) => { if (no !== T.sor) return; T.bek = 0; if (k) { T.konum = { ...k, an: Date.now() }; T.yakin = T.hepsi = 1; } else y.toast(_t('Konum alınamadı')); y.paint(); });
				},
			},
			form: { bul() { const q = y.sade(y.yazi('il')), l = ILLER.map((a, i) => [y.sade(a), i + 1]).filter(([a]) => q && a.includes(q)), t = l.find(([a]) => a === q) ?? (l.length === 1 ? l[0] : null); if (t) sec(t[1]); } },
			/* yazdıkça süzülür, ekran yeniden çizilmez */
			sonra(kap) {
				const k = kap && y.$('[data-iller]', kap); if (!k) return;
				const q = y.$('input', kap), suz = () => { const a = y.sade(q.value), l = y.$$('button', k); let n = 0; for (const b of l) { b.hidden = !!a && !b.dataset.ad.split('-').some((x) => x.startsWith(a)) && !b.dataset.ad.startsWith(a); if (!b.hidden) n++; } y.$('.eczane-yb', kap).hidden = n > 0; const on = y.$('.eczane-il.on', kap); if (on) on.hidden = !!a; };
				q.addEventListener('input', suz); suz();
			},
			ayril() { T.ilsec = T.hepsi = T.yakin = T.bek = 0; T.sor = (T.sor ?? 0) + 1; T.ilk = undefined; },
		};
	},
};
