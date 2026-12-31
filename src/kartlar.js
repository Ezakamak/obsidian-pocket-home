/* Ana ekran kartlarının çizimleri. Hepsi veriden çizilir: son atılan zar, son skor, sıradaki tatil, klasörün içi. */
import { _t } from './dil.ts';

/* ---- zar: son atılan yüz ---- */
const cokgen = (n, r, a0 = -90) => [...Array(n)].map((_, i) => { const a = (a0 + i * 360 / n) * Math.PI / 180; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)].map((x) => x.toFixed(1)).join(' '); });
const BENEK = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
export function zarYuz(d, n) {
	const kenar = 'stroke="#fff" stroke-opacity=".34" stroke-width="1.5" stroke-linejoin="round"', poli = (p, dolgu) => `<path d="M${p.join('L')}Z" fill="${dolgu}" ${kenar}/>`;
	let s;
	if (d === 6) s = `<rect x="10" y="10" width="80" height="80" rx="19" fill="url(#ph-zr)" ${kenar}/>${(BENEK[n] ?? BENEK[5]).map(([x, y]) => `<circle cx="${50 + x * 21}" cy="${50 + y * 21}" r="7.6" fill="#fff"/>`).join('')}`;
	else {
		const dis = d === 4 ? cokgen(3, 50) : d === 8 ? cokgen(4, 47) : d === 12 ? cokgen(10, 46) : cokgen(6, 47), ic = d === 4 ? null : d === 12 ? cokgen(5, 29) : d === 8 ? ['50 12', '80 62', '20 62'] : cokgen(3, 30);
		s = poli(dis, 'url(#ph-zr)');
		if (ic) s += dis.map((p) => { const [x, y] = p.split(' ').map(Number), yk = [...ic].sort((a, b) => Math.hypot(...a.split(' ').map((v, k) => v - [x, y][k])) - Math.hypot(...b.split(' ').map((v, k) => v - [x, y][k]))).slice(0, d === 12 ? 1 : 2); return yk.map((q) => `<path d="M${p}L${q}" ${kenar}/>`).join(''); }).join('') + poli(ic, '#ffffff1f');
		s += `<text x="50" y="${d === 4 ? 64 : d === 8 ? 53 : 58.5}" text-anchor="middle" font-size="${d === 12 ? 27 : 23}" font-weight="700" fill="#fff">${n}</text>`;
	}
	return `<svg class="o zry" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="ph-zr" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#f0525f"/><stop offset="1" stop-color="#8f1322"/></linearGradient></defs>${s}</svg>`;
}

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
