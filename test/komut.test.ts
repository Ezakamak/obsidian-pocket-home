import test from 'node:test';
import eq from 'node:assert/strict';
import { kisayolOku, komutlar, oneriler } from '../src/veri/komut.ts';
import { ayarOku } from '../src/ayar.ts';

const B = { 'obsidian-excalidraw-plugin': { name: 'Excalidraw' }, quickadd: { name: 'QuickAdd' }, masa: { name: 'Masa', isDesktopOnly: true }, iki: { name: 'İki: nokta' } }, f = () => {};
const K = Object.fromEntries([['obsidian-excalidraw-plugin:new', 'Excalidraw: Create new drawing', { icon: 'pencil', callback: f }], ['quickadd:runQuickAdd', 'QuickAdd: Run QuickAdd', { callback: f }], ['iki:x', 'İki: nokta: Çalış', { checkCallback: f }], ['masa:x', 'Masa: Aç', { callback: f }], ['editor:bold', 'Toggle bold', { editorCallback: f, checkCallback: f }], ['quickadd:y', 'QuickAdd: Yaz', { editorCheckCallback: f }], ['daily-notes', "Daily notes: Open today's daily note", { callback: f }], ['app:reload', 'Reload app', { callback: f }], ['mobil:x', 'Mobil', { mobileOnly: true }], ['pocket-home:open', 'Pocket Home: Aç', { callback: f }], ['bozuk', undefined, {}]].map(([id, name, o]) => [id, { id, name, ...(o as object) }]));
test('komut listesi: yalnız yazıda çalışanlar, masaüstü eklentileri ve bizimkiler yok', () => {
	const l = komutlar(K, B, { mobil: true, haric: ['app:reload'] });
	eq.deepEqual(l.map((q) => [q.id, q.ad, q.eklenti]), [['obsidian-excalidraw-plugin:new', 'Create new drawing', 'Excalidraw'], ['iki:x', 'Çalış', 'İki: nokta'], ['quickadd:runQuickAdd', 'Run QuickAdd', 'QuickAdd'], ['daily-notes', "Open today's daily note", 'Daily notes'], ['mobil:x', 'Mobil', '']]);
	const m = komutlar(K, B, { mobil: false, haric: [] }).map((q) => q.id); eq.ok(m.includes('masa:x') && !m.includes('mobil:x'));
	for (const x of [null, undefined, {}]) eq.deepEqual(komutlar(x, x, { mobil: true, haric: [] }), []);
});
test('öneriler yalnız kurulu olanlardan', () => { eq.deepEqual(oneriler(komutlar(K, B, { mobil: true, haric: [] })).map((q) => q.id), ['obsidian-excalidraw-plugin:new', 'quickadd:runQuickAdd', 'daily-notes']); });
test('kayıt: bozuk ve yinelenen atılır, sıra kalır', () => {
	eq.deepEqual(kisayolOku([{ id: 'a', ad: ' Bir ' }, { id: 'a', ad: 'x' }, { id: 5 }, null, { id: 'b' }]), [{ id: 'a', ad: 'Bir' }, { id: 'b', ad: 'b' }]);
	eq.deepEqual(kisayolOku('x'), []); eq.deepEqual(ayarOku({ surum: 2, komutlar: [{ id: 'a', ad: 'A' }] }).komutlar, [{ id: 'a', ad: 'A' }]); eq.deepEqual(ayarOku(null).komutlar, []);
});
