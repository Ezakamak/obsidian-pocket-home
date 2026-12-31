import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as e from '../src/veri/epic.ts';
const T = (s: string): number => Date.parse(s), N = T('2026-12-31T20:00:00Z');
const teklif = (...l: [string, string, number][]) => ({ promotionalOffers: l.map(([startDate, endDate, discountPercentage]) => ({ startDate, endDate, discountSetting: { discountType: 'PERCENTAGE', discountPercentage } })) });
const oyun = (o: object) => ({ id: 'a1', title: 'Lantern Harbor', description: 'A quiet game about light, weather and patience.', offerType: 'BASE_GAME', productSlug: null, urlSlug: 'f00', keyImages: [{ type: 'OfferImageWide', url: 'https://cdn1.epicgames.com/ornek/w.jpg' }], seller: { name: 'Example Studio' }, categories: [{ path: 'games' }], catalogNs: { mappings: null }, offerMappings: null, price: { totalPrice: { originalPrice: 49900, currencyCode: 'TRY', currencyInfo: { decimals: 2 } } }, promotions: { promotionalOffers: [teklif(['2026-12-31T16:00:00.000Z', '2027-01-07T16:00:00.000Z', 0])], upcomingPromotionalOffers: [] }, ...o });
const yanit = (l: unknown, ek: object = {}): string => JSON.stringify({ data: { Catalog: { searchStore: l === null ? null : { elements: l } } }, ...ek });
const ilk = (o: object): e.Oyun => e.epicOku(yanit([oyun(o)]), N)![0]!;

