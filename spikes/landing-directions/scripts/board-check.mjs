// Checks that every study the hub builds is registered on its project's board (HUB.md, 「시안 올리기」).
// For each project of the hub (src/lib/hub/registry.ts), the study routes built under
// src/routes/<kind>/<project>/ (every route but the hub's own pages) are compared with:
//   목록      the project's directions list (a route missing from it is not on the board at all)
//   요소      at least one element in the project's catalog, each with a theme the 요소 tab can filter by
//   길이      the study's scroll length in src/lib/board-v6/lengths.ts
//   스타일    the study's style family (sorting.studyStyle), a family the project lists, with a cover
//   비교      a card in the project's 비교 list (src/lib/compare/registry.ts)
//   매니페스트 each element's thumbnails (<slug>-<n>.webp, -phone.webp) and the study's card recording
//            (k/media/<slug>.mp4, .jpg) listed in media-manifest.json
//   썸네일·녹화 those files present in a media folder (the files themselves; see below)
// Element, length and style rows apply to a project whose board has the 요소 tab, the 비교 row to one
// with the 비교 tab. Spec files (the 스펙 tab) are not required: only some studies have one.
//
//   node scripts/board-check.mjs [--media <dir>]… [--no-media] [--project <id>]…
//
//   node scripts/board-check.mjs --deployed [--server <address>] [--project <id>]… [--one-line]
//
// looks at the preview instead: the pages deployed there that no board leads to, and the names left in
// the saved boards (scripts/board/deployed.mjs). It only tells, and exits 0. --one-line gives just the
// number of pages, for the deploy (serve/deploy.mjs).
//
// Media files are not in git. They are looked for, at the paths they have under static/, in each
// --media folder, in this checkout's static/, and in the preview's media/ and build/ folders
// (SPIKE_PREVIEW, or its usual place under the home folder). A media folder that none of these has
// (a clean checkout, CI) is reported as not checked, not as missing; --no-media skips the files
// altogether (the media-manifest.json rows still run), so the result is the same on every machine.
//
// Intended exceptions (a route that is not a study, …) are listed with their reason in
// scripts/board/check-exceptions.json. Exit 1 when anything else is missing, 2 when the command or the
// list of exceptions is wrong.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { boardProject, existsSync, filesIn, hubRegistry, isDir, load, mediaRoots, printed, refLengths, root, serverOf } from './board/lib.mjs';
import { reportDeployed } from './board/deployed.mjs';

let opts;
try {
	opts = parseArgs({
		options: {
			media: { type: 'string', multiple: true },
			'no-media': { type: 'boolean' },
			project: { type: 'string', multiple: true },
			deployed: { type: 'boolean' },
			server: { type: 'string' },
			'one-line': { type: 'boolean' },
			help: { type: 'boolean', short: 'h' }
		}
	}).values;
} catch (e) {
	console.error(e.message);
	opts = { help: true, failed: true };
}
if (opts.help) {
	console.log('usage: node scripts/board-check.mjs [--media <dir>]… [--no-media] [--project <id>]…\n       node scripts/board-check.mjs --deployed [--server <address>] [--project <id>]… [--one-line]');
	process.exit(opts.failed ? 2 : 0);
}

const CHECK = {
	directions: '목록',
	elements: '요소',
	length: '길이',
	style: '스타일',
	compare: '비교 카드',
	'thumb-manifest': '썸네일 매니페스트',
	'clip-manifest': '녹화 매니페스트',
	thumb: '썸네일 파일',
	clip: '녹화 파일'
};

const exceptionsPath = join(root, 'scripts/board/check-exceptions.json');
const exceptions = JSON.parse(readFileSync(exceptionsPath, 'utf8')).exceptions;
for (const x of exceptions)
	if (!x.project || !x.slug || !CHECK[x.check] || !x.reason) {
		console.error(`scripts/board/check-exceptions.json: each exception needs project, slug, check (${Object.keys(CHECK).join(' | ')}) and reason: ${JSON.stringify(x)}`);
		process.exit(2);
	}

const { registry, shared } = await hubRegistry();
const projects = registry.flatMap((k) => k.projects.map((p) => ({ kind: k.id, entry: p })));
const ids = projects.map((p) => p.entry.id);
const strangers = (opts.project ?? []).filter((id) => !ids.includes(id));
if (strangers.length) {
	console.error(`registry.ts에 없는 프로젝트: ${strangers.join(', ')} (있는 것: ${ids.join(', ')})`);
	process.exit(2);
}
const wanted = opts.project?.length ? projects.filter((p) => opts.project.includes(p.entry.id)) : projects;
if (opts.deployed) {
	await reportDeployed({ projects: wanted, shared, exceptions, server: serverOf(opts.server), oneLine: opts['one-line'] });
	await printed();
	process.exit(0);
}
const refLength = await refLengths();
const { compareGroups } = await load('src/lib/compare/registry.ts');
const manifest = new Set(JSON.parse(readFileSync(join(root, 'media-manifest.json'), 'utf8')));
const roots = opts['no-media'] ? [] : mediaRoots(opts.media ?? []);

