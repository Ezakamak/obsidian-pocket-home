/* Hesap makinesi ve çevirici. Önce: npm run build && node test/tarayici/kur.mjs ; sonra: node test/tarayici/hesap.cjs
 * GERCEK_KUR=dosya.json: USD-TRY geçmişi yerine kaynağın gerçek yanıtı (yalnız gözle bakmak için). */
const fs = require('fs'), G = process.env.GERCEK_KUR ? fs.readFileSync(process.env.GERCEK_KUR, 'utf8') : 'null';
const KUR = { USD: 51.6922, EUR: 60.12, GBP: 69.05, CHF: 59.1, SAR: 13.78, JPY: .3321 };
const CEVAP = (ek = '') => `(u) => { ${ek} if (u.includes('tcmb')) return '<Tarih_Date Tarih="31.12.2026">${Object.entries(KUR).map(([k, v]) => `<Currency CurrencyCode="${k}"><Unit>1</Unit><ForexSelling>${v}</ForexSelling></Currency>`).join('')}'; if (u.includes('currency-api')) return { usd: { thb: 31.2, btc: .00001, kpw: 900 } }; if (u.includes('gold-api')) return { price: 3110 }; const g = ${G}; if (g && u.includes('base=USD&quotes=TRY')) return g; }`;
const T = (k) => `[data-t2="hsk"][data-a2="${k}"]`, fr = (l) => l.filter((u) => u.includes('frankfurter'));
require('./ortak.cjs')(async ({ ac, iyi }) => {
	const cevap = CEVAP(), oku = async (p) => [await p.yazi('.hesap-x'), await p.yazi('.hesap-c')], tus = async (p, s) => { for (const k of s) await p.bas(T(k)); };
	/* hesap makinesi: canlı sonuç, etkin işlem, eşittir, geçmiş */
	let p = await ac({ araclar: ['hesap'] }); await p.git('arac:hesap');
	iyi('boş ekran', await oku(p), ['0', '']);
	await tus(p, '1250×'); iyi('binlik ayraç, etkin işlem', [...await oku(p), await p.var_('.hesap-t [aria-pressed=true]')], ['1.250 ×', '', 1]);
	await p.evaluate(() => { document.querySelector('.hesap-t').isaret = 1; });
	await tus(p, '3'); iyi('canlı sonuç', [...await oku(p), await p.var_('.hesap-t [aria-pressed=true]')], ['1.250 × 3', '= 3.750', 0]);
	await p.ilerlet(21000); iyi('tuş takımı yenilemede de yerinde kalır', [await p.evaluate(() => document.querySelector('.hesap-t').isaret), await p.var_('.hesap-t'), ...await oku(p)], [1, 1, '1.250 × 3', '= 3.750']);
	await p.bas(T('=')); iyi('sonuç', await oku(p), ['3.750', '']); iyi('şeritte', await p.yazi('.hesap-g'), '1.250 × 3 =3.750');
	await tus(p, '+20%'); iyi('yüzde', await oku(p), ['3.750 + 20%', '= 4.500']); await p.bas(T('=')); await p.bas(T('=')); iyi('= yinelenir', await p.yazi('.hesap-x'), '5.400');
	await tus(p, '7'); iyi('sonuçtan sonra rakam yeni işlem başlatır', await p.yazi('.hesap-x'), '7');
	await p.bas('[data-t2=hsg][data-a2="2"]'); iyi('dokununca işlem geri gelir', await oku(p), ['1.250 × 3', '= 3.750']);
	await tus(p, 'C5+'); await p.bas('[data-t2=hsg][data-a2="2"]'); iyi('yarım işleme sonucu eklenir', await p.yazi('.hesap-x'), '5 + 3.750');
	await tus(p, 'C5÷0'); await p.bas(T('=')); iyi('sıfıra bölme', await oku(p), ['5 ÷ 0', 'Tanımsız']); await p.bas(T('⌫')); iyi('silince uyarı kalkar', await oku(p), ['5 ÷', '']);
	/* basılı tutma */
	await p.evaluate((q) => document.querySelector(q).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 })), T('⌫')); iyi('basılan tuş yanıt verir', await p.var_('.hesap-t .bas'), 1);
	await p.ilerlet(500); iyi('basılı tutunca silinir', await p.yazi('.hesap-x'), '0');
	await p.evaluate((q) => document.querySelector(q).dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 })), T('⌫')); await tus(p, '⌫8'); iyi('sonra yazılır', [await p.yazi('.hesap-x'), await p.var_('.hesap-t .bas')], ['8', 0]);
	/* kopyalama */
	await p.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { globalThis.PANO = t; } } }); }); await tus(p, 'C1000÷−8'.replace('÷−8', '÷8±')); await p.bas('[data-t2=hskp]');
	iyi('kopyalanan', await p.evaluate(() => [PANO, document.querySelector('.ts').textContent]), ['-125', 'Kopyalandı']);
	await tus(p, 'C5'); iyi('kısa yazı büyük', await p.evaluate(() => parseFloat(document.querySelector('.hesap-x').style.fontSize)), 60); await tus(p, 'C123456789012×9876543'); iyi('uzun yazı küçülür, sığar', await p.evaluate(() => { const e = document.querySelector('.hesap-x'); return [parseFloat(e.style.fontSize) < 40, Math.max(0, e.scrollWidth - e.clientWidth)]; }), [true, 0]);
	for (let i = 0; i < 25; i++) await p.evaluate((q) => { for (const k of q) document.querySelector(k).click(); }, [T('C'), T('9'), T('+'), T(String(i % 10)), T('=')]);
	iyi('geçmiş sınırlı', (await p.ayar()).veri.hsl.length, 20); await p.bas('[data-t2=hssil]'); iyi('geçmiş silinir', [(await p.ayar()).veri.hsl.length, await p.var_('.hesap-g')], [0, 0]);
	/* klavye */
	await p.evaluate(() => { const e = document.querySelector('.hesap-kok'); for (const k of ['Delete', '1', '2', '*', '3', 'Enter']) e.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); }); iyi('klavye', await p.yazi('.hesap-x'), '36');
	iyi('düzgün', await p.duzgun(), []); iyi('ağ isteği yok', fr(await p.istekler()).length, 0); await p.close();
	/* bozuk kayıt, dar ekran, İngilizce */
	p = await ac({ en: 320, boy: 568, dil: 'en', araclar: ['hesap', 'doviz'], yerlesim: [['hesap', 's']], cevap, veri: { hsl: [['<img src=x onerror=alert(1)>', '5'], 7, null, ['1250,5×2', '2501'], ['1' + '0'.repeat(50) + '×9', '9' + '0'.repeat(50)]] } }); iyi('kart son sonucu gösterir', (await p.yazi('.wd[data-k=hesap]')).includes('5'));
	await p.git('arac:hesap'); iyi('İngilizce yazılış', [await p.yazi('[data-t2=hsg][data-a2="1"]'), await p.yazi(T(','))], ['1,250.5 × 2 =2,501', '.']); iyi('320 düzgün', [await p.duzgun(), await p.var_('.hesap-s img')], [[], 0]);
	await p.git('arac:doviz'); iyi('320 çevirici düzgün', await p.duzgun(), []); iyi('İngilizce liste', (await p.yazi('.hesap-iki')).includes('In other currencies')); await p.yaz('[data-fm="@cv"]', '123456789'); iyi('uzun tutar sığar', await p.evaluate(() => { const e = document.querySelector('[data-cvo]'); return e.scrollWidth - e.clientWidth; }), 0); await p.resmi('hesap_320'); await p.close();
	p = await ac({ araclar: ['doviz'], veri: { hsl: 'x', cv: { t: 1, n: '3', s: [['USD', 'TRY'], ['m', 'fit'], ['kg', 'libre'], ['°C', '°F'], ['litre', 'su bardağı'], ['m²', 'dönüm'], ['km/sa', 'mil/sa'], ['saat', 'dakika'], ['GB', 'MB']] } }, cevap }); iyi('araç açılmadan geçmiş sorulmaz', fr(await p.istekler()).length, 0);

	/* çevirici: eski kayıt, liste, eğri */
	await p.git('arac:doviz'); iyi('eski kayıt açılır', [await p.yazi('[data-cvo]'), await p.yazi('[data-cvn]')], ['9,8425', '1 m = 3,2808 fit']); iyi('ölçüde geçmiş sorulmaz', [fr(await p.istekler()).length, await p.var_('.hesap-e')], [0, 0]);
	iyi('öteki birimler', await p.evaluate(() => [...document.querySelectorAll('.hesap-l')].map((e) => e.innerText.replace(/\s+/g, ' '))), ['mm 3.000', 'cm 300', 'km 0,003', 'inç 118,1102', 'yarda 3,2808', 'mil 0,00186411', 'deniz mili 0,00161987']);
	await p.bas('[data-t2=cvh][data-a2="inç"]'); iyi('dokunulan hedef olur', [await p.yazi('[data-cvo]'), (await p.ayar()).veri.cv.s[1]], ['118,1102', ['m', 'inç']]);
	await p.bas('[data-t2=cvt][data-a2="3"]'); iyi('sıcaklık', [await p.yazi('[data-cvo]'), await p.yazi('.hesap-l')], ['37,4', 'K 276,15']); iyi('düzgün 2', await p.duzgun(), []);
	await p.bas('[data-t2=cvt][data-a2="0"]'); await p.ilerlet(300);
	iyi('para', [await p.yazi('[data-cvo]'), await p.yazi('[data-cvn]')], ['155,08', '1 USD = 51,69 TRY']); iyi('öteki paralar', await p.evaluate(() => [...document.querySelectorAll('.hesap-l')].map((e) => e.dataset.a2)), ['EUR', 'XAU', 'GBP', 'CHF', 'SAR']);
	iyi('tek istek, 90 gün', fr(await p.istekler()), ['https://api.frankfurter.dev/v2/rates?from=2026-09-30&base=USD&quotes=TRY']);
	iyi('eğri', [await p.yazi('.hesap-ed'), await p.yazi('.hesap-et'), await p.evaluate(() => document.querySelector('.hesap-yol').getAttribute('d').split('L').length)], ['%5,3', '2 Eki 31 Ara', 91]);
	await p.bas('[data-t2=cvg][data-a2="30"]'); iyi('30 gün', [await p.evaluate(() => document.querySelector('.hesap-yol').getAttribute('d').split('L').length), await p.yazi('.hesap-eb small'), (await p.ayar()).veri.cv.g], [31, 'Son 30 gün', 30]);
	/* eğride gezinme; arka plan yenilemesi parmağın altındaki eğriyi değiştirmez */
	await p.evaluate(() => { document.querySelector('.ci').scrollTop = 0; }); const r = await p.evaluate(() => { const q = document.querySelector('.hesap-ep').getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; });
	await p.mouse.move(r[0] + r[2] / 2, r[1] + r[3] / 2); await p.mouse.down(); iyi('gezinince gün ve değer', [await p.yazi('.hesap-eb small'), /^\d\d,\d\d TRY$/.test(await p.yazi('.hesap-ed'))], ['16 Aralık Çarşamba', true]); await p.resmi('hesap_gez');
	await p.ilerlet(21000); iyi('yenilenince sürer', await p.yazi('.hesap-eb small'), '16 Aralık Çarşamba'); await p.mouse.up(); await p.mouse.move(5, 5); iyi('bırakınca döner', [await p.yazi('.hesap-eb small'), await p.var_('.gez')], ['Son 30 gün', 0]);
	/* yazarken kutu yerinde kalır */
	await p.evaluate(() => { document.querySelector('[data-fm="@cv"]').isaret = 1; }); await p.yaz('[data-fm="@cv"]', '1.250,50'); iyi('tutar yazılır', [await p.yazi('[data-cvo]'), await p.yazi('.hesap-l b'), await p.evaluate(() => document.querySelector('[data-fm="@cv"]').isaret)], ['64.641,10', '1.075,20', 1]); await p.yaz('[data-fm="@cv"]', 'abc'); iyi('geçersiz tutar', [await p.yazi('[data-cvo]'), await p.yazi('.hesap-l b')], ['–', '–']); await p.yaz('[data-fm="@cv"]', '100');
	await p.bas('[data-t2=cvd]'); iyi('yön değişince yeni istek yok', [await p.yazi('[data-cvo]'), fr(await p.istekler()).length, (await p.yazi('.hesap-en')).startsWith('0,01')], ['1,93', 1, true]);
	await p.evaluate(() => { const s = document.querySelector('[data-cv="0"]'); s.value = 'USD'; s.dispatchEvent(new Event('input', { bubbles: true })); }); await p.ilerlet(300); iyi('iki yana aynı para: yer değiştirir', (await p.ayar()).veri.cv.s[0], ['USD', 'TRY']);
	await p.bas('[data-t2=cvh][data-a2="XAU"]'); await p.ilerlet(300); iyi('altın gram olarak', [await p.yazi('[data-cvn]'), await p.yazi('.hesap-en')].map((q) => /0,01/.test(q)), [true, true]);
	const depo = await p.depo(); await p.close(); p = await ac({ araclar: ['doviz'], cevap, depo, zaman: '2026-12-31T23:10:00+03:00' }); await p.git('arac:doviz'); await p.ilerlet(400); iyi('gün içinde önbellekten', [fr(await p.istekler()).length, await p.var_('.hesap-yol')], [0, 1]); await p.close();
	/* kaynak bu parayı bilmiyor, kaynak kapalı, kur yok */
	const cv = (a, b) => ({ cv: { t: 0, n: '1', s: [[a, b], ['cm', 'inç'], ['kg', 'libre'], ['°C', '°F'], ['litre', 'su bardağı'], ['m²', 'dönüm'], ['km/sa', 'mil/sa'], ['saat', 'dakika'], ['GB', 'MB']] } });
	p = await ac({ araclar: ['doviz'], cevap, veri: cv('KPW', 'TRY') }); await p.git('arac:doviz'); await p.ilerlet(400); iyi('serisi olmayan parada eğri yok', [await p.var_('.hesap-e'), (await p.yazi()).includes('Frankfurter'), await p.var_('.hesap-l')], [0, false, 5]); await p.close();
	p = await ac({ araclar: ['doviz'], cevap: CEVAP("if (u.includes('frankfurter')) return globalThis.AC_ ? undefined : { __durum: 500, metin: 'x' };") }); await p.git('arac:doviz'); await p.ilerlet(3000); iyi('kaynak kapalı', [await p.yazi('.hesap-e'), await p.yazi('[data-cvo]')], ['Geçmiş kurlar şu an alınamıyor Yeniden dene', '51,69']); await p.ilerlet(6000); await p.evaluate(() => { globalThis.AC_ = 1; }); await p.bas('[data-t2=cvy]'); await p.ilerlet(500); iyi('yeniden dene', await p.var_('.hesap-yol'), 1); await p.close();
	p = await ac({ araclar: ['doviz'], cevap: "(u) => ({ __durum: 503, metin: '' })" }); await p.git('arac:doviz'); await p.ilerlet(3000); iyi('kur yokken', [(await p.yazi()).includes('Kurlar şu an alınamıyor'), fr(await p.istekler()).length], [true, 0]); await p.close();
	/* hareketli: basamaklar yerine oturur, yazı hemen doğrudur; yatay ve geniş ekran */
	p = await ac({ en: 852, boy: 393, araclar: ['hesap', 'doviz'], cevap, hareket: true, veri: { hsl: [['84,5÷4', '21,125'], ['3750+20%', '4500'], ['1250×3', '3750']] } }); await p.git('arac:hesap'); await tus(p, '12×'); await p.bas(T('4')); iyi('hareketli yazı', await oku(p), ['12 × 4', '= 48']); await p.waitForTimeout(500); iyi('geçiş bitince düz yazı', await p.var_('.hesap-h'), 0); await p.bas(T('=')); iyi('hareketli sonuç', await p.yazi('.hesap-x'), '48');
	iyi('yatay düzgün', [await p.duzgun(), await p.evaluate(() => { const e = document.querySelector('.ci'); return e.scrollHeight - e.clientHeight < 2; })], [[], true]); await p.git('arac:doviz'); await p.ilerlet(400); iyi('yatay çevirici', [await p.duzgun(), await p.evaluate(() => { const a = document.querySelector('.hesap-cv').getBoundingClientRect(), b = document.querySelector('.hesap-e').getBoundingClientRect(); return b.left > a.right && b.top < a.bottom; })], [[], true]); await p.close();
	p = await ac({ en: 1280, boy: 800, araclar: ['hesap', 'doviz'], cevap, hareket: true }); await p.git('arac:hesap'); await p.keyboard.type('1250*3'); iyi('bilgisayarda klavye', await oku(p), ['1.250 × 3', '= 3.750']); iyi('masaüstü düzgün', await p.duzgun(), []); await p.waitForTimeout(400); await p.resmi('hesap_genis'); await p.close();
});
