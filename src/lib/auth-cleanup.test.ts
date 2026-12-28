import assert from 'node:assert/strict';
import test from 'node:test';
import { register } from '../instrumentation';
import { cleanupExpiredAuth, scheduleAuthCleanup } from './auth-cleanup';

const day = 86_400_000;
const now = Date.UTC(2026, 11, 28);

test('Nettoyage borné des seules sessions et vérifications expirées depuis plus de 24 h', async t => {
	t.mock.method(Date, 'now', () => now);
	const rows = [
		...Array<number>(501).fill(now - day - 1),
		now - day,
		now - 1,
		now + 1,
	];
	function table() {
		const expires = [...rows];
		return {
			expires,
			async deleteMany(args: {
				where: { expires: { lt: Date } };
				limit: number;
			}) {
				assert.deepEqual(args, {
					where: { expires: { lt: new Date(now - day) } },
					limit: 500,
				});
				let count = 0;
				for (let i = expires.length - 1; i >= 0 && count < args.limit; i--)
					if (expires[i] < args.where.expires.lt.getTime()) {
						expires.splice(i, 1);
						count++;
					}
				return { count };
			},
		};
	}
	const db = { session: table(), verificationToken: table() };
	await cleanupExpiredAuth(db);
	for (const { expires } of Object.values(db)) assert.equal(expires.length, 4);
	await cleanupExpiredAuth(db);
	await cleanupExpiredAuth(db);
	for (const { expires } of Object.values(db))
		assert.deepEqual(expires, [now - day, now - 1, now + 1]);
});

test('Le démarrage est réservé au serveur Node de production explicitement activé', async t => {
	const timers = t.mock.method(global, 'setTimeout', () => ({ unref() {} }));
	const original = process.env;
	const production = {
		NEXT_RUNTIME: 'nodejs',
		NODE_ENV: 'production' as const,
		AUTH_CLEANUP_ENABLED: 'true',
	};
	try {
		for (const overrides of [
			{ AUTH_CLEANUP_ENABLED: undefined },
			{ AUTH_CLEANUP_ENABLED: 'false' },
			{ NEXT_RUNTIME: 'edge' },
			{ NEXT_PHASE: 'phase-production-build' },
			{ NODE_ENV: 'development' as const },
			{ NODE_ENV: 'test' as const },
		]) {
			process.env = { ...production, ...overrides };
			await register();
			assert.equal(timers.mock.callCount(), 0);
		}
		process.env = production;
		await register();
		assert.equal(timers.mock.callCount(), 1);
		assert.equal(timers.mock.calls[0].arguments[1], 300_000);
	} finally {
		process.env = original;
	}
});

test('Un échec de nettoyage reste générique et une nouvelle passe est planifiée', async t => {
	const timers = t.mock.method(global, 'setTimeout', () => ({ unref() {} }));
	const log = t.mock.method(console, 'error', () => {});
	const connect = t.mock.fn(async () => {
		throw new Error('détail confidentiel');
	});
	scheduleAuthCleanup(connect);
	assert.equal(connect.mock.callCount(), 0);
	const first = timers.mock.calls[0].arguments[0];
	assert.ok(first);
	await first();
	assert.equal(connect.mock.callCount(), 1);
	assert.deepEqual(log.mock.calls[0].arguments, [
		'[auth] Nettoyage des sessions et liens expirés indisponible.',
	]);
	assert.equal(timers.mock.callCount(), 2);
	assert.equal(timers.mock.calls[1].arguments[1], day);
});

test('Le nettoyage supprime les associations MFA expirées sans toucher aux facteurs actifs', async () => {
	const empty = {
		async deleteMany() {
			return { count: 0 };
		},
	};
	let runs = 0;
	const before = Date.now();
	await cleanupExpiredAuth({
		session: empty,
		verificationToken: empty,
		adminEnrollment: {
			async deleteMany({ where, limit }) {
				runs++;
				assert.ok(where.expiresAt.lt.getTime() >= before);
				assert.ok(where.expiresAt.lt.getTime() <= Date.now());
				assert.equal(limit, 500);
				return { count: 0 };
			},
		},
	});
	assert.equal(runs, 1);
});
