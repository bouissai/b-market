// Exécuter avec tsx sur une base vide préparée par prisma db push --skip-generate.
// NODE_ENV=test ALLOW_MFA_TEST=1 et DATABASE_URL de la forme
// postgresql://bm_mfa_fixture@localhost:55236/bm_mfa_test?host=/private/tmp/bm_mfa_test.XXXXXXXX
// Le répertoire est privé et temporaire. Détruire le cluster jetable après le test.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { lstatSync } from 'node:fs';
import { mock } from 'node:test';
import { hash } from 'bcryptjs';
import nodemailer from 'nodemailer';
import { TOTP } from 'otpauth';
import { prisma } from '../src/lib/prisma';
import {
	digest,
	newSecret,
	rememberedAdminSeconds,
} from '../src/lib/auth-security';
import { authorizeAdmin, beginAdminEnrollment } from '../src/services/adminMfa';
import { LoginStep } from '../src/services/loginCode';
import { verifyPassword } from '../src/services/loginPassword';
import { activatePassword, sendAccountLink } from '../src/services/userService';

let stage = 'autorisation et socket local';

function guard() {
	const { ALLOW_MFA_TEST, NODE_ENV, DATABASE_URL } = process.env;
	assert.equal(ALLOW_MFA_TEST, '1');
	assert.equal(NODE_ENV, 'test');
	const match =
		/^postgresql:\/\/bm_mfa_fixture@localhost:55236\/bm_mfa_test\?host=(\/private\/tmp\/bm_mfa_test\.[A-Za-z0-9_]{8})$/.exec(
			DATABASE_URL ?? '',
		);
	assert.ok(match);
	const dir = lstatSync(match[1]);
	assert.ok(
		dir.isDirectory() &&
			dir.uid === process.getuid?.() &&
			(dir.mode & 0o077) === 0,
	);
	assert.ok(lstatSync(match[1] + '/.s.PGSQL.55236').isSocket());
	return match[0];
}

