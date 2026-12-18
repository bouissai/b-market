// Ce numéro est aussi vérifié par l’API à l’envoi d’une demande de réservation.
export const CGV_DATE = '2026-12-18';
export const CGV_VERSION = CGV_DATE + '-2';

// Adresse du prestataire du VPS, distincte de l'emplacement du serveur.
const ionos = {
	name: 'IONOS SARL',
	address: '7 place de la Gare, BP 70109, 57200 Sarreguemines Cedex, France',
	phone: '09 70 80 89 11',
	website: 'https://www.ionos.fr/terms-gtc/terms-imprint/',
};

function website(value?: string) {
	if (!value?.startsWith('https://') || !URL.canParse(value)) return null;
	const url = new URL(value);
	return url.protocol === 'https:' && !url.username && !url.password
		? url.href
		: null;
}

// Informations publiques lues à la requête sur le serveur. Voir docs/conformite.md.
export function getLegalDetails() {
	const hostName = process.env.LEGAL_HOST_NAME?.trim();
	const hostAddress = process.env.LEGAL_HOST_ADDRESS?.trim();
	const hostPhone = process.env.LEGAL_HOST_PHONE?.trim();
	const mediatorName = process.env.LEGAL_MEDIATOR_NAME?.trim();
	const mediatorAddress = process.env.LEGAL_MEDIATOR_ADDRESS?.trim();
	const mediatorWebsite = website(process.env.LEGAL_MEDIATOR_URL?.trim());

	// Une personnalisation partielle ne doit pas mélanger deux prestataires.
	let host = null;
	if (!hostName && !hostAddress && !hostPhone) {
		host = ionos;
	} else if (hostName && hostAddress && hostPhone) {
		host = {
			name: hostName,
			address: hostAddress,
			phone: hostPhone,
			website: null,
		};
	}

	return {
		director:
			process.env.LEGAL_PUBLICATION_DIRECTOR?.trim() || 'Hassan Bouissa',
		editor: process.env.LEGAL_EDITOR?.trim(),
		qualification: process.env.LEGAL_QUALIFICATION?.trim(),
		producerId: process.env.LEGAL_REP_ID?.trim(),
		host,
		storage: process.env.LEGAL_STORAGE_PROVIDERS?.trim(),
		mediator:
			mediatorName && mediatorAddress && mediatorWebsite
				? {
						name: mediatorName,
						address: mediatorAddress,
						website: mediatorWebsite,
					}
				: null,
		transfers: process.env.LEGAL_DATA_TRANSFERS?.trim(),
		dpo: process.env.LEGAL_DPO_CONTACT?.trim(),
	};
}
