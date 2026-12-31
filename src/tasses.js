/*
 * Satranç taşının tahtaya konma sesi. Kayıt değil, hesap: kısa bir temas gürültüsü ile
 * tahtanın birkaç titreşim kipi. Her seferinde perde ve şiddet biraz değişir, makine gibi durmaz.
 */
const KIP = [[168, 0.9, 0.040], [392, 0.75, 0.030], [861, 0.5, 0.019], [1490, 0.34, 0.012], [2620, 0.2, 0.007]];
const vurus = (d, sr, bas, guc, perde, sert) => {
	const n = Math.min(d.length - bas, Math.floor(sr * 0.26));
	let g = 0;
	for (let i = 0; i < n; i++) {
		const t = i / sr;
		let v = 0;
		for (const [f, a, s] of KIP) v += a * Math.sin(2 * Math.PI * f * perde * t) * Math.exp(-t / s) * (f > 1000 ? sert : 1);
		g += ((Math.random() * 2 - 1) - g) * 0.45;
		v += g * 1.5 * sert * Math.exp(-t / 0.0024);
		d[bas + i] += v * guc * Math.min(1, t / 0.0004);
	}
};
const uret = (ac, tur) => {
	const sr = ac.sampleRate, b = ac.createBuffer(1, Math.floor(sr * 0.42), sr), d = b.getChannelData(0), s = (ms) => Math.floor(sr * ms / 1000), p = 0.95 + Math.random() * 0.1;
	if (tur === 'al') { vurus(d, sr, 0, 0.55, 1.9 * p, 1.7); vurus(d, sr, s(62), 0.95, p * 0.96, 1.25); vurus(d, sr, s(92), 0.16, p, 0.8); }
	else { vurus(d, sr, 0, 0.85, p, 1); vurus(d, sr, s(26), 0.17, p * 1.05, 0.7); }
	let m = 0;
	for (const x of d) m = Math.max(m, Math.abs(x));
	for (let i = 0; i < d.length; i++) d[i] = d[i] / m * 0.8;
	return b;
};
/** tur: 'oy' (hamle), 'al' (taş alma), 'son' (oyun bitti). gec: saniye. */
export const tasSesi = (ac, tur, gec = 0) => {
	if (!ac) return;
	const t = ac.currentTime + gec;
	if (tur === 'son') {
		for (const [f, g] of [[523.25, 0], [659.25, 0.09], [783.99, 0.18]]) {
			const o = ac.createOscillator(), k = ac.createGain();
			o.frequency.value = f; k.gain.setValueAtTime(0.0001, t + g); k.gain.exponentialRampToValueAtTime(0.14, t + g + 0.015); k.gain.exponentialRampToValueAtTime(0.0001, t + g + 0.9);
			o.connect(k).connect(ac.destination); o.start(t + g); o.stop(t + g + 0.95);
		}
		return;
	}
	const k = ac.createBufferSource(), v = ac.createGain();
	k.buffer = uret(ac, tur); v.gain.value = 0.62 + Math.random() * 0.12;
	k.connect(v).connect(ac.destination); k.start(t);
};