async function main() {
	const database = guard();
	// Ne réutiliser aucun identifiant ni transport de l'environnement du poste.
	Object.assign(process.env, {
		NODE_ENV: 'test',
		DATABASE_URL: database,
		AUTH_URL: 'http://127.0.0.1:3000',
		AUTH_SECRET: randomBytes(32).toString('hex'),
		ADMIN_MFA_KEY: randomBytes(32).toString('hex'),
		EMAIL_SERVER_HOST: 'smtp.invalid',
		EMAIL_SERVER_PORT: '465',
		EMAIL_SERVER_USER: 'simulation',
		EMAIL_SERVER_PASSWORD: 'simulation',
		EMAIL_FROM: 'test@example.test',
		RECIPIENT_EMAIL: 'test@example.test',
	});
	const mailbox = new Map<string, string>();
	mock.method(nodemailer, 'createTransport', () => ({
		async sendMail(message: { to: string; text: string }) {
			assert.ok(message.to.endsWith('@example.test'));
			mailbox.set(message.to, message.text);
		},
	}));

	stage = 'vérification de la base jetable';
	try {
		const [local] = await prisma.$queryRaw<{ ok: boolean }[]>`
			SELECT current_database() = 'bm_mfa_test' AND current_user = 'bm_mfa_fixture'
				AND inet_server_addr() IS NULL AND current_setting('listen_addresses') = '' AS ok
		`;
		assert.ok(local.ok);
		assert.equal(await prisma.user.count(), 0);

		type Account = NonNullable<Awaited<ReturnType<typeof verifyPassword>>>;
		type Setup = Awaited<ReturnType<typeof beginAdminEnrollment>>;
		type Step = LoginStep['code'];
		const refused = (attempt: Promise<unknown>, code: Step) =>
			assert.rejects(
				attempt,
				err => err instanceof LoginStep && err.code === code,
			);

		async function once(attempt: () => Promise<unknown>, refusal: Step) {
			const results = await Promise.allSettled([attempt(), attempt()]);
			assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
			const denied = results.find(r => r.status === 'rejected');
			assert.ok(
				denied?.reason instanceof LoginStep &&
					denied.reason.code === refusal,
			);
		}

		// Fixer l’horloge de validation pour que le test ne dépende pas du passage
		// réel à un nouveau pas de trente secondes.
		let now = Date.now();
		mock.method(Date, 'now', () => now);
		const tick = () => {
			now += 30_000;
		};
		const otp = (setup: Setup, offset = 0) =>
			new TOTP({ secret: setup.secret }).generate({
				timestamp: now + offset * 30_000,
			});
		const confirmation = (setup: Setup) => ({
			enrollmentToken: setup.token,
			totp: otp(setup),
		});
		function wrongCode(setup: Setup) {
			const valid = [-1, 0, 1].map(offset => otp(setup, offset));
			return ['000000', '000001', '000002', '000003'].find(
				c => !valid.includes(c),
			)!;
		}
		async function fixture(email: string) {
			const password = newSecret();
			await prisma.user.create({
				data: {
					email,
					emailVerified: new Date(),
					isAdmin: true,
					firstname: 'Test',
					lastname: 'MFA',
					password: await hash(password, 4),
				},
			});
			const user = await verifyPassword(email, password);
			assert.ok(user?.isAdmin);
			return { user, password };
		}
		async function enroll(user: Account) {
			await refused(authorizeAdmin(user, {}), 'setup_email');
			const loginCode = mailbox.get(user.email)?.match(/^\d{8}$/m)?.[0];
			assert.ok(loginCode);
			const incorrect = loginCode === '00000000' ? '00000001' : '00000000';
			await refused(
				beginAdminEnrollment(user, { loginCode: incorrect }),
				'code_failed',
			);
			const setup = await beginAdminEnrollment(user, { loginCode });
			await refused(
				beginAdminEnrollment(user, { loginCode }),
				'code_failed',
			);
			return setup;
		}

		stage = 'inscription par courriel simulé et isolation des comptes';
		const { user, password } = await fixture('principal@example.test');
		const { user: other } = await fixture('second@example.test');
		const where = { userId: user.id };
		const active = () => prisma.adminMfa.findUniqueOrThrow({ where });
		const sessions = () => prisma.session.count({ where });
		const setup = await enroll(user);
		const second = await enroll(other);
		await refused(
			authorizeAdmin(other, confirmation(setup)),
			'setup_expired',
		);
		await prisma.adminEnrollment.update({
			where: { userId: other.id },
			data: { expiresAt: new Date(now - 1) },
		});
		await refused(
			authorizeAdmin(other, confirmation(second)),
			'setup_expired',
		);
		await refused(
			authorizeAdmin(user, {
				...confirmation(setup),
				remember: 'yes',
				totp: wrongCode(setup),
			}),
			'mfa_failed',
		);
		assert.equal(
			(await prisma.adminEnrollment.findUniqueOrThrow({ where })).attempts,
			1,
		);
		assert.equal(await prisma.session.count(), 0);
		assert.equal(await prisma.adminMfa.count(), 0);

		// Le test de rejeu doit comparer des pas donnant des chiffres distincts.
		while (otp(setup) === otp(setup, 1) || otp(setup, 1) === otp(setup, 2))
			tick();
		stage = 'confirmation unique et rejet des codes erronés';
		await once(
			() =>
				authorizeAdmin(user, { ...confirmation(setup), remember: 'yes' }),
			'setup_expired',
		);
		assert.equal(await sessions(), 1);
		assert.equal(await prisma.adminEnrollment.count({ where }), 0);
		const firstSession = await prisma.session.findFirstOrThrow({ where });
		assert.equal(
			firstSession.expires.getTime(),
			now + rememberedAdminSeconds * 1000,
		);
		const first = await active();
		assert.ok(!first.sealed.includes(setup.secret));
		assert.equal(first.lastStep, Math.floor(now / 30_000));
		assert.equal(first.recoveryHashes.length, 8);
		await refused(authorizeAdmin(user, { remember: 'yes' }), 'mfa_required');
		await refused(authorizeAdmin(user, { totp: otp(setup) }), 'mfa_failed');
		await refused(
			authorizeAdmin(user, { totp: wrongCode(setup) }),
			'mfa_failed',
		);
		await refused(
			beginAdminEnrollment(user, { loginCode: '00000000' }),
			'setup_expired',
		);
		assert.equal(await sessions(), 1);

		stage = 'connexion concurrente avec le même pas';
		tick();
		await once(
			() => authorizeAdmin(user, { totp: otp(setup) }),
			'mfa_failed',
		);
		assert.equal(await sessions(), 2);
		const normal = await prisma.session.findFirstOrThrow({
			where: { ...where, sessionToken: { not: firstSession.sessionToken } },
		});
		assert.equal(normal.expires.getTime(), now + 8 * 60 * 60 * 1000);
		assert.equal((await active()).lastStep, first.lastStep + 1);

		stage = 'remplacement par secours et invalidation des anciens accès';
		const recover = (recoveryCode: string) =>
			beginAdminEnrollment(user, { recoveryCode });
		await refused(recover(second.recoveryCodes[0]), 'recovery_failed');
		const replacement = await recover(
			setup.recoveryCodes[0].toLowerCase().replaceAll('-', ' '),
		);
		assert.ok((await active()).sealed === first.sealed);
		tick();
		await authorizeAdmin(user, { totp: otp(setup) });
		const oldSessionIds = await prisma.session.findMany({
			where,
			select: { sessionToken: true },
		});
		const current = await authorizeAdmin(user, {
			...confirmation(replacement),
			remember: 'yes',
		});
		assert.equal(current.rememberedAdmin, true);
		assert.ok((await active()).sealed !== first.sealed);
		assert.equal(await sessions(), 1);
		const session = await prisma.session.findFirstOrThrow({ where });
		assert.ok(session.sessionToken === digest(current.sid));
		assert.ok(
			oldSessionIds.every(row => row.sessionToken !== session.sessionToken),
		);
		await refused(recover(setup.recoveryCodes[0]), 'recovery_failed');
		await refused(recover(setup.recoveryCodes[1]), 'recovery_failed');
		// Un même nombre peut exceptionnellement correspondre aux deux facteurs.
		do {
			tick();
		} while (
			otp(replacement) === otp(replacement, 1) ||
			[-1, 0, 1].some(offset => otp(setup) === otp(replacement, offset))
		);
		await refused(authorizeAdmin(user, { totp: otp(setup) }), 'mfa_failed');
		await authorizeAdmin(user, { totp: otp(replacement) });

		stage = 'réinitialisation du mot de passe sans perte du second facteur';
		const before = await active();
		const pending = await recover(replacement.recoveryCodes[0]);
		await sendAccountLink({ ...user, firstname: 'Test', lastname: 'MFA' });
		const link = mailbox.get(user.email)?.match(/#token=([\w-]{43})/)?.[1];
		assert.ok(link);
		const nextPassword = newSecret();
		assert.ok(await activatePassword(link, nextPassword));
		assert.equal(await activatePassword(link, nextPassword), false);
		assert.equal(await sessions(), 0);
		assert.equal(await prisma.adminEnrollment.count({ where }), 0);
		assert.deepEqual(await active(), before);
		assert.ok(!(await verifyPassword(user.email, password)));
		const updated = await verifyPassword(user.email, nextPassword);
		assert.ok(updated);
		await refused(
			authorizeAdmin(updated, confirmation(pending)),
			'setup_expired',
		);
		await refused(authorizeAdmin(updated, {}), 'mfa_required');
		await refused(
			authorizeAdmin(updated, { totp: otp(replacement) }),
			'mfa_failed',
		);
		tick();
		await authorizeAdmin(updated, { totp: otp(replacement) });
		assert.equal(await sessions(), 1);
		assert.equal(
			await prisma.session.count({ where: { userId: other.id } }),
			0,
		);
	} finally {
		mock.restoreAll();
		await prisma.$disconnect();
	}
}

main().then(
	() =>
		console.log(
			'MFA administrateur validée sur PostgreSQL jetable, courriels simulés.',
		),
	() => {
		// Ne pas afficher les paramètres Prisma, les courriels ni les preuves MFA.
		console.error('Échec du test MFA pendant l’étape « ' + stage + ' ».');
		process.exitCode = 1;
	},
);
