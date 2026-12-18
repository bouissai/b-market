import test from 'node:test';
import assert from 'node:assert/strict';
import { mapsHours } from './maps-hours';
import {
	openingStatus,
	HOURS,
	parisClock,
	regularHours,
	calendarDay,
	openingWeek,
	type Calendar,
} from './opening-hours';
import { localBusiness } from './site-seo';

test('Les horaires publics, le balisage local et la pause correspondent à la boutique', () => {
	assert.deepEqual(HOURS, [
		{ opens: '09:00', closes: '12:30' },
		{ opens: '15:30', closes: '19:00' },
	]);
	assert.deepEqual(
		localBusiness.openingHoursSpecification.map(s => s.opens),
		['09:00', '15:30'],
	);
	assert.equal(
		localBusiness.openingHoursSpecification[0].dayOfWeek.includes('Monday'),
		false,
	);
	assert.deepEqual(regularHours(1), []);
	assert.deepEqual(regularHours(calendarDay('2026-12-24', 0).index), HOURS);
	for (const [time, isOpen] of [
		['08:59', false],
		['09:00', true],
		['12:29', true],
		['12:30', false],
		['15:29', false],
		['15:30', true],
		['18:59', true],
		['19:00', false],
	] as const)
		assert.equal(
			openingStatus(new Date('2026-12-24T' + time + ':00+01:00')).open,
			isOpen,
			time,
		);
	assert.equal(parisClock(new Date('2026-07-26T22:00:00Z')).day, '2026-07-27');
});

test('Les exceptions datées de la fiche Bouissa priment sur les horaires habituels', () => {
	const date = { day: 24, month: 12, year: 2026 };
	const open = { date, hour: 11 };
	const close = { date, hour: 14, minute: 30 };
	const raw = {
		googleMapsUri: 'https://maps.google.com/?cid=16162639084201931500',
		currentOpeningHours: { periods: [{ open, close }] },
	};
	const hours = mapsHours(raw, '2026-12-18');
	assert.ok(hours);
	assert.deepEqual(hours['2026-12-24'], [{ opens: '11:00', closes: '14:30' }]);
	assert.deepEqual(hours['2026-12-23'], []);
	assert.equal(
		openingStatus(new Date('2026-12-18T10:00:00Z'), hours).label,
		'Ouvre jeudi à 11 h',
	);
	assert.equal(
		openingStatus(new Date('2026-12-24T12:30:00Z'), hours).open,
		true,
	);
	for (const data of [
		{},
		null,
		{ ...raw, googleMapsUri: 'https://maps.google.com/?cid=0' },
		{ ...raw, currentOpeningHours: { periods: [{ open }] } },
		{
			...raw,
			currentOpeningHours: { periods: [{ open: close, close: open }] },
		},
	]) {
		assert.equal(mapsHours(data, '2026-12-18'), null);
	}
	assert.equal(mapsHours(raw, '2026-12-25'), null);
});

test('À minuit, une semaine incomplète est remplacée sans perdre les jours fermés', () => {
	const yesterday = '2026-12-18';
	const today = '2026-12-19';
	const closedWeek = mapsHours(
		{
			googleMapsUri: 'https://maps.google.com/?cid=16162639084201931500',
			currentOpeningHours: { periods: [] },
		},
		yesterday,
	);
	assert.ok(closedWeek);
	assert.equal(openingWeek(yesterday, closedWeek).live, closedWeek);
	const { days, live } = openingWeek(today, closedWeek);
	assert.equal(live, undefined);
	assert.equal(days.length, 7);
	assert.equal(days[0].date, today);
	assert.equal(days[6].date, '2026-12-25');
	assert.equal(openingWeek(today).live, undefined);
	const newWeek: Calendar = { ...closedWeek, '2026-12-25': HOURS };
	assert.equal(openingWeek(today, newWeek).live, newWeek);
	delete newWeek['2026-12-22'];
	assert.equal(openingWeek(today, newWeek).live, undefined);
});
