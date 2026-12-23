// Shared by the board's registration tools (scripts/board/*.mjs) and scripts/board-check.mjs: where
// the app is, how to read its lists (the TypeScript modules themselves, loaded the way the build
// loads them), where the media kept out of git can be, and the browser the tools drive.
//
// Nothing here names a machine's own folders. Media outside this checkout is found through
// SPIKE_PREVIEW (the preview's folder: <SPIKE_PREVIEW>/media holds the media at the same paths as
// static/, <SPIKE_PREVIEW>/build is the served build) or folders given on the command line.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createServer, runnerImport } from 'vite';

/** The app's folder (spikes/landing-directions). */
export const root = fileURLToPath(new URL('../..', import.meta.url));

/**
 * One of the app's modules (TypeScript, `#lib/…` imports, `import.meta.glob`, JSON), read through
 * Vite as the build reads it. Each call evaluates the module afresh.
 */
export async function load(rel) {
	const { module } = await runnerImport(join(root, rel), { root, configFile: false, logLevel: 'error' });
	return module;
}

/**
 * Several of the app's modules read together, so that they share what they import (a project put in
 * studies.ts by one is the project another reads there, as on the page). In the order given.
 */
export async function loadTogether(...rels) {
	const vite = await createServer({
		root,
		configFile: false,
		logLevel: 'error',
		appType: 'custom',
		optimizeDeps: { noDiscovery: true },
		server: { middlewareMode: true, watch: null, ws: false }
	});
	try {
		const out = [];
		for (const rel of rels) out.push(await vite.ssrLoadModule(`/${rel}`));
		return out;
	} finally {
		await vite.close();
	}
}

/** The hub's list: kinds, their projects and each project's pages (src/lib/hub/registry.ts). */
export async function hubRegistry() {
	const { registry, shared } = await load('src/lib/hub/registry.ts');
	return { registry, shared };
}

/** The kind (the first part of the address, `sites`) a project is listed under in the hub. */
export async function kindOf(projectId) {
	const { registry } = await hubRegistry();
	const kind = registry.find((k) => k.projects.some((p) => p.id === projectId));
	if (!kind) {
		const known = registry.flatMap((k) => k.projects.map((p) => p.id)).join(', ');
		throw new Error(`no project "${projectId}" in src/lib/hub/registry.ts (projects: ${known})`);
	}
	return kind.id;
}

/**
 * A project's board (its BoardProject, src/lib/board/projects/<id>.ts): its studies (built routes
 * only), elements, style families and tabs. Undefined when the project has no board file.
 */
export async function boardProject(projectId) {
	const rel = `src/lib/board/projects/${projectId}.ts`;
	if (!existsSync(join(root, rel))) return undefined;
	const mod = await load(rel);
	return Object.values(mod).find((v) => v && typeof v === 'object' && v.id === projectId && v.data);
}

/** The window the lists' places and lengths are read in, in screens of it (`desk`). */
export const DESK = { width: 1440, height: 900 };

/** Each study's scroll length in screens (src/lib/board-v6/lengths.ts). */
export async function refLengths() {
	return (await load('src/lib/board-v6/lengths.ts')).refLength;
}

/** A study of a project's board with its elements and measured length, or a clear error. */
export async function studyOf(projectId, slug) {
	const kind = await kindOf(projectId);
	const project = await boardProject(projectId);
	if (!project) throw new Error(`no board for "${projectId}": src/lib/board/projects/${projectId}.ts is missing`);
	const study = project.data.studyBySlug.get(slug);
	if (!study)
		throw new Error(
			`"${slug}" is not on ${projectId}'s board: it needs its route (src/routes/${kind}/${projectId}/${slug}/) and an entry in the project's directions list`
		);
	const elements = project.data.boardElements.filter((e) => e.study === slug).sort((a, b) => a.n - b.n);
	const length = (await refLengths())[slug];
	return { kind, project, study, elements, length };
}

/** The address of a study page under a served build. */
export const studyUrl = (base, kind, projectId, slug) => `${base.replace(/\/+$/, '')}/${kind}/${projectId}/${slug}/`;

/** The preview server the tools read saved boards from: --server, SPIKE_SERVER, or this machine's. */
export const serverOf = (given) => (given || process.env.SPIKE_SERVER || 'http://127.0.0.1:18380').replace(/\/+$/, '');

/** A project's board as the server saved it (nothing laid over it), or an error that says what happened. */
export async function savedBoard(server, kind, projectId) {
	const url = `${server}/${kind}/${projectId}/api/board`;
	let res;
	try {
		res = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(10000) });
	} catch (e) {
		throw new Error(`서버에 닿지 않는다: ${url} (${e?.cause?.code ?? e.message})`);
	}
	if (!res.ok) throw new Error(`저장된 보드를 읽지 못했다: ${url} → ${res.status}`);
	const { wholeState } = await load('src/lib/board/ops.ts');
	const state = wholeState(await res.json().catch(() => undefined));
	if (!state) throw new Error(`저장된 보드를 읽지 못했다: ${url}의 답이 보드의 상태가 아니다`);
	return state;
}

