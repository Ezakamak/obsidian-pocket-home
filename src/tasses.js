/*
 * Satranç sesleri: Lichess'in açık kaynak SFX takımı (Enigmahack, AGPL-3.0-or-later).
 * Lichess'in varsayılan ("standard") sesleri özgür değildir, buraya konmaz.
 */
import varlik from 'satranc-varlik';
const AD = { oy: 'hamle', al: 'alma', sah: 'sah', kazandi: 'kazandi', kaybetti: 'kaybetti', berabere: 'berabere' };
let bag = null, tampon = {};
const yukle = (ac, tur) => tampon[tur] ??= (() => {
	const t = atob(varlik[`ses_${AD[tur]}.mp3`][1]), u = new Uint8Array(t.length);
	for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i);
	return ac.decodeAudioData(u.buffer);
})();
/** Sesleri önceden çözer; ilk hamle gecikmesin. */
export const sesHazirla = (ac) => {
	if (!ac) return;
	if (bag !== ac) { bag = ac; tampon = {}; }
	for (const k in AD) yukle(ac, k).catch(() => {});
};
/** tur: AD anahtarı. gec: saniye. */
export const tasSesi = (ac, tur, gec = 0) => {
	if (!ac) return;
	sesHazirla(ac);
	const t = ac.currentTime + gec;
	yukle(ac, tur).then((b) => { const k = ac.createBufferSource(); k.buffer = b; k.connect(ac.destination); k.start(Math.max(t, ac.currentTime)); }, (e) => console.error('Satranç sesi', e));
};
