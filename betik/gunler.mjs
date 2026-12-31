/* src/veri/gunler.json dosyasını üretir: node betik/gunler.mjs
 * Tatil verisi date-holidays paketinden (CC BY-SA 4.0). Eklenti çalışırken bu paket yüklenmez. */
import H from 'date-holidays';
import { writeFileSync } from 'node:fs';
const Y0 = 2026, Y1 = 2036, adlar = new Map(), no = (s) => { if (!adlar.has(s)) adlar.set(s, adlar.size); return adlar.get(s); };
/* Sık geçen adların Türkçesi; farklı dillerdeki aynı gün tek satırda toplanır. */
const CEVIR = Object.entries({
	"New Year's Day": 'Yılbaşı', "New Year's Eve|Fin del Año": 'Yılbaşı gecesi', 'Christmas Day|Noël|Navidad|Natal|Kerstmis': 'Noel', "Christmas Eve|Nochebuena": 'Noel arifesi', 'Boxing Day|Tweede kerstdag': 'Noel’in ikinci günü', 'Orthodox Christmas': 'Ortodoks Noeli',
	"Labour Day|Fête du travail|Día del Trabajador|Dia do trabalhador|Dag van de Arbeid|يوم العمال": 'İşçi Bayramı', 'Good Friday|Viernes Santo|Vendredi saint|Sexta-Feira Santa|Goede Vrijdag': 'Kutsal Cuma', 'Maundy Thursday|Jueves Santo': 'Kutsal Perşembe', 'Easter Sunday|Pascua|Pâques|Páscoa|Pasen|Ostersonntag': 'Paskalya', 'Easter Monday|Lundi de Pâques|Tweede paasdag|Ostermontag': 'Paskalya pazartesisi', 'Easter Saturday': 'Paskalya cumartesisi', 'Orthodox Easter': 'Ortodoks Paskalyası', 'Palm Sunday': 'Palmiye Pazarı',
	"Independence Day|Día de la Independencia|Jour de l'Indépendance|Dia da Independência|عيد الاستقلال": 'Bağımsızlık Günü', "Mother's Day|Fête des Mères|Día de la Madre|Dia das Mães|Muttertag": 'Anneler Günü', "Father's Day|Día del Padre": 'Babalar Günü', "All Saints' Day|Toussaint|Todos los Santos|Allerheiligen": 'Azizler Günü', "All Souls' Day|Día de los Difuntos": 'Ölüler Günü', 'Assumption|Assomption|Asunción': 'Meryem’in Göğe Alınışı', 'Ascension Day|Ascension': 'İsa’nın Göğe Yükselişi', 'Pentecost|Pentecôte|Pfingstsonntag': 'Pentekost', 'Whit Monday|Lundi de Pentecôte|Pfingstmontag': 'Pentekost pazartesisi', 'Epiphany|Día de los Reyes Magos': 'Epifani', 'Immaculate Conception|La inmaculada concepción': 'Günahsız Gebelik Yortusu', 'Corpus Christi': 'Corpus Christi Yortusu', 'Ash Wednesday': 'Kül Çarşambası', 'Shrove Tuesday': 'Karnaval salısı', 'Shrove Monday|Carnival Monday': 'Karnaval pazartesisi', 'Carnaval|Carnival': 'Karnaval', 'Saint Joseph|San José': 'Aziz Yusuf Günü',
	'Birthday of Muhammad (Mawlid)|Mawlid|المولد النبويّ': 'Mevlid Kandili', 'Islamic New Year|رأس السنة الهجرية': 'Hicri Yılbaşı', 'First day of Ramadan|اليوم الأول من رمضان': 'Ramazan’ın ilk günü', 'Laylat al-Qadr': 'Kadir Gecesi', 'Day of Ashura': 'Aşure Günü',
	'Constitution Day|Día de la Constitución': 'Anayasa Günü', 'Victory Day': 'Zafer Günü', "Fête de la Victoire 1945": 'Avrupa’da Zafer Günü', 'National Day|National Holiday|Fête nationale|اليوم الوطني': 'Ulusal Gün', 'Fête Nationale de la France|Bastille Day': 'Fransa Ulusal Günü', 'Armistice Day|Armistice 1918': 'Ateşkes Günü', 'Republic Day': 'Cumhuriyet Günü', 'Liberation Day': 'Kurtuluş Günü', 'Revolution Day': 'Devrim Günü', 'Emancipation Day': 'Özgürleşme Günü', "Abolition of Slavery|Abolition de l'esclavage": 'Köleliğin Kaldırılışı', 'Flag Day': 'Bayrak Günü', 'Unity Day': 'Birlik Günü', 'Memorial Day': 'Anma Günü', 'Remembrance Day': 'Anma Günü', "Martyrs' Day": 'Şehitler Günü', "Heroes' Day|National Heroes Day|National Heroes' Day": 'Kahramanlar Günü', 'Armed Forces Day': 'Silahlı Kuvvetler Günü', 'Army Day': 'Ordu Günü', 'Youth Day': 'Gençlik Günü', 'Family Day': 'Aile Günü', "Teacher's Day|Día del Maestro": 'Öğretmenler Günü', "Children's Day": 'Çocuk Günü', "International Women's Day": 'Dünya Kadınlar Günü', "Valentine's Day": 'Sevgililer Günü', 'Halloween': 'Cadılar Bayramı', 'Election Day': 'Seçim günü', 'Public Holiday': 'Resmî tatil', 'Thanksgiving Day': 'Şükran Günü', 'Africa Day': 'Afrika Günü', 'Statehood Day': 'Devlet Olma Günü', "Queen's Birthday": 'Kraliçenin doğum günü',
	'Chinese New Year': 'Çin Yeni Yılı', 'Lantern Festival': 'Fener Festivali', 'Mid-Autumn Festival': 'Güz Ortası Festivali', "Buddha's Birthday": 'Buda’nın doğum günü', 'Vesak Day': 'Vesak', 'Deepavali': 'Divali', 'Midsummer Day': 'Yaz Dönümü Bayramı', 'Midsummer Eve': 'Yaz dönümü arifesi',
}).flatMap(([k, v]) => k.split('|').map((x) => [x, v.replace('’', "'")]));
const tr_ = new Map(CEVIR);
const u = {}, say = { public: 0, bank: 1, optional: 1, observance: 2 };
for (const c of Object.keys(new H().getCountries())) {
	const h = new H(c), g = new Map();
	for (let y = Y0; y <= Y1; y++) {
		const tr = h.getHolidays(y, 'tr'), en = h.getHolidays(y, 'en'), oz = h.getHolidays(y);
		tr.forEach((x, i) => {
			if (!(x.type in say) || x.substitute) return;
			/* Türkçesi yoksa kendi dilindeki ad döner; o zaman varsa İngilizcesi yeğlenir. */
			let ad = x.name;
			if (ad === oz[i]?.name && en[i]?.rule === x.rule && c !== 'TR') ad = en[i].name;
			const [, m, d] = x.date.slice(0, 10).split('-').map(Number), gun = Math.max(1, Math.round((x.end - x.start) / 864e5));
			ad = ad.trim().replace(/’/g, "'"); if (c !== 'TR') ad = tr_.get(ad) ?? ad;
			const k = no(ad) + '/' + say[x.type], v = m * 100 + d + (gun > 1 ? gun * 1e4 : 0);
			if (!g.has(k)) g.set(k, {});
			const l_ = (g.get(k)[y] ??= []); if (!l_.includes(v)) l_.push(v);
		});
	}
	u[c] = [...g].map(([k, yl]) => {
		const [ad, t] = k.split('/').map(Number), l = Array.from({ length: Y1 - Y0 + 1 }, (_, i) => yl[Y0 + i] ?? []), ilk = JSON.stringify(l[0]);
		return l.every((x) => JSON.stringify(x) === ilk) ? [ad, t, ...l[0]] : [ad, t, l.map((x) => (x.length > 1 ? x : (x[0] ?? 0)))];
	});
}
const s = JSON.stringify({ y0: Y0, y1: Y1, ad: [...adlar.keys()], u });
writeFileSync(new URL('../src/veri/gunler.json', import.meta.url), s);
console.log(Object.keys(u).length, 'ülke', adlar.size, 'ad', Math.round(s.length / 1024), 'KB');
