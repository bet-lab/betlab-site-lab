// Where the hub opens. The first screen (/) and a kind's root (/sites/) open the project this
// browser was last in, at its first page (the board), else the first project in the registry.
import { pathOf, projects, type HubProject } from './projects.js';

/** The query keys of the board that stood at / before the hub; on / they meant other things. */
export const firstBoardKeys = ['view', 'open', 'q', 'b', 'like', 'role', 'device', 'topic', 'round'];

// The project this browser was in last, as '<kind>/<project>'. A convenience only: when the storage
// is blocked or empty, the hub opens the first project. (Under this key the hub once kept a board's
// path, 'sites/betlab/board'; its first two parts still name the project.)
const lastKey = 'hub-last-board';

export function rememberProject(p: HubProject) {
	try {
		localStorage.setItem(lastKey, `${p.kind}/${p.id}`);
	} catch {
		// Storage blocked (private window, previews): the hub opens the first project.
	}
}

export function lastProject(): HubProject | undefined {
	try {
		const [kind, id] = (localStorage.getItem(lastKey) ?? '').split('/');
		return projects.find((p) => p.kind === kind && p.id === id);
	} catch {
		return undefined;
	}
}

export const homePath = (p: HubProject) => pathOf(p);
