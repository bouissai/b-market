.PHONY: start check

# Utiliser la base de développement configurée dans .env sans effacer de données.
start:
	pnpm exec prisma generate
	pnpm dev

check:
	pnpm lint
	pnpm typecheck
	pnpm test
