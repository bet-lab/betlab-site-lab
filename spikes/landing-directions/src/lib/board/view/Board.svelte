<script lang="ts">
	// The board, in the order it is used — ① 시안 (where each study goes; its elements follow), ② 요소 (parts; only the
	// exceptions need choosing), ③ the request (elements, studies and pinned moments from the flow bar); then the
	// reference tabs (비교, 스펙, 용어 사전). It is built of shadcn-svelte's parts, with Tailwind only on this route (a
	// <link> in <svelte:head>, every leaving link a full page load). What it knows and keeps is a folder up: the lists,
	// the store and the drafts, the facets (facets.ts), what is found (find.ts), a study's scroll (flow.ts).
	//
	// One board for every project: a route passes its project (#lib/board/projects/), and the board
	// shows that project's studies, keeps its state under the project's key (the server reads it from
	// the address: /<kind>/<project>/api/board) and shows only the tabs the project has material for.
	// The route stands at /<kind>/<project>/board/, so the project is one step up (ROOT) and the site
	// root three. The hub's frame (#lib/hub/HubShell.svelte, from the root layout) stands around it:
	// the project switch and the project's other pages.
	import { onMount, tick, untrack } from 'svelte';
	import { browser } from '$app/env';
	import { pushState, replaceState, snapshot } from '$app/navigation';
	import { page } from '$app/state';
	import { toast } from 'svelte-sonner';
	import Eye from '@lucide/svelte/icons/eye';
	import Film from '@lucide/svelte/icons/film';
	import CircleHelp from '@lucide/svelte/icons/circle-help';
	import Play from '@lucide/svelte/icons/play';
	import GalleryVertical from '@lucide/svelte/icons/gallery-vertical';
	import BookA from '@lucide/svelte/icons/book-a';
	import ScrollText from '@lucide/svelte/icons/scroll-text';
	import Keyboard from '@lucide/svelte/icons/keyboard';
	import LayoutGrid from '@lucide/svelte/icons/layout-grid';
	import ListFilter from '@lucide/svelte/icons/list-filter';
	import MessageSquareText from '@lucide/svelte/icons/message-square-text';
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import ClipboardCopy from '@lucide/svelte/icons/clipboard-copy';
	import Search from '@lucide/svelte/icons/search';
	import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import X from '@lucide/svelte/icons/x';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import appCss from '#lib/board/view/app.css?url';
	import { hubTitle } from '#lib/hub/registry.js';
	import { passOn } from '#lib/hub/passOn.svelte.js';
	import Reading from '#lib/hub/Reading.svelte';
	import SaveLine from '#lib/hub/SaveLine.svelte';
	import Saving from '#lib/hub/Saving.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import { Slider } from '#lib/components/ui/slider/index.js';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils.js';
	import { boardMarkdown } from '#lib/board/exportMd.js';
	import { saidOf, studyName } from '#lib/board/families.js';
	import { BoardStore } from '#lib/board/store.svelte.js';
	import { ROOT } from '#lib/board/data.js';
	import { useProject, type BoardEl, type BoardProject } from '#lib/board/studies.js';
	import { bucketKo, unsortedKo, type Bucket } from '#lib/board/types.js';
	import { copy, loadBasket, loadRequestText, toggleBasket, ui, useBasketKey, useRequestKey } from '#lib/board/ui.svelte.js';
	import type { ConceptGroup } from '#lib/compare/concepts.js';
	import { hasSpec } from '#lib/specs-draft/has.js';
	import { commandOf, keyBelongsElsewhere, neighbour, type Cmd } from '#lib/board/view/keys.js';
	import FacetList from '#lib/board/view/FacetList.svelte';
	import ShortcutsDialog from '#lib/board/view/ShortcutsDialog.svelte';
	import FacetButton from '#lib/board/view/FacetButton.svelte';
	import FindField from '#lib/board/view/FindField.svelte';
	import { foldsWhenTight } from '#lib/board/view/fold.js';
	import { onePress } from '#lib/board/view/held.js';
	import Inspector from '#lib/board/view/Inspector.svelte';
	import LiveViewer from '#lib/board/view/LiveViewer.svelte';
	import RequestsPanel from '#lib/board/view/RequestsPanel.svelte';
	import StudiesView from '#lib/board/view/StudiesView.svelte';
	import Tile from '#lib/board/view/Tile.svelte';
	import Triage from '#lib/board/view/Triage.svelte';
	import DroppedView, { droppedOf } from '#lib/board/view/DroppedView.svelte';
	import { Discards, useDiscards } from '#lib/board/view/discards.svelte.js';
	import {
		DEFAULT_GROUP,
		effective,
		facets,
		filterAll,
		groupBy,
		groupings,
		isDropped,
		liveCounts,
		liveElements,
		readAddress,
		sortElements,
		sorts,
		studyRuns,
		useBoard,
		writeAddress,
		type Choice,
		type SortId,
		type BoardView
	} from '#lib/board/facets.js';
	import { currentAt, elementsOf, flowOf, parsePin } from '#lib/board/flow.js';

	let { project, groups: concepts = [] }: { project: BoardProject; /** What each of its studies is, by round. */ groups?: ConceptGroup[] } = $props();
	// Before anything reads the lists: they are the project's from here on (studies.ts).
	// svelte-ignore state_referenced_locally
	useProject(project, concepts);
	// svelte-ignore state_referenced_locally
	const { boardElements, elementById, studies, studyBySlug } = project.data;
	// svelte-ignore state_referenced_locally
	const { storage, tabs: has, seed } = project;
	useBasketKey(storage.basket);
	useRequestKey(`${storage.prefix}-request`);
	/** A tab this project has the material for (요소 needs elements; 비교 and 스펙 their own). */
	const hasView = (v: BoardView) =>
		v === 'library' || v === 'triage' ? has.elements : v === 'compare' ? has.compare : v === 'specs' || v === 'terms' ? has.specs : true;
	const board = new BoardStore(`${ROOT}api/board`, { seed, localKey: storage.board });
	useBoard(board);
	/** 버림 pressed on the board: what the line under the header says, and its 되돌리기. */
	const discards = new Discards(board);
	/** How the line names a discard: a study with the elements that left with it, an element, or how many. */
	function discardName(ids: string[]) {
		if (ids.length === 1) {
			const st = studyBySlug.get(ids[0]);
			if (st) {
				const n = boardElements.filter((e) => e.study === st.slug && !board.item(e.id).bucket).length;
				return { name: studyName(project, st.slug), detail: n ? `요소 ${n}개가 함께 빠졌습니다` : '' };
			}
			const el = elementById.get(ids[0]);
			// (a note kept from 참고, which this browser sends from any page of the project)
			return { name: el ? `${el.handle} ${el.title}` : /^(ref|fx|idea)-/.test(ids[0]) ? '참고에서 쓰던 것' : ids[0], detail: '' };
		}
		return { name: ids.every((id) => studyBySlug.has(id)) ? `시안 ${ids.length}편` : `요소 ${ids.length}개`, detail: '' };
	}
	useDiscards(discards, discardName);
	// The stylesheet. On the server (prerender) Vite gives a root-absolute URL: make it relative (three
	// routes up to the site root) so the page also works under a path prefix. In the browser the URL
	// is already absolute (resolved against the script) and is used as it is. Decide by `browser`, a
	// build-time constant, never by testing the URL: the bundler turned such a test into one that is
	// always true in the browser, so arriving here from another page put '../../..' before the full
	// URL and the page lost its styles.
	const cssHref = browser ? appCss : appCss.startsWith('/') ? `../../..${appCss}` : appCss;

	let view = $state<BoardView>('studies');
	/** Where the 스펙·용어 사전 view stands (?s=, ?term=); kept while another tab is open. */
	let specPlace = $state({ s: '', term: '' });
	/** The study picked on the 시안 tab and the filter on there, and those side by side on the 비교 tab (?s=, ?only=, ?of=). */
	let pickedStudy = $state('');
	/** The place of its page the address asks for (?at=, in screens), as a moment of it: until another study is picked. */
	let askedMoment = $state('');
	/** That place: of no other study, also while another has just been picked. */
	const askedAt = $derived.by(() => {
		const pin = parsePin(askedMoment);
		return pin?.slug === pickedStudy ? pin.pos : undefined;
	});
	let studyKind = $state('');
	let pairOf = $state<string[]>([]);
	/** How far those that were moved stand in their recordings: kept while another tab is open. */
	let pairAt = $state<Record<string, number>>({});
	/** What the address asks for that the tab cannot show: discarded, or none of this board's (or without a spec, on the 스펙
	 * tab). The line under the header says so until something else is picked. The address meanwhile names what the tab opened
	 * instead, and goes on asking where it opened nothing (시안, 요소). */
	let named = $state<string[]>([]);
	/** From the address of the tab they belong to: another tab's says nothing of them, and they stay as they were left
	 * (?s= is the study picked on the 시안 tab, and the one whose spec is open on the 스펙 tab). */
	function readPlaces(sp: URLSearchParams) {
		const on = (slug: string) => studyBySlug.has(slug);
		const v = sp.get('v') ?? 'studies';
		const s = sp.get('s') ?? '';
		named = [];
		if (v === 'studies') {
			pickedStudy = on(s) ? s : '';
			askedMoment = parsePin(`${pickedStudy}@${sp.get('at') ?? ''}`) ? `${s}@${sp.get('at')}` : '';
			studyKind = sp.get('only') ?? '';
			if (s && !on(s)) named = [s];
		}
		if (v === 'compare') {
			const asked = [...new Set((sp.get('of') ?? '').split(',').filter(Boolean))];
			const of = asked.filter(on).slice(0, 4);
			// (the same ones again: as they were left)
			if (of.join() !== pairOf.join()) pairAt = {};
			pairOf = of;
			named = asked.filter((slug) => !on(slug));
		}
		if (v === 'specs' || v === 'terms') {
			specPlace = { s, term: sp.get('term') ?? '' };
			if (v === 'specs' && s && !hasSpec(s)) named = [s];
		}
	}
	/** The tabs whose address asks for an element (?sel=); on the others it is where the grid was left. */
	const asksElement = () => view === 'library' || view === 'triage';
	/** Selects the element the address asks for; one that is not in the grid is only named, and so is any while the board is
	 * still being read (whether it is there is not known yet). */
	function openNamed(id: string) {
		const there = elementById.has(id) && !droppedEl(id);
		const open = there && !board.awaited;
		if (asksElement()) named = id && !open ? [id] : [];
		active = anchor = there ? id : '';
		sel = open && view === 'library' ? [id] : [];
	}
	// It is opened once it is there: the board read, or the element brought back (elsewhere).
	$effect(() => {
		const id = named[0];
		if (!id || !ready || !asksElement() || board.awaited || !elementById.has(id) || droppedEl(id)) return;
		untrack(() => {
			openNamed(id);
			void showNamed(id);
		});
	});
	/** What the address asked for and is not there; or else the several selected, once they have been discarded in another
	 * window (of one, its panel says so). */
	const absent = $derived.by(() => (named.length ? named : view === 'library' && sel.length > 1 && sel.every((id) => droppedEl(id)) ? sel : []));
	/** What the line says of those: the studies and elements by name, and whether they may be brought back from here (an
	 * element discarded with its study comes back with that one). */
	const missing = $derived.by(() => {
		if (!absent.length || !board.known) return null;
		const id = absent[0];
		if (asksElement() && elementById.has(id)) {
			if (!absent.every((x) => droppedEl(x))) return null;
			const own = absent.every((x) => board.item(x).bucket === 'drop' && board.item(elementById.get(x)!.study).bucket !== 'drop');
			return { said: own ? '버린 요소입니다' : '버린 시안의 요소입니다', names: nameOf(absent), own, dropped: true };
		}
		const st = studyBySlug.get(id);
		if (st) return { said: '스펙이 없는 시안입니다', names: studyName(project, st.slug), own: false, dropped: false };
		return { said: asksElement() ? '이 보드에 없는 요소입니다' : '이 보드에 없는 시안입니다', names: named.join(', '), own: false, dropped: false };
	});
	function bringBack() {
		const ids = [...absent];
		for (const id of ids) void board.send({ op: 'item', id, patch: { bucket: null } });
		named = [];
		view = 'library';
		sel = ids;
		active = anchor = ids[0];
		void tick().then(toSelected);
	}
	/** The keyboard to what is selected (hidden by a filter or in a folded group: to the tab). */
	function toSelected() {
		const id = sel.find((x) => order.includes(x));
		if (id) focusTile(id);
		else document.querySelector<HTMLElement>('[data-board] [role="tab"][aria-selected="true"]')?.focus();
	}
	/** Its row on the 「버린 것」 tab (its study's, where it left with that one). */
	async function showDropped() {
		const id = missing?.own ? absent[0] : (elementById.get(absent[0])?.study ?? absent[0]);
		view = 'dropped';
		await tick();
		const row = document.querySelector<HTMLElement>(`[data-restore="${CSS.escape(id)}"]`);
		row?.focus({ preventScroll: true });
		row?.scrollIntoView({ block: 'center' });
	}
	// Something picked: what the address asked for before is no longer.
	$effect(() => {
		if (view === 'studies' ? pickedStudy : sel.length) named = [];
		if (askedMoment.split('@')[0] !== pickedStudy) askedMoment = '';
	});
	/** From the 비교 tab. (Into an empty one, it is what the tab opened instead of what the address asked for.) */
	function takePair(slugs: string[]) {
		if (pairOf.length) named = [];
		pairOf = slugs;
	}
	/** `at`: how far down the pages they stand (a share of each one's recording). */
	function openPair(slugs: string[], at = 0) {
		pairOf = slugs;
		pairAt = at ? Object.fromEntries(slugs.map((slug) => [slug, at])) : {};
		view = 'compare';
	}
	type From = '' | 'studies' | 'compare';
	/** Set when a card opens 스펙: the next URL write adds a history step, so going back returns to the card. */
	let pushFrom: From = '';
	/** The tab whose card added the current history step ('' for any other step). */
	let entryFrom = $state<From>('');
	/** How many steps back that card is. */
	let entryDepth = $state(0);
	$effect(() => {
		// Back and forward land on a step: its origin comes with the step's state.
		entryFrom = page.state.specFrom ?? '';
		entryDepth = page.state.specDepth ?? (entryFrom ? 1 : 0);
	});
	function openSpec(slug: string) {
		pushFrom = view === 'studies' || view === 'compare' ? view : '';
		specPlace = { s: slug, term: '' };
		view = 'specs';
	}
	/** The query string the board last asked to write (not reactive). */
	let written = '';
	/** The address follows every pick, but Safari takes a hundred writes in ten seconds: of a run of them the first lands at
	 * once, then one every 150 ms, and always the last. */
	let landed = -Infinity;
	let landing = 0;
	function land() {
		landing = 0;
		landed = performance.now();
		void replaceState(written, {
			...(entryFrom ? { specFrom: entryFrom, specDepth: entryDepth } : {}),
			...(viewerStep ? { viewer: viewerStep.state } : {})
		});
	}
	/** Before a step is added: the one left keeps its own last address. */
	function landNow() {
		if (!landing) return;
		clearTimeout(landing);
		land();
	}
	/** The tab of the last write (not reactive): a change of tab adds a history step. */
	let writtenView: BoardView | '' = '';
	let choice = $state<Choice>({});
	let q = $state('');
	let group = $state(DEFAULT_GROUP);
	let sort = $state<SortId>('board');
	let collapsed = $state<string[]>([]);
	let size = $state(168);
	let sizeMin = $state(110);
	let phone = $state(false);
	let sel = $state<string[]>([]);
	let active = $state('');
	let anchor = $state('');
	/** The live view: the list ← → move through, where it starts, optionally a position and play. */
	let viewer = $state<{ list: string[]; startId: string; startAt?: number; autoplay?: boolean } | null>(null);
	/** False while the live view is closing (it leaves once its closing has been drawn). */
	let viewerOpen = $state(false);
	type ViewerStep = NonNullable<App.PageState['viewer']>;
	/** The history step the live view stands on: the address of the step under it (its own is the same, unless the
	 * selection changed meanwhile), how it was opened, and the step being written. */
	let viewerStep: { under: string; state: ViewerStep; pushed: Promise<void> } | null = null;
	/** The step is being taken back after Esc or 닫기: settles once it has gone. */
	let leaving: Promise<void> | null = null;
	let left = () => {};
	/** The last move in the history closed the live view: the grid's kept selection is not put back over what changed in it. */
	let closedByStep = false;
	/** Counts those moves: the step under the live view takes the address as it is now. */
	let stepsClosed = $state(0);
	let showHowTo = $state(false);
	let showRequests = $state(false);
	let requestsMounted = $state(false);
	let showHelp = $state(false);
	let filterSheet = $state(false);
	let searchOpen = $state(false);
	let ready = $state(false);
	let topH = $state(100);
	let searchEl: HTMLInputElement | null = $state(null);
	let gridEl: HTMLElement | undefined = $state();

	let unsortedOnly = $state(true);
	let advance = $state(true);
	let live = $state(true);
	let choseLive = false;
	let queueIds = $state<string[]>([]);
	let triIndex = $state(0);

	const sizeKey = () => `${storage.prefix}-size-${phone ? 'phone' : 'desk'}`;
	const TAB_KEY = `${storage.prefix}-tab`;
	/** The filter pressed last on the 시안 tab, on this device (one that gave way to 모두, with nothing in it, is kept). */
	const KIND_KEY = `${storage.prefix}-kind`;
	function keepKind(k: string) {
		try {
			localStorage.setItem(KIND_KEY, k);
		} catch {
			// Not fatal.
		}
	}

	onMount(() => {
		const phoneMedia = window.matchMedia('(max-width: 767px)');
		const layout = () => {
			phone = phoneMedia.matches;
			sizeMin = phone ? 80 : 110;
			size = phone ? 104 : 168;
			if (!choseLive) live = !phone;
			if (!phone) filterSheet = multiSheet = false;
			try {
				const s = Number(localStorage.getItem(sizeKey()));
				if (s >= sizeMin && s <= 360) size = s;
			} catch {
				// No storage: keep this layout's default size.
			}
		};
		layout();
		phoneMedia.addEventListener('change', layout);
		const sp = new URLSearchParams(location.search);
		// Without ?v=, the tab last used on this device (else 시안, the first step).
		let lastTab: BoardView = 'studies';
		let lastKind = '';
		try {
			lastKind = localStorage.getItem(KIND_KEY) ?? '';
			const t = localStorage.getItem(TAB_KEY);
			if (t === 'library' || t === 'triage' || t === 'studies' || t === 'compare' || t === 'specs' || t === 'terms' || t === 'dropped') lastTab = t;
		} catch {
			// No storage: start on 시안.
		}
		const fromUrl = readAddress(sp, hasView(lastTab) ? lastTab : 'studies');
		view = hasView(fromUrl.view) ? fromUrl.view : 'studies';
		readPlaces(sp);
		// (an address that names a tab says all there is to say of it: no filter is every study)
		if (!sp.has('v') && !sp.has('only')) studyKind = lastKind;
		written = location.search;
		writtenView = view;
		// Back and forward through the steps the board added: take the tab and place from the URL.
		const boardPath = location.pathname;
		const onpop = (e: PopStateEvent) => {
			// Back or Forward the browser made is the person's step (a page can send this event itself).
			if (e.isTrusted) board.cancelDeferredNavigation();
			// (what was still to be written was for the step it left)
			clearTimeout(landing);
			landing = 0;
			if (location.pathname !== boardPath) return;
			closedByStep = false;
			if (viewerStep && e.isTrusted) {
				const { under } = viewerStep;
				viewerStep = null;
				viewerOpen = false;
				left();
				// Back to the board the live view was opened over: it is as it was left, with what was decided meanwhile.
				if (location.search === under) {
					closedByStep = true;
					written = location.search;
					stepsClosed += 1;
					return;
				}
			}
			const at = new URLSearchParams(location.search);
			written = location.search;
			readPlaces(at);
			// (an address the board wrote before it named the 시안 tab has no ?v=)
			const back = readAddress(at, 'studies');
			writtenView = hasView(back.view) ? back.view : 'studies';
			choice = back.choice;
			q = back.q;
			group = back.group;
			sort = back.sort;
			// Follow the last reviewed element only if the restored grid can show it.
			if (view === 'triage' && back.view === 'library' && current && shown.some((e) => e.id === current.id)) {
				return void exitTriage();
			}
			view = writtenView;
			openNamed(back.sel);
			multi = multiSheet = false;
		};
		addEventListener('popstate', onpop);
		choice = fromUrl.choice;
		q = fromUrl.q;
		group = fromUrl.group;
		sort = fromUrl.sort;
		openNamed(fromUrl.sel);
		loadBasket();
		loadRequestText();
		ready = true;
		void board.start();
		return () => {
			phoneMedia.removeEventListener('change', layout);
			removeEventListener('popstate', onpop);
			clearTimeout(landing);
			scrollJob += 1;
			board.stop();
		};
	});

	function setSize(n: number) {
		size = n;
		try {
			localStorage.setItem(sizeKey(), String(n));
		} catch {
			// Not fatal.
		}
	}

	// Filtering (all from the facet registry)
	const ctx = $derived({ board, choice, q });
	const shown = $derived(sortElements(filterAll(ctx), sort, board));
	const counts = $derived(liveCounts(ctx));
	const groups = $derived(
		group === 'none' ? [{ key: 'all', option: undefined, items: shown }] : groupBy(shown, group, board)
	);
	const isCollapsed = (key: string) => collapsed.includes(`${group}:${key}`);
	function toggleGroup(key: string) {
		const k = `${group}:${key}`;
		collapsed = collapsed.includes(k) ? collapsed.filter((x) => x !== k) : [...collapsed, k];
	}
	const order = $derived(groups.flatMap((g) => (isCollapsed(g.key) ? [] : g.items.map((e) => e.id))));
	const primary = facets.filter((f) => f.place === 'primary');
	const more = facets.filter((f) => f.place === 'more');
	const filterable = facets.filter((f) => f.place !== 'group');
	const chosenCount = $derived(filterable.reduce((n, f) => n + (choice[f.id]?.length ?? 0), 0));
	function toggle(facet: string, option: string) {
		const cur = choice[facet] ?? [];
		const next = cur.includes(option) ? cur.filter((x) => x !== option) : [...cur, option];
		const c: Choice = { ...choice };
		if (next.length) c[facet] = next;
		else delete c[facet];
		choice = c;
	}
	function only(facet: string, option: string) {
		choice = { ...choice, [facet]: [option] };
	}
	function clearAll() {
		choice = {};
		q = '';
	}

	/** The terms of the glossary that go by what is being looked for: loaded once something is. */
	let glossary = $state.raw<typeof import('#lib/specs-draft/glossary.js')>();
	$effect(() => {
		if (!has.specs || glossary || view !== 'library' || !q.trim()) return;
		// (not loaded: the next letter asks again)
		import('#lib/specs-draft/glossary.js').then(
			(m) => (glossary = m),
			() => {}
		);
	});
	/** With no element found, also the terms only spoken of so. */
	const termsFound = $derived(view === 'library' && glossary ? glossary.termsFor(q, !shown.length).slice(0, 4) : []);
	function openTerm(e: MouseEvent, id: string) {
		// (into another tab or window: the browser's own)
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
		e.preventDefault();
		specPlace = { s: specPlace.s, term: id };
		view = 'terms';
	}

	const selEls = $derived(sel.map((id) => elementById.get(id)).filter((e): e is BoardEl => !!e));
	// (neither the element nor its study has a bucket)
	const unsortedAll = $derived(shown.filter((e) => !effective(board, e).bucket).length);
	// The counts leave out what is discarded: it is on the 「버린 것」 tab, not among the studies or elements to decide.
	const liveStudies = $derived(studies.filter((s) => board.item(s.slug).bucket !== 'drop'));
	const liveEls = $derived(liveElements(board));
	const progress = $derived({
		studies: liveStudies.filter((s) => board.item(s.slug).bucket).length,
		library: liveEls.filter((e) => effective(board, e).bucket).length
	});
	const dropped = $derived(droppedOf(board));
	const droppedCount = $derived(dropped.studies.length + dropped.elements.length);
	$effect(() => {
		const v = view;
		if (!ready) return;
		try {
			localStorage.setItem(TAB_KEY, v);
		} catch {
			// Not fatal.
		}
	});
	// 시안, 요소 and 비교 are drawn anew each time their tab opens: come back to where each was left
	// (not after 하나씩, which brings its element into view itself).
	const scrollAt: Partial<Record<BoardView, number>> = {};
	let drawn: BoardView | '' = '';
	/** Counts tab changes: a scroll still waiting for its page gives up once another tab opens. */
	let scrollJob = 0;
	/** The tab whose way back has not landed yet: leaving it keeps the place it was left at. */
	let restoring: BoardView | '' = '';
	/** Scroll to y once the page is tall enough for it (비교 draws a frame or two later), for at most ~0.5 s. */
	function scrollBackTo(v: BoardView, y: number) {
		const job = scrollJob;
		restoring = v;
		let frames = 0;
		const go = () => {
			if (job !== scrollJob) return;
			if (document.documentElement.scrollHeight - innerHeight >= y || ++frames > 30) {
				window.scrollTo({ top: y });
				restoring = '';
			} else requestAnimationFrame(go);
		};
		void tick().then(() => requestAnimationFrame(go));
	}
	$effect.pre(() => {
		const v = view;
		untrack(() => {
			scrollJob += 1;
			const from = drawn;
			// The line under the header is for the tab it was pressed on (요소 and 하나씩 보기 are one tab).
			const tab = (x: BoardView | '') => (x === 'triage' ? 'library' : x);
			if (from && tab(from) !== tab(v)) {
				discards.clear();
				// (a tab opened by its address, Back say, comes with what that asks for)
				if (writtenView !== v) named = [];
			}
			if ((from === 'studies' || from === 'library' || from === 'compare') && restoring !== from) scrollAt[from] = window.scrollY;
			restoring = '';
			drawn = v;
			const y = scrollAt[v];
			// A tab not opened yet starts at its top, not at the last tab's depth.
			if ((v === 'studies' || v === 'library' || v === 'compare') && from && from !== 'triage') scrollBackTo(v, y ?? 0);
		});
	});
	const queue = $derived(queueIds.map((id) => elementById.get(id)).filter((e): e is BoardEl => !!e));
	const current = $derived(queue[triIndex]);

	$effect(() => {
		void stepsClosed;
		const qs = writeAddress({
			view,
			choice,
			q,
			group,
			sort,
			sel: view === 'triage' ? (named[0] ?? current?.id ?? '') : sel.length ? (sel.length === 1 ? sel[0] : '') : view === 'library' ? (named[0] ?? '') : ''
		});
		if (!ready) return;
		// The 스펙·용어 사전 view's place goes next to the board's parameters.
		const sp = new URLSearchParams(qs.slice(1));
		// (what a tab opened in place of what the address asked for is not asked for: it says so again when the page is reloaded)
		if ((view === 'specs' || view === 'terms') && specPlace.s) sp.set('s', (view === 'specs' && named[0]) || specPlace.s);
		if (view === 'terms' && specPlace.term) sp.set('term', specPlace.term);
		if (view === 'studies' && studyKind) sp.set('only', studyKind);
		if (view === 'studies' && (pickedStudy || named[0])) sp.set('s', pickedStudy || named[0]);
		if (view === 'studies' && askedMoment) sp.set('at', askedMoment.split('@')[1]);
		if (view === 'compare' && pairOf.length + named.length) sp.set('of', [...pairOf, ...named].join(','));
		const next = `?${sp.toString().replace(/%2C/g, ',')}`;
		const push = pushFrom;
		pushFrom = '';
		const tabStep = writtenView !== '' && view !== writtenView;
		// replaceState lands a tick late: compare with what was last written, not with location.
		if (next !== written)
			untrack(() => {
				const inSpec = (v: BoardView | '') => v === 'specs' || v === 'terms';
				if (push || tabStep) {
					board.cancelDeferredNavigation();
					landNow();
				}
				if (push) {
					entryFrom = push;
					entryDepth = 1;
					pushState(next, { specFrom: push, specDepth: 1 });
				} else if (tabStep) {
					// Every change of tab is a step back can retrace; filters, search and selection are not.
					// Between 스펙 and 용어 사전 the card stays reachable, one step further back.
					if (entryFrom && inSpec(view) && inSpec(writtenView)) {
						entryDepth += 1;
						pushState(next, { specFrom: entryFrom, specDepth: entryDepth });
					} else {
						entryFrom = '';
						entryDepth = 0;
						pushState(next, {});
					}
				} else {
					written = next;
					const wait = landed + 150 - performance.now();
					if (wait <= 0) land();
					else landing ||= window.setTimeout(land, wait);
				}
			});
		writtenView = view;
		written = next;
	});

	// The queue of 하나씩 보기 is a snapshot of the filters, taken when it opens or they change.
	let lastView: BoardView | '' = '';
	/** (`entering`: the element it is entered from is in it, and first, though it has its bucket) */
	function buildQueue(startId: string | undefined, entering: boolean) {
		const list = shown.filter((e) => !unsortedOnly || !effective(board, e).bucket || (entering && e.id === startId));
		queueIds = list.map((e) => e.id);
		const at = startId ? queueIds.indexOf(startId) : -1;
		triIndex = at >= 0 ? at : 0;
	}
	$effect(() => {
		void JSON.stringify(choice);
		void q;
		void sort;
		void unsortedOnly;
		// The queue filters on choices, so wait for the saved board (before it arrives the store holds
		// only its starting values and the queue would list elements already sorted).
		if (view === 'triage' && (!ready || board.awaited)) return;
		const entering = lastView !== 'triage';
		lastView = view;
		if (view !== 'triage') return;
		untrack(() => buildQueue(entering ? active : (current?.id ?? active), entering));
	});
	function jump(i: number) {
		named = [];
		if (queue.length === 0) return;
		triIndex = Math.max(0, Math.min(queue.length - 1, i));
	}
	/** Discarded: not in the grid (its own bucket or its study's). */
	function droppedEl(id: string) {
		const e = elementById.get(id);
		return !!e && isDropped(board, e);
	}
	async function exitTriage() {
		const id = current?.id;
		view = 'library';
		// one discarded while it was open is not in the grid: nothing is selected for it (nor is the keyboard left on it:
		// see the selection's effect below)
		if (id && !droppedEl(id)) {
			sel = [id];
			active = anchor = id;
			await tick();
			focusTile(id);
		}
	}

	// Selection
	function focusTile(id: string) {
		const t = gridEl?.querySelector<HTMLElement>(`[data-tile="${CSS.escape(id)}"]`);
		if (!t) return;
		t.focus({ preventScroll: true });
		t.scrollIntoView({ block: 'nearest' });
	}
	/** An address that asks for an element: its tile is brought into view once, as it is opened (not one a filter or a
	 * folded group hides, nor when the page has been scrolled meanwhile). The keyboard stays where it is. */
	async function showNamed(id: string) {
		await tick();
		if (view !== 'library' || !order.includes(id) || sel[0] !== id || window.scrollY > 0) return;
		// (instead of the tab's own way back to its top)
		scrollJob += 1;
		restoring = '';
		gridEl?.querySelector(`[data-tile="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'center' });
	}
	function range(a: string, b: string) {
		const i = order.indexOf(a);
		const j = order.indexOf(b);
		if (i < 0 || j < 0) return [b];
		return order.slice(Math.min(i, j), Math.max(i, j) + 1);
	}
	let multi = $state(false);
	/** Phone, several selected: the sheet opens only on request so more tiles can be tapped. */
	let multiSheet = $state(false);
	// The shareable URL has one selection. Each grid history entry also keeps its
	// multi-selection and keyboard anchors for back/forward within this browser.
	snapshot({
		id: 'board-grid-selection',
		capture: () => multi || sel.length > 1 ? { ids: [...sel], active, anchor, multi } : null,
		restore: (saved) => {
			if (!saved || closedByStep || new URLSearchParams(location.search).get('v') !== 'library') return;
			sel = saved.ids.filter((id) => elementById.has(id));
			active = elementById.has(saved.active) ? saved.active : '';
			anchor = elementById.has(saved.anchor) ? saved.anchor : '';
			multi = saved.multi;
		}
	});
	const inspecting = $derived(view === 'library' && selEls.length > 0);
	/** No room for the panel beside the grid (the class of the grid says the same width): it comes once something is picked,
	 * and the columns change with it. */
	let room = $state(0);
	const narrow = $derived(room > 0 && room < 1000);
	/** The press that brought it: the second one of a double press is still for the tile pressed first, whatever has come
	 * under the hand meanwhile. (Both by their own times: the page may get to the second one late.) */
	let came = { id: '', when: 0, x: 0, y: 0 };
	function onAgain(e: MouseEvent) {
		if (!came.id || !e.detail || e.timeStamp - came.when > 600 || Math.hypot(e.clientX - came.x, e.clientY - came.y) > 40) return;
		e.preventDefault();
		e.stopPropagation();
		if (e.type === 'click' && !viewer) openViewer(came.id);
	}
	// As it comes and goes, what was picked stays where it is on the screen.
	let kept: { id: string; top: number } | undefined;
	const tileTop = (id: string) => gridEl?.querySelector(`[data-tile="${CSS.escape(id)}"]`)?.getBoundingClientRect().top;
	$effect.pre(() => {
		void inspecting;
		untrack(() => {
			const top = narrow && !phone && active ? tileTop(active) : undefined;
			// (one out of sight is not where anyone looks)
			kept = top !== undefined && top > 0 && top < innerHeight ? { id: active, top } : undefined;
		});
	});
	$effect(() => {
		void inspecting;
		const was = kept;
		kept = undefined;
		if (!was) return;
		const top = tileTop(was.id);
		if (top !== undefined && Math.abs(top - was.top) > 0.5) window.scrollBy({ top: top - was.top, behavior: 'instant' });
	});
	function pick(id: string, e: MouseEvent) {
		const plain = !e.shiftKey && !e.metaKey && !e.ctrlKey && !multi;
		came = narrow && !phone && !inspecting && plain && e.detail ? { id, when: e.timeStamp, x: e.clientX, y: e.clientY } : { id: '', when: 0, x: 0, y: 0 };
		if (e.shiftKey && anchor) sel = range(anchor, id);
		else if (e.metaKey || e.ctrlKey || multi) {
			sel = sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id];
			anchor = id;
		} else {
			sel = [id];
			anchor = id;
		}
		active = id;
	}
	function clearSelection() {
		sel = [];
		multi = false;
		multiSheet = false;
	}

	const targets = () => (view === 'triage' ? (current ? [current.id] : []) : sel);
	function setBucket(ids: string[], b: Bucket) {
		void discards.set(ids, b, discardName);
	}

	// A selected element discarded leaves the grid. The inspector moves on to the next tile in the order the grid had (else
	// the one before), as the reference pages open the next site, and the keyboard with it (one discarded in another window
	// stays open: see below); with several selected, the rest stay selected.
	let lastOrder: string[] = [];
	/**
	 * Such moves, by what was discarded: `from`, all that left the selection together; `to`, the selection after (the rest
	 * of it, the tile selected in its place, or nothing); `rest`, what of `to` was selected before. What fails to save is
	 * put back in the selection if it is still where the move put it.
	 */
	type Move = { from: string[]; to: string[]; rest: string[]; active: string; anchor: string };
	const moves = new Map<string, Move>();
	/** A press here took it out of the grid: one on it, or on its study. */
	const discardedHere = (id: string) => discards.mine(id) || discards.mine(elementById.get(id)?.study ?? '');
	const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
	$effect.pre(() => {
		const o = order;
		// also back on the grid (from 하나씩 보기 or another tab), and on a selection made anew: of several, one discarded
		// meanwhile is not kept selected
		const v = view;
		void sel;
		untrack(() => {
			const before = lastOrder;
			lastOrder = o;
			if (v !== 'library') return;
			// The keyboard's tile discarded and not handled below (nothing selected, or it had left the selection; in 하나씩
			// 보기 or in another window): it goes to the selection, else to the grid's first tile, so Tab still reaches the
			// grid and Enter and the arrows go from the tile it is on.
			// (a selected tile in the grid as it is drawn: one in a folded group has no tile to take the keyboard)
			const drawnOf = (ids: string[]) => ids.find((id) => o.includes(id)) ?? o[0] ?? '';
			const settle = () => {
				if (droppedEl(active)) active = drawnOf(sel);
				if (droppedEl(anchor)) anchor = drawnOf(sel);
			};
			const gone = sel.filter(droppedEl);
			if (!gone.length) return settle();
			const keep = sel.filter((id) => !gone.includes(id));
			// Discarded elsewhere, and nothing else is selected: it stays open, with the note that may be being written there,
			// and is said to be discarded. Nothing opens in its place.
			if (!keep.length && !gone.some(discardedHere)) return;
			const moved = (to: string[]) => {
				// (and where the keys were: a range put back extends from its own start)
				const m: Move = { from: gone, to, rest: keep, active, anchor };
				for (const id of gone) moves.set(id, m);
			};
			if (keep.length) {
				moved(keep);
				sel = keep;
				if (gone.includes(active)) active = drawnOf(keep);
				if (gone.includes(anchor)) anchor = drawnOf(keep);
				return settle();
			}
			const here = new Set(o);
			const at = gone.map((id) => before.indexOf(id)).filter((i) => i >= 0);
			const next = at.length
				? (before.slice(Math.min(...at) + 1).find((id) => here.has(id)) ?? before.slice(0, Math.min(...at)).reverse().find((id) => here.has(id)))
				: undefined;
			moved(next ? [next] : []);
			if (!next) {
				clearSelection();
				return settle();
			}
			sel = [next];
			active = anchor = next;
			// the keyboard goes with it from the page (the tile it was on gone) or from another tile of the grid (one left
			// out of the selection with Cmd-click), not from a control elsewhere (the inspector, the search box)
			const onGrid = () => !document.activeElement || document.activeElement === document.body || !!document.activeElement.closest?.('[data-grid] [data-tile]');
			const lost = onGrid();
			void tick().then(() => {
				if (lost || onGrid()) focusTile(next);
			});
		});
	});
	/** The elements a press of 버림 on `ids` took out of the grid: those named, and for a study the elements in it. */
	const tookOut = (ids: string[]) => ids.flatMap((id) => (studyBySlug.has(id) ? (elsByStudy[id] ?? []).map((e) => e.id) : [id]));
	/** A press of 버림 on `id`, or on its study, not settled yet (its failure may still have to put the selection back). */
	function stillSaving(id: string) {
		const study = elementById.get(id)?.study;
		return discards.unsettled(id) || (!!study && discards.unsettled(study));
	}
	discards.onfail = (ids) => {
		const byMove = new Map<Move, string[]>();
		for (const id of tookOut(ids)) {
			const m = moves.get(id);
			// back in the grid, it is selected again; one another press keeps discarded (its own, its study's, a retry) waits
			// for that press
			if (!m || droppedEl(id)) continue;
			moves.delete(id);
			byMove.set(m, [...(byMove.get(m) ?? []), id]);
		}
		for (const [m, back] of byMove) {
			if (view !== 'library' || !sameSet(sel, m.to)) continue;
			// the keyboard goes back with it from where the move had put it (the tile selected in its place, or nowhere)
			const at = document.activeElement;
			// (or from nowhere: the row it was in drawn anew as the tile came back)
			const held = !at || at === document.body || (!m.rest.length && !!m.to.length && !!at.closest?.(`[data-tile="${CSS.escape(m.to[0])}"]`));
			sel = [...m.rest, ...back];
			// (the keyboard stays on a tile still selected and drawn: the one it was on; else a drawn one of these, else the
			// grid's first tile — one in a folded group has no tile to take it)
			const to = back.find((id) => order.includes(id)) ?? sel.find((id) => order.includes(id)) ?? order[0] ?? '';
			const ok = (id: string) => sel.includes(id) && order.includes(id);
			if (!ok(active)) active = ok(m.active) ? m.active : to;
			if (!ok(anchor)) anchor = ok(m.anchor) ? m.anchor : to;
			// another failure of the same move adds to this selection
			m.to = m.rest = [...sel];
			if (held && active) void tick().then(() => focusTile(active));
		}
	};
	discards.onsettled = (ids) => {
		for (const id of tookOut(ids)) if (!stillSaving(id)) moves.delete(id);
	};

	/** 되돌리기 on the line: what came back gets the keyboard (its tile, its card, its verdict on 비교), since the line goes with it. */
	function undoDiscard() {
		const r = discards.undo();
		if (!r) return;
		void tick().then(async () => {
			if (view === 'library') {
				const back = r.ids.filter((id) => shown.some((e) => e.id === id));
				if (back.length) {
					sel = back;
					// the keyboard to a drawn one (not one in a folded group; with every group folded, to the tab)
					const to = back.find((id) => order.includes(id)) ?? order[0];
					active = anchor = to ?? '';
					if (to) return focusTile(to);
				}
			}
			if (view === 'studies' && studyBySlug.has(r.ids[0])) {
				pickedStudy = r.ids[0];
				// (its cell is the picked one once the grid is drawn with it)
				await tick();
			}
			const bucket = `[data-verdict="${CSS.escape(r.ids[0])}"] [data-bucket-choice]`;
			const its =
				view === 'studies' ? ['[data-studies-grid] [data-cell][aria-pressed="true"]']
				// (one that was in none: the first of them)
				: view === 'compare' ? [`${bucket}[data-state="on"]`, bucket]
				: [];
			for (const to of [...its, '[data-board] [role="tab"][aria-selected="true"]']) {
				const there = document.querySelector<HTMLElement>(to);
				if (there) return there.focus();
			}
		});
	}
	const line = $derived(discards.line);
	const nameOf = (ids: string[]) => discardName(ids).name;
	let namedLine = $state<HTMLElement>();
	passOn(() => missing, () => namedLine, toSelected);
	// What was discarded in one press goes again in one, through the discards (their line says it).
	board.again = (lost) => {
		const gone = lost.filter((f) => f.op.patch.bucket === 'drop').map((f) => f.id);
		if (gone.length) setBucket(gone, 'drop');
		return lost.filter((f) => f.op.patch.bucket !== 'drop');
	};
	// The line comes to name another discard (a save answering, another window's change read): its 되돌리기 is a new
	// button. One that held the keyboard hands it on to the new one.
	let undoHeld = false;
	$effect.pre(() => {
		void line?.n;
		undoHeld = document.activeElement?.matches('[data-undo]') ?? false;
	});
	$effect(() => {
		void line?.n;
		if (!undoHeld) return;
		undoHeld = false;
		void tick().then(() => {
			if (document.activeElement === document.body) document.querySelector<HTMLElement>('[data-undo]')?.focus();
		});
	});
	function rate(ids: string[], v: -1 | 0 | 1) {
		for (const id of ids) {
			const cur = board.item(id).like ?? 0;
			const next = ids.length === 1 && v !== 0 && cur === v ? 0 : v;
			void board.send({ op: 'item', id, patch: { like: next, reasons: [] } });
		}
	}
	function basket(ids: string[]) {
		if (ids.length === 1) return toggleBasket(ids[0]);
		const all = ids.every((id) => ui.basket.includes(id));
		for (const id of ids) if (all === ui.basket.includes(id)) toggleBasket(id);
	}
	function focusNote() {
		document.querySelector<HTMLTextAreaElement>('[data-note-host] textarea')?.focus();
	}

	// Keyboard
	function onkeydown(e: KeyboardEvent) {
		// (before the board has been read nothing of it is seen: a key would act on it unseen)
		if (reading || e.defaultPrevented || keyBelongsElsewhere(e)) return;
		if (view !== 'library' && view !== 'triage') return;
		const c = commandOf(e);
		if (!c) return;
		if (view === 'library') libraryKey(c, e);
		else triageKey(c, e);
	}
	function common(c: Cmd, e: KeyboardEvent): boolean {
		const ids = targets();
		switch (c.k) {
			case 'bucket':
				if (!ids.length) return false;
				// a held key acts once: its repeats would go on to discard what each press selects next
				if (!e.repeat) setBucket(ids, c.b);
				return true;
			case 'like':
			case 'dislike':
			case 'clear':
				if (ids.length && !e.repeat) rate(ids, c.k === 'like' ? 1 : c.k === 'dislike' ? -1 : 0);
				return ids.length > 0;
			case 'basket':
				if (ids.length && !e.repeat) basket(ids);
				return ids.length > 0;
			case 'note':
				if (ids.length !== 1) return false;
				e.preventDefault();
				focusNote();
				return true;
			case 'search':
				e.preventDefault();
				searchOpen = true;
				void tick().then(() => searchEl?.focus());
				return true;
			case 'help':
				e.preventDefault();
				showHelp = true;
				return true;
		}
		return false;
	}
	/** The grid's tab stop: the active tile if it is drawn, else the first (one discarded, brought back while its group was
	 * folded, or in a folded group, has no tile to hold it). */
	const keyTile = $derived(active && order.includes(active) ? active : (order[0] ?? ''));
	/** A tile that takes the keyboard (Tab, a viewer closing on it) is where the keys go from: Enter opens it, the arrows
	 * move from it, and Shift extends from it when the range had no drawn start. */
	function onGridFocus(e: FocusEvent) {
		const id = (e.target as HTMLElement).closest?.('[data-tile]')?.getAttribute('data-tile');
		if (!id || !order.includes(id)) return;
		if (!anchor || !order.includes(anchor)) anchor = id;
		active = id;
	}
	function onBoardSurface(e: KeyboardEvent) {
		const t = e.target as HTMLElement;
		return t === document.body || !!t.closest?.('[data-tile]');
	}
	function libraryKey(c: Cmd, e: KeyboardEvent) {
		if (c.k === 'move') {
			if (!onBoardSurface(e)) return;
			e.preventDefault();
			const tiles = gridEl ? [...gridEl.querySelectorAll<HTMLElement>('[data-tile]')] : [];
			if (!tiles.length) return;
			const from = tiles.find((t) => t.dataset.tile === active);
			const to = from ? neighbour(tiles, from, c.dir) : tiles[0];
			const id = to?.dataset.tile;
			if (!id) return;
			if (c.extend && anchor) sel = range(anchor, id);
			else {
				sel = [id];
				anchor = id;
			}
			active = id;
			focusTile(id);
			return;
		}
		if (c.k === 'open') {
			// (a held Enter: the press that started it was on something else, 모두 버림 say, that left)
			// (not one that is not drawn: discarded, or in a folded group)
			if (e.repeat || !onBoardSurface(e) || !active || !order.includes(active)) return;
			e.preventDefault();
			openViewer(active);
			return;
		}
		if (c.k === 'esc') {
			if (sel.length) {
				e.preventDefault();
				clearSelection();
			}
			return;
		}
		if (c.k === 'prev' || c.k === 'next') return;
		common(c, e);
	}
	function triageKey(c: Cmd, e: KeyboardEvent) {
		if (c.k === 'move' || c.k === 'prev' || c.k === 'next') {
			const dir =
				c.k === 'prev' || (c.k === 'move' && c.dir === 'left')
					? -1
					: c.k === 'next' || (c.k === 'move' && c.dir === 'right')
						? 1
						: 0;
			if (!dir) return;
			e.preventDefault();
			jump(triIndex + dir);
			return;
		}
		if (c.k === 'esc') {
			e.preventDefault();
			void exitTriage();
			return;
		}
		if (c.k === 'open') return;
		if (common(c, e) && c.k === 'bucket' && advance) jump(triIndex + 1);
	}

	async function exportMd() {
		const md = boardMarkdown(board.state, (id) => board.item(id), (id) => board.hands(id));
		if (await copy(md)) toast.success('지금까지의 선택을 글(Markdown)로 복사했습니다', { description: '대화창에 붙여 넣으면 됩니다.' });
		else toast.error('복사하지 못했습니다');
	}

	// Live view
	/** What ← → move through: for a pin the study's elements; else the grid as it is drawn, if what opens is in it; else
	 * the study's (흐름 보기) or every element. */
	function viewerList({ startId: id, study, autoplay }: ViewerStep) {
		const own = study ? orderedElements(elementById.get(id)?.study ?? '').map((e) => e.id) : [];
		if (view === 'library' && (study ? autoplay && own.every((x) => order.includes(x)) : order.includes(id))) return order;
		if (study) return own;
		// They pass over what is discarded (unless it is the one opened).
		const rest = liveEls.map((e) => e.id);
		return rest.includes(id) ? rest : boardElements.map((e) => e.id);
	}
	/** Opens the live view on a history step of its own, so Back closes it. One opened over another (a request's chip)
	 * takes that one's step. */
	async function show(state: ViewerStep) {
		// (one just closed still has its step: this one's goes in its place)
		while (leaving) await leaving;
		landNow();
		viewer = { list: viewerList(state), ...state };
		viewerOpen = true;
		const next = { ...page.state, viewer: state };
		if (viewerStep) {
			viewerStep.state = state;
			void replaceState(written, next);
		} else viewerStep = { under: written, state, pushed: pushState(written, next) };
	}
	/** Esc or 닫기: the step goes with the live view, so the next Back goes where it went before. */
	function shut() {
		viewerOpen = false;
		const step = viewerStep;
		if (!step || leaving) return;
		leaving = (async () => {
			const gone = new Promise<void>((done) => (left = done));
			await step.pushed;
			// (Back pressed meanwhile has taken it already)
			if (viewerStep === step) {
				// By name where the browser can: places followed inside the study stand on this step, and going back by one
				// would only undo the last of them.
				const nav = window.navigation as Navigation | undefined;
				const under = nav?.entries()?.[(nav.currentEntry?.index ?? 0) - 1];
				if (nav && under) {
					const { committed, finished } = nav.traverseTo(under.key);
					for (const p of [committed, finished]) p?.catch(() => {});
				} else history.back();
				await Promise.race([gone, new Promise((done) => setTimeout(done, 1000))]);
			}
			leaving = null;
		})();
	}
	// Forward onto a live view's step opens it again as it was opened.
	$effect(() => {
		const state = page.state.viewer;
		if (!state || !ready) return;
		untrack(() => {
			if (viewerStep || leaving || !elementById.has(state.startId)) return;
			viewer = { list: viewerList(state), ...state };
			viewerOpen = true;
			viewerStep = { under: location.search, state, pushed: Promise.resolve() };
		});
	});
	const openViewer = (id: string) => void show({ startId: id });
	/** A study's elements in scroll order. */
	const orderedElements = (slug: string) => [...elementsOf(slug)].sort((a, b) => a.at - b.at);
	/** "전체 재생" / "흐름 보기": the study live from the top, playing (not with reduced motion). */
	function playStudy(slug: string) {
		const els = orderedElements(slug);
		if (els.length) void show({ startId: els[0].id, startAt: 0, autoplay: true, study: true });
	}
	/** A pinned moment from a request: the study at that position. */
	function openPin(target: string) {
		const p = parsePin(target);
		if (!p) return;
		const els = orderedElements(p.slug);
		if (!els.length) return;
		showRequests = false;
		const startAt = p.pos;
		const start = currentAt(flowOf(p.slug, false), startAt) ?? els[0];
		void show({ startId: start.id, startAt, study: true });
	}
	async function closeViewer(lastId: string) {
		// (another was opened as this one closed)
		if (viewerOpen) return;
		const id = lastId;
		viewer = null;
		if (view === 'library' && id) {
			await tick();
			focusTile(id);
		}
	}

	const elsByStudy: Record<string, BoardEl[]> = {};
	for (const e of boardElements) (elsByStudy[e.study] ??= []).push(e);

	// Tabs in the order of use. 하나씩 보기 is a view of the 요소 tab, not a tab of its own.
	const allTabs = [
		{ id: 'studies', label: '시안', icon: GalleryVertical, tip: '① 시안마다 어디에 쓸지 고릅니다. 그 시안의 요소가 따라갑니다.', count: () => `${progress.studies}/${liveStudies.length}`, countTip: '분류한 시안', ref: false },
		{ id: 'library', label: '요소', icon: LayoutGrid, tip: '② 부품을 고르고, 시안과 다르게 둘 요소만 따로 고릅니다.', count: () => `${progress.library}/${liveEls.length}`, countTip: '분류한 요소', ref: false },
		// Reference tabs: no step, no count; on a phone they show their icon only.
		{ id: 'compare', label: '비교', icon: Film, tip: '두 편에서 네 편을 나란히 놓고, 같은 장면을 함께 넘겨 봅니다.', count: undefined, countTip: '', ref: true },
		{ id: 'specs', label: '스펙', icon: ScrollText, tip: '시안마다 서체·색·움직임·효과를 정리한 스펙', count: undefined, countTip: '', ref: true },
		{ id: 'terms', label: '용어 사전', icon: BookA, tip: '전환·움직임·효과의 업계 용어와 공통 예시, 시안에서 쓰인 자리', count: undefined, countTip: '', ref: true },
		// Last, apart: what was discarded, to bring back. On a phone it shows its icon and count.
		{ id: 'dropped', label: '버린 것', icon: Trash2, tip: '시안·요소 탭에서 빠진 것을 여기에서 되살립니다.', count: () => String(droppedCount), countTip: '버린 시안과 요소', ref: false }
	] as const;
	const tabs = allTabs.filter((t) => hasView(t.id));
	const firstRef = tabs.find((t) => t.ref)?.id;
	const tabValue = $derived(view === 'triage' ? 'library' : view);
	const howTo = has.elements
		? [
				'시안을 누르면 옆에서 어디에 쓸지 고릅니다. 그 시안의 요소가 따라갑니다.',
				'요소 탭에서 좋은 부품에 좋아요를 누르고, 시안과 다르게 둘 요소만 따로 고릅니다.',
				'장면의 번호를 누르면 이름과 주소가 복사됩니다. 어느 대화에나 붙이고 부탁을 적습니다.',
				'고칠 곳은 크게 보기의 흐름 막대에서 요소나 지점을 담아 요청합니다. 보낸 뒤 대화창에 "보드 봐줘"라고 적습니다.'
			]
		: ['시안을 누르면 옆에서 어디에 쓸지 고릅니다.', '고칠 곳은 시안을 요청에 담아 한 줄 적어 보냅니다. 보낸 뒤 대화창에 "보드 봐줘"라고 적습니다.'];
	/** In 기본 order each study starts its own row inside a group. */
	const rowsByStudy = $derived(sort === 'board');
	function selectStudy(slug: string, items: BoardEl[]) {
		sel = items.map((e) => e.id);
		active = anchor = items[0]?.id ?? '';
		multi = true;
		void slug;
	}
	const openRequests = $derived(board.state.requests.filter((r) => r.status !== 'done').length);
	const requestBadge = $derived(ui.basket.length + openRequests);
	const groupLabel = $derived(groupings.find(([id]) => id === group)?.[1] ?? '');
	const sortLabel = $derived(sorts.find(([id]) => id === sort)?.[1] ?? '');
	const searching = $derived(searchOpen || q !== '');
	let findButton = $state<HTMLElement | null>(null);
	function closeFind() {
		q = '';
		searchOpen = false;
		void tick().then(() => findButton?.focus());
	}
	/** What the tab shows is still to be read (스펙 and 용어 사전 show nothing of the board's). */
	const reading = $derived(board.awaited && view !== 'specs' && view !== 'terms');
</script>

<svelte:head>
	<title>{hubTitle(`${project.name} 보드`)}</title>
	<link rel="stylesheet" href={cssHref} />
</svelte:head>

<svelte:window {onkeydown} />

<!-- For a layer that covers the line under the header. -->
{#snippet notice()}<SaveLine store={board} {nameOf} layer />{/snippet}
{#snippet viewToggle()}
	{@const item = 'h-full rounded-md px-2 text-[13px] text-foreground/60 hover:bg-transparent hover:text-foreground data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-sm'}
	<!-- (in the look of the tab row above it; a spacing of 0 would square its choices off) -->
	<ToggleGroup.Root
		type="single"
		spacing={1}
		aria-label="요소 보기"
		class="h-8 shrink-0 gap-0 bg-muted p-[3px] max-md:h-9"
		bind:value={() => view, (v) => v && (view = v as BoardView)}
	>
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<ToggleGroup.Item {...props} value="library" class={item} data-view-toggle="library"
						><LayoutGrid class="size-3.5" /><span class="max-md:sr-only">격자</span></ToggleGroup.Item
					>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content>요소를 썸네일로 훑고 고릅니다.</Tooltip.Content>
		</Tooltip.Root>
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<ToggleGroup.Item {...props} value="triage" class={item} data-view-toggle="triage"
						><Eye class="size-3.5" /><span class="max-md:sr-only">하나씩</span>{#if board.known}<span class="text-[11px] opacity-70 tabular-nums max-md:hidden">{unsortedAll}</span>{/if}</ToggleGroup.Item
					>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content>{unsortedKo} 요소를 하나씩 크게 보며 고릅니다.{#if board.known} ({unsortedAll}개){/if}</Tooltip.Content>
		</Tooltip.Root>
	</ToggleGroup.Root>
{/snippet}

{#snippet result()}
	{#if board.known}<span class="text-[13px] whitespace-nowrap text-muted-foreground tabular-nums" data-result><b class="font-semibold text-foreground">{shown.length}</b>개</span>{/if}
{/snippet}
{#snippet viewControls()}
	<label class="grid gap-1 text-xs text-muted-foreground"
		>묶기
		<Select.Root type="single" bind:value={group}>
			<Select.Trigger class="w-full text-[13px] text-foreground" aria-label="묶기">{groupLabel}</Select.Trigger>
			<Select.Content>
				{#each groupings as [id, label] (id)}<Select.Item value={id} {label} />{/each}
			</Select.Content>
		</Select.Root></label
	>
	<label class="grid gap-1 text-xs text-muted-foreground"
		>정렬
		<Select.Root type="single" bind:value={() => sort, (v) => (sort = v as SortId)}>
			<Select.Trigger class="w-full text-[13px] text-foreground" aria-label="정렬">{sortLabel}</Select.Trigger>
			<Select.Content>
				{#each sorts as [id, label] (id)}<Select.Item value={id} {label} />{/each}
			</Select.Content>
		</Select.Root></label
	>
	<div class="grid gap-2 text-xs text-muted-foreground">
		썸네일 크기
		<Slider type="single" min={sizeMin} max={360} step={2} value={size} onValueChange={setSize} aria-label="썸네일 크기" />
	</div>
{/snippet}

<Tooltip.Provider delayDuration={300}>
	<Tabs.Root
		bind:value={() => tabValue, (v) => (view = v as BoardView)}
		class={cn('flex min-h-dvh flex-col gap-0 bg-background text-[13px]', (view === 'triage' || view === 'specs' || view === 'terms') && 'h-dvh overflow-hidden')}
		style="--top-h: {topH}px; --sheet-h: 8px"
		data-sveltekit-reload
		data-board
		data-hub
	>
		<header class="sticky top-0 z-30 border-b bg-background" bind:offsetHeight={topH}>
			<!-- Header: title · tabs · actions -->
			<div class="flex h-13 min-w-0 items-center gap-3 px-4 max-md:h-12 max-md:gap-1.5 max-md:px-2">
				<h1 class="sr-only">{project.name} 보드</h1>
				<Tabs.List class="h-8 min-w-0 max-md:flex-1">
					{#each tabs as t (t.id)}
						{@const iconOnly = t.ref || t.id === 'dropped'}
						{#if t.id === firstRef || t.id === 'dropped'}<span class="mx-1 h-4 w-px shrink-0 bg-foreground/15 max-md:mx-0.5" aria-hidden="true"></span>{/if}
						{@const count = board.known ? t.count?.() : ''}
						<Tooltip.Root>
							<Tooltip.Trigger>
								{#snippet child({ props })}
									<Tabs.Trigger {...props} value={t.id} class={cn('h-7 min-w-0 gap-1.5 px-3 text-[13px] whitespace-nowrap md:flex-none max-md:flex-1 max-md:gap-1 max-md:px-1 max-[420px]:text-xs', iconOnly && 'max-md:flex-none max-md:px-2.5')}>
										<t.icon class={cn('size-3.5', !iconOnly && 'max-[420px]:hidden')} />
										{#if iconOnly}<span class="max-md:sr-only">{t.label}</span>{:else}{t.label}{/if}
										{#if t.count}
											{@const [n, of] = t.count().split('/')}
											<!-- (a phone has room for one number: how many there are) -->
											<!-- (until the board has been read there is nothing to count: only the room for it) -->
											<span class={cn('text-[11px] text-muted-foreground tabular-nums', !count && 'invisible')} data-progress={t.id} aria-label={count ? `${t.countTip} ${count}` : undefined}>{#if of}<span class="max-md:hidden">{n}/</span>{of}{:else}{n}{/if}</span>
										{/if}
									</Tabs.Trigger>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content class="max-w-64">{t.tip}{#if count} ({t.countTip} {count}){/if}</Tooltip.Content>
						</Tooltip.Root>
					{/each}
				</Tabs.List>
				<span class="flex-1 max-md:hidden"></span>
				<Saving store={board} />
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Button {...props} variant="outline" size="sm" class="relative h-8 shrink-0 gap-1.5 text-[13px] max-md:w-9 max-md:px-0" onclick={() => (showRequests = true)} aria-label="Claude에게 요청{requestBadge ? ` (${requestBadge})` : ''}">
								<MessageSquareText />
								<span class="max-md:hidden">Claude에게 요청</span>
								{#if requestBadge}<Badge class="h-4.5 min-w-4.5 rounded-full bg-brand px-1 text-[11px] text-brand-foreground tabular-nums max-md:absolute max-md:-top-1 max-md:-right-1">{requestBadge}</Badge>{/if}
							</Button>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content class="max-w-60">③ 요소·시안·짚은 지점을 담아 '여기에 써 줘', '이렇게 고쳐 줘'를 적어 보내는 곳</Tooltip.Content>
				</Tooltip.Root>
				<DropdownMenu.Root>
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props: tipProps })}
								<DropdownMenu.Trigger {...tipProps}>
									{#snippet child({ props })}
										<Button {...props} variant="ghost" size="icon" class="size-8" aria-label="더 보기"><Ellipsis /></Button>
									{/snippet}
								</DropdownMenu.Trigger>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>더 보기</Tooltip.Content>
					</Tooltip.Root>
					<DropdownMenu.Content align="end" class="w-60">
						<DropdownMenu.Item onSelect={() => (showHowTo = true)} data-howto><CircleHelp />쓰는 법</DropdownMenu.Item>
						<DropdownMenu.Item onSelect={exportMd}><ClipboardCopy />지금까지의 선택을 글로 복사</DropdownMenu.Item>
						<DropdownMenu.Item onSelect={() => (showHelp = true)}><Keyboard />단축키 보기<DropdownMenu.Shortcut>?</DropdownMenu.Shortcut></DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			</div>

			<!-- Toolbar: search · facet filters · result · grouping, sort, size -->
			{#if view === 'library' || view === 'triage'}
				<div class={cn('group/bar flex h-11 min-w-0 items-center gap-1.5 overflow-x-auto border-t px-4 [scrollbar-width:none] max-md:px-2', reading && 'invisible')} {@attach foldsWhenTight}>
					{@render viewToggle()}
					{#if phone}
						{#if searching}
							<FindField bind:q bind:el={searchEl} bind:open={searchOpen} label="요소 찾기" class="flex-1" onclose={closeFind} />
						{:else}
							<Tooltip.Root>
								<Tooltip.Trigger>
									{#snippet child({ props })}
										<Button {...props} bind:ref={findButton} variant="ghost" size="icon" class="size-9" aria-label="요소 찾기" onclick={() => { searchOpen = true; void tick().then(() => searchEl?.focus()); }}><Search /></Button>
									{/snippet}
								</Tooltip.Trigger>
								<Tooltip.Content>요소 찾기</Tooltip.Content>
							</Tooltip.Root>
							<Button variant="outline" size="sm" class="h-9 gap-1.5 text-[13px]" onclick={() => (filterSheet = true)} data-filter-sheet-button>
								<ListFilter />필터{#if chosenCount}<Badge class="h-4.5 min-w-4.5 rounded-full bg-brand px-1 text-[11px] text-brand-foreground">{chosenCount}</Badge>{/if}
							</Button>
							{#if chosenCount || q}
								<Button variant="ghost" size="sm" class="h-9 px-2 text-[13px] text-muted-foreground" onclick={clearAll}><X />지우기</Button>
							{/if}
							<span class="flex-1"></span>
							{@render result()}
							{#if view === 'library'}
								<Popover.Root>
									<Tooltip.Root>
										<Tooltip.Trigger>
											{#snippet child({ props: tipProps })}
												<Popover.Trigger {...tipProps}>
													{#snippet child({ props })}
														<Button {...props} variant="ghost" size="icon" class="size-9" aria-label="보기 설정: 묶기, 정렬, 크기"><SlidersHorizontal /></Button>
													{/snippet}
												</Popover.Trigger>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content>묶기 · 정렬 · 크기</Tooltip.Content>
									</Tooltip.Root>
									<Popover.Content align="end" class="w-64 gap-3">{@render viewControls()}</Popover.Content>
								</Popover.Root>
							{/if}
						{/if}
					{:else}
						<FindField bind:q bind:el={searchEl} label="요소 찾기" class="min-w-40 group-data-tight/bar:min-w-24" />
						{#each primary as f (f.id)}
							<FacetButton label={f.title} facets={[f]} {choice} {counts} ontoggle={toggle} width={f.look === 'cover' ? 'w-72' : 'w-60'} />
						{/each}
						<FacetButton label="필터" facets={more} {choice} {counts} ontoggle={toggle} more width="w-60" />
						{#if chosenCount || q}
							<Button variant="ghost" size="sm" class="h-8 px-2 text-[13px] text-muted-foreground" onclick={clearAll}><X />지우기</Button>
						{/if}
						<span class="flex-1"></span>
						{@render result()}
						{#if view === 'library'}
							<Popover.Root>
								<!-- (it is given the focus as the bar folds, also after a choice by hand: then without its words over the header) -->
								<Tooltip.Root ignoreNonKeyboardFocus>
									<Tooltip.Trigger>
										{#snippet child({ props: tipProps })}
											<Popover.Trigger {...tipProps}>
												{#snippet child({ props })}
													<Button {...props} variant="ghost" size="icon" class="size-8 shrink-0 group-not-data-tight/bar:hidden" aria-label="보기 설정: 묶기, 정렬, 크기" data-folded><SlidersHorizontal /></Button>
												{/snippet}
											</Popover.Trigger>
										{/snippet}
									</Tooltip.Trigger>
									<Tooltip.Content>묶기 · 정렬 · 크기</Tooltip.Content>
								</Tooltip.Root>
								<Popover.Content align="end" class="w-64 gap-3">{@render viewControls()}</Popover.Content>
							</Popover.Root>
							<Select.Root type="single" bind:value={group}>
								<Select.Trigger class="shrink-0 gap-1 text-[13px] whitespace-nowrap group-data-tight/bar:hidden" aria-label="묶기" data-folds><span class="text-muted-foreground">묶기</span>{groupLabel}</Select.Trigger>
								<Select.Content>
									{#each groupings as [id, label] (id)}<Select.Item value={id} {label} />{/each}
								</Select.Content>
							</Select.Root>
							<Select.Root type="single" bind:value={() => sort, (v) => (sort = v as SortId)}>
								<Select.Trigger class="shrink-0 gap-1 text-[13px] whitespace-nowrap group-data-tight/bar:hidden" aria-label="정렬"><span class="text-muted-foreground">정렬</span>{sortLabel}</Select.Trigger>
								<Select.Content>
									{#each sorts as [id, label] (id)}<Select.Item value={id} {label} />{/each}
								</Select.Content>
							</Select.Root>
							<Tooltip.Root>
								<Tooltip.Trigger>
									{#snippet child({ props })}
										<div {...props} class="w-24 shrink-0 px-1 group-data-tight/bar:hidden">
											<Slider type="single" min={sizeMin} max={360} step={2} value={size} onValueChange={setSize} aria-label="썸네일 크기" />
										</div>
									{/snippet}
								</Tooltip.Trigger>
								<Tooltip.Content>썸네일 크기</Tooltip.Content>
							</Tooltip.Root>
						{/if}
					{/if}
				</div>
			{/if}
			<div role="status">
				{#if missing}
					<p bind:this={namedLine} class="border-t px-4 py-0.5 text-xs leading-6 break-keep text-muted-foreground max-md:px-2" data-named-line>
						{missing.said}: <span class="mr-1.5 text-foreground [overflow-wrap:anywhere]">{missing.names}</span>
						{#if missing.own}<button type="button" class="mr-1.5 inline-block leading-6 text-foreground underline underline-offset-4" onclick={bringBack} data-named-restore>되살리기</button>{/if}
						{#if missing.dropped}<button type="button" class="inline-block leading-6 text-foreground underline underline-offset-4" onclick={showDropped} data-named-dropped>「버린 것」에서 보기</button>{/if}
					</p>
				{/if}
				{#if line && (view === 'studies' || view === 'library' || view === 'triage' || view === 'compare')}
					<p class="border-t px-4 py-0.5 text-xs leading-6 break-keep text-muted-foreground max-md:px-2" data-discard-line>
						버렸습니다: <span class="text-foreground">{line.name}</span>{#if line.detail}<span>{' · '}{line.detail}</span>{/if}
						{#key line.n}<button
								type="button"
								data-undo
								aria-label="{line.name} 되돌리기"
								class="ml-1.5 inline-block leading-6 text-foreground underline underline-offset-4"
								onclick={undoDiscard}
								onkeydown={onePress}>되돌리기</button
							>{/key}
						<span class="ml-1.5 max-md:hidden">「버린 것」 탭에서도 되살릴 수 있습니다.</span>
					</p>
				{/if}
			</div>
			{#if board.mode === 'local'}
				<p class="border-t bg-muted px-4 py-1 text-xs text-muted-foreground">이 기기에만 저장됩니다. 미리보기 서버의 저장 기능에 닿지 않아 이 브라우저에 남깁니다.</p>
			{/if}
			<SaveLine store={board} {nameOf} />
		</header>

		{#if reading}<Reading store={board} what="보드를" />{/if}
		<!-- Every tab's content, once for the board (a box of its own would change how the tabs fill the window). -->
		<main class={cn('contents', reading && 'invisible')}>
		<Tabs.Content value="library" class="m-0 min-h-0">
			{#if view === 'library'}
			<!-- (a container would hold the phone's buttons, fixed to the window, to itself) -->
			<div class={cn(!phone && '@container')} bind:clientWidth={room}>
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
			<div
				class={cn('grid items-start', phone ? 'grid-cols-1' : inspecting ? 'grid-cols-[minmax(0,1fr)_360px]' : 'grid-cols-1 @min-[1000px]:grid-cols-[minmax(0,1fr)_360px]')}
				onmousedowncapture={onAgain}
				onclickcapture={onAgain}
				ondblclickcapture={onAgain}
			>
				<div class="min-w-0 px-4 pt-2 pb-10 max-md:px-2" style="--tile: {size}px">
					{#if termsFound.length}
						<p class="flex flex-wrap items-baseline gap-x-1.5 text-[13px] leading-6 text-muted-foreground" data-terms-found>
							용어 사전:
							{#each termsFound as t, i (t.id)}{#if i}<span aria-hidden="true">·</span>{/if}<a href="?v=terms&term={encodeURIComponent(t.id)}" class="rounded-sm text-foreground underline decoration-foreground/25 underline-offset-4 outline-none hover:decoration-foreground focus-visible:ring-2 focus-visible:ring-foreground" onclick={(e) => openTerm(e, t.id)}>{t.ko}</a>{/each}
						</p>
					{/if}
					{#if shown.length === 0}
						<div class="mt-6 grid justify-items-center gap-2 rounded-lg border border-dashed py-12 text-center">
							<p class="text-sm font-medium">조건에 맞는 요소가 없습니다</p>
							<Button variant="outline" size="sm" class="h-8 text-[13px]" onclick={clearAll}>조건 지우기</Button>
						</div>
					{/if}
					<!-- (each run of tiles is a list of its own: a list holds nothing but what is picked in it, and between the runs
					     stand headings and buttons. The arrow keys go through them all.) -->
					<div bind:this={gridEl} data-grid onfocusin={onGridFocus}>
						{#each groups as g (g.key)}
							{@const shut = isCollapsed(g.key)}
							<section role={g.option && 'group'} aria-label={g.option?.title} class="mb-2">
								{#if g.option}
									<h2 class="sticky z-10 -mx-4 bg-background px-4 max-md:-mx-2 max-md:px-2" style="top: var(--top-h)">
										<button
											type="button"
											class="flex h-9 w-full items-center gap-2 rounded-md px-1 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
											aria-expanded={!shut}
											aria-controls="g-{g.key}"
											onclick={() => toggleGroup(g.key)}
											data-group-head
										>
											<ChevronDown class={cn('size-3.5 shrink-0 text-muted-foreground transition-transform', shut && '-rotate-90')} />
											{#if g.option.cover}
												<span class="h-[22px] w-9 shrink-0 overflow-hidden rounded-[3px] bg-muted" aria-hidden="true"
													>{#if ready}<img src={g.option.cover} alt="" loading="lazy" class="size-full object-cover" />{/if}</span
												>
											{/if}
											<span class="text-[13px] font-semibold whitespace-nowrap">{g.option.title}</span>
											{#if g.option.what}<span class="min-w-0 truncate text-xs text-muted-foreground max-md:hidden" title={g.option.what}>{g.option.what}</span>{/if}
											<span class="ml-auto shrink-0 text-xs whitespace-nowrap text-muted-foreground tabular-nums" data-count>{g.items.length}</span>
										</button>
									</h2>
								{/if}
								{#if !shut}
									<div id="g-{g.key}" class="py-1">
										{#each rowsByStudy ? studyRuns(g.items) : [{ study: '', items: g.items }] as run (run.study + run.items[0].id)}
											{#if run.study}
												{@const st = studyBySlug.get(run.study)}
												{@const sb = board.item(run.study).bucket}
												<div class="mt-1 flex h-6 items-center gap-2 text-xs first:mt-0" data-study-row={run.study}>
													<button
														type="button"
														class="flex h-6 min-w-0 scroll-mt-[calc(var(--top-h)+44px)] items-center gap-2 rounded-sm px-1 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
														onclick={() => selectStudy(run.study, run.items)}
														title="이 시안의 요소 {run.items.length}개 모두 고르기"
													>
														<span class="shrink-0 font-semibold whitespace-nowrap tabular-nums">{st?.label}</span>
														<span class="truncate text-muted-foreground" title={saidOf(project, run.study)}>{saidOf(project, run.study)}</span>
														{#if sb}<Badge variant="outline" class="h-4.5 shrink-0 rounded-sm px-1 text-xs font-normal" data-study-bucket={sb}>{bucketKo[sb]}</Badge>{/if}
														<span class="shrink-0 whitespace-nowrap text-muted-foreground tabular-nums">{run.items.length}</span>
													</button>
													<Button variant="ghost" size="xs" class="ml-auto h-6 shrink-0 scroll-mt-[calc(var(--top-h)+44px)] gap-1 px-1.5 text-xs text-muted-foreground" onclick={() => playStudy(run.study)} data-play-study
														><Play class="size-3" />전체 재생</Button
													>
												</div>
											{/if}
											<div
												role="listbox"
												aria-label="{(run.study ? studyBySlug.get(run.study)?.label : g.option?.title) ?? '모든'} 요소"
												aria-multiselectable="true"
												class="grid gap-2 py-1 max-md:gap-1.5"
												style="grid-template-columns: repeat(auto-fill, minmax(min(var(--tile), 100%), 1fr))"
											>
												{#each run.items as el (el.id)}
													{@const eff = effective(board, el)}
													<Tile
														{el}
														item={board.item(el.id)}
														inBasket={ui.basket.includes(el.id)}
														bucket={eff.bucket}
														inherited={eff.inherited}
														selected={sel.includes(el.id)}
														active={el.id === keyTile}
														onpick={pick}
														onopen={openViewer}
													/>
												{/each}
											</div>
										{/each}
									</div>
								{/if}
							</section>
						{/each}
					</div>
					{#if phone}
						<div class="fixed inset-x-3 bottom-3 z-20 flex justify-end gap-2">
							{#if multi}
								<span class="mr-auto self-center rounded-md bg-background/95 px-2 py-1 text-[13px] shadow-sm">{sel.length}개 선택</span>
								<Button size="sm" class="h-10 text-[13px] shadow-md" disabled={!sel.length} onclick={() => (multiSheet = true)}>고른 것 정리</Button>
								<Button variant="outline" size="sm" class="h-10 bg-background text-[13px] shadow-md" onclick={clearSelection}>그만</Button>
							{:else}
								<Button variant="outline" size="sm" class="h-10 bg-background text-[13px] shadow-md" aria-pressed={multi} onclick={() => (multi = true)}>여러 개 고르기</Button>
							{/if}
						</div>
					{/if}
				</div>
				{#if !phone && (inspecting || !narrow)}
					<aside class={cn('sticky overflow-y-auto overscroll-contain border-l bg-card', !inspecting && '@max-[1000px]:hidden')} style="top: var(--top-h); height: calc(100dvh - var(--top-h))" aria-label="고른 요소">
						<Inspector
							{board}
							els={selEls}
							{choice}
							onopen={openViewer}
							onclose={clearSelection}
							onpick={pick}
							{only}
							bulkBucket={(b) => setBucket(sel, b)}
							bulkLike={(v) => rate(sel, v)}
							bulkBasket={() => basket(sel)}
							onplaystudy={playStudy}
							onleave={focusTile}
						/>
					</aside>
				{/if}
			</div>
			</div>
			{:else if view === 'triage'}
			<Triage
				{board}
				{queue}
				index={triIndex}
				{unsortedOnly}
				{advance}
				{live}
				onjump={jump}
				onunsortedOnly={(v) => (unsortedOnly = v)}
				onadvance={(v) => (advance = v)}
				onlive={(v) => { choseLive = true; live = v; }}
				onexit={exitTriage}
				onfollow={(i) => (triIndex = i)}
			/>
			{/if}
		</Tabs.Content>
		<Tabs.Content value="studies" class="m-0">
			{#if view === 'studies'}<StudiesView {board} {elsByStudy} bind:picked={pickedStudy} at={askedAt} bind:kind={studyKind} onkind={keepKind} bind:q {phone} onopen={openViewer} onflow={playStudy} oncompare={openPair} onspec={has.specs ? openSpec : undefined} canSpec={hasSpec} onhelp={() => (showHelp = true)} paused={!!viewer || showRequests || reading} covered={!!viewer} {notice} />{/if}
		</Tabs.Content>
		<!-- 비교 and 스펙 load their code only when opened, so the board stays as light as before. -->
		<Tabs.Content value="compare" class="m-0">
			{#if view === 'compare'}
				{#await import('#lib/compare/CompareView.svelte') then m}<m.default {board} bind:of={() => pairOf, takePair} bind:ats={pairAt} from={pickedStudy} onflow={playStudy} canFlow={(slug) => elementsOf(slug).length > 0} onspec={has.specs ? openSpec : undefined} canSpec={hasSpec} onhelp={() => (showHelp = true)} paused={!!viewer || showRequests || reading} covered={!!viewer} />{/await}
			{/if}
		</Tabs.Content>
		<!-- 스펙 and 용어 사전 are the two halves of one view: one panel, so the place in each survives a switch. -->
		<Tabs.Content value={view === 'terms' ? 'terms' : 'specs'} class="m-0 flex min-h-0 flex-1 flex-col">
			{#if view === 'specs' || view === 'terms'}
				{#await import('#lib/specs-draft/SpecsView.svelte') then m}
					<m.default
						bind:tab={() => (view === 'terms' ? 'terms' : 'studies'), (t) => (view = t === 'terms' ? 'terms' : 'specs')}
						place={specPlace}
						onplace={(p) => {
							// (the first it tells of is what it opened instead of what the address named)
							if (named.length && specPlace.s !== named[0] && p.s !== specPlace.s) named = [];
							specPlace = p;
						}}
						back={entryFrom ? { label: entryFrom === 'compare' ? '비교로 돌아가기' : '시안으로 돌아가기', go: () => history.go(-entryDepth) } : undefined}
					/>
				{/await}
			{/if}
		</Tabs.Content>
		<Tabs.Content value="dropped" class="m-0">
			{#if view === 'dropped'}<DroppedView {board} />{/if}
		</Tabs.Content>
		</main>
	</Tabs.Root>

	<!-- Phone: the inspector as a bottom sheet -->
	<Sheet.Root
		open={phone && inspecting && (!multi || multiSheet) && !viewer}
		onOpenChange={(o) => {
			// Hidden while the live view is open (it comes back after); only a real close clears.
			if (o || viewer) return;
			if (multi) multiSheet = false;
			else clearSelection();
		}}
	>
		<Sheet.Content side="bottom" class="max-h-[62dvh] gap-0 overflow-y-auto p-0" data-sveltekit-reload>
			<Sheet.Header class="sr-only"><Sheet.Title>고른 요소</Sheet.Title><Sheet.Description>분류·평가·메모</Sheet.Description></Sheet.Header>
			<Inspector
				{board}
				els={selEls}
				{choice}
				closable={false}
				onopen={openViewer}
				onclose={clearSelection}
				onpick={pick}
				{only}
				bulkBucket={(b) => setBucket(sel, b)}
				bulkLike={(v) => rate(sel, v)}
				bulkBasket={() => basket(sel)}
				onplaystudy={playStudy}
			/>
			{@render notice()}
		</Sheet.Content>
	</Sheet.Root>

	<!-- Phone: every facet in one bottom sheet -->
	<Sheet.Root bind:open={filterSheet}>
		<Sheet.Content side="bottom" class="max-h-[80dvh] gap-2 p-0" data-sveltekit-reload>
			<Sheet.Header class="px-4 pt-4 pb-0">
				<Sheet.Title>필터</Sheet.Title>
				<Sheet.Description>스타일·주제·쓰임 등으로 좁힙니다. 같은 항목 안에서는 하나라도 맞으면, 항목끼리는 모두 맞아야 보입니다.</Sheet.Description>
			</Sheet.Header>
			<FacetList facets={filterable} {choice} {counts} ontoggle={toggle} placeholder="스타일·주제·쓰임 찾기" class="min-h-0 flex-1 px-2" />
			<Sheet.Footer class="flex-row gap-2 border-t p-3">
				<Button variant="ghost" class="flex-1" onclick={clearAll} disabled={!chosenCount && !q}>지우기</Button>
				<Button class="flex-1" onclick={() => (filterSheet = false)}>{shown.length}개 보기</Button>
			</Sheet.Footer>
		</Sheet.Content>
	</Sheet.Root>

	<!-- Requests to Claude. Mounted only while open, so it lands above the live view when opened from it. -->
	{#if showRequests || requestsMounted}
	<Sheet.Root bind:open={showRequests} onOpenChangeComplete={(o) => (requestsMounted = o)}>
		<Sheet.Content side="right" class="w-full gap-3 overflow-y-auto sm:max-w-md" data-sveltekit-reload data-over-viewer>
			<Sheet.Header class="pb-0">
				<Sheet.Title>Claude에게 요청</Sheet.Title>
				<Sheet.Description>요소·시안·짚은 지점을 담고 한 줄 적어 보냅니다. <b class="font-semibold text-foreground">보낸 뒤 대화창에서 '보드 봐줘'라고 하면</b> Claude가 읽고 여기에 답을 답니다.</Sheet.Description>
			</Sheet.Header>
			<div class="px-4 pb-6">
				<RequestsPanel {board} onopen={(id) => { showRequests = false; openViewer(id); }} onopenpin={openPin} />
			</div>
			{@render notice()}
		</Sheet.Content>
	</Sheet.Root>
	{/if}

	{#if viewer}
		{#key viewer}
			<LiveViewer
				{board}
				bind:open={() => viewerOpen, (o) => { if (!o) shut(); }}
				list={viewer.list}
				startId={viewer.startId}
				startAt={viewer.startAt}
				autoplay={viewer.autoplay}
				onclose={closeViewer}
				onrequest={() => (showRequests = true)}
				requestCount={requestBadge}
				{notice}
			/>
		{/key}
	{/if}
	<ShortcutsDialog bind:open={showHelp} />
	<Dialog.Root bind:open={showHowTo}>
		<Dialog.Content class="sm:max-w-md" data-sveltekit-reload>
			<Dialog.Header>
				<Dialog.Title>쓰는 법</Dialog.Title>
				<Dialog.Description>위의 탭 순서대로 씁니다.</Dialog.Description>
			</Dialog.Header>
			<ol class="grid gap-2 text-[13px] leading-relaxed">
				{#each howTo as line, i (i)}
					<li class="grid grid-cols-[20px_1fr] gap-1"><span class="font-semibold tabular-nums">{'①②③④'[i]}</span>{line}</li>
				{/each}
			</ol>
		</Dialog.Content>
	</Dialog.Root>
	<Toaster position="bottom-right" richColors={false} />
</Tooltip.Provider>
