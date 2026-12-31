import test from 'node:test';
import eq from 'node:assert/strict';
import * as a from '../src/veri/ag.ts';
test('otobüs: geçen araç ve tarife ayrılır', () => {
	const p = a.panoOku(JSON.stringify({ table: [{ hat_ad: 'ÖRNEK-MERKEZ', plaka_no: '06 A 1', saniye: '300', durak_sira_no: 5, secili_durak_sira_no: 9 }, { plaka_no: '06 A 2', saniye: 60, durak_sira_no: 12, secili_durak_sira_no: 9 }, { plaka_no: '', arac_no: '-', sure: '7:05' }, { plaka_no: '06 A 3', saniye: 999999 }] }), 1000)!;
	eq.deepEqual(p, { ad: 'Örnek-Merkez', araclar: [{ plaka: '06 A 1', varis: 301000, durak: 4 }], tarife: '07:05' });
	for (const s of ['', '<html>', '{}', '{"table":[],"status":"FALSE"}']) eq.equal(a.panoOku(s, 0), null);
});
test('haber: CDATA, kaçış, tehlikeli link', () => {
	const h = a.haberOku('<item><title><![CDATA[A &amp; <b>B</b>]]></title><link>https://x.y/1?a=1&amp;b=2</link><pubDate>Thu, 31 Dec 2026 10:00:00 GMT</pubDate></item><item><title>K</title><link>javascript:alert(1)</link></item><entry><title>Atom &#x131;</title><link href="https://x.y/2"/><updated>2026-12-31T11:00:00Z</updated></entry>', 'k');
	eq.deepEqual(h.map((x) => [x.baslik, x.link]), [['A & B', 'https://x.y/1?a=1&b=2'], ['Atom ı', 'https://x.y/2']]);
	eq.equal(a.harmanla([h, h]).length, 2);
	eq.equal(a.harmanla([h])[0]!.baslik, 'Atom ı');
});
test('kur: birim 100 olan para', () => {
	const k = a.kurOku('<Tarih_Date Tarih="28.12.2026"><Currency CurrencyCode="USD"><Unit>1</Unit><ForexSelling>50</ForexSelling></Currency><Currency Kod="JPY" CurrencyCode="JPY"><Unit>100</Unit><ForexSelling>30</ForexSelling></Currency></Tarih_Date>')!;
	eq.equal(k.tl.JPY, 0.3); eq.equal(k.tarih, '28.12.2026'); eq.equal(a.kurOku('<x/>'), null);
	eq.ok(Math.abs(a.gramAltin('{"price":31.1034768}', 50)! - 50) < 1e-9);
});
test('bozuk cevaplar çökertmez', () => {
	for (const s of ['', 'x', 'null', '[]', '{}', '{"events":[null,{}]}', '{"current":{}}']) { a.havaOku(s); a.macOku(s, 'x'); a.sozlukOku(s); a.durakAdi(s); a.hatlar(s); }
});
test('lig maçları: gün bitmişse takvimdeki sıradaki gün sorulur', async () => {
	const o = (id: string, state: string, date: string): object => ({ id, date, status: { type: { state } }, competitions: [{ competitors: [{ homeAway: 'home', team: {} }, { homeAway: 'away', team: {} }] }] }), sorulan: string[] = [];
	const al = (u: string): Promise<string> => { sorulan.push(u.split('/').pop()!); return Promise.resolve(JSON.stringify(u.includes('dates') ? { events: [o('2', 'pre', '2027-01-15T17:00Z')] } : { leagues: [{ calendar: ['2026-12-21T08:00Z', '2027-01-15T08:00Z', '2027-01-16T08:00Z'] }], events: [o('1', 'post', '2026-12-21T17:00Z')] })); };
	const m = await a.ligMaclari(al, 'tur.1', Date.parse('2026-12-31T16:00Z'));
	eq.deepEqual(m?.map((x) => x.id), ['1', '2']); eq.deepEqual(sorulan, ['scoreboard', 'scoreboard?dates=20270115&limit=400']);
	eq.equal(await a.ligMaclari(() => Promise.resolve('{"code":400}'), 'x'), null);
	eq.ok(!a.macUrl('all', new Date()).includes('-'));
	eq.equal(a.yedekUrl(a.macUrl('tur.1')), 'https://site.web.api.espn.com/apis/site/v2/sports/soccer/tur.1/scoreboard');
	eq.equal(a.yedekUrl(a.KUR_URL), a.KUR_URL);
});
