import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const D = new URL('./src/resim/', import.meta.url);
/* Obsidian yalnız main.js, manifest.json ve styles.css indirir; resimler bu yüzden main.js içindedir. */
export const resimler = { name: 'resimler', setup(b) {
	b.onResolve({ filter: /^resimler$/ }, () => ({ path: 'resimler', namespace: 'resim' }));
	const M = new URL('./src/ses/', import.meta.url);
	b.onResolve({ filter: /^sesler$/ }, () => ({ path: 'sesler', namespace: 'ses' }));
	b.onLoad({ filter: /.*/, namespace: 'ses' }, () => ({ loader: 'json', contents: JSON.stringify(Object.fromEntries(readdirSync(M).map((f) => [f.slice(0, -4), readFileSync(new URL(f, M)).toString('base64')]))) }));
	b.onResolve({ filter: /^tema$/ }, () => ({ path: 'tema', namespace: 'tema' }));
	b.onLoad({ filter: /.*/, namespace: 'tema' }, () => { const oku = (f) => readFileSync(new URL(f, import.meta.url), 'utf8'), { name, version, minAppVersion, author, authorUrl } = JSON.parse(oku('./manifest.json')); return { loader: 'json', contents: JSON.stringify({ css: oku('./theme.css'), manifest: { name, version, minAppVersion, author, authorUrl } }) }; });
	const S = new URL('./src/satranc/', import.meta.url);
	b.onResolve({ filter: /^satranc-varlik$/ }, () => ({ path: 'satranc-varlik', namespace: 'satranc' }));
	/* ad -> [sıkıştırılmış mı, base64]. Satranç motoru npm paketinden olduğu gibi alınır (stockfish, GPL-3.0). */
	const MO = new URL('./node_modules/stockfish/bin/', import.meta.url), motor = ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm'];
	b.onLoad({ filter: /.*/, namespace: 'satranc' }, () => ({ loader: 'json', contents: JSON.stringify(Object.fromEntries([...readdirSync(S).map((f) => [f, S]), ...motor.map((f) => [f, MO])].map(([f, k]) => { const d = readFileSync(new URL(f, k)), g = !/\.(webp|mp3)$/.test(f); return [f, [g ? 1 : 0, (g ? gzipSync(d, { level: 9 }) : d).toString('base64')]]; }))) }));
	/* İngilizce-Türkçe kelime listesi: sıkıştırılmış, base64. İlk aramada açılır (hizmet.ts kelimeler) */
	b.onResolve({ filter: /^kelimeler$/ }, () => ({ path: 'kelimeler', namespace: 'kelime' }));
	b.onLoad({ filter: /.*/, namespace: 'kelime' }, () => ({ loader: 'json', contents: JSON.stringify(gzipSync(readFileSync(new URL('./src/veri/ingilizce.txt', import.meta.url)), { level: 9 }).toString('base64')) }));
	b.onLoad({ filter: /.*/, namespace: 'resim' }, () => ({ loader: 'json', contents: JSON.stringify(Object.fromEntries(readdirSync(D).filter((f) => f.endsWith('.webp')).map((f) => [f.slice(0, -5), readFileSync(new URL(f, D)).toString('base64')]))) }));
} };
if (process.argv[1] === new URL(import.meta.url).pathname) {
	const r = await build({ entryPoints: ['src/main.ts'], bundle: true, external: ['obsidian'], format: 'cjs', target: ['es2022', 'safari16'], outfile: 'main.js', minify: true, plugins: [resimler], metafile: true });
	await build({ entryPoints: ['src/stil.css'], outfile: 'styles.css', target: 'safari16', minify: true });
	/* canlı kartların (src/canli) ve araçların (src/arac) biçimleri de aynı kapsayıcının içindedir; dosyalarında yalnız kendi sınıfları durur */
	const kart = ['src/arac/', 'src/canli/'].flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.css')).sort((a, b) => (b === 'ortak.css') - (a === 'ortak.css') || a.localeCompare(b)).map((f) => readFileSync(d + f, 'utf8'))).join('\n');
	const canli = await build({ stdin: { contents: `@keyframes ph-bek{from{opacity:.45}}\n.pocket-home.ph-ekran{${kart}}`, loader: 'css' }, target: 'safari16', minify: true, write: false });
	writeFileSync('styles.css', readFileSync('styles.css', 'utf8') + canli.outputFiles[0].text + readFileSync('src/kabuk.css', 'utf8'));
	console.log(Object.entries(r.metafile.outputs).map(([k, v]) => `${k} ${Math.round(v.bytes / 1024)} KB`).join('\n'));
}
