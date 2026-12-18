import type { DefaultSession } from 'next-auth';

declare module 'next-auth' {
	interface Session {
		user: NonNullable<DefaultSession['user']> & {
			id: string;
			firstname: string;
			lastname: string;
			email: string;
			isAdmin: boolean;
			canReserve: boolean;
			phone: string | null;
		};
	}
}
