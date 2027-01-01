/*
 * Satranç sesleri: ChessX programının kendi sesleri (GPL-2.0-or-later). Kullanıcı kulağıyla seçti; önceki Lichess SFX takımını sentetik buldu.
 * Lichess'in varsayılan ("standard") sesleri özgür değildir, buraya konmaz.
 */
import varlik from 'satranc-varlik';
/* tur -> birlikte çalan vuruşlar: [kayıt, gecikme]. Her türün tek kaydı vardır: kayıtlar sırayla değişirse beyaza hep biri, siyaha hep öteki denk gelir. */
const TUR = { oy: [['hamle', 0]], al: [['alma', 0]], rok: [['hamle', 0], ['tok', 0.11]], sah: [['sah', 0]], kazandi: [['kazandi', 0]], kaybetti: [['tok', 0], ['tok', 0.17]], berabere: [['tok', 0]] };
const AD = ['hamle', 'alma', 'tok', 'sah', 'kazandi'];
let bag = null, tampon = {};
const yukle = (ac, ad) => tampon[ad] ??= (() => {
	const t = atob(varlik[`ses_${ad}.mp3`][1]), u = new Uint8Array(t.length);
	for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i);
	return ac.decodeAudioData(u.buffer);
})();
/** Sesleri önceden çözer; ilk hamle gecikmesin. */
export const sesHazirla = (ac) => {
	if (!ac) return;
	if (bag !== ac) { bag = ac; tampon = {}; }
	for (const k of AD) yukle(ac, k).catch(() => {});
};
/** tur: TUR anahtarı. gec: saniye. */
export const tasSesi = (ac, tur, gec = 0) => {
	if (!ac) return;
	sesHazirla(ac);
	const t = ac.currentTime + gec;
	for (const [ad, d] of TUR[tur]) yukle(ac, ad).then((b) => { const k = ac.createBufferSource(); k.buffer = b; k.connect(ac.destination); k.start(Math.max(t, ac.currentTime) + d); }, (e) => console.error('Satranç sesi', e));
};
