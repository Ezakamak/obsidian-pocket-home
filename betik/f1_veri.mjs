/*
 * Formula 1 kartının gömülü verisi:
 *   src/veri/f1_takvim.json  sezon takvimleri, github.com/sportstimes/f1 (MIT)
 *   src/veri/f1_pist.json    pist çizimleri, github.com/bacinger/f1-circuits (MIT), sadeleştirilmiş
 * node betik/f1_veri.mjs [klasör]   klasörde pist.json, 2026.json … varsa ağ yerine onlar okunur.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const YILLAR = [2026, 2027], klasor = process.argv[2];
const al = async (ad, url) => { const f = `${klasor}/${ad}`; if (klasor && existsSync(f)) return JSON.parse(readFileSync(f, 'utf8')); const r = await fetch(url, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw Error(`${url} ${r.status}`); return r.json(); };
const yaz = (ad, o) => { const m = JSON.stringify(o); writeFileSync(new URL(`../src/veri/${ad}`, import.meta.url), m + '\n'); console.log(ad, m.length, 'bayt'); };

const takvim = {};
for (const y of YILLAR) takvim[y] = { races: (await al(`${y}.json`, `https://raw.githubusercontent.com/sportstimes/f1/main/_db/f1/${y}.json`)).races.map(({ localeKey, ...r }) => r) };
yaz('f1_takvim.json', takvim);

/* çizgiye en uzak nokta payın altındaysa aradakiler atılır (Ramer-Douglas-Peucker) */
const sade = (p, pay) => { if (p.length < 3) return p; const [a, b] = [p[0], p.at(-1)], u = Math.hypot(b[0] - a[0], b[1] - a[1]); let e = 0, k = 0; for (let i = 1; i < p.length - 1; i++) { const d = u ? Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / u : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]); if (d > e) { e = d; k = i; } } return e > pay ? [...sade(p.slice(0, k + 1), pay).slice(0, -1), ...sade(p.slice(k), pay)] : [a, b]; };
/* kaynaktaki adı güncel olmayanlar */
const AD = { 'es-2026': 'Madring', 'qa-2004': 'Lusail International Circuit', 'br-1940': 'Autódromo José Carlos Pace', 'ca-1978': 'Circuit Gilles Villeneuve', 'jp-1962': 'Suzuka Circuit' };
const pist = {};
for (const f of (await al('pist.json', 'https://raw.githubusercontent.com/bacinger/f1-circuits/master/f1-circuits.geojson')).features) {
	const l = f.geometry.coordinates, en = l.reduce((t, q) => t + q[1], 0) / l.length, boy = l.reduce((t, q) => t + q[0], 0) / l.length, k = Math.cos(en * Math.PI / 180);
	const p = l.map(([x, y]) => [x * k, -y]), x0 = Math.min(...p.map((q) => q[0])), y0 = Math.min(...p.map((q) => q[1])), o = 1000 / Math.max(Math.max(...p.map((q) => q[0])) - x0, Math.max(...p.map((q) => q[1])) - y0);
	const n = sade(p.map(([x, y]) => [(x - x0) * o, (y - y0) * o]), 1.6).map((q) => q.map(Math.round));
	pist[f.properties.id] = [AD[f.properties.id] ?? f.properties.Name, +en.toFixed(3), +boy.toFixed(3), n.slice(0, -1).flat().join(' ')];
}
yaz('f1_pist.json', pist);
