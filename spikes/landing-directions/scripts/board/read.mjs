// A project's board as its page shows it: the state the preview server saved, with the verdicts
// given in conversation (the project's seed) laid over it by the page's own code. The API alone gives
// only what was saved, so a study chosen in conversation looks unsorted there.
//
//   pnpm board:read <project> [--server <address>] [--json]
//
// Prints the Markdown the board's export button copies, or with --json the merged state (every entry,
// the references' `ref-…` too, in `who` whoever decided each, and in `settled` the study the project settled
// on). Reads from --server, SPIKE_SERVER, or this machine's preview server. Either names people: keep it out
// of what is public (commits, pull requests).
import { parseArgs } from 'node:util';
import { hubRegistry, kindOf, loadTogether, run, savedBoard, serverOf } from './lib.mjs';

const usage = 'usage: pnpm board:read <project> [--server <address>] [--json]';

run(async () => {
	let args;
	try {
		args = parseArgs({
			allowPositionals: true,
			options: { server: { type: 'string' }, json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } }
		});
	} catch (e) {
		throw new Error(`${e.message}\n${usage}`);
	}
	const { values, positionals } = args;
	if (values.help) return console.log(usage);
	if (positionals.length !== 1) {
		const { registry } = await hubRegistry();
		throw new Error(`${usage}\nprojects: ${registry.flatMap((k) => k.projects.map((p) => p.id)).join(', ')}`);
	}
	const [id] = positionals;
	const kind = await kindOf(id);
	const state = await savedBoard(serverOf(values.server), kind, id);

	const [projects, shown, { withSeed }, { handsOf }, { boardMarkdown }, { compareGroups }] = await loadTogether(
		`src/lib/board/projects/${id}.ts`,
		'src/lib/board/studies.ts',
		'src/lib/board/merge.ts',
		'src/lib/board/hands.ts',
		'src/lib/board/exportMd.ts',
		'src/lib/compare/registry.ts'
	);
	const project = Object.values(projects).find((p) => p?.id === id && p.data);
	const item = (name) => withSeed(project.seed[name], state.items[name]);
	const hands = (name) => handsOf(project.seed[name], state.items[name], state.who?.[name]);
	if (values.json) {
		const names = [...new Set([...Object.keys(project.seed), ...Object.keys(state.items)])];
		const of = (what) => Object.fromEntries(names.map((n) => [n, what(n)]));
		// (`me` is how the server calls whoever asked: this command)
		console.log(JSON.stringify({ ...state, settled: project.settled, items: of(item), who: of(hands), me: undefined }, null, '\t'));
	} else {
		// (with the stories of the 비교 tab, as the page has them: they hold the studies' names)
		shown.useProject(project, compareGroups[id]);
		// (console.log, unlike a write of our own, takes it calmly when the reader stops early: `| head`)
		console.log(boardMarkdown(state, item, hands).replace(/\n$/, ''));
	}
});
