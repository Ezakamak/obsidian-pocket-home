/*
 * Zarlar telefonun camına düşer: ekranın kenarı duvar, camı zemin. Sonuç önceden seçilmez, üste gelen yüz okunur.
 */
import { AmbientLight, BufferGeometry, CanvasTexture, CylinderGeometry, DirectionalLight, Float32BufferAttribute, Mesh, MeshPhysicalMaterial, PCFSoftShadowMap, PMREMGenerator, PerspectiveCamera, PlaneGeometry, Quaternion, SRGBColorSpace, Scene, ShadowMaterial, Vector3, WebGLRenderer, ACESFilmicToneMapping, DodecahedronGeometry, IcosahedronGeometry, OctahedronGeometry, TetrahedronGeometry, createCanvasElement } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as K from 'cannon-es';
import { DONUS, paraDus, sesCal, sesSec } from './ses.js';

const F = '-apple-system,system-ui,sans-serif';
/* üçgenleri aynı düzlemde birleştirip köşeleri sıralı çokgenler çıkarır */
function yuzler(geo) {
	const p = geo.toNonIndexed().attributes.position, V = [], F_ = [];
	const no = (v) => { let i = V.findIndex((q) => q.distanceTo(v) < 1e-3); if (i < 0) i = V.push(v) - 1; return i; };
	for (let i = 0; i < p.count; i += 3) {
		const t = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(p, i + k)), n = t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])).normalize(), id = t.map(no);
		let f = F_.find((q) => q.n.dot(n) > 0.999); if (!f) F_.push(f = { n, s: new Set() }); id.forEach((k) => f.s.add(k));
	}
	return { V, F: F_.map((f) => sirala(V, [...f.s], f.n)) };
}
function sirala(V, s, n) {
	const m = s.reduce((a, k) => a.add(V[k]), new Vector3()).divideScalar(s.length), u = V[s[0]].clone().sub(m).normalize(), w = n.clone().cross(u);
	return { n, m, v: s.sort((a, b) => { const A = V[a].clone().sub(m), B = V[b].clone().sub(m); return Math.atan2(A.dot(w), A.dot(u)) - Math.atan2(B.dot(w), B.dot(u)); }) };
}
function on() {
	const V = [...Array(10)].map((_, i) => new Vector3(Math.cos(i * Math.PI / 5), (i % 2 ? 1 : -1) * 0.105573, Math.sin(i * Math.PI / 5))); V.push(new Vector3(0, -1, 0), new Vector3(0, 1, 0));
	return { V, F: [...Array(10)].map((_, i) => { const s = [i, (i + 1) % 10, (i + 2) % 10, i % 2 ? 11 : 10], a = V[s[0]], n = V[s[2]].clone().sub(a).cross(V[s[3]].clone().sub(a)).normalize(); if (n.dot(a) < 0) n.negate(); const f = sirala(V, [...s], n); f.m = s.slice(0, 3).reduce((q, k) => q.add(V[k]), new Vector3()).divideScalar(3).lerp(V[s[3]], 0.25); f.ust = s[1]; return f; }) };
}
const SEKIL = { 4: () => yuzler(new TetrahedronGeometry(1.35)), 8: () => yuzler(new OctahedronGeometry(1.15)), 10: on, 12: () => yuzler(new DodecahedronGeometry(1.1)), 20: () => yuzler(new IcosahedronGeometry(1.2)) };
/* karşılıklı yüzlerin toplamı sabit */
function numarala(F_, d) {
	const o = Array(F_.length).fill(0); let k = d === 10 ? 0 : 1; const son = d === 10 ? 9 : d + 1, sira = [...F_.keys()].sort((a, b) => ((a * 7) % F_.length) - ((b * 7) % F_.length)), var_ = new Set();
	for (const i of sira) { if (var_.has(i)) continue; const j = F_.findIndex((f) => f.n.dot(F_[i].n) < -0.99); const ters = k % 2; o[i] = ters ? k : son - k; o[j] = ters ? son - k : k; var_.add(i).add(j); k++; }
	return o;
}
const onbellek = {};
function kaplama(boy, ciz) { const c = createCanvasElement(); c.width = c.height = boy; ciz(c.getContext('2d'), boy); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; }
const malzeme = (map, o = {}) => new MeshPhysicalMaterial({ map, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.3, ...o });

