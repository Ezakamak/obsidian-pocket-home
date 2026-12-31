/* src/veri/namaz_sapma.ts içindeki katsayılar: Dünya Manyetik Modeli WMM2025 (NOAA/NCEI ve BGS, ABD kamu malı). node betik/namaz_sapma.mjs WMM_2025.COF */
import { readFileSync, writeFileSync } from 'node:fs';
const s = readFileSync(process.argv[2], 'utf8').trim().split('\n').slice(1).map((x) => x.trim().split(/\s+/).map(Number)).filter((x) => x.length >= 6 && x[0] <= 12);
if (s.length !== 90) throw Error('90 satır beklenirdi: ' + s.length);
const f = new URL('../src/veri/namaz_sapma.ts', import.meta.url), m = readFileSync(f, 'utf8');
writeFileSync(f, m.replace(/const K = '[^']*'/, `const K = '${s.map((x) => x.slice(2, 6).map((n) => Math.round(n * 10)).join(' ')).join(',')}'`));
