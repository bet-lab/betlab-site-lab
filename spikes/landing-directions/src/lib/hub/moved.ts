// Addresses that moved when the hub was split into kinds and projects (/<kind>/<project>/…). Each
// old address is a small page (src/routes/[...old=moved]) that forwards to the new one, keeping the query
// and the anchor; a board tab's old page (/k/, /specs-draft/ …) turns its query into the tab's.
// The media folders under static/ moved the same way; scripts/hub-move-media.mjs moves the
// git-ignored files of a checkout made before the move (git moves only the tracked ones).
//
// Read by the site (the forwarding pages) and by node scripts, so plain TypeScript without imports.

export type Move = {
	/** Old path, without slashes at either end ('b3-cinematic', 'dartwork/quiet'). */
	from: string;
	/** New path, same form ('sites/betlab/b3-cinematic'). */
	to: string;
	/** The old page was a board tab's own page: its query becomes the tab's (see forward.ts). */
	tab?: 'compare' | 'specs';
	/** The old page is gone and its query means nothing to the new one: forward without it. */
	dropQuery?: true;
};

/** Everything that stood at the site's root before the hub and still exists: betlab's studies and pages. */
const betlabRoot = [
	'a-instrument', 'a2-instrument', 'a3-instrument', 'a3-instrument-v2', 'a4-lightlines',
	'b-cinematic', 'b3-cinematic', 'b3-cinematic-v2', 'b3-cinematic-v8', 'b3-cinematic-v9', 'b4-footage',
	'brand', 'c-editorial', 'c2-editorial',
	'd2-nature', 'd3-nature', 'd4-depthdots', 'f1-flow', 'f1-flow-v2', 'h1-haze', 'h1-haze-v2',
	'k5-data-v2', 'k6-model', 'k7-miniature', 'l1-lens',
	'm1-material', 'm1-material-v2', 'o1-objects', 'o1-objects-v2', 'p1-print', 'p1-print-v2', 'refs',
	's1-reality', 's1-reality-v2', 's1-reality-v3', 's1-reality-v4', 's2-swarm', 's2-swarm-v2',
	'w1-weave', 'w1-weave-v2'
];

/** dartwork's studies and pages that stood under /dartwork/. */
const dartworkRoot = [
	'quiet', 'quiet-v2', 'object', 'object-v2', 'miniature', 'journey', 'journey-v2', 'logo', 'refs',
	'lens', 'lens-v2', 'scale', 'scale-v2', 'ember', 'ember-v2'
];

export const moves: Move[] = [
	...betlabRoot.map((slug) => ({ from: slug, to: `sites/betlab/${slug}` })),
	// The latest board is the project's board.
	{ from: 'board-v6', to: 'sites/betlab/board' },
	// Pages removed with the move (the older boards, the study list, the 7th-round comparison) go to
	// the board; their queries were their own.
	...['board-v2', 'board-v3', 'board-v4', 'board-v5', 'list', 'concepts-7'].map(
		(slug): Move => ({ from: slug, to: 'sites/betlab/board', dropQuery: true })
	),
	{ from: 'k', to: 'sites/betlab/board', tab: 'compare' },
	{ from: 'specs-draft', to: 'sites/betlab/board', tab: 'specs' },
	{ from: 'specs-draft-v2', to: 'sites/betlab/board', tab: 'specs' },
	// dartwork's pages stood under /dartwork/ before projects; its index became the project's board.
	...dartworkRoot.map((slug) => ({ from: `dartwork/${slug}`, to: `sites/dartwork/${slug === 'logo' ? 'brand' : slug}` })),
	{ from: 'dartwork', to: 'sites/dartwork/board', dropQuery: true },
	// Every project has the same pages under the same names (registry.ts): dartwork's 워드마크 became
	// its 브랜드, and betlab's reference sites became the 사이트 tab of its 참고 page (the first tab, so
	// the query of a site, ?lens=…&ref=…, means the same there).
	{ from: 'sites/dartwork/logo', to: 'sites/dartwork/brand' },
	{ from: 'sites/betlab/refs-audience', to: 'sites/betlab/refs' }
];

/** The first board stood at the root (/); a root address with that board's query goes to the board. */
export const rootBoard = 'sites/betlab/board';

/** Media folders under static/ that moved (old → new), for checkouts made before the move. */
export const movedStatic: [string, string][] = [
	...[
		'a-instrument', 'a4-lightlines', 'b-cinematic', 'b3-cinematic', 'b3-cinematic-v2', 'b3-cinematic-v8',
		'b4-footage', 'board', 'c-editorial', 'd2-nature', 'd4-depthdots', 'h1-haze', 'h1-haze-v2',
		'k', 'k6-model', 'k7-miniature', 'l1-lens', 'm1-material', 'm1-material-v2', 'o1-objects',
		'o1-objects-v2', 'p1-print', 'p1-print-v2', 'refs', 's1-reality', 's2-swarm', 'specs', 'w1-weave',
		'w1-weave-v2'
	].map((d): [string, string] => [d, `sites/betlab/${d}`]),
	['dartwork', 'sites/dartwork']
];

/** Media folders under static/ whose pages were removed with the move: an older checkout still has
 * their git-ignored files, which no page uses (scripts/hub-move-media.mjs --removed-to moves them out). */
export const removedStatic = ['concepts-7'];

export const moveOf = (from: string) => moves.find((m) => m.from === from);