/* benekli altı yüzlü: köşeleri yuvarlak, benekler oyuk */
const BENEK = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
function alti() {
	const yuz = [1, 6, 2, 5, 3, 4], mat = yuz.map((n) => malzeme(kaplama(256, (g, b) => {
		g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, b, b);
		for (const [x, y] of BENEK[n]) { const r = n === 1 ? 36 : 25, X = b / 2 + x * 62, Y = b / 2 + y * 62, a = g.createLinearGradient(X - r, Y - r, X + r, Y + r); a.addColorStop(0, '#000'); a.addColorStop(1, n === 1 ? '#e0322f' : '#40434c'); g.beginPath(); g.arc(X, Y, r, 0, 7); g.fillStyle = a; g.fill(); g.beginPath(); g.arc(X, Y, r - 3, 0, 7); g.fillStyle = n === 1 ? '#c41f26' : '#15171c'; g.fill(); }
	})));
	const N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((v) => new Vector3(...v));
	return { geo: new RoundedBoxGeometry(1.55, 1.55, 1.55, 5, 0.24), mat, durus: (n) => { const i = yuz.indexOf(n); return [N[i], N[(i + 2) % 6]]; }, sekil: () => new K.Box(new K.Vec3(0.775, 0.775, 0.775)), oku: (up) => { let b = -2, i = 0; N.forEach((n, k) => { const q = n.dot(up); if (q > b) { b = q; i = k; } }); return [yuz[i], b]; } };
}
const PAH = 0.055;
function cokyuzlu(d, onluk) {
	const { V, F: Y } = SEKIL[d](), no = d === 4 ? null : numarala(Y, d), poz = [], nor = [], uv = [], n = Math.ceil(Math.sqrt(Y.length)), B = 192, kose = d === 4 ? V.map((_, i) => i + 1) : null;
	const doku = kaplama(n * B, (g) => {
		g.fillStyle = onluk ? '#1d4796' : '#a81428'; g.fillRect(0, 0, n * B, n * B); g.textAlign = 'center'; g.textBaseline = 'middle';
		Y.forEach((f, i) => {
			const up = V[f.ust ?? f.v[0]].clone().sub(f.m).normalize(), sag = up.clone().cross(f.n), R = Math.max(...f.v.map((k) => V[k].distanceTo(f.m))) * 1.06, cx = (i % n + 0.5) * B, cy = (Math.floor(i / n) + 0.5) * B, iz = (v) => { const q = v.clone().sub(f.m); return [q.dot(sag) / R * B / 2, q.dot(up) / R * B / 2]; };
			/* yüz, kenarlarından PAH kadar içeri çekilir */
			f.s = f.v.map((k, j) => { const v = V[k], a = V[f.v.at(j - 1)].clone().sub(v).normalize(), b = V[f.v[(j + 1) % f.v.length]].clone().sub(v).normalize(); return v.clone().addScaledVector(a.clone().add(b).normalize(), PAH / Math.sin(a.angleTo(b) / 2)); });
			f.k = f.s.map((v) => { const [x, y] = iz(v); return [(cx + x) / (n * B), 1 - (cy - y) / (n * B)]; });
			g.save(); g.translate(cx, cy);
			g.fillStyle = '#fff'; const yaz = (t, b) => { g.font = `700 ${b}px ${F}`; g.fillText(t, 0, 0); if (t === '6' || t === '9') g.fillRect(-b * 0.2, b * 0.42, b * 0.4, b * 0.07); };
			if (d === 4) f.v.forEach((k) => { const [x, y] = iz(V[k]); g.save(); g.translate(x * 0.5, -y * 0.5); g.rotate(Math.atan2(x, y)); yaz(String(kose[k]), 46); g.restore(); });
			else yaz(onluk ? String(no[i]) + '0' : String(no[i]), { 8: 66, 10: onluk ? 50 : 62, 12: 70, 20: 48 }[d]);
			g.restore();
		});
	});
	/* l: [yüz, köşe]; kenar ve köşe parçaları iki yanındaki yüzlerin yönünü taşır, ışık arada döner */
	const yelpaze = (l, k) => { for (let j = 1; j < l.length - 1; j++) for (const [f, v] of [l[0], l[j], l[j + 1]]) { const i = f.v.indexOf(v); poz.push(...f.s[i].toArray()); nor.push(...f.n.toArray()); uv.push(...(k ?? f.k[i])); } };
	for (const f of Y) {
		yelpaze(f.v.map((v) => [f, v]));
		f.v.forEach((a, j) => { const b = f.v[(j + 1) % f.v.length], g = Y.find((q) => q !== f && q.v.includes(a) && q.v.includes(b)); if (a < b) yelpaze([[f, a], [g, a], [g, b], [f, b]], f.k[j]); });
	}
	V.forEach((v, k) => { const l = Y.filter((f) => f.v.includes(k)), e = v.clone().normalize(), u = l[0].m.clone().sub(v).cross(e).normalize(), w = e.clone().cross(u), aci = (f) => Math.atan2(f.m.clone().sub(v).dot(w), f.m.clone().sub(v).dot(u)); yelpaze(l.sort((a, b) => aci(a) - aci(b)).map((f) => [f, k]), l[0].k[l[0].v.indexOf(k)]); });
	const geo = new BufferGeometry(); geo.setAttribute('position', new Float32BufferAttribute(poz, 3)); geo.setAttribute('normal', new Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
	/* n üste gelince: üstteki yön ve yazının başının baktığı yön */
	const durus = (n) => { if (d === 4) { const k = kose.indexOf(n), f = Y.find((q) => q.v.includes(k)); return [V[k].clone().normalize(), f.n.clone().negate()]; } const f = Y[no.indexOf(n)]; return [f.n, V[f.ust ?? f.v[0]].clone().sub(f.m)]; };
	return { geo, durus, mat: malzeme(doku), sekil: () => new K.ConvexPolyhedron({ vertices: V.map((v) => new K.Vec3(v.x, v.y, v.z)), faces: Y.map((f) => [...f.v]) }), oku: (up) => { let b = -2, i = 0; const s = d === 4 ? -1 : 1; Y.forEach((f, k) => { const q = f.n.dot(up) * s; if (q > b) { b = q; i = k; } }); return [d === 4 ? kose[V.findIndex((_, k) => !Y[i].v.includes(k))] : no[i], b]; } };
}
function para() {
	const yuz = (yazi) => kaplama(512, (g, b) => {
		const z = g.createRadialGradient(b * 0.4, b * 0.35, 20, b / 2, b / 2, b * 0.55); z.addColorStop(0, '#ffe9a8'); z.addColorStop(0.6, '#e0b04a'); z.addColorStop(1, '#a8772a'); g.fillStyle = z; g.fillRect(0, 0, b, b); g.translate(b / 2, b / 2); g.strokeStyle = '#8a5d1c'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 222, 0, 7); g.stroke();
		for (let i = 0; i < 72; i++) { g.save(); g.rotate(i * Math.PI / 36); g.fillStyle = '#8a5d1c'; g.beginPath(); g.arc(0, 238, 4, 0, 7); g.fill(); g.restore(); }
		g.fillStyle = '#7a4f14'; g.textAlign = 'center'; g.textBaseline = 'middle';
		if (yazi) { g.font = `800 230px ${F}`; g.fillText('1', 0, -28); g.font = `700 62px ${F}`; g.fillText('YAZI', 0, 128); } else { g.beginPath(); g.arc(-26, -36, 92, 0, 7); g.fill(); g.fillStyle = '#e3b550'; g.beginPath(); g.arc(4, -36, 74, 0, 7); g.fill(); g.fillStyle = '#7a4f14'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 16 : 40, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(60 + r * Math.cos(a), -36 + r * Math.sin(a)); } g.fill(); g.font = `700 62px ${F}`; g.fillText('TURA', 0, 128); }
	}), m = (t) => malzeme(t, { metalness: 0.75, roughness: 0.3, clearcoat: 0.3 });
	return { geo: new CylinderGeometry(1.45, 1.45, 0.2, 64), mat: [malzeme(null, { color: '#c4953c', metalness: 0.85, roughness: 0.35 }), m(yuz(true)), m(yuz(false))], sekil: () => new K.Cylinder(1.45, 1.45, 0.2, 24), oku: (up) => [up.y > 0 ? 1 : 0, Math.abs(up.y)] };
}
export const parca = (t) => (onbellek[t] ??= t === 'para' ? para() : t === 6 ? alti() : t === '10x' ? cokyuzlu(10, true) : cokyuzlu(t));

