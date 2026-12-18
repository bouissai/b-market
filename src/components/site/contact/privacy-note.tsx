import Link from 'next/link';

export function PrivacyNote({ quote = false }: { quote?: boolean }) {
	return (
		<p className="text-sm text-muted-foreground leading-relaxed">
			{quote
				? 'B Market utilise ces informations pour établir votre devis et vous recontacter. Seule la date est facultative.'
				: 'B Market utilise ces informations pour répondre à votre demande. Seul le téléphone est facultatif.'}{' '}
			Hors exécution d’un contrat en cours, tout démarchage téléphonique
			exige votre accord préalable.{' '}
			<Link
				href="/politique-confidentialite"
				className="underline underline-offset-4">
				Utilisation de vos données et exercice de vos droits
			</Link>
			.
		</p>
	);
}