test('oyun listesi: yanıtın geçerliliği', () => {
	assert.equal(e.epicOku(yanit(null, { errors: [{ message: 'invalid_country_code' }] }), N), null);
	for (const m of ['', 'null', '[]', '<html>', '{"data":{}}']) assert.equal(e.epicOku(m, N), null);
	assert.deepEqual(e.epicOku(yanit([]), N), []);
	/* errors[] ile birlikte gelen veri geçerlidir */
	assert.equal(e.epicOku(yanit([oyun({})], { errors: [{ message: '404' }] }), N)!.length, 1);
	assert.deepEqual(e.epicOku(yanit([null, 3, {}, oyun({ title: '' }), oyun({ promotions: null })]), N), []);
});
test('yalnız ödenecek yüzdesi 0 olan teklif ücretsizdir', () => {
	const a = '2027-01-07T16:00:00.000Z', b = '2027-01-14T16:00:00.000Z';
	const l = e.epicOku(yanit([
		oyun({ id: '1', promotions: { promotionalOffers: [], upcomingPromotionalOffers: [teklif([a, b, 60], [a, b, 0], [a, b, 60]), teklif([a, b, 0])] } }),
		oyun({ id: '2', promotions: { promotionalOffers: [teklif(['2026-12-31T16:00:00.000Z', a, 33])], upcomingPromotionalOffers: [] } }),
		/* fiyatı 0 ama teklifi olmayan: ücretsiz oynanan oyun */
		oyun({ id: '3', price: { totalPrice: { originalPrice: 0, discountPrice: 0 } }, promotions: { promotionalOffers: [], upcomingPromotionalOffers: [] } }),
		oyun({ id: '4', promotions: { promotionalOffers: [teklif(['2026-12-24T16:00:00.000Z', '2026-12-31T16:00:00.000Z', 0])], upcomingPromotionalOffers: [] } }),
		oyun({ id: '5', promotions: { promotionalOffers: [teklif(['bozuk', a, 0], [b, a, 0])], upcomingPromotionalOffers: [] } }),
	]), N)!;
	assert.deepEqual(l.map((o) => [o.id, o.bas, o.bit]), [['1', T(a), T(b)]]);
	assert.deepEqual(e.ayir(l, N).sirada.length, 1); assert.deepEqual(e.ayir(l, T(a)).simdi.length, 1); assert.deepEqual(e.ayir(l, T(b)), { simdi: [], sirada: [] });
});
test('yıl dönerken ayırma', () => {
	const l = [ilk({})];
	for (const [t, n] of [['2026-12-31T15:59:59Z', 0], ['2026-12-31T16:00:00Z', 1], ['2026-12-31T21:00:00Z', 1], ['2027-01-07T15:59:59Z', 1], ['2027-01-07T16:00:00Z', 0]] as [string, number][]) assert.equal(e.ayir(l, T(t)).simdi.length, n, t);
});
test('fiyat, açıklama, yapımcı', () => {
	assert.deepEqual([ilk({}).fiyat, ilk({}).para, ilk({}).yapimci], [499, 'TRY', 'Example Studio']);
	assert.equal(ilk({ price: { totalPrice: { originalPrice: 0, currencyCode: 'TRY' } } }).fiyat, 0);
	assert.equal(ilk({ price: { totalPrice: { originalPrice: 1500, currencyCode: 'JPY', currencyInfo: { decimals: 0 } } } }).fiyat, 1500);
	assert.equal(ilk({ price: { totalPrice: { originalPrice: 1500, currencyCode: '<b>' } } }).fiyat, 0); assert.equal(ilk({ price: null }).fiyat, 0);
	assert.equal(ilk({ title: 'Lantern Harbor &amp; Friends: Edition', description: 'LANTERN HARBOR & FRIENDS - EDITION' }).aciklama, '');
	assert.equal(ilk({ title: 'Lantern &amp; Co' }).ad, 'Lantern & Co');
	assert.equal(ilk({ seller: { name: 'Epic Dev Test Account' } }).yapimci, '');
});
test('mağaza bağlantısı: teklif, ürün, en son ad alanı; urlSlug hiçbir zaman', () => {
	const ns = { mappings: [{ pageSlug: 'ana-oyun', pageType: 'productHome' }] };
	assert.equal(ilk({}).yol, '');
	assert.equal(ilk({ offerMappings: [{ pageSlug: 'ek-1a' }], productSlug: 'urun/home', catalogNs: ns, offerType: 'DLC' }).yol, 'p/ek-1a'); assert.equal(ilk({ offerType: 'DLC' }).tur, 'ek');
	assert.equal(ilk({ productSlug: 'urun/home', catalogNs: ns }).yol, 'p/urun');
	assert.equal(ilk({ productSlug: '[]', catalogNs: ns }).yol, 'p/ana-oyun');
	assert.deepEqual([ilk({ productSlug: 'toplu', offerType: 'BUNDLE' }).yol, ilk({ productSlug: 'toplu', offerType: 'BUNDLE' }).tur], ['bundles/toplu', 'paket']);
	for (const s of ['../x', 'a b', 'a?b=1', '"><b>', '//evil.example']) assert.equal(ilk({ productSlug: s }).yol, '', s);
	assert.equal(e.magaza('p/urun', 'tr'), 'https://store.epicgames.com/p/urun?lang=tr'); assert.equal(e.magaza('', 'en-US'), 'https://store.epicgames.com/free-games?lang=en-US');
});
test('sürpriz oyun adıyla değil, tarihiyle gösterilir', () => {
	const o = ilk({ title: 'Mystery Game Day 10', offerType: 'OTHERS', productSlug: '[]', keyImages: [{ type: 'VaultClosed', url: 'https://cdn1.epicgames.com/x' }] });
	assert.deepEqual([o.surpriz, o.yol, o.yatay, o.dikey, o.aciklama, o.yapimci], [true, '', '', '', '', '']);
	assert.equal(ilk({ title: 'Mystery Lane' }).surpriz, false);
});
test('kapak: yalnız Epic\'in sunucusu, dikey ve yatay ayrı', () => {
	const r = (type: string, url: string) => ({ type, url }), k = 'https://cdn1.epicgames.com/o/';
	assert.deepEqual([ilk({ keyImages: [r('Thumbnail', k + 't.jpg'), r('OfferImageTall', k + 'd.jpg'), r('DieselStoreFrontWide', k + 'y.jpg'), r('VaultClosed', k + 'v')] })].map((o) => [o.yatay, o.dikey]), [[k + 'y.jpg', k + 'd.jpg']]);
	for (const u of ['http://cdn1.epicgames.com/a.jpg', 'https://epicgames.com.evil.example/a.jpg', 'javascript:1', k + 'a"b.jpg']) assert.equal(ilk({ keyImages: [r('OfferImageWide', u)] }).yatay, '', u);
	assert.equal(e.kucuk(k + 'y.jpg', 480), k + 'y.jpg?quality=medium&resize=1&w=480'); assert.equal(e.kucuk('', 480), '');
});
test('tazelik: olağanda 6 saat, geçişten iki dakika sonra hemen, yeni oyun gelmediyse sık', () => {
	const l = [ilk({})], b = l[0]!.bit, dk = 6e4, S = 36e5;
	assert.equal(e.tazelik(null, 0, N), 6 * S); assert.equal(e.tazelik([], N, N), 6 * S);
	assert.equal(e.tazelik(l, N, N), 6 * S);
	assert.equal(e.tazelik(l, b - S, b + dk), 6 * S); assert.equal(e.tazelik(l, b - S, b + 2 * dk), 0);
	/* yeniden sorulduysa sürekli sorulmaz */
	assert.equal(e.tazelik(l, b + 2 * dk, b + 3 * dk), S / 3); assert.equal(e.tazelik(l, b + 2 * dk, b + 7 * S), 6 * S);
	assert.equal(e.tazelik([ilk({ promotions: { promotionalOffers: [teklif(['2027-01-07T16:00:00.000Z', '2027-01-14T16:00:00.000Z', 0])] } })], b + 3 * dk, b + 4 * dk), 6 * S);
	/* başlayan sürpriz oyunun adı henüz açılmadıysa sık sorulur */
	const g = [ilk({ title: 'Mystery Game Day 1' })], a = g[0]!.bas; assert.deepEqual([e.tazelik(g, a - S, a + 2 * dk), e.tazelik(g, a + 2 * dk, a + 3 * dk), e.tazelik(g, N, N)], [0, S / 3, S / 3]);
});
test('GamerPower fiyatı yalnız ad birebir tutunca', () => {
	const m = JSON.stringify([{ title: 'Lantern Harbor (Epic Games) Giveaway', worth: '$29.99' }, { title: 'Tin Orchard (Mobile) Giveaway', worth: '$9.99' }, { title: 'Paper Kite (Epic Games) Giveaway', worth: 'N/A' }]);
	assert.deepEqual(e.fiyatOku(m, ['LANTERN HARBOR', 'Lantern', 'Tin Orchard', 'Paper Kite']), { 'LANTERN HARBOR': 29.99 });
	assert.deepEqual(e.fiyatOku('[]', ['a']), {}); assert.equal(e.fiyatOku('{"status":0}', ['a']), null); assert.equal(e.fiyatOku('<html>', ['a']), null);
});