/** Findings: { project, slug, check, what }. */
const missing = [];
const excused = [];
const notes = [];
/** Per project, the checks that ran (an exception for a check that did not run is not "unused"). */
const ran = new Map();
const used = new Set();
/** Media roots that hold at least one of the folders checked. */
const holding = new Set();
let unchecked = 0;

function miss(project, slug, check, what) {
	ran.get(project).add(check);
	const x = exceptions.findIndex((e) => e.project === project && e.slug === slug && e.check === check);
	if (x >= 0) {
		used.add(x);
		excused.push({ project, slug, check, what, reason: exceptions[x].reason });
	} else missing.push({ project, slug, check, what });
}

const lines = [];
const out = (s = '') => lines.push(s);
const onAnyBoard = new Set();

for (const { kind, entry } of projects) {
	const id = entry.id;
	const bp = await boardProject(id);
	for (const s of bp?.data.studies ?? []) onAnyBoard.add(s.slug);
	if (!wanted.some((w) => w.entry.id === id)) continue;
	ran.set(id, new Set());

	// Study routes: every built page of the project that is not one of the hub's own pages.
	const hubPages = new Set([...entry.pages, ...shared].map((g) => g.slug));
	const routeDir = join(root, 'src/routes', kind, id);
	const routes = filesIn(routeDir).filter((d) => !hubPages.has(d) && existsSync(join(routeDir, d, '+page.svelte')));

	if (!bp) {
		// A project whose hub pages have no board holds no studies to register.
		if (!entry.pages.some((g) => g.slug === 'board')) {
			out(`${id} (${kind}) — 보드 페이지가 없는 프로젝트라 보지 않음`);
			continue;
		}
		out(`${id} (${kind}) — 보드 없음: src/lib/board/projects/${id}.ts가 없다`);
		for (const slug of routes) miss(id, slug, 'directions', '보드 파일이 없는 프로젝트의 시안 라우트');
		continue;
	}
	const { studies, boardElements } = bp.data;
	out(`${id} (${kind}) — 시안 ${studies.length}편, 요소 ${boardElements.length}개`);
	const onBoard = new Set(studies.map((s) => s.slug));
	for (const slug of routes) if (!onBoard.has(slug)) miss(id, slug, 'directions', `라우트(src/routes/${kind}/${id}/${slug}/)는 있는데 목록(directions)에 없어 보드에 서지 않는다`);

	const elementsOf = (slug) => boardElements.filter((e) => e.study === slug);
	const { styles, studyStyle, themes } = bp.sorting;
	const themeIds = new Set(themes.map((t) => t.id));
	const familyIds = new Set(styles.map((f) => f.id));
	let carded;
	if (bp.tabs.compare) {
		const groups = compareGroups[id];
		if (!groups) out(`  비교 탭이 켜져 있는데 src/lib/compare/registry.ts에 이 프로젝트의 목록이 없다`);
		carded = new Set((groups ?? []).flatMap((g) => g.items.map((c) => c.slug)));
	}

	// Media folders of this project in the media roots; a folder no root has cannot be checked.
	const mediaDir = (sub) => {
		const rel = join(kind, id, sub, 'media');
		const where = roots.filter((r) => isDir(join(r.dir, rel)));
		for (const r of where) holding.add(r);
		return where.length ? new Set(where.flatMap((r) => filesIn(join(r.dir, rel)))) : undefined;
	};
	const thumbFiles = mediaDir('board');
	const clipFiles = mediaDir('k');
	for (const c of ['directions', 'elements', 'length', 'style', 'compare', 'thumb-manifest', 'clip-manifest']) ran.get(id).add(c);
	if (thumbFiles) ran.get(id).add('thumb');
	if (clipFiles) ran.get(id).add('clip');

	for (const s of studies) {
		const slug = s.slug;
		const els = elementsOf(slug);
		if (bp.tabs.elements) {
			if (!els.length) miss(id, slug, 'elements', '카탈로그에 요소가 없다');
			const offTheme = els.filter((e) => !themeIds.has(e.topic));
			if (offTheme.length) miss(id, slug, 'elements', `주제 거르개에 없는 topic: ${offTheme.map((e) => `${e.handle} '${e.topic}'`).join(', ')}`);

			const len = refLength[slug];
			if (!len || !(len.desk > 0) || !(len.phone > 0)) miss(id, slug, 'length', 'src/lib/board-v6/lengths.ts에 desk·phone 길이가 없다');
			else {
				const past = els.filter((e) => e.at > len.desk + 0.05);
				if (past.length) notes.push(`${id} ${slug}: 요소 위치가 페이지 길이(${len.desk}) 밖 — ${past.map((e) => `${e.handle} at ${e.at}`).join(', ')}`);
			}

			const fam = studyStyle[slug];
			if (!fam) miss(id, slug, 'style', '스타일 계열(studyStyle)이 없다');
			else if (!familyIds.has(fam)) miss(id, slug, 'style', `계열 '${fam}'이 스타일 목록에 없다`);
		}
		if (carded && !carded.has(slug)) miss(id, slug, 'compare', '비교 목록에 카드가 없다');

		// media-manifest.json: the files the workspace machine has, listed by the registration.
		const thumbNames = bp.tabs.elements ? els.flatMap((e) => [`${slug}-${e.n}.webp`, `${slug}-${e.n}-phone.webp`]) : [];
		const clipNames = [`${slug}.mp4`, `${slug}.jpg`];
		const unlisted = (sub, names) => names.filter((n) => !manifest.has(`/${kind}/${id}/${sub}/media/${n}`));
		const tm = unlisted('board', thumbNames);
		if (tm.length) miss(id, slug, 'thumb-manifest', `media-manifest.json에 없다 ${count(tm, thumbNames)}: ${tm.join(' ')}`);
		const cm = unlisted('k', clipNames);
		if (cm.length) miss(id, slug, 'clip-manifest', `media-manifest.json에 없다: ${cm.join(' ')}`);

		if (thumbFiles && thumbNames.length) {
			const absent = thumbNames.filter((n) => !thumbFiles.has(n));
			if (absent.length) miss(id, slug, 'thumb', `매체 자리에 없다 ${count(absent, thumbNames)}: ${absent.join(' ')}`);
		}
		if (clipFiles) {
			const absent = clipNames.filter((n) => !clipFiles.has(n));
			if (absent.length) miss(id, slug, 'clip', `매체 자리에 없다: ${absent.join(' ')}`);
		}
	}

	// A style family that holds elements on the board shows its cover's thumbnail.
	if (bp.tabs.elements)
		for (const f of styles) {
			const inFamily = boardElements.some((e) => studyStyle[e.study] === f.id);
			if (inFamily && !bp.data.elementById.has(f.cover)) miss(id, `계열 ${f.id}`, 'style', `표지 요소 '${f.cover}'가 보드에 없다`);
		}

	const mediaNote = [];
	if (!opts['no-media']) {
		if (bp.tabs.elements && !thumbFiles) mediaNote.push(`썸네일 파일 확인 못 함 (${kind}/${id}/board/media가 매체 자리에 없다)`);
		if (!clipFiles) mediaNote.push(`녹화 파일 확인 못 함 (${kind}/${id}/k/media가 매체 자리에 없다)`);
		unchecked += mediaNote.length;
	}
	for (const m of mediaNote) out(`  ${m}`);
}

