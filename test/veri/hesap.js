/* Uydurma kur geçmişi, Frankfurter v2'nin yanıt biçiminde. Son gün goz.cjs'teki kurla aynı büyüklüktedir. */
(globalThis.CANLI_CEVAP ??= []).push((url) => {
	if (!url.includes('api.frankfurter.dev')) return undefined;
	const u = new URL(url), a = u.searchParams.get('base'), b = u.searchParams.get('quotes'), bas = Date.parse(u.searchParams.get('from')), G = 864e5, n = Math.floor((Date.now() - bas) / G);
	const TL = { TRY: 1, USD: 51.7, EUR: 60.2, GBP: 69.1, XAU: 160800, CHF: 59, JPY: .33, BTC: 5170000 };
	if (!TL[a] || !TL[b]) return { __durum: 422, metin: '{"status":422,"message":"invalid currency"}' };
	return [...Array(n + 1)].map((_, i) => ({ date: new Date(bas + i * G).toISOString().slice(0, 10), base: a, quote: b, rate: +(TL[a] / TL[b] * (1 - .05 * (n - i) / n + .006 * Math.sin(i / 7) - .006 * Math.sin(n / 7) + .003 * Math.sin(i / 2.3) - .003 * Math.sin(n / 2.3))).toPrecision(7) }));
});
