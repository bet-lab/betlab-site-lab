// Before the 사이트 tab saved its marks on the board state, the first-round candidates were picked
// on the page and the picks were kept in this browser only (localStorage `dartwork-refs-picks`, the
// candidate numbers, which the hub's one list keeps as each site's `refero.n`). A browser that still
// has them gives them to the board once, as likes: a site whose mark was ever given on the board
// (liked, disliked, or cleared) keeps it. The old list is left in place. What has been moved is
// noted per board (the server's, or this browser's when there is no server), site by site, so a
// move that fails in part goes on with the rest the next time.
import type { BoardStore } from '#lib/board/store.svelte.js';
import { itemsOf, markKey } from '#lib/library/index.js';

const candidates = itemsOf('dartwork', 'site').filter((s) => s.refero);

const PICKS = 'dartwork-refs-picks';
/** `<key>-server` or `<key>-local`: the whole move made, and the sites moved so far. */
const MOVED = 'dartwork-refs-picks-moved';
const DONE = 'dartwork-refs-picks-done';

function read(key: string): unknown {
	try {
		return JSON.parse(localStorage.getItem(key) ?? 'null');
	} catch {
		// No storage (private window, blocked site data) or a damaged value: as if none.
		return null;
	}
}

function write(key: string, value: unknown) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// Cannot note it: the next opening checks again and skips what is already on the board.
	}
}

/** Moves this browser's old picks onto the board, once. Call when the board has been read (its
 * mode is not 'loading' and it has no error). Returns how many became likes. */
export async function movePicks(store: BoardStore): Promise<number> {
	// A board that could not be read is not written to: the page says so and the move waits.
	if (store.mode === 'loading' || store.error) return 0;
	const board = store.mode;
	if (typeof read(`${MOVED}-${board}`) === 'string') return 0;
	const saved = read(PICKS);
	const picks = Array.isArray(saved) ? saved.filter((n): n is number => typeof n === 'number') : [];
	if (picks.length === 0) return 0;
	const was = read(`${DONE}-${board}`);
	const done = new Set(Array.isArray(was) ? was.filter((s): s is string => typeof s === 'string') : []);

	let moved = 0;
	let failed = false;
	for (const n of picks) {
		const c = candidates.find((x) => x.refero?.n === n);
		if (!c) continue;
		const slug = c.slug;
		if (done.has(slug)) continue;
		const id = markKey(c);
		// A mark of this site still on its way may yet fail and be undone: the site waits for the
		// next time, when the board says what it kept.
		if (store.pending.some((p) => p.op.op === 'item' && p.op.id === id)) {
			failed = true;
			continue;
		}
		// (the board's confirmed state: a seed is no mark)
		if (store.base.items[id]?.like === undefined) {
			if (!(await store.send({ op: 'item', id, patch: { like: 1 } }))) {
				failed = true;
				continue;
			}
			moved++;
		}
		done.add(slug);
		write(`${DONE}-${board}`, [...done]);
	}
	if (!failed) write(`${MOVED}-${board}`, new Date().toISOString());
	return moved;
}
