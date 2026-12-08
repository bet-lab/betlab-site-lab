// The hub's boards: every project with a built board page, in the registry's order. The board is
// the hub's one screen: the first screen (/) and a kind's root (/sites/) open a board, and the
// board's header switches between the projects' boards.
import { kinds } from './projects.js';

export type HubBoard = {
	kind: string;
	id: string;
	name: string;
	/** Path from the site's root, without slashes at either end ('sites/betlab/board'). */
	path: string;
};

export const boards: HubBoard[] = kinds.flatMap((k) =>
	k.projects
		.filter((p) => p.pages.some((g) => g.slug === 'board'))
		.map((p) => ({ kind: k.id, id: p.id, name: p.name, path: `${k.id}/${p.id}/board` }))
);

/** A project's other pages (brand, references …), shown in its board's menu. */
export const pagesOf = (kind: string, id: string) =>
	kinds.find((k) => k.id === kind)?.projects.find((p) => p.id === id)?.pages.filter((g) => g.slug !== 'board') ?? [];

/** The query keys of the board that stood at / before the hub; on / they meant other things. */
export const firstBoardKeys = ['view', 'open', 'q', 'b', 'like', 'role', 'device', 'topic', 'round'];

// The board this browser opened last, so / reopens it. A convenience only: when the storage is
// blocked or empty, / opens the first board.
const lastKey = 'hub-last-board';

export function rememberBoard(path: string) {
	try {
		localStorage.setItem(lastKey, path);
	} catch {
		// Storage blocked (private window, previews): / opens the first board.
	}
}

export function lastBoard(): HubBoard | undefined {
	try {
		const path = localStorage.getItem(lastKey);
		return boards.find((b) => b.path === path);
	} catch {
		return undefined;
	}
}
