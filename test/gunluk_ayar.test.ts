import test from 'node:test';
import eq from 'node:assert/strict';
import { gunlukAyar } from '../src/veri/gunluk_ayar.ts';

const OZ = { folder: ' Günlük ', format: 'DD-MM-YYYY', template: 'Şablon' }, D = { enabled: true, folder: ' Zaman/Gün Notları ', format: 'YYYY/MM/YYYY-MM-DD', template: 'Şablonlar/Gün' }, B = { klasor: 'Zaman/Gün Notları', bicim: 'YYYY/MM/YYYY-MM-DD', sablon: 'Şablonlar/Gün', pn: true }, C = { klasor: 'Günlük', bicim: 'DD-MM-YYYY', sablon: 'Şablon', pn: false };
test('Periodic Notes günlüğü yönetiyorsa onun ayarı geçerli', () => { eq.deepEqual(gunlukAyar({ settings: { daily: D, weekly: { enabled: true } } }, OZ), B); eq.deepEqual(gunlukAyar({ settings: { daily: { ...D, enabled: false } } }, OZ), C); });
test('1.0 denemesi: seçili takvim kümesi, ayar svelte deposunda', () => {
	const s = { activeCalendarSet: 'iş', calendarSets: [{ id: 'ev', day: { enabled: true, folder: 'X', format: '' } }, { id: 'iş', day: { enabled: true, folder: D.folder, format: D.format, templatePath: D.template } }] };
	eq.deepEqual(gunlukAyar({ settings: s }, OZ), B);
	let acik = 0; eq.deepEqual(gunlukAyar({ settings: { subscribe(f: (v: unknown) => void) { acik++; f(s); return () => { acik--; }; } } }, OZ), B); eq.equal(acik, 0);
	eq.deepEqual(gunlukAyar({ settings: { calendarSets: [{ id: 'a', day: { enabled: true } }] } }, OZ), { klasor: '', bicim: 'YYYY-MM-DD', sablon: '', pn: true });
	/* yükseltince eski "daily" kaydı durur: geçerli olan seçili kümedir, kapalıysa çekirdek ayar */
	const eski = { enabled: true, folder: 'Eski klasör', format: '' };
	eq.deepEqual(gunlukAyar({ settings: { ...s, daily: eski } }, OZ), B); eq.deepEqual(gunlukAyar({ settings: { daily: eski, activeCalendarSet: 'a', calendarSets: [{ id: 'a', day: { enabled: false, folder: 'X' } }] } }, OZ), C); eq.deepEqual(gunlukAyar({ settings: { daily: D, calendarSets: [] } }, OZ), B);
	eq.deepEqual(gunlukAyar({ settings: { ...s, activeCalendarSet: 'yok', calendarSets: [{ id: 'a', day: { enabled: false } }] } }, OZ), C);
});
test('eksik ya da bozuk ayar çekirdeğe döner, hata vermez', () => {
	const hata = console.error; console.error = () => {};
	for (const p of [null, undefined, {}, { settings: null }, { settings: { daily: 5, calendarSets: 'x' } }, { settings: { subscribe() { throw Error('x'); } } }]) eq.deepEqual(gunlukAyar(p, OZ), C);
	console.error = hata;
	eq.deepEqual(gunlukAyar(null, undefined), { klasor: '', bicim: 'YYYY-MM-DD', sablon: '', pn: false });
	eq.deepEqual(gunlukAyar({ settings: { daily: { enabled: true, folder: 5, format: null } } }, OZ), { klasor: '', bicim: 'YYYY-MM-DD', sablon: '', pn: true });
});
