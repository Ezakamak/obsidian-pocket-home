/* Canlı kartların ortak yolu: yazarken gelen çizim bekler, dışarıdan değişen ayar, iki görünüm, kaldırılan aracın isteği, bağlantı gelince yenileme. */
require('./ortak.cjs')(async ({ ac, iyi }) => {
	const YER = { id: '99001', ad: 'Denemekent', il: 'Ornekil', ilNo: '999', ulke: '2', en: 39, boy: 35, tz: 'Europe/Istanbul' }, N = '.wd[data-k=namaz]';
	const vakte = async (p, once) => { const k = await p.evaluate(() => Math.min(...[...document.querySelectorAll('.gr [data-gs]')].map((e) => +e.dataset.gs).filter((t) => t > Date.now())) - Date.now()); await p.clock.fastForward(k - once); await p.ilerlet(600); };
	/* ana ekran kaç kez çizildi */
	const say = (p) => p.evaluate(() => { globalThis.CIZ = 0; globalThis.GOZ?.disconnect(); (globalThis.GOZ = new MutationObserver((l) => { if (l.some((m) => m.addedNodes.length)) CIZ++; })).observe(document.querySelector('.gr'), { childList: true }); });
	const ciz = (p) => p.evaluate(() => CIZ);

	/* ---- sayaç sıfırlanınca ---- */
	let p = await ac({ zaman: '2027-03-14T12:00:00+03:00', araclar: ['namaz', 'zaman'], veri: { namaz: { yer: YER } } }); await p.ilerlet(3000);
	await p.git('ekle'); await vakte(p, 9000);
	await p.evaluate(() => { const e = document.querySelector('#qe'); e.focus(); globalThis.ILK = e; }); await p.keyboard.type('Yarın 10 dişçi'); await say(p); const eski = await p.yazi(N);
	await p.ilerlet(12000); await p.keyboard.type(' randevu');
	iyi('vakit girince yazan kişinin kutusu durur', await p.evaluate(() => [document.activeElement === ILK, ILK.value, ILK.isConnected]), [true, 'Yarın 10 dişçi randevu', true]);
	iyi('kutudayken ana ekran çizilmez', await ciz(p), 0);
	await p.evaluate(() => ILK.blur()); await p.ilerlet(900);
	iyi('kutudan çıkınca bir kez çizilir', [await ciz(p), await p.yazi(N) !== eski, await p.evaluate(() => document.querySelector('#qe').value)], [1, true, 'Yarın 10 dişçi randevu']);
	await p.ilerlet(5000); iyi('sonra yeniden çizilmez', await ciz(p), 1);
	/* düğmeye basılırken (kutu odağı kaybeder, parmak daha kalkmamıştır) düğme altından çekilmez */
	await vakte(p, 3000); await p.evaluate(() => { const e = document.querySelector('#qe'); e.focus(); }); await p.ilerlet(4000);
	iyi('basılan düğme yerinde kalır', await (async () => { const h = await p.evaluateHandle(() => { const b = document.querySelector('.ci form .sv'); document.activeElement.blur(); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return b; }); await p.ilerlet(300); const v = await h.evaluate((b) => { b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); return b.isConnected; }); await p.ilerlet(400); return [v, await h.evaluate((b) => b.isConnected)]; })(), [true, false]);
	/* dokunuşun sonucu (işaretlenen görev, bulunan durak) beklemeden çizilir */
	await say(p); iyi('dokunuştan sonra çizim beklemez', await p.evaluate(async () => { const b = document.querySelector('.hd'); for (const t of ['pointerdown', 'pointerup']) b.dispatchEvent(new PointerEvent(t, { bubbles: true })); b.dispatchEvent(new Event('click', { bubbles: true })); await 0; const n = CIZ; O.app.workspace.yaprak.view.yenile(); await 0; return CIZ - n; }), 1);
	/* düzenleme kipi ve açık menü */
	await p.bas('.orb'); await p.ilerlet(700); iyi('panel kapandı', await p.var_('.c.s'), 0);
	await vakte(p, 3000); await p.bas('.sd.r'); await say(p); await p.ilerlet(6000); iyi('düzenlerken çizilmez', await ciz(p), 0);
	await p.bas('.orb'); await p.ilerlet(300); iyi('düzenleme bitince çizilir', await ciz(p) > 0, true);
	await vakte(p, 3000); await p.bas('.orb'); await say(p); await p.ilerlet(6000); const acik = await ciz(p); await p.bas('.orb'); await p.ilerlet(300); iyi('menü açıkken bekler, kapanınca çizilir', [acik, await ciz(p)], [0, 1]);
	await p.close();
	/* süre dolması da yazanı bölmez */
	p = await ac({ zaman: '2027-03-14T12:00:00+03:00', araclar: ['zaman'], veri: { tm: { sy: { s: 60, e: Date.parse('2027-03-14T12:00:08+03:00'), k: 0 } } } });
	await p.git('ekle'); await p.evaluate(() => { globalThis.ILK = document.querySelector('#qe'); ILK.focus(); }); await p.keyboard.type('süt'); await p.ilerlet(9000); await p.keyboard.type(' al');
	iyi('süre dolunca yazanın kutusu durur', await p.evaluate(() => [ILK.isConnected, ILK.value]), [true, 'süt al']); await p.close();
	/* araç ekranı açıkken hemen */
	p = await ac({ zaman: '2027-03-14T12:00:00+03:00', araclar: ['namaz'], veri: { namaz: { yer: YER } } }); await p.ilerlet(3000); await p.git('arac:namaz'); await vakte(p, 3000);
	const once = await p.evaluate(() => document.querySelector('.ci [data-gs]').dataset.gs); await p.evaluate((t) => { const i = setInterval(() => { const e = document.querySelector('.ci [data-gs]'); if (e && e.dataset.gs !== t) { globalThis.GECIKME = Date.now() - t; clearInterval(i); } }, 20); }, once);
	await p.ilerlet(4000); iyi('araç ekranı vakit girince hemen yenilenir', await p.evaluate(() => globalThis.GECIKME < 400), true); await p.close();

	/* ---- dışarıdan değişen ayar ---- */
	const V = { namaz: { yer: YER }, eczane: { il: 1, ilce: 'Sahilkent' } };
	p = await ac({ araclar: ['namaz', 'eczane', 'skor'], veri: V }); await p.ilerlet(1500);
	await p.disaridan((d) => { d.veri.eczane.ilce = 'Yenikent'; d.veri.sk = [['Ayse', 12], ['Mehmet', 7]]; d.yerlesim = [['eczane', 'w'], ['skor', 'w']]; d.araclar = ['eczane', 'skor']; });
	iyi('öbür cihazın seçimi ekrana gelir', [/Yenikent/.test(await p.yazi('.wd[data-k=eczane]')), /12 Ayse/.test(await p.yazi('.wd[data-k=skor]')), await p.var_(N)], [true, true, 0]);
	iyi('kaldırılan aracın önbelleği silinir', Object.keys(await p.depo()).filter((k) => k.includes('namaz')), []);
	await p.git('arac:skor'); await p.bas('.ci [data-t2]'); await p.git('arac:eczane'); await p.bas('.eczane-c [data-a2=""]');
	{ const a = await p.ayar(); iyi('buradaki seçim öbürünü ezmez', [a.veri.eczane, a.araclar, a.veri.sk?.map((q) => q[0])], [{ il: 1, ilce: '' }, ['eczane', 'skor'], ['Ayse', 'Mehmet']]); }
	/* yazılmayı bekleyen seçim, o sırada gelen dosyayla kaybolmaz; aynı kartın öbür alanı gelir */
	await p.evaluate(() => document.querySelector('.eczane-c [data-a2="Sahilkent"]').dispatchEvent(new MouseEvent('click', { bubbles: true })));
	await p.disaridan((d) => { d.veri.eczane.ilce = 'Yenikent'; d.veri.eczane.deneme = 1; d.butce = 900; });
	{ const a = await p.ayar(); iyi('bekleyen seçim korunur', [a.veri.eczane, a.butce], [{ il: 1, ilce: 'Sahilkent', deneme: 1 }, 900]); }
	/* yazarken */
	await p.git('arac:eczane'); await p.bas('[data-t2="eczane.ayar"]'); await p.bas('[data-t2="eczane.ilsec"]');
	await p.evaluate(() => { globalThis.ILK = document.querySelector('[data-fm=eczane_il]'); ILK.focus(); }); await p.keyboard.type('ada');
	await p.disaridan((d) => { d.veri.fm = { eczane_il: 'başka' }; d.veri.eczane.ilce = 'Kozan'; }); await p.keyboard.type('na');
	iyi('yazarken yazılan ve odak kalır', await p.evaluate(() => [document.activeElement === ILK, ILK.value]), [true, 'adana']);
	await p.evaluate(() => ILK.blur()); await p.ilerlet(900); iyi('sonra çizilince de durur', await p.evaluate(() => document.querySelector('[data-fm=eczane_il]').value), 'adana');
	await p.disaridan((d) => { d.dil = 'en'; }); iyi('dil de değişir', /No record/.test(await p.yazi('.wd[data-k=eczane]')), true);
	await p.evaluate(async () => { const o = E.loadData; E.loadData = async () => { throw new SyntaxError('yarım dosya'); }; await E.onExternalSettingsChange?.(); E.loadData = async () => null; await E.onExternalSettingsChange?.(); E.loadData = o; });
	iyi('yarım ya da silinmiş dosya ayarı bozmaz', await p.evaluate(() => E.ayar.araclar), ['eczane', 'skor']);
	await p.close();

	/* ---- iki görünüm ---- */
	p = await ac({ en: 1280, boy: 800, araclar: ['eczane', 'skor'], veri: { eczane: { il: 1, ilce: '' } } }); await p.ikinci();
	const iki = (q) => p.evaluate((q) => { const e = ICERIK2.querySelector(q); if (!e) throw Error('yok ' + q); e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }, q);
	await iki('.wd[data-k=eczane] .go'); await p.ilerlet(1200); await iki('.eczane-c [data-a2="Yenikent"]'); await p.ilerlet(1500);
	await p.git('arac:skor'); await p.bas('.ci [data-t2]');
	iyi('biri ötekinin verisini ezmez', (await p.ayar()).veri.eczane, { il: 1, ilce: 'Yenikent' });
	iyi('öteki görünüm de yenilenir', /Yenikent/.test(await p.yazi('#icerik .wd[data-k=eczane]')), true);
	await p.git('arac'); await p.bas('[data-t2=ared]'); await p.bas('[data-ins=zar]'); await p.ilerlet(900);
	iyi('araç listesi ortak', await p.evaluate(() => { const e = ICERIK2.querySelector('.orb'); return [E.ayar.araclar, !!e]; }), [['eczane', 'skor', 'zar'], true]);
	await iki('[data-tb]'); await iki('[data-t2=ared]'); await iki('[data-ins=zaman]');
	iyi('ikinci görünüm araçları ezmez', (await p.ayar()).araclar, ['eczane', 'skor', 'zar', 'zaman']);
	await p.close();

	/* ---- ayrı pencere: görünüm taşınınca dinleyiciler, odak ve görünürlük yeni belgeden ---- */
	p = await ac({ en: 1280, boy: 800, araclar: ['skor'] });
	await p.evaluate(async () => { const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;inset:0;width:900px;height:700px;z-index:9'; document.body.append(f); await new Promise((q) => { f.onload = q; f.src = 'about:blank'; setTimeout(q, 0); }); const d = f.contentDocument, l = globalThis.DINLE = []; for (const [ad, b] of [['ana', document], ['ayri', d]]) for (const is of ['addEventListener', 'removeEventListener']) { const e = b[is].bind(b); b[is] = (t, g, o) => { if (t === 'visibilitychange') { l.push(ad + (is[0] === 'a' ? '+' : '-')); if (is[0] === 'a') o?.signal?.addEventListener('abort', () => l.push(ad + '-')); } e(t, g, o); }; } globalThis.AYRI = d; d.body.append(document.querySelector('#yaprak')); });
	await p.ilerlet(1500);
	{ const l = await p.evaluate(() => DINLE), say = (q) => l.filter((x) => x === q).length; iyi('ayrı pencerede ekran yeniden kurulur', [await p.evaluate(() => [AYRI.querySelectorAll('.c').length, !!AYRI.querySelector('.c .orb'), AYRI.querySelector('.c .orb').ownerDocument === AYRI]), say('ayri+') > 0, say('ana+')], [[1, true, true], true, 0]); }
	await p.git('arac:skor'); iyi('ayrı pencerede bölüm açılır', await p.evaluate(() => !!AYRI.querySelector('.c.s .ci [data-t2]')), true);
	await p.evaluate(() => O.app.workspace.yaprak.view.onClose());
	{ const l = await p.evaluate(() => DINLE), say = (q) => l.filter((x) => x === q).length; iyi('kapanınca o belgenin dinleyicisi kalmaz', say('ayri+') - say('ayri-'), 0); }
	await p.close();

	/* ---- kaldırılan aracın süren isteği ---- */
	p = await ac({ zaman: '2027-03-14T21:00:00+03:00', araclar: ['namaz', 'liste'], veri: { namaz: { yer: YER } }, cevap: '(u) => /diyanet|imsakiyem|emushaf/.test(u) ? new Promise(() => {}) : undefined' });
	await p.ilerlet(2000); await p.git('arac'); await p.bas('[data-t2=ared]'); await p.bas('[data-ins=namaz]');
	{ const n = (await p.istekler()).length; await p.ilerlet(60000); iyi('kaldırılan araç yedek sunuculara sormaz', [n > 0, (await p.istekler()).slice(n)], [true, []]); }
	await p.close();

	/* ---- bağlantı gelince ---- */
	const W = { eczane: { il: 1, ilce: '' }, yakit: { il: 57 } }, uyan = () => p.evaluate(() => { window.dispatchEvent(new Event('online')); document.dispatchEvent(new Event('visibilitychange')); });
	p = await ac({ araclar: ['eczane', 'yakit'], veri: W, cevap: "() => { if (globalThis.KOPUK ?? 1) throw new Error('net::ERR_INTERNET_DISCONNECTED'); }" });
	for (let i = 0; i < 40; i++) await p.clock.fastForward(30000);
	{ const n = (await p.istekler()).length; await p.clock.fastForward(21000); iyi('bağlantısızken seyrek sorulur', (await p.istekler()).length - n <= 4, true); }
	await p.evaluate(() => { globalThis.KOPUK = 0; }); await uyan(); for (let i = 0; i < 12; i++) await p.ilerlet(2000);
	iyi('bağlantı gelince kartlar dolar', [/alınamıyor/.test(await p.yazi('.wd[data-k=eczane]')), /Benzin \d\d,\d\d/.test(await p.yazi('.wd[data-k=yakit]'))], [false, true]);
	{ const n = (await p.istekler()).filter((u) => u.includes('eczane')).length; for (let i = 0; i < 5; i++) { await uyan(); await p.ilerlet(1000); } iyi('sağlam kayıt yeniden sorulmaz', (await p.istekler()).filter((u) => u.includes('eczane')).length, n); }
	await p.close();
	/* sunucu bozuk: art arda olaylar istek yağdırmaz, EPDK'ya dakikada birden sık gidilmez */
	p = await ac({ araclar: ['eczane', 'yakit'], veri: W, cevap: "() => ({ __durum: 500, metin: '' })" }); await p.ilerlet(5000);
	await p.evaluate(() => { globalThis.IZ = []; }); for (let i = 0; i < 60; i++) { await uyan(); await p.ilerlet(1000); }
	{ const iz = await p.evaluate(() => IZ), e = iz.filter((q) => q[1].includes('eczane')).length, l = ['Akaryakit', 'LPG', 'Bulten'].map((s) => iz.filter((q) => q[1].includes(s)).map((q) => q[0])); iyi('istek yağmuru yok', [e <= 14, l.every((t) => t.length <= 1)], [true, true]); if (e > 14) console.log(e, l); }
	await p.close();
}, 110000);
