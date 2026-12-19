import { createHmac, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { clientKey } from '@/lib/request-policy';
import { counters, eligibleTraffic, origins, sections } from '@/lib/audience';
import { calendarDay, parisClock } from '@/lib/opening-hours';
import { prisma } from '@/lib/prisma';

const schema = z
	.object({
		page: z.enum(Object.keys(sections) as (keyof typeof sections)[]),
		source: z.enum(Object.keys(origins) as (keyof typeof origins)[]),
	})
	.strict();
let current = '';
let salt = randomBytes(32);
const lastSeen = new Map<string, number>();
let lastPurge = '';
function rotate(day: string) {
	current = day;
	lastSeen.clear();
	salt = randomBytes(32);
}
// Jamais de clé visiteur persistée. Le changement de date coupe toute session.
const rotation = setInterval(() => {
	if (current && parisClock(new Date()).day !== current) rotate('');
}, 60000);
rotation.unref();

const done = () => new Response(null, { status: 204 });
export async function POST(request: Request) {
	if (
		!eligibleTraffic(request.headers) ||
		Number(request.headers.get('content-length')) > 200
	)
		return done();
	const address = clientKey(
		request.headers,
		process.env.TRUST_PROXY === 'true',
	);

	const input = schema.safeParse(await request.json().catch(() => null));
	if (!input.success) return done();
	const now = new Date(),
		{ day } = parisClock(now);
	if (day !== current) rotate(day);
	const key = createHmac('sha256', salt).update(address).digest('hex');
	const last = lastSeen.get(key),
		minute = Math.floor(now.getTime() / 60000);
	if (last === undefined && lastSeen.size >= 50000) return done();
	const metrics = counters(
		input.data,
		request.headers.get('user-agent') ?? '',
		minute,
		last,
	);
	lastSeen.set(key, minute);
	try {
		const purge = lastPurge !== day;
		await prisma.$transaction([
			...metrics.map(metric =>
				prisma.audienceCount.upsert({
					where: { day_metric: { day, metric } },
					create: { day, metric, count: 1 },
					update: { count: { increment: 1 } },
				}),
			),
			...(purge
				? [
						prisma.audienceCount.deleteMany({
							where: { day: { lt: calendarDay(day, -364).date } },
						}),
					]
				: []),
		]);
		if (purge) lastPurge = day;
	} catch {
		if (lastSeen.get(key) === minute) {
			if (last === undefined) lastSeen.delete(key);
			else lastSeen.set(key, last);
		}
		console.error('Compteur de fréquentation indisponible.');
	}
	return done();
}
