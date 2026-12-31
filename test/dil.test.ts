import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { EN } from '../src/en.ts';
import { _t, dilSec } from '../src/dil.ts';
import { CALGILAR } from '../src/veri/akortlar.ts';
import { ayarOku } from '../src/ayar.ts';
import { dunyada, uluslararasi } from '../src/veri/ozel.ts';
import { EN as BEN, TR, notOzeti, oku, uygun } from '../src/veri/gunluk.ts';
const K = new URL('../src/', import.meta.url), dosyalar = [...readdirSync(K), ...readdirSync(new URL('veri/', K)).map((f) => 'veri/' + f), ...['canli/', 'arac/'].flatMap((d) => readdirSync(new URL(d, K)).map((f) => d + f))].filter((f) => /\.(js|ts)$/.test(f) && !/(^|\.)en\.ts$/.test(f));
test('her metnin İngilizcesi var, yer tutucular tutuyor', () => {
	const k = new Set<string>();
	for (const f of dosyalar) for (const m of readFileSync(new URL(f, K), 'utf8').matchAll(/_t\('((?:[^'\\]|\\.)*)'/g)) k.add(m[1]!.replace(/\\n/g, '\n').replace(/\\(.)/g, '$1'));
	for (const c of CALGILAR) { k.add(c.ad); for (const d of c.duzen) k.add(d.ad); }
	assert.ok(k.size > 500);
	assert.deepEqual([...k].filter((x) => !(x in EN)), []);
	const yer = (s: string): string => [...new Set([...s.matchAll(/\{(\d)/g)].map((m) => m[1]))].sort().join('');
	assert.deepEqual(Object.entries(EN).filter(([a, b]) => yer(a) !== yer(b)).map(([a]) => a), []);
});
test('kartların çevirileri birbirini ezmiyor', async () => {
	const g = new Map<string, string>(), cakisan: string[] = [];
	for (const f of ['canli/', 'arac/'].flatMap((d) => readdirSync(new URL(d, K)).map((x) => d + x)).filter((x) => x.endsWith('.en.ts'))) for (const m of Object.values((await import(new URL(f, K).href)) as Record<string, Record<string, string>>)) for (const [k, v] of Object.entries(m)) { if ((g.get(k) ?? EN[k]) !== v) cakisan.push(`${f}: ${k}`); g.set(k, v); }
	assert.deepEqual(cakisan, []);
});
test('çeviri: anlam ayracı, çoğul, dil değişimi', () => {
	assert.equal(_t('At|taş'), 'At'); assert.equal(_t('{0} öğe', 3), '3 öğe');
	dilSec('en');
	assert.deepEqual([_t('At|taş'), _t('At'), _t('{0} öğe', 1), _t('{0} öğe', 3)], ['Knight', 'Roll', '1 item', '3 items']);
	assert.ok(uluslararasi('2027-02-14').includes("Valentine's Day")); assert.ok(dunyada('2027-01-01').some((x) => x.ad === "New Year's Day"));
	dilSec('tr');
	assert.ok(uluslararasi('2027-02-14').includes('Sevgililer Günü')); assert.ok(dunyada('2027-01-01').some((x) => x.ad === 'Yılbaşı'));
});
test('güncelleme eski kullanıcının dilini değiştirmez', () => { assert.equal(ayarOku({ surum: 1, dil: 'oto' }).dil, 'tr'); assert.equal(ayarOku({ surum: 2, dil: 'oto' }).dil, 'oto'); assert.equal(ayarOku(null).dil, 'oto'); });
test('not başlığı hangi dildeyse o kullanılır', () => {
	const m = '## Harcama\n- Çay: 40 TL\n## Habits\n- [x] Su\n';
	assert.deepEqual(uygun(m, BEN), { plan: 'Plan', harcama: 'Harcama', aliskanlik: 'Habits' }); assert.equal(oku(m, uygun(m, BEN)).harcamalar.length, 1);
	assert.deepEqual(uygun('', TR), TR);
});
test('not özeti', () => {
	assert.equal(notOzeti('---\na: 1\n---\n# Baş\n\n**Kalın** [[Sayfa|bağ]] ve [site](https://x.y)\n- [ ] iş\n![[resim.png]]\n```\nkod\n```\n> alıntı\n'), 'Kalın bağ ve site\niş\nalıntı');
	assert.equal(notOzeti(''), '');
});
