import {
	SidebarGroup,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	useSidebar,
} from '@/components/ui/sidebar';
import type { LucideIcon } from 'lucide-react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';

export function NavMain({
	items,
}: {
	items: { title: string; url: string; icon: LucideIcon }[];
}) {
	const pathname = usePathname();
	const { isMobile, setOpenMobile } = useSidebar();
	return (
		<SidebarGroup>
			<SidebarMenu>
				{items.map(item => {
					const active =
						item.url === '/admin'
							? pathname === '/admin'
							: pathname.startsWith(item.url);
					return (
						<SidebarMenuItem key={item.url}>
							<SidebarMenuButton
								asChild
								tooltip={item.title}
								isActive={active}
								className="h-11 px-3 data-[active=true]:font-bold data-[active=true]:bg-[#ede5d7] data-[active=true]:text-stone-900">
								<Link
									href={item.url}
									aria-current={active ? 'page' : undefined}
									onClick={() => {
										if (isMobile) setOpenMobile(false);
									}}>
									<item.icon className="h-4 w-4 mr-1" aria-hidden />
									<span>{item.title}</span>
								</Link>
							</SidebarMenuButton>
						</SidebarMenuItem>
					);
				})}
			</SidebarMenu>
		</SidebarGroup>
	);
}
