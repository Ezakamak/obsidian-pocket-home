import test from 'node:test';
import eq from 'node:assert/strict';
import { fcKlasorleri, fullCalendar, kuralGunleri, taskNotes, tnAyari, tnIsaretle, tnIz } from '../src/veri/gorev_not.ts';

const A = tnAyari({}), tn = (f: Record<string, unknown>, a = A) => taskNotes(f, 'Dosya adı', a);
/** 2027 yılının, verilen kurala uyan günleri; baştan n tane. */
const gunler = (f: (g: string) => boolean, n: number, yil = 2027): string[] => { const o: string[] = []; for (let i = 0; o.length < n && i < 1500; i++) { const g = new Date(Date.UTC(yil, 0, 1 + i)).toISOString().slice(0, 10); if (f(g)) o.push(g); } return o; };

test('TaskNotes: varsayılan ayar', () => {
	const x = tn({ tags: ['task'], title: 'Sunum', status: 'open', priority: 'high', due: '2027-02-03', scheduled: '2027-02-01T09:00' })!;
	eq.deepEqual([x.metin, x.durum, x.gunler, x.gec, x.oncelik, x.tekrar], ['Sunum', 'acik', [{ g: '2027-02-01', s: '09:00', b: '', son: false }, { g: '2027-02-03', s: '', b: '', son: true }], '2027-02-03', 2, false]);
	eq.equal(tn({ tags: 'task, ev', due: '2027-02-03' })!.metin, 'Dosya adı'); eq.ok(tn({ tags: '#task/iş', due: '2027-02-03' }));
	eq.equal(tn({ tags: ['task'], status: 'done', due: '2027-02-03' })!.durum, 'bitti');
	for (const f of [{ tags: ['not'], due: '2027-02-03' }, { tags: ['task'] }, { tags: ['task'], due: '2027-02-31' }, { tags: ['task', 'archived'], due: '2027-02-03' }, { due: '2027-02-03' }, { tags: null, due: null }]) eq.equal(tn(f), null, JSON.stringify(f));
	eq.equal(tn({ tags: ['task'], due: new Date(Date.UTC(2027, 1, 3)) })!.gec, '2027-02-03');
});
test('TaskNotes: kendi alanları, özellikle tanıma, kendi durumları', () => {
	const a = tnAyari({ taskIdentificationMethod: 'property', taskPropertyName: 'tür', taskPropertyValue: 'görev', defaultTaskStatus: 'yeni', fieldMapping: { due: 'bitiş', status: 'durum', completedDate: 'bitti', archiveTag: 'arşiv' }, customStatuses: [{ value: 'yeni', isCompleted: false, order: 1 }, { value: 'tamam', isCompleted: true, order: 3 }, { value: 'kapandı', isCompleted: true, order: 2 }], customPriorities: [{ value: 'az', weight: 1 }, { value: 'orta', weight: 2 }, { value: 'çok', weight: 3 }], excludedFolders: 'Eski, /Arşiv/' });
	eq.deepEqual(a.atla, ['Eski', 'Arşiv']);
	const f: Record<string, unknown> = { tür: ['görev'], bitiş: '2027-02-03', durum: 'yeni', priority: 'çok', başka: 1 };
	eq.deepEqual([tn(f, a)!.gec, tn(f, a)!.oncelik, tn({ ...f, durum: 'kapandı' }, a)!.durum, tn({ ...f, tür: 'x' }, a)], ['2027-02-03', 2, 'bitti', null]);
	eq.equal(tnIsaretle(f, a, true, '2027-01-05'), true); eq.deepEqual(f, { tür: ['görev'], bitiş: '2027-02-03', durum: 'tamam', priority: 'çok', başka: 1, bitti: '2027-01-05' });
	eq.equal(tnIsaretle(f, a, false, '2027-01-05'), true); eq.deepEqual(f, { tür: ['görev'], bitiş: '2027-02-03', durum: 'yeni', priority: 'çok', başka: 1 });
	const b = tnAyari({ customStatuses: [{ value: 'false', isCompleted: false }, { value: 'true', isCompleted: true }], defaultTaskStatus: 'false' }), g: Record<string, unknown> = { tags: ['task'], due: '2027-02-03', status: false };
	eq.equal(tn(g, b)!.durum, 'acik'); tnIsaretle(g, b, true, '2027-01-05'); eq.deepEqual([g.status, tn(g, b)!.durum], [true, 'bitti']);
});
test('TaskNotes: yinelenen görev yalnız planlanan gününde, burada işaretlenmez', () => {
	const f = { tags: ['task'], recurrence: 'DTSTART:20270201;FREQ=DAILY', scheduled: '2027-02-03', due: '2027-02-10', complete_instances: ['2027-02-02'] };
	eq.deepEqual([tn(f)!.gunler.map((x) => x.g), tn(f)!.gec, tn(f)!.durum, tn(f)!.tekrar], [['2027-02-03'], '2027-02-03', 'acik', true]);
	eq.equal(tn({ ...f, complete_instances: ['2027-02-03'] })!.durum, 'bitti'); eq.equal(tn({ ...f, skipped_instances: ['2027-02-03'] }), null); eq.equal(tnIsaretle({ ...f }, A, true, '2027-01-05'), false);
});
test('TaskNotes: geri alınca önceki durum ve gün döner', () => {
	const a = tnAyari({ customStatuses: [{ value: 'open' }, { value: 'in-progress' }, { value: 'done', isCompleted: true }, { value: 'cancelled', isCompleted: true }] });
	for (const [f0, ok] of [[{ status: 'in-progress' }, true], [{}, true], [{ status: 'cancelled', completedDate: '2026-12-01' }, false]] as [Record<string, unknown>, boolean][]) {
		const ilk = { tags: ['task'], due: '2027-02-03', ...f0 }, f: Record<string, unknown> = { ...ilk }, iz = tnIz(f, a);
		eq.equal(tnIsaretle(f, a, ok, '2027-01-05'), true); eq.equal(f.status, ok ? 'done' : 'open'); eq.equal(tnIsaretle(f, a, !ok, '2027-01-05', iz), true); eq.deepEqual(f, ilk);
	}
	/* saklanan durum istenene uymuyorsa olağan yol */
	const f: Record<string, unknown> = { tags: ['task'], due: '2027-02-03', status: 'done' }; tnIsaretle(f, a, false, '2027-01-05', ['done', undefined]); eq.equal(f.status, 'open');
});
test('TaskNotes: bozuk ayar varsayılana döner', () => { for (const a of [null, 5, 'x', { customStatuses: 'x', fieldMapping: 3, excludedFolders: 7 }, { customStatuses: [null, {}] }]) eq.deepEqual([tnAyari(a).bitti, tnAyari(a).etiket, tnAyari(a).alanlar.due], [['done'], 'task', 'due']); });

