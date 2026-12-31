/* Akaryakıt: EPDK SOAP yanıtlarının biçiminde uydurma fiyatlar. Değerler günden üretilir; hiçbir şirketin gerçek fiyatı değildir. */
(() => {
	const G = 864e5, gun = (n = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date(Date.now() - n * G));
	const no = (g) => Math.round(Date.parse(g + 'T00:00:00Z') / G), dalga = (g, k, h) => Math.round((Math.sin(no(g) / h) * k + ((no(g) * 7) % 5) * 0.05) * 100) / 100;
	const ek = () => globalThis.EPDK_EK ?? 0/* testte üç haneli fiyat için */, benzin = (g) => ek() + 71.4 + dalga(g, 1.6, 6), motorin = (g) => ek() + 79.2 + dalga(g, 2.1, 5), lpg = (g) => ek() + 43.1 + dalga(g, 0.8, 8);
	const sar = (ic) => `<?xml version='1.0' encoding='UTF-8'?><S:Envelope xmlns:S="http://schemas.xmlsoap.org/soap/envelope/"><S:Body><ns2:genelSorguResponse xmlns:ns2="http://genel.service.ws.epvys.g222.tubitak.gov.tr/"><return>${ic.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</return></ns2:genelSorguResponse></S:Body></S:Envelope>`;
	const MARKALAR = [['PO', 0.2, 0.2], ['OPET', 0.11, 0.14], ['SHELL', 0.2, 0.2], ['TOTALENERGİES', 0.2, 0.1], ['T', -0.03, 0.01], ['AYTEMİZ', 0, 0.12], ['LUKOIL', 0.1, 0.2], ['ALPET', 0.1, 0.05], ['MOİL', 0.2, 0.1], ['KADOİL K', -0.19, 0.01], ['GO', 0.1, 0.1], ['ORNEK PET', -1.4, -0.8], ['COK UZUN ADI OLAN ORNEK PETROL MARKASI', 0.05, 0]];
	const LPG = [['PETROL OFİSİ ANONİM ŞİRKETİ', -0.5], ['SHELL & TURCAS PETROL ANONİM ŞİRKETİ', 0.3], ['AYTEMİZ AKARYAKIT DAĞITIM ANONİM ŞİRKETİ', -0.3], ['KADOOĞLU PETROLCÜLÜK TAŞIMACILIK ANONİM ŞİRKETİ', 0.8], ['AYGAZ ANONİM ŞİRKETİ', 1.4], ['ORNEK GAZ DAĞITIM ANONİM ŞİRKETİ', 0]];
	const cevap = (sorgu, p) => {
		const b = gun();
		if (sorgu === '72') {
			const s = (t, tip, m, f) => `<PetrolPiyasasiIllereGoreAkaryakitFiyatlari><Tarih>${t} 00:00:00.0</Tarih><YakitTipi>${tip}</YakitTipi><Il>ÖRNEKİL</Il><FirmaMarkasi>${m}</FirmaMarkasi><Fiyat>${f.toFixed(2)}</Fiyat></PetrolPiyasasiIllereGoreAkaryakitFiyatlari>`, dun = gun(1);
			return `<PetrolPiyasasiIllereGoreAkaryakitFiyatlariResult>${MARKALAR.map(([m, x, z]) => s(dun, 'Kurşunsuz Benzin 95 Oktan', m, benzin(b) + x) + s(dun, 'Kurşunsuz Benzin 95 Oktan (Diğer)', m, benzin(b) + 9) + s(dun, 'Motorin', m, motorin(b) + z)).join('')}${s(dun, 'Motorin', 'BOZUK PET', 12.5)}${s('2020-05-14', 'Motorin', 'ESKI PET', 5.4)}</PetrolPiyasasiIllereGoreAkaryakitFiyatlariResult>`;
		}
		const g = p[0].split('/').reverse().join('-');
		if (sorgu === '54') return `<Results><Metadata/><Table><Row><c1>Tüplü LPG 12 KG</c1><c2>ORNEK GAZ</c2><c3>1900.0</c3></Row>${LPG.map(([a, x]) => `<Row><c1>Otogaz</c1><c2>${a.replace('&', '&amp;')}</c2><c3>${(lpg(g) + x).toFixed(2)}</c3></Row>`).join('')}</Table></Results>`;
		const K = 'PetrolPiyasasiEnYuksekHacimliSekizFirmaninAkaryakitFiyatlari';
		return no(g) > no(b) ? `<${K}Result/>` : `<${K}Result>${[['Motorin', 'Litre', motorin(g)], ['Kurşunsuz Benzin 95 Oktan', 'Litre', benzin(g)], ['Fuel Oil', 'Kilogram', 40]].map(([a, u, f]) => `<${K}><YakitTipi>${a}</YakitTipi><Birim>${u}</Birim><Fiyat>${f.toFixed(5)}</Fiyat></${K}>`).join('')}</${K}Result>`;
	};
	const krs = (n) => Math.round(n * 100), son = [...Array(29)].map((_, i) => gun(28 - i)).slice(0, -1);
	(globalThis.CANLI_VERI ??= {}).yakit = { il: 57, mk: 'po', tr: Object.fromEntries(son.map((g) => [g, [krs(benzin(g)), krs(motorin(g))]])), gc: { 57: son.slice(-6).map((g) => [g, g, { _: [krs(benzin(g)), krs(motorin(g))], po: [krs(benzin(g) + 0.2), krs(motorin(g) + 0.2)] }]) }, lg: { 57: Object.fromEntries(son.filter((_, i) => i % 3 === 0 || i > 24).map((g) => [g, { _: krs(lpg(g) + 0.15), po: krs(lpg(g) - 0.5) }])) } };
	(globalThis.CANLI_CEVAP ??= []).push((url, istek) => {
		if (!url.startsWith('https://lisansws.epdk.gov.tr/services/')) return undefined;
		const m = istek.body ?? '', no_ = /<sorguNo>(\d+)</.exec(m)?.[1], p = [...m.matchAll(/<parametreler>([^<]*)</g)].map((x) => x[1]);
		(globalThis.EPDK ??= []).push([Date.now(), no_, ...p]);
		return sar(cevap(no_, p));
	});
})();