const U = (n: number): string => `0000000${n}-0000-4000-8000-000000000000`, by = '<a href="https://www.fab.com/sellers/Example%20Atelier">Example Atelier</a>', img = (n: number) => `<img loading="x" src="https://d0.cloudfront.net/o/${n}_2_690x388.webp" srcset="https://d0.cloudfront.net/original/${n}.png 2x">`;
const isim = (n: number, ad: string) => `<a href="https://www.fab.com/listings/${U(n)}">${ad}</a>`, tarih = (k: string, t: string) => `<span class="discourse-local-date" data-date="2027-01-12" data-range="${k}" data-time="10:00:00" data-timezone="US/Eastern">${t}</span>`;
const sure = (a: string, b: string) => `<p>Free from ${tarih('from', a)}→${tarih('to', b)}</p>`, mesaj = (n: number, cooked: string, ek: object = {}) => ({ post_number: n, created_at: '2026-12-29T16:00:00.000Z', staff: true, user_id: 7, cooked, ...ek });
const konu = (l: unknown[], ek: object = {}) => JSON.stringify({ id: e.KONU, closed: true, user_id: 1, post_stream: { posts: l }, ...ek });
const D1 = sure('2026-12-29T15:00:00Z', '2027-01-12T14:59:00Z'), D0 = sure('2026-12-15T15:00:00Z', '2026-12-29T14:59:00Z');

