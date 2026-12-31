/**
 * Ön hamle: taşın boş tahtada gidebileceği bütün kareler.
 * Rakip oynayınca yol açılabileceği (ya da taş alınabileceği) için aradaki taşlara bakılmaz; hamle sırası gelince gerçek kurallarla denetlenir.
 */
export function onHamle(tas: string, renk: string, kare: string): string[] {
	const f = kare.charCodeAt(0) - 97, r = +kare[1]! - 1, o: string[] = [];
	const ekle = (x: number, y: number): void => { if (x >= 0 && x < 8 && y >= 0 && y < 8) o.push(String.fromCharCode(97 + x) + (y + 1)); };
	const isin = (l: number[][]): void => { for (const [a, b] of l) for (let i = 1; i < 8; i++) ekle(f + a! * i, r + b! * i); };
	const DUZ = [[1, 0], [-1, 0], [0, 1], [0, -1]], CAPRAZ = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
	if (tas === 'p') {
		const y = renk === 'w' ? 1 : -1;
		for (const x of [0, 1, -1]) ekle(f + x, r + y);
		if (r === (y > 0 ? 1 : 6)) ekle(f, r + 2 * y);
	} else if (tas === 'n') for (const [a, b] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) ekle(f + a!, r + b!);
	else if (tas === 'k') {
		for (const [a, b] of [...DUZ, ...CAPRAZ]) ekle(f + a!, r + b!);
		if (f === 4 && r === (renk === 'w' ? 0 : 7)) { ekle(6, r); ekle(2, r); }
	} else isin(tas === 'r' ? DUZ : tas === 'b' ? CAPRAZ : [...DUZ, ...CAPRAZ]);
	return o;
}
