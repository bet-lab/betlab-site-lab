// Checks that every study the hub builds is registered on its project's board (HUB.md, 「시안 올리기」).
// For each project of the hub (src/lib/hub/registry.ts), the study routes built under
// src/routes/<kind>/<project>/ (every route but the hub's own pages) are compared with:
//   목록      the project's directions list (a route missing from it is not on the board at all), with the
//            day it was made, and the study it was built on where it says one
//   요소      at least one element in the project's catalog, each with a theme the 요소 tab can filter by
//   길이      the study's scroll length in src/lib/board-v6/lengths.ts
//   스타일    the study's style family (sorting.studyStyle), a family the project lists, with a cover
//   이야기    what the study is, in the project's list of them (concepts.ts, by src/lib/compare/registry.ts)
//   매니페스트 each element's thumbnails (<slug>-<n>.webp, -phone.webp) and the study's recording
//            (k/media/<slug>.mp4, .jpg) listed in media-manifest.json
//   썸네일·녹화 those files present in a media folder (the files themselves; see below)
//   그림      the pictures made from the recording there too, and not older than it (scripts/board/stills.mjs)
// Element, length and style rows apply to a project whose board has the 요소 tab, the 이야기 row to one
// with the 비교 tab. A revision needs less: no story when its line in the list says what it changed
// ("… — …"), and no element, length or style of its own when src/lib/compare/scenes.ts gives its scenes.
// Spec files (the 스펙 tab) are not required: only some studies have one. Told, not counted as missing: the pages
// below a study that have no name on the board (src/lib/board/pages.ts), an element placed past the end of its page,
// and a long stretch of a page that no scene of the 비교 tab stands for.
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
import { boardProject, existsSync, filesIn, hubRegistry, isDay, isDir, load, loadTogether, mediaRoots, newestIn, printed, refLengths, root, serverOf, staleStills } from './board/lib.mjs';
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
	compare: '이야기',
	'thumb-manifest': '썸네일 매니페스트',
	'clip-manifest': '녹화 매니페스트',
	thumb: '썸네일 파일',
	clip: '녹화 파일',
	still: '녹화에서 만든 그림'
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
// (read together: the scenes of a page are those of the project put in studies.ts)
const [boards, { gapsOf, lengthOf, ownScenes, scenesOfAnother }] = await loadTogether('src/lib/board/studies.ts', 'src/lib/compare/scenes.ts');
const { pagesUnder } = await load('src/lib/board/data.ts');
const { namedPages } = await load('src/lib/board/pages.ts');
const elsewhere = JSON.parse(readFileSync(join(root, 'src/lib/board/elsewhere.json'), 'utf8')).pages;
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
	boards.useProject(bp);
	out(`${id} (${kind}) — 시안 ${studies.length}편, 요소 ${boardElements.length}개`);
	const onBoard = new Set(studies.map((s) => s.slug));
	for (const slug of routes) if (!onBoard.has(slug)) miss(id, slug, 'directions', `라우트(src/routes/${kind}/${id}/${slug}/)는 있는데 목록(directions)에 없어 보드에 서지 않는다 — pnpm board:add ${id} ${slug} --what '<바뀐 점 한 줄>' <주소>`);
	for (const s of studies) {
		if (!isDay(s.made)) miss(id, s.slug, 'directions', `made(처음 지은 날)가 YYYY-MM-DD로 적은 날이 아니다: '${s.made}'`);
		if (s.basis && !onBoard.has(s.basis)) miss(id, s.slug, 'directions', `basis(바탕이 된 시안) '${s.basis}'가 목록에 없다`);
	}
	if (bp.settled && !onBoard.has(bp.settled.slug)) out(`  정한 시안 '${bp.settled.slug}'(src/lib/board/projects/${id}.ts)가 목록에 없다`);
	for (const at of Object.keys(elsewhere).filter((a) => a.startsWith(`${kind}/${id}/`))) {
		const slug = at.split('/')[2];
		if (routes.includes(slug)) notes.push(`${id} ${slug}: 라우트가 들어왔다 — src/lib/board/elsewhere.json에서 이 줄을 지운다`);
		else notes.push(`${id} ${slug}: 쪽이 이 리포에 아직 없다(다른 가지가 미리보기에 올린 것, src/lib/board/elsewhere.json)`);
	}

	const elementsOf = (slug) => boardElements.filter((e) => e.study === slug);
	/** The line of lengths.ts that stands for a study: its own, else that of the one whose scenes it goes through. */
	const lineOf = (slug) => refLength[slug] ?? (Object.hasOwn(scenesOfAnother, slug) ? lineOf(scenesOfAnother[slug].of) : undefined);
	const { styles, studyStyle, themes } = bp.sorting;
	const themeIds = new Set(themes.map((t) => t.id));
	const familyIds = new Set(styles.map((f) => f.id));
	let told;
	if (bp.tabs.compare) {
		const groups = compareGroups[id];
		if (!groups) out(`  비교 탭이 켜져 있는데 src/lib/compare/registry.ts에 이 프로젝트의 목록이 없다`);
		told = new Set((groups ?? []).flatMap((g) => g.items.map((c) => c.slug)));
	}

	// Media folders of this project in the media roots; a folder no root has cannot be checked.
	const mediaDir = (sub) => {
		const rel = join(kind, id, sub, 'media');
		for (const r of roots) if (isDir(join(r.dir, rel))) holding.add(r);
		return newestIn(roots, rel);
	};
	const thumbFiles = mediaDir('board');
	const clipFiles = mediaDir('k');
	for (const c of ['directions', 'elements', 'length', 'style', 'compare', 'thumb-manifest', 'clip-manifest']) ran.get(id).add(c);
	if (thumbFiles) ran.get(id).add('thumb');
	if (clipFiles) for (const c of ['clip', 'still']) ran.get(id).add(c);

	for (const s of studies) {
		const slug = s.slug;
		const els = elementsOf(slug);
		const paths = pagesUnder(kind, id, slug);
		const named = new Set(namedPages(id, slug, paths).map((g) => g.path));
		const nameless = paths.filter((g) => !named.has(g));
		if (nameless.length) notes.push(`${id} ${slug}: 보드에 이름이 없어 패널에 나오지 않는 쪽 — ${nameless.join(', ')} (src/lib/board/pages.ts)`);
		// A revision whose scenes are given apart has no elements of its own: those of the version it follows stand for it.
		const same = Object.hasOwn(scenesOfAnother, slug) ? scenesOfAnother[slug].of : undefined;
		if (same && !(onBoard.has(same) && lengthOf(same))) miss(id, slug, 'elements', `src/lib/compare/scenes.ts가 장면을 빌려 오는 시안 '${same}'이 목록에 없거나, 그 길이가 어디에도 적혀 있지 않다`);
		const end = lengthOf(slug);
		if (same && end && scenesOfAnother[slug].later >= end) miss(id, slug, 'elements', `src/lib/compare/scenes.ts의 later(${scenesOfAnother[slug].later}화면)가 쪽의 끝(${end}화면)을 넘는다`);
		// (the live view asks a study's own line which of its layouts is on screen)
		if (same && !refLength[slug] && lineOf(slug)?.desktopWhen) miss(id, slug, 'length', `데스크톱 구성을 제 미디어 쿼리로 가리는 시안의 다음 판이다: src/lib/board-v6/lengths.ts에 이 판의 줄도 desktopWhen과 함께 적는다(pnpm board:add에 주소를 주면 재어 적는다)`);
		const apart = !els.length && !!s.revises && (!!same || Object.hasOwn(ownScenes, slug));
		if (bp.tabs.elements && !apart) {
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
		const empty = bp.tabs.compare ? gapsOf(slug, 1.5) : [];
		if (empty.length) notes.push(`${id} ${slug}: 비교 탭의 장면 목록에 아무 장면도 없는 긴 구간 — ${empty.map(([a, b]) => `${a.toFixed(1)}–${b.toFixed(1)}화면`).join(', ')} (src/lib/compare/scenes.ts)`);
		if (told && !told.has(slug) && !(s.revises && s.nameKo.split(' — ')[1]?.trim())) miss(id, slug, 'compare', 'concepts.ts에 항목이 없다(수정판은 목록의 nameKo에 「 — 바뀐 점」 한 줄이면 된다)');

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
			const stale = staleStills(clipFiles, slug);
			if (stale.length) miss(id, slug, 'still', `없거나 녹화보다 오래됐다: ${stale.join(' ')} — node scripts/board/stills.mjs ${id}`);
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
