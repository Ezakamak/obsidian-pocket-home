/*
 * Sesler. Hepsi gerçek kayıttır (src/ses, CC0, kaynaklar NOTICE.md'de); kodda ses üretilmez, sentez çıtırtı gibi duyuluyor.
 */
import kayit from 'sesler';
const bag = new WeakMap();
const kutu = (ac) => { if (!bag.has(ac)) bag.set(ac, {}); return bag.get(ac); };
/* mp3 çözücü başa sessizlik ekler; vuruşun gerçek başı bulunur ki ses gecikmesin */
const bas = (b) => { const d = b.getChannelData(0); let t = 0; for (const v of d) if (Math.abs(v) > t) t = Math.abs(v); const i = d.findIndex((v) => Math.abs(v) > t * 0.05); return Math.max(0, i / b.sampleRate - 0.002); };
const coz = (ac, ad) => { const k = kutu(ac); return k[ad]?.is ?? (k[ad] = { is: (async () => { const b = await ac.decodeAudioData(Uint8Array.from(atob(kayit[ad]), (c) => c.charCodeAt(0)).buffer); k[ad].b = b; k[ad].t = bas(b); })() }).is; };
export const ADLAR = Object.keys(kayit);
/** Kayıtları önceden çözer; ön eki uyan hepsi. */
export const sesHazir = (ac, ...on) => (ac ? Promise.all(ADLAR.filter((a) => on.some((o) => a.startsWith(o))).map((a) => coz(ac, a))) : Promise.resolve());
/** ne: ac saatiyle çalma anı, 0 ise hemen. yavas: çalma hızının saniyede sönme katsayısı. Kayıt henüz çözülmediyse en çok bekle ms beklenir, daha geç kalan ses çalınmaz. Dönen işlev sesi verilen anda yumuşakça keser. */
export function sesCal(ac, ad, { g = 1, hiz = 1, ne = 0, bekle = 400, yavas = 0 } = {}) {
	if (!ac) return () => {};
	let s, k, bitis = -1;
	const kes = () => { k.gain.setTargetAtTime(0, bitis, 0.03); s.stop(bitis + 0.25); };
	const cal = () => {
		const q = kutu(ac)[ad], t = ne || ac.currentTime; if (bitis >= 0 && bitis <= t) return;
		s = ac.createBufferSource(); k = ac.createGain(); s.buffer = q.b; s.playbackRate.value = hiz; k.gain.value = g;
		if (yavas) { s.playbackRate.setValueAtTime(hiz, t); s.playbackRate.exponentialRampToValueAtTime(hiz * Math.exp(-yavas * 2), t + 2); }
		s.connect(k).connect(ac.destination); s.start(ne, q.t); if (bitis >= 0) kes();
	};
	if (kutu(ac)[ad]?.b) cal();
	else { const t = performance.now(); coz(ac, ad).then(() => { if (performance.now() - t < bekle) cal(); }, (e) => console.error('Pocket Home sesi', ad, e)); }
	return (an = ac.currentTime) => { if (bitis >= 0) return; bitis = an; if (s) kes(); };
}
/** Para havada: fırlatma tıkı ile tını ve dönüşün rüzgârı. w: açısal hız (rad/sn); rüzgâr kaydı 33,5 rad/sn'de her yarım tura bir savrulma gelecek biçimde dizildi. */
export function paraHavada(ac, w = 33.5, yavas = 0) {
	const h = w / 33.5, l = [sesCal(ac, 'para_at', { g: 0.7, hiz: 0.6 + 0.4 * h }), sesCal(ac, 'para_hava', { g: 1, hiz: h, yavas })];
	return (an) => l.forEach((f) => f(an));
}
/** Aynı kayıt art arda gelmesin: ön eki uyanlardan bir öncekinden farklı olanı seçer. */
const son = {};
export const sesSec = (on) => { const l = ADLAR.filter((a) => a.startsWith(on) && a !== son[on]); return son[on] = l[Math.floor(Math.random() * l.length)] ?? son[on]; };
