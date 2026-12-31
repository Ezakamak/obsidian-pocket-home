/* src/veri/ligler.json: kaynağın bütün futbol lig ve kupaları. node betik/ligler.mjs */
import { writeFileSync } from 'node:fs';
const al = async (u) => { for (let i = 0; ; i++) try { const r = await fetch(u.replace('http:', 'https:'), { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw Error(r.status); return await r.json(); } catch (e) { if (i > 2) throw e; } };
const l = (await al('https://sports.core.api.espn.com/v2/sports/soccer/leagues?limit=400')).items.map((x) => x.$ref), o = {};
for (let i = 0; i < l.length; i += 20) for (const d of await Promise.all(l.slice(i, i + 20).map(al))) if (d.slug) o[d.slug] = [Number(d.id), d.name];
writeFileSync(new URL('../src/veri/ligler.json', import.meta.url), JSON.stringify(o));
console.log(Object.keys(o).length, 'lig');
