<script lang="ts">
	// Copies what a thing is called and the address that opens it, on one line, to paste into a conversation: "B4-2 —
	// https://…". One part wherever the hub names something (a number, a study, a term, a site, an effect, a canvas): as a
	// button in words, as the number itself, or as a sign alone where many stand together (a card each). It says how it
	// went where it was pressed, and nowhere else.
	import Check from '@lucide/svelte/icons/check';
	import Copy from '@lucide/svelte/icons/copy';
	import { copy } from '#lib/board/ui.svelte.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { cn } from '#lib/utils.js';

	type Props = {
		/** What it is called on screen. */
		name: string;
		/** Where it opens, from the page it stands on ('?v=library&sel=…'). */
		href: string;
		/** The number itself to press ('chip'), the sign alone ('icon'), or a button that says what it does. */
		look?: 'button' | 'chip' | 'icon';
		/** Another line under it (a canvas's file, for an agent to open). */
		more?: string;
		class?: string;
		[attribute: `data-${string}`]: string | boolean | undefined;
	};
	let { name, href, look = 'button', more = '', class: className, ...rest }: Props = $props();

	let went = $state<'' | 'done' | 'failed'>('');
	let timer: ReturnType<typeof setTimeout> | undefined;
	const looks = {
		button: 'h-7 gap-1 px-2 text-xs text-muted-foreground',
		chip: 'h-7 gap-1 px-2 text-sm font-semibold tabular-nums',
		icon: 'size-7 p-0 text-muted-foreground'
	};
	// What was said was of the one shown then.
	$effect(() => {
		void [name, href];
		return () => {
			clearTimeout(timer);
			went = '';
		};
	});
	async function press() {
		const of = href;
		const ok = await copy(`${name} — ${new URL(href, location.href).href}${more && `\n${more}`}`);
		if (of !== href) return;
		clearTimeout(timer);
		went = ok ? 'done' : 'failed';
		timer = setTimeout(() => (went = ''), ok ? 2000 : 6000);
	}
</script>

<span class={cn('inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1', className)}>
	<Button
		variant={look === 'chip' ? 'secondary' : 'ghost'}
		size="sm"
		class={looks[look]}
		title={look === 'button' ? undefined : '이름과 주소 복사'}
		aria-label="{name} 주소 복사"
		onclick={press}
		data-copy-link
		{...rest}
		>{#if look === 'chip'}{name}{/if}{#if went === 'done'}<Check class="size-3.5" />{:else}<Copy class={look === 'chip' ? 'size-3.5 opacity-60' : 'size-3.5'} />{/if}{#if look === 'button'}주소 복사{/if}</Button
	>
	<span role="status" class={went === 'failed' ? 'text-xs font-normal text-muted-foreground' : 'sr-only'}>{went === 'done' ? '복사했습니다' : went === 'failed' ? '이 브라우저에서는 복사할 수 없습니다' : ''}</span>
</span>
