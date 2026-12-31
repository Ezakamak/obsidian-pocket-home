/*
 * Metronom. Vuruşlar ses saatine göre önceden dizilir; sarkaç ve ışıklar aynı saatten okunur, ekran takılsa da sesle birlikte gider.
 * Panel her yenilendiğinde baştan yazılmasın diye kök parça data-sabit taşır: sarkacın ve parmağın altındaki öğe hep aynıdır, değişen yazılar yerinde güncellenir.
 */
import { _t, yer } from '../dil.ts';
import { EN_AZ, EN_COK, OLCU, aci, agirlik, agirliktan, dokunTempo, faz, tempo, tempoAdi, vurgu, vurguCevir } from '../veri/ritim.ts';
import { htmlYaz } from '../cizim.js';
const GENLIK = 36, ARA = (b) => (b - EN_AZ) / (EN_COK - EN_AZ);
export function metronom({ x, D, V, A, after, val, bar, sesCal, sesHazir }) {
	const { c, $, $$, I, toast, calm } = x, M = D.mt = { ...D.mt, b: tempo(D.mt?.b), on: false };
	let ac = null, tm = 0, nx = 0, bt = 0, vr = 0, l = [], raf = 0, an0 = 0, kay = null, ok = 0, sonV = -1, a = 0, hiz = 0, taps = [], tap = 0, sonuk = 0;
	const olcu = () => (OLCU[M.o] ? M.o : '4/4'), vur = () => vurgu(olcu(), M.v?.[olcu()]), kok = () => $('.ritim-m', c);

	const diz = () => {
		if (nx < ac.currentTime - 0.05) nx = ac.currentTime + 0.05;
		while (nx < ac.currentTime + 0.12) {
			const v = vur(), i = vr % v.length, g = v[i] === '1';
			sesCal(ac, g ? 'metro_1' : 'metro_2', { g: g ? 1 : 0.7, hiz: g ? 1.16 : 1, ne: nx });
			l.push({ n: bt++, t: nx, i }); if (l.length > 8) l.shift();
			vr = i + 1; nx += 60 / M.b;
		}
	};
	const yak = (i) => { const k = kok(); if (k) $$('.ritim-v button', k).forEach((e, n) => e.classList.toggle('on', n === i)); };
	const ciz = (an) => {
		raf = 0; const k = kok(); if (!k || x.tool() !== 'metro') return;
		const dt = Math.min(0.05, Math.max(0.001, (an - an0) / 1e3)); an0 = an;
		if (M.on) {
			raf = window.requestAnimationFrame(ciz); if (!tm) return;
			/* ses saati öbek öbek ilerler; ekran saatine olan farkı yumuşatılır. Kulaklığa giden gecikme de düşülür. */
			const s = performance.now() / 1e3, f0 = ac.currentTime - s; if (kay === null || Math.abs(f0 - kay) > 0.15) { kay = f0; ok = 1; } else kay += (f0 - kay) * Math.max(0.05, 1 / ++ok);
			const p = faz(l, nx, s + kay - (ac.outputLatency || ac.baseLatency || 0)); if (!p) return;
			const n = Math.floor(p.f); if (n !== sonV) { sonV = n; yak(p.i); navigator.vibrate?.(vur()[p.i] === '1' ? 16 : 7); }
			const y = calm.matches ? 0 : aci(p.f, GENLIK); hiz = (y - a) / dt; a = y;
		} else {
			/* durunca bir iki küçük salınımla ortaya oturur */
			hiz += (-120 * a - 11 * hiz) * dt; a += hiz * dt;
			if (calm.matches || (Math.abs(a) < 0.05 && Math.abs(hiz) < 1)) a = hiz = 0; else raf = window.requestAnimationFrame(ciz);
		}
		$('.ritim-c', k).style.transform = `rotate(${a.toFixed(3)}deg)`;
	};
	const dondur = () => { if (!raf) { an0 = performance.now(); raf = window.requestAnimationFrame(ciz); } };

	/* ekrandaki her şeyi M'ye uydurur, öğeleri değiştirmeden */
	const vurus = () => [...vur()].map((g, i) => `<button data-t2="mtv" data-a2="${i}" aria-pressed="${g === '1'}" aria-label="${_t('{0}. vuruşu vurgula',i + 1)}"><i></i></button>`).join('');
	const hizYaz = () => {
		const k = kok(); if (!k) return;
		k.style.setProperty('--y', agirlik(M.b).toFixed(4)); k.style.setProperty('--p', ARA(M.b).toFixed(4));
		$('[data-bpm]', k).textContent = M.b; $('[data-bpa]', k).textContent = tempoAdi(M.b);
		const r = $('[data-bpmr]', k); if (+r.value !== M.b) r.value = M.b;
	};
	const tazele = () => {
		const k = kok(); if (!k) return;
		hizYaz(); k.classList.toggle('cal', M.on); $('[data-t2=mtg]', k).textContent = M.on ? _t('Durdur') : _t('Başlat');
		$$('[data-t2=mto]', k).forEach((e) => e.setAttribute('aria-selected', e.dataset.a2 === olcu()));
		const v = $$('.ritim-v button', k), g = vur();
		if (v.length !== g.length) htmlYaz($('.ritim-v', k), vurus()); else v.forEach((e, i) => e.setAttribute('aria-pressed', g[i] === '1'));
	};
	const dur = () => {
		window.clearInterval(tm); tm = 0; if (!M.on) return;
		M.on = false; sonV = -1; tazele(); yak(-1);
		if (x.tool() === 'metro') dondur(); else { a = hiz = 0; const e = $('.ritim-c', c); if (e) e.style.removeProperty('transform'); }
	};
	const ayarHiz = (b) => { M.b = tempo(b); hizYaz(); };

	const S = [40, 60, 80, 120, 160, 220];
	V.metro = () => `<div class="ritim-m" data-sabit="metro-${yer()}">
 <div class="seg" role="tablist" aria-label="${_t('Ölçü')}">${Object.keys(OLCU).map((o) => `<button role="tab" data-t2="mto" data-a2="${o}" aria-selected="${o === olcu()}">${o}</button>`).join('')}</div>
 <div class="ritim-s" aria-hidden="true"><div>${[...Array(31)].map((_, i) => `<i class="${i === 15 ? 'orta' : i % 5 ? '' : 'b'}" style="transform:rotate(${i * 3 - 45}deg)"></i>`).join('')}
 <div class="ritim-o">${S.map((b) => `<b style="--b:${agirlik(b).toFixed(4)}">${b}</b>`).join('')}</div><div class="ritim-c"><u></u></div></div></div>
 <div class="ritim-v">${vurus()}</div>
 <div class="ritim-n"><button class="ib" data-t2="mbp" data-a2="-1" aria-label="${_t('Yavaşlat')}">${I('minus')}</button><p><strong data-bpm></strong><span><b data-bpa></b>${_t(', dakikada vuruş')}</span></p><button class="ib" data-t2="mbp" data-a2="1" aria-label="${_t('Hızlandır')}">${I('plus')}</button></div>
 <div class="ritim-h"><svg viewBox="0 0 180 20" preserveAspectRatio="none" aria-hidden="true"><path d="${[...Array(37)].map((_, i) => (i % 4 ? `M${i * 5} 6V14` : '')).join('')}"/><path class="b" d="${[...Array(10)].map((_, i) => `M${i * 20} 2V18`).join('')}"/></svg><i></i><input type="range" min="${EN_AZ}" max="${EN_COK}" value="${M.b}" data-bpmr aria-label="${_t('Hız')}"></div>
 ${bar(['mtt', _t('Dokunarak bul')], ['mtg', _t('Başlat'), 1])}</div>`;
	val.metro = () => M.b;

	A.mtg = async () => {
		if (M.on) return dur();
		ac = x.sesAc(); M.on = true; tazele();
		try {
			if (!ac) throw Error('ses');
			await sesHazir(ac, 'metro');
			if (!M.on || tm) return;
			nx = ac.currentTime + 0.06; bt = vr = 0; l = []; kay = null; sonV = -1; tm = window.setInterval(diz, 25); diz(); dondur();
		} catch { dur(); toast(_t('Ses açılamadı')); }
	};
	A.mbp = (n) => ayarHiz(M.b + +n);
	A.mto = (o) => { M.o = o; vr = 0; tazele(); };
	A.mtv = (i) => { M.v = { ...M.v, [olcu()]: vurguCevir(vur(), +i) }; tazele(); };
	A.mtt = () => {
		const n = performance.now(); if (n - (taps.at(-1) ?? 0) > 2500) { taps = []; tap = 0; }
		taps = [...taps, n].slice(-8); const b = dokunTempo(taps); if (b) ayarHiz(b);
		if (!M.on) { yak(tap++ % vur().length); window.clearTimeout(sonuk); sonuk = window.setTimeout(() => M.on || yak(-1), 160); }
		navigator.vibrate?.(7);
	};

	/* sahnenin neresinden tutulursa tutulsun ağırlık parmakla birlikte iner çıkar; sürüklemeden dokunmak başlatır, durdurur */
	const tut = (e) => {
		if (e.button || !e.isPrimary) return;
		const s = e.currentTarget, w = s.ownerDocument.defaultView, y0 = e.clientY, b0 = agirlik(M.b), r = $('.orta', s).offsetHeight || 1, h = $('[data-bpmr]', kok());
		const oyna = (q) => { if (q.pointerId !== e.pointerId) return; const b = agirliktan(b0 + (y0 - q.clientY) / r); if (b !== M.b) ayarHiz(b); };
		const birak = (q) => {
			if (q.pointerId !== e.pointerId) return;
			w.removeEventListener('pointermove', oyna); w.removeEventListener('pointerup', birak); w.removeEventListener('pointercancel', birak);
			s.classList.remove('tut'); h.blur(); x.N.aracVeri(D);
			if (q.type === 'pointerup' && Math.hypot(q.clientX - e.clientX, q.clientY - y0) < 6 && q.timeStamp - e.timeStamp < 400) void A.mtg();
		};
		/* odak kaydırıcıdayken arka plan yenilemesi paneli çizmez, parmak ekrandayken öğe yerinden oynamaz */
		h.focus({ preventScroll: true }); s.classList.add('tut');
		w.addEventListener('pointermove', oyna); w.addEventListener('pointerup', birak); w.addEventListener('pointercancel', birak);
	};
	after.metro = () => {
		const s = $('.ritim-s', c); if (!s) return;
		if (!s.bagli) { s.bagli = true; s.addEventListener('pointerdown', tut); s.addEventListener('mousedown', (e) => e.preventDefault()); }
		tazele(); if (M.on || a) dondur();
	};
	return { dur, hiz: ayarHiz, tik() { if (M.on && x.tool() !== 'metro') dur(); } };
}
