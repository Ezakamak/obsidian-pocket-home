/*
 * Formula 1: takvim, oturum saatleri, sonuçlar, puan durumu. Canlı sıralama yoktur: ücretsiz ve izinli bir kaynağı yok, "şu an" yalnız takvime göre yazılır.
 * Kart yalnız takvimi ister; sonuç yarış bitince, puan durumu ve antrenmanlar ekran açılınca istenir.
 * Yarış hafta sonunun ayrıntısı ayarlar() yuvasında çizilir: üst çubuktaki geri düğmesi ve başlık kendiliğinden çalışır (kartın seçilecek ayarı yok).
 */
import { _t } from '../dil.ts';
import { KALIR, anahtarOku, gomulu, idmanOku, kazanan, kazananOku, kesin, pistBul, pistYolu, puanOku, simdi, siralamaOku, sonPuan, sonucOku, takim, takimlar, takvimOku, tazelik } from '../veri/f1.ts';
import foto from '../veri/f1_foto.json';
const DK = 6e4, SA = 36e5, GUN = 864e5;
const DEPO = 'https://raw.githubusercontent.com/sportstimes/f1/main/_db/f1/', DEPO2 = 'https://cdn.jsdelivr.net/gh/sportstimes/f1@main/_db/f1/', JOL = 'https://api.jolpi.ca/ergast/f1/', OF = 'https://api.openf1.org/v1/';
/* Jolpica kendini tanıtan istemci ister */
const UA = { baslik: { 'User-Agent': 'PocketHome (Obsidian plugin)' } };
/* oturum adı: uzun, kısa */
const OT = () => ({ fp1: [_t('Antrenman 1'), _t('Ant. 1')], fp2: [_t('Antrenman 2'), _t('Ant. 2')], fp3: [_t('Antrenman 3'), _t('Ant. 3')], sprintQualifying: [_t('Sprint sıralaması'), _t('Sprint sır.')], sprint: [_t('Sprint'), _t('Sprint')], qualifying: [_t('Sıralama turları'), _t('Sıralama|yarış')], gp: [_t('Yarış'), _t('Yarış')] });
const GP = () => ({ 'bahrain-grand-prix': _t('Bahreyn GP'), 'saudi-arabia-grand-prix': _t('Suudi Arabistan GP'), 'australian-grand-prix': _t('Avustralya GP'), 'japanese-grand-prix': _t('Japonya GP'), 'chinese-grand-prix': _t('Çin GP'), 'miami-grand-prix': _t('Miami GP'), 'canadian-grand-prix': _t('Kanada GP'), 'monaco-grand-prix': _t('Monako GP'), 'portuguese-grand-prix': _t('Portekiz GP'), 'british-grand-prix': _t('Britanya GP'), 'austrian-grand-prix': _t('Avusturya GP'), 'belgian-grand-prix': _t('Belçika GP'), 'hungarian-grand-prix': _t('Macaristan GP'), 'italian-grand-prix': _t('İtalya GP'), 'spanish-grand-prix': _t('İspanya GP'), 'azerbaijan-grand-prix': _t('Azerbaycan GP'), 'turkish-grand-prix': _t('Türkiye GP'), 'singapore-grand-prix': _t('Singapur GP'), 'us-grand-prix': _t('ABD GP'), 'mexican-grand-prix': _t('Meksika GP'), 'brazilian-grand-prix': _t('Brezilya GP'), 'las-vegas-grand-prix': _t('Las Vegas GP'), 'qatar-grand-prix': _t('Katar GP'), 'abu-dhabi-grand-prix': _t('Abu Dabi GP'), 'dutch-grand-prix': _t('Hollanda GP'), 'barcelona-catalunya-grand-prix': _t('Barselona-Katalonya GP'), 'emilia-romagna-grand-prix': _t('Emilia-Romagna GP'), 'bahrain-malaysia-grand-prix': _t('Bahreyn GP (Malezya)') });
/* Türkçesi başka yazılan şehirler */
const SEHIR = () => ({ Jeddah: _t('Cidde'), Shanghai: _t('Şanghay'), Baku: _t('Bakü'), Istanbul: _t('İstanbul|şehir'), Singapore: _t('Singapur'), Budapest: _t('Budapeşte'), Barcelona: _t('Barselona'), 'Mexico City': _t('Meksiko'), 'Sao Paulo': 'São Paulo', Portimao: 'Portimão', 'Spa-Francorchamps': 'Spa' });
/* Serbest logosu olmayan takımın adı, Red Bull'unki gibi iki satır yazılır */
const YAZI = { rb: 'Racing<br>Bulls' };
/* antrenman sonucunda yalnız üç harfli kod gelir */
const KOD = new Map(Object.entries(foto).map(([id, f]) => [f.k, id]));
const OK = '<svg class="i f1-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg>';