test('forum saati New York saatidir, yaz saati hesaba katılır', () => {
	const i = (s: string) => { const t = e.etZaman(s); return t ? new Date(t).toISOString().slice(0, 16) : ''; };
	assert.equal(i('January 13, 2027 9:59 AM ET'), '2027-01-13T14:59'); assert.equal(i('Aug 25, 2026 10:00 AM ET'), '2026-08-25T14:00');
	assert.equal(i('11/19/2024 10:00 AM ET'), '2024-11-19T15:00'); assert.equal(i('March 14, 2027 10:00 AM ET'), '2027-03-14T14:00'); assert.equal(i('November 7, 2027 9:59 AM ET'), '2027-11-07T14:59');
	assert.equal(i('Dec 31, 2026 12:30 AM ET'), '2026-12-31T05:30'); assert.equal(i('Dec 31, 2026 12:30 PM ET'), '2026-12-31T17:30');
	for (const s of ['', 'Apr 22 at 9:59 AM ET', 'Foo 3, 2026 9:00 AM ET', '13/40/2026 9:00 AM ET', 'May 3, 2026 19:00 PM ET']) assert.equal(i(s), '', s);
});
test('Fab dönemi: iki biçim, eksik ya da tutarsız tarih yok sayılır', () => {
	const y = T('2026-12-29T16:00:00Z'), k: [number, number] = [T('2026-12-29T15:00:00Z'), T('2027-01-12T14:59:00Z')];
	assert.deepEqual(e.fabSure(D1, y), k);
	assert.deepEqual(e.fabSure('<p>Below assets will be <b>free from</b> Dec 29, 2026 10:00&nbsp;AM ET to January 12, 2027 9:59 AM ET</p>', y), k);
	/* yılı yanlış yazılmış başlangıç zararsızdır, yanlış bitiş değildir */
	assert.equal(e.fabSure('Free from January 13, 2025 10:00 AM ET to January 27, 2026 9:59 AM ET', T('2026-01-16T11:50:00Z'))?.[1], T('2026-01-27T14:59:00Z'));
	for (const m of ['Free until Jan 12', sure('2026-12-29T15:00:00Z', 'yakında'), sure('2027-01-12T15:00:00Z', '2026-12-29T15:00:00Z'), sure('2026-12-29T15:00:00Z', '2028-01-12T15:00:00Z')]) assert.equal(e.fabSure(m, y), null, m);
});
test('Fab içerikleri: ad, satıcı, resim; yinelenen bağlantı bir kez', () => {
	const l = e.fabOgeler(`<p><a href="https://www.fab.com/listings/${U(1)}">${img(1)}</a></p><p>${isim(1, 'Moss &amp; Stone “Ruins” ')} <strong>by</strong> ${by}</p><p>${isim(2, 'Harbor Props')}by ${by}</p><p>${img(2)}</p><p>${isim(3, 'No Image')}</p><p>${isim(4, 'Other Host')} by ${by}<img src="https://evil.example/a.png"></p>`);
	assert.deepEqual(l, [{ id: U(1), ad: 'Moss & Stone “Ruins”', satici: 'Example Atelier', resim: 'https://d0.cloudfront.net/o/1_2_690x388.webp' }, { id: U(2), ad: 'Harbor Props', satici: 'Example Atelier', resim: 'https://d0.cloudfront.net/o/2_2_690x388.webp' }, { id: U(3), ad: 'No Image', satici: '', resim: '' }, { id: U(4), ad: 'Other Host', satici: 'Example Atelier', resim: '' }]);
});
test('Fab duyurusu: en yenisi, yalnız kendi süresinde', () => {
	const p0 = mesaj(13, D0 + isim(1, 'Old')), p1 = mesaj(14, D1 + isim(2, 'New')), f = e.fabOku(konu([p0, mesaj(15, ''), p1]))!, ad = (x: e.Fab | null, t: string) => e.fabDonem(x, T(t))?.l[0]!.ad;
	assert.deepEqual([ad(f, '2026-12-31T20:00:00Z'), ad(f, '2026-12-29T14:58:00Z'), ad(f, '2026-12-29T14:59:30Z'), ad(f, '2027-01-12T14:59:00Z')], ['New', 'Old', 'New', undefined]);
	assert.deepEqual(e.fabOku(konu([p0, mesaj(14, '<p>Free for two weeks</p>' + isim(2, 'New'))]))!.donem.length, 1);
	assert.deepEqual(e.fabOku(konu([]))!.donem, []);
	for (const m of ['', '{}', '<html>', '{"post_stream":{"posts":[]}}']) assert.equal(e.fabOku(m), null);
	/* konu cevaplara açıksa yabancıların yazdığı duyuru değildir */
	const c = mesaj(16, D1 + isim(3, 'Fake'), { staff: false, user_id: 99 });
	assert.equal(ad(e.fabOku(konu([p1, c], { closed: false })), '2026-12-31T20:00:00Z'), 'New');
	assert.equal(ad(e.fabOku(konu([{ ...c, user_id: 1 }], { closed: false })), '2026-12-31T20:00:00Z'), 'Fake');
});
test('konu değişirse yenisi bulunur, güncelse tek istek gider', async () => {
	const gecmis = konu([mesaj(13, D0 + isim(1, 'Old'))]), yeni = konu([mesaj(2, D1 + isim(2, 'New'))], { id: 2800000 }), liste = JSON.stringify({ topic_list: { topics: [{ id: 5, title: 'New Limited-Time Free Content' }, { id: 2800000, title: 'Fab Limited-Time Free Content 2027' }, { id: 2900000, title: 'Release notes' }] } });
	const dene = async (m: Record<string, string>, n: number, bilinen?: number) => { const g: string[] = [], f = await e.fabCek(async (u) => { g.push(u); if (!(u in m)) throw Error('HTTP 404'); return m[u]!; }, bilinen, n).catch((x: Error) => x.message); return [typeof f === 'string' ? f : f?.konu, g.length]; };
	const K = e.konuUrl(e.KONU), Y = e.konuUrl(2800000), D = e.DUYURU_URL;
	assert.deepEqual(await dene({ [K]: gecmis }, T('2026-12-31T20:00:00Z')), [e.KONU, 1]);
	assert.deepEqual(await dene({ [K]: gecmis, [D]: liste, [Y]: yeni }, T('2027-01-02T20:00:00Z')), [2800000, 3]);
	assert.deepEqual(await dene({ [K]: gecmis, [D]: liste, [Y]: yeni }, T('2027-01-02T20:00:00Z'), 2800000), [2800000, 1]);
	assert.deepEqual(await dene({ [K]: gecmis }, T('2027-01-02T20:00:00Z')), [e.KONU, 2]);
	assert.deepEqual(await dene({ [D]: liste, [Y]: yeni }, N), [2800000, 3]);
	assert.deepEqual(await dene({}, N), ['HTTP 404', 2]);
});
test('Fab tazeliği', () => {
	const f = e.fabOku(konu([mesaj(14, D1 + isim(2, 'New'))]))!, b = T('2027-01-12T14:59:00Z'), S = 36e5;
	assert.deepEqual([e.fabTaze(null, 0, N), e.fabTaze(f, N, N), e.fabTaze(f, b - S, b + S), e.fabTaze(f, b - S, b + 2 * S), e.fabTaze(f, b + 2 * S, b + 3 * S), e.fabTaze({ konu: 1, donem: [] }, N, N)], [24 * S, 24 * S, 12 * S, 0, 12 * S, 12 * S]);
});
