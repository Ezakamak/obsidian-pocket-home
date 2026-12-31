/*
 * Satranç sesleri: ChessX programının kendi sesleri (GPL-2.0-or-later). Kullanıcı kulağıyla seçti; önceki Lichess SFX takımını sentetik buldu.
 * Lichess'in varsayılan ("standard") sesleri özgür değildir, buraya konmaz.
 */
import varlik from 'satranc-varlik';
/* tur -> birlikte çalan vuruşlar: [kayıtlar, gecikme]. Birden çok kayıt varsa sırayla değişir, art arda aynısı gelmez. */
const TUR = { oy: [[['hamle_1', 'hamle_2'], 0]], al: [[['alma'], 0]], rok: [[['hamle_1'], 0], [['tok'], 0.11]], sah: [[['sah'], 0]], kazandi: [[['kazandi'], 0]], kaybetti: [[['tok'], 0], [['tok'], 0.17]], berabere: [[['tok'], 0]] };
const AD = ['hamle_1', 'hamle_2', 'alma', 'tok', 'sah', 'kazandi'];
let bag = null, tampon = {}, sayac = 0;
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
	const t = ac.currentTime + gec; sayac++;
	for (const [l, d] of TUR[tur]) yukle(ac, l[sayac % l.length]).then((b) => { const k = ac.createBufferSource(); k.buffer = b; k.connect(ac.destination); k.start(Math.max(t, ac.currentTime) + d); }, (e) => console.error('Satranç sesi', e));
};
