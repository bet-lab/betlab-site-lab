// One small page per moved address (src/lib/hub/moved.ts), forwarding to where it went.
import { error } from '@sveltejs/kit';
import { isBuilt } from '#lib/board/data.js';
import { moveOf, moves, type Move } from '#lib/hub/moved.js';
import { movedPath } from '../../params.js';
import type { EntryGenerator, PageLoad } from './$types';

/** Only addresses whose new page is built get a forwarding page (a removed study has none). */
const lands = (m: Move) => {
	const [kind, project, ...rest] = m.to.split('/');
	return rest.length === 1 && isBuilt(kind, project, rest[0]);
};

export const entries: EntryGenerator = () => moves.filter(lands).map((m) => ({ old: m.from }));

export const load: PageLoad = ({ params }) => {
	const move = moveOf(movedPath(params.old));
	if (!move || !lands(move)) error(404, 'Not found');
	return { move };
};
