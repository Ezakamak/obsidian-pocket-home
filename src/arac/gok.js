/* Hareketli arka plan: akan bulut ve titreyen yıldız. Alttaki manzara resimleri olduğu gibi durur; üstlerindeki saydam WebGL tuvali yalnız gökyüzünü boyar.
 * Arazi fotoğrafın kendisidir: ot, ağaç, dağ oynatılmaz. Kullanıcı görüntüyü bükerek yapılan ot hareketini istemedi, geri getirilmez.
 * Kıpırdayacak bir şey yokken (açık gündüz göğü) tuval hiç kurulmaz. WebGL yoksa ya da bağlam giderse resimler zaten yerindedir. Dokular doğrudan <img>'den yüklenir: tuvalden okumak iOS'ta gürültü katıyor. */
const ORTAK = `#version 300 es
precision highp float;precision highp int;
uniform float t,g;uniform vec4 K;uniform vec2 Q;`;
/* p: manzaranın içindeki yer (0-1, y aşağı). K: tuvalin gösterdiği dikdörtgen. Q: çizilecek yatay şerit. t: zaman, g: güç. */
const TEPE = `${ORTAK}
layout(location=0) in vec2 a;out vec2 p;
void main(){p=vec2(a.x,mix(Q.x,Q.y,a.y));vec2 c=(p-K.xy)/(K.zw-K.xy);gl_Position=vec4(c.x*2.-1.,1.-c.y*2.,0,1);}`;
const GOK = `${ORTAK}
in vec2 p;out vec4 c;uniform sampler2D T;uniform float o,kay;
void main(){c=vec4(texture(T,vec2((p.x+.25)/1.5-kay*mix(.73,.4,smoothstep(0.,.42,p.y)),p.y)).rgb,1)*o;}`;
const YER = `${ORTAK}
in vec2 p;out vec4 c;uniform sampler2D T;uniform float o,m;
void main(){c=textureLod(T,p,m)*o;}`;
/* Arazinin opak olduğu yeri tuvalden siler: orada resmin kendisi görünür. */
const SIL = `${ORTAK}
in vec2 p;out vec4 c;uniform sampler2D T;uniform float m;
void main(){c=vec4(1.-smoothstep(.95,.985,textureLod(T,p,m).a));}`;
/* Yıldız: çevresinden parlak nokta. Resmin üstüne yalnız fark basılır, yıldızın kendisi keskin kalır. */
const YILDIZ = `${ORTAK}
in vec2 p;out vec4 c;uniform sampler2D T,H;uniform float o;
void main(){
 vec2 q=vec2((p.x+.25)/1.5,p.y);vec3 r=texture(T,q).rgb,z=textureLod(T,q,4.).rgb;vec3 f=r-z;float k=smoothstep(.05,.2,max(f.r,max(f.g,f.b)))*o*g*(1.-texture(H,p).a);
 float e=dot(sin(q*vec2(31.,47.)+vec2(0,2)),vec2(4.))+q.x*60.,w=.62*sin(t*2.1+e)+.38*sin(t*3.7+e*2.3);
 c=w>0.?vec4(min(r*1.7+.12,1.),1)*k*w*.75:vec4(z,1)*k*-w*.6;
}`;
/* bulut hızı havaya göre; gece resimlerinde bulut değil yıldız var, gökyüzü kaymaz */
const RUZGAR = { acik: .8, az: .9, bulut: 1, sis: .5, yagmur: 1.15, firtina: 1.4, kar: 1 };
const akis = (u) => { const [, , h, s] = u.split('_'); return h === 'kapali' ? 1 : s === 'gece' || s === 'safak' ? 0 : h === 'az' ? 1 : s === 'gun' ? 0 : .5; };
const yildizli = (u) => /_sky_(acik|az)_gece/.test(u);
/* Bulut bir uca kadar düz akar, orada dakikada bir yumuşakça döner: resmin payı biter bitmez dikiş ya da boş kenar çıkmasın. -1…1 */
const salla = (x) => { const u = ((x + 1) % 4 + 4) % 4, w = u < 2 ? u - 1 : 3 - u, a = Math.abs(w), k = .8; return Math.sign(w) * (a < k ? a : k + (1 - k) * (1 - ((1 - a) / (1 - k)) ** 2) / 2); };
/** c: ekran, wrl: manzara kutusu, im: ad -> <img>, R: adresler, want(): görünen katmanlar, hava(): hava türü, acik(): ayar, dur(): panel, menü, taşıma ya da zar varken true. */
export function gokKur({ c, wrl, im, R, want, hava, acik, dur, calm }) {
	const doc = c.ownerDocument;
	let k = null, raf = 0, son = 0, zaman = 0, bulut = 0, guc = 0, ruz = 1, gecis = 0, tek = false, olcu = true, bitti = false, bekle = 0;
	/* yavaş telefonda önce çözünürlük, sonra kare sayısı düşer */
	let kademe = 0, say = 0, olc = 0, yavas = 0, sahneK = '';
	const oran = () => Math.min(devicePixelRatio || 1, kademe ? 1 : 1.5), ara = () => (kademe > 1 ? 48 : 31);
	const kipir = () => want().some(([, u]) => u.includes('_sky_') && (akis(u) > 0 || yildizli(u)));
	const gorunur = () => !doc.hidden && c.clientWidth > 0 && !c.classList.contains('i3') && !c.classList.contains('i3z');

	const kur = () => {
		const cv = doc.createElement('canvas'); cv.className = 'gok-t'; cv.setAttribute('aria-hidden', 'true');
		const gl = cv.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
		if (!gl) { bitti = true; return; }
		k = { cv, gl, doku: new Map(), prog: null, w: 0, h: 0, K: [0, 0, 1, 1] };
		/* bağlam giderse tuval saydamlaşır, altta resimler görünür; geri gelirse baştan kurulur */
		cv.addEventListener('webglcontextlost', (e) => { if (k?.cv !== cv) return; e.preventDefault(); window.cancelAnimationFrame(raf); raf = 0; cv.classList.remove('gok-hz'); k.doku.clear(); k.prog = null; k.kayip = true; });
		cv.addEventListener('webglcontextrestored', () => { if (k?.cv === cv) { k.kayip = false; bak(); } });
		wrl.append(cv);
	};
	const derle = () => {
		const { gl } = k, sh = (tur, m) => { const s = gl.createShader(tur); gl.shaderSource(s, m); gl.compileShader(s); return s; }, tp = sh(gl.VERTEX_SHADER, TEPE);
		const p = Object.fromEntries(Object.entries({ gok: GOK, yer: YER, sil: SIL, yildiz: YILDIZ }).map(([ad, m]) => {
			const q = gl.createProgram(), f = sh(gl.FRAGMENT_SHADER, m); gl.attachShader(q, tp); gl.attachShader(q, f); gl.linkProgram(q);
			if (!gl.getProgramParameter(q, gl.LINK_STATUS)) { if (gl.isContextLost()) return [ad, null]; throw Error(`gok ${ad}: ${gl.getProgramInfoLog(q)} ${gl.getShaderInfoLog(tp)} ${gl.getShaderInfoLog(f)}`); }
			gl.deleteShader(f); const u = Object.fromEntries(['t', 'g', 'K', 'Q', 'o', 'kay', 'm', 'T', 'H'].map((n) => [n, gl.getUniformLocation(q, n)]));
			gl.useProgram(q); gl.uniform1i(u.T, 0); gl.uniform1i(u.H, 1); return [ad, { q, u }];
		}));
		gl.deleteShader(tp);
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
		gl.enable(gl.BLEND); gl.clearColor(0, 0, 0, 0); k.prog = p;
	};
	/** Dokuyu verir, yoksa yükler. Resim henüz inmediyse null. */
	const doku = (u) => {
		const { gl, doku: m } = k; if (m.has(u)) return m.get(u);
		const e = im[u]; if (!e?.complete || !e.naturalWidth) return null;
		const d = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, d);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, e);
		const mip = !u.includes('_sky_') || yildizli(u); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
		const y = { d, boy: e.naturalHeight }; m.set(u, y); return y;
	};
	/* Tuval, manzaranın yalnız ekranda görünen bölümü kadardır. Klavye açıkken manzara eski boyunda kaldığı için o yükseklik kullanılır. */
	const boy = () => {
		const a = wrl.getBoundingClientRect(), b = c.getBoundingClientRect(), ta = parseFloat(c.style.getPropertyValue('--tam')) || b.height, H = Math.max(ta, b.height); if (!a.width || !b.width) return false;
		const x0 = Math.max(0, b.left - a.left), y0 = Math.max(0, b.top - a.top), x1 = Math.min(a.width, b.right - a.left), y1 = Math.min(a.height, b.top + H - a.top), r = oran(), w = Math.round((x1 - x0) * r), h = Math.round((y1 - y0) * r);
		if (w < 2 || h < 2) return false; k.K = [x0 / a.width, y0 / a.height, x1 / a.width, y1 / a.height]; k.tam = a.height * r;
		Object.assign(k.cv.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' });
		if (k.w !== w || k.h !== h) { k.cv.width = k.w = w; k.cv.height = k.h = h; } return true;
	};
	/** Alttan üste [ad, opaklık]. Geçiş sürerken opaklık resimlerin o anki hâlinden okunur: tuval ile resim aynı anda değişir. */
	const katman = (gec) => gec ? Object.entries(im).filter(([, e]) => e.complete && e.naturalWidth).map(([u, e]) => [u, +getComputedStyle(e).opacity, +e.style.zIndex || 0]).filter((q) => q[1] > .004).sort((a, b) => a[2] - b[2]) : want().map(([, u, o]) => [u, o]);

	const ciz = () => {
		if (!k.prog) derle(); if (Object.values(k.prog).includes(null)) return false; if (olcu) { if (!boy()) return false; olcu = false; }
		const { gl, prog } = k, gec = performance.now() < gecis, L = katman(gec), yer = L.filter((q) => !q[0].includes('_sky_')), gok = L.filter((q) => q[0].includes('_sky_')); if (!yer.length || !gok.length) return false;
		/* ilk açılışta her karede bir doku: telefon tek seferde takılmasın */
		const ist = L.map((q) => q[0]), hz = k.cv.classList.contains('gok-hz'); for (const u of ist) { const y = k.doku.has(u); if (!doku(u)) return null; if (!y && !hz) return null; }
		if (!gec) for (const [u, y] of k.doku) if (!ist.includes(u)) { gl.deleteTexture(y.d); k.doku.delete(u); }
		const mip = (u) => Math.max(0, Math.log2(k.doku.get(u).boy / k.tam) - .55), hepsi = gec || gok.some((q) => akis(q[0])), alt = yer.at(-1)[0], serit = [0, gec ? 1 : .52], karisik = gec && new Set(yer.map((q) => q[0].split('_')[1])).size > 1;
		const pas = (ad, u, q, ek, ikinci) => { const { q: pr, u: y } = prog[ad]; gl.useProgram(pr); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ikinci ?? null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, k.doku.get(u).d); gl.uniform1f(y.t, zaman); gl.uniform1f(y.g, ek.g ?? guc * ruz); gl.uniform4f(y.K, ...k.K); gl.uniform2f(y.Q, ...q); for (const [n, d] of Object.entries(ek)) if (n !== 'g') gl.uniform1f(y[n], d); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
		gl.viewport(0, 0, k.w, k.h); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		if (hepsi) {
			for (const [u, o] of L) if (u.includes('_sky_')) pas('gok', u, serit, { o, kay: salla(bulut) * .24 * akis(u) }); else pas('yer', u, serit, { o, m: mip(u) });
			/* yeşilden kara geçerken iki arazi birden görünür, silinmez */
			if (!karisik) { gl.blendFunc(gl.ZERO, gl.SRC_ALPHA); pas('sil', alt, serit, { m: mip(alt) }); }
		}
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (!gec) gok.forEach(([u, o], i) => { if (yildizli(u)) pas('yildiz', u, [0, .5], { o: o * (gok[i + 1] ? 1 - gok[i + 1][1] : 1), g: guc }, k.doku.get(alt).d); });
		return true;
	};
	const dongu = (n) => {
		raf = 0; if (!k || k.kayip) return; const dr = dur(), gec = performance.now() < gecis; if (!gorunur() || (dr && !gec && !tek)) return; if (!gec && !kipir()) return sok();
		raf = window.requestAnimationFrame(dongu); if (!dr) { say++; if (!olc) { olc = n; say = 0; } else if (n - olc > 3000) { yavas = say < 72 ? yavas + 1 : 0; if (yavas > 1 && kademe < 2) { kademe++; yavas = 0; olcu = true; } olc = n; say = 0; } }
		if (n - son < ara()) return; const d = Math.min(.1, (n - son) / 1000); son = n;
		/* panel açıkken yalnız hava ya da boy değişimi çizilir, bulut durur */
		if (!dr && k.cv.classList.contains('gok-hz')) { const h = RUZGAR[hava()] ?? 1; guc = Math.min(1, guc + d / 2.4); ruz += (h - ruz) * Math.min(1, d / 2); zaman += d * (.75 + .25 * ruz); bulut += d * ruz / 82; }
		let s; try { s = ciz(); } catch (e) { console.error('Pocket Home arka planı', e); sok(); bitti = true; return; }
		if (s) { tek = false; if (!k.cv.classList.contains('gok-hz')) k.cv.classList.add('gok-hz'); } else if (s === null && ++bekle > 90) { window.cancelAnimationFrame(raf); raf = 0; bekle = 0; k.cv.classList.remove('gok-hz'); } else if (s === false) { window.cancelAnimationFrame(raf); raf = 0; }
		if (s) bekle = 0;
	};
	/** Bağlamı ve dokuları bırakır; altta resimler kalır. */
	const sok = () => { window.cancelAnimationFrame(raf); raf = 0; if (!k) return; const { cv, gl } = k; k = null; guc = 0; cv.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext(); cv.width = cv.height = 1; };
	const bak = () => { if (!acik() || calm.matches || (!kipir() && performance.now() >= gecis)) return sok(); if (bitti || !gorunur()) return; if (!k) kur(); if (k && !k.kayip && !raf) { olc = 0; son = performance.now() - 40; raf = window.requestAnimationFrame(dongu); } };
	const S = new AbortController(), yeni = () => { tek = olcu = true; bak(); }; doc.addEventListener('visibilitychange', yeni, { signal: S.signal }); calm.addEventListener?.('change', bak, { signal: S.signal });
	return {
		/** Panel, menü ya da düzenleme açılıp kapanınca, ayar değişince. */ bak,
		/** Boy değişince: duruyorsa da bir kare çizilir. */ boy: yeni,
		/** Hava ya da saat değişince. yumusak: yeni resimler 1,3 sn'de gelir, sonra eskiler aynı sürede söner. */ sahne(yumusak) { const y = want().join(); if (yumusak) gecis = performance.now() + 2800; else if (y === sahneK) return bak(); sahneK = y; yeni(); },
		kapat() { S.abort(); sok(); bitti = true; },
	};
}
