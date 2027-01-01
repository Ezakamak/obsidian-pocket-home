/*
 * Maç kartları: iki takımın renginden akan zemin, logolar, büyük skor, golcüler.
 * Logolar depoda ya da eklentide yoktur (kulüplerin markasıdır); telefon onları maç kaynağının adresinden gösterir. Gelmezse renkli arma çizilir.
 * Maç satırı (kopru.ts, satir): [lig, ev, evKısa, evRenk, dep, depKısa, depRenk, evGol, depGol, durum|saat, dakika, gün, evLogo, depLogo, olaylar, saha, id, zaman, depRenk2]
 */
import { _t } from './dil.ts';
const say = (k) => [1, 3, 5].map((i) => parseInt(k.slice(i, i + 2), 16)), yaz = (r) => '#' + r.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
const isik = ([r, g, b]) => (r * 0.3 + g * 0.59 + b * 0.11) / 255, uzak = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
/* beyaz yazı her renkte okunsun: açık renk koyulaşır, siyah biraz açılır */
const zemin = (k) => { let r = say(k); const sat = Math.max(...r) - Math.min(...r), g = isik(r) * 255;
	/* saf ekran renkleri (0000ff gibi) cırtlak durur, biraz soldurulur */
	if (sat > 190) r = r.map((x) => x + (g + 14 - x) * 0.24);
	const l = isik(r); if (l > 0.46) return r.map((x) => x * 0.46 / l * (sat < 30 ? 0.8 : 1)); if (l < 0.09) return r.map((x) => x + 30); return r; };
export const renkler = (m) => { let a = zemin(m[3]), b = zemin(m[6]); if (uzak(a, b) < 70 && m[18]) b = zemin(m[18]); if (uzak(a, b) < 40) b = b.map((x) => x * 0.55); return `--a:${yaz(a)};--b:${yaz(b)}`; };
export function maclar({ S, esc, crest, lig, LIG }) {
	const canli = (m) => m[9] === 'canli', bitti = (m) => m[9] === 'bitti', once = (m) => !canli(m) && !bitti(m);
	/* uzun sözcük ortasından bölünmesin diye küçülür */
	const ad = (s) => `<span class="mck-ad${/[^\s-]{12}/.test(s.replace(/&[^;]+;/g, "'")) ? ' uz' : ''}">${s}</span>`;
	const logo = (m, i) => `<span class="mck-l">${m[12 + i] ? `<img src="${esc(m[12 + i])}" alt="" loading="lazy" data-sil>` : ''}${crest(m, i * 3 + 1)}</span>`;
	/* skor değişince kart yirmi saniye parlar */
	const eski = new Map(), gol = new Map();
	const izle = (l) => { for (const m of l) { const k = `${m[7]}-${m[8]}`, e = eski.get(m[16]); if (e !== undefined && e !== k && canli(m)) gol.set(m[16], Date.now()); eski.set(m[16], k); } };
	const yeniGol = (m) => Date.now() - (gol.get(m[16]) ?? 0) < 20000;
	const durum = (m) => canli(m) ? `<span class="lv">${m[10] === 'HT' ? _t('Devre arası') : m[10] || _t('Canlı')}</span>` : bitti(m) ? (/pen/i.test(m[10]) ? _t('Penaltılar') : /AET/.test(m[10]) ? _t('Uzatma') : _t('Bitti|maç')) : '';
	const kalan = (m) => { const d = Math.round((m[17] - Date.now()) / 6e4); return d <= 0 ? _t('Birazdan') : d < 60 ? _t('{0} dk sonra', d) : d < 1440 ? _t('{0} sa {1} dk sonra', Math.floor(d / 60), d % 60) : ''; };
	const olaylar = (m) => {
		const g = m[14] ?? [], kol = (ev) => g.filter((o) => o.ev === ev && o.tur !== 'sari').map((o) => `<li class="${o.tur}">${esc(o.ad)}${o.tur === 'pen' ? ' ' + _t('(pen.)') : o.tur === 'kk' ? ' ' + _t('(k.k.)') : ''} <small>${esc(o.d)}</small></li>`).join('');
		const a = kol(true), b = kol(false), s = [m[15] ? esc(m[15]) : '', once(m) ? kalan(m) : ''].filter(Boolean).join(' · ');
		return `${a || b ? `<div class="mck-g"><ul>${a}</ul><ul>${b}</ul></div>` : canli(m) || bitti(m) ? `<p class="mck-s">${_t('Gol yok')}</p>` : ''}${s ? `<p class="mck-s">${s}</p>` : ''}`;
	};
	const kart = (m, buyuk) => {
		const ac = buyuk || S.mo === m[16], orta = once(m) ? `<b class="saat">${m[9]}</b>` : `<b><i>${m[7]}</i><u></u><i>${m[8]}</i></b>`, y = yeniGol(m);
		return `<button class="mck ${buyuk ? 'mck-by' : ''} ${canli(m) ? 'mck-cn' : bitti(m) ? 'mck-son' : ''} ${y ? 'mck-gol' : ''}" data-mo="${esc(m[16])}" aria-expanded="${ac}" style="${renkler(m)}">${buyuk ? `<span class="mck-f">${[0, 1].map((i) => (m[12 + i] ? `<img src="${esc(m[12 + i])}" alt="" data-sil>` : '<span></span>')).join('')}</span><span class="mck-u">${lig(m[0])[0]}</span>` : ''}
<span class="mck-t">${logo(m, 0)}<span>${m[1]}</span></span><span class="mck-o">${orta}<small>${y ? `<em>${_t('GOL')}</em>` : durum(m)}</small></span><span class="mck-t">${logo(m, 1)}<span>${m[4]}</span></span>${ac ? `<span class="mck-d">${olaylar(m)}</span>` : ''}</button>`;
	};
	/* önem: takip edilen lig, sonra bilinen ligler, sonra gerisi */
	const LK = Object.keys(LIG), onem = (m) => { const a = S.lg.indexOf(m[0]), b = LK.indexOf(m[0]); return a >= 0 ? a : b >= 0 ? 100 + b : 1000; };
	const bas = (l) => [...l].sort((a, b) => (canli(b) - canli(a)) || (bitti(a) - bitti(b)) || onem(a) - onem(b) || a[17] - b[17])[0];
	/** Maç listesi: üstte en önemli maç, altta lig lig gerisi. */
	const liste = (l) => {
		if (!l.length) return '';
		izle(l);
		const o = bas(l), g = l.filter((m) => m !== o), ligler = [...new Set(g.map((m) => m[0]))].sort((a, b) => onem([a]) - onem([b]));
		return kart(o, true) + ligler.map((k) => `<div class="lgh"><span>${lig(k)[0]}</span><span>${lig(k)[1]}</span></div>${g.filter((m) => m[0] === k).map((m) => kart(m)).join('')}`).join('');
	};
	return { liste, kart, logo, ad, renkler, izle };
}
