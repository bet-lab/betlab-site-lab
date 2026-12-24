<script lang="ts">
	// The hub's project switch: a button that names the project, opening a searchable list of every
	// project, grouped by kind. Picking one opens that project's first page. Headless bits-ui, styled by
	// shell.css, so it needs no Tailwind and sits on any working page.
	import { tick } from 'svelte';
	import { Command, Popover } from 'bits-ui';
	import Check from '@lucide/svelte/icons/check';
	import ChevronsUpDown from '@lucide/svelte/icons/chevrons-up-down';
	import { toPressedField } from '#lib/components/ui/popover/pressed-field.js';
	import { kinds, pathOf, projects, type HubHere } from './projects.js';

	let {
		here,
		root,
		open = $bindable(false),
		onkeydown
	}: {
		here: HubHere;
		/** Path from this page to the site's root. */
		root: string;
		open?: boolean;
		/** Keys pressed in the list (it stands outside the sidebar, at the end of the page). */
		onkeydown?: (e: KeyboardEvent) => void;
	} = $props();

	// The item the list opens on Enter is the one with the focus. The items are links, so Tab moves the
	// focus between them and the selection follows it; while the focus is on an item, the arrow keys
	// move it with the selection (in the search field it stays there). The pointer only shows where it
	// is (shell.css), so hovering one item while another has the focus never changes what Enter opens.
	const searchable = projects.length > 5;
	let selected = $state('');
	let list = $state<HTMLElement | null>(null);
	function follow(v: string) {
		if (!(document.activeElement instanceof Element) || !document.activeElement.closest('.hub-cmd-item')) return;
		const item = list?.querySelector<HTMLElement>(`[data-value="${CSS.escape(v)}"]`);
		item?.focus({ preventScroll: true });
		item?.scrollIntoView({ block: 'nearest' });
	}
	const current = (kind: string, id: string) => kind === here.project.kind && id === here.project.id;

	// The list opens on the project you are in: it is the one selected, and (with no search field to
	// take the focus) the one with the focus, so Enter right away keeps you where you are. The
	// selection is set before the list is drawn, since a list drawn with none selects its first item
	// (and the focus follows it); the popover's own focus would go to the first item too.
	const here_ = () => `${here.project.kind}/${here.project.id}`;
	function onOpenChange(o: boolean) {
		if (o) selected = here_();
	}
	// The items are in the page only once the list has drawn them, after this runs.
	function openOnCurrent(e: Event) {
		if (searchable) return;
		e.preventDefault();
		const value = here_();
		void tick().then(() => {
			const item = document.querySelector<HTMLElement>(`.hub-pop .hub-cmd-item[data-value="${CSS.escape(value)}"]`);
			item?.focus({ preventScroll: true });
			item?.scrollIntoView({ block: 'nearest' });
		});
	}
	const keyboard = toPressedField();
</script>

<Popover.Root bind:open {onOpenChange}>
	<Popover.Trigger class="hub-switch" aria-label="프로젝트 바꾸기 — 지금 {here.project.name}" data-hub-project>
		<span class="hub-switch-mark" aria-hidden="true">{here.project.name.slice(0, 1)}</span>
		<span class="hub-switch-text">
			<span class="hub-switch-name">{here.project.name}</span>
			<span class="hub-switch-kind">{here.kind.name}</span>
		</span>
		<ChevronsUpDown class="hub-switch-icon" size={14} aria-hidden="true" />
	</Popover.Trigger>
	<Popover.Portal>
		<Popover.Content class="hub-pop" align="start" sideOffset={6} data-sveltekit-reload {onkeydown} onOpenAutoFocus={openOnCurrent} {...keyboard}>
			<Command.Root class="hub-cmd" loop disablePointerSelection bind:value={selected} bind:ref={list} onValueChange={follow}>
				{#if searchable}
					<Command.Input class="hub-cmd-input" placeholder="프로젝트 찾기" aria-label="프로젝트 찾기" />
				{/if}
				<Command.List class="hub-cmd-list">
					<Command.Viewport>
						<Command.Empty class="hub-cmd-empty">맞는 프로젝트가 없습니다</Command.Empty>
						{#each kinds as k (k.id)}
							<Command.Group class="hub-cmd-group" value={k.id}>
								<Command.GroupHeading class="hub-cmd-heading">{k.name}</Command.GroupHeading>
								<Command.GroupItems>
									{#each k.projects as p (p.id)}
										<Command.LinkItem
											href="{root}{pathOf(p)}/"
											value="{k.id}/{p.id}"
											keywords={[p.name, p.about, k.name]}
											class="hub-cmd-item"
											aria-current={current(p.kind, p.id) ? 'page' : undefined}
											onfocus={() => (selected = `${k.id}/${p.id}`)}
										>
											<span class="hub-cmd-item-text">
												<span class="hub-cmd-item-name">{p.name}</span>
												<span class="hub-cmd-item-about">{p.about}</span>
											</span>
											{#if current(p.kind, p.id)}<Check class="hub-cmd-check" size={14} aria-hidden="true" />{/if}
										</Command.LinkItem>
									{/each}
								</Command.GroupItems>
							</Command.Group>
						{/each}
					</Command.Viewport>
				</Command.List>
			</Command.Root>
		</Popover.Content>
	</Popover.Portal>
</Popover.Root>
