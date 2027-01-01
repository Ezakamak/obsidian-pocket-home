import test from 'node:test';
import eq from 'node:assert/strict';
import { type Cozum, type GorevKurali, VARSAYILAN, degistir, duzIsaret, gorevCoz, gunMu, gunleri, panoAyari, panoKur, saatMi, satirlar, tasksGorur, tasksIsaret } from '../src/veri/gorev.ts';

const coz = (s: string, k?: GorevKurali) => gorevCoz(s, k)!;
/** Boş alanlar yazılmaz, karşılaştırma okunur kalır. */
const oz = (s: string, k?: GorevKurali) => { const c = coz(s, k); return Object.fromEntries((['metin', 'saat', 'bitis', 'son', 'plan', 'bas', 'hatir', 'eklendi', 'bitti', 'iptal', 'tekrar', 'oncelik', 'bicim', 'bag'] as (keyof Cozum)[]).filter((x) => c[x]).map((x) => [x, c[x]])); };
const gun = (s: string, k?: GorevKurali) => gunleri(coz(s, k)).map((g) => [g.g, g.b ? `${g.s}-${g.b}` : g.s, g.son]);

test('Tasks emoji biçimi', () => {
	eq.deepEqual(oz('- [ ] Raporu gönder 📅 2027-02-03'), { metin: 'Raporu gönder', son: '2027-02-03', bicim: 'tasks' });
	eq.deepEqual(oz('- [ ] Kira öde 🔺 🔁 every month on the 3rd 🛫 2027-02-01 ⏳ 2027-02-02 📅 2027-02-03 ➕ 2026-12-30 🆔 ab1 ⛔ cd2,ef3 🏁 keep ^kira-1'), { metin: 'Kira öde', son: '2027-02-03', plan: '2027-02-02', bas: '2027-02-01', eklendi: '2026-12-30', tekrar: 'emoji', oncelik: 3, bicim: 'tasks' });
	for (const e of ['📅', '📆', '🗓', '🗓\uFE0F', '📅\uFE0F']) eq.equal(coz(`- [ ] a ${e}2027-02-03`).son, '2027-02-03', e);
	for (const e of ['⏳', '⌛', '⏳\uFE0F']) eq.equal(coz(`- [ ] a ${e} 2027-02-03`).plan, '2027-02-03', e);
	for (const [e, n] of [['🔺', 3], ['⏫', 2], ['🔼', 1], ['🔽', -1], ['⏬', -2], ['⏫\uFE0F', 2]] as const) eq.deepEqual([coz(`- [ ] a ${e}`).oncelik, coz(`- [ ] a ${e}`).metin], [n, 'a'], e);
	eq.deepEqual(oz('- [x] Bitti ✅ 2027-01-02 #ev'), { metin: 'Bitti #ev', bitti: '2027-01-02', bicim: 'tasks' });
	eq.deepEqual([coz('- [-] Vazgeçildi ❌ 2027-01-02').durum, coz('- [/] Sürüyor').durum, coz('- [X] a').durum, coz('- [>] a').durum], ['iptal', 'suren', 'bitti', 'degil']);
});
test('yineleme metni silinir, yazı silinmez', () => {
	eq.deepEqual(oz('- [ ] Çiçekleri sula 🔁 every week on Sunday when done #ev 📅 2027-02-07'), { metin: 'Çiçekleri sula #ev', son: '2027-02-07', tekrar: 'emoji', bicim: 'tasks' });
	eq.equal(coz('- [ ] 🔁 every day Ağaç dik').metin, 'every day Ağaç dik');
	eq.deepEqual([coz('- [ ] 🔁 Rutin').tekrar, coz('- [ ] 🔁 Rutin').metin], ['', '🔁 Rutin']);
});
test('🆔 ⛔ 🏁 ve öncelik yalnız satırın sonunda işarettir, yazının ortasında yazıdır', () => {
	for (const t of ['⛔ giriş yok tabelası as', 'Yol ⛔ kapalı, dikkat', 'Kimlik 🆔 yenile', 'Yol ⛔ kapat', '🆔 12 kimlik al', 'Koşu 🏁 keep going', 'Grafik 🔼 yönünü düzelt']) eq.deepEqual([coz(`- [ ] ${t}`).metin, coz(`- [ ] ${t}`).oncelik], [t, 0], t);
	eq.equal(coz('- [ ] ⛔ giriş kartını yenile 📅 2027-02-03').metin, '⛔ giriş kartını yenile');
	for (const t of ['🆔 ab1 📅 2027-02-03', '📅 2027-02-03 ⛔ cd2, ef3 🆔 ab1 #ev', '🆔 ab1 ⏫', '[due:: 2027-02-03] ⛔ cd2 🏁 delete ^k1']) eq.equal(coz(`- [ ] a ${t}`).metin.replace(' #ev', ''), 'a', t);
	/* Tasks açıkken tarihi olmayan satırın kimliği de okunur */
	eq.deepEqual([coz('- [ ] a 🆔 ab1').metin, coz('- [ ] a 🆔 ab1', { ...VARSAYILAN, serbest: true }).metin], ['a 🆔 ab1', 'a']);
});
test('Dataview biçimi', () => {
	eq.deepEqual(oz('- [ ] Sunum [due:: 2027-02-03] (scheduled:: 2027-02-01) [priority:: high] [repeat:: every week] [id:: a1] [dependsOn:: b2,c3] [onCompletion:: keep] [created:: 2026-12-01]'), { metin: 'Sunum', son: '2027-02-03', plan: '2027-02-01', eklendi: '2026-12-01', tekrar: 'dataview', oncelik: 2, bicim: 'dataview' });
	eq.deepEqual(oz('- [ ] a [due:: [[2027-02-03]]]'), { metin: 'a', son: '2027-02-03', bicim: 'dataview' });
	eq.deepEqual(gun('- [ ] a [due::2027-02-03T14:30]'), [['2027-02-03', '14:30', false]]);
	eq.equal(coz('- [x] a [completion:: 2027-02-03]').bitti, '2027-02-03');
	eq.equal(coz('- [ ] a [efor:: 3]').metin, 'a [efor:: 3]');
});
test('Kanban', () => {
	eq.deepEqual(oz('- [ ] Kart @{2027-02-03} @@{14:00}'), { metin: 'Kart', saat: '14:00', son: '2027-02-03', bicim: 'kanban' });
	eq.equal(coz('- [ ] Kart @[[2027-02-03]]').son, '2027-02-03');
	eq.equal(coz('- [ ] Kart @[2027-02-03](G%C3%BCnl%C3%BCk/2027-02-03.md)').son, '2027-02-03');
	eq.equal(coz('- [ ] @[[Ayşe]] ile konuş @{yarın}').metin, '@Ayşe ile konuş @{yarın}');
	eq.deepEqual([coz('- [ ] a @{2027-02-01} 📅 2027-02-03').son, coz('- [ ] a @{2027-02-01} 📅 2027-02-03').plan], ['2027-02-03', '2027-02-01']);
	const p = panoKur('tarih:', 't:', (s) => { const m = /^(\d\d)\.(\d\d)\.(\d{4})$/.exec(s); return m ? gunMu(`${m[3]}-${m[2]}-${m[1]}`) : ''; }, (s) => saatMi(s));
	const c = gorevCoz('- [ ] Kart tarih:{03.02.2027} t:{2:30 pm}', VARSAYILAN, p)!; eq.deepEqual([c.metin, c.son, c.saat], ['Kart', '2027-02-03', '14:30']);
	eq.deepEqual(panoAyari('- [ ] a\n\n%% kanban:settings\n```\n{"kanban-plugin":"board","date-format":"DD.MM.YYYY"}\n```\n%%'), { 'kanban-plugin': 'board', 'date-format': 'DD.MM.YYYY' });
	eq.deepEqual([panoAyari('x'), panoAyari('%% kanban:settings\n```\n{bozuk\n```')], [{}, {}]);
});
test('Reminder', () => {
	eq.deepEqual(oz('- [ ] Ara (@2027-02-03 14:00)'), { metin: 'Ara', hatir: '2027-02-03', bicim: 'reminder' });
	eq.deepEqual(gun('- [ ] Ara (@2027-02-03 14:00)'), [['2027-02-03', '14:00', false]]);
	eq.deepEqual(gun('- [ ] Ara (@[[2027-02-03]] 9:05)'), [['2027-02-03', '09:05', false]]);
	eq.deepEqual(oz('- [ ] Çiçek (@2027-02-03 09:00 🔁every monday)'), { metin: 'Çiçek', hatir: '2027-02-03', tekrar: 'reminder', bicim: 'reminder' });
	eq.deepEqual(gun('- [ ] Toplantı ⏰ 2027-02-02 10:00 📅 2027-02-03'), [['2027-02-02', '10:00', false], ['2027-02-03', '', true]]);
	eq.equal(coz('- [ ] Yaz (@ayse) 2027-02-03').metin, 'Yaz (@ayse) 2027-02-03');
});
test('Day Planner saatleri', () => {
	for (const [a, s, b, m] of [['10:00 - 11:30 Ders', '10:00', '11:30', 'Ders'], ['9.30-10.15 Kahve', '09:30', '10:15', 'Kahve'], ['9:05 Ekmek al', '09:05', '', 'Ekmek al'], ['10:00-11:00 ⏳ 2027-02-03 Koş', '10:00', '11:00', 'Koş'], ['2:30 pm Call', '14:30', '', 'Call'], ['3.50 TL öde', '', '', '3.50 TL öde'], ['12.05 tarihli yazı', '', '', '12.05 tarihli yazı'], ['25:00 a', '', '', '25:00 a'], ['10:00', '', '', '10:00'], ['23:00 - 24:00 Gece', '23:00', '24:00', 'Gece']] as const) { const c = coz(`- [ ] ${a}`); eq.deepEqual([c.saat, c.bitis, c.metin], [s, b, m], a); }
	/* noktalı aralık miktar ya da gün aralığı olabilir */
	for (const t of ['3.50-4.20 TL arası ekmek al', '2.50-3.00 m kablo al', '2.50 - 3.00 m² halı', '1.50-2.20 kg un al', "3.50-4.20 TL'lik kahve", '2.50-3.00 metrelik kumaş', '3.50-4.20 ₺ simit', '2.10-2.40 % faiz', '1.30-2.00 saat çalış', '12.05-14.05 izin']) { const c = coz(`- [ ] ${t}`); eq.deepEqual([c.saat, c.bitis, c.metin], ['', '', t], t); }
	for (const [t, m] of [['9.30-10.15 metin yaz', 'metin yaz'], ['9.10-10:05 Ders', 'Ders'], ['10.00-11.00 Kahve', 'Kahve'], ['10:00-11:00 TL hesabı', 'TL hesabı']]) eq.equal(coz(`- [ ] ${t}`).metin, m, t);
	eq.deepEqual(gun('- [ ] #iş 08:00 - 10:00 Yazı ⏳ 2027-02-03 📅 2027-02-05'), [['2027-02-03', '08:00-10:00', false], ['2027-02-05', '', true]]);
	eq.equal(coz('- [ ] #iş 08:00 Yazı').metin, '#iş Yazı');
});
test('metin: bağlantı, vurgu, kod, yorum', () => {
	for (const [a, b] of [['[[Klasör/Uzun not|kısa]] oku', 'kısa oku'], ['[[Klasör/Uzun not.md]] oku', 'Uzun not oku'], ['[[Not#Başlık]] oku', 'Not oku'], ['[[#Başlık]] oku', 'Başlık oku'], ['[site](https://x.y/a) aç', 'site aç'], ['**Önemli** ==iş==', 'Önemli iş'], ['`📅 2027-02-03` yaz', '📅 2027-02-03 yaz'], ['a %%gizli%% b <!-- c -->', 'a b'], ['#ev #iş/alt süpür', '#ev #iş/alt süpür'], ['<b>x</b> & y', '<b>x</b> & y'], ['2*3*4', '2*3*4']]) eq.equal(coz(`- [ ] ${a}`).metin, b, a);
	/* vurgu yalnız sözcük kenarında; adresin içine dokunulmaz */
	for (const [a, b] of [['2**3 ve 4**5 çöz', '2**3 ve 4**5 çöz'], ['__init__.py dosyasını düzelt', '__init__.py dosyasını düzelt'], ['a_b__c__d', 'a_b__c__d'], ['https://a.b/__x__/y==z==q bak', 'https://a.b/__x__/y==z==q bak'], ['[metin](https://a.b/c_(d)) bak', 'metin bak'], ['[a](b) (c)', 'a (c)'], ["**Ali**'nin (==acil==) ~~eski~~ __işi__.", "Ali'nin (acil) eski işi."]]) eq.equal(coz(`- [ ] ${a}`).metin, b, a);
	eq.equal(coz('- [ ] `📅 2027-02-03` yaz').son, '');
	for (const [a, b] of [['[[İşler/Görev notu]]', 'İşler/Görev notu'], ['[[Görev notu|başka ad]]', 'Görev notu'], ['[[Görev notu#Bölüm]]', ''], ['[[a]] ve [[b]]', '']]) eq.equal(coz(`- [ ] ${a} 📅 2027-02-03`).bag, b, a);
	eq.equal(coz('- [ ] 📅 2027-02-03').metin, '📅 2027-02-03');
});
test('satır biçimleri', () => {
	for (const s of ['- [ ] a', '* [ ] a', '+ [ ] a', '1. [ ] a', '2) [ ] a', '\t- [ ] a', '> - [ ] a', '> > 1. [ ] a', '- [ ]  a  ']) eq.equal(gorevCoz(s)?.metin, 'a', s);
	for (const s of ['- a', '[ ] a', '- [ ]', '- [] a', '- [ab] a', '- [x](adres) a', 'metin - [ ] a', '']) eq.equal(gorevCoz(s), null, s);
});
test('tarih doğrulama, gün kaymaz', () => {
	for (const [a, b] of [['2027-02-03', 1], ['2027-02-31', 0], ['2027-13-01', 0], ['2027-00-10', 0], ['2028-02-29', 1], ['2027-02-29', 0], ['2027-2-3', 0], ['2027-04-31', 0]] as const) eq.equal(gunMu(a), b ? a : '', a);
	eq.deepEqual([coz('- [ ] a 📅 2027-02-31').son, coz('- [ ] a 📅 2027-02-31').metin], ['', 'a 📅 2027-02-31']);
	eq.equal(coz('- [ ] a 📅 2027-02-031').son, '');
});
test('genel süzgeç ve Tasks durumları', () => {
	const k: GorevKurali = { suzgec: '#task', durum: { ...VARSAYILAN.durum, '!': 'bitti', '?': 'degil', d: 'suren' }, serbest: true };
	eq.equal(coz('- [ ] #task Al #ev 📅 2027-02-03', k).metin, 'Al #ev'); eq.equal(coz('- [ ] Al #task/ev', k).metin, 'Al #task/ev'); eq.equal(coz('- [ ] #task 10:00 Al', k).saat, '10:00');
	eq.deepEqual(['!', '?', 'd', '>'].map((i) => coz(`- [${i}] a 📅 2027-02-03`, k).durum), ['bitti', 'degil', 'suren', 'acik']); eq.equal(coz('- [>] a', k).durum, 'degil');
});
test('hangi gün: aynı gün bir kez, başlangıç yalnız tek başınaysa', () => {
	eq.deepEqual(gun('- [ ] a ⏳ 2027-02-03 📅 2027-02-03'), [['2027-02-03', '', false]]);
	eq.deepEqual(gun('- [ ] a 🛫 2027-02-01'), [['2027-02-01', '', false]]);
	eq.deepEqual(gun('- [ ] a 🛫 2027-02-01 📅 2027-02-03'), [['2027-02-03', '', true]]);
	eq.deepEqual(gun('- [x] a ✅ 2027-02-01'), []); eq.deepEqual(gun('- [ ] a'), []);
});
const NOT = '---\ngorev: "- [ ] a 📅 2027-02-03"\n---\n- [ ] bir 📅 2027-02-03\n```\n- [ ] kod 📅 2027-02-03\n```\n## Başlık\n- [ ] iki 📅 2027-02-04\n\n***\n\n## Archive\n\n- [x] arşiv 📅 2027-02-05\n';
test('nottan satırlar: özellik, kod, pano arşivi atlanır', () => {
	eq.deepEqual(satirlar(NOT, null).map((x) => x.satir), [3, 8, 14]); eq.deepEqual(satirlar(NOT, null, true).map((x) => x.satir), [3, 8]);
	eq.deepEqual(satirlar(NOT, [3, 4, 8, 14, 99], true).map((x) => x.ham), ['- [ ] bir 📅 2027-02-03', '- [ ] iki 📅 2027-02-04']);
	eq.deepEqual(satirlar('a\n***\n- [ ] b\n', null, true).length, 1);
});
test('yazma: yalnız o satır', () => {
	const g = { satir: 3, ham: '- [ ] bir 📅 2027-02-03' }, y = degistir('yeni\n' + NOT, g, (h) => duzIsaret(h, true))!;
	eq.equal(y, 'yeni\n' + NOT.replace('- [ ] bir', '- [x] bir')); eq.equal(degistir('başka', g, () => 'x'), null); eq.equal(degistir(`x\n${g.ham}\n${g.ham}`, { ...g, satir: 0 }, () => 'x'), null); eq.equal(degistir(NOT, g, () => null), null);
	eq.equal(degistir('a\r\n- [ ] b\r\nc\r\n', { satir: 1, ham: '- [ ] b' }, () => '- [ ] b2\n- [x] b'), 'a\r\n- [ ] b2\r\n- [x] b\r\nc\r\n'); eq.equal(degistir('a\n- [ ] b\nc', { satir: 1, ham: '- [ ] b' }, () => ''), 'a\nc');
	for (const [a, b] of [['- [ ] a', '- [x] a'], ['\t* [/] a', '\t* [x] a'], ['> 1. [ ] a [ ] b', '> 1. [x] a [ ] b']]) eq.equal(duzIsaret(a!, true), b);
	eq.equal(duzIsaret('- [x] a ✅ 2027-01-01', false), '- [ ] a ✅ 2027-01-01');
	eq.equal(duzIsaret('- [ ] a 📅 2027-02-03 ^k1', true, '2027-01-05'), '- [x] a 📅 2027-02-03 ✅ 2027-01-05 ^k1'); eq.equal(duzIsaret('- [ ] a', true, '2027-01-05', true), '- [x] a [completion:: 2027-01-05]');
	eq.equal(duzIsaret('- [x] a 📅 2027-02-03 ✅ 2027-01-05 ^k1', false, '2027-01-06'), '- [ ] a 📅 2027-02-03 ^k1');
});
test('Tasks işlevi: iki satır, silinen satır, ara durum, kaybolan yineleme', () => {
	const K = VARSAYILAN, sira = (...l: string[]) => { let i = 0; return () => l[Math.min(i++, l.length - 1)]; };
	eq.equal(tasksIsaret('- [ ] a 🔁 every day 📅 2027-02-03', true, K, sira('- [ ] a 🔁 every day 📅 2027-02-04\n- [x] a 🔁 every day 📅 2027-02-03 ✅ 2027-01-05')), '- [ ] a 🔁 every day 📅 2027-02-04\n- [x] a 🔁 every day 📅 2027-02-03 ✅ 2027-01-05');
	eq.equal(tasksIsaret('- [ ] a 🏁 delete', true, K, () => ''), ''); eq.equal(tasksIsaret('- [ ] a', true, K, sira('- [/] a', '- [x] a ✅ 2027-01-05')), '- [x] a ✅ 2027-01-05');
	eq.equal(tasksIsaret('- [ ] a 🔁 every day', true, K, () => '- [x] a 🔁 every day'), null, 'sonraki tarih yazılmamış');
	eq.equal(tasksIsaret('- [x] a', false, K, sira('- [-] a', '- [ ] a')), '- [ ] a');
	for (const c of [() => undefined, () => Promise.resolve('- [x] a'), () => 'görev değil', () => '- [ ] a']) eq.equal(tasksIsaret('- [ ] a', true, K, c), null);
});
test('Tasks işlevi: tanımadığı satır, değişen yazı, boş yanıt, yinelenip silinen görev', () => {
	/* Tasks'ın toggle.ts dosyasındaki dallar: kalıbına uymayan satıra ikinci bir kutu ekler */
	const TASKS = (l: string): string => { const m = /^([\s\t>]*)([-*+]|[0-9]+[.)]) +\[(.)\] *(.*)/u.exec(l); return m ? `${m[1]}${m[2]} [${m[3] === ' ' ? 'x' : ' '}] ${m[3] === ' ' ? m[4] + ' ✅ 2027-01-05' : m[4]!.replace(/ ✅ \S+/, '')}` : l.replace(/^([\s\t>]*)([-*+]|[0-9]+[.)])/, '$1$2 [ ]'); };
	for (const s of ['-\t[ ] Kira öde 📅 2027-01-05', '1.\t[ ] Kira öde', '-\u00a0[ ] Kira öde']) { eq.equal(tasksGorur(s, VARSAYILAN), false, s); eq.equal(tasksIsaret(s, true, VARSAYILAN, TASKS), null, s); }
	eq.equal(tasksIsaret('- [ ] Kira öde 📅 2027-01-05', true, VARSAYILAN, TASKS), '- [x] Kira öde 📅 2027-01-05 ✅ 2027-01-05');
	eq.deepEqual([tasksGorur('- [ ] a', { ...VARSAYILAN, suzgec: '#task' }), tasksGorur('> 1. [ ] a #task', { ...VARSAYILAN, suzgec: '#task' })], [false, true]);
	for (const y of ['- [x] \t[ ] a', '- [x] başka', '- [ ] a\n- [x] a\n- [ ] yeni', '- [x] a\r\n']) eq.equal(tasksIsaret('- [ ] a', true, VARSAYILAN, () => y), null, y);
	/* boş metin yalnız 🏁 delete taşıyan görevde silme demektir */
	for (const [s, y] of [['- [ ] Önemli iş 📅 2027-01-05', null], ['- [ ] a 🏁 keep', null], ['- [ ] a 🏁 delete 📅 2027-01-05', ''], ['- [ ] a [onCompletion:: delete]', '']] as const) eq.equal(tasksIsaret(s, true, VARSAYILAN, () => ''), y, s);
	/* 🏁 delete taşıyan yinelenende Tasks yalnız sonraki satırı döndürür */
	let n = 0; const c = '- [ ] Çöp 🔁 every day 🏁 delete 📅 2027-01-05', sonra = c.replace('01-05', '01-06');
	eq.equal(tasksIsaret(c, true, VARSAYILAN, () => (n++, sonra)), sonra); eq.equal(n, 1); eq.equal(tasksIsaret(c, true, VARSAYILAN, () => c), null);
	eq.equal(tasksIsaret(c, true, VARSAYILAN, (s) => (s === c ? c.replace('[ ]', '[/]') : sonra)), sonra, 'ara durumdan sonra');
});
test('yazma: aynı görevin işareti değişmişse eş metinli başka satıra gidilmez', () => {
	const g = { satir: 0, ham: '- [ ] Su iç 📅 2027-01-05' }, f = (h: string) => duzIsaret(h, true);
	for (const s of ['- [x] Su iç 📅 2027-01-05', '- [x] Su iç 📅 2027-01-05 ✅ 2027-01-05', '- [/] Su iç 📅 2027-01-05']) eq.equal(degistir(`${s}\naraya\n${g.ham}`, g, f), null, s);
	eq.equal(degistir(`yeni satır\n${g.ham}`, g, f), 'yeni satır\n- [x] Su iç 📅 2027-01-05');
});
test('hız: 20.000 satır', () => {
	const l = Array.from({ length: 20000 }, (_, i) => `- [ ] #iş ${i % 24}:30 - ${i % 24}:45 [[Proje ${i}|Proje]] için **yazı** ${i} 🔁 every week ⏫ ⏳ 2027-02-0${1 + (i % 9)} 📅 2027-02-1${i % 9} ^b${i}`), t = performance.now();
	for (const s of l) gunleri(gorevCoz(s)!);
	const ms = performance.now() - t;
	console.log(`# 20.000 satır ${Math.round(ms)} ms`); eq.ok(ms < 3000);
});
