import { redirect } from 'next/navigation';
import { PersonnalInformations } from '@/components/site/compte/personnal-informations';
import { auth } from '@/lib/auth';

export default async function InfosPage() {
	const session = await auth();
	if (!session?.user) redirect('/auth');

	return <PersonnalInformations user={session.user} />;
}
