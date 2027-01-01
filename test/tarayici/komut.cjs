/* Kısayollar: öbür eklentilerin komutlarını seçme, çalıştırma, adlandırma, sıralama, kaldırıp geri alma, kapanan eklenti, ana ekran kartı.
 * Komutlar taklittir (test/tarayici/obsidian.ts app.commands). Önce: npm run build && node test/tarayici/kur.mjs */
require('./ortak.cjs')(async ({ ac, iyi }) => {
	/* CALISTI: çalışan komutlar; her birinde o anda bizim sayfamız açık mıydı */
	const kur = (p) => p.evaluate(() => {
		const A = O.app, f = (id) => () => (globalThis.CALISTI ??= []).push([id, !!document.querySelector('.c.s')]), svg = '<svg viewBox="0 0 24 24" class="svg-icon" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12h16"></path></svg>';
		globalThis.SIMGE = { pencil: svg };
		A.plugins.manifests = { 'obsidian-excalidraw-plugin': { name: 'Excalidraw' }, quickadd: { name: 'QuickAdd' }, omnisearch: { name: 'Omnisearch' }, kotu: { name: '<b>Kötü</b>' } };
		const K = [['obsidian-excalidraw-plugin:new', 'Excalidraw: Create new drawing', { icon: 'pencil' }], ['quickadd:runQuickAdd', 'QuickAdd: Run QuickAdd'], ['omnisearch:show-modal', 'Omnisearch: Vault search', { icon: 'yok' }], ['omnisearch:infile', 'Omnisearch: In-file search', { editorCallback() {} }], ['omnisearch:pane', 'Omnisearch: Open pane', { checkCallback: () => false }], ['kotu:x', '<b>Kötü</b>: <img src=x onerror=alert(1)>'], ['kotu:hata', '<b>Kötü</b>: Patlar', { callback() { throw Error('patladı'); } }], ['pocket-home:open', 'Pocket Home: Aç'], ['switcher:open', 'Quick switcher: Open quick switcher']];
		A.commands.commands = Object.fromEntries(K.map(([id, name, o]) => [id, { id, name, ...(o?.editorCallback || o?.checkCallback ? {} : { callback: f(id) }), ...o }]));
	});
	const cal = (p) => p.evaluate(() => (globalThis.CALISTI ?? []).splice(0)), bild = (p) => p.evaluate(() => (globalThis.BILDIRIM ?? []).splice(0)), sira = async (p) => (await p.ayar()).komutlar.map((k) => k.ad), modal = (p) => p.evaluate(() => [...document.querySelectorAll('.modal .suggestion-item')].map((e) => e.textContent)), sec = async (p, ad) => { await p.evaluate((ad) => { const i = document.querySelector('.modal input'); i.value = ad; i.oninput(); document.querySelector('.modal .suggestion-item').click(); }, ad); await p.ilerlet(300); };
	const p = await ac({ araclar: ['komut'], yerlesim: [['komut', 'w'], ['is', 'w']] });
	iyi('boş kart', await p.yazi('[data-k=komut]'), 'Kısayollar Komut ekle');
	await kur(p); await p.git('arac:komut');
	iyi('öneriler kurulu eklentilerden', await p.evaluate(() => [...document.querySelectorAll('.komut-r')].map((e) => e.innerText.replace(/\s+/g, ' ').trim())), ['Create new drawing Excalidraw', 'Run QuickAdd QuickAdd', 'Vault search Omnisearch', 'Open quick switcher Quick switcher']);
	await p.bas('[data-t2=kmo]'); iyi('öneri eklendi', await sira(p), ['Create new drawing']);
	iyi('eklemek çalıştırmaz', await cal(p), []);

	/* Obsidian'ın arama penceresi */
	await p.bas('[data-t2=kmy]');
	iyi('pencerede: yazı komutu, bizimkiler ve eklenmiş olan yok', await modal(p), ['<b>Kötü</b>: <img src=x onerror=alert(1)>', '<b>Kötü</b>: Patlar', 'Omnisearch: Open paneAna ekrandayken çalışmaz', 'Omnisearch: Vault search', 'QuickAdd: Run QuickAdd', 'Quick switcher: Open quick switcher']);
	iyi('pencere ekranımızın dışında', await p.evaluate(() => !document.querySelector('.modal').closest('.c')), true);
	await sec(p, 'vault'); iyi('seçilen sona eklendi', [await sira(p), await p.evaluate(() => !document.querySelector('.modal')), await p.yazi('.ts')], [['Create new drawing', 'Vault search'], true, 'Vault search eklendi']);
	for (const q of ['run quick', '<img', 'open pane', 'patlar']) { await p.bas('[data-t2=kmy]'); await sec(p, q); }
	iyi('kötü ad yazı olarak kalır', await p.evaluate(() => [document.querySelectorAll('.ci img, .ci .komut-r b').length, document.querySelector('.ci').innerText.includes('<img src=x onerror=alert(1)>')]), [0, true]);
	iyi('simge: komutunki, yoksa bizimki', await p.evaluate(() => [...document.querySelectorAll('.komut-i')].slice(0, 2).map((e) => e.firstElementChild.getAttribute('class'))), ['svg-icon', 'i']);

	/* çalıştırma: önce sayfamız kapanır */
	await p.bas('.ci [data-km="obsidian-excalidraw-plugin:new"]'); iyi('satırdan çalışır, sayfa önce kapanır', [await cal(p), await p.var_('.c.s')], [[['obsidian-excalidraw-plugin:new', false]], 0]);
	await p.bas('.wd [data-km="quickadd:runQuickAdd"]'); iyi('karttan çalışır', await cal(p), [['quickadd:runQuickAdd', false]]);
	await bild(p); await p.bas('.wd [data-km="omnisearch:pane"]'); iyi('çalışmayan komut söylenir', await bild(p), ['Open pane ana ekrandayken çalışmıyor.']);
	await p.bas('.wd [data-km="kotu:hata"]'); iyi('hata veren komut ekranı bozmaz', [await bild(p), await p.var_('.wd')], [['Patlar ana ekrandayken çalışmıyor.'], 2]);
	await p.bas('.wd[data-k=komut] .go'); iyi('kartın boşluğu ekranı açar', await p.yazi('.nb h2'), 'Kısayollar');

	/* adlandırma, sıralama */
	await p.bas('[data-t2=kmd]'); await p.yaz('[data-komut="omnisearch:show-modal"]', '  Kasada   ara '); await p.bas('[data-t2=kmu][data-a2="omnisearch:show-modal"]');
	iyi('ad ve yer', (await sira(p)).slice(0, 2), ['Kasada ara', 'Create new drawing']);
	iyi('uçtaki düğmeler kapalı', await p.evaluate(() => [document.querySelector('.komut-d .komut-yu').disabled, [...document.querySelectorAll('.komut-d')].at(-1).querySelector('.komut-as').disabled]), [true, true]);
	await p.bas('[data-t2=kma][data-a2="omnisearch:show-modal"]'); iyi('aşağı', (await sira(p))[1], 'Kasada ara');
	await p.yaz('[data-komut="omnisearch:show-modal"]', '   '); await p.bas('[data-t2=kmd]'); iyi('boş ad yazılmaz', (await sira(p))[1], 'Kasada ara');
	/* kaldırma ve geri alma: eski yerine döner */
	await p.bas('[data-t2=kmd]'); await p.bas('[data-t2=kms][data-a2="omnisearch:show-modal"]'); iyi('kaldırıldı', [(await sira(p)).includes('Kasada ara'), await p.yazi('.ts')], [false, 'Kasada ara kaldırıldı Geri al']);
	await p.bas('.ts button'); iyi('geri alındı', (await sira(p))[1], 'Kasada ara'); await p.bas('[data-t2=kmd]');

	/* eklenti kapandı: kısayol durur, soluk görünür */
	await p.evaluate(() => { delete O.app.commands.commands['omnisearch:show-modal']; }); await p.git('arac:komut'); await cal(p);
	iyi('kapalı eklenti', await p.evaluate(() => document.querySelector('.ci [data-km="omnisearch:show-modal"]').innerText.replace(/\s+/g, ' ').trim() + ' ' + document.querySelectorAll('.ci .komut-yok').length), 'Kasada ara Eklenti kapalı 1');
	await p.bas('.ci [data-km="omnisearch:show-modal"]'); iyi('kapalı olan çalışmaz, söylenir', [await cal(p), await bild(p), await p.var_('.c.s')], [[], ['Kasada ara çalışmadı: eklentisi kapalı.'], 1]);
	/* düzenlerken karttaki düğmeler komut çalıştırmaz */
	await p.evaluate(() => document.querySelector('.orb').click()); await p.ilerlet(500); await p.bas('[data-ed]'); await p.bas('.wd [data-km="quickadd:runQuickAdd"]'); iyi('düzenlerken çalışmaz', await cal(p), []); await p.evaluate(() => document.querySelector('.orb').click());
	/* yeniden açınca sıra ve adlar yerinde; öbür görünüm de görür */
	await p.ikinci(); iyi('ikinci görünüm', await p.evaluate(() => [...ICERIK2.querySelectorAll('.wd [data-km]')].slice(0, 2).map((e) => e.innerText.trim())), ['Create new drawing', 'Kasada ara']);
	await p.close();

	/* komut listesi hiç yok: eski ya da değişmiş Obsidian */
	{ const q = await ac({ araclar: ['komut'] }); await q.evaluate(() => { delete O.app.commands; delete O.app.plugins; }); await q.git('arac:komut'); await q.bas('[data-t2=kmy]'); iyi('uç yokken', [(await q.yazi()).includes('Komut seç'), await modal(q)], [true, []]); await q.close(); }

	for (const [en, boy, dil] of [[320, 640, 'tr'], [393, 852, 'en'], [852, 393, 'tr']]) for (const b of ['s', 'w']) {
		const q = await ac({ en, boy, dil, araclar: ['komut', 'zaman'], yerlesim: [['komut', b], ['zaman', 's']] }); await kur(q);
		await q.evaluate(() => { E.ayar.komutlar = Object.values(O.app.commands.commands).slice(0, 8).map((k) => ({ id: k.id, ad: k.name.split(': ')[1].slice(0, 30) })); }); await q.git('arac:komut');
		const s = [await q.duzgun()]; await q.bas('[data-t2=kmd]'); s.push(await q.duzgun()); const y = await q.yazi(); await q.evaluate(() => document.querySelector('.orb').click()); await q.ilerlet(600);
		s.push(await q.evaluate(() => { const w = document.querySelector('.wd[data-k=komut]'), r = w.getBoundingClientRect(); return [...w.querySelectorAll('.komut-ev span')].filter((e) => { const k = e.getBoundingClientRect(); return k.bottom > r.bottom - 4 || k.right > r.right - 4 || k.left < r.left + 4; }).map((e) => 'karttan taşıyor ' + e.textContent); }));
		iyi(`${en}x${boy} ${dil} ${b}`, [s.flat(), await q.var_('.wd [data-km]')], [[], b === 'w' ? 8 : 4]); if (dil === 'en') iyi('Türkçe kalmadı', y.match(/\S*[çğışöüÇĞİŞÖÜ]\S*/g), null);
		await q.close();
	}
}, 58000);
