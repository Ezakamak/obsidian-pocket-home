/* Obsidian'ın alt çubuğu ve tam ekran kapları, aynı anda birden çok Pocket Home sekmesi açıkken; ayarlardaki ve düzenlemedeki anahtar; maç kartında takım adları.
 * Arka plandaki sekme öndekinin gizlediği çubuğu geri getirmez. Önce: npm run build && node test/tarayici/kur.mjs */
require('./ortak.cjs')(async ({ ac, iyi }) => {
	/* sekme: 1 ya da 2 önde, 0: önde not var. Obsidian arkadaki sekmeyi display:none yapar. */
	const one = (p, n) => p.evaluate((n) => { document.querySelector('#yaprak').style.display = n === 1 ? '' : 'none'; if (globalThis.KAP2) KAP2.style.display = n === 2 ? '' : 'none'; }, n);
	const cubuk = (p) => p.evaluate(() => getComputedStyle(document.querySelector('.mobile-navbar')).display !== 'none');
	/* iki saniye boyunca her 50 ms'de bir: çubuk hiç göründü mü */
	const izle = async (p, ne = cubuk) => { const s = new Set(); for (let i = 0; i < 40; i++) { await p.ilerlet(50); s.add(await ne(p)); } return [...s]; };
	const kirpar = (p) => p.evaluate(() => document.querySelector('#kap').classList.contains('ph-tam'));
	const anahtar = (p, v) => p.evaluate((v) => { SEKME.display(); const e = SEKME.containerEl.querySelector('[data-ad="Obsidian çubuğunu gizle"] input'); if (!e) return 'anahtar yok'; e.value = v; e.oninput(); return 'var'; }, v);

	await Promise.all([async () => {
		const p = await ac({ araclar: ['liste'] });
		iyi('başta çubuk var', await cubuk(p));
		const ust = () => p.evaluate(() => document.querySelector('.orb').getBoundingClientRect().bottom <= document.querySelector('.mobile-navbar').getBoundingClientRect().top);
		iyi('düğme çubuğun üstünde', await ust());
		iyi('ayarlarda anahtar', await anahtar(p, '1'), 'var'); await p.ilerlet(50); iyi('ayardan hemen gizlenir', await cubuk(p), false); iyi('kaydedilir', (await p.ayar()).cubukGizle, '1');
		await anahtar(p, ''); await p.ilerlet(50); iyi('ayardan geri gelir', [await cubuk(p), await ust()], [true, true]);
		await p.evaluate(() => { const y = [...document.querySelectorAll('.sd')].find((e) => e.textContent.includes('Düzenle')); y.click(); }); await p.ilerlet(600);
		await p.bas('[data-cbk]'); iyi('düzenlemeden gizlenir', [await cubuk(p), await p.evaluate(() => document.querySelector('[data-cbk]').getAttribute('aria-pressed')), (await p.ayar()).cubukGizle], [false, 'true', true]);
		await anahtar(p, ''); await p.ilerlet(50); iyi('düzenlerken ayardan değişince', await p.evaluate(() => [document.querySelector('[data-cbk]').getAttribute('aria-pressed'), document.querySelector('.c').classList.contains('gz')]), ['false', false]); await anahtar(p, '1'); await p.ilerlet(50);
		await p.bas('[data-cbk]'); iyi('düzenlemeden geri gelir', [await cubuk(p), await p.evaluate(() => document.querySelector('[data-cbk]').getAttribute('aria-pressed'))], [true, 'false']); await p.close();
	}, async () => {
		const p = await ac({ araclar: ['liste'] }); await p.evaluate(() => { E.ayar.cubukGizle = true; E.ayarDegisti(); }); await p.ilerlet(800);
		await p.ikinci(); await p.evaluate(() => document.querySelector('#kap').append(KAP2)); await one(p, 2); await p.ilerlet(800); iyi('arkada ikinci sekme varken', await izle(p), [false]); iyi('kaplar kırpmaz', await izle(p, kirpar), [true]);
		await one(p, 1); await p.ilerlet(750); iyi('öbür sekmeye geçince', [await izle(p), await izle(p, kirpar)], [[false], [true]]);
		await one(p, 0); await p.ilerlet(1500); iyi('öne not gelince', [await izle(p), await izle(p, kirpar)], [[true], [false]]);
		await one(p, 1); await p.ilerlet(750); await p.evaluate(() => YAPRAK2.view.onClose().then(() => { globalThis.YAPRAK2 = null; })); iyi('arkadaki kapanınca', [await izle(p), await izle(p, kirpar)], [[false], [true]]);
		await p.evaluate(() => O.app.workspace.yaprak.view.onClose().then(() => { O.app.workspace.yaprak = null; })); iyi('öndeki kapanınca', [await cubuk(p), await kirpar(p)], [true, false]); await p.close();
	}, async () => {
		/* adlar kartın içinde, kendi sütununda ve saatten küçük */
		const mac = (a, b, canli) => `(u) => (u.includes('espn') ? { leagues: [{ name: 'Süper Lig' }], events: [{ id: 2, uid: 's:600~l:700~e:2', date: '2027-01-15T17:00:00Z', status: { type: { ${canli ? "state: 'in', shortDetail: \"63'\"" : "state: 'pre', shortDetail: ''"} } }, competitions: [{ competitors: [{ homeAway: 'home', score: '10', team: { shortDisplayName: '${a}', abbreviation: 'AAA' } }, { homeAway: 'away', score: '2', team: { shortDisplayName: '${b}', abbreviation: 'BBB' } }] }] }] } : undefined)`;
		for (const [a, b, lig = 'tur.1', canli = false] of [['Gaziantep', 'Galatasaray'], ['Fatih Karagümrük', 'Gençlerbirliği'], ['Türkiye', 'Galatasaray', 'uefa.euroq'], ['Gaziantep', 'Galatasaray', 'uefa.wchampions', true]]) for (const boy of ['w', 's']) {
			const p = await ac({ zaman: '2027-01-01T20:26:00+03:00', araclar: ['mac', 'zar'], yerlesim: [['mac', boy], ['zar', 's']], cevap: mac(a, b, canli), ligler: [lig] });
			await p.ilerlet(3000);
			for (const en of [320, 375, 430]) { await p.setViewportSize({ width: en, height: 852 }); /* ekran yeni genişliği öğrensin */ for (let i = 0; i < 40 && !(await p.evaluate((en) => document.querySelector('.c').style.getPropertyValue('--cw') === String(en), en)); i++) { await p.waitForTimeout(50); await p.ilerlet(50); } iyi(`maç ${boy} ${en} ${lig} ${b}`, await p.evaluate((canli) => {
				const o = [], k = document.querySelector('.wd[data-k=mac] .go'), R = k.getBoundingClientRect(), g = document.createTreeWalker(k, 4), L = [];
				for (let n = g.nextNode(); n; n = g.nextNode()) { if (!n.data.trim()) continue; const r = document.createRange(); r.selectNodeContents(n); const ss = new Set([...r.getClientRects()].map((c) => c.top)).size; if (ss > n.data.trim().split(' ').length) o.push('bölündü ' + n.data); const alt = n.parentElement.matches('small') ? n.parentElement.getBoundingClientRect().bottom : 1e9; for (const c of r.getClientRects()) if (/* üç noktadan sonrası çizilmez */ c.top < alt - 3) L.push([n.data, { left: c.left, right: c.right, top: c.top + c.height * 0.2, bottom: c.bottom - c.height * 0.2 }, +getComputedStyle(n.parentElement).fontSize.slice(0, -2)]); }
				if (!L.length) o.push('boş'); /* logosu olmayan takımın armasında kısaltması */ const ar = [...k.querySelectorAll('.mck-l text')].map((e) => e.textContent).join(); if (ar !== 'AAA,BBB') o.push('arma ' + ar); if (canli && !(parseFloat(getComputedStyle(k.querySelector('.lv'), '::before').width) > 4)) o.push('canlı noktası yok'); if (!(canli ? /10 - 2/ : /20:00/).test(k.innerText)) o.push('maç yok: ' + k.innerText.slice(0, 60));
				for (const [m, c, f] of L) { if (c.left < R.left + 5 || c.right > R.right - 5 || c.top < R.top + 4 || c.bottom > R.bottom - 4) o.push('kenarda ' + m); if (!/20:00|10 - 2/.test(m) && f > 20) o.push(`${m} ${f} px`); }
				for (const [i, [m, a]] of L.entries()) for (const [n, b] of L.slice(i + 1)) if (m !== n && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) o.push(`${m} ile ${n} üst üste`);
				return o;
			}, canli), []); if (process.env.RESIM) await (await p.$('.wd[data-k=mac]')).screenshot({ path: `test/cikti/mac_${boy}_${en}_${lig}_${b.slice(0, 3)}.png` }); }
			await p.close();
		}
	}, async () => {
		/* saat kartında süre halkanın ortasında; aynı renkli armalar birbirinin kalıbını kullanmaz */
		const p = await ac({ araclar: ['zaman', 'liste'], yerlesim: [['zaman', 's'], ['liste', 's']] }); await p.git('arac:zaman'); const q = await p.evaluate(() => { const e = [...document.querySelectorAll('.ci button')].find((x) => /Başlat/.test(x.ariaLabel || x.textContent)); e?.click(); return !!e; }); await p.ilerlet(1500); await p.evaluate(() => document.querySelector('.orb').click()); await p.ilerlet(800);
		iyi('süre halkanın ortasında', [q, await p.evaluate(() => { const o = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, t = document.querySelector('.wd[data-k=zaman] .mt'); if (!t) return 'süre yok'; const r = document.createRange(); r.selectNodeContents(t); const a = o(r), b = o(document.querySelector('.wd[data-k=zaman] .mk')); return Math.abs(a[0] - b[0]) < 2 && Math.abs(a[1] - b[1]) < 3; })], [true, true]); if (process.env.RESIM) await (await p.$('.wd[data-k=zaman]')).screenshot({ path: 'test/cikti/saat.png' }); await p.close();
	}].map((f) => f().catch((e) => iyi('bölüm', e.message.split('\n')[0]))));
});
