/* Nöbetçi eczane kartı: ilk açılış, il ve ilçe seçimi, gece yarısından sonra akşamki liste, uzaklık, eksik ilçe, hata. RESIM=1 ekran resimlerini test/cikti/eczane_*.png olarak yazar. */
require('./ortak.cjs')(async ({ ac, iyi }) => {
	const W = '.wd[data-k=eczane]', V = { eczane: { il: 1, ilce: 'Sahilkent' } }, resim = async (p, ad) => { if (process.env.RESIM) await p.resmi('eczane_' + ad); };
	const giden = async (p) => (await p.istekler()).filter((u) => /eczane/.test(u)), adlar = (p) => p.evaluate(() => [...document.querySelectorAll('.eczane-k h3')].map((e) => e.textContent.replace(' Eczanesi', '')));
	/* saatler tek tek işletilmez, atlanır */
	const atla = async (p, ms) => { await p.clock.fastForward(ms); await p.ilerlet(2500); };
	const ilce = (a) => `.eczane-c [data-a2="${a}"]`;

	/* seçilmeden istek yok; hava durumundaki il yalnız öneridir */
	let p = await ac({ araclar: ['eczane'], konum: { ad: 'Örnekilçe, Rize, Türkiye', en: 41, boy: 40.5 } });
	iyi('ilk kart', await p.yazi(W), 'Nöbetçi eczane İlini seç');
	await p.git('arac:eczane');
	iyi('81 il ve öneri', [await p.var_('[data-iller] button'), await p.yazi('.eczane-il.on')], [81, '53 Rize Hava durumundaki il']);
	iyi('il seçimi düzgün', await p.duzgun(), []);
	iyi('seçmeden istek yok', await giden(p), []);
	await p.yaz('[data-fm=eczane_il]', 'KAR');
	iyi('süzme', await p.evaluate(() => [...document.querySelectorAll('[data-iller] button')].filter((e) => !e.hidden).map((e) => e.querySelector('span').textContent)), ['Kars', 'Karaman', 'Karabük']);
	await p.yaz('[data-fm=eczane_il]', 'zzz');
	iyi('bulunamadı', await p.evaluate(() => !document.querySelector('.eczane-yb').hidden));
	await p.yaz('[data-fm=eczane_il]', 'adana'); await p.gonder('.ci form');
	iyi('Enter tek ili seçer, ilçe sorulur', [await p.yazi('.eczane-ild strong'), await p.var_('.eczane-ilc button')], ['Adana', 16]);
	iyi('ilçe seçimi düzgün', await p.duzgun(), []);
	await p.bas('.eczane-ilc [data-a2="Kozan"]');
	iyi('saklanır', (await p.ayar()).veri.eczane, { il: 1, ilce: 'Kozan' });
	iyi('yalnız ilin sayfası istenir', [...new Set(await giden(p))], ['https://nobetcieczane.org/adana']);
	iyi('kayıt yoksa nöbetçi yok denmez', /Kozan için kayıt yok Bu, nöbetçi eczane olmadığı anlamına gelmez/.test(await p.yazi()));
	iyi('resmî bağlantılar', await p.evaluate(() => [...document.querySelectorAll('.eczane-l a')].map((a) => a.href)), ['https://www.adanaeo.org.tr/nobetci-eczaneler', 'https://www.turkiye.gov.tr/saglik-titck-nobetci-eczane-sorgulama']);
	iyi('eksik ilçe düzgün', await p.duzgun(), []);
	await p.bas(ilce(''));
	iyi('bütün il', [(await p.yazi('.eczane-ha')), await p.var_('.eczane-k')], ['Bu gece 6 nöbetçi eczane', 6]);
	await p.close();

	/* akşam: sıralama, arama ve harita bağları */
	p = await ac({ araclar: ['eczane'], veri: V, zaman: '2026-12-31T20:10:00+03:00', izin: { latitude: 37.13, longitude: 35.43 } }); await p.ilerlet(600);
	iyi('geniş kart', await p.yazi(W), '3 Sahilkent nöbetçi eczane Deniz Eczanesi Liman Cad. No:12/A Umut Eczanesi Sahil Bulvari No:140 Papatya Eczanesi Ada Sok. No:5');
	await p.git('arac:eczane');
	iyi('gece boyu açık olan önce', await adlar(p), ['Deniz', 'Umut', 'Papatya']);
	iyi('hangi gece, ne zamana kadar', await p.yazi('.eczane-h footer'), '31 Aralık Perşembe gecesi 12 sa 19 dk kaldı 08:30 nöbet bitiyor');
	iyi('erken kapanan ve notu', /Papatya Eczanesi Kapanış 23:59 Ada Sok\. No:5 24:00'den sonra: Tepekent/.test(await p.yazi()));
	iyi('arama numarası', await p.evaluate(() => document.querySelector('.eczane-k .br').href), 'tel:+903225550110');
	iyi('harita noktayı açar', /37\.01.*35\.31/.test(await p.evaluate(() => document.querySelectorAll('.eczane-k a')[1].href)));
	iyi('aramadan gitme', (await p.yazi()).includes('Gitmeden önce arayın'));
	iyi('ekran düzgün', await p.duzgun(), []);
	await resim(p, 'aksam');
	/* konum yalnız dokununca istenir, bütün ile bakılır */
	await p.bas('.eczane-yk'); await p.waitForTimeout(150); await p.ilerlet(400);
	iyi('yakına göre', [await p.yazi('.cn-y'), (await adlar(p)).slice(0, 3)], ['Adana', ['Bahar', 'Gonca', 'Umut']]);
	iyi('en yakın', /^Sana en yakın 1,4 km Bahar Eczanesi$/.test(await p.yazi('.eczane-ha')), true);
	iyi('konum hiçbir yere yazılmaz', /37\.13|35\.43/.test(JSON.stringify([await p.ayar(), await p.istekler(), await p.depo()])), false);
	iyi('yakın düzgün', await p.duzgun(), []);
	await resim(p, 'yakin');
	await p.evaluate(() => { document.querySelector('.ci').scrollTop = 380; }); await resim(p, 'yakin2');
	await p.bas(ilce('Sahilkent')); await p.bas('.eczane-yk');
	iyi('sıralama kapanınca seçili ilçeye döner', [await p.yazi('.cn-y'), (await adlar(p))[0]], ['Sahilkent, Adana', 'Deniz']);
	const once = (await giden(p)).length;

	/* gece yarısı: akşamki liste geçerli, kapananlar ayrılır */
	await atla(p, 4 * 36e5);
	iyi('00.10: kapanan ayrılır', [await p.yazi('.eczane-ha'), await adlar(p), await p.yazi('.eczane-bt')], ['Bu gece 2 nöbetçi eczane', ['Deniz', 'Umut'], "Papatya Eczanesi 24:00'den sonra: Tepekent"]);
	iyi('00.10: gecenin adı değişmez', (await p.yazi('.eczane-h footer')).startsWith('31 Aralık Perşembe gecesi'));
	iyi('üç saatte bir sorulur', (await giden(p)).length - once <= 2);
	const D = await p.depo(); await p.close();

	/* kaynak gece yarısı ertesi geceye geçerse saklanan liste durur; bağlantısız da açılır */
	const ERTESI = `(u) => u.includes('nobetcieczane') ? globalThis.eczaneSayfa('Adana', [['Yarin', 'Sahilkent', 'Ada Sok. No:1', '', 37, 35]], '2027-01-01') : undefined`;
	p = await ac({ araclar: ['eczane'], veri: V, zaman: '2027-01-01T03:20:00+03:00', depo: D, cevap: ERTESI, dilim: 'America/New_York' }); await p.ilerlet(3000);
	iyi('03.20: saklanan gece', (await p.yazi(W)).startsWith('2 Sahilkent nöbetçi eczane Deniz'));
	await p.git('arac:eczane');
	iyi('başka saat diliminde de Türkiye saati', await p.yazi('.eczane-h footer'), '31 Aralık Perşembe gecesi 5 sa 9 dk kaldı 08:30 nöbet bitiyor');
	await atla(p, 5.3 * 36e5);
	iyi('08.40: nöbet bitti', /Gece nöbeti bitti Yeni liste sabah 9’dan sonra gelir/.test(await p.yazi()));
	await atla(p, 36e5);
	iyi('09.40: yeni günün listesi', [await p.yazi('.eczane-ha'), await adlar(p)], ['Bugün 1 nöbetçi eczane', ['Yarin']]);
	iyi('başlamadan önce başlangıç', /^1 Ocak Cuma 9 sa \d+ dk kaldı 19:00 nöbet başlıyor$/.test(await p.yazi('.eczane-h footer')));
	await p.close();
	/* saklanan yoksa başka gecenin listesi gösterilmez */
	p = await ac({ araclar: ['eczane'], veri: V, zaman: '2027-01-01T03:20:00+03:00', cevap: ERTESI }); await p.ilerlet(3000);
	iyi('yanlış gece gösterilmez', await p.yazi(W), 'Sahilkent Liste şu an alınamıyor');
	await p.git('arac:eczane');
	iyi('hata ekranı resmî listeye götürür', [/Bu gecenin listesi şu an alınamıyor/.test(await p.yazi()), await p.var_('.eczane-l a')], [true, 2]);
	iyi('hata düzgün', await p.duzgun(), []);
	await p.close();

	/* saatleri varsayılan olan il, dar ekran, dış metin kaçışlı */
	p = await ac({ araclar: ['eczane'], en: 320, boy: 568, veri: V, cevap: `(u) => u.includes('nobetcieczane') ? globalThis.eczaneSayfa('Adana', ['<img src=x onerror=globalThis.KOTU=1>', 'Çok Uzun Adlı Yıldızlıtepe Mahallesi Yeni Hastane Karşısı', 'Ada'].map((a) => [a, 'Sahilkent', 'Cumhuriyet Mahallesi Uzunçarşı Caddesi Örnek Apartmanı Altı No:128/B', 'Eski devlet hastanesinin acil kapısının tam karşısı', '', '', 19, 33])) : undefined` });
	await p.ilerlet(600); await p.git('arac:eczane');
	iyi('saat uydurulmaz', await p.yazi('.eczane-h footer'), '31 Aralık Perşembe gecesi Saat belirsiz');
	iyi('konum bilgisi yoksa sıralama düğmesi yok', await p.var_('.eczane-yk'), 0);
	iyi('dış metin kaçışlı', await p.evaluate(() => globalThis.KOTU ?? 0), 0);
	iyi('320 düzgün', await p.duzgun(), []);
	await resim(p, 'dar');
	await p.close();
	/* konum izni yoksa liste olduğu gibi kalır */
	p = await ac({ araclar: ['eczane'], veri: V, zaman: '2027-01-01T13:10:00+03:00' }); await p.ilerlet(600); await p.git('arac:eczane');
	iyi('gündüz: bu akşamın listesi', [await p.yazi('.eczane-ha'), await p.yazi('.eczane-h footer')], ['Bugün 3 nöbetçi eczane', '1 Ocak Cuma 5 sa 49 dk kaldı 19:00 nöbet başlıyor']);
	await p.bas('.eczane-yk'); await p.waitForTimeout(200); await p.ilerlet(21000);
	iyi('konum yoksa sıra değişmez', [await p.yazi('.eczane-yk'), await adlar(p)], ['Yakına göre sırala', ['Deniz', 'Umut', 'Papatya']]);
	await p.close();

	/* konum eskir: ana ekran kartı eski konumla sıralamaz, düğme yeniden sorar */
	p = await ac({ araclar: ['eczane'], veri: V, zaman: '2027-03-14T21:00:00+03:00', izin: { latitude: 37.01, longitude: 35.31 } });
	await p.evaluate(() => { globalThis.SORU = 0; const g = navigator.geolocation, o = g.getCurrentPosition.bind(g); Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: (ok, no, a) => { SORU++; o((k) => setTimeout(() => ok(k), globalThis.GEC ?? 0), no, { ...a, maximumAge: 0 }); } } }); });
	const bekle = async (ms = 600) => { await p.waitForTimeout(150); await p.ilerlet(ms); }, evde = async () => { await p.bas('[data-tb]'); await p.keyboard.press('Escape'); await p.ilerlet(600); };
	await p.git('arac:eczane'); await p.bas('.eczane-yk'); await bekle();
	iyi('A noktasında en yakın', [/en yakın 10 m Deniz/.test(await p.yazi('.eczane-ha')), await p.evaluate(() => SORU)], [true, 1]);
	await p.bas('.eczane-yk'); await p.bas('.eczane-yk'); iyi('taze konum yeniden sorulmaz', [await p.evaluate(() => SORU), /en yakın/.test(await p.yazi('.eczane-ha'))], [1, true]);
	await evde(); await p.context().setGeolocation({ latitude: 37.15, longitude: 35.45 }); await atla(p, 4 * 60e3); await p.ilerlet(20500);
	iyi('kart eski konumla uzaklık yazmaz', / \d+ m\b|km/.test(await p.yazi(W)), false);
	await p.git('arac:eczane'); iyi('ekran da eski uzaklığı yazmaz', await p.var_('.eczane-u'), 0);
	await p.bas('.eczane-yk'); await bekle(); iyi('B noktasında yeniden sorulur', [/en yakın 10 m Gonca/.test(await p.yazi('.eczane-ha')), await p.evaluate(() => SORU)], [true, 2]);
	await atla(p, 40 * 60e3); await p.ilerlet(20500); iyi('uzun süre açık kalan ekran en yakın demez', [await p.yazi('.eczane-yk'), /en yakın/.test(await p.yazi('.eczane-ha')), await p.evaluate(() => SORU)], ['Yakına göre sırala', false, 2]);
	/* konum, ekran kapandıktan sonra gelir */
	await p.evaluate(() => { globalThis.GEC = 6000; }); const kart = await p.yazi(W); await p.bas('.eczane-yk'); await bekle(300); await evde(); await bekle(9000); await p.ilerlet(20500);
	iyi('geç gelen konum kartı değiştirmez', [await p.yazi(W), /^3 Sahilkent/.test(kart)], [kart, true]);
	await p.git('arac:eczane'); iyi('ekran yeniden açılınca aranıyor kalmaz', await p.yazi('.eczane-yk'), 'Yakına göre sırala');
	await p.close();

	/* İngilizce, yatay, masaüstü */
	for (const [ad, en, boy] of [['yatay', 852, 393], ['tablet', 820, 1180], ['masaustu', 1280, 800]]) {
		p = await ac({ araclar: ['eczane'], en, boy, veri: V, dil: ad === 'yatay' ? 'en' : 'tr', izin: { latitude: 37.13, longitude: 35.43 } }); await p.ilerlet(600); await p.git('arac:eczane');
		await p.bas('.eczane-yk'); await p.waitForTimeout(150); await p.ilerlet(400);
		iyi(ad + ' düzgün', await p.duzgun(), []); await resim(p, ad); await p.close();
	}
});
