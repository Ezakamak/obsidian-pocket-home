/* Otobüs: üç şehirde durak bulma, hat seçme, canlı liste, ana ekran kartı; olmayan durak, kopuk bağlantı, şehir değiştirince kayıtlı durağın kalması, istek sayısı, dar ve yatay ekran. RESIM=1 ekran resimlerini test/cikti/otobus_*.png olarak yazar. */
require('./ortak.cjs')(async ({ ac, iyi }) => {
	const W = '.wd[data-k=bus]', OTO = /ego\.gov\.tr|izmir\.bel\.tr|iett\.istanbul/, sk = (s) => `.seg [data-a2="${s}"]`, resim = async (p, ad) => { if (process.env.RESIM) await p.resmi('otobus_' + ad); };
	const giden = async (p) => (await p.istekler()).filter((u) => OTO.test(u)), secili = (p) => p.evaluate(() => [...document.querySelectorAll('.ci [data-t2=hat][aria-pressed=true]')].map((e) => e.dataset.a2)), kutu = (p) => p.evaluate(() => document.querySelector('[data-fm=du]').value);
	const ara = async (p, n) => { await p.yaz('[data-fm=du]', n); await p.gonder('.ci form'); await p.ilerlet(1500); }, satir = (p) => p.evaluate(() => [...document.querySelectorAll('.ci .ln')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
	const K = { ankara: { sehir: 'ankara', durak: '10001', hatlar: ['A1', 'A2-3'], yurume: 5 }, izmir: { sehir: 'izmir', durak: '10108', hatlar: ['23', '671', '80'], yurume: 2 }, istanbul: { sehir: 'istanbul', durak: '220602', hatlar: ['15KÇ', '14M', '34AS'], yurume: 3 } };

	await Promise.all([
		/* ilk kurulum: şehir seçilir, olmayan numara, bulunan durak, hatlar */
		(async () => {
			let p = await ac({ araclar: ['bus'] });
			iyi('ilk kart', await p.yazi(W), 'Durak seç Durak numaranı yaz');
			await p.git('bus');
			iyi('üç şehir', [await p.evaluate(() => [...document.querySelectorAll('.ci .seg button')].map((e) => `${e.textContent} ${e.ariaSelected}`)), await giden(p)], [['Ankara true', 'İzmir false', 'İstanbul false'], []]);
			for (const [s, y] of [['ankara', "EGO'ya"], ['izmir', "İzmir Büyükşehir Belediyesi'ne"], ['istanbul', "İETT'ye"]]) { await p.bas(sk(s)); iyi('numaranın gittiği yer ' + s, (await p.yazi()).includes(`Yalnız bu numara ${y} gider.`)); }
			iyi('şehir değiştirmek istek göndermez, şehri kaydetmez', [await giden(p), (await p.ayar()).otobus?.sehir ?? 'ankara'], [[], 'ankara']);
			await ara(p, '12'); iyi('kısa numara sorulmaz', await giden(p), []);
			await ara(p, '999999');
			iyi('olmayan durak', [/Bu numarada bir durak bulunamadı\./.test(await p.yazi()), await kutu(p), (await p.ayar()).otobus?.durak ?? ''], [true, '999999', '']);
			await ara(p, '220602');
			iyi('durağın adı, ilçesi, yönü', /Üçevler Camii Örnekköy, İncirli Meydanı yönü 14M Yeni İskele - Çınaraltı 15KÇ Üçevler Camii Önü \/ Bağ - İncirli İlkokulu/.test(await p.yazi()));
			iyi('ilk üç hat seçili', await secili(p), ['14M', '15KÇ', '34AS']);
			const o = (await giden(p)).length;
			await p.bas('[data-a2="121A"]'); await p.bas('[data-a2="34AS"]'); await p.ilerlet(1000);
			iyi('hat seçimi kaydedilir', (await p.ayar()).otobus, { sehir: 'istanbul', durak: '220602', hatlar: ['14M', '15KÇ', '121A'], yurume: 5 });
			iyi('hat seçmek yeni istek getirmez', (await giden(p)).length, o);
			await resim(p, 'durak'); iyi('durak ekranı düzgün', await p.duzgun(), []);
			await p.bas('[data-t2=bde]');
			iyi('canlı liste', await satir(p), ['14M Çınaraltı - Yeni İskele, sonraki 22 dk 4 dk', '15KÇ Üçevler Camii Önü - İncirli İlkokulu 7 dk', '121A Beykent - Ortaköy – Yaklaşan araç yok']);
			/* kayıtlı durak İstanbul'da: başka şehirde aramak onu silmez */
			await p.bas('[data-t2=bde]'); await p.bas(sk('izmir'));
			iyi('başka şehirde kutu boş, hatlar gizli', [await kutu(p), await p.var_('.ci [data-t2=hat]')], ['', 0]);
			await ara(p, '55555');
			iyi('bulunamayınca kayıtlı durak kalır', [/bulunamadı/.test(await p.yazi()), (await p.ayar()).otobus], [true, { sehir: 'istanbul', durak: '220602', hatlar: ['14M', '15KÇ', '121A'], yurume: 5 }]);
			await p.bas(sk('istanbul'));
			iyi('geri dönünce yarım numara kalır, hatlar görünür', [await kutu(p), await secili(p)], ['55555', ['14M', '15KÇ', '121A']]);
			await p.bas('[data-t2=bde]'); iyi('canlı liste duruyor', (await satir(p)).length, 3);
			await p.bas('[data-t2=bde]'); await p.bas(sk('izmir')); await ara(p, '10108');
			iyi('bulununca şehir, durak ve hatlar birlikte değişir', [(await p.ayar()).otobus, await secili(p)], [{ sehir: 'izmir', durak: '10108', hatlar: ['23', '80', '671'], yurume: 5 }, ['23', '80', '671']]);
			iyi('İzmir durağı', /Işıklar İskelesi Örnekyaka 23 Işıklar - Konak/.test(await p.yazi()));
			await p.bas(sk('ankara')); await ara(p, '10001'); await p.bas('[data-t2=bde]'); await p.ilerlet(1000);
			iyi('Ankara', [await satir(p), (await p.ayar()).otobus], [['A1 Çamlık-İstasyon, sonraki 24 dk 6 dk', 'A2-3 Gölbaşı Yolu-Merkez 23:40 Canlı araç yok, saat tarifeden'], { sehir: 'ankara', durak: '10001', hatlar: ['A1', 'A2-3'], yurume: 5 }]);
			iyi('yalnız durak numarası gider', [...new Set((await giden(p)).map((u) => new URL(u)).flatMap((u) => [...u.searchParams.entries()].filter(([k]) => !/^(FNC|VER|LAN|langid|\$select)$/.test(k)).map(([, v]) => v)))].sort(), ['10001', '10108', '220602', '55555', '999999', 'A1', 'A2-3', 'DurakKodu eq 10108', 'DurakKodu eq 55555'].sort());
			await p.close();
			/* havanın şehri yalnız ilk seçimi önerir */
			p = await ac({ araclar: ['bus'], konum: { ad: 'X', en: 41.1, boy: 29.1 } }); await p.git('bus');
			iyi('hava şehri önerilir', await p.evaluate(() => document.querySelector('.ci .seg [aria-selected=true]').textContent), 'İstanbul'); iyi('öneri istek göndermez', await giden(p), []);
			await p.close();
		})(),
		/* eski ayar: şehir alanı yok */
		(async () => {
			const { sehir, ...eski } = K.ankara, p = await ac({ araclar: ['bus'], otobus: eski }); await p.ilerlet(1000);
			iyi('eski ayar Ankara olarak sürer', await p.yazi(W), 'Otobüs 6 dk A1 Çamlık-İstasyon A1 için 1 dk içinde çık'.replace('Otobüs ', ''));
			await p.git('bus'); iyi('eski ayar, ekran', /Çamlık Parkı durağı/.test(await p.yazi())); iyi('Ankara kaynağı', /Kaynak: EGO$/.test(await p.yazi()));
			iyi('yalnız EGO', (await giden(p)).every((u) => u.includes('ego.gov.tr')));
			await p.close();
		})(),
		/* İzmir */
		(async () => {
			const p = await ac({ araclar: ['bus'], otobus: K.izmir }); await p.ilerlet(1000);
			iyi('İzmir kartı', await p.yazi(W), '3 dk 23 Işıklar - Konak 23 için 1 dk içinde çık');
			await p.git('bus'); await resim(p, 'izmir');
			iyi('İzmir listesi: eski konumlu araç yok', await satir(p), ['23 Işıklar - Konak, sonraki 23 dk 3 dk', '671 Fenerli Aktarma Merkezi - Şirintepe Aktarma 14 dk', '80 Üçpınar - Haliç Metro – Yaklaşan araç yok']);
			iyi('atıf ve lisans bağlantısı', [/Kaynak: İzmir Büyükşehir Belediyesi açık verisi, CC BY 4\.0$/.test(await p.yazi()), await p.evaluate(() => document.querySelector('.ci .cn-k a').href)], [true, 'https://creativecommons.org/licenses/by/4.0/']);
			iyi('üç hat tek istek', (await giden(p)).filter((u) => u.includes('DuragaYaklasan')).length, 1);
			/* gizliyken sorulmaz */
			const say = async () => (await giden(p)).length, n = await say();
			await p.evaluate(() => Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })); await p.ilerlet(120000);
			iyi('gizliyken istek yok', await say(), n);
			await p.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); await p.ilerlet(1500);
			iyi('öne gelince bir istek', await say(), n + 1);
			await p.ilerlet(61000); const m = await say(); iyi('yakın araçta dakikada en çok üç istek', m - n - 1 >= 2 && m - n - 1 <= 3);
			await p.close();
		})(),
		/* İstanbul: tam dakika, B işareti, bağlantı kopması */
		(async () => {
			const p = await ac({ araclar: ['bus'], otobus: K.istanbul }); await p.ilerlet(1000);
			iyi('İstanbul kartı', await p.yazi(W), '4 dk 14M Çınaraltı - Yeni İskele 14M için 1 dk içinde çık');
			await p.git('bus'); await resim(p, 'istanbul');
			iyi('İstanbul listesi, B planlanan saattir', await satir(p), ['14M Çınaraltı - Yeni İskele, sonraki 22 dk 4 dk', '15KÇ Üçevler Camii Önü - İncirli İlkokulu 7 dk', '34AS Söğütlü - Avcı 20:41 Araç daha yola çıkmadı ya da sinyali yok']);
			iyi('İETT kaynağı', /Kaynak: İETT$/.test(await p.yazi()));
			/* bağlantı gidince eldeki yanıt üç dakika daha sayar, sonra açıkça söylenir */
			await p.evaluate(() => { globalThis.CEVAP = () => ({ __durum: 503, metin: '<html><body>Hata</body></html>' }); });
			await p.ilerlet(81000); iyi('bir dakika sonra bir eksik', (await satir(p)).slice(0, 2), ['14M Çınaraltı - Yeni İskele, sonraki 21 dk 3 dk', '15KÇ Üçevler Camii Önü - İncirli İlkokulu 6 dk']);
			await p.ilerlet(150000); iyi('eskiyen yanıt gösterilmez', await satir(p), ['15KÇ Üçevler Camii Önü / Bağ - İncirli İlkokulu – Servise ulaşılamadı', '14M Yeni İskele - Çınaraltı – Servise ulaşılamadı', '34AS Söğütlü - Avcı – Servise ulaşılamadı']);
			iyi('hatalı ekran düzgün', await p.duzgun(), []);
			await p.evaluate(() => { globalThis.CEVAP = undefined; window.dispatchEvent(new Event('online')); }); await p.ilerlet(25000);
			iyi('bağlantı gelince yenilenir', (await satir(p))[0], '14M Çınaraltı - Yeni İskele, sonraki 22 dk 4 dk');
			await p.close();
		})(),
		/* bağlantı hiç yok; yavaş yanıt sürerken şehir değişir */
		(async () => {
			let p = await ac({ araclar: ['bus'], otobus: K.istanbul, cevap: "() => ({ __durum: 503, metin: '' })" }); await p.ilerlet(3000);
			iyi('bağlantısız kart', await p.yazi(W), '– 15KÇ, servise ulaşılamadı');
			await p.git('bus'); await p.bas('[data-t2=bde]'); await p.ilerlet(3000);
			iyi('hatlar alınamayınca söylenir', /Servise ulaşılamadı\. Biraz sonra yeniden dene\./.test(await p.yazi()));
			await p.bas(sk('izmir')); await ara(p, '10108'); await p.ilerlet(3000);
			iyi('ulaşılamayan servis, olmayan duraktan ayrı', [/Servise ulaşılamadı\./.test(await p.yazi()), /bulunamadı/.test(await p.yazi()), (await p.ayar()).otobus], [true, false, K.istanbul]);
			await p.close();
			p = await ac({ araclar: ['bus'], otobus: K.ankara, cevap: "(u) => u.includes('izmir.bel.tr') ? new Promise((ok) => setTimeout(() => ok({ value: [{ DurakKodu: 10108, DurakAdi: 'GEÇ' }], Kod: 0, Data: [{ HatNo: '1', Adi: 'GEÇ' }] }), 3000)) : undefined" }); await p.ilerlet(600);
			await p.git('bus'); await p.bas('[data-t2=bde]'); await p.bas(sk('izmir')); await ara(p, '10108'); iyi('arama sürüyor', /Aranıyor/.test(await p.yazi()));
			await p.bas(sk('ankara')); await p.ilerlet(5000);
			iyi('bırakılan aramanın geç yanıtı durağı değiştirmez', [(await p.ayar()).otobus, await secili(p)], [K.ankara, ['A1', 'A2-3']]);
			await p.close();
		})(),
		/* ayar sekmesi ve başka cihazdan değişen şehir */
		(async () => {
			const p = await ac({ araclar: ['bus'], otobus: K.ankara }); await p.ilerlet(800);
			const sec = (sehir, n) => p.evaluate(([sehir, n]) => { const q = (k) => SEKME.containerEl.querySelector(`[data-ad="${k}"]`), s = q('Durağın şehri').querySelector('select'), i = q('Durak numarası').querySelector('input'); s.value = sehir; s.oninput(); i.value = n; i.oninput(); q('Durak numarası').querySelector('button').click(); }, [sehir, n]), alt = () => p.evaluate(() => SEKME.containerEl.querySelector('[data-ad="Durak numarası"]').nextElementSibling.textContent);
			await p.evaluate(() => SEKME.display());
			iyi('ayarda şehir seçimi', await p.evaluate(() => { const s = SEKME.containerEl.querySelector('[data-ad="Durağın şehri"] select'); return [s.value, [...s.options].map((o) => o.textContent)]; }), ['ankara', ['Ankara', 'İzmir', 'İstanbul']]);
			await sec('izmir', '55555'); await p.ilerlet(600); iyi('ayarda olmayan durak', [await alt(), (await p.ayar()).otobus], ['Durak bulunamadı', K.ankara]);
			await sec('istanbul', '220602'); await p.ilerlet(600); iyi('ayarda bulunan durak', [/^Üçevler Camii durağı/.test(await alt()), (await p.ayar()).otobus], [true, { sehir: 'istanbul', durak: '220602', hatlar: [], yurume: 5 }]);
			await p.disaridan((d, a) => { d.otobus = a; }, K.izmir); await p.ilerlet(1500);
			iyi('eşitlemeyle gelen şehir', await p.yazi(W), '3 dk 23 Işıklar - Konak 23 için 1 dk içinde çık');
			await p.git('bus'); await p.bas('[data-t2=bde]'); await p.ilerlet(600); iyi('eşitlenen durağın hatları', [/Işıklar İskelesi/.test(await p.yazi()), (await secili(p)).sort()], [true, ['23', '671', '80']]);
			await p.close();
		})(),
		/* bozuk yanıtlar */
		(async () => {
			for (const g of ['', '[]', '{"Data":{"data":[null,{}]},"list":[null],"html":"<div class=\\"line-item\\">"}', '<!DOCTYPE html><html><body>Hata</body></html>']) for (const s of ['izmir', 'istanbul']) {
				const p = await ac({ araclar: ['bus'], otobus: K[s], cevap: `() => ${JSON.stringify(g)}` }); await p.ilerlet(1000);
				const o = [await p.yazi(W)]; await p.git('bus'); o.push(await p.yazi()); await p.bas('[data-t2=bde]'); o.push(await p.yazi());
				iyi(`bozuk yanıt ${s} ${g.slice(0, 12)}`, [o.some((x) => /undefined|null|NaN|\[object|Hata/.test(x)), await p.duzgun(), (await p.ayar()).otobus], [false, [], K[s]]); await p.close();
			}
		})(),
		/* dar, yatay, bilgisayar ve İngilizce */
		...[[320, 568], [852, 393], [1280, 800]].map(async ([en, boy]) => {
			for (const s of ['izmir', 'istanbul']) { const p = await ac({ araclar: ['bus'], otobus: K[s], en, boy, dil: en === 1280 ? 'en' : 'tr', yerlesim: [['bus', s === 'izmir' ? 's' : 'w']] }); await p.ilerlet(1000);
				const o = [...(await p.duzgun())]; await resim(p, `${en}_${s}_kart`); iyi(`kartta hat adı sığar ${en} ${s}`, await p.evaluate(() => { const k = document.querySelector('.wd[data-k=bus]').getBoundingClientRect(), r = document.querySelector('.oto-h').getBoundingClientRect(); return [r.right <= k.right - 12, r.bottom - k.top <= 98]; }), [true, true]); await p.git('bus'); o.push(...(await p.duzgun())); await resim(p, `${en}_${s}`); await p.bas('[data-t2=bde]'); o.push(...(await p.duzgun())); await resim(p, `${en}_${s}_durak`);
				iyi(`${en}x${boy} ${s}`, o, []); if (en === 1280) iyi('İngilizce ' + s, [await p.evaluate(() => [...document.querySelectorAll('.ci .seg button')].map((e) => e.textContent)), /Only that number is sent to (IETT|Izmir Metropolitan Municipality)\./.test(await p.yazi())], [['Ankara', 'Izmir', 'Istanbul'], true]); await p.close(); }
		}),
	].map((q) => q.catch((e) => iyi('akış', e.message.split('\n').slice(0, 2).join(' '), ''))));
}, 90000);
