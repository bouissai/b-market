import { prisma } from '../src/lib/prisma';
import { suggestions } from '../src/lib/article-suggestions';
import { publishSuggestions } from '../src/services/articleSuggestions';

async function main() {
	const args = process.argv.slice(2);
	const apply = args[0] === '--publish';
	const ids = apply ? args.slice(1) : args;
	if (ids.some(id => !suggestions.some(s => s.id === id)))
		throw Error('Sélection inconnue.');
	const choices = suggestions
		.filter(s => !ids.length || ids.includes(s.id))
		.map(({ id, price }) => ({ id, price }));
	const result = await publishSuggestions(prisma, choices, !apply);
	if (result.preview) {
		console.log('Simulation. Aucune modification du catalogue.');
		console.table(
			result.preview.map(({ name, price, unit }) => ({ name, price, unit })),
		);
	} else console.log(result.added, 'nouveaux produits.');
	console.log(result.skipped, 'produits déjà présents.');
}
main()
	.catch(error => {
		console.error(
			error instanceof Error && error.message === 'Sélection inconnue.'
				? error.message
				: 'Vérifiez la base et les rayons avant de relancer la sélection.',
		);
		process.exitCode = 1;
	})
	.finally(() => prisma.$disconnect());
