/* Kasadaki tarihli görevler: plan, ay, geciken, ana kart, işaretleme (Tasks varken ve yokken), TaskNotes, Full Calendar, Kanban, atlanan notlar, tek dosyanın güncellenmesi, ayarlar.
 * Önbellek taklidi burada kurulur: gerçek Obsidian gibi onay kutularının satırını ve özellikleri verir, not değişince 'changed' gönderir. */
const KASA = {
	'Günlük/2027-01-05.md': '## Plan\n- [ ] 18:00 Annemi ara\n- [ ] Kargoyu teslim et\n- [x] Çiçekleri sula\n- [ ] Kitabı geri ver 📅 2027-01-07\n- [/] Dolabı topla\n',
	'Günlük/2026-12-30.md': '## Plan\n- [ ] Pasaport fotoğrafı ⏳ 2027-01-04\n- [ ] tarihsiz eski iş\n',
	'Projeler/Site yenileme.md': '---\ndurum: "- [ ] özellik 📅 2027-01-05"\n---\n# Site\n- [ ] Ana sayfa metnini bitir 📅 2027-01-05 ⏫\n- [ ] 14:00 - 15:30 [[Ekip/Tasarım|Tasarım]] görüşmesi ⏳ 2027-01-05\n- [ ] Teklifi gönder #iş ⏳ 2027-01-05 📅 2027-02-03 ^t1\n- [x] Alan adını yenile 📅 2027-01-05 ✅ 2027-01-04\n- [-] Eski tema 📅 2027-01-05\n- [ ] Tarihsiz iş\n```\n- [ ] kod 📅 2027-01-05\n```\n- [ ] Logo dosyalarını iste 📅 2026-12-28\n',
	'Ev/Faturalar.md': '- [ ] Kirayı öde 🔁 every month 📅 2027-02-03 🔺\n- [ ] Su faturası [due:: 2027-01-03]\n- [ ] Aidat (@2027-01-06 09:00 🔁every month)\n',
	'Pano.md': '---\nkanban-plugin: board\n---\n\n## Yapılacak\n\n- [ ] Afişi bastır @{2027-01-06} @@{11:15}\n\n## Bitti\n\n- [x] Salonu ayarla @{2027-01-05}\n\n***\n\n## Archive\n\n- [ ] Arşivdeki kart @{2027-01-05}\n\n%% kanban:settings\n```\n{"kanban-plugin":"board"}\n```\n%%',
	'Şablonlar/Günlük.md': '- [ ] şablon işi 📅 2027-01-05\n', 'Çizim.excalidraw.md': '- [ ] çizim 📅 2027-01-05\n', 'Eski/Arşiv.md': '- [ ] Eski klasördeki iş 📅 2027-01-05\n',
};
const NOTLAR = {
	'TaskNotes/Tasks/Sunum hazırla.md': '---\ntags: [task]\ntitle: Sunumu hazırla\nstatus: open\npriority: high\ndue: 2027-01-05\nrenk: mavi\n---\n- [ ] Grafikleri çiz 📅 2027-01-05\n- [ ] Provasını yap 📅 2027-01-08\n',
	'TaskNotes/Tasks/Bitki.md': '---\ntags: [task]\ntitle: Bitkilere bak\nstatus: open\nrecurrence: FREQ=WEEKLY\nscheduled: 2027-01-05T08:00\ndue: 2027-01-09\n---\n',
	'TaskNotes/Tasks/Arşiv.md': '---\ntags: [task, archived]\nstatus: open\ndue: 2027-01-05\n---\n',
	'Etkinlik/2027-01-05 Diş hekimi.md': '---\ntitle: Diş hekimi\nallDay: false\ndate: 2027-01-05\nstartTime: 16:00\nendTime: 16:45\n---\n',
	'Etkinlik/Yüzme.md': '---\ntitle: Yüzme\ntype: recurring\nallDay: false\ndaysOfWeek: [T, R]\nstartTime: 07:00\nendTime: 08:00\n---\n',
	'Blog/Yazı.md': '---\ntitle: Blog yazısı\ndate: 2027-01-05\n---\n',
	'Ev/Bağ.md': '- [ ] [[Sunum hazırla]] 📅 2027-01-05\n',
};
const kur = async (p, a = {}) => {
	await p.evaluate(async (a) => {
		const v = O.app.vault, mc = O.app.metadataCache;
		O.app.internalPlugins.getPluginById = (id) => ({ 'daily-notes': { instance: { options: { folder: 'Günlük', format: 'YYYY-MM-DD', template: 'Şablonlar/Günlük' } } }, templates: { instance: { options: { folder: 'Şablonlar' } } } })[id] ?? null;
		const deger = (s) => { s = s.trim(); const m = /^\[(.*)\]$/.exec(s); return m ? m[1].split(',').map((x) => x.trim()).filter(Boolean) : s === 'true' ? true : s === 'false' ? false : /^\d+$/.test(s) ? +s : s.replace(/^"(.*)"$/, '$1'); };
		const ob = new Map(), coz = (m) => {
			const l = m.split('\n'), c = { listItems: [] }; let i = 0, cit = false;
			if (l[0] === '---') { const s = l.indexOf('---', 1); c.frontmatter = Object.fromEntries(l.slice(1, s).map((x) => [x.slice(0, x.indexOf(':')), deger(x.slice(x.indexOf(':') + 1))])); i = s + 1; }
			for (; i < l.length; i++) { if (/^```/.test(l[i])) cit = !cit; const q = cit ? null : /^[\s>]*(?:[-*+]|\d+[.)])\s+(?:\[(.)\])?/u.exec(l[i]); if (q) c.listItems.push({ task: q[1], position: { start: { line: i } } }); }
			return c;
		};
		mc.getFileCache = (f) => { const m = v.d.get(f.path); if (m === undefined) return null; const o = ob.get(f.path); if (o?.m === m) return o.c; const c = coz(m); ob.set(f.path, { m, c }); return c; };
		mc.getFirstLinkpathDest = (l) => { const y = l.replace(/\.md$/, '') + '.md', h = v.getMarkdownFiles(); return v.getFileByPath(y) ?? h.find((f) => f.path.endsWith('/' + y)) ?? null; };
		if (!globalThis.DEG) { globalThis.DEG = 1; v.on('modify', (f) => setTimeout(() => mc.trigger('changed', f, v.d.get(f.path), mc.getFileCache(f)), 30)); }
		O.app.fileManager.processFrontMatter = (f, is) => v.process(f, (s) => { const m = /^---\n([\s\S]*?)\n---\n?/.exec(s), o = { ...(mc.getFileCache(f).frontmatter ?? {}) }; is(o); return `---\n${Object.entries(o).map(([k, x]) => `${k}: ${Array.isArray(x) ? `[${x.join(', ')}]` : x}`).join('\n')}\n---\n` + (m ? s.slice(m[0].length) : s); });
		v.delete ??= async (f) => { v.m.delete(f.path); v.d.delete(f.path); f.parent.children = f.parent.children.filter((x) => x !== f); v.trigger('delete', f); };
		v.rename ??= async (f, y) => { const e = f.path; v.d.set(y, v.d.get(e)); v.d.delete(e); v.m.delete(e); f.path = y; v.m.set(y, f); v.trigger('rename', f, e); };
		globalThis.YAZ = async (y, m) => { const f = v.getFileByPath(y); if (f) return v.process(f, () => m); let k = ''; for (const q of y.split('/').slice(0, -1)) { k += (k ? '/' : '') + q; if (!v.getAbstractFileByPath(k)) await v.createFolder(k); } const n = await v.create(y, m); setTimeout(() => mc.trigger('changed', n, m, mc.getFileCache(n)), 30); return n; };
		for (const [y, m] of Object.entries(a.kasa)) await YAZ(y, m);
		/* en yeni not hep budur: ekran son notu özetlemek için her yenilemede okur, sayımlara karışmasın */
		(await YAZ('Son.md', 'x')).stat.mtime = Date.now() + 864e5;
	}, { kasa: KASA, ...a });
	/* yazılan notların 'changed' olayları eski eklentide kalsın, yenisi kasayı kendisi tarasın */
	await p.ilerlet(300);
	await p.evaluate(async (a) => {
		const v = O.app.vault;
		O.app.plugins.plugins = {};
		/* Tasks'ın belgelenen işlevi gibi: yinelenende yeni satır üstte, biten altta */
		if (a.tasks) O.app.plugins.plugins['obsidian-tasks-plugin'] = { loadData: async () => a.tasks.ayar ?? null, ...(a.tasks.api === false ? {} : { apiV1: { executeToggleTaskDoneCommand(s, y) { (globalThis.TASKS ??= []).push([s, y]); const sz = a.tasks.ayar?.globalFilter; if (/\[x\]/.test(s)) return s.replace('[x]', '[ ]').replace(/ ✅ \S+/, ''); const b = s.replace(/\[.\]/, '[x]') + (sz && !s.includes(sz) ? '' : ' ✅ 2027-01-05'); return /🏁 delete/.test(s) ? '' : /🔁 every month/.test(s) ? s.replace('2027-02-03', '2027-03-03') + '\n' + b : b; } } }) };
		if (a.tn) O.app.plugins.plugins.tasknotes = { settings: a.tn };
		if (a.pn) O.app.plugins.plugins['periodic-notes'] = { settings: { daily: { enabled: true, ...a.pn } } };
		if (a.fc) O.app.plugins.plugins['obsidian-full-calendar'] = { settings: { calendarSources: [{ type: 'local', directory: 'Etkinlik' }, { type: 'ical', url: 'x' }] } };
		if (a.kanban) O.app.plugins.plugins['obsidian-kanban'] = { settings: a.kanban };
		/* biçimi değişmiş eklentiler: her uç hata verir ya da başka türdedir */
		if (a.bozuk) { const at = () => { throw Error('değişti'); }; O.app.plugins.plugins = { 'obsidian-tasks-plugin': { loadData: async () => at(), get apiV1() { return at(); } }, tasknotes: { get settings() { return at(); } }, 'obsidian-kanban': { settings: 5, loadData: async () => 'x' }, 'obsidian-full-calendar': { settings: { calendarSources: { a: 1 } } }, 'templater-obsidian': null }; }
		O.app.workspace.acilan.length = 0; const gl = O.app.workspace.getLeaf; globalThis.ACIK = []; O.app.workspace.getLeaf = (t) => { const y = gl(t); y.openFile = async (f, o) => { ACIK.push([f.path, o?.eState?.line ?? null]); }; return y; };
		await O.app.workspace.yaprak?.view.onClose(); O.app.workspace.yaprak = null; E.onunload();
		if (!globalThis.OKU) { globalThis.OKU = []; const c = v.cachedRead.bind(v); v.cachedRead = (f) => { OKU.push(f.path); return c(f); }; } OKU.length = 0; globalThis.BILDIRIM = [];
		globalThis.VERI = { surum: 2, dil: a.dil ?? 'tr', hareketli: false, araclar: ['liste'], yerlesim: [['is', 'w'], ['liste', 's']], ulkeler: ['TR'], uluslararasi: false, veri: {}, ...a.ayar };
		const e = new P(); globalThis.E = e; await e.onload(); await e.ac(); globalThis.ILK = [...OKU];
	}, { kasa: KASA, ...a });
	await p.ilerlet(1500);
	Object.assign(p, {
		not: (y) => p.evaluate((y) => O.app.vault.d.get(y), y),
		/* planın satırları: metin | alt satır | sağdaki saat */
		satir: (q = '.rw[data-done],.isn') => p.evaluate((q) => [...document.querySelectorAll(`.ci ${q}`)].map((e) => { const s = e.querySelector('span'), k = s.querySelector('small'), u = s.querySelector('em'); return [[...s.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(''), k?.textContent ?? '', [...e.querySelector('b').childNodes].map((n) => n.textContent).join('–'), u?.textContent ?? ''].join('|'); }), q),
		dokun: async (metin, ne = 'done') => { await p.evaluate(([m, ne]) => { const e = [...document.querySelectorAll('.ci .rw')].find((x) => x.textContent.includes(m)); if (!e) throw Error('satır yok: ' + m); (e.dataset[ne] ? e : e.querySelector(`[data-${ne}]`)).click(); }, [metin, ne]); await p.ilerlet(700); },
		gun: async (g) => { if (!(await p.var_(`.ci [data-day="${g}"]`))) { if (!(await p.var_('.ayg'))) await p.bas('[data-ayac]'); for (let i = 0; i < 14 && !(await p.var_(`.ci [data-day="${g}"]`)); i++) await p.bas(`[data-aya="${await p.evaluate((g) => (document.querySelector('.ayg [data-day]').dataset.day < g ? 1 : -1), g)}"]`); } await p.ilerlet(300); await p.bas(`.ci [data-day="${g}"]`); },
	});
	return p;
};
module.exports = { KASA, NOTLAR, kur };
if (require.main === module) require('./ortak.cjs')(async ({ ac: ac0, iyi }) => {
	const zaman = '2027-01-05T09:20:00+03:00', ac = async ({ en, boy, dil, ...a } = {}) => kur(await ac0({ zaman, en, boy, dil }), { dil, ...a });

	/* hiçbir eklenti yokken */
	let p = await ac(); await p.git('plan');
	iyi('bugün: sıra, not adı, saat aralığı, öncelik', await p.satir(), ['Tasarım görüşmesi|Site yenileme|14:00–15:30|', 'Annemi ara||18:00|', 'Ana sayfa metnini bitir|Site yenileme||!', 'Kargoyu teslim et|||', 'Dolabı topla|||', 'Eski klasördeki iş|Arşiv||', 'Teklifi gönder #iş|Site yenileme||', 'Çiçekleri sula|||', 'Salonu ayarla|Pano||', 'Alan adını yenile|Site yenileme||',
		'Pasaport fotoğrafı|2026-12-30|4 Oca|', 'Su faturası|Faturalar|3 Oca|', 'Logo dosyalarını iste|Site yenileme|28 Ara|']);
	iyi('açılış yalnız günlük notu ve son notu okur', await p.evaluate(() => ILK), ['Günlük/2027-01-05.md', 'Son.md']);
	iyi('her not bir kez okunur', await p.evaluate(() => { const l = OKU.filter((y) => y !== 'Günlük/2027-01-05.md' && y !== 'Son.md'); return [l.length - new Set(l).size, l.length]; }), [0, 5]);
	iyi('gerekmeyen not okunmaz', await p.evaluate(() => OKU.filter((y) => /Şablonlar|excalidraw/.test(y))), []);
	iyi('hafta şeridinde nokta', await p.evaluate(() => [...document.querySelectorAll('.wk button')].filter((b) => b.querySelector('.g')).map((b) => b.dataset.day.slice(8))), ['05', '06', '07']);
	await p.gun('2027-01-06'); iyi('yarın: Kanban ve Reminder saati', await p.satir(), ['Aidat|Faturalar|09:00|', 'Afişi bastır|Pano|11:15|']);
	await p.gun('2027-01-07'); iyi('günlük nottaki tarihli görev kendi gününde', await p.satir(), ['Kitabı geri ver|2027-01-05||']);
	await p.gun('2027-02-03'); iyi('3 Şubat: başka aydaki gün, son gün yazısı', await p.satir(), ['Kirayı öde|Faturalar||!!', 'Teklifi gönder #iş|Site yenileme, son gün||']);
	iyi('ay noktaları', await p.evaluate(() => [...document.querySelectorAll('.ayg button')].filter((b) => b.querySelector('.g')).map((b) => b.dataset.day.slice(8))), ['03']);
	/* aç, işaretle */
	await p.dokun('Teklifi gönder', 'isac'); iyi('yazıya dokununca not o satırda açılır', await p.evaluate(() => ACIK), [['Projeler/Site yenileme.md', 6]]);
	await p.evaluate(() => E.ac('plan')); await p.gun('2027-02-03'); const once = await p.not('Projeler/Site yenileme.md');
	await p.dokun('Teklifi gönder'); iyi('yalnız o satır değişti, tarih eklenmedi', await p.not('Projeler/Site yenileme.md'), once.replace('- [ ] Teklifi', '- [x] Teklifi')); iyi('bitti diye görünür', [await p.evaluate(() => document.querySelector('.ci .isn.ok').textContent.includes('Teklifi')), await p.evaluate(() => document.querySelector('.ts')?.textContent)], [true, 'Bitti: Teklifi gönder #iş']);
	await p.dokun('Teklifi gönder'); iyi('geri alma bire bir', await p.not('Projeler/Site yenileme.md'), once);
	const fat = await p.not('Ev/Faturalar.md'); await p.dokun('Kirayı öde'); iyi('Tasks yokken yinelenen yazılmaz, not açılır, nedeni söylenir', [await p.not('Ev/Faturalar.md') === fat, await p.evaluate(() => ACIK.at(-1)), await p.evaluate(() => BILDIRIM)], [true, ['Ev/Faturalar.md', 0], ['Yinelenen görev. Sonraki tarihi yazılsın diye notunda işaretle.']]);
	/* geciken: kapanır, seçim kalır, kısaltılır */
	await p.gun('2027-01-05'); iyi('geciken başlığı', await p.yazi('.isn-b'), 'Geciken 3'); await p.bas('[data-gck]'); iyi('geciken kapandı', [await p.var_('.ci .isn-b~.isn'), (await p.ayar()).veri.gck], [0, 1]); await p.bas('[data-gck]');
	await p.evaluate(() => YAZ('Çok.md', Array.from({ length: 9 }, (_, i) => `- [ ] eski ${i} 📅 2026-12-1${i}`).join('\n'))); await p.ilerlet(900); iyi('en yenisi önde, beş tane', [await p.var_('.ci .isn-b~.isn'), (await p.satir('.isn-b~.isn'))[3], await p.yazi('.isn-h')], [5, 'eski 8|Çok|18 Ara|', 'Hepsini göster']); await p.bas('[data-gch]'); iyi('hepsi', await p.var_('.ci .isn-b~.isn'), 12); await p.bas('[data-gch]');
	await p.dokun('eski 8'); iyi('geciken işaretlenince listeden çıkar', [(await p.not('Çok.md')).includes('- [x] eski 8'), await p.yazi('.isn-b')], [true, 'Geciken 11']);
	/* tek dosya: silme, ad değiştirme, satırın kayması */
	await p.evaluate(() => { OKU.length = 0; return O.app.vault.rename(O.app.vault.getFileByPath('Çok.md'), 'Ev/Yeni ad.md'); }); await p.ilerlet(900); iyi('adı değişti, yeniden okunmadı', [(await p.satir('.isn-b~.isn'))[3], await p.evaluate(() => OKU.includes('Ev/Yeni ad.md'))], ['eski 7|Yeni ad|17 Ara|', false]);
	await p.evaluate(() => O.app.vault.delete(O.app.vault.getFileByPath('Ev/Yeni ad.md'))); await p.ilerlet(900); iyi('silinen notun işleri gider', await p.yazi('.isn-b'), 'Geciken 3');
	await p.evaluate(() => { const v = O.app.vault, y = 'Projeler/Site yenileme.md'; v.d.set(y, 'kaydı\nkaydı\n' + v.d.get(y)); }); await p.dokun('Ana sayfa metnini'); iyi('kayan satır metniyle bulunur', (await p.not('Projeler/Site yenileme.md')).includes('- [x] Ana sayfa metnini bitir 📅 2027-01-05 ⏫\n- [ ] 14:00'), true);
	await p.evaluate(() => { const v = O.app.vault, y = 'Projeler/Site yenileme.md', m = v.d.get(y); v.d.set(y, m.replace('Logo dosyalarını', 'Logoları')); BILDIRIM.length = 0; }); const deg = await p.not('Projeler/Site yenileme.md'); await p.dokun('Logo dosyalarını'); iyi('değişmiş satıra yazılmaz, söylenir', [await p.not('Projeler/Site yenileme.md') === deg, await p.evaluate(() => BILDIRIM.length)], [true, 1]);
	/* gün içinde eklenen görev o günün notuna yazılır */
	await p.gun('2027-01-08'); await p.bas('[data-m=ekle][data-gun]'); await p.yaz('#qe', 'diş ipi al'); await p.gonder('.ci form'); await p.ilerlet(500); iyi('hızlı ekle o günün notuna', (await p.not('Günlük/2027-01-08.md')).includes('- [ ] Diş ipi al'), true);
	/* ayarlar */
	await p.evaluate(() => { SEKME.display(); const e = SEKME.containerEl.querySelector('[data-ad="Atlanacak klasörler"] input'); e.value = 'Eski, Ev'; e.oninput(); }); await p.ilerlet(2500); await p.git('plan'); let y = await p.yazi(); iyi('atlanan klasörler', [y.includes('Eski klasördeki iş'), y.includes('Su faturası'), (await p.ayar()).gorevAtla], [false, false, 'Eski, Ev']);
	await p.evaluate(() => { E.ayar.gorevGec = false; return E.dizin.yenile(); }); await p.ilerlet(600); iyi('geciken kapalı', await p.var_('.isn-b'), 0);
	await p.evaluate(() => { E.ayar.gorevKasa = false; return E.dizin.yenile(); }); await p.gun('2027-01-05'); iyi('kasa kapalı: yalnız günün notu, tarihli satır notun gününde', await p.satir(), ['Annemi ara||18:00|', 'Kargoyu teslim et|||', 'Kitabı geri ver|||', 'Dolabı topla|||', 'Çiçekleri sula|||']); await p.close();

	/* Tasks açık: süzgeç, kendi durumları, işlevi */
	p = await ac({ tasks: { ayar: { globalFilter: '#görev', setDoneDate: true, statusSettings: { coreStatuses: [{ symbol: ' ', type: 'TODO' }, { symbol: 'x', type: 'DONE' }], customStatuses: [{ symbol: '/', type: 'IN_PROGRESS' }, { symbol: '!', type: 'DONE' }, { symbol: '~', type: 'CANCELLED' }, { symbol: 'B', type: 'NON_TASK' }] } } }, kasa: { 'Günlük/2027-01-05.md': '- [ ] Günlükteki 📅 2027-01-05\n', 'Günlük/2026-12-20.md': '- [ ] Eski günlükteki 📅 2027-01-05\n', 'Günlük/Dizin.md': '- [ ] Günlük olmayan 📅 2027-01-05\n', 'a.md': '- [ ] Süzgeçsiz 📅 2027-01-05\n- [ ] #görev Süzgeçli 📅 2027-01-05\n- [!] #görev Ünlem 📅 2027-01-05\n- [~] #görev Dalga 📅 2027-01-05\n- [B] #görev Bilgi 📅 2027-01-05\n- [>] #görev Ok 📅 2027-01-05\n- [ ] #görev Kira 🔁 every month 📅 2027-02-03\n- [ ] #görev Sil 🏁 delete 📅 2027-01-05\n- [ ] #görev Uyumsuz 🔁 every day 📅 2027-01-06\n' } });
	await p.git('plan'); iyi('süzgeç günlük notlarda aranmaz; durumlar', await p.satir(), ['Günlükteki|||', 'Süzgeçli|a||', 'Ok|a||', 'Sil|a||', 'Eski günlükteki|2026-12-20||', 'Ünlem|a||']);
	await p.dokun('Süzgeçli'); iyi('Tasks işlevi çağrılır', [(await p.not('a.md')).split('\n')[1], await p.evaluate(() => TASKS[0])], ['- [x] #görev Süzgeçli 📅 2027-01-05 ✅ 2027-01-05', ['- [ ] #görev Süzgeçli 📅 2027-01-05', 'a.md']]);
	await p.dokun('Sil'); iyi('silinen görev', (await p.not('a.md')).includes('Sil 🏁'), false);
	await p.gun('2027-02-03'); await p.dokun('Kira'); iyi('yinelenen iki satır olur', (await p.not('a.md')).split('\n').slice(6, 8), ['- [ ] #görev Kira 🔁 every month 📅 2027-03-03', '- [x] #görev Kira 🔁 every month 📅 2027-02-03 ✅ 2027-01-05']); await p.gun('2027-03-03'); iyi('sonraki ayda görünür', await p.satir(), ['Kira|a||']);
	await p.gun('2027-01-06'); const u = await p.not('a.md'); await p.dokun('Uyumsuz'); iyi('sonraki tarih yazılmayacaksa dokunulmaz', [await p.not('a.md') === u, await p.evaluate(() => ACIK.at(-1)[0])], [true, 'a.md']); await p.close();
	/* eski Tasks: işlevi yok, bitiş günü bizden */
	p = await ac({ tasks: { api: false, ayar: { taskFormat: 'dataview' } }, kasa: { 'a.md': '- [ ] Bir [due:: 2027-01-05]\n' } }); await p.git('plan'); await p.dokun('Bir'); iyi('bitiş günü eklenir', await p.not('a.md'), '- [x] Bir [due:: 2027-01-05] [completion:: 2027-01-05]\n'); await p.dokun('Bir'); iyi('geri alınınca silinir', await p.not('a.md'), '- [ ] Bir [due:: 2027-01-05]\n'); await p.close();

	p = await ac({ bozuk: 1, kasa: { 'a.md': '- [ ] Bir 📅 2027-01-05\n- [ ] İki 🔁 every day 📅 2027-01-05\n' } }); await p.git('plan'); await p.dokun('Bir'); const bz = await p.not('a.md'); await p.dokun('İki'); iyi('bozuk eklentiler: düz işaret, yinelenen yazılmaz', [bz.startsWith('- [x] Bir 📅 2027-01-05'), await p.not('a.md') === bz, await p.evaluate(() => ACIK.length)], [true, true, 1]);
	await p.evaluate(() => { E.ayar.gorevAtla = 'Notlar'; return YAZ('Notlar/b.md', '- [ ] Atlanan 📅 2027-01-05').then(() => E.dizin.yenile()); }); await p.ilerlet(1500); iyi('bozuk eklenti varken de ayar işler', (await p.satir()).some((x) => x.includes('Atlanan')), false); await p.close();

	/* görev notları ve takvim */
	p = await ac({ kasa: NOTLAR, tn: {}, fc: 1, kanban: { 'date-format': 'DD.MM.YYYY' } }); await p.git('plan');
	iyi('TaskNotes ve Full Calendar', await p.satir(), ['Yüzme||07:00–08:00|', 'Bitkilere bak||08:00|', 'Diş hekimi||16:00–16:45|', 'Sunumu hazırla|||!', 'Grafikleri çiz|Sunum hazırla||']);
	iyi('etkinliğin kutusu yok', await p.evaluate(() => [...document.querySelectorAll('.ci .isn')].map((e) => !!e.querySelector('[data-done]'))), [false, true, false, true, true]);
	iyi('görev notu açılmadan okunur', await p.evaluate(() => OKU.filter((y) => /Etkinlik|Blog|Bitki/.test(y))), []);
	await p.dokun('Sunumu hazırla'); iyi('durum ve gün özelliklere yazılır', await p.not('TaskNotes/Tasks/Sunum hazırla.md'), NOTLAR['TaskNotes/Tasks/Sunum hazırla.md'].replace('status: open', 'status: done').replace('renk: mavi', 'renk: mavi\ncompletedDate: 2027-01-05')); iyi('bitti görünür', await p.var_('.ci .isn.ok'), 1);
	await p.dokun('Sunumu hazırla'); iyi('geri alma', await p.not('TaskNotes/Tasks/Sunum hazırla.md'), NOTLAR['TaskNotes/Tasks/Sunum hazırla.md']);
	await p.dokun('Bitkilere bak'); iyi('yinelenen görev notu açılır', [await p.evaluate(() => ACIK.at(-1)), (await p.not('TaskNotes/Tasks/Bitki.md')).includes('status: open')], [['TaskNotes/Tasks/Bitki.md', null], true]);
	await p.evaluate(() => E.ac('plan')); await p.gun('2027-01-08'); iyi('notun başka güne yazılmış satırı', await p.satir(), ['Provasını yap|Sunum hazırla||']); await p.gun('2027-01-07'); iyi('yinelenen etkinlik', await p.satir(), ['Yüzme||07:00–08:00|']);
	/* panonun biçimi */
	await p.evaluate(() => YAZ('Pano2.md', '---\nkanban-plugin: board\n---\n- [ ] Kart bir %{07.01.2027}\n- [ ] Kart iki @{2027-01-07}\n\n%% kanban:settings\n```\n{"date-trigger":"%"}\n```\n%%')); await p.ilerlet(900); iyi('panonun kendi tetiği ve biçimi', (await p.satir()).slice(1), ['Kart bir|Pano2||', 'Kart iki|Pano2||']);
	await p.evaluate(async () => { const y = O.app.workspace.yaprak.view; await y.onClose(); await y.onOpen(); }); await p.ilerlet(700); y = await p.yazi('[data-k=is]'); iyi('ana kart: saati geçen etkinlik yok, geçmeyen var', [y.includes('Yüzme'), y.includes('Bitkilere bak'), y.includes('Diş hekimi')], [false, true, true]); await p.close();

	/* Obsidian notu henüz çözmemişken bakılırsa sonra yeniden bakılır */
	p = await ac({ kasa: { 'a.md': '- [ ] Erken 📅 2027-01-05\n' } }); await p.evaluate(async () => { const mc = O.app.metadataCache, g = mc.getFileCache; globalThis.GEC = 1; mc.getFileCache = (f) => (GEC && f.path === 'geç.md' ? null : g(f)); O.app.vault.d.set('geç.md', ''); await O.app.vault.create('geç.md', '- [ ] Geç 📅 2027-01-05\n'); E.dizin.basla(0); }); await p.ilerlet(600); await p.git('plan'); const e1 = (await p.satir()).length; await p.evaluate(() => { globalThis.GEC = 0; O.app.metadataCache.trigger('resolved'); }); await p.ilerlet(600); iyi('geç çözülen not', [e1, (await p.satir()).length], [1, 2]); await p.close();

	/* günlük notlar Periodic Notes'tayken: alt klasörlü nottaki tarihsiz iş o günde, tarihlisi kendi gününde; işaret doğru dosyaya, çekirdek klasöre not açılmaz */
	p = await ac({ tasks: {}, pn: { folder: 'Defter', format: 'YYYY/MM/YYYY-MM-DD' }, kasa: { 'Defter/2027/01/2027-01-05.md': '- [ ] 10:00 Toplantı\n- [ ] Ödev 📅 2027-01-06\n', 'Defter/2026/12/2026-12-20.md': '- [ ] tarihsiz eski iş\n- [ ] Borcu öde 📅 2027-01-02\n', 'Pano.md': KASA['Pano.md'] } });
	await p.git('plan'); iyi('Periodic Notes ile plan', [await p.satir(), (await p.yazi()).includes('tarihsiz eski iş')], [['Toplantı||10:00|', 'Salonu ayarla|Pano||', 'Borcu öde|2026-12-20|2 Oca|'], false]);
	await p.dokun('Toplantı'); await p.gun('2027-01-06'); iyi('tarihlisi kendi gününde', await p.satir(), ['Afişi bastır|Pano|11:15|', 'Ödev|2027-01-05||']); await p.dokun('Ödev');
	iyi('işaret Periodic Notes dosyasında', [await p.not('Defter/2027/01/2027-01-05.md'), await p.evaluate(() => O.app.vault.getFiles().filter((f) => f.path.startsWith('Günlük')).length)], ['- [x] 10:00 Toplantı ✅ 2027-01-05\n- [x] Ödev 📅 2027-01-06 ✅ 2027-01-05\n', 0]); await p.close();

	/* boşken ana kart gecikeni söyler; İngilizce; dar ve yatay ekran */
	p = await ac({ kasa: { 'a.md': '- [ ] <b>x</b> & "y" 📅 2027-01-02\n' } }); iyi('ana kart geciken', await p.yazi('[data-k=is] em'), '1 geciken iş'); await p.git('plan'); iyi('kaçış', [await p.var_('.ci b b'), (await p.satir())[0]], [0, '<b>x</b> & "y"|a|2 Oca|']); await p.close();
	p = await ac({ dil: 'en', tn: {}, fc: 1, kasa: { ...KASA, ...NOTLAR } }); await p.git('plan'); y = await p.yazi(); iyi('İngilizce', [y.includes('Overdue'), /Geciken|son gün|Hepsini/.test(y)], [true, false]); await p.close();
	const uzun = { 'Çok uzun adı olan bir proje notu ve devamı.md': '- [ ] 10:30 - 12:45 Uzunbirkelimeninhiçbölünmedenyazıldığı uzun bir görev metni, iki satıra taşar ⏫ ⏳ 2027-01-05 📅 2027-01-09\n- [ ] Geciken uzun bir iş metni de var, o da taşar 📅 2026-11-02\n' };
	for (const [en, boy] of [[320, 568], [393, 852], [852, 393], [1280, 800]]) { const q = await ac({ en, boy, tn: {}, fc: 1, kasa: { ...KASA, ...NOTLAR, ...uzun } }); iyi(`düzen ana ${en}`, await q.duzgun(), []); await q.git('plan'); iyi(`düzen plan ${en}`, await q.duzgun(), []); await q.gun('2027-01-09'); iyi(`düzen ay ${en}`, await q.duzgun(), []); await q.close(); }
}, 110000);