test('Full Calendar: tek, tam gün, günlere yayılan', () => {
	const x = fullCalendar({ title: 'Diş', date: '2027-02-03', startTime: '10:00', endTime: '11:30', allDay: false }, 'd')!;
	eq.deepEqual([x.tur, x.metin, x.durum, x.gunler], ['etkinlik', 'Diş', 'acik', [{ g: '2027-02-03', s: '10:00', b: '11:30', son: false }]]);
	/* tırnaksız saat YAML'da 60 tabanlı sayı olabilir */
	eq.deepEqual(fullCalendar({ date: '2027-02-03', startTime: 600, endTime: '2:30 PM' }, 'Ad')!.gunler, [{ g: '2027-02-03', s: '10:00', b: '14:30', son: false }]);
	eq.deepEqual(fullCalendar({ title: 'Tatil', date: '2027-02-03', endDate: '2027-02-06', allDay: true }, 'd')!.gunler.map((g) => g.g), ['2027-02-03', '2027-02-04', '2027-02-05']);
	eq.deepEqual(fullCalendar({ title: 'Gece', date: '2027-02-27', endDate: '2027-02-28', startTime: '22:00', endTime: '01:00' }, 'd')!.gunler.map((g) => [g.g, g.s, g.b]), [['2027-02-27', '22:00', ''], ['2027-02-28', '', '01:00']]);
	eq.equal(fullCalendar({ title: 'Bitti', date: '2027-02-03', allDay: true, completed: '2027-02-03T10:00' }, 'd')!.durum, 'bitti'); eq.equal(fullCalendar({ title: 'a' }, 'd'), null); eq.equal(fullCalendar({ title: 'a', date: 'bozuk' }, 'd'), null);
	eq.deepEqual(fcKlasorleri({ calendarSources: [{ type: 'local', directory: 'Etkinlik/' }, { type: 'ical', url: 'x' }, null] }), ['Etkinlik']); eq.deepEqual(fcKlasorleri(null), []);
});
test('Full Calendar: yinelenen', () => {
	const x = fullCalendar({ title: 'Ders', type: 'recurring', daysOfWeek: ['R', 'U'], startTime: '18:00', endTime: '19:00', startRecur: '2027-01-05', endRecur: '2027-01-17' }, 'd')!;
	eq.deepEqual([gunler(x.olur!, 9), x.s, x.b, x.gunler], [['2027-01-07', '2027-01-10', '2027-01-14'], '18:00', '19:00', []]);
	eq.equal(fullCalendar({ type: 'recurring', daysOfWeek: [] }, 'd'), null);
	const r = fullCalendar({ title: 'a', type: 'rrule', startDate: '2027-01-04', rrule: 'DTSTART:20270104T000000Z\nRRULE:FREQ=WEEKLY;BYDAY=MO,WE', skipDates: ['2027-01-06'], allDay: true }, 'd')!;
	eq.deepEqual(gunler(r.olur!, 3), ['2027-01-04', '2027-01-11', '2027-01-13']);
	eq.deepEqual(fullCalendar({ title: 'a', type: 'rrule', startDate: '2027-01-04', rrule: 'FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO', allDay: true }, 'd')!.gunler.map((g) => g.g), ['2027-01-04']);
});
test('yineleme kuralı', () => {
	for (const [bas, k, l] of [
		['2027-01-30', 'FREQ=DAILY;INTERVAL=3', ['2027-01-30', '2027-02-02', '2027-02-05']],
		['2027-01-04', 'FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,FR', ['2027-01-04', '2027-01-08', '2027-01-18', '2027-01-22']],
		['2027-01-06', 'FREQ=WEEKLY', ['2027-01-06', '2027-01-13']],
		['2027-01-31', 'FREQ=MONTHLY', ['2027-01-31', '2027-03-31', '2027-05-31']],
		['2027-01-01', 'FREQ=MONTHLY;BYDAY=2TU', ['2027-01-12', '2027-02-09', '2027-03-09']],
		['2027-01-01', 'FREQ=MONTHLY;BYDAY=-1FR', ['2027-01-29', '2027-02-26', '2027-03-26']],
		['2027-01-01', 'FREQ=MONTHLY;BYMONTHDAY=-1', ['2027-01-31', '2027-02-28', '2027-03-31']],
		['2026-02-03', 'FREQ=YEARLY', ['2027-02-03', '2028-02-03']],
		['2027-01-04', 'FREQ=YEARLY;BYMONTH=2,5;BYMONTHDAY=3', ['2027-02-03', '2027-05-03', '2028-02-03']],
	] as const) eq.deepEqual(gunler(kuralGunleri(bas, k)!, l.length), l, k);
	eq.deepEqual(gunler(kuralGunleri('2027-01-04', 'FREQ=DAILY;COUNT=3')!, 9), ['2027-01-04', '2027-01-05', '2027-01-06']);
	eq.deepEqual(gunler(kuralGunleri('2027-01-04', 'FREQ=WEEKLY;BYDAY=MO;UNTIL=20270118T235959Z')!, 9), ['2027-01-04', '2027-01-11', '2027-01-18']);
	for (const k of ['', 'bozuk', 'FREQ=HOURLY', 'FREQ=YEARLY;BYWEEKNO=5', 'FREQ=WEEKLY;BYDAY=XX']) eq.equal(kuralGunleri('2027-01-04', k), null, k);
});
