import { build } from 'esbuild';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const D = new URL('./src/resim/', import.meta.url);
/* Obsidian yalnız main.js, manifest.json ve styles.css indirir; resimler bu yüzden main.js içindedir. */
export const resimler = { name: 'resimler', setup(b) {
	b.onResolve({ filter: /^resimler$/ }, () => ({ path: 'resimler', namespace: 'resim' }));
	b.onLoad({ filter: /.*/, namespace: 'resim' }, () => ({ loader: 'json', contents: JSON.stringify(Object.fromEntries(readdirSync(D).filter((f) => f.endsWith('.webp')).map((f) => [f.slice(0, -5), readFileSync(new URL(f, D)).toString('base64')]))) }));
} };
if (process.argv[1] === new URL(import.meta.url).pathname) {
	const r = await build({ entryPoints: ['src/main.ts'], bundle: true, external: ['obsidian'], format: 'cjs', target: ['es2022', 'safari16'], outfile: 'main.js', minify: true, plugins: [resimler], metafile: true });
	await build({ entryPoints: ['src/stil.css'], outfile: 'styles.css', target: 'safari16', minify: true });
	writeFileSync('styles.css', readFileSync('styles.css', 'utf8') + readFileSync('src/kabuk.css', 'utf8'));
	console.log(Object.entries(r.metafile.outputs).map(([k, v]) => `${k} ${Math.round(v.bytes / 1024)} KB`).join('\n'));
}