let ses = null;
/* para_don kaydındaki salınımların anı (sn): para masada kenarında dönerken görüntüsü sesiyle aynı anda salınır */
const SALIN = [-0.08, 0.027, 0.132, 0.237, 0.32, 0.41, 0.484, 0.556, 0.622, 0.691, 0.758, 0.807, 0.853, 0.912, 0.952, 0.994, 1.024, 1.064, 1.101, 1.133, 1.163, 1.193, 1.223, 1.253], YAT = 1.2;
const tur_ = (t) => { let i = 0; while (i < SALIN.length - 2 && t >= SALIN[i + 1]) i++; return i + (t - SALIN[i]) / (SALIN[i + 1] - SALIN[i]); };
/* her sekme kendi gücünde ve başka bir kayıtla duyulur */
const guc = (v, tam) => Math.min(1, Math.max(0.06, (v / tam) ** 1.25)), oyna = () => 0.94 + Math.random() * 0.12;
/** Kayıtları çağıran önceden çözer. kutu: tuvalin ekleneceği yer. tur: 4, 6, 8, 10, 12, 20, 100 veya 'para'. Değerler durunca döner; kapat() sahneyi siler. */
export function firlat(kutu, tur, adet, sesB = null, pay = { ust: 0, alt: 0 }) {
	ses = sesB;
	let sus = null, don = null;
	const w = kutu.clientWidth, h = kutu.clientHeight, r = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
	r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5)); r.setSize(w, h); r.shadowMap.enabled = true; r.shadowMap.type = PCFSoftShadowMap; r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = 1; kutu.append(r.domElement);
	const s = new Scene(), G = 10.4, D = G * h / w, fov = 26, H = D / 2 / Math.tan(fov * Math.PI / 360), cam = new PerspectiveCamera(fov, w / h, 1, H + 10), pm = new PMREMGenerator(r), od = new RoomEnvironment(), cevre = pm.fromScene(od, 0.03).texture;
	cam.position.set(0, H, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); s.environment = cevre; s.environmentIntensity = 0.3;
	const L = new DirectionalLight('#fff4e0', 2.7); L.position.set(-7, 17, -8); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); L.shadow.radius = 5; Object.assign(L.shadow.camera, { left: -G, right: G, top: D * 0.7, bottom: -D * 0.7, near: 1, far: 50 }); s.add(L, new AmbientLight('#ffffff', 0.5));
	const zem = new Mesh(new PlaneGeometry(G * 3, D * 3), new ShadowMaterial({ opacity: 0.5 })); zem.rotation.x = -Math.PI / 2; zem.receiveShadow = true; s.add(zem);
	const dn = new K.World({ gravity: new K.Vec3(0, -62, 0) }), mz = new K.Material(), mc = new K.Material(); dn.allowSleep = true; dn.solver.iterations = 16; dn.addContactMaterial(new K.ContactMaterial(mz, mc, { friction: 0.28, restitution: tur === 'para' ? 0.32 : 0.42 })); dn.addContactMaterial(new K.ContactMaterial(mz, mz, { friction: 0.1, restitution: 0.4 }));
	const duvar = (x, y, z, ax, ay) => { const b = new K.Body({ mass: 0, material: mc, shape: new K.Plane() }); b.position.set(x, y, z); b.quaternion.setFromEuler(ax, ay, 0); dn.addBody(b); };
	duvar(0, 0, 0, -Math.PI / 2, 0); duvar(-G / 2, 0, 0, 0, Math.PI / 2); duvar(G / 2, 0, 0, 0, -Math.PI / 2); duvar(0, 0, -D / 2 + pay.ust * G / w, 0, 0); duvar(0, 0, D / 2 - pay.alt * G / w, 0, Math.PI);
	const turler = [...Array(adet)].flatMap(() => (tur === 100 ? ['10x', 10] : [tur])), B = turler.length > 10 ? 0.72 : turler.length > 5 ? 0.85 : 1, R = (a) => (Math.random() - 0.5) * a;
	const z = turler.map((t, i) => {
		const p = parca(t), m = new Mesh(p.geo, p.mat), b = new K.Body({ mass: 1, material: mz, linearDamping: 0.12, angularDamping: 0.14, allowSleep: true, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.25 }); let g = p.sekil();
		m.scale.setScalar(B); m.castShadow = true; m.receiveShadow = true;
		if (B !== 1) g = g instanceof K.Box ? new K.Box(g.halfExtents.scale(B)) : g instanceof K.Cylinder ? g : new K.ConvexPolyhedron({ vertices: g.vertices.map((v) => v.scale(B)), faces: g.faces });
		b.addShape(g); b.position.set(((i % 3) - 1) * 2.7 * B + R(0.5), 9 + Math.floor(i / 3) * 3 + R(1), D * 0.12 + R(1.5)); b.quaternion.setFromEuler(R(6.28), R(6.28), R(6.28)); b.velocity.set(R(9), -6, -13 - Math.random() * 9); b.angularVelocity.set(R(34), R(24), R(34));
		if (tur === 'para') { b.position.set(R(2), 4, D * 0.08); b.velocity.set(R(3), 24, -5); b.quaternion.setFromEuler(Math.random() < 0.5 ? 0 : Math.PI, R(6.28), 0); b.angularVelocity.set(28 + Math.random() * 11, R(3), R(5)); }
		let son = 0; b.addEventListener('collide', (e) => {
			const v = Math.abs(e.contact.getImpactVelocityAlongNormal()), n = performance.now(); if (v < 1.6 || n - son < 45) return; son = n;
			if (tur !== 'para') { const zara = e.body.mass > 0; if (!zara || b.id < e.body.id) sesCal(ses, sesSec(zara ? 'zarzar_' : 'zar_'), { g: guc(v, zara ? 20 : 26) * (adet > 4 ? 0.7 : 0.95), hiz: oyna() * (B < 1 ? 1.06 : 1) }); return; }
			if (!don) { sus?.(); sus = paraDus(ses); don = { t: -DONUS }; }
		});
		dn.addBody(b); s.add(m); return { b, m, p, t, it: 0 };
	});
	let af = 0, once = 0, sure = 0, bit = null, dur = false; const up = new Vector3(), q = new K.Vec3();
	const oku = (x) => { if (x.t === 'para') { x.b.quaternion.vmult(new K.Vec3(0, 1, 0), q); up.set(0, q.y, 0); } else { x.b.quaternion.inverse().vmult(new K.Vec3(0, 1, 0), q); up.set(q.x, q.y, q.z); } return x.p.oku(up); };
	/* Para ilk vuruştan sonra fizikten alınır: üstte kalan yüzüyle kenarında döner, eğimi azalır ve yatar. Hangi yüzün geleceği atışın kendisinden çıkar, başlangıç yüzü yarı yarıyadır. */
	const Y1 = new Vector3(0, 1, 0), masada = (b, dt) => {
		don.t += dt; if (don.t < 0) return;
		if (!don.q0) {
			const q0 = don.q0 = new Quaternion().copy(b.quaternion), n = Y1.clone().applyQuaternion(q0); if (n.y < 0) n.negate();
			don.yat = new Quaternion().setFromUnitVectors(n, Y1).multiply(q0); don.f = Math.atan2(n.z, n.x); don.p = new Vector3().copy(b.position); don.v = [b.velocity.x, b.velocity.z];
			b.type = K.Body.KINEMATIC; b.mass = 0; b.updateMassProperties(); b.velocity.setZero(); b.angularVelocity.setZero();
		}
		const t = don.t, a = 0.52 * Math.max(0, 1 - t / YAT) ** 0.75, f = don.f + 2 * Math.PI * (tur_(t) - tur_(0)), g = Math.min(1, t / 0.09), k = (1 - Math.exp(-5 * t)) / 5, sinir = (v, m) => Math.max(-m, Math.min(m, v));
		const hedef = new Quaternion().setFromAxisAngle(up.set(Math.sin(f), 0, -Math.cos(f)), a).multiply(don.yat), e = don.q0.clone().slerp(hedef, g);
		b.quaternion.set(e.x, e.y, e.z, e.w); b.position.set(sinir(don.p.x + don.v[0] * k, G / 2 - 1.6), don.p.y + (1.45 * Math.sin(a) + 0.1 * Math.cos(a) - don.p.y) * g, don.p.z + don.v[1] * k);
	};
	const kare = (n) => {
		if (dur) return; af = window.requestAnimationFrame(kare); const dt = Math.min(0.12, once ? (n - once) / 1000 : 0.016); once = n;
		if (bit) { dn.step(1 / 120, dt, 15); sure += dt; if (don) masada(z[0].b, dt); }
		for (const x of z) { x.m.position.copy(x.b.position); x.m.quaternion.copy(x.b.quaternion); }
		r.render(s, cam);
		if (!bit) { window.cancelAnimationFrame(af); return; }
		if ((don ? don.t > YAT + 0.12 : sure > 0.6) && z.every((x) => x.b.sleepState === K.Body.SLEEPING || x.b.velocity.length() + x.b.angularVelocity.length() < 0.12) || sure > 7) {
			const e = z.filter((x) => oku(x)[1] < 0.985 && x.it < 4);
			if (e.length && sure < 7) { for (const x of e) { x.it++; x.b.wakeUp(); x.b.velocity.set(R(6), 9, R(6)); x.b.angularVelocity.set(R(16), R(8), R(16)); } sure = 0.1; return; }
			const d = z.map((x) => oku(x)[0]), o = tur === 100 ? [...Array(adet)].map((_, i) => d[i * 2] * 10 + d[i * 2 + 1] || 100) : tur === 10 ? d.map((x) => x || 10) : d, f = bit; bit = null; f(o);
		}
	};
	if (tur === 'para') sus = sesCal(ses, 'para_at');
	const sonuc = new Promise((ok) => { bit = ok; }); af = window.requestAnimationFrame(kare);
	return { sonuc, kapat() { dur = true; sus?.(); bit = null; window.cancelAnimationFrame(af); cevre.dispose(); pm.dispose(); od.dispose?.(); r.dispose(); r.forceContextLoss(); r.domElement.remove(); } };
}
