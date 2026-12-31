/* Metronom ve akort ekranı, gerçek saatle: sarkaç sesle birlikte mi, yenilenince sıçrıyor mu, ölçü, vurgu, sürükleme, bozuk kayıt, küçük ekran, İngilizce, Hareketi Azalt.
 * Mikrofona elle akort edilen bir tel verilir: La, 30 sent pesten yavaşça tama gelir. RESIM=1 ile test/cikti/r*.png çizer.
 * Önce: npm run build && node test/tarayici/kur.mjs */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), K = process.cwd() + '/', T = { js: 'text/javascript', css: 'text/css', html: 'text/html', webp: 'image/webp' };
const SR = 48000, n = SR * 12, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
/* 0-7 sn: burgu çevrilir, sent -30'dan 0'a kıvrıla kıvrıla çıkar; 7-12 sn: tam. Tel 1,7 sn'de bir yeniden çalınır. */
const sent = (t) => (t > 7 ? 0 : -30 * (1 - t / 7) ** 1.2 + 3 * Math.sin(t * 3.1) * (1 - t / 7));
for (let i = 0, f = 0; i < n; i++) { const s = i / SR, t = s % 1.7; f += 2 * Math.PI * 220 * 2 ** (sent(s) / 1200) / SR; let v = 0; for (let k = 1; k < 12; k++) v += Math.abs(Math.sin(k * 0.53)) / k * Math.sin(k * f) * Math.exp(-t * (0.9 + k * 0.14)); b.writeInt16LE(Math.round(v * 5200 * Math.min(1, t * 200)), 44 + i * 2); }
fs.writeFileSync(K + 'test/cikti/tel_akort.wav', b);
const s = http.createServer((q, r) => { const u = q.url.split('?')[0], f = u === '/styles.css' ? K + 'styles.css' : K + 'test/cikti' + (u === '/' ? '/index.html' : u); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(d || ''); }); });
s.listen(0, async () => {
	const hata = []; let kotu = 0; setTimeout(() => { console.log('SÜRE', hata); process.exit(3); }, 57000);
	const iyi = (ad, a, x = true) => { const o = JSON.stringify(a) === JSON.stringify(x); if (!o) kotu++; console.log(o ? 'ok  ' : 'HATA', ad, o ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(x)); };
	const br = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-file-for-fake-audio-capture=' + K + 'test/cikti/tel_akort.wav'] });
	const ac = async ({ en = 393, boy = 852, dil = 'tr', veri = {}, arac = 'metro', sakin = false } = {}) => {
		const x = await br.newContext({ viewport: { width: en, height: boy }, isMobile: en < 1000, hasTouch: en < 1000, permissions: ['microphone'], reducedMotion: sakin ? 'reduce' : 'no-preference' }), p = await x.newPage();
		p.on('pageerror', (e) => hata.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_/.test(m.text())) hata.push(m.text()); });
		await p.addInitScript(() => {
			globalThis.CALAN = []; globalThis.TITRE = []; navigator.vibrate = (q) => { TITRE.push(q); return true; };
			const q = AudioBufferSourceNode.prototype, c = q.start; q.start = function (ne = 0, o = 0) { globalThis.AC_ = this.context; CALAN.push({ ne, guclu: this.playbackRate.value > 1.1 }); return c.call(this, ne, o); };
			globalThis.aciOku = () => { const e = document.querySelector('.ritim-c'), m = /rotate\((-?[\d.]+)deg/.exec(e?.style.transform ?? ''); return m ? +m[1] : 0; };
			/* sarkacın her yeni açısını, yazıldığı andaki ses saatiyle kaydeder; makine yavaşken de ölçüm kaymaz */
			globalThis.izle = (ms) => new Promise((ok) => { const l = [], g = new MutationObserver(() => l.push([AC_.currentTime - (AC_.outputLatency || AC_.baseLatency || 0), aciOku(), performance.now()])); g.observe(document.querySelector('.ritim-c'), { attributes: true }); setTimeout(() => { g.disconnect(); ok(l); }, ms); });
		});
		await p.goto(`http://localhost:${s.address().port}/`);
		await p.evaluate(async ([dil, veri, arac]) => { document.querySelector('#kap').style.paddingTop = innerWidth > innerHeight ? 0 : '59px'; globalThis.VERI = { surum: 2, dil, araclar: ['metro', 'akort'], yerlesim: [['metro', 's'], ['akort', 's']], veri }; const e = new P(); globalThis.E = e; await e.onload(); await e.ac(); await e.ac('arac:' + arac); }, [dil, veri, arac]);
		await p.waitForTimeout(350);
		p.bas = (q) => p.evaluate((q) => { const e = document.querySelector(q); if (!e) throw Error('yok ' + q); e.click(); }, q);
		p.yazi = (q) => p.evaluate((q) => document.querySelector(q)?.textContent ?? 'YOK', q);
		p.yenile = () => p.evaluate(() => { document.activeElement?.blur?.(); O.app.workspace.yaprak.view.yenile(); });
		p.duzgun = () => p.evaluate(() => { const o = [], k = document.querySelector('.ci'), r0 = k.getBoundingClientRect(); if (k.scrollWidth - k.clientWidth > 1) o.push('taşma ' + (k.scrollWidth - k.clientWidth)); for (const e of k.querySelectorAll('button,input')) { const r = e.getBoundingClientRect(); if (!r.width || e.closest('.ak-c')) continue; if (r.right > r0.right + 1 || r.left < r0.left - 1) o.push('dışarıda ' + (e.ariaLabel || e.textContent)); if (r.height < 38) o.push('küçük ' + (e.ariaLabel || e.textContent)); } if (/undefined|NaN|\[object|\{\d\}/.test(k.innerText)) o.push('bozuk yazı'); return o; });
		p.gorunur = (q) => p.evaluate((q) => { const l = [...document.querySelectorAll(q)], r = l.at(-1).getBoundingClientRect(), k = document.querySelector('.cs').getBoundingClientRect(); return r.bottom <= k.bottom + 1; }, q);
		p.ciz = async (ad) => { if (process.env.RESIM) await p.screenshot({ path: `test/cikti/${ad}.png` }); };
		return p;
	};

	/* metronom: ses ve sarkaç */
	const A = async () => {
		const p = await ac({ veri: { mt: { b: 120, on: true } } });
		iyi('eski kayıt açılır, çalmadan başlar', [await p.yazi('[data-bpm]'), await p.yazi('[data-t2=mtg]'), await p.evaluate(() => [document.querySelectorAll('.ritim-v button').length, document.querySelector('[data-t2=mto][aria-selected=true]').textContent, document.querySelectorAll('.ritim-v [aria-pressed=true]').length])], ['120', 'Başlat', [4, '4/4', 1]]);
		await p.bas('[data-t2=mtg]'); await p.waitForFunction(() => CALAN.length > 1);
		const l = p.evaluate(() => izle(2600)); await p.waitForTimeout(900);
		/* çalarken arka plan yenilemesi */
		const ayni = await p.evaluate(() => { const e = document.querySelector('.ritim-c'), a = aciOku(); O.app.workspace.yaprak.view.yenile(); return [e === document.querySelector('.ritim-c'), Math.abs(aciOku() - a) < 1e-6]; });
		iyi('yenilenince sarkaç aynı öğe, aynı yerde', ayni, [true, true]);
		const k = await l, vurus = await p.evaluate(() => CALAN.map((q) => q.ne)), gecis = [], ort = (l) => l.sort((a, b) => a - b)[l.length >> 1], fark = ort(k.map((q) => q[0] - q[2] / 1e3)); let atla = 0; k.forEach((q) => { q[0] = q[2] / 1e3 + fark; });
		for (let i = 1; i < k.length; i++) { const [t0, a0, s0] = k[i - 1], [t1, a1, s1] = k[i]; if (a0 * a1 < 0) gecis.push(t0 + (t1 - t0) * a0 / (a0 - a1)); atla = Math.max(atla, Math.abs(a1 - a0) / Math.max(12, s1 - s0)); }
		const sapma = gecis.map((g) => Math.min(...vurus.map((v) => Math.abs(v - g))));
		iyi('sarkaç her vuruşta ortadan geçer (30 ms içinde)', [gecis.length >= 4, sapma.every((q) => q < 0.03)], [true, true]); console.log('     sapma ms', sapma.map((q) => Math.round(q * 1e3)).join(' '), 'kare', k.length);
		/* 120'de en hızlı an 36° × π × 2 vuruş/sn = 0,23°/ms */
		iyi('kareler arası sıçrama yok', atla < 0.45); if (atla >= 0.45) console.log('     ', atla);
		iyi('titreşim: güçlü vuruş uzun', await p.evaluate(() => [TITRE.includes(16), TITRE.includes(7)]), [true, true]); await p.ciz('r0');
		await p.bas('[data-a2="3/4"]'); await p.waitForTimeout(700); await p.bas('[data-t2=mtv][data-a2="1"]'); await p.evaluate(() => { CALAN.length = 0; }); await p.waitForTimeout(3900);
		const g = await p.evaluate(() => CALAN.slice(1, 7).map((q) => +q.guclu).join('')); iyi('3/4, ilk iki vuruş vurgulu', '110110110'.includes(g) && g.length === 6); if (!'110110110'.includes(g)) console.log('     ', g);
		await p.evaluate(() => E.ac('arac')); await p.waitForTimeout(200); await p.evaluate(() => { CALAN.length = 0; }); await p.waitForTimeout(700); iyi('ekrandan çıkınca susar', await p.evaluate(() => CALAN.length), 0);
		await p.evaluate(() => E.ac('arac:metro')); await p.waitForTimeout(300); iyi('dönünce durmuş, ölçü ve vurgu duruyor', [await p.yazi('[data-t2=mtg]'), await p.evaluate(() => [...document.querySelectorAll('.ritim-v button')].map((e) => +(e.ariaPressed === 'true')).join('')), await p.evaluate(() => aciOku())], ['Başlat', '110', 0]);
	};
	/* metronom: hız ve bozuk kayıt */
	const B = async () => {
		const p = await ac({ veri: { mt: { b: 'x', o: '9/8', v: { '4/4': 'zz' } } } });
		iyi('bozuk kayıt düzelir', [await p.yazi('[data-bpm]'), await p.evaluate(() => document.querySelectorAll('.ritim-v button').length)], ['100', 4]);
		const r = await p.evaluate(() => { const q = document.querySelector('.ritim-s').getBoundingClientRect(); return [q.x + q.width / 2 + 60, q.y + q.height / 2]; }), y = () => p.evaluate(() => document.querySelector('.ritim-c u').getBoundingClientRect().top), y0 = await y();
		await p.mouse.move(...r); await p.mouse.down(); await p.mouse.move(r[0], r[1] + 15, { steps: 4 });
		await p.evaluate(() => O.app.workspace.yaprak.view.yenile()); await p.mouse.move(r[0], r[1] + 30, { steps: 4 }); await p.waitForTimeout(200);
		const b1 = +(await p.yazi('[data-bpm]')), y1 = await y(); await p.mouse.up();
		iyi('aşağı sürükleyince ağırlık parmakla iner, hız artar', [b1 > 120 && b1 < 200, Math.abs(y1 - y0 - 30) < 6], [true, true]); if (!(Math.abs(y1 - y0 - 30) < 6)) console.log('     ', b1, y1 - y0);
		await p.mouse.move(r[0], r[1] - 80); await p.waitForTimeout(60); iyi('bırakınca durur, çalmaya başlamaz', [+(await p.yazi('[data-bpm]')), await p.yazi('[data-t2=mtg]')], [b1, 'Başlat']);
		await p.mouse.click(...r); await p.waitForTimeout(150); const c1 = await p.yazi('[data-t2=mtg]'); await p.mouse.click(...r); await p.waitForTimeout(100); iyi('sahneye dokununca başlar, durur', [c1, await p.yazi('[data-t2=mtg]'), +(await p.yazi('[data-bpm]'))], ['Durdur', 'Başlat', b1]);
		await p.evaluate(() => { const e = document.querySelector('[data-bpmr]'); e.value = 60; e.dispatchEvent(new Event('input', { bubbles: true })); }); iyi('kaydırıcı', [await p.yazi('[data-bpm]'), await p.yazi('[data-bpa]')], ['60', 'Adagio']);
		for (let i = 0; i < 25; i++) await p.bas('[data-t2=mbp][data-a2="-1"]'); iyi('alt sınır', await p.yazi('[data-bpm]'), '40');
		await p.evaluate(async () => { for (let i = 0; i < 5; i++) { document.querySelector('[data-t2=mtt]').click(); await new Promise((q) => setTimeout(q, 500)); } }); const d = +(await p.yazi('[data-bpm]')); iyi('dokunarak bulma', d > 108 && d < 124);
		for (const o of ['2/4', '6/8']) { await p.bas(`[data-a2="${o}"]`); iyi(o, await p.evaluate(() => document.querySelectorAll('.ritim-v button').length), +o[0]); }
		await p.waitForTimeout(1000); iyi('kayıt küçük', await p.evaluate(() => [VERI.veri.mt.o, VERI.veri.mt.b, JSON.stringify(VERI.veri.mt).length < 120]), ['6/8', d, true]);
	};
	/* boylar, dil, hareketi azalt */
	const C = async () => {
		for (const [en, boy, dil] of [[393, 852, 'tr'], [320, 568, 'en'], [852, 393, 'tr'], [1280, 800, 'en']]) {
			const p = await ac({ en, boy, dil, veri: { mt: { b: 72, o: '6/8' }, ak: { c: 'gitar' } } }); iyi(`metronom ${en}x${boy} ${dil}`, await p.duzgun(), []); if (boy !== 568) iyi('  başlat düğmesi görünür', await p.gorunur('[data-t2=mtg]')); await p.ciz(`rm${en}`);
			await p.evaluate(() => E.ac('arac:akort')); await p.waitForTimeout(300); iyi(`akort ${en}x${boy} ${dil}`, await p.duzgun(), []); if (boy !== 568) iyi('  altı tel görünür', await p.gorunur('.ak-t button span')); await p.ciz(`ra${en}`); await p.context().close();
		}
		const p = await ac({ sakin: true }); await p.bas('[data-t2=mtg]'); await p.waitForFunction(() => CALAN.length > 2); const k = await p.evaluate(() => izle(700)); iyi('hareketi azalt: sarkaç durur, vuruşlar yanar', [k.every((q) => q[1] === 0), await p.evaluate(() => [aciOku(), document.querySelectorAll('.ritim-v .on').length])], [true, [0, 1]]); await p.context().close();
	};
	/* akort: tel, ibre, iz */
	const D = async () => {
		const p = await ac({ arac: 'akort', veri: { ak: { c: 'gitar', d: {}, la: 440, k: 0, izin: false } } }); await p.bas('[data-t2=akm]'); await p.waitForFunction(() => /sent pes, teli ger/.test(document.querySelector('.ak-soz').textContent), null, { timeout: 9000 });
		await p.bas('[data-a2=baglama]'); await p.waitForFunction(() => document.querySelectorAll('.ak-t .su').length === 1, null, { timeout: 5000 }); await p.waitForFunction(() => /M0 22H100/.test(document.querySelector('.ak-tel path:last-child').getAttribute('d')) && document.querySelector('.ak-t .su'), null, { timeout: 6000 });
		iyi('yalnız çalan tel titreşir', await p.waitForFunction(() => [...document.querySelectorAll('.ak-tel path:last-child')].map((e) => (/M0 22H100/.test(e.getAttribute('d')) ? 0 : 1)).join('') === '00001', null, { timeout: 5000 }).then(() => true, () => false));
		const k = await p.evaluate(() => new Promise((ok) => { const l = [], b0 = performance.now(), f = () => { const q = /translateX\((-?[\d.]+)%/.exec(document.querySelector('.ak-ibre').style.transform); if (q) l.push(+q[1]); if (performance.now() - b0 < 1200) requestAnimationFrame(f); else ok(l); }; f(); })); iyi('ibre bir karede sıçramaz', k.every((q, i) => !i || Math.abs(q - k[i - 1]) < Math.max(4, 0.6 * (Math.max(...k) - Math.min(...k)))));
		await p.waitForTimeout(500); await p.ciz('r1');
		const z = await p.evaluate(() => { const a = document.querySelector('.ak-ad').textContent, d = () => document.querySelector('.ak-son').getAttribute('d'), o = d(), h = document.querySelector('.ak').dataset.h; O.app.workspace.yaprak.view.yenile(); return [a, o.split(/[ML]/).length > 25, document.querySelector('.ak-ad').textContent === a, document.querySelector('.ak').dataset.h === h]; }); iyi('iz ölçümlerden, yenilenince nota yerinde', z, ['La3', true, true, true]);
		await p.waitForSelector('.ak-t .ta', { timeout: 14000 }); await p.waitForTimeout(900); iyi('akort tutunca tek titreşim, işaret', await p.evaluate(() => [TITRE.filter((q) => q === 12).length, getComputedStyle(document.querySelector('.ak-t .ta .i')).opacity]), [1, '1']); await p.ciz('r2');
		await p.evaluate(() => E.ac('arac')); await p.waitForTimeout(300); await p.evaluate(() => { globalThis.KARE = 0; const f = requestAnimationFrame; globalThis.requestAnimationFrame = (q) => { if (/ak-ibre/.test(q)) KARE++; return f(q); }; }); await p.waitForTimeout(400); iyi('çıkınca çizim durur', await p.evaluate(() => KARE), 0);
	};
	await Promise.all([A, B].map((f) => f().catch((e) => hata.push(e.message.split('\n').slice(0, 2).join(' | '))))); for (const f of [D, C]) await f().catch((e) => hata.push(e.message.split('\n').slice(0, 2).join(' | ')));
	console.log('hatalar', hata); process.exit(kotu || hata.length ? 1 : 0);
});
