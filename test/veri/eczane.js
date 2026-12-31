/* Nöbetçi eczane örnek yanıtı: il sayfasının biçiminde, uydurma eczaneler. Yalnız 1 numaralı ilin adresi yanıt verir; gün o anki nöbet günüdür. */
(globalThis.CANLI_VERI ??= {}).eczane = { il: 1, ilce: 'Sahilkent' };
/** l: [ad, ilçe, adres, tarif, enlem, boylam, başlangıç, bitiş (24 üstü ertesi gün), icap, bilgi] */
globalThis.eczaneSayfa = (il, l, gun = new Date(Date.now() - 6 * 36e5).toISOString().slice(0, 10)) => {
	const an = (s) => new Date(Date.parse(gun + 'T00:00:00Z') + s * 36e5).toISOString().slice(0, 19) + '&#x2B;03:00', q = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
	return `<html><body>${l.map(([ad, ilce, adres, tarif = '', en = '', boy = '', bas = 19, bit = 32.5, icap = 0, bilgi = ''], i) => `<div class="pharm" role="button" data-pharm-card data-eczane-ad="${q(ad)} Eczanesi" data-eczane-kod="" data-eczane-adres="${q(adres)}" data-eczane-telefon="0 (322) 555 01 ${String(i + 10)}" data-eczane-lat="${en}" data-eczane-lon="${boy}" data-eczane-il="${il}" data-eczane-ilce="${q(ilce)}" data-eczane-semt="" data-eczane-tarif="${q(tarif)}" data-eczane-nobetci="1" data-eczane-normal-acik="0" data-eczane-baslangic="${an(bas)}" data-eczane-bitis="${an(bit)}" data-eczane-icap="${icap}" data-eczane-bilgi="${q(bilgi)}"></div>`).join('')}<script type="application/ld+json">{"@type":"ItemList","numberOfItems": ${l.length}}</script></body></html>`;
};
(globalThis.CANLI_CEVAP ??= []).push((url) => (url !== 'https://nobetcieczane.org/adana' ? undefined : globalThis.eczaneSayfa('Adana', [
	['Deniz', 'Sahilkent', 'Liman Cad. No:12/A', 'Balik Hali Yani', 37.01, 35.31],
	['Papatya', 'Sahilkent', 'Ada Sok. No:5', '', 37.03, 35.33, 19, 23.9834, 0, "24:00'den sonra: Tepekent"],
	['Umut', 'Sahilkent', 'Sahil Bulvari No:140', 'Evlendirme Dairesi Alti', 37.06, 35.36],
	['Bahar', 'Tepekent', 'Kule Cad. No:8', '', 37.12, 35.42],
	['Gonca', 'Tepekent', 'Okul Sok. No:31/B', 'Lise Yolu', 37.15, 35.45],
	['Sevgi', 'Yenikent', 'Pazar Cad. No:77', 'Belediye Binasi Yani', 37.3, 35.6, 19, 32.5, 1],
])));
