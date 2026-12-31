import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANADOLU, AVRUPA, IL, KODLAR, buda, bultenOku, bultenSor, eksikGunler, gecerli, gecmisEkle, gunEkle, gunFark, ilIsmi, lpgKim, lpgOku, lpgSor, onceki, orta, ozet, petrolOku, petrolSor, plaka, seri, yakinGun, type Okuma } from '../src/veri/yakit.ts';

/* EPDK yanıtının biçimi; fiyatlar uydurmadır */
const zarf = (ic: string): string => `<?xml version='1.0' encoding='UTF-8'?><S:Envelope xmlns:S="http://schemas.xmlsoap.org/soap/envelope/"><S:Body><ns2:genelSorguResponse xmlns:ns2="http://genel.service.ws.epvys.g222.tubitak.gov.tr/">\n   <return>${ic.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</return>\n</ns2:genelSorguResponse></S:Body></S:Envelope>`;
const B = 'Kurşunsuz Benzin 95 Oktan', M = 'Motorin';
const satir = (g: string, t: string, m: string, f: string): string => `\n <PetrolPiyasasiIllereGoreAkaryakitFiyatlari>\n <Tarih>${g} 00:00:00.0</Tarih>\n <YakitTipi>${t}</YakitTipi>\n <Il>ÖRNEKİL</Il>\n <FirmaMarkasi>${m}</FirmaMarkasi>\n <Fiyat>${f}</Fiyat>\n </PetrolPiyasasiIllereGoreAkaryakitFiyatlari>`;
const petrol = (...s: string[]): string => zarf(`<PetrolPiyasasiIllereGoreAkaryakitFiyatlariResult>${s.join('')}</PetrolPiyasasiIllereGoreAkaryakitFiyatlariResult>`);
const lpg = (...s: [string, string, string][]): string => zarf(`<Results><Metadata><Column><number>1</number></Column></Metadata><Table>${s.map((q) => `<Row><c1>${q[0]}</c1><c2>${q[1]}</c2><c3>${q[2]}</c3></Row>`).join('')}</Table></Results>`);
const D = '2026-12-30';

