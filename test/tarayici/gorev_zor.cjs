/* Görevlerin zor hâlleri: aynı iş bir kez ama hiçbir iş kaybolmadan, çift dokunma, geri alma, Tasks'ın beklenmedik yanıtları, geceye sarkan etkinlik, uzun geciken listesi, alışkanlık başlığı.
 * Kasa ve eklenti taklitleri gorev.cjs'tedir. */
const { kur } = require('./gorev.cjs'), GOREV = (f) => `---\ntags: [task]\n${f}\n---\n`;
require('./ortak.cjs')(async ({ ac: ac0, iyi }) => {
	const ac = async ({ zaman = '2027-01-05T09:20:00+03:00', ...a } = {}) => { const p = await kur(await ac0({ zaman }), a); await p.git('plan'); return p; };
	/* iki dokunuş birinci yazma bitmeden */
	const cift = async (p, m) => { await p.evaluate((m) => { const e = [...document.querySelectorAll('.ci .rw')].find((x) => x.textContent.includes(m)), b = e.dataset.done ? e : e.querySelector('[data-done]'); b.click(); b.click(); }, m); await p.ilerlet(900); };
	const tasks = (p, f) => p.evaluate((f) => { O.app.plugins.plugins['obsidian-tasks-plugin'].apiV1.executeToggleTaskDoneCommand = (0, eval)(`(${f})`); }, String(f));

	/* aynı iş bir kez; yazısı başka olan, bitmiş nota bağlı olan, etkinliğe yazılan kaybolmaz */
	let p = await ac({ fc: 1, tn: {}, kasa: {
		'Etkinlik/Dünkü toplantı.md': '---\ntitle: Dünkü toplantı\ndate: 2027-01-04\nallDay: false\nstartTime: 14:00\nendTime: 15:00\n---\n- [ ] Teklifi gönder 📅 2027-01-04\n',
		'T/Proje.md': GOREV('status: done\ndue: 2027-01-05') + '- [ ] Faturayı kes 📅 2027-01-05\n- [ ] Proje 📅 2027-01-05\n',
		'T/Sunum.md': GOREV('title: Sunumu bitir\nstatus: open\ndue: 2027-01-05') + '- [ ] sunumu bitir 📅 2027-01-05\n',
		'T/Dosya.md': GOREV('status: open\ndue: 2027-01-03') + '- [ ] Dosya 📅 2027-01-03\n',
		'İş/Rapor.md': GOREV('status: open\ndue: 2027-01-05'), 'Ev/Rapor.md': 'başka not\n',
		'b.md': '- [ ] [[Dünkü toplantı]] 📅 2027-01-04\n- [ ] [[Proje|Proje için malzeme al]] 📅 2027-01-05\n- [ ] [[Ev/Rapor]] 📅 2027-01-05\n- [ ] [[T/Sunum]] 📅 2027-01-05\n- [ ] [[Sunum|Sunumu bitir]] 📅 2027-01-05 ⏳ 2027-01-06\n- [ ] [[Sunum#Giriş]] 📅 2027-01-05\n',
		'Günlük/2027-01-05.md': '- [ ] [[Sunum]] 📅 2027-01-05\n- [ ] Günün işi\n',
	} });
	iyi('aynı iş bir kez, başka iş kaybolmaz', await p.satir(), ['Günün işi|||', 'Proje için malzeme al|b||', 'Rapor|b||', 'Sunum|b||', 'Rapor|||', 'Faturayı kes|Proje||', 'Proje|Proje||', 'Sunumu bitir|||', 'Proje|||',
		'Dünkü toplantı|b|4 Oca|', 'Teklifi gönder|Dünkü toplantı|4 Oca|', 'Dosya||3 Oca|']);
	await p.gun('2027-01-06'); iyi('notun olmadığı günde bağlantı görünür', await p.satir(), ['Sunumu bitir|b||']); await p.gun('2027-01-04'); iyi('etkinlik gününde iş de görünür', await p.satir(), ['Dünkü toplantı||14:00–15:00|', 'Dünkü toplantı|b||', 'Teklifi gönder|Dünkü toplantı||']); await p.close();

	/* çift dokunma */
	p = await ac({ kasa: { 'a.md': '- [ ] Su iç 📅 2027-01-05\n- [ ] araya\n- [ ] Su iç 📅 2027-01-05\n' } });
	await cift(p, 'Su iç'); iyi('çift dokunma eş satırı işaretlemez', await p.not('a.md'), '- [x] Su iç 📅 2027-01-05\n- [ ] araya\n- [ ] Su iç 📅 2027-01-05\n'); iyi('uyarı da çıkmaz', await p.evaluate(() => BILDIRIM), []);
	await p.dokun('Su iç'); iyi('sonraki dokunuş çalışır', await p.not('a.md'), '- [x] Su iç 📅 2027-01-05\n- [ ] araya\n- [x] Su iç 📅 2027-01-05\n'); await p.close();
	p = await ac({ tasks: { ayar: {} }, kasa: { 'Günlük/2027-01-05.md': '## Plan\n- [ ] İlaç iç 🔁 every day\n' } });
	await tasks(p, (s) => (/\[x\]/.test(s) ? s.replace('[x]', '[ ]').replace(/ ✅ \S+/, '') : s + '\n' + s.replace('[ ]', '[x]') + ' ✅ 2027-01-05'));
	await cift(p, 'İlaç'); iyi('yinelenen görev bir kez biter', await p.not('Günlük/2027-01-05.md'), '## Plan\n- [ ] İlaç iç 🔁 every day\n- [x] İlaç iç 🔁 every day ✅ 2027-01-05\n'); await p.close();

	/* Tasks'ın yanıtı görevi bozuyorsa alınmaz, olağan işaret konur */
	const M = 'baş\n- [ ] Önemli iş 📅 2027-01-05\n\t- alt not\nson\n';
	p = await ac({ tasks: { ayar: {} }, kasa: { 'a.md': M } });
	for (const [ad, f] of [['boş', () => ''], ['belirsiz', () => undefined], ['üç satır', (s) => s + '\n' + s.replace('[ ]', '[x]') + '\n- [ ] başka'], ['başka yazı', () => '- [x] Başka iş']]) { await tasks(p, f); await p.evaluate((m) => YAZ('a.md', m), M); await p.ilerlet(600); await p.dokun('Önemli'); iyi(`Tasks yanıtı: ${ad}`, await p.not('a.md'), M.replace('- [ ] Önemli iş 📅 2027-01-05', '- [x] Önemli iş 📅 2027-01-05 ✅ 2027-01-05')); }
	await p.close();
	/* Tasks'ın tanımadığı satır: sekmeyle yazılmış kutu */
	p = await ac({ tasks: { ayar: {} }, kasa: { 'a.md': '-\t[ ] Kira öde 📅 2027-01-05\n' } });
	await tasks(p, (l) => { const m = /^([\s\t>]*)([-*+]|[0-9]+[.)]) +\[(.)\] *(.*)/u.exec(l); return m ? `${m[1]}${m[2]} [${m[3] === ' ' ? 'x' : ' '}] ${m[3] === ' ' ? m[4] + ' ✅ 2027-01-05' : m[4].replace(/ ✅ \S+/, '')}` : l.replace(/^([\s\t>]*)([-*+]|[0-9]+[.)])/, '$1$2 [ ]'); });
	await p.dokun('Kira'); const s1 = await p.not('a.md'); await p.dokun('Kira'); iyi('sekmeli satır bozulmaz', [s1, await p.not('a.md'), (await p.satir())[0]], ['-\t[x] Kira öde 📅 2027-01-05\n', '-\t[ ] Kira öde 📅 2027-01-05\n', 'Kira öde|a||']); await p.close();
	/* 🏁 delete taşıyan yinelenen: yalnız sonraki satır kalır */
	p = await ac({ tasks: { ayar: {} }, kasa: { 'a.md': '- [ ] Çöp 🔁 every day 🏁 delete 📅 2027-01-05\n' } }); await tasks(p, (s) => s.replace(/01-(\d\d)/, (_, g) => `01-${String(+g + 1).padStart(2, '0')}`));
	await p.dokun('Çöp'); iyi('yinelenip silinen görev işaretlenir', [await p.not('a.md'), await p.evaluate(() => [ACIK, BILDIRIM])], ['- [ ] Çöp 🔁 every day 🏁 delete 📅 2027-01-06\n', [[], []]]);
	await p.gun('2027-01-06'); await p.dokun('Çöp'); iyi('hemen ardından sonraki de işaretlenir', await p.not('a.md'), '- [ ] Çöp 🔁 every day 🏁 delete 📅 2027-01-07\n'); await p.close();

	/* geri alınca önceki işaret ve durum */
	const YARIM = '- [/] Yarım iş 📅 2027-01-05\n- [x] Biten ✅ 2027-01-02 📅 2027-01-05\n', N = GOREV('status: in-progress\ndue: 2027-01-05'), C = GOREV('status: cancelled\ndue: 2027-01-05');
	for (const t of [undefined, { ayar: {} }]) {
		p = await ac({ tasks: t, tn: { customStatuses: [{ value: 'open' }, { value: 'in-progress' }, { value: 'done', isCompleted: true }, { value: 'cancelled', isCompleted: true }] }, kasa: { 'a.md': YARIM, 'N.md': N, 'C.md': C } });
		if (t) await tasks(p, (s) => (/\[x\]/.test(s) ? s.replace('[x]', '[ ]').replace(/ ✅ \S+/, '') : s.replace(/\[.\]/, '[x]') + ' ✅ 2027-01-05'));
		await p.dokun('Yarım'); iyi('işaretlendi', (await p.not('a.md')).startsWith('- [x] Yarım')); await p.dokun('Yarım'); await p.dokun('Biten'); iyi('işareti kalktı', (await p.not('a.md')).includes('- [ ] Biten')); await p.dokun('Biten'); iyi('geri alınca satır bire bir', await p.not('a.md'), YARIM);
		for (const [ad, m] of [['N', N], ['C', C]]) { const son = async () => p.evaluate((ad) => { const e = [...document.querySelectorAll('.ci .isn')].find((x) => x.querySelector('span').textContent === ad); e.querySelector('[data-done]').click(); }, ad).then(() => p.ilerlet(700)); await son(); const ara = await p.not(`${ad}.md`); await son(); iyi(`görev notu ${ad} geri döner`, [ara !== m, await p.not(`${ad}.md`)], [true, m]); }
		await p.close();
	}
	/* işareti kaldırıp çok sonra yeniden koymak yeni bir bitiştir */
	p = await ac({ tasks: { api: false, ayar: {} }, kasa: { 'a.md': '- [x] Biten 📅 2027-01-05 ✅ 2027-01-02\n' } }); await p.dokun('Biten'); await p.ilerlet(90000); await p.dokun('Biten'); iyi('sonradan bitirilen bugün biter', await p.not('a.md'), '- [x] Biten 📅 2027-01-05 ✅ 2027-01-05\n'); await p.close();

	/* geceye sarkan etkinlik bütün gün karttadır; sabah biten değildir */
	p = await ac({ fc: 1, kasa: { 'Etkinlik/Parti.md': '---\ntitle: Parti\ndate: 2027-01-05\nstartTime: 21:00\nendTime: 01:00\n---\n', 'Etkinlik/Nöbet.md': '---\ntitle: Nöbet\ntype: recurring\ndaysOfWeek: [T]\nstartTime: 22:00\nendTime: 06:00\n---\n', 'Etkinlik/Koşu.md': '---\ntitle: Koşu\ndate: 2027-01-05\nstartTime: 07:00\nendTime: 08:00\n---\n', 'Etkinlik/Yol.md': '---\ntitle: Yol\ndate: 2027-01-04\nendDate: 2027-01-05\nstartTime: 23:00\nendTime: 05:00\n---\n' } });
	await p.evaluate(async () => { const y = O.app.workspace.yaprak.view; await y.onClose(); await y.onOpen(); }); await p.ilerlet(700); const k = await p.yazi('[data-k=is]'); iyi('ana kartta gece etkinliği', ['Parti', 'Nöbet', 'Koşu', 'Yol'].map((x) => k.includes(x)), [true, true, false, false]); await p.close();

	/* uzun geciken listesi elli elli açılır, plandan çıkınca kısalır */
	p = await ac({ kasa: { 'a.md': Array.from({ length: 130 }, (_, i) => `- [ ] eski ${i} 📅 2026-12-0${1 + (i % 9)}`).join('\n') + '\n' } }); const say = async () => [await p.var_('.ci .isn-b~.isn'), await p.yazi('.isn-h')], uz = [await say()];
	for (let i = 0; i < 4; i++) { await p.bas('[data-gch]'); uz.push(await say()); } iyi('geciken elli elli', uz, [[5, 'Daha fazla göster'], [50, 'Daha fazla göster'], [100, 'Hepsini göster'], [130, 'Kısalt'], [5, 'Daha fazla göster']]);
	await p.bas('[data-gch]'); await p.git('arac'); await p.git('plan'); iyi('plandan çıkınca kısalır', (await say())[0], 5); await p.close();

	/* alışkanlık başlığındaki tarihli görev hangi notta olursa olsun aynı; tarihsizi yalnız alışkanlıktır */
	const A = { 'Günlük/2027-01-05.md': '## Alışkanlık\n- [ ] Vitamin 📅 2027-01-07\n- [ ] Spor\n- [x] Su ✅ 2027-01-05\n## Plan\n- [ ] a\n', 'Günlük/2026-11-05.md': '## Alışkanlık\n- [ ] Eski vitamin 📅 2027-01-07\n' };
	p = await ac({ kasa: A }); iyi('alışkanlık işe karışmaz', await p.satir(), ['a|||']); await p.gun('2027-01-07'); iyi('tarihli olan gününde', await p.satir(), ['Vitamin|2027-01-05||', 'Eski vitamin|2026-11-05||']);
	await p.evaluate(() => { E.ayar.gorevKasa = false; return E.dizin.yenile(); }); await p.gun('2027-01-05'); iyi('kasa kapalıyken de karışmaz', await p.satir(), ['a|||']); await p.close();
}, 110000);