/** Whether a text is a day of the calendar as the lists write it (YYYY-MM-DD). */
export const isDay = (text) => /^\d{4}-\d\d-\d\d$/.test(text) && !Number.isNaN(Date.parse(text)) && new Date(text).toISOString().startsWith(text);

/** Resolves once what was printed has gone out: a pipe takes a long report in parts, and ending the process cuts the rest. */
export const printed = () => new Promise((done) => process.stdout.write('', () => done()));

/** The preview's folder: SPIKE_PREVIEW, or its usual place under the home folder. */
export const previewDir = () => process.env.SPIKE_PREVIEW || join(homedir(), 'Library', 'Application Support', 'betlab-site-preview');

/**
 * Folders that can hold media at the same paths as static/ (`<root>/<kind>/<project>/…/media/…`):
 * those given on the command line, this checkout's static/, and the preview's media/ and build/.
 * Only folders that exist are returned.
 */
export function mediaRoots(extra = []) {
	const pv = previewDir();
	const all = [
		...extra.map((d) => ({ dir: resolve(d), label: `--media ${d}` })),
		{ dir: join(root, 'static'), label: 'static/ (이 체크아웃)' },
		{ dir: join(pv, 'media'), label: `${process.env.SPIKE_PREVIEW ? '$SPIKE_PREVIEW' : '미리보기'}/media` },
		{ dir: join(pv, 'build'), label: `${process.env.SPIKE_PREVIEW ? '$SPIKE_PREVIEW' : '미리보기'}/build` }
	];
	const seen = new Set();
	return all.filter((r) => {
		if (seen.has(r.dir) || !isDir(r.dir)) return false;
		seen.add(r.dir);
		return true;
	});
}

export function isDir(p) {
	try {
		return statSync(p).isDirectory();
	} catch {
		return false;
	}
}

/** Files directly in a folder (names), empty when it is missing. */
export function filesIn(dir) {
	try {
		return readdirSync(dir).filter((n) => !n.startsWith('.'));
	} catch {
		return [];
	}
}

/**
 * The files of one media folder (`<kind>/<project>/<sub>/media`) in the roots that have it: name → its
 * newest copy ({ path, time }). Undefined when none has the folder.
 */
export function newestIn(roots, rel) {
	const dirs = roots.map((r) => join(r.dir, rel)).filter(isDir);
	if (!dirs.length) return undefined;
	const files = new Map();
	for (const dir of dirs)
		for (const name of filesIn(dir)) {
			const path = join(dir, name);
			const time = statSync(path).mtimeMs;
			if (!(files.get(name)?.time >= time)) files.set(name, { path, time });
		}
	return files;
}

/** The pictures made from a study's recording (stills.mjs), by what follows its slug. */
export const STILLS = ['.thumb.jpg', '.strip.jpg', '.strip-wide.jpg'];

/**
 * Those that are missing or older than the recording, of a study with one (`files`: newestIn of the
 * project's k/media). A minute's difference says nothing: a folder copied whole gets its times in any order.
 */
export function staleStills(files, slug) {
	const clip = files.get(`${slug}.mp4`);
	return clip ? STILLS.filter((s) => !(files.get(`${slug}${s}`)?.time > clip.time - 60_000)) : [];
}

/**
 * The tools' command line: `<project> <slug>[,<slug>…] <preview address>` and options.
 * Exits with the usage line when the three are not there.
 */
export function toolArgs(usage, options = {}) {
	let parsed;
	try {
		parsed = parseArgs({ allowPositionals: true, options: { out: { type: 'string' }, help: { type: 'boolean', short: 'h' }, ...options } });
	} catch (e) {
		console.error(`${e.message}\nusage: ${usage}`);
		process.exit(2);
	}
	const { values, positionals } = parsed;
	const [project, slugs, base] = positionals;
	if (values.help || positionals.length !== 3 || !/^https?:\/\//.test(base)) {
		console.error(`usage: ${usage}`);
		process.exit(values.help ? 0 : 2);
	}
	return { project, slugs: slugs.split(',').filter(Boolean), base: base.replace(/\/+$/, ''), values, out: resolve(values.out ?? join(root, 'static')) };
}

/** Chromium as the earlier capture scripts launch it (GPU on, so WebGL studies draw). */
export async function launch(extraArgs = []) {
	const { chromium } = await import('playwright');
	return chromium.launch({
		executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined,
		args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', ...extraArgs]
	});
}

/** Fail early, with the page's status, when the preview does not serve the study. */
export async function open(page, url, waitUntil) {
	const res = await page.goto(url, { waitUntil, timeout: 60000 });
	if (!res?.ok()) throw new Error(`${url} answered ${res?.status() ?? 'nothing'}: is the study on that preview?`);
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Report an Error without a stack (the tools' errors are messages for the person running them). */
export function run(main) {
	main().catch((e) => {
		console.error(e instanceof Error ? e.message : e);
		process.exit(1);
	});
}

export { existsSync, join };
