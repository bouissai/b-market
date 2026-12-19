'use client';
import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';

export function PasswordInput({
	id,
	refInput,
	...props
}: React.ComponentPropsWithoutRef<'input'> & {
	id: string;
	refInput?: React.Ref<HTMLInputElement>;
}) {
	const [visible, setVisible] = useState(false);
	return (
		<div className="relative">
			<Input
				ref={refInput}
				{...props}
				className="h-11 pr-12"
				id={id}
				name={id}
				type={visible ? 'text' : 'password'}
				required
			/>
			<button
				type="button"
				className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-md text-foreground/80 hover:text-accent focus-visible:ring-2 focus-visible:ring-accent"
				aria-controls={id}
				aria-label={
					visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
				}
				onClick={() => setVisible(!visible)}>
				{visible ? (
					<EyeOff size={19} aria-hidden />
				) : (
					<Eye size={19} aria-hidden />
				)}
			</button>
		</div>
	);
}
