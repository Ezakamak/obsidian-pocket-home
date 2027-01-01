/* Öbür eklentilerle aynı notlar: Periodic Notes ve çekirdek günlük not ayarı, Templater ile yazma sırası, Spaced Repetition kartları,
 * son notlarda çizim, pano, tuval ve tablo, panoya liste satırı. Eklentiler taklittir. Önce: npm run build && node test/tarayici/kur.mjs */
require('./ortak.cjs')(async ({ ac, iyi }) => {
	/* Templater'ın yaptığı: dosya açıldıktan 300 ms sonra okur, sure kadar hazırlar, sonra bütün metni geri yazar. Arada yazılan satır silinir. */
	const TMP = ({ tetik = false, sure = 120, klasor = '', disla = false, hata = false, belirti = true } = {}) => {
		const A = O.app, v = A.vault, bek = new Set(), uyu = (n) => new Promise((ok) => setTimeout(ok, n)); globalThis.SAY = 0;
		const isle = async (f, s) => { bek.add(f.path); SAY++; const m = s ?? await v.read(f); await uyu(sure); if (hata) { bek.delete(f.path); throw Error('şablon bozuk'); } await v.modify(f, m.replace(/<%.*?%>/g, 'TMP')); bek.delete(f.path); };
		v.on('create', async (f) => { if (!tetik || !f.path.endsWith('.md')) return; await uyu(300); if (disla || bek.has(f.path)) return; if (!(await v.read(f)) && klasor) await isle(f, klasor); else await isle(f).catch(() => {}); });
		A.plugins.plugins['templater-obsidian'] = { settings: { trigger_on_file_creation: tetik, enable_folder_templates: !!klasor }, templater: { ...(belirti ? { files_with_pending_templates: bek } : {}), overwrite_file_commands: isle } }; A.plugins.enabledPlugins.add('templater-obsidian');
	};
	const k = 'O.app.workspace.yaprak.view.kopru', oku = (p, y) => p.evaluate((y) => O.app.vault.d.get(y) ?? 'YOK', y), dosyalar = (p) => p.evaluate(() => O.app.vault.getFiles().map((f) => f.path));
	const ayar = (p, o, sablon) => p.evaluate(async ([o, s]) => { const A = O.app; A.internalPlugins.getPluginById = () => ({ instance: { options: o } }); if (s) { await A.vault.createFolder('Şablonlar'); await A.vault.create('Şablonlar/Gün.md', s); } }, [o, sablon]);
	/* aynı anda bir görev, bir harcama, iki alışkanlık dokunuşu ve ruh hâli */
	const yaz = async (p) => { await p.evaluate(`Promise.all([${k}.ekle(${k}.coz('süt al 18:30')), ${k}.ekle(${k}.coz('85 tl yemek')), ${k}.aliskanlik('Su', true), ${k}.ruh(4)]).then(() => { globalThis.BITTI = Date.now() }); 0`); };
	const bekle = async (p, ms) => { for (let i = 0; i < ms / 50; i++) await p.ilerlet(50); }, kac = (m, s) => m.split(s).length - 1, tam = (m) => [kac(m, '- [ ] 18:30 Süt al'), kac(m, '- Yemek: 85 TL'), kac(m, '- [x] Su'), kac(m, 'mood: 4')];
	const ZA = { zaman: '2027-02-03T10:20:30+03:00', araclar: ['kart', 'liste', 'para', 'ali'] }, SB = '# {{title}}\n{{date:DD.MM}} {{time}} [[{{yesterday}}]] {{date+1d:DD}}\n<% tp.date.now() %>\n\n## Plan\n- [ ] şablondan\n\n## Son\n<%* tR += "x" %>\n';
	await Promise.all([
		(async () => { const p = await ac(ZA); await ayar(p, { folder: 'Çekirdek', format: 'DD-MM-YYYY', template: 'Şablonlar/Gün' }, '# {{title}} {{date}} {{time}}\n');
			await yaz(p); await p.ilerlet(100); iyi('çekirdek ayar ve değişkenleri', (await oku(p, 'Çekirdek/03-02-2027.md')).includes('# 03-02-2027 2027-02-03 10:20\n'), true); iyi('çekirdek: her satır bir kez', tam(await oku(p, 'Çekirdek/03-02-2027.md')), [1, 1, 1, 1]); await p.close(); })(),
		(async () => { const p = await ac(ZA); await ayar(p, { folder: 'Çekirdek', format: 'DD-MM-YYYY' }, SB);
			/* boşluklu klasör, alt klasörlü ad, şablon yalnız adıyla */
			await p.evaluate(() => { O.app.plugins.plugins['periodic-notes'] = { settings: { daily: { enabled: true, folder: 'Zaman Çizgisi/Gün Notları', format: 'YYYY/MM/YYYY-MM-DD', template: 'Gün' } } }; }); await yaz(p); await p.ilerlet(100); const y = 'Zaman Çizgisi/Gün Notları/2027/02/2027-02-03.md', m = await oku(p, y);
			iyi('Periodic Notes: klasör, ad, şablon', [(await dosyalar(p)).filter((f) => !f.startsWith('Şab')), m.includes('# 2027-02-03\n03.02 10:20 [[2027/02/2027-02-02]] 04\n'), tam(m)], [[y], true, [1, 1, 1, 1]]);
			iyi('Templater yokken komut olduğu gibi kalır', kac(m, '<%'), 2);
			iyi('okuyanlar da aynı nottan', await p.evaluate(`(() => { const v = ${k}.al(); return [v.t.map((t) => t.t), v.p.map((x) => x.n), v.a.length, v.mood]; })()`), [['şablondan', 'Süt al'], [85], 0, 4]);
			/* 1.0 denemesi: ayar svelte deposunda */
			await p.evaluate(() => { const s = { activeCalendarSet: 'a', calendarSets: [{ id: 'a', day: { enabled: true, folder: 'Yeni', format: '', templatePath: '' } }] }; O.app.plugins.plugins['periodic-notes'] = { settings: { subscribe(f) { f(s); return () => {}; } } }; }); await yaz(p); await p.ilerlet(100); iyi('1.0 denemesi', tam(await oku(p, 'Yeni/2027-02-03.md')), [1, 1, 1, 1]); await p.close(); })(),
		...[['tetik açık', { tetik: true }, 1], ['tetik açık, yavaş komut', { tetik: true, sure: 2500 }, 1], ['tetik kapalı: biz çağırırız', {}, 1], ['tetik açık, süren iş belirtisi yok', { tetik: true, belirti: false, sure: 20 }, 1]].map(async ([ad, o, say]) => { const p = await ac(ZA); await ayar(p, { folder: 'G', format: '', template: 'Şablonlar/Gün' }, SB); await p.evaluate(TMP, o);
			/* komutlar daha çalışmamışken nota yazan olursa sayılır */
			await p.evaluate(() => { const v = O.app.vault, o = v.process.bind(v); globalThis.ERKEN = 0; v.process = (f, is) => o(f, (m) => { if (m.includes('<%')) ERKEN++; return is(m); }); });
			await yaz(p); await bekle(p, 3400); iyi(ad + ': komutlar çalışmadan yazılmaz', await p.evaluate(() => ERKEN), 0); const m = await oku(p, 'G/2027-02-03.md');
			iyi(ad, [tam(m), kac(m, '<%'), kac(m, 'TMP'), kac(m, 'şablondan'), await p.evaluate(() => SAY), m.indexOf('Süt al') < m.indexOf('## Son'), await p.evaluate(() => !!globalThis.BITTI)], [[1, 1, 1, 1], 0, 2, 1, say, true, true]); await p.close(); }),
		(async () => { const p = await ac(ZA); await ayar(p, { folder: 'G', format: '', template: 'Şablonlar/Gün' }, SB); await p.evaluate(TMP, { tetik: true, disla: true }); await yaz(p); await bekle(p, 2200); iyi('Templater bu klasörde çalışmıyorsa yine yazılır', tam(await oku(p, 'G/2027-02-03.md')), [1, 1, 1, 1]); await p.close(); })(),
		(async () => { const p = await ac(ZA); await ayar(p, { folder: 'G', format: '', template: 'Şablonlar/Gün' }, SB); await p.evaluate(() => { const e = console.error; console.error = (...a) => (/Templater/.test(a[0]) ? (globalThis.HT = 1) : e(...a)); }); await p.evaluate(TMP, { hata: true }); await yaz(p); await bekle(p, 600); iyi('şablon hata verince satır yine yazılır', [tam(await oku(p, 'G/2027-02-03.md')), await p.evaluate(() => HT)], [[1, 1, 1, 1], 1]); await p.close(); })(),
		(async () => { const p = await ac(ZA); await ayar(p, { folder: 'G', format: '' }); await p.evaluate(TMP, { tetik: true, klasor: '# Klasör <% x %>\n\n## Plan\n- [ ] şablondan\n' }); await yaz(p); await bekle(p, 1200); const m = await oku(p, 'G/2027-02-03.md'); iyi('boş nota klasör şablonu konur, satır sonra yazılır', [tam(m), kac(m, '# Klasör TMP'), kac(m, '## Plan')], [[1, 1, 1, 1], 1, 1]); await p.close(); })(),
		(async () => { const p = await ac(ZA); await ayar(p, { folder: 'G', format: '' }); await p.evaluate(TMP, { tetik: true }); await p.evaluate(async () => { await O.app.vault.createFolder('G'); await O.app.vault.create('G/2027-02-03.md', '<% y %>\n## Plan\n- [ ] eski\n'); }); await bekle(p, 100); await yaz(p); await bekle(p, 1500); const m = await oku(p, 'G/2027-02-03.md'); iyi('notu başkası açmışken', [tam(m), kac(m, 'TMP'), kac(m, 'eski')], [[1, 1, 1, 1], 1, 1]); await p.close(); })(),
		/* soru penceresi uzun süre açık kaldı: beklemekten vazgeçilip yazılır, Templater eski metni geri yazınca satır yeniden konur */
		(async () => { const p = await ac(ZA); await ayar(p, { folder: 'G', format: '', template: 'Şablonlar/Gün' }, SB); await p.evaluate(TMP, { sure: 100000 }); await p.evaluate(`${k}.ekle(${k}.coz('süt al 18:30')); 0`); await p.ilerlet(95000); iyi('uzun soru: satır beklemez', kac(await oku(p, 'G/2027-02-03.md'), 'Süt al'), 1); await p.ilerlet(8000); const m = await oku(p, 'G/2027-02-03.md'); iyi('uzun soru: sonradan silinen satır geri konur', [kac(m, 'Süt al'), kac(m, 'TMP')], [1, 2]); await p.close(); })(),
	]);

	/* Spaced Repetition kartları; eski kartın ilerlemesi sorusuyla bulunur */
	{ const p = await ac({ ...ZA, veri: { kd: { 'Kuvvetin birimi': { b: 3, d: '2027-02-09', t: '2027-02-02', s: 5 } } } });
		await p.evaluate(async () => { const v = O.app.vault; await v.createFolder('Ders'); await v.create('Ders/Fizik.md', 'Kuvvetin birimi :: Newton\nİşin birimi::Joule <!--SR:!2026-04-15,51,230-->\n\nEnerji türleri\nnelerdir?\n?\nKinetik,\npotansiyel\n<!--SR:!2026-04-15,51,230-->\n\n- [ ] ödev [due:: 2027-02-04]\ndue:: 2027-02-05\n'); await v.create('Ders/Şekil.excalidraw.md', '---\nexcalidraw-plugin: parsed\n---\n# Excalidraw Data\n## Text Elements\nx :: y ^abcdefgh\n'); });
		await p.ilerlet(1600); await p.git('arac:kart'); iyi('kartlar', await p.evaluate(`${k}.al().kart.map((q) => q.soru)`), ['Kuvvetin birimi', 'İşin birimi', 'Enerji türleri\nnelerdir?']); iyi('eski ilerleme duruyor', (await p.yazi('.kart-gun')).replace(/\s+/g, ' '), 'Bugün 0 / 2'); iyi('SR kaydı görünmez', /SR:|<!--/.test(await p.evaluate(() => document.querySelector('.ci').textContent)), false);
		await p.bas('[data-t2=kc]'); await p.bas('[data-t2=kr][data-a2="2"]'); await p.ayar(); iyi('ilerleme bizde, not değişmez', [Object.keys((await p.ayar()).veri.kd).sort(), (await oku(p, 'Ders/Fizik.md')).includes('Joule <!--SR:!2026-04-15,51,230-->')], [['Kuvvetin birimi', 'İşin birimi'], true]);
		/* değişmeyen not ikinci kez açılmaz */
		await p.evaluate(async () => { const v = O.app.vault; await v.create('Ders/Kimya.md', 'su::H2O'); }); await p.ilerlet(1600);
		iyi('değişmeyen not yeniden okunmaz', await p.evaluate(async (k) => { const v = O.app.vault, o = v.cachedRead.bind(v), l = []; v.cachedRead = (f) => { l.push(f.path); return o(f); }; await eval(k).topla(); const a = [...l]; const f = v.getFileByPath('Ders/Kimya.md'); await v.modify(f, 'tuz::NaCl'); f.stat.mtime++; await eval(k).topla(); return [a, [...new Set(l)], eval(k).al().kart.length]; }, k), [[], ['Ders/Kimya.md'], 4]); await p.close(); }

	/* son notlar ve klasörler */
	const KASA = async () => { const v = O.app.vault, d = (n) => Date.now() - n * 6e4, yap = async (y, m, n) => { (await v.create(y, m)).stat.mtime = d(n); }; for (const f of ['İş', 'Çizim', 'Listeler']) await v.createFolder(f);
		await yap('Çizim/Ev planı.excalidraw.md', '---\nexcalidraw-plugin: parsed\n---\n==⚠  Switch to EXCALIDRAW VIEW ⚠==\n\n# Excalidraw Data\n\n## Text Elements\nBahçe ^abcdefgh\n\n%%\n## Drawing\n```compressed-json\nN4KAk\n```\n%%', 1); await yap('Çizim/Eski.excalidraw', '{"type":"excalidraw","elements":[]}', 2);
		await yap('İş/Site.md', '---\nkanban-plugin: board\n---\n\n## Yapılacak\n\n- [ ] Metin\n\t- [ ] alt\n- [ ] Logo\n\n## Bitti\n\n- [x] Alan adı\n\n***\n\n## Archive\n\n- [x] Eski\n\n%% kanban:settings\n```\n{"kanban-plugin":"board"}\n```\n%%', 3); await yap('İş/Harita.canvas', '{"nodes":[{"type":"text","text":"Hedef"}]}', 4); await yap('İş/Kitap.base', 'views:\n  - type: table\n    name: Okunacak\n', 5); await yap('İş/Kod.md', '```js\nlet a = 1;\n```', 6); await yap('İş/resim.png', '', 0); };
	for (const dil of ['tr', 'en']) {
		const p = await ac({ dil, zaman: ZA.zaman, yerlesim: [['not', 'w']] }); await p.evaluate(KASA); await p.evaluate(() => { O.app.vault.getResourcePath = (f) => location.origin + '/resim/w_folder.webp?' + encodeURIComponent(f.path); }); await p.ilerlet(1600);
		const AD = dil === 'tr' ? ['Çizim', 'Pano', 'Tuval', 'Tablo'] : ['Drawing', 'Board', 'Canvas', 'Base'];
		iyi('kart: çizimin yazıları', (await p.yazi('[data-k=not]')).replace(/, .*? (?=Bahçe)/, ' '), `Ev planı ${AD[0]} Bahçe`);
		await p.git('not'); const l = await p.evaluate(() => [...document.querySelectorAll('.ci .nt')].map((e) => [...e.children].map((q) => q.textContent).join('|').replace(/, [^,|]*?(?=\||$)/, '')));
		iyi('son notlar ' + dil, l, [`Ev planı|${AD[0]}, Çizim`, `Eski|${AD[0]}, Çizim`, `Site|${AD[1]}, İş|Yapılacak 2, Bitti 1`, `Harita|${AD[2]}, İş`, `Kitap|${AD[3]}, İş`, 'Kod|İş']);
		iyi('ham veri görünmez', /Excalidraw Data|compressed|N4KAk|kanban|\{"/.test(await p.evaluate(() => document.querySelector('.c').textContent)), false);
		if (dil === 'tr') {
			await p.bas('.ci .nt:nth-of-type(1)'); await p.bas('[data-no="İş/Harita.canvas"]'); iyi('çalışma alanından açılır', await p.evaluate(() => O.app.workspace.acilan), ['Çizim/Ev planı.excalidraw.md', 'İş/Harita.canvas']);
			await p.bas('[data-fd="İş"]'); iyi('klasörde de', await p.evaluate(() => [...document.querySelectorAll('.ci .nt b')].map((e) => e.textContent)), ['Site', 'Harita', 'Kitap', 'Kod']);
			/* kaydedilmiş resim: düz olan beyaz kâğıtta, koyu tema için olan varsa o */
			await p.evaluate(async () => { await O.app.vault.create('Çizim/Ev planı.svg', ''); }); await p.ilerlet(1600); await p.bas('.cr [data-fd=""]'); iyi('resmi', await p.evaluate(() => [...document.querySelectorAll('.ckz')].map((e) => [e.classList.contains('koyu'), decodeURIComponent(e.firstChild.src.split('?')[1])])), [[false, 'Çizim/Ev planı.svg'], [false, 'Çizim/Ev planı.svg']]);
			await p.evaluate(async () => { await O.app.vault.create('Çizim/Ev planı.excalidraw.dark.png', ''); }); await p.ilerlet(1600); iyi('koyu resim önce', await p.evaluate(() => [...document.querySelectorAll('.ci .ckz')].map((e) => [e.classList.contains('koyu'), decodeURIComponent(e.firstChild.src.split('?')[1])])), [[true, 'Çizim/Ev planı.excalidraw.dark.png']]);
			iyi('düzgün', await p.duzgun(), []);
			/* kartta özet: pano, tuval, tablo, kod */
			for (const [y, o] of [['İş/Site.md', 'Yapılacak 2 Bitti 1'], ['İş/Harita.canvas', 'Hedef'], ['İş/Kitap.base', 'Okunacak'], ['İş/Kod.md', 'let a = 1;']]) { await p.evaluate((y) => { const v = O.app.vault, f = v.getFileByPath(y); f.stat.mtime = Date.now() + 1; v.trigger('modify', f); }, y); await p.ilerlet(1200); iyi('özet ' + y, await p.yazi('.noz'), o); }
		}
		await p.close();
	}

	/* Listeler klasöründe pano ve çizim: yeni madde ilk sütuna girer, ayar bölümü bozulmaz; çizim liste sayılmaz */
	{ const p = await ac({ ...ZA, yerlesim: [['liste', 'w']] }); await p.evaluate(KASA); await p.evaluate(async () => { const v = O.app.vault; await v.create('Listeler/Pano.md', v.d.get('İş/Site.md')); await v.create('Listeler/Çizim.excalidraw.md', v.d.get('Çizim/Ev planı.excalidraw.md')); }); await p.ilerlet(1600); await p.git('arac:liste');
		const once = await oku(p, 'Listeler/Pano.md'); iyi('yalnız pano, arşivsiz', await p.evaluate(`${k}.al().liste.map((l) => [l.ad, l.m.map((q) => q.t)])`), [['Pano', ['Metin', 'alt', 'Logo', 'Alan adı']]]);
		await p.yaz('[data-fm=le]', 'Yazı tipi'); await p.gonder('[data-form=liste]'); iyi('panoya madde', await oku(p, 'Listeler/Pano.md'), once.replace('- [ ] Logo\n', '- [ ] Logo\n- [ ] Yazı tipi\n')); await p.close(); }
}, 58000);
