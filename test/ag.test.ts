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

test('haber görseli: ölçüye göre seçim, piksel ve http elenir', () => {
	const r = (x: string): string | undefined => a.haberOku(`<item><title>a</title><link>https://x.y/</link>${x}</item>`, 'k')[0]!.resim;
	eq.equal(r('<media:content width="140" url="https://x.y/140.jpg"/><media:content width="460" url="https://x.y/460.jpg?a=1&amp;b=2"/><media:content width="1200" url="https://x.y/1200.jpg"/>'), 'https://x.y/460.jpg?a=1&b=2');
	eq.equal(r('<media:thumbnail width="240" height="135" url="https://ichef.bbci.co.uk/ace/standard/240/c/a.jpg"/>'), 'https://ichef.bbci.co.uk/ace/standard/640/c/a.jpg');
	eq.equal(r('<enclosure url="https://x.y/a.mp3" type="audio/mpeg"/>'), undefined);
	eq.equal(r('<description>&lt;img src="https://x.y/pixel.png"/&gt;&lt;img src="https://x.y/b.jpg"&gt; metin</description>'), 'https://x.y/b.jpg');
	eq.equal(r('<image>http://x.y/a.jpg</image>'), undefined);
	eq.equal(r('<image>https://x.y/a.jpg</image>'), 'https://x.y/a.jpg');
});
