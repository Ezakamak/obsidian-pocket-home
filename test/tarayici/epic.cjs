/* Ücretsiz oyunlar kartı: tek ve çok oyun, sürenin bitmesi, yeniden sorma, ülke, Fab, kapaklar, hata ve çevrimdışı. */
const BIT = '2027-01-07T16:00:00.000Z';
/* sayfada çalışır: globalThis.FAZ ile yanıt değişir */
const cevap = `(url) => {
	const F = globalThis.FAZ ?? 'tek', t = (a, b, y = 0) => ({ promotionalOffers: [{ startDate: a, endDate: b, discountSetting: { discountPercentage: y } }] });
	const o = (title, a, b, ek = {}) => ({ id: title, title, description: title + ' is a long and quiet example game', offerType: 'BASE_GAME', productSlug: title.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''), keyImages: ['Tall', 'Wide'].map((k) => ({ type: 'OfferImage' + k, url: 'https://cdn1.epicgames.com/ornek/' + k + '.png' })), price: { totalPrice: { originalPrice: 49900, currencyCode: 'TRY', currencyInfo: { decimals: 2 } } }, promotions: { promotionalOffers: [t(a, b)], upcomingPromotionalOffers: [] }, ...ek });
	const A = '2026-12-31T16:00:00.000Z', B = '${BIT}', C = '2027-01-14T16:00:00.000Z', L = (l) => ({ data: { Catalog: { searchStore: { elements: l } } } });
	if (F === 'hata') return url.includes('epicgames') || url.includes('unrealengine') || url.includes('gamerpower') ? { __durum: 503, metin: '' } : undefined;
	if (url.includes('freeGamesPromotions')) return F === 'yeni' ? L([o('Tin Orchard', B, C)]) : F === 'bos' ? L([]) : F === 'iki' ? L([o('Lantern Harbor', A, B), o('Paper Kite', A, B, { keyImages: [] }), o('Mystery Game Day 4', B, C, { productSlug: '[]' })]) : F === 'dikey' ? L([o('Lantern Harbor', A, B, { keyImages: [{ type: 'OfferImageTall', url: 'https://cdn1.epicgames.com/ornek/Tall.png' }] })]) : F === 'kotu' ? L([o('<img src=x onerror=globalThis.KOTU=1>', A, B, { description: '<b onclick=1>Lantern Harbor is a long quiet game</b>' })]) : L([o('Lantern Harbor', A, B, { price: { totalPrice: { originalPrice: 0, currencyCode: 'TRY' } } })]);
	if (url.includes('gamerpower')) return [{ title: 'Lantern Harbor (Epic Games) Giveaway', worth: '$29.99' }];
	if (F === 'fabyok' && url.includes('/t/2738884/')) return { id: 2738884, closed: true, post_stream: { posts: [] } };
	/* iki gün önce bitmiş liste, yenisi duyurulmamış */
	if (F === 'fabbitti' && url.includes('/t/2738884/')) { const t = (g) => new Date(Date.now() - g * 864e5).toISOString().slice(0, 19) + 'Z', e = (k, g) => '<span class="discourse-local-date" data-range="' + k + '">' + t(g) + '</span>'; return { id: 2738884, closed: true, post_stream: { posts: [{ post_number: 14, created_at: t(16), cooked: e('from', 16) + e('to', 2) + '<a href="https://www.fab.com/listings/00000000-0000-4000-8000-000000000001">Örnek</a>' }] } }; }
	return undefined;
}`;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFElEQVR4nGPk4+NjYGBgYoABGAsABQwAMk2dJb0AAAAASUVORK5CYII=', 'base64');
require('./ortak.cjs')(async ({ ac, iyi }) => {
	const say = async (p, m) => (await p.istekler()).filter((u) => u.includes(m)).length, faz = (p, f) => p.evaluate((f) => { globalThis.FAZ = f; }, f);
	/* eklenmeden istek yok */
	let p = await ac({ cevap, araclar: [] });
	iyi('eklenmeden istek gitmez', [await say(p, 'epicgames'), await say(p, 'unrealengine'), await say(p, 'gamerpower')], [0, 0, 0]);
	await p.close();

	p = await ac({ cevap, araclar: ['epic'] });
	iyi('geniş kart', await p.yazi('[data-k=epic]'), '6 gün 22 sa Lantern Harbor 7 Ocak\'a kadar ücretsiz');
	iyi('ana ekranda yalnız mağaza sorulur', [await say(p, 'freeGamesPromotions'), await say(p, 'unrealengine'), await say(p, 'gamerpower')], [1, 0, 0]);
	iyi('ülke ve dil', (await p.istekler()).find((u) => u.includes('freeGames')).split('?')[1], 'locale=tr&country=TR&allowCountries=TR');
	await p.route('https://cdn1.epicgames.com/**', (r) => r.fulfill({ contentType: 'image/png', body: PNG }));
	await p.git('arac:epic'); await p.ilerlet(500);
	const y = await p.yazi();
	iyi('ayrıntı', ['Lantern Harbor', 'Ücretsiz', '$29,99', 'ABD fiyatı', 'Bitiş: 7 Ocak Perşembe 19:00', 'Sıradaki oyun Epic henüz açıklamadı', 'GamerPower.com', 'not endorsed by Epic', 'Türkiye mağazası', 'Moss & Stone Ruins'].filter((x) => !y.includes(x)), []);
	iyi('sayaç', /^06 gün 22 saat 4\d dk$/.test(await p.yazi('.epic-t')));
	iyi('bağlantılar', await p.evaluate(() => [...document.querySelectorAll('.epic-m,.epic-kr')].map((a) => a.href)), ['https://store.epicgames.com/p/lantern-harbor?lang=tr', ...[1, 2, 3].map((n) => `https://www.fab.com/listings/0000000${n}-0000-4000-8000-000000000000`)]);
	iyi('kapak yüklendi, küçük istendi', await p.evaluate(() => { const i = document.querySelector('.epic-o img'); return [i.naturalWidth > 0, new URL(i.src).search]; }), [true, '?quality=medium&resize=1&w=1080']);
	await p.ilerlet(45000);
	iyi('yeniden çizim yeni istek yaratmaz', [await say(p, 'freeGamesPromotions'), await say(p, 'unrealengine'), await say(p, 'gamerpower')], [1, 1, 1]);
	iyi('yatay kaydırma yerinde kalır', await p.evaluate(async () => { document.querySelector('.epic-ks').scrollLeft = 120; E.ac('arac:epic'); return document.querySelector('.epic-ks').scrollLeft; }) > 100);
	/* ülke ve Fab ayarı */
	await p.bas('.epic-ay');
	iyi('ayar başlığı', await p.yazi('.nb h2'), 'Ayarlar');
	iyi('seçili ülke başta', await p.yazi('[data-t2="epic.ulke"]'), 'Türkiye');
	await p.bas('[data-t2="epic.ulke"][data-a2=DE]');
	iyi('ülke değişti', [(await p.yazi('.epic-ay')), (await p.istekler()).filter((u) => u.includes('country=DE')).length], ['Ayarlar Almanya mağazası', 1]);
	await p.bas('.epic-ay'); await p.bas('[data-t2="epic.fab"]');
	iyi('Fab kapandı, ayar ekranında kalındı', [await p.evaluate(() => document.querySelector('[data-t2="epic.fab"]').getAttribute('aria-pressed')), (await p.ayar()).veri.epic], ['false', { ulke: 'DE', fab: false }]);
	await p.bas('.nb [data-tb]');
	iyi('geri ayrıntıya döner, Fab yok', [await p.var_('.epic-o'), await p.var_('.epic-fb'), (await p.yazi()).includes('Epic forumu')], [1, 0, false]);
	await p.close();

	/* süre bitince oyun kendiliğinden kalkar, iki dakika sonra liste yeniden sorulur */
	p = await ac({ cevap, araclar: ['epic'], zaman: '2027-01-07T18:59:40+03:00' });
	iyi('son saniyeler', await p.yazi('[data-k=epic]'), /^\d+ sn/.exec(await p.yazi('[data-k=epic]'))[0] + ' Lantern Harbor Bugün son gün');
	await p.git('arac:epic'); await faz(p, 'yeni'); await p.ilerlet(25000);
	iyi('bitince kalktı', [await p.var_('.epic-o'), (await p.yazi()).includes('Şu an ücretsiz oyun yok'), await say(p, 'freeGamesPromotions')], [0, true, 1]);
	await p.ilerlet(150000);
	iyi('yeni oyun geldi', [await p.yazi('.epic-o h2'), (await p.yazi()).includes('Ücretsiz ₺499'), await say(p, 'freeGamesPromotions')], ['Tin Orchard', true, 2]);
	/* bağlantı yokken eldeki bilgi durur */
	await faz(p, 'hata'); await p.ilerlet(100); const depo = await p.depo(); await p.close();
	p = await ac({ cevap: `(u) => ({ __durum: 503, metin: '' })`, araclar: ['epic'], zaman: '2027-01-08T10:00:00+03:00', depo });
	iyi('çevrimdışı açılış: kart', (await p.yazi('[data-k=epic]')).includes('Tin Orchard'));
	await p.git('arac:epic'); await p.ilerlet(3000);
	iyi('çevrimdışı açılış: eski olduğu yazılı', (await p.yazi('.cn-k')).includes('Şu an yenilenemiyor'));
	await p.close();

	/* iki oyun, sürpriz, yalnız dikey kapak, boş liste, hata */
	p = await ac({ cevap: cevap.replace("?? 'tek'", "?? 'iki'"), araclar: ['epic', 'zar'], yerlesim: [['epic', 's'], ['zar', 's']] });
	iyi('küçük kart, iki oyun', await p.yazi('[data-k=epic]'), 'Ücretsiz 2 oyun 6 gün 22 sa kaldı');
	await p.git('arac:epic');
	iyi('iki oyun ve sürpriz', [await p.var_('.epic-o'), await p.yazi('.epic-n'), await p.var_('.epic-t')], [2, 'Sürpriz oyun 7 Ocak Per 19:00', 0]);
	await p.close();
	for (const [f, en, boy] of [['tek', 320, 568], ['iki', 393, 852], ['dikey', 852, 393], ['bos', 820, 1180], ['fabyok', 1280, 800], ['fabbitti', 393, 852], ['hata', 393, 852], ['kotu', 393, 852]]) {
		p = await ac({ cevap: cevap.replace("?? 'tek'", `?? '${f}'`), araclar: ['epic', 'zar'], en, boy, yerlesim: en > 400 ? [['epic', 's'], ['zar', 's']] : [['epic', 'w']] });
		await p.ilerlet(2500); const kart = await p.yazi('[data-k=epic]'), d0 = await p.duzgun();
		await p.git('arac:epic'); await p.ilerlet(f === 'hata' ? 4000 : 0); const e = await p.yazi();
		iyi(`${f} ${en}x${boy} düzgün`, [d0, await p.duzgun()], [[], []]);
		if (f === 'iki') { const ac = () => p.evaluate(() => [...document.querySelectorAll('.epic-a')].map((x) => x.ariaExpanded)); await p.bas('button.epic-a'); await p.ilerlet(21000); iyi('açıklama açık kalır', await ac(), ['true', 'false']); }
		if (f === 'bos') iyi('boş liste', [kart.includes('Şu an ücretsiz oyun yok'), e.includes('Şu an ücretsiz oyun yok'), e.includes('Mağazada bak')], [true, true, true]);
		if (f === 'fabyok') iyi('Fab listesi yok', [e.includes('Güncel liste yayımlanmadı'), await p.evaluate(() => document.querySelector('.epic-yok .epic-x').href)], [true, 'https://www.fab.com/limited-time-free']);
		if (f === 'fabbitti') iyi('biten Fab listesi tarihiyle', /Son liste bitti: \d+ \S+ Epic yenisini forumda henüz duyurmadı/.test(e), true);
		if (f === 'hata') iyi('hata', [kart.includes('Bağlantı gelince yenilenir'), e.includes('Yeniden dene'), e.includes('Fab listesi şu an okunamıyor')], [true, true, true]);
		if (f === 'kotu') iyi('dış metin kaçırılır', [await p.evaluate(() => globalThis.KOTU ?? 0), (await p.yazi('.epic-o h2')).startsWith('<img'), await p.var_('.epic-a b')], [0, true, 0]);
		await p.bas('.epic-ay'); iyi(`${f} ayar düzgün`, await p.duzgun(), []);
		await p.close();
	}
	/* başka saat dilimi ve İngilizce: bitiş günü telefonun gününe göre */
	p = await ac({ cevap, araclar: ['epic'], dil: 'en', dilim: 'Pacific/Auckland', zaman: '2027-01-07T08:00:00Z' });
	iyi('Auckland', await p.yazi('[data-k=epic]'), '7 h 59 min Lantern Harbor Free until tomorrow');
	iyi('İngilizcede ABD mağazası', (await p.istekler()).find((u) => u.includes('freeGames')).split('?')[1], 'locale=en-US&country=US&allowCountries=US');
	await p.close();
});
