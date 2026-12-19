import { AppSidebar } from './nav/app-sidebar';
import { AdminBreadcrumb } from '@/components/breadcrumbs';
import {
	SidebarInset,
	SidebarProvider,
	SidebarTrigger,
} from '@/components/ui/sidebar';
import {
	LiveOrders,
	QueueShortcut,
	SoundControl,
} from '../orderAdmin/live-orders';
import Link from 'next/link';
export function AdminNavBar({ children }: { children: React.ReactNode }) {
	return (
		<LiveOrders>
			<SidebarProvider className="print:block">
				<AppSidebar />
				<SidebarInset className="min-w-0 print:m-0 print:block print:shadow-none">
					<header className="sticky top-0 z-10 flex min-h-16 border-b px-3 items-center gap-1 sm:gap-3 bg-background/95 backdrop-blur-md print:hidden">
						<SidebarTrigger
							aria-label="Menu de la boutique"
							className="h-10 w-10 -ml-2"
						/>
						<div className="hidden lg:block min-w-0 overflow-hidden">
							<AdminBreadcrumb />
						</div>
						<Link
							href="/admin"
							className="font-bold whitespace-nowrap text-sm lg:hidden">
							B Market
						</Link>
						<SoundControl />
						<QueueShortcut />
					</header>
					{children}
				</SidebarInset>
			</SidebarProvider>
		</LiveOrders>
	);
}
