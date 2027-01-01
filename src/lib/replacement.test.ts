import test from 'node:test';
import assert from 'node:assert/strict';
import {
	decisionInput,
	editOrderInput,
	proposalInput,
	replacementDecisionInput,
	replacementName,
} from './reservation';

const expectedVersion = '2027-01-01T10:00:00.001Z';
const proposal = {
	itemId: 'ligne',
	articleId: 'bifteck',
	name: ' Bifteck dans la poire ',
	message: 'Ce morceau vous convient-il ?',
	unit: 'kg',
	price: 24.9,
	quantity: 0.75,
};

test('Un remplacement porte sur une ligne, avec une unité et un tarif TTC précis', () => {
	const input = { expectedVersion, proposal };
	assert.equal(
		proposalInput.parse(input).proposal.name,
		'Bifteck dans la poire',
	);
	assert(!editOrderInput.safeParse(input).success);
	for (const change of [
		{ name: '   ' },
		{ itemId: '' },
		{ unit: '' },
		{ price: 0 },
		{ price: 1.123 },
		{ price: Infinity },
		{ quantity: 0.3 },
		{ quantity: 100 },
		{ message: 'x'.repeat(501) },
		{ totalWith: 0 },
		{ birdCount: 1.5 },
	])
		assert(
			!proposalInput.safeParse({
				...input,
				proposal: { ...proposal, ...change },
			}).success,
		);
});

test('Les trois décisions désignent la proposition et sa version, sans prix fourni par le client', () => {
	for (const decision of ['replace', 'remove', 'cancel']) {
		const input = { decision, expectedVersion, replacementId: 'offre' };
		assert(replacementDecisionInput.safeParse(input).success);
		assert(!decisionInput.safeParse(input).success);
		for (const change of [
			{ replacementId: '' },
			{ expectedVersion: undefined },
			{ price: 0.01 },
			{ decision: 'accept' },
			{ decision: 'decline' },
		])
			assert(
				!replacementDecisionInput.safeParse({ ...input, ...change })
					.success,
			);
	}
});

test('Une proposition de volaille entière précise le nombre de pièces et un poids suffisant', () => {
	const bird = { name: 'Poulet entier', unit: 'kg' };
	const proposed = { ...proposal, name: bird.name, quantity: 2.5 };
	assert.equal(replacementName(proposed, bird), null);
	assert.equal(replacementName({ ...proposed, birdCount: 3 }, bird), null);
	assert.equal(
		replacementName({ ...proposed, birdCount: 2 }, bird),
		'Poulet entier · 2 pièces',
	);
	assert.equal(replacementName({ ...proposed, birdCount: 1 }, proposal), null);
});