export const f1 = {
	id: 'f1', renk: '#d6151f', boy: 'ws',
	ikon: '<path d="M5.5 21V3.500M5.5 4.500h14v9.500h-14"/><path d="M5.5 4.500h3.500v3.200H5.500zM12.5 4.500H16v3.200h-3.500zM9 7.700h3.500v3.200H9zM16 7.700h3.500v3.200H16zM5.5 10.900H9V14H5.500zM12.5 10.900H16V14h-3.500z" fill="currentColor" stroke="none"/>',
	ad: () => _t('Formula 1'), aciklama: () => _t('Yarış takvimi, sonuçlar ve puan durumu'),
	kur(y) {
		const { T, esc } = y;
		/* ---- veri ---- */
		/** Tazelik eldeki değere göre belirlenir: önce sormadan bakılır. */
		const iste = (ad, taze, cek, ek = {}) => { const s = { omur: 400 * GUN, bekle: 90000, ...ek }, e = y.oku(ad, { ...s, taze: 1e15 }, cek); return y.oku(ad, { ...s, taze: taze(e.deger, e.zaman) }, cek); };
		const takvim = (yil, n) => {
			const g = gomulu(yil);
			if (g && n > g.at(-1).gp.b + 14 * GUN) return { deger: g, zaman: 0, hata: false };
			const yakin = (l) => (l ?? g ?? []).some((h) => n > h.o[0].t - 3 * GUN && n < h.gp.b);
			const s = iste(`takvim/${yil}`, (d) => (yakin(d) ? 2 * SA : 12 * SA), async (al) => {
				const ek = `${yil}.json?g=${y.gunKod(n, 'UTC').replace(/-/g, '')}`, o = { bos: [404] };
				const m = await al(DEPO + ek, { ...o, tekrar: false }).catch(() => al(DEPO2 + ek, o));
				/* 404: o yılın takvimi henüz yok */
				return m ? takvimOku(m, yil) : [];
			}, { bicim: 1 });
			return s.deger?.length || !g ? s : { ...s, deger: g };
		};
		/** Bilinen yarışlar ve sezonun durumu. Sezon bitince gelecek yılın takvimi de istenir. */
		const durum = () => {
			const n = Date.now(), y0 = new Date(n).getUTCFullYear(), a = takvim(y0, n), biter = a.deger && !a.deger.some((h) => !h.iptal && n < h.gp.t + KALIR), b = biter ? takvim(y0 + 1, n) : null;
			const l = [...(a.deger ?? []), ...(b?.deger ?? [])], son = sonPuan(a.deger ?? [], n);
			return { n, y0, l, s: b?.deger?.length ? b : a, ...simdi(l, n), son, puanYili: son ? y0 : y0 - 1 };
		};
		const jol = (yol) => `${JOL}${yol}.json?limit=100`;
		const KIND = { gp: ['results', sonucOku], sprint: ['sprint', sonucOku], qualifying: ['qualifying', siralamaOku] };
		const sonuc = (h, k, n) => { const s = h.o.find((q) => q.k === k), [uc, oku] = KIND[k]; /* tur numarası adın içinde: takvim yenilenip numara değişirse eski numaranın boş yanıtı kalmasın */ return iste(`sonuc/${h.yil}/${h.slug}/${h.tur}/${k}`, (d) => tazelik(n, s.b, !!d?.l.length), async (al) => oku(await al(jol(`${h.yil}/${h.tur}/${uc}`), UA), h.gp.t), { bicim: 1 }); };
		/* antrenman ve sprint sıralaması: önce oturumun anahtarı, sonra sonucu */
		const idman = (h, k, n) => {
			const s = h.o.find((q) => q.k === k), g = (t) => y.gunKod(t, 'UTC');
			const a = iste(`anahtar/${h.yil}/${h.slug}`, (d) => (d?.[k] ? 180 * GUN : 6 * SA), async (al) => anahtarOku(await al(`${OF}sessions?date_start%3E=${g(h.o[0].t - GUN)}&date_start%3C${g(h.gp.t + 2 * GUN)}`, { bos: [404] }), h), { bicim: 1 });
			if (!a.deger) return a;
			const no = a.deger[k];
			return no ? iste(`idman/${h.yil}/${h.slug}/${k}`, (d) => tazelik(n, s.b, !!d?.l.length), async (al) => { const m = await al(`${OF}session_result?session_key=${no}`, { bos: [404] }); return idmanOku(m, m ? await al(`${OF}drivers?session_key=${no}`, { bos: [404] }) : ''); }, { bicim: 1 }) : { ...a, deger: { l: [], hiz: null } };
		};
		const kazananlar = (yil, D) => { const son = D.l.filter((h) => h.yil === yil && !h.iptal && h.gp.b <= D.n).at(-1); return son || yil < D.y0 ? iste(`kazanan/${yil}`, (d, z) => (yil < D.y0 ? (kesin(yil, z) ? 180 * GUN : 0) : tazelik(D.n, son.gp.b, !!kazanan(d, son))), async (al) => kazananOku(await al(jol(`${yil}/results/1`), UA)), { bicim: 1 }) : { deger: [], zaman: 0, hata: false }; };
		/** Puan durumu; yeni sezonun ilk sonuçları gelene dek geçen sezonunki, yılı yazılarak. */
		const puan = (ne, D) => {
			const cek = (yil) => { const o = yil === D.y0 ? D.son : null; return { yil, ...iste(`puan/${yil}/${ne}`, (d, z) => (!o ? (kesin(yil, z) ? 30 * GUN : 0) : o.s.k === 'sprint' ? (D.n - o.s.b < 8 * SA && z < o.s.b + 3 * SA ? 45 * DK : 6 * SA) : Math.min(tazelik(D.n, o.s.b, (d?.tur ?? 0) >= o.h.tur), 7 * GUN)), async (al) => puanOku(await al(jol(`${yil}/${ne === 'surucu' ? 'driver' : 'constructor'}standings`), UA)), { bicim: 1 }) }; };
			const s = cek(D.puanYili), r = s.deger && !s.deger.l.length ? cek(D.puanYili - 1) : s, l = D.l.filter((h) => h.yil === r.yil).length ? D.l : gomulu(r.yil) ?? [], son = l.filter((h) => h.yil === r.yil && !h.iptal).at(-1);
			/* sezon bitti mi: tablo yıl bittikten sonra mı alınmış, ya da takvimdeki son yarış tabloya girmiş mi */
			return { ...r, bitti: kesin(r.yil, r.zaman) || (!!son && D.n > son.gp.b && (r.deger?.tur ?? 0) >= son.tur) };
		};
		const suruculer = (D) => {
			const s = puan('surucu', D);
			if (!s.deger?.tur) return s;
			const h = (D.l.some((q) => q.yil === s.yil) ? D.l : gomulu(s.yil) ?? []).find((q) => q.yil === s.yil && q.tur === s.deger.tur);
			return { ...s, deger: { ...s.deger, l: takimlar(s.deger.l, h ? sonuc(h, 'gp', D.n).deger?.l : undefined) } };
		};

		/* ---- yazı ---- */
		const gpAd = (h) => GP()[h.slug] ?? esc(/grand prix/i.test(h.ad) ? h.ad.replace(/grand prix/i, 'GP') : `${h.ad} GP`);
		const sehir = (h) => SEHIR()[h.yer] ?? esc(h.yer);
		/** "12-14 Mart" */
		const tarihler = (h, yil) => { const a = h.o[0].t, b = h.gp.t, ay = (t) => y.tarih(t, { month: 'long' }), g = (t) => y.tarih(t, { day: 'numeric' }), s = y.gunKod(a) === y.gunKod(b) ? `${g(b)} ${ay(b)}` : ay(a) === ay(b) ? `${g(a)}-${g(b)} ${ay(b)}` : `${y.tarih(a, { day: 'numeric', month: 'short' })} - ${y.tarih(b, { day: 'numeric', month: 'short' })}`; return yil ? `${s} ${y.tarih(b, { year: 'numeric' })}` : s; };
		/** Günler varken: "70 gün 18 sa" */
		const kalan = (ms, saat) => `${Math.floor(ms / GUN)}<u>${_t('gün|sayaç')}</u>${saat ? ` ${Math.floor(ms / SA) % 24}<u>${_t('sa|sayaç')}</u>` : ''}`;
		const kisaGun = (t) => y.tarih(t, { weekday: 'short' });
		const puanYaz = (p) => y.sayi(p, p % 1 ? 1 : 0);
		const bitis = (x) => (x.d === 'disk' ? _t('Diskalifiye') : x.d === 'yok' ? _t('Start almadı') : x.d === 'cekildi' ? _t('Yarış dışı') : x.geri ? _t('+{0} tur', x.geri) : esc(x.z));
		const yolu = new Map();
		const pist = (h, cls = '') => {
			const p = pistBul(h.en, h.boy);
			if (!p) return '';
			if (!yolu.has(p.id)) yolu.set(p.id, pistYolu(p.p));
			const { d, w, h: b } = yolu.get(p.id);
			return `<svg class="f1-p ${cls}" viewBox="-30 -30 ${w + 60} ${b + 60}" aria-hidden="true"><path d="${d}"/><path d="${d}"/></svg>`;
		};
		/** "Red Bull Ring, Spielberg"; şehir pistin adında geçiyorsa yinelenmez. */
		const pistYer = (h) => { const a = pistBul(h.en, h.boy)?.ad ?? ''; return a && h.yer && a.includes(h.yer) ? a : [a, sehir(h)].filter(Boolean).join(', '); };

		/* ---- parçalar ---- */
		/** Pilotun gömülü portresi (src/resim/y_*.webp): tek ton, zemini saydam. Yoksa boş. */
		const portre = (x) => y.R['y_' + (x.id || KOD.get(x.kod))] ?? '';
		/** Takım renginde yuvarlak: içinde portre, fotoğrafı olmayan pilotta üç harfi. */
		const yuz = (x) => { const u = portre(x); return `<i class="f1-yz">${u ? `<img src="${u}" alt="">` : esc(x.kod || x.soyad.slice(0, 3).toUpperCase())}</i>`; };
		/** Takımın amblemi ya da yazı logosu (src/resim/l_*.webp); yoksa adı. */
		const amblem = (x, cls = 'f1-yz') => { const u = y.R['l_' + x.tk]; return `<i class="${cls} f1-am">${u ? `<img src="${u}" alt="">` : YAZI[x.tk] ?? esc(takim(x).ad.slice(0, 3).toUpperCase())}</i>`; };
		const KURSU = [1, 0, 2];
		/** Kürsü: takım rengi, sıra, ad. */
		const kursu = (l, z) => `<div class="f1-k ${z} ${z !== 's' && l.slice(0, 3).some(portre) ? 'f1-kf' : ''}">${KURSU.map((i) => { const x = l[i], t = takim(x); return `<div style="--r:${t.renk}" class="s${i + 1}"><b class="${z === 'b' ? (x.soyad.length > 13 ? 'u' : x.soyad.length > 9 ? 'o' : '') : ''}">${z === 'b' ? esc(x.soyad) : esc(x.kod)}</b>${z === 'b' ? `<small>${bitis(x)}</small>` : ''}${z !== 's' && portre(x) ? `<img src="${portre(x)}" alt="">` : ''}<i>${i + 1}</i></div>`; }).join('')}</div>`;
		/** Hafta sonunun oturumları yan yana, günlere ayrılmış. */
		const serit = (h, D) => { const g = new Map(); for (const s of h.o) { const k = y.gunKod(s.t); g.set(k, [...(g.get(k) ?? []), s]); } return `<div class="f1-g" style="grid-template-columns:${[...g.values()].map((l) => `${l.length}fr`).join(' ')}">${[...g.values()].map((l) => `<div><small>${kisaGun(l[0].t)}</small><p>${l.map((s) => `<span class="${D.n >= s.b ? 'z' : s === D.seans ? (D.asama === 'oturum' ? 'v' : 'n') : ''}"><b>${y.saat(s.t)}</b><em>${OT()[s.k][1]}</em></span>`).join('')}</p></div>`).join('')}</div>`; };

		/* ---- ana ekran kartı ---- */
		const kart = (z) => {
			const D = durum(), h = D.hafta, big = z !== 's';
			if (!h) return `${y.zemin()}<b class="f1-b">${_t('Formula 1')}</b><strong class="m f1-d">${D.s.deger ? _t('Sezon bitti') : D.s.hata ? _t('Takvim alınamadı') : _t('Takvim geliyor')}</strong>`;
			const ad = gpAd(h), s = D.seans, o = OT()[s.k];
			/* pist, yazıdan kalan yere sığar: genişte sağdaki sütun, küçükte adla sayacın arası */
			const govde = (ust, sayac, alt, ciz = true) => (big ? `<div class="f1-e w"><div><b class="f1-b">${ad}</b>${ust}${sayac}</div>${pist(h, 'w')}<span class="f1-a">${alt}</span></div>` : `<div class="f1-e s"><b class="f1-b">${ad}</b>${ust}${ciz ? pist(h, 's') : ''}${sayac}<span class="f1-a">${alt}</span></div>`);
			if (D.asama === 'sonuc') {
				const r = sonuc(h, 'gp', D.n).deger?.l;
				if (r?.length > 2) return `${y.zemin(takim(r[0]).renk)}<div class="f1-w ${big ? 'w' : 's'}"><div><b class="f1-b">${ad}</b>${big ? `<span class="f1-a">${_t('Yarış sonucu')}</span><strong class="m">${esc(r[0].soyad)}</strong><span class="f1-a">${esc(takim(r[0]).ad)}</span>` : ''}</div>${kursu(r, big ? 'w' : 's')}</div>`;
				return y.zemin() + govde('', `<strong class="m f1-d">${_t('Yarış bitti')}</strong>`, _t('Sonuç bekleniyor'));
			}
			if (D.asama === 'uzak') return y.zemin() + govde(big ? `<span class="f1-a">${_t('{0}. yarış', h.tur)} · ${tarihler(h)}</span>` : '', `<strong class="f1-d">${kalan(s.t - D.n, big)}</strong>`, big ? `${o[0]} · ${y.tarih(s.t)} ${y.saat(s.t)}` : `${o[1]} · ${y.tarih(s.t, { day: 'numeric', month: 'short' })}`);
			const an = D.asama === 'oturum', sayac = an ? `<strong class="m f1-d">${o[0]}</strong>` : `<strong class="m f1-d">${y.geri(s.t)}</strong>`, alt = an ? `<span class="lv">${_t('Şu an · planlanan bitiş {0}', y.saat(s.b))}</span>` : big ? _t('{0} başlıyor', o[0]) : `${o[1]} · ${kisaGun(s.t)} ${y.saat(s.t)}`;
			return y.zemin() + (big ? `<div class="f1-e h">${pist(h, 'k')}<b class="f1-b">${ad}</b>${sayac}<span class="f1-a">${alt}</span>${serit(h, D)}</div>` : govde(an ? `<span class="f1-a lv">${_t('Şu an')}</span>` : '', sayac, an ? _t('Planlanan bitiş {0}', y.saat(s.b)) : alt, /* iki satırlık oturum adı piste yer bırakmaz */ !an || o[0].length < 13));
		};

		/* ---- ekran ---- */
		const kaynak = (s, l) => y.kaynak(l.map((k) => ({ t: y.bag('https://f1calendar.com', 'f1calendar.com', 'f1-bg'), j: `${y.bag('https://github.com/jolpica/jolpica-f1', 'Jolpica F1', 'f1-bg')} (CC BY-NC-SA 4.0)`, o: `${y.bag('https://openf1.org', 'OpenF1', 'f1-bg')} (CC BY-NC-SA 4.0)` })[k]).join(', '), s, `${_t('Saatler telefonunun saat dilimine göredir.')} ${_t('Resmî Formula 1 uygulaması değildir.')}`);
		/** Fotoğrafların çekenleri ve lisansları: CC BY ve CC BY-SA şartı, kaldırılmaz. */
		const fotoKaynak = () => `<button class="f1-fd" data-t2="f1.@" data-a2="fk,${T.fk ? '' : '1'}" aria-expanded="${!!T.fk}">${_t('Fotoğrafların kaynağı')}</button>${T.fk ? `<p class="cn-k">${_t('Wikimedia Commons fotoğrafları. Arka planı silindi, kırpıldı, tek tona çevrildi; değişmiş hâlleri de aynı lisanstadır.')} ${Object.values(foto).map((f) => `${y.bag('https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(f.d), esc(f.a))}: ${esc(f.y)}, ${y.bag(f.u, esc(f.l))}`).join('. ')}. ${_t('Williams amblemi')}: ${y.bag('https://commons.wikimedia.org/wiki/File:Williams_Racing_Monogram.png', 'DJClements')}, ${y.bag('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0')}. ${_t('Takım logoları sahiplerinin markasıdır.')}</p>` : ''}`;
		const sayacli = (t) => `<div class="f1-c">${[...(t - Date.now() < GUN ? [] : [['G', _t('gün|sayaç')]]), ['S', _t('sa|sayaç')], ['D', _t('dk|sayaç')], ['N', _t('sn|sayaç')]].map(([b, a]) => `<div>${y.geri(t, b)}<small>${a}</small></div>`).join('')}</div>`;
		const rozet = (h) => `<span class="f1-r">${h.iptal ? _t('İptal') : _t('{0}. yarış', h.tur)}${h.o.some((s) => s.k === 'sprint') ? ` · ${_t('Sprint')}` : ''}${h.tbc ? ` · ${_t('kesinleşmedi')}` : ''}</span>`;
		/** Afişin üstü: solda ad ve yer, sağda pist. */
		const kunye = (h, yil, cls = '') => `<div class="f1-u"><div>${rozet(h)}<h2>${gpAd(h)}</h2><p>${pistYer(h)}</p><p>${tarihler(h, yil)}</p></div>${pist(h, cls)}</div>`;
		const afis = (h, D) => {
			if (D.asama === 'sonuc') {
				const s = sonuc(h, 'gp', D.n), l = s.deger?.l;
				if (l?.length > 2) return `<button class="f1-h" style="--r:${takim(l[0]).renk}" ${y.ey('ac', `${h.yil}/${h.slug}/gp`)}><span class="f1-r">${_t('Yarış sonucu')}</span><h2>${gpAd(h)}</h2>${kursu(l, 'b')}</button>`;
				return `<div class="f1-h">${kunye(h)}<div class="f1-m"><b>${_t('Sonuç bekleniyor')}</b><small>${_t('Yarış bitti. Sonuç yayımlanınca burada görünür.')}</small></div></div>`;
			}
			const s = D.seans, o = OT()[s.k][0];
			return `<div class="f1-h">${kunye(h, h.yil !== D.y0, D.asama === 'oturum' ? 'an' : '')}${D.asama === 'oturum' ? `<div class="f1-m"><b class="lv">${_t('Şu an: {0}', o)}</b><small>${_t('Planlanan bitiş {0}', y.saat(s.b))}. ${_t('Canlı sıralama yok, sonuç oturumdan sonra gelir.')}</small></div>` : `${sayacli(s.t)}<small class="f1-n">${_t('{0} başlangıcına', o)}</small>`}</div>`;
		};
		const oturumlar = (h, D) => { const g = new Map(); for (const s of h.o) { const k = y.gun(s.t); g.set(k, [...(g.get(k) ?? []), s]); } return `<div class="kt f1-l">${[...g].map(([k, l]) => `<h4>${k}</h4>${l.map((s) => { const a = OT()[s.k][0], an = D.n >= s.t && D.n < s.b, saat = `<b>${y.saat(s.t)}</b>`; return h.iptal ? `<div class="f1-o z"><span>${a}</span>${saat}</div>` : D.n >= s.b ? `<button class="f1-o z" ${y.ey('ac', `${h.yil}/${h.slug}/${s.k}`)}><span>${a}</span><small>${_t('Sonuç')}</small>${OK}</button>` : `<div class="f1-o ${an ? 'v' : D.seans === s ? 'n' : ''}"><span>${a}${an ? `<small class="lv">${_t('Şu an · planlanan bitiş {0}', y.saat(s.b))}</small>` : ''}</span>${saat}</div>`; }).join('')}`).join('')}</div>`; };
		const sonrakiKt = (h) => `<button class="f1-t f1-sn" ${y.ey('ac', `${h.yil}/${h.slug}`)}>${pist(h, 'm') || '<i></i>'}<span><small>${_t('Sıradaki yarış')}</small><b>${gpAd(h)}</b><small>${tarihler(h)}</small></span>${OK}</button>`;
		/** İki kutu: sürücülerde ve takımlarda birinci. */
		const zirve = (D) => {
			const a = suruculer(D), b = puan('takim', D), x = a.deger?.l[0], t = b.deger?.l[0];
			if (!x || !t) return '';
			const kutu = (p, ust, ad, alt, git) => `<button class="f1-z" style="--r:${takim(p).renk}" ${y.ey('puan', git)}>${git === 'takim' ? (y.R['l_' + p.tk] || YAZI[p.tk] ? amblem(p, 'f1-zr') : '') : portre(p) ? `<img class="f1-zr" src="${portre(p)}" alt="">` : ''}<small>${ust}</small><b>${esc(ad)}</b><small>${alt}</small></button>`;
			return `<h3>${a.bitti ? _t('{0} şampiyonları', a.yil) : _t('Şampiyona liderleri')}</h3><div class="f1-i">${kutu(x, _t('Sürücü|şampiyon'), x.soyad, _t('{0} puan', puanYaz(x.p)), 'surucu')}${kutu(t, _t('Takım|şampiyon'), takim(t).ad, _t('{0} puan', puanYaz(t.p)), 'takim')}</div>`;
		};
		const sekmeYaris = (D) => {
			const h = D.hafta;
			if (!h) return [D.s.deger ? `<div class="f1-h"><h2>${_t('Sezon bitti')}</h2><p>${_t('{0} takvimi yayımlanınca burada görünür.', D.y0 + 1)}</p></div>` : '', D.s.deger ? zirve(D) : y.hal(D.s, _t('Takvim şu an alınamıyor')), ['t', 'j']];
			return [afis(h, D), (D.asama === 'sonuc' && D.sonraki ? sonrakiKt(D.sonraki) : '') + oturumlar(h, D) + zirve(D), ['t', 'j']];
		};
		const sekmeTakvim = (D) => {
			const yillar = [...new Set([D.hafta?.yil ?? D.y0, D.y0, D.y0 - 1])].filter((q) => D.l.some((h) => h.yil === q) || gomulu(q)).sort((a, b) => b - a);
			if (!yillar.length) return ['', y.hal(D.s, _t('Takvim şu an alınamıyor')), ['t']];
			if (!yillar.map(String).includes(T.yil)) T.yil = String(D.hafta?.yil ?? yillar[0]);
			const yil = +T.yil, l = D.l.some((h) => h.yil === yil) ? D.l.filter((h) => h.yil === yil) : gomulu(yil), kz = kazananlar(yil, D).deger;
			const satir = (h) => { const k = kazanan(kz, h), sira = h === (D.asama === 'sonuc' ? D.sonraki : D.hafta), z = h.gp.b <= D.n; return `<button class="f1-t ${sira ? 'f1-sr' : ''} ${h.iptal ? 'x' : ''}" ${y.ey('ac', `${h.yil}/${h.slug}`)}><u>${h.iptal ? '' : h.tur}</u>${pist(h, 'm') || '<i></i>'}<span><b>${gpAd(h)}</b><small>${tarihler(h)}${h.tbc ? ` · ${_t('kesinleşmedi')}` : ''}</small></span>${h.iptal ? `<em>${_t('İptal')}</em>` : k ? `<em class="k" style="--r:${takim(k).renk}">${yuz(k)}${portre(k) ? esc(k.kod) : ''}</em>` : z ? OK : h.o.some((s) => s.k === 'sprint') ? `<em class="s">${_t('Sprint')}</em>` : ''}</button>`; };
			return [D.hafta ? `<div class="f1-yt">${afis(D.hafta, D)}</div>` : '', `${yillar.length > 1 ? y.cipler('yil', yillar.map((q) => [String(q), String(q)])) : ''}<div class="f1-tl">${l.map(satir).join('')}</div>`, ['t', 'j']];
		};
		const sekmePuan = (D) => {
			const tk = T.pn === 'takim', s = tk ? puan('takim', D) : suruculer(D), l = s.deger?.l ?? [], b = l[0], cip = `<div class="ch f1-cp">${[['surucu', _t('Sürücüler')], ['takim', _t('Takımlar')]].map((q) => `<button data-t2="f1.@" data-a2="pn,${q[0]}" aria-pressed="${(T.pn ?? 'surucu') === q[0]}">${q[1]}</button>`).join('')}</div>`;
			if (!b) return ['', cip + (s.deger ? `<p class="f1-bos">${_t('Puan durumu henüz yok')}</p>` : y.hal(s, _t('Puan durumu şu an alınamıyor'))), ['j'], s];
			const ad = (x) => { const g = x.g ? _t('{0} galibiyet', x.g) : '', t = esc(takim(x).ad); return tk ? `<b>${t}</b>${g ? `<small>${g}</small>` : ''}` : `<b>${esc(x.soyad)}</b><small>${[t, g].filter(Boolean).join(' · ')}</small>`; };
			/* takımın afişinde iki pilotu; kaynak takım sırasında pilot vermez, sürücü puanından bulunur */
			const kim = (tk ? (suruculer(D).deger?.l ?? []).filter((x) => x.tk === b.tk).slice(0, 2) : [b]).filter(portre);
			const af = `<div class="f1-h f1-bir ${kim.length ? 'f' : ''}" style="--r:${takim(b).renk}">${tk ? '' : `<i>${esc(b.kod)}</i>`}${kim.length ? `<p class="f1-by n${kim.length}">${kim.map((x) => `<img src="${portre(x)}" alt="">`).join('')}</p>` : ''}<span class="f1-r">${s.bitti ? _t('{0} şampiyonu', s.yil) : _t('Lider, {0}. yarış sonrası', s.deger.tur)}</span><h2>${tk ? `${amblem(b, 'f1-ab')}${esc(takim(b).ad)}` : `<small>${esc(b.ad)}</small>${esc(b.soyad)}`}</h2><p>${tk ? '' : `${esc(takim(b).ad)}<br>`}${_t('{0} galibiyet', b.g)}</p><div class="f1-pp"><b>${puanYaz(b.p)}</b><small>${_t('puan|birim')}</small></div></div>`;
			return [af, `${cip}<div class="f1-pl">${l.slice(1).map((x) => `<div class="f1-q" style="--r:${takim(x).renk};--w:${b.p ? Math.round(x.p / b.p * 100) : 0}%"><u>${x.s || ''}</u>${tk ? amblem(x) : yuz(x)}<span>${ad(x)}</span><p><b>${puanYaz(x.p)}</b><small>${b.p > x.p ? `-${puanYaz(b.p - x.p)}` : ''}</small></p></div>`).join('')}</div>`, ['j'], s];
		};
		const duzen = ([sol, sag, k, s], D, ust = '') => `<div class="f1-sol">${ust}${sol}</div><div class="f1-sag">${sag}${kaynak(s ?? D.s, k)}${fotoKaynak()}</div>`;
		const ekran = () => { const D = durum(), ust = y.sekme('sek', [['yaris', _t('Yarış')], ['takvim', _t('Takvim')], ['puan', _t('Puan')]]); return duzen((T.sek === 'takvim' ? sekmeTakvim : T.sek === 'puan' ? sekmePuan : sekmeYaris)(D), D, ust); };

		/* ---- bir yarış hafta sonu ---- */
		const bul = (D) => { const [yil, slug] = (T.h ?? '').split('/'); return [...D.l, ...(gomulu(+yil) ?? [])].find((h) => h.yil === +yil && h.slug === slug); };
		const satirlar = (l, k) => {
			const bolum = (x) => (!x.q ? 0 : x.q[2] ? 3 : x.q[1] ? 2 : 1), ad = k === 'sprintQualifying' ? 'SQ' : 'Q';
			let once = 0;
			return l.map((x) => { const t = takim(x), b = bolum(x), bas = x.q && b !== once && once ? `<h4>${_t('{0} sonunda elendi', ad + b)}</h4>` : ''; if (x.q) once = b; return `${bas}<div class="f1-q f1-y ${x.d === 'sira' ? '' : 'x'}" style="--r:${t.renk}"><u>${x.d === 'sira' && x.s ? x.s : ''}</u>${yuz(x)}<span><b>${esc(x.soyad)}</b><small>${esc(t.ad)}</small></span><p><b>${x.d === 'sira' ? bitis(x) : k === 'gp' || k === 'sprint' ? bitis(x) : _t('Süre yok')}</b><small>${x.p ? _t('{0} puan', puanYaz(x.p)) : x.n ? _t('{0} tur', x.n) : x.q && b ? ad + b : ''}</small></p></div>`; }).join('');
		};
		const ayrinti = () => {
			const D = durum(), h = bul(D);
			if (!h) return `<p class="f1-bos">${_t('Bu yarış takvimden kaldırıldı')}</p>`;
			const ot = OT(), s = h.o.find((q) => q.k === T.ot) ?? h.gp, a = D.n >= s.t && D.n < s.b, sag = `<div class="ch kay f1-cp" data-kay="f1-ot">${h.o.map((q) => `<button data-t2="f1.@" data-a2="ot,${q.k}" aria-pressed="${q === s}">${ot[q.k][0]}</button>`).join('')}</div>`, zaman = `${y.gun(s.t)}, ${y.saat(s.t)}`;
			const sol = `<div class="f1-h">${kunye(h, true)}</div>`;
			let ic, r, kk = ['t'];
			if (h.iptal) ic = `<div class="f1-m"><b>${_t('Bu yarış iptal edildi')}</b></div>`;
			else if (D.n < s.t) ic = `<div class="f1-m"><small>${ot[s.k][0]}</small><b>${zaman}</b></div>${s.t - D.n < 100 * GUN ? sayacli(s.t) : ''}`;
			else if (a) ic = `<div class="f1-m"><b class="lv">${_t('Şu an: {0}', ot[s.k][0])}</b><small>${_t('Planlanan bitiş {0}', y.saat(s.b))}. ${_t('Canlı sıralama yok, sonuç oturumdan sonra gelir.')}</small></div>`;
			else {
				const jo = !!KIND[s.k], sus = !jo && D.n < s.b + 35 * DK;
				/* OpenF1 oturum bitiminden yarım saat sonrasına dek anahtarsız sorgulara kapalıdır */
				r = sus ? { deger: { l: [], hiz: null } } : jo ? sonuc(h, s.k, D.n) : idman(h, s.k, D.n);
				kk = ['t', jo ? 'j' : 'o'];
				const l = r.deger?.l;
				if (!l) ic = y.hal(r, !jo && /40[13]/.test(r.neden) ? _t('Kaynak, oturum sürerken kapalı') : _t('Sonuç şu an alınamıyor'));
				else if (!l.length) ic = `<div class="f1-m"><b>${D.n - s.b > 7 * GUN ? _t('Bu oturumun sonucu kaynakta yok') : _t('Sonuç henüz yayımlanmadı')}</b><small>${zaman}</small></div>`;
				else { const kr = (s.k === 'gp' || s.k === 'sprint') && l.length > 2; ic = `${kr ? kursu(l, 'b') : ''}${r.deger.hiz ? `<p class="f1-hz">${_t('En hızlı tur')}: <b>${esc(r.deger.hiz.ad)}</b> ${esc(r.deger.hiz.z)}</p>` : ''}<div class="f1-pl">${satirlar(kr ? l.slice(3) : l, s.k)}</div>`; }
			}
			return duzen([sol, sag + ic, kk, r?.zaman ? r : null], D);
		};

		let eskiSekme = '';
		return {
			kart, ekran, ayarlar: ayrinti, ayarAd: () => { const h = bul(durum()); return h ? gpAd(h) : _t('Formula 1'); },
			eylem: {
				ac(a) {
					const [yil, slug, k] = a.split('/'), D = durum();
					T.h = `${yil}/${slug}`; T.ayar = 1; T.don = y.$('.ci', y.c)?.scrollTop || 0;
					const h = bul(D);
					/* seçilmediyse: biten yarış, yoksa son biten ya da sıradaki oturum */
					T.ot = k || (h ? (h.gp.b <= D.n ? 'gp' : (h.o.filter((s) => s.b <= D.n).at(-1) ?? h.o.find((s) => s.t > D.n) ?? h.gp).k) : 'gp');
					y.basa();
				},
				puan(a) { T.sek = 'puan'; T.pn = a; y.basa(); },
			},
			ayril() { T.don = 0; eskiSekme = ''; },
			sonra(kap) {
				if (T.ayar) {
					/* seçili oturum şeritte görünsün */
					const k = y.$('.f1-cp.kay', kap), e = k && y.$('[aria-pressed=true]', k), a = `${T.h}/${T.ot}`;
					if (e && T.serit !== a) { const u = e.getBoundingClientRect(), v = k.getBoundingClientRect(); if (u.right > v.right - 20 || u.left < v.left + 20) k.scrollLeft += u.left - v.left - (v.width - u.width) / 2; }
					T.serit = a;
					return;
				}
				T.serit = '';
				/* geri dönünce liste kaldığı yerden sürer; üst çubuk başa kaydırdıktan sonra çalışması için sıraya konur */
				if (T.don) { const k = T.don; T.don = 0; queueMicrotask(() => { kap.scrollTop = k; }); }
				else if (T.sek === 'takvim' && eskiSekme !== `takvim${T.yil}`) { const e = y.$('.f1-sr', kap); if (e) { const u = e.getBoundingClientRect().top - kap.getBoundingClientRect().top; if (u > kap.clientHeight * 0.6) kap.scrollTop += u - kap.clientHeight * 0.4; } }
				eskiSekme = T.sek === 'takvim' ? `takvim${T.yil}` : T.sek;
			},
		};
	},
};