test('istek: sorgu numarası, plaka, GG/AA/YYYY', () => {
	const p = petrolSor(57), l = lpgSor(AVRUPA, '2027-01-02'), b = bultenSor('2027-01-02');
	assert.equal(p.url, 'https://lisansws.epdk.gov.tr/services/bildirimPetrolAkaryakitFiyatlari');
	assert.ok(p.govde.includes('<sorguNo>72</sorguNo><parametreler>57</parametreler>'));
	assert.ok(l.govde.includes('<sorguNo>54</sorguNo><parametreler>02/01/2027</parametreler><parametreler>342</parametreler>'));
	assert.ok(b.govde.includes('<sorguNo>71</sorguNo><parametreler>02/01/2027</parametreler>'));
	for (const s of [p, l, b]) { assert.equal(s.baslik.SOAPAction, '"genelSorgu"'); assert.equal(s.tur, 'text/xml; charset=utf-8'); }
});
test('iller: İstanbul iki yaka, toplam 82', () => {
	assert.equal(KODLAR.length, 82); assert.ok(!KODLAR.includes(34)); assert.deepEqual([plaka(AVRUPA), plaka(ANADOLU), plaka(57)], [34, 34, 57]);
	assert.deepEqual([ilIsmi(AVRUPA), ilIsmi(1), ilIsmi(81)], ['İstanbul', 'Adana', 'Düzce']);
});
test('petrol: eski satır, başka yakıt türü ve sapan fiyat atılır', () => {
	const p = petrolOku(petrol(
		satir(D, B, 'PO', '71.3'), satir(D, M, 'PO', '80.0'), satir(D, B, 'T', '71.17'), satir(D, M, 'T', '79.81'), satir(D, B, 'KADOİL K', '71.11'), satir(D, M, 'KADOİL K', '79.8'),
		satir(D, B + ' (Diğer)', 'PO', '79.9'), satir(D, B + ' (Etanol ihtiva eden)', 'PO', '66.6'), satir(D, 'Motorin (Biodizel ihtiva eden)', 'PO', '60'), satir(D, 'Gazyağı', 'PO', '50'),
		satir('2020-05-14', B, 'ESKİPET', '5.4'), satir(D, B, 'BOZUKPET', '42.01'), satir(D, M, 'BOZUKPET', '79.9'), satir(D, B, 'BOŞPET', ''), satir('2026-12-28', B, 'GEÇPET', '71.2'),
	))!;
	assert.equal(p.g, D);
	assert.deepEqual(p.l.find((q) => q[0] === 'po'), ['po', 'Petrol Ofisi', 7130, 8000]);
	assert.deepEqual(p.l.find((q) => q[0] === 'tp'), ['tp', 'Türkiye Petrolleri', 7117, 7981]);
	assert.equal(p.l.find((q) => q[0] === 'kadoil')?.[1], 'Kadoil');
	assert.deepEqual(p.l.find((q) => q[1] === 'Bozukpet')?.slice(2), [null, 7990], 'yanlış benzin atılır, motorin kalır');
	assert.ok(p.l.some((q) => q[1] === 'Geçpet'), 'üç günden yeni satır kalır');
	assert.ok(!p.l.some((q) => /Eskipet|Boşpet/.test(q[1])));
});
test('petrol: aynı marka iki kez gelirse yeni ve ortaya yakın olan', () => {
	const p = petrolOku(petrol(satir(D, B, 'PO', '71'), satir(D, B, 'OPET', '71'), satir(D, B, 'SHELL', '71'), satir(D, B, 'CİFTPET', '68.5'), satir(D, B, 'CİFTPET', '71.05'), satir('2026-12-29', B, 'CİFTPET', '71'), satir(D, M, 'PO', '80')))!;
	assert.equal(p.l.find((q) => q[1] === 'Ciftpet')?.[2], 7105);
});
test('petrol: tanınmayan yanıta güvenilmez', () => {
	for (const m of ['', 'x', '<html></html>', zarf('<PetrolPiyasasiIllereGoreAkaryakitFiyatlariResult/>'), petrol(satir(D, B, 'PO', '71')), '<S:Fault><faultcode/></S:Fault>', petrol(satir('x', B, 'PO', '71'), satir(D, M, 'PO', '-3'))]) assert.equal(petrolOku(m), null);
});
test('marka adları: İngilizce I, kısa adlar, varlıklar', () => {
	const p = petrolOku(petrol(satir(D, B, 'GO', '71'), satir(D, M, 'GO', '80'), satir(D, B, 'ORNLINE', '71'), satir(D, B, 'A&amp;B <PET>', '71'), satir(D, B, 'ÖRNEK ÇİĞ OİL', '71')))!;
	assert.deepEqual(p.l.map((q) => q[1]).sort(), ['A&B <Pet>', 'GO', 'Ornline', 'Örnek Çiğ Oil'].sort());
});
test('LPG: yalnız otogaz, unvandan marka', () => {
	const l = lpgOku(lpg(['Tüplü LPG 12 KG', 'PETROL OFİSİ ANONİM ŞİRKETİ', '1900.0'], ['Dökme LPG (Mix)', 'AYGAZ ANONİM ŞİRKETİ', '60'], ['Otogaz', 'PETROL OFİSİ ANONİM ŞİRKETİ', '44.9'], ['Otogaz', 'SHELL &amp; TURCAS PETROL ANONİM ŞİRKETİ', '46'], ['Otogaz', 'GÜZEL ENERJİ AKARYAKIT ANONİM ŞİRKETİ', '45'], ['Otogaz', 'KADOOĞLU PETROLCÜLÜK TAŞIMACILIK ANONİM ŞİRKETİ', '46.88'], ['Otogaz', 'ÖRNEKLİ GAZ DAĞITIM ANONİM ŞİRKETİ', '45.5'], ['Otogaz', 'ISIN AKARYAKIT DAĞITIM', '45.6'], ['Otogaz', 'UCUZ GAZ ANONİM ŞİRKETİ', '30']))!;
	assert.deepEqual(l.find((q) => q[0] === 'po'), ['po', 'Petrol Ofisi', 4490]); assert.deepEqual(l.find((q) => q[0] === 'shell'), ['shell', 'Shell', 4600]);
	assert.deepEqual(l.map((q) => q[1]).sort(), ['Isın', 'Kadoil', 'Petrol Ofisi', 'Shell', 'TotalEnergies, M Oil', 'Örnekli Gaz'].sort());
	assert.equal(lpgKim('moil'), 'totalenergies'); assert.equal(lpgKim('po'), 'po');
	assert.equal(lpgOku(lpg()), null); assert.equal(lpgOku('bozuk'), null);
});
test('bülten: litreyle satılan iki yakıt; yayınlanmamış gün boş, bozuk yanıt null', () => {
	const K = 'PetrolPiyasasiEnYuksekHacimliSekizFirmaninAkaryakitFiyatlari', s = (t: string, b: string, f: string): string => `<${K}><YakitTipi>${t}</YakitTipi><Birim>${b}</Birim><Fiyat>${f}</Fiyat></${K}>`;
	assert.deepEqual(bultenOku(zarf(`<${K}Result>${s('Fuel Oil', 'Kilogram', '40')}${s(M, 'Litre', '80.055')}${s(B, 'Litre', '71.41375')}</${K}Result>`)), [7141, 8006]);
	assert.deepEqual(bultenOku(zarf(`<${K}Result/>`)), []); assert.equal(bultenOku(zarf(`<${K}Result>${s(M, 'Litre', '80')}</${K}Result>`)), null); assert.equal(bultenOku('<html>'), null);
});
test('gün hesabı: yıl sonu, yaz saati', () => {
	assert.equal(gunEkle('2026-12-31', 1), '2027-01-01'); assert.equal(gunEkle('2027-03-01', -1), '2027-02-28'); assert.equal(gunFark('2027-01-01', '2026-12-04'), 28);
	assert.equal(gecerli('2026-12-30', '2026-12-31'), '2026-12-31'); assert.equal(gecerli('2026-12-31', '2026-12-31'), '2026-12-31', 'okunduğu günü geçmez'); assert.equal(gecerli('2026-12-28', '2026-12-31'), '2026-12-29');
	assert.equal(orta([]), null); assert.equal(orta([3, 1, 2]), 2); assert.equal(orta([1, 2, 4, 10]), 3);
});
test('özet: bilinen markalar, seçili marka ve il geneli', () => {
	assert.deepEqual(ozet([['po', 'Petrol Ofisi', 7100, 8000], ['ornekpet', 'Örnekpet', 7000, null], ['baska', 'Başka', 7200, 8100]], 'ornekpet'), { [IL]: [7100, 8050], po: [7100, 8000], ornekpet: [7000, 0] });
});
test('geçmiş: aynı fiyat uzar, değişen eklenir, bugünkü okuma yenilenir', () => {
	const f = (b: number, m = 8000): Okuma[2] => ({ po: [b, m] });
	let l = gecmisEkle([], '2026-12-29', f(7100));
	l = gecmisEkle(l, '2026-12-30', f(7100)); assert.deepEqual(l, [['2026-12-29', '2026-12-30', f(7100)]]);
	assert.equal(gecmisEkle(l, '2026-12-30', f(7100)), l, 'değişmediyse aynı dizi');
	l = gecmisEkle(l, '2026-12-31', f(7150)); assert.equal(l.length, 2);
	assert.deepEqual(onceki(l, 'po', '2026-12-31'), { g: '2026-12-30', f: [7100, 8000] });
	assert.deepEqual(gecmisEkle(l, '2026-12-31', f(7100)), [['2026-12-29', '2026-12-31', f(7100)]], 'gün içinde geri dönen fiyat birleşir');
	/* aralık bugüne uzamışken bugün yeni fiyat gelir */
	const u = gecmisEkle([['2026-12-29', '2026-12-31', f(7100)]], '2026-12-31', f(7200));
	assert.deepEqual(u, [['2026-12-29', '2026-12-30', f(7100)], ['2026-12-31', '2026-12-31', f(7200)]]);
	assert.deepEqual(onceki([['2026-12-20', '2026-12-31', f(7100)]], 'po', '2026-12-31'), { g: '2026-12-30', f: [7100, 8000] });
	assert.equal(onceki(l, 'opet', '2026-12-31'), null); assert.equal(onceki([], 'po', '2026-12-31'), null);
	assert.deepEqual(gecmisEkle(l, '2027-03-15', f(7300)), [['2027-03-15', '2027-03-15', f(7300)]], 'altmış günden eskisi atılır');
	assert.equal(gecmisEkle(l, '2026-12-01', f(1)), l, 'saat geri alınırsa geçmiş bozulmaz');
	assert.deepEqual(seri(u, 'po', 0), [['2026-12-29', 7100], ['2026-12-30', 7100], ['2026-12-31', 7200]]);
});
test('eğri: eksik haftalar sorulur, yakını olan sorulmaz', () => {
	assert.deepEqual(eksikGunler([], '2027-01-01'), ['2026-12-25', '2026-12-04', '2026-12-18', '2026-12-11']);
	assert.deepEqual(eksikGunler(['2026-12-24', '2026-12-05', '2026-12-16'], '2027-01-01'), ['2026-12-11']);
	assert.equal(yakinGun(['2026-12-24', '2026-12-26'], '2026-12-25', 2), '2026-12-26'); assert.equal(yakinGun(['2026-12-20'], '2026-12-25', 2), '');
	assert.deepEqual(buda({ '2026-10-01': 1, '2026-12-31': 3, '2026-12-01': 2, '2027-02-01': 9 }, '2026-12-31'), { '2026-12-01': 2, '2026-12-31': 3 });
});
