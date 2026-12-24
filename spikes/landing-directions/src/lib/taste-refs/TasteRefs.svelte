<script lang="ts">
	// Style canvases: the taste of a reference site (its colours, fonts, type scale and elements,
	// rebuilt in code) as the web-design-taste skill writes it, one canvas per site. A page of the
	// hub's common library (registry.ts, shared): the same canvases under every project.
	// The canvases are not in this repository: the preview server reads them from a folder outside it
	// (serve.mjs --taste) and lists them at /refs/taste/index.json, so one made later shows here
	// without a rebuild. Without that server the page says there is nothing to show.
	// Three columns: the canvases (each with its colours, fonts and site), the canvas itself in a
	// sandboxed frame (whole, or one piece alone: the canvas's own ?solo=<id>), and what the owner does
	// with it: copy its name and address to paste into a conversation, or leave a request on a project's
	// board ("taste:<canvas>/<piece>", target.ts), which the agent reads with the board's requests,
	// or discard it. A discarded canvas or piece (bucket 'drop' under the same id, in the hub's common
	// store: serve.mjs, shared/common) leaves the list and the agent's references and waits on the
	// 「버린 것」 tab, to be brought back or, when the owner asks, cleaned up from the folder.
	import { onMount, tick, untrack } from 'svelte';
	import { replaceState } from '$app/navigation';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import Search from '@lucide/svelte/icons/search';
	import SwatchBook from '@lucide/svelte/icons/swatch-book';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import Undo2 from '@lucide/svelte/icons/undo-2';
	import { headersOfChange } from '#lib/board/sending.js';
	import { BoardStore, LIMIT_MS, SLOW_MS } from '#lib/board/store.svelte.js';
	import { onePress } from '#lib/board/view/held.js';
	import { requestKo, type BoardRequest } from '#lib/board/types.js';
	import CopyLink from '#lib/hub/CopyLink.svelte';
	import { discardsAgain } from '#lib/hub/discard.js';
	import Discarded, { type DiscardedRow } from '#lib/hub/Discarded.svelte';
	import HubFrame, { type FrameTab } from '#lib/hub/HubFrame.svelte';
	import { passOn } from '#lib/hub/passOn.svelte.js';
	import { projects } from '#lib/hub/projects.js';
	import { rowOn } from '#lib/hub/row.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { cn } from '#lib/utils.js';
	import { askArrived, askOf, asksLeft, askStored, keepAsk, readAsks, type Ask, type Left } from './asks.svelte.js';
	import { parseTasteTarget, tasteHandle, tasteHref, tasteTarget, type TasteRef } from './target.js';

	let { kind, project }: { kind: string; project: string } = $props();

	type Canvas = {
		slug: string;
		title: string;
		source: string;
		feels: string;
		dir: string;
		values: { name: string; value: string }[];
		pieces: { id: string; name: string; w?: number }[];
		updated: string;
	};
	/** A request on a project's board that names a canvas of this library. */
	type Sent = BoardRequest & { key: string; projectName: string };
	const keyOf = (p: { kind: string; id: string }) => `${p.kind}/${p.id}`;

	/** From this page (/<kind>/<project>/taste/) to the site's root. */
	const SITE = '../../../';
	const ROOT = `${SITE}refs/taste/`;
	/** A list longer than this gets a search field. */
	const SEARCH_FROM = 8;
	/** How long until a board that does not answer is asked again. */
	const AGAIN_MS = 5000;
	const WHOLE = '';

	let canvases = $state<Canvas[]>([]);
	let status = $state<'loading' | 'ready' | 'unavailable'>('loading');
	/** The canvas and the piece of it that are open, as picked or as the address asks. One that was discarded before the
	 * address named it, or in another window while it is open, is shown all the same (with what is being written about it),
	 * and said to be, with 되살리기; one that is not there (it may have left the folder) is `named`. */
	let open = $state('');
	let piece = $state(WHOLE);
	let query = $state('');
	/** The frame's box, to fit a piece shown alone into it. */
	let boxW = $state(0);
	let boxH = $state(0);

	/** The project whose board was picked last. */
	// svelte-ignore state_referenced_locally
	let picked = $state(`${kind}/${project}`);
	/** The project whose board a request is on its way to. */
	let sending = $state('');
	let sendNote = $state('');
	/** It takes long, which is said. */
	let sendingSlow = $state(false);
	$effect(() => {
		if (!sending) return;
		const t = setTimeout(() => (sendingSlow = true), SLOW_MS);
		return () => {
			clearTimeout(t);
			sendingSlow = false;
		};
	});
	/** The requests naming a canvas, by the project whose board they are on, as last read (a board not read yet is not here). */
	let boards = $state.raw<Record<string, Sent[]>>({});
	const sent = $derived(
		Object.values(boards)
			.flat()
			.sort((a, b) => b.t.localeCompare(a.t))
	);
	/** The boards that do not answer, with how many times in a row. */
	let silent = $state.raw<Record<string, number>>({});
	/** False once the page is left: a list that arrives later changes nothing, least of all the address. */
	let alive = true;

	/** The hub's common store (the same under every project): here, what the owner discarded. */
	const common = new BoardStore(`${SITE}shared/common/api/board`, { seed: {}, localKey: 'hub-common-v1', drafts: false });
	const isDropped = (id: string) => common.item(id).bucket === 'drop';
	/** The canvases and pieces not discarded. */
	const live = $derived(canvases.filter((c) => !isDropped(tasteTarget({ canvas: c.slug }))));
	let tab = $state('canvases');
	/**
	 * The discards pressed here and saved, with the order they were pressed in. The line names the last one pressed that
	 * is discarded still: a later one that failed, or one brought back, leaves the one before it said; a 되살리기 that
	 * fails says it again. One the saved board shows brought back (here, or in another window) leaves the list: discarded
	 * again elsewhere, it is not this page's to undo.
	 */
	let saved = $state<{ n: number; id: string; name: string }[]>([]);
	let discards = 0;
	const dropped = $derived(
		saved.filter((e) => isDropped(e.id)).reduce<(typeof saved)[number] | null>((a, e) => (!a || e.n > a.n ? e : a), null)
	);
	$effect(() => {
		const keep = saved.filter((e) => common.base.items[e.id]?.bucket === 'drop');
		if (keep.length !== saved.length) saved = keep;
	});
	// The line comes to name another discard (a save answering, another window's change read): its 되돌리기 is a new
	// button. One that held the keyboard hands it on — to the new 되돌리기, else to the button that discards.
	let undoHeld = false;
	$effect.pre(() => {
		void dropped?.n;
		undoHeld = document.activeElement?.matches('[data-undo]') ?? false;
	});
	$effect(() => {
		void dropped?.n;
		if (!undoHeld) return;
		undoHeld = false;
		void tick().then(() => {
			if (document.activeElement !== document.body) return;
			(document.querySelector<HTMLElement>('[data-undo]') ?? document.querySelector<HTMLElement>('[data-discard]'))?.focus();
		});
	});
	/** The keyboard was on a control that has just gone (a button, a row): it goes on to 되돌리기 — unless it has moved
	 * to another control meanwhile (it is then neither on the page's body nor on a panel around 되돌리기). */
	const toUndo = () =>
		void tick().then(() => {
			const undo = document.querySelector<HTMLElement>('[data-undo]');
			const at = document.activeElement;
			if (undo && (!at || at === document.body || at.contains(undo))) undo.focus();
		});
	/** Counts the owner's moves (a canvas, a piece, a discard, 되돌리기): a failed discard puts the view back only if there
	 * was none since. */
	let navs = 0;

	// One view, as every hub page shows its views: the canvases, with how many there are.
	/** What the 「버린 것」 tab lists: a discarded canvas, and a discarded piece of any canvas still in the folder. */
	const droppedRows = $derived(
		canvases.flatMap((c): DiscardedRow[] => {
			const whole = tasteTarget({ canvas: c.slug });
			const rows: DiscardedRow[] = isDropped(whole)
				? [{ id: whole, title: c.title, sub: `${c.slug} · 캔버스 전체`, by: common.hands(whole).bucket }]
				: [];
			for (const p of c.pieces) {
				const id = tasteTarget({ canvas: c.slug, piece: p.id });
				if (isDropped(id)) rows.push({ id, title: p.name, sub: `${c.slug}/${p.id} · ${c.title}`, by: common.hands(id).bucket });
			}
			return rows;
		})
	);
	const tabs: FrameTab[] = $derived([
		{ id: 'canvases', label: '캔버스', icon: SwatchBook, count: status === 'ready' ? String(live.length) : undefined, countLabel: '캔버스' },
		{
			id: 'dropped',
			label: '버린 것',
			icon: Trash2,
			count: status === 'ready' ? String(droppedRows.length) : undefined,
			countLabel: '버린 캔버스와 조각',
			lead: '버린 캔버스와 조각은 목록과 에이전트의 참고에서 빠집니다. 파일은 대화에서 "버린 것 정리해"라고 하면 목록을 확인받고 지웁니다.'
		}
	]);
	const current = $derived(canvases.find((c) => c.slug === open) ?? live[0]);
	const currentPieces = $derived.by(() => {
		const c = current;
		if (!c) return [];
		return c.pieces.filter((p) => (c.slug === open && p.id === piece) || !isDropped(tasteTarget({ canvas: c.slug, piece: p.id })));
	});
	const currentPiece = $derived(current?.slug === open ? currentPieces.find((p) => p.id === piece) : undefined);
	/** What is asked for and is not there; the first canvas, or its own whole, is shown instead until something is picked. */
	const named = $derived.by(() => {
		if (status !== 'ready' || common.awaited || !open) return null;
		if (!canvases.some((c) => c.slug === open)) return { said: '이 목록에 없는 캔버스입니다', name: open };
		return piece && !currentPiece ? { said: '이 캔버스에 없는 조각입니다', name: tasteHandle({ canvas: open, piece }) } : null;
	});
	/** What is shown was discarded: the 정리 section offers 되살리기 instead. */
	const shownDropped = $derived.by(() => {
		if (!current) return '';
		const whole = tasteTarget({ canvas: current.slug });
		if (isDropped(whole)) return whole;
		const one = currentPiece && tasteTarget({ canvas: current.slug, piece: currentPiece.id });
		return one && isDropped(one) ? one : '';
	});
	let tidy = $state<HTMLElement>();
	// 되살리기 goes once it is pressed, and what discards takes its place.
	passOn(() => shownDropped, () => tidy, () => tidy?.querySelector('button')?.focus());
	/** Pieces of the shown canvas that were discarded: the canvas itself still draws them until it is cleaned up. */
	const droppedHere = $derived(current ? current.pieces.length - currentPieces.length : 0);
	const shown = $derived.by(() => {
		const q = query.trim().toLowerCase();
		if (!q) return live;
		return live.filter((c) => [c.title, c.slug, c.source, c.feels, ...fontsOf(c)].some((s) => s.toLowerCase().includes(q)));
	});
	const ref = $derived(current ? { canvas: current.slug, piece: currentPiece?.id } : undefined);
	const handle = $derived(ref ? tasteHandle(ref) : '');
	/** What is being written about the canvas that is open, and whose board it is for: picked with it, else the one picked last. */
	const ask = $derived(ref && askOf(ref.canvas));
	const text = $derived(ask?.text ?? '');
	const sendTo = $derived(ask && projects.some((p) => keyOf(p) === ask.to) ? ask.to : picked);
	const reachable = $derived(!silent[sendTo]);
	/** What it is about: the piece it was begun for, which another piece (or the whole) opened by an address, or in another
	 * window, leaves as it is; a new one is about what is open. */
	const about = $derived<TasteRef | undefined>(ref && (ask ? { canvas: ref.canvas, piece: ask.piece || undefined } : ref));
	const aboutHandle = $derived(about ? tasteHandle(about) : '');
	const elsewhere = $derived(aboutHandle !== handle);
	let field = $state<HTMLTextAreaElement | null>(null);
	let elsewhereLine = $state<HTMLElement>();
	passOn(() => elsewhere, () => elsewhereLine, () => field?.focus());
	const pieceLabel = $derived(currentPiece?.name ?? '캔버스 전체');
	/**
	 * A piece alone is drawn at 1:1 (the canvas's ?solo, its width plus the page's 8px margins): where
	 * the column is narrower, the frame is laid out that wide and scaled down to fit, so nothing is cut.
	 */
	const soloW = $derived(currentPiece ? (currentPiece.w ?? 640) + 16 : 0);
	const scale = $derived(currentPiece && boxW > 0 ? Math.min(1, boxW / soloW) : 1);
	const frameSrc = $derived(current ? `${ROOT}${current.slug}/${currentPiece ? `?solo=${encodeURIComponent(currentPiece.id)}` : ''}` : '');
	/** The file of what is open, which an agent opens: copied under its name and address. */
	const file = $derived(current ? `${current.dir}/index.html${currentPiece ? `?solo=${currentPiece.id}` : ''}` : '');
	const sentHere = $derived(current ? sent.filter((r) => r.targets.some((t) => parseTasteTarget(t)?.canvas === current.slug)) : []);
	const nameOfProject = (key: string) => projects.find((p) => keyOf(p) === key)?.name ?? key;
	const projectLabel = $derived(nameOfProject(sendTo));

	/** A colour value opaque enough to read as a swatch (a hairline at 6 % is not one). */
	function opaque(value: string) {
		if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) return true;
		if (/^#([0-9a-f]{4}|[0-9a-f]{8})$/i.test(value)) {
			const a = value.length === 5 ? value[4] + value[4] : value.slice(7, 9);
			return parseInt(a, 16) >= 128;
		}
		const m = /^(?:rgba?|hsla?|oklch|oklab|lab|lch)\(([^)]*)\)$/i.exec(value);
		if (!m) return false;
		const alpha = /(?:,|\/)\s*([\d.]+)(%?)\s*$/.exec(m[1]);
		const parts = m[1].split(/[\s,/]+/).filter(Boolean);
		// rgb(a, b, c) / oklch(l c h) without an alpha part
		if (!alpha || parts.length < 4) return true;
		return Number(alpha[1]) / (alpha[2] ? 100 : 1) >= 0.5;
	}
	const coloursOf = (c: Canvas) => c.values.filter((v) => opaque(v.value));
	/** The first family of each font value (--taste-sans, --taste-serif …). */
	function fontsOf(c: Canvas) {
		const names = c.values
			.filter((v) => /(^|-)(sans|serif|mono|display|font|type|face)($|-)/.test(v.name))
			.map((v) => v.value.split(',')[0].trim().replace(/^["']|["']$/g, ''))
			.filter((f) => f && !/^(system-ui|sans-serif|serif|monospace|ui-\w+)$/.test(f));
		return [...new Set(names)];
	}
	/** The projects whose boards hold a request for this canvas. */
	const usedBy = (c: Canvas) => [
		...new Set(sent.filter((r) => r.targets.some((t) => parseTasteTarget(t)?.canvas === c.slug)).map((r) => r.projectName))
	];
	const boardApi = (key: string) => `${SITE}${key}/api/board`;

	async function load() {
		try {
			const res = await fetch(`${ROOT}index.json`, { cache: 'no-cache' });
			if (!res.ok) throw new Error(String(res.status));
			const data = (await res.json()) as { canvases?: Canvas[] };
			canvases = Array.isArray(data.canvases) ? data.canvases : [];
			status = 'ready';
			reconcile();
		} catch {
			if (status === 'loading') status = 'unavailable';
		}
	}

	let reads = 0;
	/** The reading of each board that told last: one begun before it that answers after it tells nothing more. */
	const told: Record<string, number> = {};
	/** The requests naming a canvas on a project's board, read from the server: whether that answered. */
	async function readBoard(key: string): Promise<boolean> {
		const nth = ++reads;
		let naming: Sent[] | undefined;
		try {
			const res = await fetch(boardApi(key), { cache: 'no-store', headers: { accept: 'application/json' }, signal: AbortSignal.timeout(LIMIT_MS) });
			if (res.ok && (res.headers.get('content-type') ?? '').includes('json')) {
				const s = (await res.json()) as { requests?: BoardRequest[] };
				naming = (Array.isArray(s.requests) ? s.requests : [])
					.filter((r) => Array.isArray(r.targets) && r.targets.some((t) => parseTasteTarget(t)))
					.map((r) => ({ ...r, key, projectName: nameOfProject(key) }));
			}
		} catch {
			// It does not answer.
		}
		if (!alive || nth < (told[key] ?? 0)) return !!naming;
		told[key] = nth;
		if (naming) boards = { ...boards, [key]: naming };
		if (!naming || silent[key]) silent = { ...silent, [key]: naming ? 0 : (silent[key] ?? 0) + 1 };
		// What had left for it with no word since is there after all.
		for (const { canvas, left } of asksLeft()) {
			if (left.to !== key || !arrived(canvas, left)) continue;
			askArrived(canvas, left);
			if (ref?.canvas === canvas) sendNote = saidOf(left);
		}
		return !!naming;
	}
	const readBoards = () => projects.forEach((p) => void readBoard(keyOf(p)));
	// The board a request is for does not answer: it is asked again, each time it does not.
	$effect(() => {
		void silent;
		if (status !== 'ready' || reachable) return;
		const t = setTimeout(readBoard, AGAIN_MS, sendTo);
		return () => clearTimeout(t);
	});
	/** The requests on its board that say the very same. */
	const saying = (canvas: string, { text, piece, to }: Omit<Left, 'known'>) =>
		(boards[to] ?? []).filter((r) => r.text === text.trim() && r.targets.includes(tasteTarget({ canvas, piece })));
	const arrived = (canvas: string, left: Left) => saying(canvas, left).some((r) => !left.known.includes(r.id));
	const saidOf = ({ to }: Left) => `${nameOfProject(to)} 보드의 요청함에 남겼습니다.`;

	/** After each reading of the list: where nothing is asked for, the first canvas is open, and the address says so. */
	function reconcile() {
		// (before the marks have been read, the first may be one that was discarded)
		if (!alive || common.awaited || open || !current) return;
		show(current);
		place();
	}
	/** Open a canvas: whole, or at the piece the request being written is about, while that is there. */
	function show(c: Canvas) {
		open = c.slug;
		const about = c.pieces.find((p) => p.id === askOf(c.slug)?.piece)?.id;
		piece = about && !isDropped(tasteTarget({ canvas: c.slug, piece: about })) ? about : WHOLE;
	}

	function place() {
		// Only the canvas view says its place: on the 「버린 것」 tab the address names that tab (HubFrame), and the frame
		// keeps the canvas view's place for when it comes back.
		if (tab !== 'canvases') return;
		const q = new URLSearchParams();
		if (open) {
			q.set('ref', open);
			if (piece) q.set('piece', piece);
		}
		const s = q.toString();
		replaceState(s ? `?${s}` : location.pathname, {});
	}

	function select(c: Canvas) {
		navs++;
		if (c.slug === open && !named) return;
		show(c);
		place();
	}

	function pickPiece(id: string) {
		if (!current) return;
		navs++;
		const along = !elsewhere;
		open = current.slug;
		piece = currentPieces.some((p) => p.id === id) ? id : WHOLE;
		// (what is being written about what was open goes along)
		if (along) write({ piece });
		place();
	}
	// What was said of sending was about what was shown then.
	$effect(() => {
		void handle;
		sendNote = '';
	});

	/**
	 * Discard what is shown (the piece, else the whole canvas); the page goes on at once to the canvas whole, or to the
	 * next canvas (else the one before). A save that fails puts back what was shown, if the owner has not moved since.
	 * (`t`: one that was not saved before, and goes again; what is shown stays, if that is another by now.)
	 */
	async function discard(t: TasteRef | undefined = ref) {
		if (!t || !current || !common.known) return;
		const id = tasteTarget(t);
		const name = tasteHandle(t);
		const here = name === handle;
		// a discard is a move too: a later one, made while this one is saving, is not undone by this one failing
		const was = { open, piece, navs: here ? ++navs : -1 };
		const mine = ++discards;
		if (here) {
			const i = live.indexOf(current);
			const next = t.piece ? undefined : (live[i + 1] ?? live[i - 1]);
			open = t.piece ? current.slug : '';
			piece = WHOLE;
			if (next) show(next);
		}
		const saving = common.send({ op: 'item', id, patch: { bucket: 'drop' } });
		place();
		const ok = await saving;
		if (!alive) return;
		if (ok) {
			// said once the saved board has it discarded (not a later press of it still saving)
			// (it takes the place of an earlier discard of the same thing, and not of a later one whose save answered first)
			if (common.base.items[id]?.bucket === 'drop' && !saved.some((e) => e.id === id && e.n > mine))
				saved = [...saved.filter((e) => e.id !== id), { n: mine, id, name }];
			reconcile();
			// With nothing left the page shows its empty state: the keyboard goes to its 되돌리기.
			if (!live.length) toUndo();
		} else if (navs === was.navs) {
			({ open, piece } = was);
			place();
			// the button came back with what it discards: the keyboard, left on none (the button had gone), goes back to it
			void tick().then(() => {
				if (document.activeElement === document.body) document.querySelector<HTMLElement>('[data-discard]')?.focus();
			});
		}
	}

	discardsAgain(common, (id) => {
		const t = parseTasteTarget(id);
		if (t && current) void discard(t);
		return !!t && !!current;
	});

	/**
	 * Bring back what was discarded, at once; what 되돌리기 brings back is opened again, and the keyboard goes to its
	 * canvas. A save that fails takes it away again (what was open before is, if the owner has not moved since), and
	 * 되돌리기 with it comes back.
	 */
	function restore(id: string, reopen = false): Promise<boolean> {
		const from = { open, piece };
		const saving = common.send({ op: 'item', id, patch: { bucket: null } });
		const t = parseTasteTarget(id);
		// Only what the store shows as back, on a canvas that is shown, is opened (a change it could not even start to save,
		// or a piece of a canvas discarded meanwhile, leaves the view as it is).
		if (reopen && t && !isDropped(id) && live.some((c) => c.slug === t.canvas)) {
			navs++;
			open = t.canvas;
			piece = t.piece ?? WHOLE;
			place();
			// 되돌리기 is gone with the line: the keyboard goes to the canvas's row, straight away (not when the save answers)
			void tick().then(() => document.querySelector<HTMLElement>(`[data-ref="${t.canvas}"]`)?.focus());
		}
		const was = navs;
		return saving.then((ok) => {
			// failed, it is discarded again, and the line says it once more if it was this page's discard
			if (!ok && alive && reopen && navs === was) {
				({ open, piece } = from);
				place();
			}
			if (!ok && alive && saved.some((e) => e.id === id)) toUndo();
			return ok;
		});
	}

	// (also once the marks have been read, or a canvas brought back where none was left)
	$effect(() => {
		void current?.slug;
		void common.awaited;
		untrack(reconcile);
	});
	// Back on the canvas view from the 「버린 것」 tab: the address says what is shown again.
	$effect(() => {
		if (tab === 'canvases' && status === 'ready') untrack(place);
	});

	/** What is being written, with what was changed of it now. */
	function write(now: Partial<Ask>) {
		if (!about) return;
		picked = now.to ?? sendTo;
		keepAsk(about.canvas, { text, piece: about.piece ?? WHOLE, to: picked, left: ask?.left, ...now });
	}

	/** Leave it on its board. What is typed while it goes stays; where no answer comes, the board tells whether it is there. */
	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!about || sending || !reachable || text.trim() === '') return;
		const { canvas, piece = WHOLE } = about;
		const now = { text, piece, to: sendTo };
		const name = aboutHandle;
		sending = nameOfProject(now.to);
		sendNote = '';
		write(now);
		let there = false;
		/** What its board said against it. (An answer without that is not the board's: what stands in front of its server gave it.) */
		let why = '';
		// (what its board has of the very same is known before it goes: one more there is this one)
		if (boards[now.to] || (await readBoard(now.to))) {
			const left: Left = { ...now, known: saying(canvas, now).map((r) => r.id) };
			const writing = askOf(canvas);
			if (writing) keepAsk(canvas, { ...writing, left });
			there = await fetch(boardApi(left.to), {
				method: 'POST',
				headers: headersOfChange(),
				body: JSON.stringify({ op: 'request.add', targets: [tasteTarget({ canvas, piece })], text: left.text.trim() }),
				signal: AbortSignal.timeout(LIMIT_MS)
			}).then(
				async (res) => {
					if (res.ok) return true;
					const said = (await res.json().catch(() => undefined))?.error;
					if (typeof said === 'string') why = said;
					return false;
				},
				() => false
			);
			if (there) askArrived(canvas, left);
			const read = readBoard(left.to);
			if (!there) {
				await read;
				there = arrived(canvas, left);
			}
			if (there && ref?.canvas === canvas) sendNote = saidOf(left);
		}
		if (!there) {
			const failed = `${sending} 보드에 남기지 못했습니다${why && `(서버의 답: ${why})`}.`;
			sendNote =
				ref?.canvas !== canvas
					? `${name}에 대한 요청을 ${failed} 쓰던 글은 그 캔버스에 남아 있습니다.`
					: why
						? failed
						: `${failed} 잠시 뒤에 다시 눌러 주세요.`;
		}
		sending = '';
	}

	onMount(() => {
		const q = new URLSearchParams(location.search);
		open = q.get('ref') ?? '';
		piece = q.get('piece') ?? WHOLE;
		readAsks();
		void load();
		readBoards();
		void common.start();
		// A canvas made, or a request answered, while the page was open shows when the window comes back.
		const onFocus = () => {
			void load();
			readBoards();
		};
		// Brought back (Back), it has heard nothing meanwhile: what was written or sent in another window is taken up first.
		const onReturn = (e: PageTransitionEvent) => {
			if (!e.persisted) return;
			readAsks();
			onFocus();
		};
		window.addEventListener('focus', onFocus);
		window.addEventListener('pageshow', onReturn);
		window.addEventListener('storage', askStored);
		return () => {
			alive = false;
			common.stop();
			window.removeEventListener('focus', onFocus);
			window.removeEventListener('pageshow', onReturn);
			window.removeEventListener('storage', askStored);
		};
	});

	function onListKey(e: KeyboardEvent) {
		const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
		if (!d) return;
		const nav = e.currentTarget as HTMLElement;
		const from = (e.target as HTMLElement).closest<HTMLElement>('[data-ref]')?.dataset.ref;
		const i = shown.findIndex((c) => c.slug === from);
		const next = shown[i + d];
		if (!next) return;
		e.preventDefault();
		select(next);
		nav.querySelector<HTMLElement>(`[data-ref="${next.slug}"]`)?.focus();
	}
</script>

<HubFrame
	base={SITE}
	title="스타일 참고"
	{tabs}
	store={common}
	nameOf={(id) => {
		const t = parseTasteTarget(id);
		return t && tasteHandle(t);
	}}
	bind:tab
>
	<div class="contents" role="status">
		{#if named && tab !== 'dropped'}<p class="text-xs text-muted-foreground" data-named-line>{named.said}: <span class="text-foreground [overflow-wrap:anywhere]">{named.name}</span></p>{/if}
	</div>
	{#if tab === 'dropped'}
		<Discarded rows={droppedRows} ready={common.known} onrestore={(id) => restore(id)}>
			{#snippet thumb(r)}
				{@const c = canvases.find((x) => x.slug === parseTasteTarget(r.id)?.canvas)}
				<span class="flex size-full" aria-hidden="true">
					{#each c ? coloursOf(c) : [] as v (v.name)}<span class="h-full min-w-0 flex-1" style:background={v.value}></span>{/each}
				</span>
			{/snippet}
		</Discarded>
	{:else if status === 'loading'}
		<div class="h-[calc(100dvh-5rem)]"></div>
	{:else if !current}
		<div class="grid h-[calc(100dvh-5rem)] place-items-center rounded-lg border bg-muted/40">
			<div class="grid max-w-sm gap-1 text-center">
				<p class="text-sm font-medium">
					{status === 'unavailable'
						? '이 주소에서는 스타일 캔버스를 읽을 수 없습니다'
						: canvases.length
							? '남은 스타일 캔버스가 없습니다'
							: '아직 뽑은 스타일 캔버스가 없습니다'}
				</p>
				<p class="text-xs text-muted-foreground">
					{status === 'unavailable'
						? '미리보기 서버에서 열면 캔버스 목록이 보입니다.'
						: canvases.length
							? '버린 캔버스는 「버린 것」 탭에서 되살릴 수 있습니다.'
							: '참고 사이트의 스타일을 캔버스로 뽑으면 여기에 쌓입니다.'}
				</p>
				{#if dropped}
					<p class="text-xs text-muted-foreground" role="status">
						버렸습니다: <span class="font-mono">{dropped.name}</span>
						{#key dropped.n}<button type="button" data-undo aria-label={`${dropped.name} 되돌리기`} class="ml-1 inline-block leading-6 text-foreground underline underline-offset-4" onkeydown={onePress} onclick={() => dropped && restore(dropped.id, true)}>되돌리기</button>{/key}
					</p>
				{/if}
			</div>
		</div>
	{:else}
		<div
			class="grid grid-cols-[15rem_minmax(0,1fr)_18rem] items-start gap-4 max-xl:grid-cols-[13rem_minmax(0,1fr)] max-lg:grid-cols-1"
		>
			<!-- The canvases -->
			<div class="grid content-start gap-2 lg:sticky lg:top-[calc(var(--top-h)+11px)]">
				{#if canvases.length > SEARCH_FROM}
					<div class="relative">
						<Search class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
						<Input bind:value={query} placeholder="사이트·서체·느낌으로 찾기" aria-label="캔버스 찾기" class="h-8 pl-8 text-[13px]" />
					</div>
				{/if}
				<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
				<nav
					aria-label="스타일 캔버스"
					class="grid content-start gap-1 overflow-y-auto lg:max-h-[calc(100dvh-var(--top-h)-75px)] max-lg:grid-flow-col max-lg:auto-cols-[15rem] max-lg:overflow-x-auto max-lg:pb-1"
					onkeydown={onListKey}
				>
					{#each shown as c (c.slug)}
						{@const colours = coloursOf(c)}
						{@const fonts = fontsOf(c)}
						{@const users = usedBy(c)}
						<button
							type="button"
							data-ref={c.slug}
							aria-current={c.slug === current.slug ? 'true' : undefined}
							class={cn(
								'grid min-w-0 gap-2 rounded-lg border border-transparent p-2 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset',
								c.slug === current.slug && rowOn
							)}
							onclick={() => select(c)}
						>
							<span class="flex h-7 overflow-hidden rounded-md border" aria-hidden="true">
								{#each colours as v (v.name)}
									<span class="h-full min-w-0 flex-1" style:background={v.value}></span>
								{/each}
							</span>
							<span class="grid min-w-0 gap-0.5">
								<span class="truncate text-sm font-medium">{c.title}</span>
								<span class="truncate text-xs text-muted-foreground">
									{[fonts.join(' · '), c.source].filter(Boolean).join(' — ')}
								</span>
								{#if users.length}
									<span class="flex flex-wrap gap-1 pt-0.5">
										{#each users as u (u)}<Badge variant="outline" class="h-4.5 px-1.5 text-xs">{u}</Badge>{/each}
									</span>
								{/if}
							</span>
						</button>
					{:else}
						<p class="px-2 py-3 text-xs text-muted-foreground">찾는 캔버스가 없습니다.</p>
					{/each}
				</nav>
			</div>

			<!-- The canvas -->
			<section aria-label={current.title} class="grid min-w-0 content-start gap-2">
				<div class="grid min-w-0 gap-2">
					<div class="min-w-0">
						<div class="flex min-w-0 items-baseline gap-2">
							<h2 class="truncate text-base font-semibold">{current.title}</h2>
							{#if current.source}
								<a
									href="https://{current.source}/"
									target="_blank"
									rel="noreferrer"
									class="inline-flex min-h-6 shrink-0 items-center gap-0.5 rounded-sm text-xs text-muted-foreground underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground"
								>
									{current.source}<ArrowUpRight class="size-3" aria-hidden="true" /><span class="sr-only">(새 탭)</span>
								</a>
							{/if}
						</div>
						{#if current.feels}<p class="truncate text-xs text-muted-foreground" title={current.feels}>{current.feels}</p>{/if}
					</div>
					<div class="flex min-w-0 items-center gap-2">
					<Select.Root type="single" value={current.slug === open ? piece : WHOLE} onValueChange={pickPiece}>
						<Select.Trigger class="w-80 max-w-full min-w-0 gap-1 text-[13px]" aria-label="볼 조각">
							<span class="truncate">{pieceLabel}</span>
						</Select.Trigger>
						<Select.Content>
							<Select.Item value={WHOLE} label="캔버스 전체" />
							<Select.Separator />
							{#each currentPieces as p (p.id)}<Select.Item value={p.id} label={p.name} />{/each}
						</Select.Content>
					</Select.Root>
					<Button variant="outline" size="sm" class="shrink-0" href={frameSrc} target="_blank" rel="noreferrer">새 탭에서 열기</Button>
					</div>
				</div>
				<div
					class="relative h-[calc(100dvh-12.25rem)] min-h-[28rem] w-full overflow-hidden rounded-lg border bg-muted"
					bind:clientWidth={boxW}
					bind:clientHeight={boxH}
				>
					{#key frameSrc}
						<iframe
							src={frameSrc}
							title="{current.title} {pieceLabel}"
							sandbox="allow-scripts"
							class="absolute top-0 left-0 origin-top-left border-0"
							style:width={currentPiece ? `${soloW}px` : '100%'}
							style:height={currentPiece && boxH > 0 ? `${boxH / scale}px` : '100%'}
							style:transform={scale < 1 ? `scale(${scale})` : undefined}
						></iframe>
					{/key}
				</div>
				<p class="text-xs text-muted-foreground">
					{#if !currentPiece}
						빈 곳을 끌어 옮기고, ⌘·Ctrl과 스크롤로 확대합니다. 1은 전체 맞춤(Fit), 0은 처음 배율(Reset)입니다.
					{:else if scale < 1}
						조각 하나를 칸에 맞춰 {Math.round(scale * 100)}%로 봅니다. 실제 크기는 새 탭에서 봅니다.
					{:else}
						조각 하나를 실제 크기로 봅니다.
					{/if}
				</p>
			</section>

			<!-- What to do with it: its name for a conversation, a request for a project's board -->
			<aside aria-label="이름과 요청" class="grid content-start gap-5 max-xl:col-span-2 max-xl:grid-cols-2 max-lg:col-span-1 max-lg:grid-cols-1">
				<section class="grid content-start gap-2" aria-labelledby="taste-ref-title">
					<h3 id="taste-ref-title" class="text-xs font-medium text-muted-foreground">이름</h3>
					<p class="font-mono text-sm [overflow-wrap:anywhere]">{handle}</p>
					<p class="text-xs leading-relaxed text-muted-foreground">
						{currentPiece ? '이 조각을' : '이 캔버스를'} 대화에서 가리킬 때 이 이름을 쓰거나, 이름과 주소를 복사해 붙여 넣습니다.
					</p>
					<CopyLink name={handle} href={tasteHref({ canvas: current.slug, piece: currentPiece?.id }, '../')} more={file} class="-ml-2" />
				</section>

				<section class="grid content-start gap-2" aria-labelledby="taste-ask-title">
					<h3 id="taste-ask-title" class="text-xs font-medium text-muted-foreground">요청</h3>
					<form class="grid gap-2" onsubmit={submit}>
						<Select.Root type="single" bind:value={() => sendTo, (to) => write({ to })}>
							<Select.Trigger class="w-full text-[13px]" aria-label="요청을 남길 프로젝트">
								<span class="text-muted-foreground">프로젝트</span>{projectLabel}
							</Select.Trigger>
							<Select.Content>
								{#each projects as p (keyOf(p))}<Select.Item value={keyOf(p)} label={p.name} />{/each}
							</Select.Content>
						</Select.Root>
						<Textarea
							bind:ref={field}
							bind:value={() => text, (text) => write({ text })}
							aria-label="{aboutHandle}에 대한 요청"
							placeholder="{currentPiece ? '이 조각을' : '이 캔버스를'} 어디에 어떻게 쓸지"
							class="min-h-24 text-[13px]"
						/>
						{#if elsewhere}
							<p bind:this={elsewhereLine} class="text-xs leading-relaxed text-muted-foreground" data-ask-elsewhere>
								<span class="font-mono">{aboutHandle}</span>에 대해 쓰던 글입니다.
								<button type="button" class="inline-block leading-6 text-foreground underline underline-offset-4" onclick={() => write({ piece: currentPiece?.id ?? WHOLE })}>
									<span class="font-mono">{handle}</span>에 대한 글로 바꾸기
								</button>
							</p>
						{/if}
						<Button type="submit" size="sm" class="justify-self-start" disabled={!!sending || text.trim() === '' || !reachable}>
							요청 남기기
						</Button>
						<p class="min-h-4 text-xs text-muted-foreground" role="status">
							{#if sendingSlow}
								{sending} 보드에 남기는 중입니다.
							{:else if sendNote}
								{sendNote}
							{:else if reachable}
								{aboutHandle}에 대한 요청으로 {projectLabel} 보드에 남습니다.
							{:else}
								보드 서버에 닿지 않아 지금은 남길 수 없습니다. 다시 닿으면 남길 수 있습니다.
							{/if}
						</p>
					</form>
				</section>

				<section
					bind:this={tidy}
					class="grid content-start gap-2"
					aria-labelledby="taste-drop-title"
					onkeydowncapture={(e) => {
						// (each button gives way to the other, with the keyboard: a held key presses only the first)
						if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
					}}
				>
					<h3 id="taste-drop-title" class="text-xs font-medium text-muted-foreground">정리</h3>
					{#if shownDropped}
						<Button variant="outline" size="sm" class="justify-self-start" disabled={!common.known} onclick={() => restore(shownDropped)}>
							<Undo2 />되살리기
						</Button>
					{:else}
						<Button variant="outline" size="sm" class="justify-self-start" disabled={!common.known} data-discard onclick={() => discard()}>
							<Trash2 />{currentPiece ? '이 조각 버림' : '이 캔버스 버림'}
						</Button>
					{/if}
					<p class="text-xs leading-relaxed text-muted-foreground" role="status">
						{#if shownDropped}
							{shownDropped === tasteTarget({ canvas: current.slug }) ? '버린 캔버스입니다.' : '버린 조각입니다.'} 목록과 참고에서 빠져 있습니다.
						{:else if dropped}
							버렸습니다: <span class="font-mono">{dropped.name}</span>
							{#key dropped.n}<button type="button" data-undo aria-label={`${dropped.name} 되돌리기`} class="ml-1 inline-block leading-6 text-foreground underline underline-offset-4" onclick={() => dropped && restore(dropped.id, true)}>되돌리기</button>{/key}
						{:else}
							낡았거나 취향에서 멀어졌으면 목록과 참고에서 뺍니다. 「버린 것」 탭에서 되살릴 수 있습니다.
							{#if droppedHere && !currentPiece}버린 조각 {droppedHere}개는 정리할 때까지 전체 보기에 남습니다.{/if}
						{/if}
					</p>
				</section>

				{#if sentHere.length}
					<section class="grid content-start gap-2" aria-labelledby="taste-sent-title">
						<h3 id="taste-sent-title" class="text-xs font-medium text-muted-foreground">이 캔버스에 남긴 요청 {sentHere.length}</h3>
						<ul class="grid gap-2">
							{#each sentHere as r (`${r.key}:${r.id}`)}
								<li class="grid gap-1 rounded-lg border p-2">
									<div class="flex flex-wrap items-center gap-1.5 text-xs">
										<Badge variant={r.status === 'done' ? 'secondary' : 'outline'} class="h-4.5 px-1.5 text-xs">{requestKo[r.status]}</Badge>
										<span class="font-medium">{r.projectName}</span>
										{#each r.targets.map(parseTasteTarget).filter((x) => x?.canvas === current.slug) as t, i (i)}
											<span class="font-mono text-muted-foreground">{t ? tasteHandle(t) : ''}</span>
										{/each}
									</div>
									<p class="text-[13px] leading-snug whitespace-pre-line">{r.text}</p>
									{#if r.reply}<p class="text-xs leading-snug whitespace-pre-line text-muted-foreground">{r.reply}</p>{/if}
								</li>
							{/each}
						</ul>
					</section>
				{/if}
			</aside>
		</div>
	{/if}
</HubFrame>