/** "(3/8)" */
function count(part, all) {
	return `(${part.length}/${all.length})`;
}

// Lengths of studies on no project's board (a study removed, a slug renamed): harmless, but stale.
const stale = Object.keys(refLength).filter((slug) => !onAnyBoard.has(slug));
if (stale.length && !opts.project?.length) notes.push(`lengths.ts에 어느 보드에도 없는 시안: ${stale.join(', ')}`);
const unused = exceptions.filter((x, i) => !used.has(i) && ran.get(x.project)?.has(x.check));

console.log('board-check — 허브 보드의 시안 등록 검사\n');
if (opts['no-media']) console.log('매체 파일: 보지 않음 (--no-media)');
else if (!holding.size) console.log('매체 자리: 없음 — 썸네일·녹화 파일은 확인 못 함 (매니페스트 칸은 확인함)');
else console.log(`매체 자리: ${roots.filter((r) => holding.has(r)).map((r) => r.label).join(', ')}`);
console.log('');
for (const l of lines) console.log(l);

const show = (list, head) => {
	if (!list.length) return;
	console.log(`\n${head}`);
	for (const f of list) console.log(`  ${f.project} ${f.slug} — ${CHECK[f.check]}: ${f.what}${f.reason ? `\n      예외: ${f.reason}` : ''}`);
};
show(missing, `빠진 것 ${missing.length}건:`);
show(excused, `예외 ${excused.length}건 (scripts/board/check-exceptions.json):`);
if (unused.length) {
	console.log(`\n쓰이지 않는 예외 ${unused.length}건 — 더는 걸리지 않으니 check-exceptions.json에서 지운다:`);
	for (const x of unused) console.log(`  ${x.project} ${x.slug} — ${CHECK[x.check]}`);
}
if (notes.length) {
	console.log('\n참고 (실패로 치지 않음):');
	for (const n of notes) console.log(`  ${n}`);
}
console.log(
	`\n결과: 빠진 것 ${missing.length}건 · 예외 ${excused.length}건${opts['no-media'] ? '' : ` · 확인 못 한 매체 칸 ${unchecked}`}${missing.length ? ' — 등록 절차는 HUB.md 「시안 올리기」' : ''}`
);
await printed();
process.exit(missing.length ? 1 : 0);
