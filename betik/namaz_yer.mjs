/* src/veri/namaz_yer.json: Diyanet'in ülke ve il numaraları, iki dilde ülke adı. node betik/namaz_yer.mjs [ulkeler.json iller.json] (dosya verilmezse İmsakiyem API'sinden iki istekle alınır) */
import { readFileSync, writeFileSync } from 'node:fs';
import { ILLER } from '../src/veri/iller.ts';
import { sade } from '../src/veri/html.ts';
const B = 'https://ezanvakti.imsakiyem.com/api/v2', [u, i] = process.argv.slice(2), al = async (f, yol) => (f ? JSON.parse(readFileSync(f, 'utf8')) : await (await fetch(B + yol, { signal: AbortSignal.timeout(20000) })).json()).data;
const ulke = (await al(u, '/locations/countries?limit=500')).map((x) => (x.iso2 === 'AN' ? [x.id, 'CW', 'Curaçao', 'Curaçao'] : [x.id, x.iso2 ?? '', x.names.tr, x.names.en]));
/* Diyanet'in kendi listesinde olup aynada olmayan */
if (!ulke.some((x) => x[0] === '205')) ulke.push(['205', 'IL', 'İsrail', 'Israel']);
ulke.sort((a, b) => (b[0] === '2') - (a[0] === '2') || a[2].localeCompare(b[2], 'tr'));
const iller = new Map((await al(i, '/countries/2/states')).map((x) => [sade(x.name.replace(/ İli$/, '')), +x.id])), il = ILLER.map((x) => iller.get(sade(x)));
if (il.some((x) => !x) || new Set(il).size !== 81 || ulke.length < 200) throw Error('eksik');
writeFileSync(new URL('../src/veri/namaz_yer.json', import.meta.url), JSON.stringify({ il, ulke }));
console.log(il.length, 'il,', ulke.length, 'ülke');
