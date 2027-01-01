import test from 'node:test';
import eq from 'node:assert/strict';
import { dosyaOzeti, gorunur, onizlemeler, sutunlar, temizAd, turu } from '../src/veri/dosya.ts';
import { gorevCoz } from '../src/veri/gorev.ts';
import { TR, ekle, isaretle, listeOku, listeyeEkle, oku } from '../src/veri/gunluk.ts';

const CIZIM = '---\n\nexcalidraw-plugin: parsed\ntags: [excalidraw]\n\n---\n==⚠  Switch to EXCALIDRAW VIEW in the MORE OPTIONS menu of this document. ⚠== You can decompress Drawing data\n\n# Excalidraw Data\n\n## Text Elements\nBahçe ^tKXq7dLb\n\nSalon ^abcdefgh\n\n## Element Links\nx: [[y]]\n\n%%\n## Drawing\n```compressed-json\nN4KAkARALgngDgUwgLg\n```\n%%';
const PANO = '---\n\nkanban-plugin: board\n\n---\n\n## Yapılacak (5)\n\n- [ ] Ana sayfa\n\t- [ ] alt iş\n- [ ] Logo\n\n\n## **Bitti**\n\n**Complete**\n- [x] Sunucu\n\n\n***\n\n## Archive\n\n- [x] Eski iş\n\n%% kanban:settings\n```\n{"kanban-plugin":"board","list-collapse":[false]}\n```\n%%';
test('tür ve ad', () => {
	eq.deepEqual(['Taslak.excalidraw', 'Taslak'].map(temizAd), ['Taslak', 'Taslak']);
	eq.deepEqual([turu('md', 'Taslak.excalidraw'), turu('md', 'T', { 'excalidraw-plugin': 'parsed' }), turu('excalidraw', 'T'), turu('md', 'P', { 'kanban-plugin': 'board' }), turu('canvas', 'H'), turu('base', 'B'), turu('md', 'N', null)], ['cizim', 'cizim', 'cizim', 'pano', 'tuval', 'tablo', '']);
	eq.deepEqual(['md', 'canvas', 'base', 'excalidraw', 'png', 'home', 'toString'].map(gorunur), [true, true, true, true, false, false, false]);
});
test('çizimin resmi: koyu tema için olan önce', () => {
	const l = onizlemeler('Çizim/Taslak.excalidraw.md');
	eq.deepEqual(l[0], { yol: 'Çizim/Taslak.excalidraw.dark.svg', koyu: true });
	for (const y of ['Taslak.excalidraw.svg', 'Taslak.excalidraw.png', 'Taslak.svg', 'Taslak.png', 'Taslak.excalidraw.light.svg', 'Taslak.dark.png']) eq.ok(l.some((q) => q.yol === 'Çizim/' + y), y);
	eq.deepEqual(onizlemeler('T.excalidraw')[0]!.yol, 'T.excalidraw.dark.svg'); eq.ok(onizlemeler('Plan.md').some((q) => q.yol === 'Plan.svg'));
});
test('çizim özeti: arkasındaki not, yoksa içindeki yazılar; ham veri asla', () => {
	eq.equal(dosyaOzeti(CIZIM, 'cizim'), 'Bahçe\nSalon');
	eq.equal(dosyaOzeti(CIZIM.replace('\n# Excalidraw Data', 'Bu evin planı.\n\n# Excalidraw Data'), 'cizim'), 'Bu evin planı.');
	eq.equal(dosyaOzeti('{"type":"excalidraw","elements":[]}', 'cizim', 'excalidraw'), '');
	/* eski biçim: bölümler birinci düzeyde, çizim gizli */
	eq.equal(dosyaOzeti('---\nexcalidraw-plugin: raw\n---\n==⚠  Switch\n\n# Text Elements\nEski ^aaaaaaaa\n\n%%\n# Drawing\n```json\n{"type":"excalidraw"}\n```\n%%', 'cizim'), 'Eski');
	eq.equal(dosyaOzeti('---\nexcalidraw-plugin: parsed\n---\n==⚠ x\n\n%%\n# Excalidraw Data\n## Text Elements\n%%\n## Drawing\n```json\n{}\n```\n%%', 'cizim'), '');
});
test('pano özeti: sütunlar ve kart sayıları, arşiv ve ayar sayılmaz', () => {
	eq.equal(dosyaOzeti(PANO, 'pano'), 'Yapılacak 2\nBitti 1');
	eq.deepEqual(sutunlar([{ ad: 'A', satir: 2 }, { ad: 'B', satir: 6 }, { ad: 'Arşiv', satir: 12 }], [3, 4, 7, 13], 10), [{ ad: 'A', n: 2 }, { ad: 'B', n: 1 }]);
});
test('tuval ve tablo', () => {
	eq.equal(dosyaOzeti(JSON.stringify({ nodes: [{ type: 'text', text: '# Hedef\nbir' }, { type: 'text', text: '**iki**' }, { type: 'file', file: 'a/Ev.excalidraw.md' }, { type: 'group', label: 'Grup' }, { type: 'link', url: 'https://x.y' }], edges: [] }), 'tuval'), 'bir\niki\nEv\nGrup');
	for (const m of ['', '{', '[]', '{"nodes":5}']) eq.equal(dosyaOzeti(m, 'tuval'), '');
	eq.equal(dosyaOzeti('filters:\n  and: []\nproperties:\n  note.x:\n    displayName: Gizli\nviews:\n  - type: table\n    name: Okunacaklar\n  - type: cards\n    name: "Bitenler"\n', 'tablo'), 'Okunacaklar\nBitenler'); eq.equal(dosyaOzeti('', 'tablo'), '');
});
test('yazısı olmayan not: özellikler, yoksa kodun başı', () => {
	eq.equal(dosyaOzeti('---\nyazar: "José Saramago"\npuan: 5\ntür: [roman, distopya]\nkaynak: [[Kitaplar/Liste|liste]]\naliases:\n  - Blindness\nkonu:\n  - körlük\n  - toplum\nboş:\ncssclasses: x\n---\n', ''), 'yazar: José Saramago\npuan: 5\ntür: roman, distopya\nkaynak: liste\nkonu: körlük, toplum');
	eq.equal(dosyaOzeti('```js\n\nlet a = 1;\n  let b = 2;\n```\n', ''), 'let a = 1;\nlet b = 2;');
	eq.equal(dosyaOzeti('---\na: 1\n---\nyazı', ''), 'yazı'); eq.equal(dosyaOzeti('', ''), ''); eq.equal(dosyaOzeti('---\n---\n', ''), '');
});
test('yazma: satır çizimin ve pano ayarının önüne girer, onların metni değişmez', () => {
	for (const m of [CIZIM, PANO]) {
		const k = m === CIZIM ? '# Excalidraw Data' : '***', y = ekle(m, 'Plan', '- [ ] yeni');
		eq.ok(y.includes('## Plan\n- [ ] yeni\n\n' + m.slice(m.indexOf(k)))); eq.ok(y.startsWith(m.slice(0, m.indexOf(k)).trimEnd()));
		/* ikinci satır aynı başlığa, yine önüne */
		const z = ekle(y, 'Plan', '- [ ] iki'); eq.equal(z, y.replace('- [ ] yeni\n', '- [ ] yeni\n- [ ] iki\n'));
	}
	const w = ekle(PANO.replace(/\n/g, '\r\n'), 'Plan', '- [ ] yeni'); eq.ok(!/[^\r]\n/.test(w));
});
test('okuma: görev, harcama ve liste çizim verisine, ayara ve arşive bakmaz', () => {
	const c = CIZIM.replace('Salon ^', '- [ ] sahte\n## Harcama\n- Sahte: 50 TL\nSalon ^').replace('\n# Excalidraw Data', '- [ ] gerçek\n\n# Excalidraw Data'), g = oku(c, TR);
	eq.deepEqual(g.kutular.map((x) => gorevCoz(x.ham)!.metin), ['gerçek']); eq.equal(g.harcamalar.length, 0);
	eq.deepEqual(listeOku(PANO).map((q) => q.t), ['Ana sayfa', 'alt iş', 'Logo', 'Sunucu']);
	const q = listeOku(PANO)[0]!; eq.equal(isaretle(PANO, q, true), PANO.replace('- [ ] Ana sayfa', '- [x] Ana sayfa'));
});
test('listeye ekleme: panoda ilk sütunun sonuna, düz notta sona', () => {
	eq.equal(listeyeEkle(PANO, '- [ ] Yeni'), PANO.replace('- [ ] Logo\n', '- [ ] Logo\n- [ ] Yeni\n'));
	eq.equal(listeyeEkle('- [ ] a', '- [ ] b'), '- [ ] a\n- [ ] b\n'); eq.equal(listeyeEkle('', '- [ ] b'), '- [ ] b\n');
	const bos = '---\nkanban-plugin: board\n---\n\n%% kanban:settings\n```\n{}\n```\n%%'; eq.equal(listeyeEkle(bos, '- [ ] b'), bos.replace('---\n\n%%', '---\n- [ ] b\n\n%%'));
});
