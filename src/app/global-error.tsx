'use client';

export default function GlobalError({ reset }: { reset: () => void }) {
	return (
		<html lang="fr">
			<body>
				<h1>Cette page est indisponible</h1>
				<button onClick={reset}>Réessayer</button>
			</body>
		</html>
	);
}
