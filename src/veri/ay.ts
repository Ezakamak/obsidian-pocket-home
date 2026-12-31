/* Ayın evresi: Meeus, Astronomical Algorithms, 48. bölümün kısa serisi. Evre açısında hata bir dereceden küçük. */
import { _t } from '../dil.ts';
const R = Math.PI / 180, mod = (x: number): number => ((x % 360) + 360) % 360;
/** Güneşle ayın boylam farkı: 0 yeni ay, 90 ilk dördün, 180 dolunay, 270 son dördün. */
export function uzanim(t: number): number {
	const T = (t / 864e5 + 2440587.5 - 2451545) / 36525, D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, N = 134.9633964 + 477198.8675055 * T, F = 93.272095 + 483202.0175233 * T, s = (x: number): number => Math.sin(x * R);
	const ay = 6.289 * s(N) + 1.274 * s(2 * D - N) + 0.658 * s(2 * D) + 0.214 * s(2 * N) - 0.186 * s(M) - 0.114 * s(2 * F) + 0.059 * s(2 * D - 2 * N) + 0.057 * s(2 * D - M - N) + 0.053 * s(2 * D + N) + 0.046 * s(2 * D - M) - 0.041 * s(M - N) - 0.035 * s(D) - 0.031 * s(M + N), gunes = 1.915 * s(M) + 0.02 * s(2 * M);
	return mod(D + ay - gunes);
}
export interface AyEvresi { aci: number; ad: string; yuzde: number; artan: boolean; dolunay: number; yeniay: number }
/** Verilen açının ileriye doğru ilk geçtiği an. */
function sonraki(t: number, hedef: number): number {
	let a = t + (mod(hedef - uzanim(t)) / 360) * 29.530588853 * 864e5;
	for (let i = 0; i < 6; i++) { const f = ((hedef - uzanim(a) + 540) % 360) - 180; a += (f / 360) * 29.530588853 * 864e5; }
	return a < t ? sonraki(t + 2 * 864e5, hedef) : a;
}
export function ayEvresi(t: number): AyEvresi {
	const aci = uzanim(t), g = 6.1;
	const ad = aci < g || aci > 360 - g ? 'Yeni ay' : aci < 90 - g ? 'Hilal, büyüyor' : aci <= 90 + g ? 'İlk dördün' : aci < 180 - g ? 'Şişkin ay, büyüyor' : aci <= 180 + g ? 'Dolunay' : aci < 270 - g ? 'Şişkin ay, küçülüyor' : aci <= 270 + g ? 'Son dördün' : 'Hilal, küçülüyor';
	return { aci, ad: _t(ad), yuzde: Math.round((1 - Math.cos(aci * R)) * 50), artan: aci < 180, dolunay: sonraki(t, 180), yeniay: sonraki(t, 0) };
}
