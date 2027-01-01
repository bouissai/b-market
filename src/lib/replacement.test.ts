import test from 'node:test';
import assert from 'node:assert/strict';
import {
	decisionInput,
	editOrderInput,
	proposalInput,
	replacementDecisionInput,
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

test('Pour un remplacement à la pièce, seule une quantité entière est acceptée', () => {
	const poultry = {
		...proposal,
		name: 'Pintade fermière Label Rouge',
		unit: 'pièce',
		quantity: 2,
	};
	const valid = (change: object) =>
		proposalInput.safeParse({
			expectedVersion,
			proposal: { ...poultry, ...change },
		}).success;
	assert.ok(valid({}));
	assert.ok(!valid({ quantity: 1.5 }));
	assert.ok(!valid({ birdCount: 1 }));
});
