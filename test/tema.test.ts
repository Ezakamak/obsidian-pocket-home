import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../theme.css', import.meta.url), 'utf8');
const parlak = (h: string): number => { const [r, g, b] = [1, 3, 5].map((i) => { const x = parseInt(h.slice(i, i + 2), 16) / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
const oran = (a: string, b: string): number => { const [x, y] = [parlak(a), parlak(b)].sort((m, n) => n - m); return (x! + 0.05) / (y! + 0.05); };
test('tema: yazılar iki renkte de okunuyor', () => {
	for (const t of ['dark', 'light']) {
		const blok = css.slice(css.indexOf(`.theme-${t},`)), r = (n: string): string => new RegExp(`--color-base-${n}: (#\\w{6});`).exec(blok)![1]!;
		for (const yazi of ['60', '70', '100']) for (const zemin of ['00', '10', '20', '25']) assert.ok(oran(r(yazi), r(zemin)) >= 4.5, `${t} ${yazi}/${zemin}: ${oran(r(yazi), r(zemin)).toFixed(2)}`);
	}
});
test('tema: ağa çıkmaz, kullanıcının parçalarını ezmez', () => { assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ''), /url\(|@import|!important/); assert.equal((css.match(/{/g) ?? []).length, (css.match(/}/g) ?? []).length); });
