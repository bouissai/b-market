import { getLegalDetails } from '../src/lib/legal';

// Commande de contrôle volontaire. Aucun affichage des valeurs ni appel réseau.
const { host, mediator } = getLegalDetails();
const fields = [
	...(!host
		? ['LEGAL_HOST_NAME', 'LEGAL_HOST_ADDRESS', 'LEGAL_HOST_PHONE']
		: []),
	'LEGAL_MEDIATOR_NAME',
	'LEGAL_MEDIATOR_ADDRESS',
	'LEGAL_MEDIATOR_URL',
	'LEGAL_QUALIFICATION',
	'LEGAL_DATA_TRANSFERS',
];
const missing = fields.filter(key => !process.env[key]?.trim());

for (const key of missing) {
	console.error(`Renseigner ${key}.`);
}
if (!mediator && !missing.some(key => key.startsWith('LEGAL_MEDIATOR_'))) {
	console.error(
		'Vérifier LEGAL_MEDIATOR_URL. Utiliser une adresse HTTPS sans identifiants.',
	);
}

if (missing.length || !mediator) {
	console.error(
		'Informations légales incomplètes. Consulter docs/conformite.md.',
	);
	process.exitCode = 1;
} else {
	console.log(
		'Champs principaux renseignés. Vérifier les justificatifs et les obligations conditionnelles dans docs/conformite.md.',
	);
}
