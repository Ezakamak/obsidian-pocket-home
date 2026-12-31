/* Alışkanlık ve harcama: gerçek biçimde 90 günlük uydurma notla (test/veri/gunluk.js) akış, geçmişin ne zaman okunduğu, art arda dokunma,
 * yazma hatası, uzun seri, eski biçimler, başka klasör ve tarih biçimi, birim, boyutlar, İngilizce, hareketin yeniden çizimde kesilmemesi. */
require('./ortak.cjs')(async ({ ac: ac0, iyi }) => {
	/* Kasayı notlarla doldurup eklentiyi baştan açar; okunan dosyaları sayar. */
	const ac = async ({ gun = 90, ali = ['Su iç', 'Kitap oku', 'Yürüyüş'], butce = 9000, birim = 'TL', not = '', notlar = {}, araclar = ['ali', 'para'], yerlesim = [['ali', 'w'], ['para', 'w'], ['para', 's'], ['ruh', 'w']], bicim, zaman = '2027-01-18T21:10:00+03:00', ...o } = {}) => {
		const p = await ac0({ zaman, araclar: [], ...o });
		p.acilis = await p.evaluate(async (a) => {
			const v = O.app.vault, F = a.bicim ?? { folder: 'Günlük', format: 'YYYY-MM-DD' }; O.app.internalPlugins.getPluginById = () => ({ instance: { options: F } });
			globalThis.YOL = (n) => `${F.folder ? F.folder + '/' : ''}${O.moment().subtract(n, 'd').format(F.format)}.md`; globalThis.NOT = (n) => v.d.get(YOL(n));
			const yaz = async (y, m) => { let k = ''; for (const p of y.split('/').slice(0, -1)) { k += (k ? '/' : '') + p; if (!v.getAbstractFileByPath(k)) await v.createFolder(k); } await v.create(y, m); };
			for (let i = 0; i < a.gun; i++) await yaz(YOL(i), a.not || GUNLUK_NOT(i)); for (const [n, m] of Object.entries(a.notlar)) await yaz(YOL(+n), m);
			await O.app.workspace.yaprak?.view.onClose(); O.app.workspace.yaprak = null; await E.onunload();
			globalThis.OKU = []; const c = v.cachedRead.bind(v); v.cachedRead = (f) => { OKU.push(f.path); return c(f); };
			globalThis.VERI = { surum: 2, dil: a.dil, aliskanliklar: a.ali, butce: a.butce, birim: a.birim, araclar: a.araclar, yerlesim: a.yerlesim, veri: {} };
			const e = new P(); globalThis.E = e; await e.onload(); await e.ac(); return [OKU.length, document.querySelectorAll('.wd').length];
		}, { gun, ali, butce, birim, not, notlar, araclar, yerlesim: yerlesim.filter((x, i) => yerlesim.findIndex((y) => y[0] === x[0]) === i), bicim, dil: o.dil ?? 'tr' });
		await p.ilerlet(1200); return p;
	};
	const hab = (i, k = '.ci') => `${k} [data-hab="${i}"]`, bas3 = (p, i) => p.evaluate((i) => { document.querySelector(`.ci [data-hab="${i}"]`).click(); return document.querySelector(`.ci [data-hab="${i}"]`).getAttribute('aria-pressed'); }, i);

	/* açılış geçmişi beklemez, geçmiş sonradan bir kez okunur */
	let p = await ac();
	iyi('açılışta geçmiş okunmuyor', [p.acilis[0] <= 3, p.acilis[1]], [true, 3]);
	const okunan = () => p.evaluate(() => { const b = YOL(0), l = OKU.filter((y) => y !== b); return [new Set(l).size, l.length - new Set(l).size]; }), ilk = await okunan();
	/* 17 + 31 gün; bir dosya da "son not" kartı için okunur */ iyi('geçmiş bir kez okunur: geçen ayın birine kadar', [ilk[0] >= 48 && ilk[0] <= 49, ilk[1] <= 2], [true, true]);
	iyi('ana kart: halkalar ve seri', await p.yazi('[data-k=ali]'), 'Su iç 13 gün Kitap oku 1 gün Yürüyüş 1 gün');
	iyi("ana kart: harcama", (await p.yazi("[data-k=para]")).replace(/[\d.,]+ TL kaldı/, "X kaldı"), "140,50 TL bugün X kaldı");

	/* alışkanlık */
	await p.git('ali'); let y = await p.yazi();
	iyi('seri, dün, hafta', [y.includes('Su iç 13 gün üst üste 7 /7') || y.includes('Su iç 13 gün üst üste 7/7'), y.includes('Kitap oku Dün yapıldı'), y.includes('Bugün 1/3')], [true, true, true]);
	iyi('beş hafta, gelecek gün düğme değil', [await p.var_('.gunluk-t .gunluk-g'), await p.var_('.gunluk-t button'), await p.var_('.gunluk-t .bu')], [35, 29, 1]);
	iyi('ruh şeridi', [await p.var_('.gunluk-r i'), await p.var_('.gunluk-r .y')], [14, 11]);
	const once = await okunan();
	iyi('dokununca hemen işaretli', await bas3(p, 1), 'true'); await p.ilerlet(700);
	iyi('nota yazıldı', (await p.evaluate(() => NOT(0))).match(/- \[x\] Kitap oku/g).length, 1);
	iyi('seri büyüdü', (await p.yazi()).includes('Kitap oku 2 gün üst üste'), true);
	iyi('işaretleyince geçmiş yeniden okunmaz', (await okunan())[1] - once[1] <= 3, true);
	/* art arda: son dokunuş geçerli, tek satır */
	for (const x of ['true', 'false', 'true']) iyi('art arda ' + x, await bas3(p, 2), x); await p.ilerlet(900);
	iyi('art arda dokunma tek satır', (await p.evaluate(() => NOT(0))).match(/- \[.\] Yürüyüş/g), ['- [x] Yürüyüş']); iyi('hepsi tamam', (await p.yazi()).includes('Bugünküler tamam'), true);
	await bas3(p, 2); await p.ilerlet(700); iyi('geri alma', (await p.evaluate(() => NOT(0))).match(/- \[.\] Yürüyüş/g), ['- [ ] Yürüyüş']);
	/* yazılamazsa eski hâline döner ve söylenir */
	await p.evaluate(() => { const v = O.app.vault; v.process = async () => { delete v.process; throw Error('disk'); }; }); const e0 = p.listeners('console'); p.removeAllListeners('console');
	await bas3(p, 2); await p.ilerlet(700); for (const f of e0) p.on('console', f);
	iyi('yazma hatası geri alınır', [await p.evaluate((q) => document.querySelector(q).getAttribute('aria-pressed'), hab(2)), await p.evaluate(() => (globalThis.BILDIRIM ?? []).length)], ['false', 1]);
	/* tek alışkanlığın takvimi, gün ayrıntısı */
	await p.bas('[data-t2=alsec][data-a2="0"]'); iyi('tek alışkanlık', [await p.yazi('.gunluk-kok section+section h3'), await p.evaluate(() => [...document.querySelectorAll('.gunluk-t button')].every((b) => /[01]\/1$/.test(b.ariaLabel)))], ['Su iç', true]);
	await p.bas('[data-t2=alsec][data-a2="0"]'); await p.bas('[data-t2=algun][data-a2="2027-01-17"]'); iyi('gün ayrıntısı', await p.yazi('.gunluk-n'), '17 Ocak Pazar Su iç, Kitap oku, Yürüyüş');
	await p.bas('[data-t2=algun][data-a2="2027-01-17"]'); iyi('haftalık oran', /^Son 7 gün %\d+, önceki 7 gün %\d+$/.test(await p.yazi('.gunluk-n')), true);
	await p.bas('.ci [data-mood="4"]'); iyi('ruh hâli yazıldı', [/^---\nmood: 4\n---/.test(await p.evaluate(() => NOT(0))), await p.var_('.gunluk-r .y')], [true, 12]);
	/* düzenle, ekle, kaldır */
	await p.bas('[data-t2=aled]'); await p.yaz('[data-fm=ah]', '  Erken   <b>kalk</b> '); await p.gonder('[data-form=ali]'); iyi('eklendi, kaçışlı', [(await p.ayar()).aliskanliklar.at(-1), await p.var_('.ci .gunluk-ad b b')], ['Erken <b>kalk</b>', 0]);
	await p.bas('.gunluk-al:nth-of-type(5) [data-t2=ahs]'); iyi('kaldırıldı', (await p.ayar()).aliskanliklar.length, 3);

	/* harcama: ekrandaki toplam, notlardaki satırların toplamıdır */
	await p.git('para'); await p.ilerlet(900);
	const el = await p.evaluate(() => { let bu = 0, ge = 0, es = 0; for (let n = 0; n < 90; n++) { const d = O.moment().subtract(n, 'd'), t = [...NOT(n).matchAll(/^- [^[].*: ([\d.,]+)/gm)].reduce((a, m) => a + Math.round(+m[1].replace(/\./g, '').replace(',', '.') * 100), 0); if (d.month() === 0 && d.year() === 2027) bu += t; else if (d.month() === 11) { ge += t; if (d.date() <= 18) es += t; } } const f = (n) => (n / 100).toLocaleString('tr-TR', { minimumFractionDigits: n % 100 ? 2 : 0 }) + ' TL'; return { bu: f(bu), ge: f(ge), fark: f(Math.abs(bu - es)), kalan: f(900000 - bu), pay: f(Math.floor((9000 - bu / 100) / 14) * 100) }; });
	y = await p.yazi(); iyi('ay toplamı', await p.yazi('.gunluk-s'), el.bu); iyi('fark, kalan, günlük pay', [y.includes(`Geçen ayın aynı gününden ${el.fark} `), y.includes(`${el.kalan} kaldı`), y.includes(`14 gün, günde ${el.pay}`)], [true, true, true]);
	iyi('sütunlar', [await p.var_('.gunluk-c button'), await p.var_('.gunluk-c button:disabled'), await p.evaluate(() => document.querySelector('.gunluk-c [aria-pressed=true]').dataset.a2)], [31, 13, '2027-01-18']);
	await p.bas('.gunluk-c [data-a2="2027-01-06"]'); y = await p.yazi('[data-gunluk-gun]'); iyi('seçilen gün', [/^6 Ocak Çarşamba/.test(y), y.includes('Elektrik faturası 1.140,75 TL')], [true, true]);
	/* gerçek dokunuş ve kaydırma: parmak kalınlığı, gün gün ilerleme, geleceğe geçmeme */
	const c0 = await p.locator('.gunluk-c').boundingBox(), gx = (n) => c0.x + c0.width * (n - .5) / 31, sec = () => p.evaluate(() => document.querySelector('.gunluk-c [aria-pressed=true]').dataset.a2.slice(8));
	await p.touchscreen.tap(gx(10), c0.y + 60); iyi('boş güne dokununca yakındaki dolu gün', await sec(), '09');
	await p.mouse.move(gx(3), c0.y + 50); await p.mouse.down(); for (const n of [4, 5, 7]) await p.mouse.move(gx(n), c0.y + 50); iyi('parmakla gezdirme', await sec(), '07'); await p.mouse.move(gx(27), c0.y + 50); iyi('gelecek günde bugünde kalır', await sec(), '18'); await p.mouse.up(); await p.ilerlet(20);
	/* geçmiş günden silme o günün notunu değiştirir */
	await p.bas('.gunluk-c [data-a2="2027-01-06"]'); await p.bas('[data-t2=pasil][data-a2="2027-01-06,0"]'); await p.ilerlet(900); iyi('geçmiş günden silindi', [await p.evaluate(() => /Elektrik/.test(NOT(12))), (await p.yazi('[data-gunluk-gun]')).includes('Elektrik'), (await p.yazi('.gunluk-s')) !== el.bu], [false, false, true]);
	await p.bas('[data-sg="pay,gecen"]'); iyi('geçen ay', [await p.yazi('.gunluk-s'), await p.var_('.gunluk-c button:disabled'), await p.var_('.gunluk-b:not(.wd *)')], [el.ge, 0, 0]);
	await p.bas('[data-sg="pay,bu"]'); await p.yaz('[data-fm=bt]', '1.000,50'); await p.gonder('[data-form=butce]'); y = await p.yazi(); iyi('bütçe aşıldı', [(await p.ayar()).butce, y.includes(' aşıldı'), y.includes('günde'), await p.var_('.ci .gunluk-b.as')], [1000.5, true, false, 1]);
	await p.yaz('[data-fm=bt]', '0'); await p.gonder('[data-form=butce]'); iyi('bütçe kaldırıldı', [await p.var_('.ci .gunluk-b'), (await p.yazi()).includes('Geçen ayın aynı gününden')], [0, true]); await p.close();

	/* uzun seri beş haftadan uzundur; başka klasör ve tarih biçimi */
	p = await ac({ not: '## Habits\n- [x] Su iç\n', gun: 90, ali: ['Su iç'], bicim: { folder: 'Notlar/Gün', format: 'YYYY/MM-MMMM/YYYY-MM-DD-dddd' } }); iyi('90 günlük seri, iç içe klasör, öteki dil', await p.yazi('[data-k=ali]'), 'Su iç 90 gün üst üste'); await p.git('para'); iyi('harcama hiç yokken', [(await p.yazi()).includes('Henüz harcama yok'), (await p.yazi()).includes('9.000 TL kaldı')], [true, true]); await p.close();
	/* bugün boş, ay dolu */
	p = await ac({ gun: 0, notlar: { 3: '## Harcama\n- Market: 300 TL\n' }, butce: 0 }); iyi('bugün boşsa kart ayı gösterir', await p.yazi('[data-k=para]'), '300 TL bu ay'); await p.git('para'); y = await p.yazi(); iyi('bugün boşken ekran dolu', [y.includes('Bugün harcama yok'), y.includes('En çok harcanan Market 300 TL'), y.includes('Günde ortalama 17 TL')], [true, true, true]); await p.close();
	/* bomboş kasa: not açılmaz, öneriye dokununca eklenir */
	p = await ac({ gun: 0, ali: [] }); iyi('boş kart', (await p.yazi('[data-k=ali]')).startsWith('Alışkanlık ekle'), true); await p.git('ali'); iyi('boş başlangıç', [await p.var_('.gunluk-o button'), await p.var_('.gunluk-t'), await p.var_('.gunluk-r'), await p.evaluate(() => O.app.vault.getMarkdownFiles().length)], [4, 0, 0, 0]);
	await p.bas('[data-t2=aho][data-a2="Kitap oku"]'); iyi('öneri eklendi', [(await p.ayar()).aliskanliklar, (await p.yazi()).includes('Henüz kayıt yok'), await p.evaluate(() => O.app.vault.getMarkdownFiles().length)], [['Kitap oku'], true, 0]); await p.close();
	/* bozuk notlar */
	p = await ac({ gun: 0, ali: ['<img src=x> çok uzun bir ad '.repeat(4).trim(), 'Su iç'], notlar: { 0: '---\nmood: harika\n---\n## Harcama\n- <u>Çay</u>: 1.2.3 TL\n- <u>Kahve</u>: 40 TL\n- ' + 'uzunkelime'.repeat(9) + ': 9.999.999,99 TL\n', 1: '---\nmood: 47\n', 2: '## Alışkanlık\n- [X] Su iç\n- [ ] Su iç\n' } });
	for (const m of ['ali', 'para']) { await p.git(m); iyi('bozuk not ' + m, [await p.duzgun(), await p.var_('.ci u:not(.gunluk-e u),.ci img')], [[], 0]); } iyi('okunamayan tutar sayılmaz', await p.yazi('.gunluk-s'), '10.000.039,99 TL'); await p.close();
	/* ayın son günü ve birinci günü */
	p = await ac({ zaman: '2027-01-31T09:00:00+03:00' }); await p.git('para'); iyi('ayın son günü', /Ayın son günü|aşıldı/.test(await p.yazi()), true); await p.close();
	p = await ac({ zaman: '2027-02-01T09:00:00+03:00', gun: 0, notlar: { 1: '## Harcama\n- a: 10 TL\n', 45: '## Harcama\n- eski: 10 TL\n' } }); await p.git('para'); y = await p.yazi(); iyi('ayın ilk günü', [await p.yazi('.gunluk-s'), y.includes('28 gün, günde 321 TL'), y.includes('Geçen ayın aynı günüyle eşit')], ['0 TL', true, true]); await p.close();

	/* boyutlar ve dil */
	for (const [ad, o] of [['320', { en: 320, boy: 568 }], ['yatay', { en: 852, boy: 393 }], ['masa', { en: 1280, boy: 800 }], ['ing', { dil: 'en', birim: 'EUR' }]]) {
		p = await ac(o); const r = [await p.duzgun()]; await p.git('ali'); r.push(await p.duzgun()); if (ad === 'yatay') iyi('yatayda iki sütun', await p.evaluate(() => { const [a, b] = [...document.querySelectorAll('.gunluk-kok section')].map((e) => e.getBoundingClientRect()); return Math.abs(a.top - b.top) < 2 && b.left > a.right; }), true);
		const yz = [await p.yazi()]; await p.bas('[data-t2=aled]'); r.push(await p.duzgun()); await p.git('para'); r.push(await p.duzgun()); yz.push(await p.yazi()); await p.bas('[data-sg="pay,gecen"]'); r.push(await p.duzgun()); yz.push(await p.yazi());
		iyi(ad + ' düzgün', r, [[], [], [], [], []]); if (ad === 'ing') { iyi('İngilizcede yalnız kullanıcının yazdıkları Türkçe', yz.join(' ').replace(/Su iç|Kitap oku|Yürüyüş|Akşam yemeği|Ulaşım|Elektrik faturası/g, '').match(/\S*[çğışöüÇĞİŞÖÜ]\S*/g), null); iyi('birim', [/TL/.test(yz.join(' ')), /€|EUR/.test(yz[1])], [false, true]); } await p.close();
	}

	/* hareket: işaretleme akarken gelen yeniden çizim onu kesmez, ekran ilk açılışta hareketli */
	p = await ac({ hareket: true }); await p.git('ali'); const r = await p.evaluate(async () => { document.querySelector('.ci').getAnimations({ subtree: true }).forEach((a) => a.finish()); document.querySelector('.ci [data-hab="1"]').click(); await 0; const e = document.querySelector('.ci [data-hab="1"] svg'), n = e.getAnimations({ subtree: true }).length; O.app.workspace.yaprak.view.yenile(); await 0; return [n, e.isConnected, e.getAnimations({ subtree: true }).length]; });
	iyi('halka hareketi yeniden çizimde sürer', r, [3, true, 3]);
	await p.git('para'); iyi('hareketliyken de doğru', [await p.duzgun(), await p.yazi('.gunluk-s')], [[], el.bu]); await p.close();
}, 110000);
