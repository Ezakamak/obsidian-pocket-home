/* Sözlük: sozluk.gov.tr/gts ve /icerik yanıtlarının biçiminde. Maddeler ve cümleler deneme için yazıldı, TDK'den alınmadı; yazar adları uydurmadır. */
(() => {
	const oz = (tur, ad) => ({ ozellik_id: '1', tur, tam_adi: ad, kisa_adi: ad, ekno: '1' }), isim = oz('3', 'isim'), sifat = oz('3', 'sıfat'), zarf = oz('3', 'zarf');
	const or = (ornek, yazar, i = 1) => ({ ornek_id: '1', anlam_id: '1', ornek_sira: String(i), ornek, kac: '1', yazar_id: yazar ? '1' : '0', yazar_vd: '', ...(yazar && { yazar: [{ yazar_id: '1', tam_adi: yazar, kisa_adi: yazar, ekno: '1' }] }) });
	const an = (anlam, oz_, or_, fiil = '0') => ({ anlam_id: '1', madde_id: '1', anlam_sira: '1', fiil, tipkes: '0', anlam, anlam_html: null, gos: '0', gos_kelime: '0', gos_kultur: '0', ...(or_ && { orneklerListe: or_ }), ...(oz_ && { ozelliklerListe: oz_ }) });
	const md = (madde, anlamlarListe, x = {}) => ({ madde_id: '1', kac: '0', kelime_no: '1', cesit: '0', on_taki: null, madde, madde_html: `<strong>${madde}</strong>`, taki: null, lisan_kodu: '0', lisan: '', telaffuz: null, birlesikler: null, madde_duz: madde, anlamlarListe, ...x });
	const S = {
		pusula: [md('pusula', [
			an('Üzerinde kuzeyi gösteren mıknatıslı iğnesi bulunan, yön bulmaya yarayan araç', [isim, oz('1', 'denizcilik')], [or('Sis inince kaptan gözünü pusuladan ayırmadı.', 'Deniz Örnek')]),
			an('Üzerine kısa bir haber yazılmış küçük kâğıt', null, [or('Masanın üstüne bir pusula bırakıp çıktı.', '')]),
			an('Yol gösteren şey veya kimse', [oz('4', 'mecaz')], [or('Zor günlerde pusulası hep dedesinin sözleriydi.', 'Ayla Deneme')]), an('► yönelteç', null)],
		{ kac: '1', taki: 'yı', telaffuz: "pu'sula", lisan: 'İtalyanca bussola', birlesikler: 'pusula iğnesi, pusula kartı, cep pusulası, el pusulası, gemi pusulası, hesap pusulası, oy pusulası, yön pusulası', atasozu: ['pusulayı şaşırmak', 'pusulası bozulmak', 'pusulasız kalmak'].map((madde) => ({ madde_id: '1', madde, on_taki: null })) }),
		md('pusula', [an('Hesap özeti', [isim, oz('4', 'eskimiş')])], { kac: '2', lisan: 'İtalyanca bussola' })],
		yazmak: [md('yazmak', [...[['Düşünceyi harflerle anlatmak', '-i'], ['Haber vermek için mektup göndermek', '-e'], ['Yazar olarak çalışmak', '-de']].map(([a, y], i) => an(a, [oz('3', y)], [or(['Defterine her akşam bir şeyler yazardı.', 'Vardığında bize yaz.', 'Yıllarca aynı dergide yazmış.'][i], i ? '' : 'Deniz Örnek')], '1')), ...['Kaydetmek', 'Sayıyla göstermek', 'Bir işe almak', 'Bestelemek', 'Süslemek'].map((a) => an(a)), an('Yazar gibi', [zarf])], { taki: 'ar', birlesikler: 'yazıp çizmek', atasozu: [...Array(24)].map((_, i) => ({ madde: `yaza yaza (veya çize çize) ${i + 1} defter bitirmek` })) })],
		uzun: [md('elektroensefalografiyle ilgilenenlerden', [an('Çok uzun bir maddenin ekrana sığıp sığmadığını görmek için yazılmış, bitişik ve kısa sözcüklerden oluşan uzunca bir açıklama cümlesi', [sifat])], { telaffuz: "elektroensefa'lografi:yle ilgile'nenlerden", lisan: 'Fransızca électroencéphalographie' })],
		hala: [md('hala', [an('Babanın kız kardeşi', [isim])], { telaffuz: "ha'la", lisan: 'Arapça ḫāle' }), md('hâlâ', [an('Şimdiye kadar', [zarf], [or('Hâlâ gelmedi.', '')])], { telaffuz: 'ha:lâ:', lisan: 'Arapça ḥālā' })],
		yer: [md('<b>yer</b>', [an('Bir şeyin <i>bulunduğu</i> alan', [oz('3', '<u>isim</u>')], [or('Yerinde duramıyor <script>.', 'A & B')])], { birlesikler: '"yer" altı, <i>yer</i> üstü' })],
	};
	for (const [k, a] of [['kitap', 'Okumak için bir araya getirilmiş basılı yaprakların bütünü'], ['gitmek', 'Bir yerden başka bir yere doğru yola çıkmak'], ['yönelteç', 'Yön gösteren araç'], ['cep pusulası', 'Cepte taşınan küçük pusula'], ['pusulayı şaşırmak', 'ne yapacağını bilemez duruma gelmek'], ['ufuk çizgisi', 'Gökle yerin birleşmiş gibi göründüğü çizgi'], ['serüven', 'Birinin başından geçen beklenmedik olaylar'], ['bisiklet', 'Ayakla çevrilen iki tekerlekli taşıt'], ['ukde', 'İçte kalmış, gerçekleşmemiş istek']]) S[k] = [md(k, [an(a, [isim])])];
	(globalThis.CANLI_CEVAP ??= []).push((url) => {
		const u = new URL(url); if (u.hostname !== 'sozluk.gov.tr') return;
		if (u.pathname === '/icerik') return { sayac: [{ deger: '1' }], atasoz: [[]], kelime: [[]], yabanci: { karsid: '1', kkelime: 'navigasyon', kkoken: 'Fr. navigation', kkarsilik: '<i>denizcilik </i>yön bulma', anlam: 'Bir taşıtın gideceği yolu belirleme işi.' }, syyd: [{ id: '1', yanliskelime: 'ya:rın', dogrukelime: 'yarın' }, { id: '2', yanliskelime: 'biskilet, piskilet', dogrukelime: 'bisi:klet' }], karistirma: [['uhde', 'ukde'], ['mahsur', 'mahzur'], ['alem', 'âlem'], ['yad', 'yâd']].map(([yanlis, dogru], i) => ({ id: String(i), yanlis, dogru })) };
		return S[u.searchParams.get('ara')] ?? { error: 'Sonuç bulunamadı' };
	});
})();
