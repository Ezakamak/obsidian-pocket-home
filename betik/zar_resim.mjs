/*
 * Karttaki zar resimleri: camda düşen 3B zarın kendisi (src/zar3.js) yumuşak ışıkta çizilir, src/resim/zar_<tür>_<sayı>.webp olur.
 * Zarın biçimi ya da rengi değişince yeniden çalıştırılır: node betik/zar_resim.mjs [tür …]
 */
import { build } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const KOK = fileURLToPath(new URL('..', import.meta.url)), CIKTI = process.env.CIKTI || KOK + 'src/resim/', BOY = 360;
const TUR = { 4: [1, 4], 6: [1, 6], 8: [1, 8], 10: [0, 9], '10x': [0, 9], 12: [1, 12], 20: [1, 20] };
const sahne = `
import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { parca } from './src/zar3.js';
const N = 528, r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
r.setSize(N, N); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.94;
const s = new T.Scene(), pm = new T.PMREMGenerator(r), c = new T.PerspectiveCamera(20, 1, 1, 40); s.environment = pm.fromScene(new RoomEnvironment(), 0.02).texture; s.environmentIntensity = 0.42; s.environmentRotation.set(0, 2.2, 0);
const L = new T.DirectionalLight('#fff3e2', 2.35); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.radius = 3; L.shadow.bias = -0.0006; L.shadow.normalBias = 0.02; Object.assign(L.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 });
const dolgu = new T.DirectionalLight('#dfe8ff', 0.9); dolgu.position.set(6, 4, 7);
const zem = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: 0.55 })); zem.rotation.x = -Math.PI / 2; zem.receiveShadow = true; s.add(L, dolgu, zem);
const tt = document.createElement('canvas'); tt.width = tt.height = N; const g = tt.getContext('2d', { willReadFrequently: true });
globalThis.ciz = (t, n, aci, boy) => {
	const p = parca(t === '10x' ? t : +t), m = new T.Mesh(p.geo, p.mat); m.castShadow = m.receiveShadow = true;
	for (const q of [p.mat].flat()) { q.roughness = 0.38; q.clearcoat = 0.45; q.clearcoatRoughness = 0.16; }
	const [u, y0] = p.durus(n), y = y0.clone().addScaledVector(u, -y0.dot(u)).normalize(), x = y.clone().cross(u);
	const yer = new T.Matrix4().makeBasis(x, u, y.clone().negate()).transpose(); m.quaternion.setFromRotationMatrix(yer).premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), aci));
	m.updateMatrixWorld(); const k = new T.Box3().setFromObject(m, true); m.position.y = -k.min.y; const h = k.max.y - k.min.y; s.add(m);
	const e = { 4: 0.5, 6: 0.98, 8: 1.06, 12: 1.22, 20: 1.36 }[t] ?? 1.02, R = 9.2; c.position.set(0, h * 0.42 + R * Math.sin(e), R * Math.cos(e)); c.lookAt(0, h * 0.42, 0);
	/* ışık bir pencere kadar geniş: gölgenin kenarı uzaklaştıkça yumuşar */
	const top = new Float32Array(N * N * 4), K = 48;
	for (let i = 0; i < K; i++) {
		const a = i * 2.39996, q = Math.sqrt((i + 0.5) / K) * 2.6; L.position.set(-5 + q * Math.cos(a), 13.5, (t === '4' ? 6 : -3.4) + q * Math.sin(a)); c.setViewOffset(N, N, (i % 7) / 7 - 0.5, (i % 5) / 5 - 0.5, N, N); r.render(s, c);
		g.clearRect(0, 0, N, N); g.drawImage(r.domElement, 0, 0); const d = g.getImageData(0, 0, N, N).data;
		for (let j = 0; j < d.length; j += 4) { const o = d[j + 3]; top[j] += d[j] * o; top[j + 1] += d[j + 1] * o; top[j + 2] += d[j + 2] * o; top[j + 3] += o; }
	}
	/* gölge resmin kenarında kesilmesin, sönerek bitsin */
	const im = g.createImageData(N, N), son = (i) => Math.min(1, Math.min(i, N - 1 - i) / 60);
	for (let j = 0; j < top.length; j += 4) { const o = top[j + 3] || 1, q = j / 4; im.data[j] = top[j] / o; im.data[j + 1] = top[j + 1] / o; im.data[j + 2] = top[j + 2] / o; const o2 = top[j + 3] / K * son(q % N) * son(Math.floor(q / N)); im.data[j + 3] = o2 > 251 ? 255 : Math.round(o2 / 4) * 4; } g.putImageData(im, 0, 0);
	s.remove(m); const k2 = document.createElement('canvas'); k2.width = k2.height = boy; const w = k2.getContext('2d'); w.imageSmoothingQuality = 'high'; w.drawImage(tt, 0, 0, boy, boy); return k2.toDataURL('image/webp', 0.8);
};`;
const { outputFiles: [js] } = await build({ stdin: { contents: sahne, resolveDir: KOK, loader: 'js' }, bundle: true, write: false, format: 'iife', plugins: [{ name: 'bos', setup(b) { b.onResolve({ filter: /^(sesler|virtual:|obsidian)/ }, (a) => ({ path: a.path, namespace: 'bos' })); b.onLoad({ filter: /.*/, namespace: 'bos' }, () => ({ contents: 'export default {}', loader: 'js' })); } }] });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
p.on('pageerror', (e) => console.log('HATA', e.message)); await p.setContent('<body></body>'); await p.addScriptTag({ content: js.text });
mkdirSync(CIKTI, { recursive: true }); let bayt = 0;
const istek = process.argv.slice(2), adet = +process.env.ADET || 99;
for (const [t, [a, z]] of Object.entries(TUR)) if (!istek.length || istek.includes(t)) for (let n = a; n <= z && n < a + adet; n++) {
	const v = Buffer.from((await p.evaluate(([t, n, a, b]) => ciz(t, n, a, b), [t, n, t === '6' ? 0.52 : t === '4' ? 0.3 : 0.14, BOY])).split(',')[1], 'base64'); bayt += v.length; writeFileSync(`${CIKTI}zar_${t}_${n}.webp`, v);
}
await b.close(); console.log('toplam', Math.round(bayt / 1024), 'KB');
