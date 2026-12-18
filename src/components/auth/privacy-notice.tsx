import Link from 'next/link';

export function AccountPrivacyNotice() {
	return (
		<p className="text-sm leading-relaxed text-foreground/80">
			B Market utilise ces informations pour gérer votre compte et vos
			réservations. Le téléphone est facultatif. Hors exécution d’un contrat
			en cours, tout démarchage téléphonique exige votre accord préalable.{' '}
			<Link
				className="underline underline-offset-2"
				href="/politique-confidentialite">
				Utilisation de vos données et exercice de vos droits
			</Link>
		</p>
	);
}
