/*
 * Formula 1 örnek yanıtları. Sürücüler, takımlar ve sonuçlar uydurmadır; oturum saatleri eklentinin gömülü takviminden (MIT) alınmıştır.
 * Yarış sonuçları yarış başladıktan 4 saat, ötekiler oturumdan 3 saat sonra "yayımlanır", öncesinde yanıt boştur.
 */
{
	const T27 = [
		['bahrain-grand-prix', 'Bahrain', 'Sakhir', 26.037, 50.5112, { fp1: '03-12T11:30', sprintQualifying: '03-12T15:30', sprint: '03-13T12:00', qualifying: '03-13T16:00', gp: '03-14T15:00' }],
		['saudi-arabia-grand-prix', 'Saudi Arabian', 'Jeddah', 21.5433, 39.1728, { fp1: '03-19T13:30', fp2: '03-19T17:00', fp3: '03-20T13:30', qualifying: '03-20T17:00', gp: '03-21T18:00' }],
		['australian-grand-prix', 'Australian', 'Melbourne', -37.8497, 144.968, { fp1: '04-02T01:30', sprintQualifying: '04-02T05:30', sprint: '04-03T01:00', qualifying: '04-03T05:00', gp: '04-04T05:00' }],
		/* bilinmeyen yarış, uzun ad, pisti çizilmemiş, tarihi kesinleşmemiş */
		['ornekistan-grand-prix', 'Republic of Exampleland and the Islands', 'Exampleville', 0, 0, { fp1: '06-04T11:30', fp2: '06-04T15:00', fp3: '06-05T10:30', qualifying: '06-05T14:00', gp: '06-06T13:00' }, { tbc: true }],
		['belgian-grand-prix', 'Belgian', 'Spa-Francorchamps', 50.4372, 5.9714, { fp1: '07-23T11:30', fp2: '07-23T15:00', fp3: '07-24T10:30', qualifying: '07-24T14:00', gp: '07-25T13:00' }, { canceled: true }],
		['turkish-grand-prix', 'Turkish', 'Istanbul', 40.957914, 29.411675, { fp1: '10-01T10:30', fp2: '10-01T14:00', fp3: '10-02T09:30', qualifying: '10-02T13:00', gp: '10-03T12:00' }],
		['las-vegas-grand-prix', 'Las Vegas', 'Las Vegas', 36.1147, -115.1728, { fp1: '11-19T00:30', fp2: '11-19T04:00', fp3: '11-20T00:30', qualifying: '11-20T04:00', gp: '11-21T04:00' }],
		['abu-dhabi-grand-prix', 'Abu Dhabi', 'Yas Marina', 24.4672, 54.6031, { fp1: '12-10T09:30', sprintQualifying: '12-10T13:30', sprint: '12-11T09:00', qualifying: '12-11T13:00', gp: '12-12T13:00' }],
	];
	const GP26 = '03-08T04 03-15T07 03-29T05 05-03T20 05-24T20 06-07T13 06-14T13 06-28T13 07-05T14 07-19T13 07-26T13 08-23T13 09-06T13 09-13T13 09-26T11 10-04T07 10-11T12 10-25T20 11-01T20 11-08T17 11-22T04 11-29T16 12-06T13'.split(' ').map((x) => `2026-${x}:00:00Z`);
	const T = ['Northwind Racing', 'Bluefin', 'Apex Orbit', 'Solaris GP', 'Tidewater F1 Team', 'Granite Works', 'Copperline', 'Juniper', 'Vantage Point Motorsport International', 'Halcyon', 'Redshift'].map((name, i) => ({ constructorId: 'ornek_' + i, name, nationality: 'Exampler' }));
	const S = 'Marlowen Vossberg Tandori Kestrelli Brightwater Montgomerinho-Valverdez Ashgrove Lindqvarn Okonjira Petrescou Delacruce Farrowby Ikedara Novakovar Quillfeather Rosenthaler Sandovici Tremblayne Umbertini Wexfordly Yardleigh Zielonka'.split(' ').map((familyName, i) => ({ driverId: 'ornek_' + i, code: familyName.slice(0, 3).toUpperCase(), givenName: 'Robin Alex Kim Sam Jo Maximiliano-Augusto Dana Noa Eli Mika Remy'.split(' ')[i % 11], familyName }));
	const tk = (i) => T[Math.floor(i / 2) % 11], m2 = (n) => String(n).padStart(2, '0'), sure = (sn) => `${Math.floor(sn / 60)}:${(sn % 60).toFixed(3).padStart(6, '0')}`;
	/* her yarışta sıra başka: tur kadar döndürülür */
	const sira = (tur) => S.map((_, i) => (i + tur * 3) % 22);
	const P = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], yaris = (tur, sprint) => sira(tur).map((d, i) => { const kaldi = i < 14 ? 'Finished' : i < 18 ? 'Lapped' : i < 21 ? 'Retired' : 'Did not start'; return { number: String(d + 1), position: String(i + 1), positionText: i < 18 ? String(i + 1) : i < 21 ? 'R' : 'W', points: String((sprint ? [8, 7, 6, 5, 4, 3, 2, 1] : P)[i] ?? 0), Driver: S[d], Constructor: tk(d), grid: String(i + 1), laps: String(i < 14 ? 58 : i < 18 ? 57 - (i > 16) : i < 21 ? 30 - i : 0), status: kaldi, ...(i < 18 && { Time: { millis: '1', time: i ? `+${(i * 3.217).toFixed(3)}` : '1:27:36.635' } }), ...(i < 20 && { FastestLap: { rank: String(i ? (i === 3 ? 1 : i + 1) : 4), lap: '40', Time: { time: sure(87 + i / 7) } } }) }; });
	const mr = (o) => ({ MRData: { series: 'f1', limit: '100', offset: '0', ...o } }), yr = (yil) => (yil === 2026 ? GP26.map((t, i) => ({ tur: i + 1, t: Date.parse(t) })) : T27.map((r, i) => ({ tur: i + 1, t: Date.parse(`2027-${r[5].gp}:00Z`), iptal: r[6]?.canceled })));
	const R = (yil, x, ek) => ({ season: String(yil), round: String(x.tur), raceName: 'Example Grand Prix', date: new Date(x.t).toISOString().slice(0, 10), time: new Date(x.t).toISOString().slice(11, 19) + 'Z', ...ek }), SA = 36e5;
	const biten = (yil) => yr(yil).filter((x) => !x.iptal && Date.now() > x.t + 4 * SA);
	(globalThis.CANLI_CEVAP ??= []).push((url) => {
		if (/sportstimes\/f1/.test(url)) return /2027\.json/.test(url) ? { races: T27.map(([slug, name, location, latitude, longitude, o, ek], i) => ({ name, location, latitude, longitude, round: i + 1, slug, localeKey: slug, sessions: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, `2027-${v}:00Z`])), ...ek })) } : { __durum: 404, metin: 'not found' };
		let m = /api\.jolpi\.ca\/ergast\/f1\/(\d{4})\/([\w/]+)\.json/.exec(url);
		if (m) {
			const yil = +m[1], [a, b] = m[2].split('/'), l = biten(yil);
			if (/standings/.test(a)) { const s = /driver/.test(a), son = l.at(-1); return mr({ StandingsTable: { season: m[1], round: son ? String(son.tur) : null, StandingsLists: son ? [{ season: m[1], round: String(son.tur), ...(s ? { DriverStandings: S.map((d, i) => ({ position: String(i + 1), positionText: i < 21 ? String(i + 1) : '-', points: String(Math.max(0, Math.round(l.length * 19 * (1 - i / 14)))), wins: String(Math.max(0, 9 - i * 2)), Driver: d, Constructors: [T[(Math.floor(i / 2) + 1) % 11], tk(i)] })) } : { ConstructorStandings: T.map((t, i) => ({ position: String(i + 1), positionText: String(i + 1), points: i === 2 ? '312.5' : String(Math.max(0, l.length * 32 - i * 70)), wins: String(Math.max(0, 11 - i * 4)), Constructor: t })) }) }] : [] } }); }
			if (a === 'results') return mr({ RaceTable: { season: m[1], Races: l.map((x) => R(yil, x, { Results: yaris(x.tur).slice(0, 1) })) } });
			const x = yr(yil).find((q) => q.tur === +a), var_ = x && !x.iptal && Date.now() > x.t + (b === 'results' ? 4 : b === 'sprint' ? -24 : -19) * SA;
			return mr({ RaceTable: { season: m[1], round: a, Races: !var_ ? [] : [R(yil, x, b === 'results' ? { Results: yaris(x.tur) } : b === 'sprint' ? { SprintResults: yaris(x.tur + 1, true) } : { QualifyingResults: sira(x.tur + 2).map((d, i) => ({ number: String(d + 1), position: String(i + 1), Driver: S[d], Constructor: tk(d), Q1: i < 21 ? sure(93 + i / 9) : '', ...(i < 16 && { Q2: sure(92 + i / 9) }), ...(i < 10 && { Q3: sure(91 + i / 9) }) })) })] } });
		}
		if (!/api\.openf1\.org/.test(url)) return undefined;
		m = /date_start%3E=(\d{4}-\d\d-\d\d)/.exec(url);
		if (m) { const h = [...T27.map((r) => ({ y: 2027, o: r[5] })), { y: 2026, o: { fp1: '12-04T09:30', fp2: '12-04T13:00', fp3: '12-05T10:30', qualifying: '12-05T14:00', gp: '12-06T13:00' } }].find((q) => { const d = Date.parse(`${q.y}-${q.o.fp1}:00Z`) - Date.parse(m[1]); return d > 0 && d < 3 * 864e5; }), AD = { fp1: 'Practice 1', fp2: 'Practice 2', fp3: 'Practice 3', sprintQualifying: 'Sprint Qualifying', sprint: 'Sprint', qualifying: 'Qualifying', gp: 'Race' }; return h ? Object.entries(h.o).map(([k, v], i) => ({ session_key: 900 + i, session_type: 'Practice', session_name: AD[k], date_start: `${h.y}-${v}:00+00:00`, is_cancelled: false })) : { __durum: 404, metin: '{"detail":"No results found."}' }; }
		if (/session_result/.test(url)) return sira(+url.slice(-1) + 4).map((d, i) => ({ position: i < 20 ? i + 1 : null, driver_number: d + 1, number_of_laps: 28 - i, duration: /=901$/.test(url) ? [93 + i / 9, i < 16 ? 92 + i / 9 : null, i < 10 ? 91 + i / 9 : null] : i < 20 ? 92.274 + i / 8 : null, gap_to_leader: i / 8 }));
		if (/drivers\?session_key/.test(url)) return S.slice(0, 21).map((d, i) => ({ driver_number: i + 1, name_acronym: d.code, first_name: d.givenName, last_name: d.familyName, team_name: tk(i).name, team_colour: ['1f7aec', 'e8622c', '249a53', 'a045d6', 'd9a514', '0f9d8e', 'd9568f', '5e5ce6', '7a8699', 'b3392b', '35a7d8'][Math.floor(i / 2)] }));
		return { __durum: 404, metin: '' };
	});
}
