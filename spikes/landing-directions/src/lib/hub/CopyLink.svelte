<script lang="ts">
	// Copies what a thing is called and the address that opens it, on one line, to paste into a conversation: "B4-2 컷이
	// 넘어가도 남는 세 줄 — https://…". One part wherever the hub names something (a number, a scene, a study, a term, a
	// site, an effect, a canvas): as a button in words, as the number itself, as the number that stands on a picture, or as
	// a sign alone where many stand together (a card or a line each). It says how it went where it was pressed, and nowhere
	// else.
	import Check from '@lucide/svelte/icons/check';
	import Copy from '@lucide/svelte/icons/copy';
	import { copy } from '#lib/board/ui.svelte.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { cn } from '#lib/utils.js';

	type Props = {
		/** What it is called on screen. */
		name: string;
		/** What it is, where its name is a number: whoever reads the line knows it before opening it. */
		title?: string;
		/** Where it opens, from the page it stands on ('?v=library&sel=…'). */
		href: string;
		/** The number itself to press ('chip'; on a picture 'tag'), the sign alone ('icon'), or a button that says what it does. */
		look?: 'button' | 'chip' | 'tag' | 'icon';
		/** What the number says where its name is too long for the place it stands in. */
		short?: string;
		/** Another line under it (a canvas's file, for an agent to open). */
		more?: string;
		/** Others copied with it, a line each. */
		others?: { name: string; title?: string; href: string }[];
		class?: string;
		[attribute: `data-${string}`]: string | boolean | undefined;
	};
	let { name, title = '', href, look = 'button', short, more = '', others = [], class: className, ...rest }: Props = $props();

	let went = $state<'' | 'done' | 'failed'>('');
	let timer: ReturnType<typeof setTimeout> | undefined;
	const looks = {
		button: 'h-7 gap-1 px-2 text-xs text-muted-foreground',
		chip: 'h-7 gap-1 px-2 text-sm font-semibold tabular-nums',
		tag: 'relative h-4 gap-1 rounded-sm border-0 bg-black/60 px-1 text-xs leading-4 font-medium text-white tabular-nums after:absolute after:-inset-1.5 hover:bg-black/85 hover:text-white',
		icon: 'size-7 p-0 text-muted-foreground'
	};
	const numbered = $derived(look === 'chip' || look === 'tag');
	const all = $derived([{ name, title, href }, ...others]);
	const called = $derived(others.length ? `${all.length}개` : name);
	const shown = $derived(all.map((x) => x.href).join('\n'));
	// What was said was of the one shown then.
	$effect(() => {
		void shown;
		return () => {
			clearTimeout(timer);
			went = '';
		};
	});
	async function press() {
		const of = shown;
		const lines = all.map((x) => `${[x.name, x.title].filter(Boolean).join(' ')} — ${new URL(x.href, location.href).href}`);
		const ok = await copy([...lines, more].filter(Boolean).join('\n'));
		if (of !== shown) return;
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
		aria-label="{called} 주소 복사"
		onclick={press}
		data-copy-link
		{...rest}
		>{#if numbered}{short ?? name}{/if}{#if went === 'done'}<Check class={look === 'tag' ? 'size-3' : 'size-3.5'} />{:else}<Copy class={look === 'tag' ? 'size-3 opacity-80' : numbered ? 'size-3.5 opacity-60' : 'size-3.5'} />{/if}{#if look === 'button'}{others.length ? `${called} ` : ''}주소 복사{/if}</Button
	>
	<span role="status" class={went === 'failed' ? 'text-xs font-normal text-muted-foreground' : 'sr-only'}>{went === 'done' ? '복사했습니다' : went === 'failed' ? '이 브라우저에서는 복사할 수 없습니다' : ''}</span>
</span>
