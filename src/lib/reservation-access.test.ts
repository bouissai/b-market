import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import FaqPage from '../app/(site)/faq/page';
import SignUp from '../components/auth/sign-up';
import { PHONE_LINK } from './site-seo';

test('L’inscription distingue la validation par e-mail et l’autorisation au comptoir', () => {
	for (const fromCart of [false, true]) {
		const form = renderToStaticMarkup(createElement(SignUp, { fromCart }));
		assert.match(form, /e-mail.*mot de passe.*au comptoir.*autorisation/);
		assert.match(form, /href="\/faq#retrait"/);
		assert.equal(form.includes('retrouver votre panier'), fromCart);
	}
});

test('L’aide à la réservation indique les étapes d’accès, le téléphone et le retrait séparé des poulets rôtis', () => {
	const faq = renderToStaticMarkup(createElement(FaqPage));
	const section = faq.split('id="retrait"')[1].split('</section>')[0];
	assert.match(section, /href="\/auth".*e-mail.*Au comptoir.*autoriser/);
	assert.ok(section.includes(`href="${PHONE_LINK}"`));
	assert.match(faq, /avis de retrait.*heures d’ouverture/);
	assert.match(faq, /href="\/rotisserie".*séparé du panier/);
});
