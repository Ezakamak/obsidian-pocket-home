/*
 * Akort cihazı. Ses telefonda çözülür, kaydedilmez, hiçbir yere gönderilmez.
 * iOS notları: izin dokunuşla istenir; ses bağlamı mikrofon açıldıktan SONRA kurulur, yoksa örnekleme hızı uymayıp ses bozulabilir.
 * Çıkarken mikrofon ve bağlam kapatılır, yoksa telefon arama modunda kalır ve müzik kısık çalar.
 */
import { _t, yer } from './dil.ts';
import { PitchDetector, rootMeanSquare } from './veri/pitch.ts';
import { CALGILAR, Takip, aralik, midi, notaAdi, siklik, yakin } from './veri/akortlar.ts';
export function akort({ x, D, V, A, after, val }) {
	const { S, c, $, $$, I, paint, toast } = x;
	const K = D.ak ??= { c: 'baglama', d: {}, la: 440, k: 0, izin: false };
	let ses = null, aciliyor = false, hata = '', kilit = null, tamam = new Set(), giris = false;
	const calgi = () => CALGILAR.find((q) => q.id === K.c) ?? CALGILAR[0], duzen = () => { const q = calgi(); return q.duzen[K.d[q.id] ?? 0] ?? q.duzen[0]; };
	/* yazılan ad değişmez, kaydırma yalnız çalınan sesi değiştirir: saz sese göre pes ya da tiz çekilir */
	const teller = () => (duzen()?.tel ?? []).map((t) => midi(t)), hedefler = () => teller().map((n) => n + K.k), secili = () => (kilit === null ? null : hedefler()[kilit] ?? null);
	const NEDEN = { NotAllowedError: _t('Mikrofon izni yok. Telefonun ayarlarından Obsidian için mikrofonu aç, sonra yeniden dene.'), NotFoundError: _t('Mikrofon bulunamadı.'), NotReadableError: _t('Mikrofonu başka bir uygulama kullanıyor.') };

	const kapat = () => {
		const s = ses; ses = null; aciliyor = false;
		if (!s) return;
		clearInterval(s.z); s.ac.onstatechange = null;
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
			if (k.state !== 'running') await Promise.race([k.resume(), new Promise((q) => setTimeout(q, 1500))]);
			if (!acik() || !aciliyor) { aciliyor = false; birak(); k.close(); return; }
			const kaynak = k.createMediaStreamSource(akis), suz = k.createBiquadFilter(), olc = k.createAnalyser(), sus = k.createGain();
			suz.type = 'highpass'; olc.fftSize = 4096; olc.smoothingTimeConstant = 0; sus.gain.value = 0;
			/* bağlı olmayan ölçeri bazı iOS sürümleri işletmez; sessiz bir çıkışa bağlanır */
			kaynak.connect(suz).connect(olc).connect(sus).connect(k.destination);
			ses = { akis, ac: k, kaynak, suz, olc, veri: new Float32Array(4096), bul: new PitchDetector(4096, k.sampleRate), takip: new Takip(), gurultu: .0015, z: 0 };
			akis.getTracks().forEach((t) => { t.onended = () => dur(_t('Mikrofon kapandı.')); });
			k.onstatechange = () => { if (ses?.ac === k && k.state !== 'running') dur(_t('Ses kesildi, yeniden başlat.')); };
			if (k.state !== 'running') { kapat(); hata = _t('Başlatmak için bir kez daha dokun.'); return paint(); }
			ayarla(); ses.z = setInterval(oku, 45);
			navigator.wakeLock?.request('screen').then((w) => { if (ses) ses.kilit = w; else w.release(); }, () => {});
			aciliyor = false; K.izin = true; x.N.aracVeri(D); paint();
		} catch (e) { console.error('akort', e); aciliyor = false; if (ses) kapat(); else birak(); hata = _t('Mikrofon açılamadı.'); paint(); }
	};
	const ayarla = () => { if (!ses) return; ses.ara = aralik(hedefler(), K.la, secili()); ses.suz.frequency.value = Math.max(20, ses.ara.minFrequency * .8); ses.takip.sifirla(); };

	/* ibre: -50..50 sent, yayın 100 derecesi */
	const goster = (n, s, f, tam) => {
		const e = $('.ak', c); if (!e) return;
		const q = Math.max(-50, Math.min(50, s ?? 0)), bos = n === null, d = Math.abs(s ?? 99);
		$('.ak-ibre', e).style.transform = `rotate(${q}deg)`;
		e.dataset.h = bos ? '' : tam || d <= 4 ? 'tam' : d <= 15 ? 'yakin' : 'uzak';
		if (bos) { $('.ak-ad', e).innerHTML = '–'; $('.ak-hz', e).textContent = ''; $('.ak-soz', e).textContent = _t('Bir tel çal'); }
		else {
			const a = notaAdi(n - (duzen() ? K.k : 0), calgi().harf), b = notaAdi(n, true);
			$('.ak-ad', e).innerHTML = `${a.ad}<sub>${a.oktav}</sub>`;
			$('.ak-hz', e).textContent = `${b.ad}${b.oktav} · ${f.toLocaleString(yer(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })} Hz`;
			$('.ak-soz', e).textContent = d <= 4 ? _t('Tamam') : `${_t('{0} sent',Math.round(d))} ${s < 0 ? _t('pes') : _t('tiz')}${duzen() ? (s < 0 ? _t(', teli ger') : _t(', gevşet')) : ''}`;
		}
		const h = hedefler();
		$$('[data-t2=aktel]', e).forEach((b, i) => { b.classList.toggle('su', !bos && h[i] === n); b.classList.toggle('ta', tamam.has(i)); });
	};
	const oku = () => {
		const s = ses; if (!s) return;
		s.olc.getFloatTimeDomainData(s.veri);
		const t = performance.now(), g = rootMeanSquare(s.veri), e = $('.ak', c);
		if (!e) return;
		e.style.setProperty('--sv', Math.min(1, Math.sqrt(g) * 3.2).toFixed(2));
		/* gürültü tabanı yavaş öğrenilir; sessiz odada zayıf tel de duyulur */
		s.gurultu += (Math.min(g, .02) - s.gurultu) * (g < s.gurultu ? .08 : .002);
		const r = g > Math.max(.0008, s.gurultu * 1.5) ? s.bul.detect(s.veri, s.ara) : null;
		if (r && r.clarity > (s.takip.son && t - s.takip.son < 300 ? .86 : .92)) {
			const f = s.takip.ekle(r.frequency, t), k = secili(), y = yakin(f, k !== null ? [k] : hedefler(), K.la), tam = s.takip.tam(y.sent, t);
			if (tam) { const i = kilit ?? hedefler().indexOf(y.n); if (i >= 0) tamam.add(i); }
			goster(y.n, y.sent, f, tam); s.bos = false;
		} else if (!s.bos && t - s.takip.son > 1400) { s.bos = true; goster(secili(), null, 0, false); if (secili() !== null) { bekle(); } }
	};
	const bekle = () => { const e = $('.ak', c), n = secili(); if (!e || n === null) return; const a = notaAdi(n - K.k, calgi().harf), b = notaAdi(n, true); e.dataset.h = ''; $('.ak-ad', e).innerHTML = `${a.ad}<sub>${a.oktav}</sub>`; $('.ak-hz', e).textContent = `${b.ad}${b.oktav} · ${siklik(n, K.la).toLocaleString(yer(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })} Hz`; $('.ak-soz', e).textContent = _t('Bu teli çal'); };

	const cizgi = [...Array(21)].map((_, i) => { const s = i * 5 - 50, b = s % 25 === 0; return `<path d="M160 ${b ? 16 : 20}V${b ? 36 : 30}" transform="rotate(${s} 160 172)" ${s === 0 ? 'class="orta"' : b ? 'class="b"' : ''}/>`; }).join('');
	const adim = (t, ad, d, alt) => `<div class="rw"><span>${ad}${alt ? `<small>${alt}</small>` : ''}</span><button class="ib" data-t2="${t}" data-a2="-1" aria-label="${_t('{0} azalt',ad)}">${I('minus')}</button><b class="ak-say">${d}</b><button class="ib" data-t2="${t}" data-a2="1" aria-label="${_t('{0} artır',ad)}">${I('plus')}</button></div>`;
	V.akort = () => {
		const q = calgi(), d = duzen(), T = teller();
		return `<div class="ak ${ses ? 'din' : ''}" data-h="">
 <div class="ch ak-c">${CALGILAR.map((g) => `<button data-t2="akc" data-a2="${g.id}" aria-pressed="${g.id === q.id}">${_t(g.ad)}</button>`).join('')}</div>
 <div class="ak-k"><svg viewBox="0 0 320 178" aria-hidden="true"><path class="yay" d="M52.700 82A140 140 0 01267.300 82"/>${cizgi}<g class="ak-ibre"><path d="M160 40V78"/><circle cx="160" cy="40" r="5"/></g></svg>
 <div class="ak-n" aria-live="polite"><strong class="ak-ad">–</strong><span class="ak-hz"></span></div></div>
 <p class="ak-soz">${hata || (ses ? _t('Bir tel çal') : aciliyor ? _t('Mikrofon açılıyor') : _t('Mikrofonu aç, bir tel çal'))}</p>
 ${d ? `<div class="ak-t" style="--n:${T.length}">${T.map((n, i) => { const a = notaAdi(n, q.harf); return `<button data-t2="aktel" data-a2="${i}" aria-pressed="${kilit === i}" class="${tamam.has(i) ? 'ta' : ''}" aria-label="${_t('{0} {1} teline kilitle',a.ad,a.oktav)}"><b>${a.ad}</b><small>${d.bam?.includes(d.tel[i]) ? 'bam' : a.oktav}</small></button>`; }).join('')}</div>` : ''}
 <div class="ak-m"><button data-t2="akm" class="${ses ? 'on' : ''}" aria-label="${ses ? _t('Mikrofonu kapat') : _t('Mikrofonu aç')}">${I(ses ? 'durdur' : 'mik')}</button></div>
 ${q.duzen.length > 1 ? `<h3>${_t('Düzen')}</h3><div class="ch">${q.duzen.map((g, i) => `<button data-t2="akd" data-a2="${i}" aria-pressed="${g === d}">${_t(g.ad)}</button>`).join('')}</div>` : ''}
 ${d ? adim('akk', _t('Kaydır'), K.k ? (K.k > 0 ? '+' : '−') + Math.abs(K.k) : '0', K.k ? `${_t('Yarım ses, {0}',K.k > 0 ? _t('tiz') : _t('pes'))}` : _t('Yarım ses, sesine göre çek')) : ''}
 ${adim('akl', _t('La'), K.la, 'Hz')}
 <p class="sub" style="font-size:13px;margin-top:12px">${_t('{0}Ses telefondan çıkmaz.',d ? _t('Bir tele dokununca yalnız o tel dinlenir. ') : '')}</p></div>`;
	};
	const yenile = () => { ayarla(); paint(); };
	A.akm = () => (ses || aciliyor ? dur() || paint() : ac());
	A.akc = (k) => { K.c = k; kilit = null; tamam.clear(); yenile(); };
	A.akd = (i) => { K.d[K.c] = +i; kilit = null; tamam.clear(); yenile(); };
	A.aktel = (i) => { kilit = kilit === +i ? null : +i; if (kilit !== null) tamam.delete(kilit); yenile(); if (!ses && !aciliyor) ac(); };
	A.akk = (n) => { K.k = Math.max(-7, Math.min(7, K.k + +n)); tamam.clear(); yenile(); };
	A.akl = (n) => { K.la = Math.max(415, Math.min(466, K.la + +n)); tamam.clear(); yenile(); };
	after.akort = () => {
		const e = $('.ak-c [aria-pressed=true]', c), k = e?.parentNode;
		if (e) k.scrollLeft = e.offsetLeft - k.offsetLeft - (k.clientWidth - e.offsetWidth) / 2;
		if (kilit !== null && ses) bekle();
		/* daha önce izin verildiyse açılınca dinlemeye başlar */
		if (!giris) { giris = true; if (K.izin) ac(); }
	};
	val.akort = () => _t(calgi().ad);
	const gizle = () => { if (document.hidden) dur(_t('Durduruldu.')); };
	document.addEventListener('visibilitychange', gizle);
	return { leave() { kapat(); giris = false; kilit = null; hata = ''; tamam.clear(); }, kapat() { kapat(); document.removeEventListener('visibilitychange', gizle); } };
}
