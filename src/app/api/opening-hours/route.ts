import { parisClock, type Calendar } from '@/lib/opening-hours';
import { mapsHours } from '@/lib/maps-hours';

let today = '';
let calls = 0;
let pending: Promise<Calendar | null> | undefined;
async function lookup(key: string, id: string, date: string) {
	const response = await fetch(
		'https://places.googleapis.com/v1/places/' +
			encodeURIComponent(id) +
			'?languageCode=fr',
		{
			cache: 'no-store',
			signal: AbortSignal.timeout(2500),
			redirect: 'error',
			headers: {
				'X-Goog-Api-Key': key,
				'X-Goog-FieldMask':
					'currentOpeningHours,googleMapsUri,attributions',
			},
		},
	);
	return response.ok ? mapsHours(await response.json(), date) : null;
}

// Une seule requête simultanée, sans conservation des données Maps.
// La limite locale complète le quota à définir dans la console Google Cloud.
export async function GET() {
	const { GOOGLE_MAPS_API_KEY: key, GOOGLE_PLACE_ID: id } = process.env;
	const { day } = parisClock(new Date());
	if (today !== day) {
		calls = 0;
		today = day;
	}
	if (!pending && key && id && calls < 24) {
		calls++;
		pending = lookup(key, id, day)
			.catch(() => null)
			.finally(() => {
				pending = undefined;
			});
	}
	return Response.json(
		{ calendar: (await pending) ?? null },
		{ headers: { 'Cache-Control': 'private, no-store' } },
	);
}
