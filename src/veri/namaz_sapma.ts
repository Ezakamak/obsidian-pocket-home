/*
 * Pusulanın gösterdiği manyetik kuzey ile gerçek kuzey arasındaki açı.
 * Dünya Manyetik Modeli WMM2025 (NOAA/NCEI ve British Geological Survey; ABD kamu malı, telif hakkı yok). 2025-2030 arası geçerlidir.
 * Katsayılar betik/namaz_sapma.mjs ile üretilir: n=1..12, m=0..n sırasıyla g h g' h', onda bir nanotesla.
 */
const K = '-293518 0 120 0,-14108 45454 97 -215,-25566 0 -116 0,29511 -31336 -52 -277,16493 -8151 -80 -121,13610 0 -13 0,-24041 -566 -42 40,12438 2375 4 -3,4536 -5495 -156 -41,8950 0 -16 0,7995 2786 -24 -11,557 -1339 -60 41,-2811 2120 56 16,121 -3756 -70 -44,-2332 0 6 0,3689 454 14 -5,1872 2202 0 22,-1387 -1229 6 4,-1420 430 22 17,209 1061 9 19,644 0 -2 0,638 -184 -4 3,769 168 9 -16,-1157 488 12 -4,-409 -598 -9 9,149 109 3 7,-607 727 9 9,795 0 0 0,-770 -489 -1 6,-88 -144 -1 5,593 -10 5 -8,158 234 -1 0,25 -74 -8 -10,-111 -251 -8 6,142 -23 8 -2,232 0 -1 0,108 71 2 -2,-175 -126 0 5,20 114 5 -4,-217 -97 -1 4,169 127 3 -5,150 7 2 -6,-168 -52 0 3,9 39 2 2,46 0 0 0,78 -248 -1 -3,30 122 1 3,-2 83 3 -3,-25 -33 -3 3,-131 -52 0 2,24 72 3 -1,86 -6 -1 -2,-87 8 1 4,-129 100 -1 1,-13 0 1 0,-64 33 0 0,2 0 1 0,20 24 1 -2,-10 53 0 1,-6 -91 -3 -1,-9 4 0 1,15 -42 -1 0,9 -38 -1 -1,-27 9 0 2,-39 -91 0 0,29 0 0 0,-15 0 0 0,-25 29 0 1,24 -6 0 0,-6 2 0 1,-1 5 -1 0,-6 -3 0 0,-1 -12 0 1,11 -17 -1 0,-10 -29 -1 0,-2 -18 -1 0,26 -23 -1 0,-20 0 0 0,-2 -13 0 0,3 7 0 0,12 10 0 -1,-13 -14 0 1,6 0 0 0,6 6 1 0,5 -1 0 0,-1 8 0 0,-4 1 0 0,-2 -10 -1 0,-13 1 0 0,-7 2 -1 -1';
const R = Math.PI / 180;
/** Doğu artı, derece. gerçek yön = pusula yönü + sapma. */
export function sapma(en: number, boy: number, yil: number): number {
	const dt = yil - 2025, s = Math.sin(en * R), c = Math.cos(en * R), a = 6378.137, b = 6356.7523142, N = (a * a) / Math.sqrt(a * a * c * c + b * b * s * s), r = Math.hypot(N * c, ((N * b * b) / (a * a)) * s), fi = Math.asin((((N * b * b) / (a * a)) * s) / r), ct = Math.sin(fi), st = Math.max(1e-6, Math.cos(fi)), P: number[][] = [[1]];
	let x = 0, y = 0, z = 0;
	const k = K.split(',').map((q) => q.split(' ').map((v) => +v / 10));
	for (let n = 1, i = 0; n <= 12; n++) {
		const p: number[] = (P[n] = []), o = P[n - 1]!, oo = P[n - 2], q = (6371.2 / r) ** (n + 2);
		for (let m = 0; m <= n; m++, i++) {
			/* Schmidt yarı normal Legendre */
			p[m] = m === n ? (n === 1 ? st : Math.sqrt((2 * n - 1) / (2 * n)) * st * o[m - 1]!) : ((2 * n - 1) * ct * o[m]! - Math.sqrt((n - 1) ** 2 - m * m) * (oo?.[m] ?? 0)) / Math.sqrt(n * n - m * m);
			const d = (n * ct * p[m]! - Math.sqrt(n * n - m * m) * (o[m] ?? 0)) / st, [g0, h0, g1, h1] = k[i]! as [number, number, number, number], g = g0 + g1 * dt, h = h0 + h1 * dt, cm = Math.cos(m * boy * R), sm = Math.sin(m * boy * R);
			x += q * (g * cm + h * sm) * d; y += (q * m * (g * sm - h * cm) * p[m]!) / st; z -= (n + 1) * q * (g * cm + h * sm) * p[m]!;
		}
	}
	const u = fi - en * R;
	return Math.atan2(y, x * Math.cos(u) - z * Math.sin(u)) / R;
}
