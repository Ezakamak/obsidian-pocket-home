/* Namaz vakitleri için uydurma yer ve vakitler: Diyanet sayfasının ve yedeklerin biçiminde, o anki tarihe göre üretilir. */
(globalThis.CANLI_VERI ??= {}).namaz = { yer: { id: '99001', ad: 'Denemekent', il: 'Ornekil', ilNo: '999', ulke: '2', en: 39, boy: 35, tz: 'Europe/Istanbul' } };
(() => {
	const AY = 'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'.split(' '), iki = (n) => String(n).padStart(2, '0'), G = 864e5, kod = (t) => new Date(t).toISOString().slice(0, 10);
	const vakit = (t) => { const k = Math.cos(2 * Math.PI * (t / G + 10) / 365.2425), g = 412 + 88 * k, a = 1155 - 90 * k; return [g - 92, g, 790, 980 - 50 * k, a, a + 88].map((d) => `${iki(Math.floor(Math.round(d) / 60))}:${iki(Math.round(d) % 60)}`); };
	globalThis.NAMAZ_VAKIT = (gun) => vakit(Date.parse(gun + 'T00:00:00Z'));
	const gunler = (bas, n) => [...Array(n)].map((_, i) => bas + i * G), bugun = () => Date.parse(kod(Date.now() + 3 * 36e5) + 'T00:00:00Z');
	const satir = (t) => { const d = new Date(t); return `<tr><td>${iki(d.getUTCDate())} ${AY[d.getUTCMonth()].replace('ü', '&#252;')} ${d.getUTCFullYear()} Gün</td><td>1 Recep 1448</td>${vakit(t).map((v) => `<td>${v}</td>`).join('')}</tr>`; };
	const sayfa = (id) => { const b = bugun(), d = new Date(b), y = d.getUTCFullYear() + (d.getUTCMonth() === 11 && d.getUTCDate() > 25 ? 1 : 0), yb = Date.UTC(y, 0, 1); return `<script>var ilceId = ${id};</script><article id="tab-1"><table><tbody>${gunler(b, 31).map(satir).join('')}</tbody></table></article><article id="tab-2"><table><tbody>${gunler(yb, (Date.UTC(y + 1, 0, 1) - yb) / G).map(satir).join('')}</tbody></table></article>`; };
	const yer = (id, name, il, ilNo, ulke, ek) => ({ district_id: id, name, state: { id: ilNo, name: il }, country: { id: ulke }, coordinates: { lat: 39, lon: 35, confidence: 'high' }, timezone: ulke === '2' ? 'Europe/Istanbul' : 'Europe/Berlin', ...ek });
	(globalThis.CANLI_CEVAP ??= []).push((url) => {
		const u = new URL(url), p = u.searchParams;
		if (u.host === 'namazvakitleri.diyanet.gov.tr') return /\/tr-TR\/\d+$/.test(u.pathname) ? sayfa(u.pathname.split('/').pop()) : undefined;
		if (u.host !== 'ezanvakti.imsakiyem.com') return undefined;
		if (u.pathname.endsWith('/locations/districts')) { const il = p.get('stateId'), ul = p.get('countryId'); return { success: true, data: ul === '2' ? [yer('99001', 'Denemekent', 'Ornekil', il, ul), yer('100991', 'Uzak Kasaba', 'Ornekil', il, ul), yer('99002', 'Deneme Kasabasi (Yukari ve Asagi Mahalle)', 'Ornekil', il, ul)] : [yer('99101', 'Musterstadt', 'Musterland', il, ul), yer('99102', 'Beispielheim', 'Musterland', il, ul, { coordinates: { lat: 1, lon: 1, confidence: 'low' } })] }; }
		if (/\/countries\/\d+\/states$/.test(u.pathname)) return { success: true, data: [{ id: '9901', name: 'Musterland' }, { id: '9902', name: 'Neuland' }] };
		if (u.pathname.endsWith('/locations/search')) return { success: true, data: /^(deneme|musterst)/i.test(p.get('q')) ? [yer('99001', 'Denemekent', 'Ornekil', '999', '2'), yer('99101', 'Musterstadt', 'Musterland', '9901', '13'), yer('100991', 'Uzak Kasaba', 'Ornekil', '999', '2')] : [] };
		if (u.pathname.endsWith('/times')) { const id = p.get('district'), b = Date.parse((p.get('from') ?? p.get('date')) + 'T00:00:00Z'), s = p.get('to') ? Date.parse(p.get('to') + 'T00:00:00Z') : b; return { success: true, data: { location: { district_id: id }, source: +id >= 1e5 ? { type: 'copied_from_center', center_district_id: '99001' } : { type: 'diyanet' }, times: gunler(b, (s - b) / G + 1).map((t) => Object.fromEntries([['date', kod(t)], ...['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi'].map((k, i) => [k, vakit(t)[i]])])) } }; }
		return undefined;
	});
})();
