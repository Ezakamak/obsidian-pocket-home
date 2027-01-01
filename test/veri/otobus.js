/* Otobüs örnek yanıtları: üç servisin biçiminde, uydurma duraklar ve hatlar. Yalnız her şehrin örnek durağı bulunur, başka numara boş döner.
 * Denemede değiştirmek için: OTO_ARAC.izmir = [[hat, başlangıç, bitiş, süre (sn), konumun yaşı (sn), bulunduğu durak, bu durağın sırası]…], OTO_ARAC.istanbul = [[hat, ad, dakika, '' | 'B']…], OTO_ARAC.ankara = { hat: [ad, saniye…] | [ad, 'SS:DD'] }. */
globalThis.OTO_ARAC = {
	ankara: { 'A1': ['ÇAMLIK-İSTASYON', 420, 1500], 'A2-3': ['GÖLBAŞI YOLU-MERKEZ', '23:40'] },
	izmir: [['23', 'IŞIKLAR', 'KONAK', 250, 20, 12, 15], ['671', 'FENERLİ AKTARMA MERKEZİ', 'ŞİRİNTEPE AKTARMA', 905, 35, 3, 15], ['23', 'IŞIKLAR', 'KONAK', 1480, 40, 2, 15], ['80', 'ÜÇPINAR', 'HALİÇ METRO', 60, 900, 14, 15], ['680', 'KUMLUCA', 'LOZAN', 45, 10, 16, 15]],
	istanbul: [['14M', 'ÇINARALTI  -  YENİ İSKELE', 4, ''], ['15KÇ', 'ÜÇEVLER CAMİİ ÖNÜ  -  İNCİRLİ İLKOKULU', 7, ''], ['14M', 'ÇINARALTI  -  YENİ İSKELE', 22, ''], ['34AS', 'SÖĞÜTLÜ - AVCI', 31, 'B'], ['14M', 'ÇINARALTI  -  YENİ İSKELE', 41, '']],
};
globalThis.OTO_YANIT = {
	izmir: (l, simdi = Date.now()) => ({ Kod: 0, DataId: null, Mesaj: 'Veriler hazırlandı', Data: { data: l.map(([lineCode, starting, ending, durationToTarget, yas, stationOrder, targetStationOrder]) => ({ angle: 0, lineCode, lineName: `${ending} - ${starting}`, starting, ending, isLast: false, direction: 0, vehicleNo: '35XX001', plate: '35XX001', gpsTime: new Date(simdi - yas * 1000 + 3 * 36e5).toISOString().slice(0, 19) + '+03:00', stationOrder, currentSpeed: 12, targetStationOrder, targetStationId: 10108, distanceToTarget: durationToTarget * 7, durationToTarget, routeToTarget: [] })), error: { code: 0, message: '', detail: '' } }, DataKayitSayisi: l.length }),
	istanbul: (l, simdi = Date.now()) => {
		const h = (s) => s.replace(/[ÇÖÜçöü]/g, (c) => `&#${c.charCodeAt(0)};`), saat = (dk) => new Date(simdi + dk * 6e4 + 3 * 36e5).toISOString().slice(11, 16);
		return `<div class="departure-times-header">\r\n    <b>Notlar</b><p>Varış süreleri tahmini süreleri göstermektedir, trafiğin durumuna göre farklılık gösterebilir.</p><p>B işaretli saatler Henüz sefere başlamamış veya Sinyal sorunlu olan araçları ifade eder.</p><hr/><b>Duyurular</b><div class='duyuru-scroll'><p><b>14M</b>: ÇINARALTI kalkışlı 11:30 seferi yapılamayacaktır.</p></div>\r\n</div>\r\n<div class="line-list">\r\n    <div class="line-item">\r\n        <div class="content content-header">\r\n            <p>Duraktan Geçen Otobüsler <small>Varış Süresi</small></p>\r\n        </div>\r\n    </div>\r\n${l.map(([hat, ad, dk, b]) => `            <div class="line-item">\r\n                <div class="content">\r\n                    <span>${h(hat)}</span>\r\n                    <p>${h(ad)} <b>(${saat(dk)}${b ? ' ' + b : ''}) ${dk} dk</b></p>\r\n                </div>\r\n            </div>\r\n`).join('')}</div>`;
	},
	istanbulHat: (l) => ({ html: l.map(([kod, ad]) => `        <div class="line-item">\r\n            <a href="/RouteDetail?hkod=${encodeURIComponent(kod)}&amp;routename=x">\r\n                <span>${kod.replace('Ç', '&#199;')}</span>\r\n                <p>${ad}</p>\r\n                <span><img src="/assets/img/icons/line-arrow.svg" alt="" aria-hidden="true"></span>\r\n            </a>\r\n        </div>\r\n`).join('') }),
};
(globalThis.CANLI_CEVAP ??= []).push((url) => {
	const A = globalThis.OTO_ARAC, Y = globalThis.OTO_YANIT, u = decodeURIComponent(url), q = (k) => new RegExp(`[?&]${k}=([^&]*)`).exec(u)?.[1];
	if (u.startsWith('https://egocptsrvand.ego.gov.tr/')) {
		const d = q('KOD') ?? q('DURAK'), var_ = d === '10001', h = A.ankara[q('HAT')];
		if (u.includes('service.asp')) return { table: var_ && h ? (typeof h[1] === 'string' ? [{ hat_ad: h[0], plaka_no: '', arac_no: '-', sure: h[1] }] : h.slice(1).map((saniye, i) => ({ hat_ad: h[0], plaka_no: '06 XX ' + i, saniye: String(saniye), durak_sira_no: 2, secili_durak_sira_no: 6 + i }))) : [], message: '', status: 'TRUE' };
		return { table: !var_ ? [] : u.includes('FNC=Durak&') ? [{ ad: 'ÇAMLIK PARKI' }] : Object.entries(A.ankara).map(([kod, [ad]]) => ({ kod, ad, tur: 'EGO' })), message: '', status: 'TRUE' };
	}
	if (u.startsWith('https://acikveriwapi.izmir.bel.tr/')) {
		const var_ = /(?:durakKodu=| eq )10108(?:&|$)/.test(u);
		if (u.includes('DuraklariGetir')) return { value: var_ ? [{ DurakKodu: 10108, DurakAdi: 'IŞIKLAR İSKELESİ', IlceAdi: 'ÖRNEKYAKA' }] : [] };
		if (u.includes('DuraktanGecenHatlar')) return { Kod: 0, DataId: null, Mesaj: '', Data: var_ ? [[9021, '680', 'KUMLUCA - LOZAN'], [671, '671', 'ŞİRİNTEPE AKTARMA - FENERLİ AKTARMA MERKEZİ'], [23, '23', 'IŞIKLAR - KONAK'], [80, '80', 'ÜÇPINAR - HALİÇ METRO']].map(([Id, HatNo, Adi]) => ({ Id, HatNo, Adi })) : [], DataKayitSayisi: var_ ? 4 : 0 };
		return Y.izmir(var_ ? A.izmir : []);
	}
	if (u.startsWith('https://iett.istanbul/')) {
		const var_ = (q('dcode') ?? q('key')) === '220602';
		if (u.includes('GetSearchItems')) return { list: var_ ? [{ Path: '/StationDetail?dkod=220602&stationname=x', Code: "<img class='search-station-icon' src='x.svg' alt=''>", Name: 'ÜÇEVLER CAMİİ - Örnekköy - İNCİRLİ MEYDANI Yönü', Location: null, Stationcode: 220602 }] : [] };
		if (u.includes('GetRouteByStation')) return Y.istanbulHat(var_ ? [['121A', 'BEYKENT - ORTAK&#214;Y'], ['14M', 'YENİ İSKELE - &#199;INARALTI'], ['15KÇ', '&#220;&#199;EVLER CAMİİ &#214;N&#220; / BAĞ - İNCİRLİ İLKOKULU'], ['34AS', 'S&#214;Ğ&#220;TL&#220; - AVCI']] : []);
		return Y.istanbul(var_ ? A.istanbul : []);
	}
	return undefined;
});
