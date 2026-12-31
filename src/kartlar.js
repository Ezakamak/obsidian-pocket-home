/* Ana ekran kartlarının çizimleri. Hepsi veriden çizilir: son atılan zar, son skor, sıradaki tatil, klasörün içi. */
import { _t } from './dil.ts';

/* ---- zar: son atılan zarlar, camda düşen 3B zarın kendi resmi (betik/zar_resim.mjs) ---- */
/* yüzlük iki zardır: onluk ve birlik */
const zarAd = (d, n) => (d === 100 ? [`10x_${Math.floor(n % 100 / 10)}`, `10_${n % 10}`] : [`${d}_${d === 10 ? n % 10 : n}`]);
export const zarResim = (R, d, n, ad = '') => zarAd(d, n).map((q, i) => `<img src="${R['zar_' + q]}" alt="${i ? '' : ad}">`).join('');
/** l: atılan sayılar, disi: avantajda sayılmayan zarın sırası. Zar çoğaldıkça küçülür, soldaki sayının üstüne binmez. */
export const zarKart = (R, d, l, disi = -1) => `<span class="zry z${l.length > (d === 100 ? 1 : 4) ? 4 : l.length > 2 ? 3 : d === 100 ? 2 : l.length}" aria-hidden="true">${l.slice(0, d === 100 ? 4 : 8).map((n, i) => (i === disi ? `<s>${zarResim(R, d, n)}</s>` : zarResim(R, d, n))).join('')}</span>`;

/* ---- skor: her oyuncu kendi renginde ---- */
const RENK = ['#e8622c', '#2f74e6', '#249a53', '#a045d6'];
export const skorKart = (l, esc) => `<div class="skb">${l.slice(0, 4).map((q, i) => `<div style="background:linear-gradient(160deg,${RENK[i]},${RENK[i]}8c)"><b>${esc(q[1])}</b><small>${esc(q[0])}</small></div>`).join('')}</div>`;

/* ---- sıradaki tatil ---- */
const yildiz = (x, y, r, a = -90) => `M${[...Array(10)].map((_, i) => { const k = (a + i * 36) * Math.PI / 180, q = i % 2 ? r * 0.4 : r; return `${(x + q * Math.cos(k)).toFixed(1)} ${(y + q * Math.sin(k)).toFixed(1)}`; }).join('L')}Z`;
const patlama = (x, y, r, renk, g) => `<g class="hvf" style="--g:${g}s;transform-origin:${x}px ${y}px">${[...Array(12)].map((_, i) => { const a = i * Math.PI / 6; return `<path d="M${(x + r * 0.32 * Math.cos(a)).toFixed(1)} ${(y + r * 0.32 * Math.sin(a)).toFixed(1)}L${(x + r * Math.cos(a)).toFixed(1)} ${(y + r * Math.sin(a)).toFixed(1)}" stroke="${renk}" stroke-width="2.4" stroke-linecap="round"/>`; }).join('')}</g>`;
/* gun: kaç gün kaldı, kalan: yılbaşı gecesi gösterilecek süre */
export function tatilKart(ad, gun, kalan, esc) {
	const yb = /yılbaşı|new year/i.test(ad), dini = /ramazan|kurban|eid|bayramı arife/i.test(ad), ulusal = /cumhuriyet|zafer|egemenlik|atatürk|demokrasi|republic day|victory day/i.test(ad), y = Math.max(0.03, 1 - gun / 60) * 100;
	const c = yb ? patlama(74, 34, 24, '#ffd45c', 0) + patlama(34, 56, 18, '#ff7a70', 0.9) + patlama(82, 78, 15, '#7fd0ff', 1.7)
		: dini ? `<path d="M62 20A34 34 0 1088 70 29 29 0 0162 20Z" fill="#ffd45c"/><path d="${yildiz(80, 36, 11)}" fill="#ffd45c"/>`
			: ulusal ? `<rect x="8" y="24" width="88" height="58" rx="9" fill="#e30a17"/><path d="M50.500 42.600a13.500 13.500 0 100 20.800 11 11 0 110-20.800Z" fill="#fff"/><path d="${yildiz(62, 53, 7, 180)}" fill="#fff"/>`
				: `<circle cx="58" cy="56" r="34" fill="none" stroke="#ffffff2e" stroke-width="8"/><circle cx="58" cy="56" r="34" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" pathLength="100" stroke-dasharray="${y.toFixed(1)} 100" transform="rotate(-90 58 56)"/>`;
	return `<svg class="o ttk" viewBox="0 0 104 100" aria-hidden="true">${c}</svg>${yb && gun === 1 ? `<strong class="m" style="font-size:31px" data-tt="yb">${kalan}</strong><span>${_t('sonra yeni yıl')}</span>` : gun === 1 ? `<strong class="m" style="font-size:31px">${_t('Yarın')}</strong><span>${esc(ad)}</span>` : `<strong style="font-size:58px">${gun}</strong><span style="max-width:84%">${_t('gün sonra {0}', esc(ad))}</span>`}`;
}

/* ---- klasörler: azsa her biri içindekilerle birlikte bir satır ---- */
export const klasorKart = (l, son, resim, esc) => l.length > 2
	? `<div class="fo">${l.slice(0, 4).map((f) => `<button data-fd="${esc(f.yol)}"><img src="${resim}" alt="">${esc(f.ad)}</button>`).join('')}</div>`
	: `<div class="fo az" style="grid-template-columns:repeat(${l.length},minmax(0,1fr))">${l.map((f) => { const n = son(f.yol); return `<button data-fd="${esc(f.yol)}"><img src="${resim}" alt=""><span><b>${esc(f.ad)}</b>${n.slice(0, l.length === 1 ? 3 : 2).map((x) => `<small>${esc(x.t)}</small>`).join('') || `<small>${_t('Klasör boş')}</small>`}</span></button>`; }).join('')}</div>`;

/* ---- Album Gallery vitrini: albüm yokken ---- */
export const sergi = (durum, R) => {
	const [baslik, yazi, dugme] = durum === 'bos' ? [_t('İlk albümünü oluştur'), _t('Galeride bir albüm aç, fotoğraflarını ekle. Burada kendiliğinden görünür.'), _t('Galeriyi aç')]
		: ['Album Gallery', _t('Klasörlerin fotoğraf albümü olur: tam ekran izleme, video, kapak fotoğrafı. Albümlerin burada da görünür, geçen yıl bugünkü fotoğrafın ana ekrana gelir.'), durum === 'kapali' ? _t('Eklentiyi aç') : _t('Ücretsiz kur')];
	return `<div class="srg"><div class="plr" aria-hidden="true">${['F_yesil_acik_aksam', 'F_kar_acik_gun', 'F_yesil_acik_gun'].map((k, i) => `<i style="--n:${i - 1}"><b style="background-image:url(${R[k]}),url(${R[k.replace(/^F_[a-z]+_/, 'F_sky_')]})"></b></i>`).join('')}</div><strong>${baslik}</strong><p>${yazi}</p><button class="sv" data-act="albg">${dugme}</button></div>`;
};
