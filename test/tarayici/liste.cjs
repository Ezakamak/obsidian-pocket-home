/* Listeler, skor ve saat: işaretleme, kaydırarak silme, geri alma, öneri; skor geçmişi; son süreler, turlar, bugünün pomodoroları. Önce: npm run build && node test/tarayici/kur.mjs */
require('./ortak.cjs')(async ({ ac, iyi }) => {
	const NOT = '# Alışveriş\n\nHafta sonu için.\n- [ ] Süt\n- [ ] Yumurta 85,50 TL\n- [x] Ekmek\n\t- [ ] Süt\n- [ ] Uzun bir madde: iki paket tam buğday unu, bir kutu kabartma tozu ve kalırsa vanilya <b>x</b> 1.420 TL\n\nson satır\n';
	const kur = async (o = {}) => {
		const p = await ac({ araclar: ['liste', 'skor', 'zaman'], hareket: true, ...o });
		await p.evaluate(async (m) => { const v = O.app.vault; if (m === null) return; await v.createFolder('Listeler'); await v.create('Listeler/Alışveriş.md', m); await v.create('Listeler/Boş.md', ''); await O.app.workspace.yaprak.view.kopru.topla(); }, o.not === undefined ? NOT : o.not);
		await p.ilerlet(200);
		p.md = (y = 'Listeler/Alışveriş.md') => p.evaluate((y) => O.app.vault.d.get(y), y);
		p.sat = (b) => p.evaluate((b) => [...document.querySelectorAll(`[data-p=${b}] .liste-r span`)].map((e) => e.textContent), b);
		p.kay_ = async (q, dx, dy, n = 0) => { const b = await p.locator(q).nth(n).boundingBox(), x = b.x + b.width * .7, y = b.y + b.height / 2; await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(x + dx * i / 8, y + dy * i / 8); await p.mouse.up(); await p.ilerlet(150); };
		p.dn = async (ad) => iyi(ad, await p.duzgun(), []);
		return p;
	};
	let p = await kur();
	await p.git('arac:liste');
	iyi('özet', [await p.yazi('[data-p=oz]'), (await p.sat('ac')).length], ['1/5 Toplam 1.505,50 TL', 4]);
	iyi('metin olduğu gibi basılır', (await p.sat('ac'))[3].endsWith('<b>x</b>'), true);
	/* işaretleme: yalnız o satır, önce yerinde çizilir sonra iner */
	await p.evaluate(() => { globalThis.E1 = document.querySelectorAll('[data-t2=lt]')[1]; E1.click(); }); await p.ilerlet(120);
	iyi('yalnız dokunulan satır yazıldı', await p.md(), NOT.replace('[ ] Yumurta', '[x] Yumurta'));
	iyi('satır yerinde, aynı öge, üstü çiziliyor', await p.evaluate(() => [E1.isConnected, E1.getAttribute('aria-pressed'), E1.querySelector('u').getAnimations().length > 0, !!E1.closest('[data-p=ac]')]), [true, 'true', true, true]);
	iyi('sayılar hemen değişti', (await p.yazi('[data-p=oz]')).replace(/ /g, ''), '2/5Toplam1.420TL');
	await p.ilerlet(900);
	iyi('satır aşağı indi', [await p.sat('ac').then((l) => l.length), await p.sat('al')], [3, ['Yumurta', 'Ekmek']]);
	/* hızlı aç kapa: not bozulmaz, uyarı çıkmaz */
	await p.evaluate(() => { const e = document.querySelector('[data-t2=lt]'); e.click(); e.click(); e.click(); }); await p.ilerlet(1500);
	iyi('art arda üç dokunuş', [(await p.md()).includes('\n- [x] Süt\n'), (await p.md()).includes('\n\t- [ ] Süt\n'), await p.evaluate(() => globalThis.BILDIRIM ?? [])], [true, true, []]);
	/* sola kaydırınca */
	const once = await p.md();
	await p.kay_('[data-p=ac] .liste-r', -110, 0, 1); iyi('kısa kaydırma düğmeyi açar', [await p.md() === once, await p.evaluate(() => document.querySelectorAll('.liste-st')[1].style.getPropertyValue('--d'))], [true, '-88px']);
	await p.evaluate(() => document.querySelectorAll('.liste-r')[0].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await p.kay_('[data-p=ac] .liste-r', -300, 4, 0);
	iyi('uzun kaydırma siler', [await p.md(), (await p.yazi('.liste-bil')).includes('Süt silindi')], [once.replace('\t- [ ] Süt\n', ''), true]);
	await p.ilerlet(400); await p.bas('.liste-bil button'); await p.ilerlet(300);
	iyi('geri alınca not bire bir aynı', [await p.md() === once, (await p.sat('ac')).length], [true, 2]);
	/* tamamlananları temizle, geri al, yeniden temizle */
	await p.bas('[data-t2=lsil]'); iyi('temizlendi', [(await p.md()).includes('[x]'), await p.yazi('.liste-bil span'), (await p.md()).includes('son satır')], [false, '3 madde silindi', true]);
	await p.bas('.liste-bil button'); await p.ilerlet(300); iyi('toplu geri alma', await p.md() === once, true);
	/* ekleme: kutu aynı kalır (klavye kapanmaz), öneri gerçek sayımdan */
	await p.evaluate(() => { globalThis.K1 = document.querySelector('[data-fm=le]'); K1.focus(); });
	for (const t of ['Peynir 120 TL', 'Çay']) { await p.yaz('[data-fm=le]', t); await p.gonder('[data-form=liste]'); }
	iyi('kutu ve odak yerinde', await p.evaluate(() => [K1.isConnected, document.activeElement === K1, K1.value]), [true, true, '']);
	iyi('eklenen görünüyor', (await p.sat('ac')).slice(-2), ['Peynir', 'Çay']);
	iyi('bir kez eklenen önerilmez', await p.var_('[data-t2=lon]'), 0);
	await p.yaz('[data-fm=le]', 'ek'); await p.ilerlet(50); iyi('yazarken tamamlar', await p.yazi('[data-p=on]'), 'Ekmek');
	await p.bas('[data-t2=lon]'); await p.ilerlet(300); iyi('öneri tamamlanan satırı yeniden açar', [(await p.md()).match(/Ekmek/g).length, (await p.md()).includes('- [ ] Ekmek'), (await p.sat('ac')).includes('Ekmek')], [1, true, true]);
	iyi('sayım kaydedildi', (await p.ayar()).veri.lsy['Listeler/Alışveriş.md'].map((q) => [q[0], q[1]]), [['Ekmek', 2], ['Çay', 1], ['Peynir', 1], ['Yumurta', 1], ['Süt', 1]]);
	await p.dn('liste düzgün'); await p.evaluate(() => document.activeElement.blur());
	/* süren kaydırma arka plan yenilemesinde bozulmaz */
	iyi('arka plan yenilemesi satırları değiştirmez', await p.evaluate(async () => { const a = document.querySelector('.liste-st'); O.app.workspace.yaprak.view.ekran?.yenile?.(); return a === document.querySelector('.liste-st'); }), true);
	await p.bas('[data-a2="Listeler/Boş.md"]'); iyi('boş liste', await p.yazi('[data-p=ac]'), 'Liste boş Yazdığın her satır notuna eklenir'); await p.dn('boş liste düzgün');
	/* not Obsidian'da değişmiş ve satır yok: yanlış satır silinmez, geri alma satır çoğaltmaz */
	await p.bas('[data-a2="Listeler/Alışveriş.md"]'); await p.evaluate(() => { O.app.vault.d.set('Listeler/Alışveriş.md', 'bambaşka\n'); document.querySelector('[data-t2=lx]').click(); }); await p.ilerlet(300);
	iyi('değişen nota dokunulmaz, geri al sunulmaz', [await p.md(), await p.var_('.liste-bil')], ['bambaşka\n', 0]);
	await p.close();

	/* skor */
	p = await kur({ veri: { sk: [['Ali', 3], ['Ece', 5]] } });
	await p.git('arac:skor'); const sk = () => p.evaluate(() => [...document.querySelectorAll('.liste-oy .liste-y')].map((e) => e.textContent).join(' '));
	iyi('eski kayıt', [await sk(), await p.yazi('.liste-du'), await p.var_('.liste-eg')], ['3 5', 'Ece 2 önde', 0]);
	await p.evaluate(() => { globalThis.B1 = document.querySelector('[data-t2=skp]'); for (let i = 0; i < 3; i++) B1.click(); }); await p.ilerlet(60);
	iyi('dokunuş: sayı yerinde yuvarlanır', await p.evaluate(() => [B1.isConnected, B1.textContent, document.querySelectorAll('.liste-y b').length > 0]), [true, '6', true]);
	await p.ilerlet(500); await p.waitForTimeout(500); iyi('hareket bitince sade metin', [await p.var_('.liste-y b'), await p.yazi('.liste-du b'), await p.var_('.liste-oy.on')], [0, 'Ali 1 önde', 1]);
	await p.ilerlet(5000); await p.kay_('.liste-oy>button:not(.ib)', 0, -85, 1); iyi('yukarı kaydırınca artar', await sk(), '6 8');
	await p.ilerlet(5000); await p.kay_('.liste-oy>button:not(.ib)', 0, 60, 1); iyi('aşağı kaydırınca azalır', await sk(), '6 6'); iyi('berabere', await p.yazi('.liste-du b'), 'Berabere');
	await p.bas('[data-t2=sku]'); iyi('kaydırma tek hamlede geri alınır', await sk(), '6 8');
	/* gidip geri dönen parmak hamle bırakmaz, eski hamleye karışmaz */
	const g0 = (await p.ayar()).veri.skg; { const b = await p.locator('.liste-oy>button:not(.ib)').nth(1).boundingBox(), y = b.y + b.height / 2; await p.mouse.move(b.x + 40, y); await p.mouse.down(); for (const d of [-30, -60, -30, 0, 0]) await p.mouse.move(b.x + 40, y + d); await p.mouse.up(); await p.ilerlet(200); }
	iyi('gidip dönen kaydırma', [await sk(), (await p.ayar()).veri.skg], ['6 8', g0]);
	await p.bas('[data-t2=ska][data-a2="5"]'); await p.bas('[data-t2=skp][data-a2="1,-1"]'); await p.bas('[data-t2=skp][data-a2="1,-1"]'); iyi('adım ve eksi sayı', await sk(), '6 −2');
	await p.yaz('[data-fm=skh]', '11'); await p.bas('[data-t2=skp]'); iyi('hedef', [await p.yazi('.liste-du b'), await p.var_('.liste-eg .hd_')], ['Ali hedefe ulaştı', 1]);
	await p.dn('skor düzgün');
	await p.bas('[data-t2=sks]'); iyi('sıfırlandı', [await sk(), (await p.yazi('[data-p=so]')).startsWith('Son oyunlar Ali 11 Ece −2')], ['0 0', true]);
	await p.bas('.liste-bil button'); iyi('sıfırlama geri alındı', [await sk(), await p.var_('.liste-ge'), await p.var_('.liste-eg')], ['11 −2', 0, 1]);
	await p.bas('[data-t2=sks]'); await p.ilerlet(6000); await p.bas('[data-t2=sku]'); iyi('bildirim gidince de Geri al', await sk(), '11 −2');
	for (let i = 0; i < 4; i++) await p.bas('[data-t2=ske]'); await p.bas('[data-t2=skp][data-a2="5,1"]'); iyi('altı kişi', [await sk(), await p.evaluate(() => document.querySelector('[data-t2=ske]').disabled)], ['11 −2 0 0 0 5', true]); await p.dn('altı kişi düzgün');
	await p.bas('[data-t2=skc]'); await p.bas('.liste-bil button'); iyi('çıkarılan kişi puanıyla döner', await sk(), '11 −2 0 0 0 5');
	await p.yaz('[data-fm="@sk0"]', '<i>Uzun isimli oyuncu</i>'); iyi('ad eğride, metin olarak', await p.evaluate(() => document.querySelector('.liste-eg b').textContent), '<i>Uzun isimli oyuncu</i>');
	const v = (await p.ayar()).veri; iyi('kayıt biçimi aynı', [v.sk[1], v.skg.every((q) => q.length === 3)], [['Ece', -2], true]);
	await p.close();

	/* saat */
	p = await kur({ zaman: '2027-01-01T14:00:00+03:00' }); await p.git('arac:zaman');
	iyi('kullanılmadan son süre yok', await p.var_('.liste-sn'), 0);
	await p.bas('[data-sy="600"]'); await p.bas('[data-act=sygo]'); await p.bas('[data-act=syx]'); await p.bas('[data-sy="180"]'); await p.bas('[data-act=sygo]'); await p.bas('[data-act=sygo]'); await p.bas('[data-act=sygo]'); await p.bas('[data-act=syx]');
	iyi('son süreler, sürdürme sayılmaz', await p.evaluate(() => [...document.querySelectorAll('.liste-sn strong')].map((e) => e.textContent)), ['3:00', '10:00']);
	await p.bas('[data-syb="600"]'); iyi('son süreden başlar', [/^(10:00|9:59)$/.test(await p.yazi('[data-zt]')), await p.var_('.liste-sn')], [true, 0]); await p.bas('[data-act=syx]');
	await p.bas('[data-sg="zt,krono"]'); await p.bas('[data-act=krgo]'); for (const s of [2000, 5000, 1000]) { await p.ilerlet(s); await p.bas('[data-act=krtur]'); }
	const tr = await p.evaluate(() => [...document.querySelectorAll('.liste-tr')].map((e) => e.innerText.replace(/\s+/g, ' '))); iyi('tur farkları', [tr.length, tr[1].includes('En hızlı'), /\+4,\d\d/.test(tr[2]), /^Tur 4 00:00/.test(tr[0])], [4, true, true, true]);
	await p.bas('[data-act=krgo]'); await p.bas('[data-act=krtur]'); iyi('sıfırlanınca tur kalmaz', await p.var_('.liste-tr'), 0);
	await p.bas('[data-sg="zt,pomo"]'); iyi('bugün tur yok', await p.var_('.liste-gn'), 0); await p.bas('[data-act=pmgo]'); await p.clock.fastForward(25 * 60e3 + 500); await p.ilerlet(400);
	iyi('biten tur bugüne yazıldı', [await p.yazi('.liste-bas'), await p.yazi('.liste-gn + .rw')], ['Bugün 1 tur, 25 dk', '14:00 – 14:25 25 dk']); await p.dn('pomodoro düzgün');
	iyi('tur kayıtta', (await p.ayar()).veri.tm.pm.g.l.map((q) => q[1]), [25]);
	await p.close();

	/* bozuk kayıt, boş kasa, boylar */
	p = await kur({ not: null, hareket: false, veri: { sk: 'x', skg: { a: 1 }, sks: [1, [2]], lsy: [], skh: 'abc', ska: 7, tm: { sy: { s: 300, e: 0, k: 0, son: 'x' }, pm: { e: 0, mod: 0, k: 0, r: 0, c: 25, d: 5, g: 4 }, kr: { ac: 0, t: 0, tur: [] } } } });
	for (const m of ['liste', 'skor', 'zaman']) { await p.git('arac:' + m); await p.dn('bozuk kayıt: ' + m); } await p.git('arac:liste'); await p.bas('[data-t2=lyo]'); iyi('ilk liste', await p.yazi('[data-p=ac] b'), 'Liste boş');
	iyi('boş kasada kart', await p.evaluate(() => document.querySelector('.wd[data-k=skor]').innerText.replace(/\s+/g, ' ').trim()), '0 Biz 0 Onlar'); await p.close();
	for (const [en, boy, dil] of [[320, 568, 'en'], [852, 393, 'en'], [1280, 800, 'tr']]) {
		p = await kur({ en, boy, dil, hareket: false, veri: { ls: 'Listeler/Alışveriş.md', sk: [['Alexandria', 1280], ['Bo', 990], ['Cem', 100], ['Deniz', -45]], skg: [[0, 80, 10], [1, 90, 20], [3, -45, 90]], skh: 2000, sks: [[1798700000, [['A', 2], ['B', 1]]]], tm: { sy: { s: 300, e: 0, k: 0, son: [5400, 60] }, pm: { e: 0, mod: 0, k: 0, r: 0, c: 25, d: 5 }, kr: { ac: 5000, t: 0, tur: [4000, 1500] }, zt: 'krono' } }, yerlesim: [['liste', 'w'], ['skor', 's'], ['zaman', 's']] });
		await p.dn(`${en} ana`); for (const m of ['liste', 'skor', 'zaman']) { await p.git('arac:' + m); await p.dn(`${en} ${m}`); if (dil === 'en') iyi(`${en} ${m} İngilizce`, /[ğış]/.test((await p.yazi()).replace(/Alışveriş|Boş|kabartma tozu ve kalırsa|Süt|tam buğday/g, '')), false); }
		if (en < 1000) { await p.git('arac:liste'); await p.bas('[data-t2=lt]'); await p.ilerlet(100); iyi(`${en} hareketsiz de işler`, (await p.sat('al')).length, 2); }
		await p.close();
	}
});
