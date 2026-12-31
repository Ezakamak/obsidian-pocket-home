/*
 * Akort cihazı. Ses telefonda çözülür, kaydedilmez, hiçbir yere gönderilmez.
 * iOS notları: izin dokunuşla istenir; ses bağlamı mikrofon açıldıktan SONRA kurulur, yoksa örnekleme hızı uymayıp ses bozulabilir.
 * Çıkarken mikrofon ve bağlam kapatılır, yoksa telefon arama modunda kalır ve müzik kısık çalar.
 */
import { _t, yer } from './dil.ts';
import { PitchDetector, rootMeanSquare } from './veri/pitch.ts';
import { CALGILAR, Takip, aralik, midi, notaAdi, siklik, yakin } from './veri/akortlar.ts';
import { izYolu } from './veri/ritim.ts';
import { htmlYaz } from './cizim.js';
const IZ = 4500;
export function akort({ x, D, V, A, after, val }) {
	const { c, $, $$, I, paint, calm } = x, doc = c.ownerDocument;
	const K = D.ak = { c: 'baglama', d: {}, la: 440, k: 0, izin: false, ...D.ak };
	let ses = null, aciliyor = false, hata = '', kilit = null, tamam = new Set(), giris = false;
	/* çizim: son ölçümlerin izi, ibrenin yeri, her telin görünen genliği */
	let iz = [], son = null, hedef = 0, ib = 0, raf = 0, an0 = 0, tit = { i: -1, g: 0, t: 0 }, cek = [], g = [], sahne = '';
	const calgi = () => CALGILAR.find((q) => q.id === K.c) ?? CALGILAR[0], duzen = () => { const q = calgi(); return q.duzen[K.d[q.id] ?? 0] ?? q.duzen[0]; };
	/* yazılan ad değişmez, kaydırma yalnız çalınan sesi değiştirir: saz sese göre pes ya da tiz çekilir */
	const teller = () => (duzen()?.tel ?? []).map((t) => midi(t)), hedefler = () => teller().map((n) => n + K.k), secili = () => (kilit === null ? null : hedefler()[kilit] ?? null);
	const NEDEN = { NotAllowedError: _t('Mikrofon izni yok. Telefonun ayarlarından Obsidian için mikrofonu aç, sonra yeniden dene.'), NotFoundError: _t('Mikrofon bulunamadı.'), NotReadableError: _t('Mikrofonu başka bir uygulama kullanıyor.') };

	const kapat = () => {
		const s = ses; ses = null; aciliyor = false;
		if (!s) return;
		window.clearInterval(s.z); s.ac.onstatechange = null;
		s.akis.getTracks().forEach((t) => { t.onended = null; t.stop(); });
		try { s.kaynak.disconnect(); } catch { /* zaten kopmuş */ }
		s.ac.close().catch(() => {});
		s.kilit?.release?.().catch(() => {});
	};
	const dur = (n = '') => { if (!ses && !aciliyor && !n) return; kapat(); hata = n; if (acik()) paint(); };
	const acik = () => x.tool() === 'akort';
	const ac = async () => {
		if (ses || aciliyor) return;
		hata = '';
		if (!navigator.mediaDevices?.getUserMedia) { hata = _t('Bu cihazda mikrofona ulaşılamıyor.'); return paint(); }
		aciliyor = true; paint();
		let akis;
		try {
			/* konuşma için yapılan işlemler telin sesini keser, kapatılır */
			akis = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
		} catch (e) {
			K.izin = false; aciliyor = false; hata = NEDEN[e?.name] ?? _t('Mikrofon açılamadı.'); x.N.aracVeri(D);
			return acik() && paint();
		}
		const birak = () => akis.getTracks().forEach((t) => t.stop());
		if (!aciliyor || !acik()) { aciliyor = false; return birak(); }
		try {
			const k = new (window.AudioContext || window.webkitAudioContext)();
			if (k.state !== 'running') await Promise.race([k.resume(), new Promise((q) => window.setTimeout(q, 1500))]);
			if (!acik() || !aciliyor) { aciliyor = false; birak(); k.close(); return; }
			const kaynak = k.createMediaStreamSource(akis), suz = k.createBiquadFilter(), olc = k.createAnalyser(), sus = k.createGain();
			suz.type = 'highpass'; olc.fftSize = 4096; olc.smoothingTimeConstant = 0; sus.gain.value = 0;
			/* bağlı olmayan ölçeri bazı iOS sürümleri işletmez; sessiz bir çıkışa bağlanır */
			kaynak.connect(suz).connect(olc).connect(sus).connect(k.destination);
			ses = { akis, ac: k, kaynak, suz, olc, veri: new Float32Array(4096), bul: new PitchDetector(4096, k.sampleRate), takip: new Takip(), gurultu: .0015, z: 0 };
			akis.getTracks().forEach((t) => { t.onended = () => dur(_t('Mikrofon kapandı.')); });
			k.onstatechange = () => { if (ses?.ac === k && k.state !== 'running') dur(_t('Ses kesildi, yeniden başlat.')); };
			if (k.state !== 'running') { kapat(); hata = _t('Başlatmak için bir kez daha dokun.'); return paint(); }
			ayarla(); ses.z = window.setInterval(oku, 45);
			navigator.wakeLock?.request('screen').then((w) => { if (ses) ses.kilit = w; else w.release(); }, () => {});
			aciliyor = false; K.izin = true; iz = []; son = null; x.N.aracVeri(D); paint();
		} catch (e) { console.error('akort', e); aciliyor = false; if (ses) kapat(); else birak(); hata = _t('Mikrofon açılamadı.'); paint(); }
	};
	const ayarla = () => { if (!ses) return; ses.ara = aralik(hedefler(), K.la, secili()); ses.suz.frequency.value = Math.max(20, ses.ara.minFrequency * .8); ses.takip.sifirla(); };

	const adYaz = (e, n, f) => {
		const a = notaAdi(n - (duzen() ? K.k : 0), calgi().harf), b = notaAdi(n, true);
		htmlYaz($('.ak-ad', e), `${a.ad}<sub>${a.oktav}</sub>`);
		htmlYaz($('.ak-hz', e), `<b>${b.ad}${b.oktav}</b><span>${f.toLocaleString(yer(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })} Hz</span>`);
	};
	/* ses yokken ibre çekilir, son duyulan nota soluk kalır */
	const goster = (n, s, f, tam) => {
		const e = $('.ak', c); if (!e) return;
		const bos = n === null, d = Math.abs(s ?? 99);
		e.dataset.h = bos ? '' : tam || d <= 4 ? 'tam' : d <= 15 ? 'yakin' : 'uzak';
		if (bos) $('.ak-soz', e).textContent = _t('Bir tel çal');
		else {
			son = [n, s, f, tam]; hedef = Math.max(-50, Math.min(50, s)); adYaz(e, n, f);
			$('.ak-soz', e).textContent = d <= 4 ? (tamam.size > 1 && tamam.size === hedefler().length ? _t('Tamam, bütün teller akortlu') : _t('Tamam')) : `${_t('{0} sent',Math.round(d))} ${s < 0 ? _t('pes') : _t('tiz')}${duzen() ? (s < 0 ? _t(', teli ger') : _t(', gevşet')) : ''}`;
		}
		const h = hedefler();
		$$('[data-t2=aktel]', e).forEach((b, i) => { b.classList.toggle('su', !bos && h[i] === n); b.classList.toggle('ta', tamam.has(i)); });
	};
	/* tel iki ucundan tutulu salınır: orta kısmı en çok, uçları hiç oynamaz; arkasındaki açık alan gözün gördüğü bulanıklıktır */
	const telCiz = (e, a, t, i) => {
		const w = a * 15, x1 = Math.cos(t * 58 + i), x2 = 0.3 * Math.cos(t * 103 + i * 2); let d = '', u = '', v = '';
		for (let k = 0; k <= 24; k++) { const q = Math.sin(Math.PI * k / 24), r = Math.sin(2 * Math.PI * k / 24), X = (k / 24 * 100).toFixed(1), o = `${k ? 'L' : 'M'}${X} `; d += o + (22 + w * (q * x1 + r * x2)).toFixed(2); u += o + (22 - w * q).toFixed(2); v = `L${X} ${(22 + w * q).toFixed(2)}${v}`; }
		e.lastChild.setAttribute('d', a ? d : 'M0 22H100'); e.firstChild.setAttribute('d', a ? u + v + 'z' : '');
	};
	const ciz = (an) => {
		raf = 0; const e = $('.ak', c); if (!e || !acik()) return;
		const dt = Math.min(0.05, Math.max(0, (an - an0) / 1e3)), t = performance.now(), yum = (s) => 1 - Math.exp(-dt / s); let canli = !!ses; an0 = an;
		ib += (hedef - ib) * (calm.matches ? 1 : yum(0.07)); $('.ak-ibre', e).style.transform = `translateX(${ib.toFixed(2)}%)`;
		while (iz.length && t - iz[0].t > IZ) iz.shift();
		$('.ak-son', e).setAttribute('d', izYolu(iz, t, IZ)); if (iz.length) canli = true;
		if (!calm.matches) $$('.ak-tel', e).forEach((q, i) => {
			const c0 = t - (cek[i] ?? -1e9), h = Math.max(ses && tit.i === i && t - tit.t < 300 ? tit.g : 0, c0 > 0 && c0 < 1600 ? 0.6 * Math.exp(-c0 / 300) : 0), o = g[i] ?? 0;
			g[i] = o + (h - o) * yum(h > o ? 0.025 : 0.14); if (g[i] < 0.012 && h < 0.012) g[i] = 0;
			if (g[i] || o) telCiz(q, g[i], t / 1e3, i);
			if (g[i] || c0 < 0) canli = true;
		});
		if (canli) raf = window.requestAnimationFrame(ciz);
	};
	const dondur = () => { if (!raf) { an0 = performance.now(); raf = window.requestAnimationFrame(ciz); } };
	const oku = () => {
		const s = ses; if (!s) return;
		s.olc.getFloatTimeDomainData(s.veri);
		const t = performance.now(), guc = rootMeanSquare(s.veri), e = $('.ak', c);
		if (!e) return;
		e.style.setProperty('--sv', Math.min(1, Math.sqrt(guc) * 3.2).toFixed(2));
		/* gürültü tabanı yavaş öğrenilir; sessiz odada zayıf tel de duyulur */
		s.gurultu += (Math.min(guc, .02) - s.gurultu) * (guc < s.gurultu ? .08 : .002);
		const r = guc > Math.max(.0008, s.gurultu * 1.5) ? s.bul.detect(s.veri, s.ara) : null;
		if (r && r.clarity > (s.takip.son && t - s.takip.son < 300 ? .86 : .92)) {
			const f = s.takip.ekle(r.frequency, t), k = secili(), y = yakin(f, k !== null ? [k] : hedefler(), K.la), tam = s.takip.tam(y.sent, t);
			if (tam) { const i = kilit ?? hedefler().indexOf(y.n); if (i >= 0 && !tamam.has(i)) { tamam.add(i); navigator.vibrate?.(12); } }
			if (Math.abs(y.sent) < 60) iz.push({ t, s: y.sent, n: y.n });
			/* genlik desibelle: kulak da böyle duyar, sönen tel ekranda da düzgün yavaşlar */
			tit = { i: Math.max(0, hedefler().indexOf(y.n)), g: Math.max(0.12, Math.min(1, 20 * Math.log10(guc / Math.max(.0008, s.gurultu)) / 40)), t };
			goster(y.n, y.sent, f, tam); s.bos = false;
		} else if (!s.bos && t - s.takip.son > 1400) { s.bos = true; goster(null, null, 0, false); bekle(); }
	};
	const bekle = () => { const e = $('.ak', c), n = secili(); if (!e || n === null) return; e.dataset.h = ''; adYaz(e, n, siklik(n, K.la)); $('.ak-soz', e).textContent = _t('Bu teli çal'); };

	const olcek = [...Array(21)].map((_, i) => (i === 10 ? '' : `<path d="M${i * 5} ${i % 5 ? '9V21' : '5V25'}"${i % 5 ? '' : ' class="b"'}/>`)).join('') + '<path d="M50 1V29" class="orta"/>';
	/* pes tel kalın, tiz tel ince */
	const tel = (n) => `<svg class="ak-tel" viewBox="0 0 100 44" preserveAspectRatio="none" style="--k:${Math.max(1, Math.min(3.4, 3.4 - (n - 30) * 0.055)).toFixed(2)}px" aria-hidden="true"><path/><path d="M0 22H100"/></svg>`;
	const adim = (t, ad, d, alt) => `<div class="rw"><span>${ad}${alt ? `<small>${alt}</small>` : ''}</span><button class="ib" data-t2="${t}" data-a2="-1" aria-label="${_t('{0} azalt',ad)}">${I('minus')}</button><b class="ak-say">${d}</b><button class="ib" data-t2="${t}" data-a2="1" aria-label="${_t('{0} artır',ad)}">${I('plus')}</button></div>`;
	V.akort = () => {
		const q = calgi(), d = duzen(), T = teller();
		return `<div class="ak ${ses ? 'din' : ''} ${d ? '' : 'ak-tek'}" data-h="" style="--n:${T.length || 2}">
 <div class="ch ak-c" data-kay="akc">${CALGILAR.map((g) => `<button data-t2="akc" data-a2="${g.id}" aria-pressed="${g.id === q.id}">${_t(g.ad)}</button>`).join('')}</div>
 <div class="ak-k"><div class="ak-n"><strong class="ak-ad" aria-live="polite">–</strong><p class="ak-hz"></p>
 <div class="ak-m"><button data-t2="akm" class="${ses ? 'on' : ''}" aria-label="${ses ? _t('Mikrofonu kapat') : _t('Mikrofonu aç')}">${I(ses ? 'durdur' : 'mik')}</button></div></div>
 <p class="ak-soz">${hata || (ses ? _t('Bir tel çal') : aciliyor ? _t('Mikrofon açılıyor') : _t('Mikrofonu aç, bir tel çal'))}</p>
 <div class="ak-o" aria-hidden="true"><svg class="ak-ol" viewBox="0 0 100 30" preserveAspectRatio="none">${olcek}</svg><div class="ak-ibre"></div>
 <svg class="ak-iz" viewBox="0 0 100 100" preserveAspectRatio="none"><linearGradient id="ak-izr" gradientUnits="userSpaceOnUse" x1="0" x2="100" y1="0" y2="0"><stop offset=".455" stop-color="#fff"/><stop offset=".455" stop-color="#4be37a"/><stop offset=".545" stop-color="#4be37a"/><stop offset=".545" stop-color="#fff"/></linearGradient><path class="ak-ort" d="M50 0V100"/><path class="ak-son" stroke="url(#ak-izr)"/></svg><small>${_t('pes')}</small><small>${_t('tiz')}</small></div></div>
 ${d ? `<div class="ak-t">${T.map((n, i) => { const a = notaAdi(n, q.harf); return `<button data-t2="aktel" data-a2="${i}" aria-pressed="${kilit === i}" class="${tamam.has(i) ? 'ta' : ''}" aria-label="${_t('{0} {1} teline kilitle',a.ad,a.oktav)}"><span><b>${a.ad}</b><small>${d.bam?.includes(d.tel[i]) ? _t('bam') : a.oktav}</small></span>${tel(n)}${I('ok')}</button>`; }).join('')}</div>` : `<div class="ak-t"><div>${tel(50)}</div></div>`}
 ${q.duzen.length > 1 ? `<h3>${_t('Düzen')}</h3><div class="ch">${q.duzen.map((g, i) => `<button data-t2="akd" data-a2="${i}" aria-pressed="${g === d}">${_t(g.ad)}</button>`).join('')}</div>` : ''}
 ${d ? adim('akk', _t('Kaydır'), K.k ? (K.k > 0 ? '+' : '−') + Math.abs(K.k) : '0', K.k ? `${_t('Yarım ses, {0}',K.k > 0 ? _t('tiz') : _t('pes'))}` : _t('Yarım ses, sesine göre çek')) : ''}
 ${adim('akl', _t('La'), K.la, 'Hz')}
 <p class="sub" style="font-size:13px;margin-top:12px">${_t('{0}Ses telefondan çıkmaz.',d ? _t('Bir tele dokununca yalnız o tel dinlenir. ') : '')}</p></div>`;
	};
	const yenile = () => { ayarla(); tit.i = -1; son = null; paint(); };
	A.akm = () => (ses || aciliyor ? dur() || paint() : ac());
	A.akc = (k) => { K.c = k; kilit = null; tamam.clear(); iz = []; yenile(); };
	A.akd = (i) => { K.d[K.c] = +i; kilit = null; tamam.clear(); iz = []; yenile(); };
	A.aktel = (i) => { kilit = kilit === +i ? null : +i; if (kilit !== null) tamam.delete(kilit); cek[i] = performance.now(); yenile(); if (!ses && !aciliyor) ac(); };
	A.akk = (n) => { K.k = Math.max(-7, Math.min(7, K.k + +n)); tamam.clear(); yenile(); };
	A.akl = (n) => { K.la = Math.max(415, Math.min(466, K.la + +n)); tamam.clear(); yenile(); };
	after.akort = () => {
		const e = $('.ak-c [aria-pressed=true]', c), k = e?.parentNode, yeni = K.c + (K.d[K.c] ?? 0);
		/* açılınca ve düzen değişince teller sırayla bir kez titrer; arka plan yenilemesinde bir şey oynamaz */
		if (sahne !== yeni) { if (e) k.scrollLeft = e.offsetLeft - k.offsetLeft - (k.clientWidth - e.offsetWidth) / 2; sahne = yeni; g = []; cek = hedefler().map((_, i) => performance.now() + 120 + i * 65); }
		if (ses && son && kilit === null) { if (performance.now() - ses.takip.son < 1400) goster(...son); else adYaz($('.ak', c), son[0], son[2]); } else if (ses) bekle();
		/* daha önce izin verildiyse açılınca dinlemeye başlar */
		if (!giris) { giris = true; if (K.izin) ac(); }
		dondur();
	};
	val.akort = () => _t(calgi().ad);
	const gizle = () => { if (doc.hidden) dur(_t('Durduruldu.')); };
	doc.addEventListener('visibilitychange', gizle);
	return { leave() { kapat(); giris = false; kilit = null; hata = ''; tamam.clear(); iz = []; son = null; sahne = ''; hedef = ib = 0; window.cancelAnimationFrame(raf); raf = 0; }, kapat() { kapat(); doc.removeEventListener('visibilitychange', gizle); } };
}
