// What can be tested without a browser: the registration tools (scripts/board/) — the pace a recording scrolls at, the
// pictures made from it —, the words of 찾기, the days of a round, the studies' names on 참고, the lists of scenes of the
// 비교 tab and what is copied of them, a study in words, and the layout a page is read in; and that CI runs all of the
// board's tests, and run.mjs only those it is asked for.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { loadTogether, root } from '../../scripts/board/lib.mjs';
import { paceOf } from '../../scripts/board/pace.mjs';
import { makeStills } from '../../scripts/board/stills.mjs';

/** Where a pace is at a share of the first scroll. */
const at = (pace, share) => {
	const i = Math.max(1, pace.findIndex(([a]) => a >= share));
	const [[a0, b0], [a1, b1]] = [pace[i - 1], pace[i]];
	return b0 + ((share - a0) / (a1 - a0)) * (b1 - b0);
};

test('pace: the same place of a page in two windows, though its text is longer in one', () => {
	// Four screens of scenes, then a text of two screens in the first window and of three in the second.
	const first = { length: 5, blocks: [[0, 4], null, [4, 6]] };
	const second = { length: 6, blocks: [[0, 4], null, [4, 7]] };
	const pace = paceOf(first, second);
	assert.deepEqual([pace[0], pace.at(-1)], [[0, 0], [1, 1]]);
	// Through the scenes, screen for screen; then the text's own top and bottom.
	for (const [scrolled, there] of [[1, 1], [2.5, 2.5], [3.2, 3.2], [5, 6]]) {
		const got = at(pace, scrolled / first.length) * second.length;
		assert.ok(Math.abs(got - there) <= 0.15, `${scrolled} → ${got}, not ${there}`);
	}
	for (let i = 1; i < pace.length; i++) assert.ok(pace[i][0] > pace[i - 1][0] && pace[i][1] >= pace[i - 1][1]);
	// Evenly where the pages are the same, or cannot be told apart, or do not scroll.
	const even = [[0, 0], [1, 1]];
	assert.deepEqual(paceOf(first, first), even);
	assert.deepEqual(paceOf(first, { length: 6, blocks: [[0, 4]] }), even);
	assert.deepEqual(paceOf({ length: 0, blocks: [] }, { length: 0, blocks: [] }), even);
});

test('찾기: a word with a particle on it, also one of a single letter, and not the words that only look like one', async () => {
	const [{ ask, entryOf, finds }] = await loadTogether('src/lib/board-v6/find.ts');
	const found = (q, text) => finds(ask(q), entryOf({ text, names: [] }));
	for (const [q, text] of [
		['입자들이', '입자의 흐름'],
		['강을', '강 위의 바람'],
		['빛이', '낮은 빛'],
		['눈으로', '눈 덮인 지붕'],
		['창과', '창에 비친 하늘'],
		['점들이', '점 하나'],
		['파티클이', '점이 모인다'],
		['가로', '가로와 세로'],
		['온도', '실내 온도']
	])
		assert.ok(found(q, text), `${q}: ${text}`);
	for (const [q, text] of [
		['강을', '건강한 집'],
		['가로', '집에 가 본다'],
		['온도', '온 도시'],
		['길이', '길 위의 사람'],
		['종이', '종 하나'],
		['낮은', '낮의 도시'],
		['나는', '나 하나'],
		['점도', '점 하나']
	])
		assert.ok(!found(q, text), `${q}: ${text}`);
});

test('days: those a round was made on, and in few letters over two months', async () => {
	const [{ daysOf }] = await loadTogether('src/lib/board/families.ts');
	const of = (...made) => [false, true].map((close) => daysOf(made.map((made) => ({ made })), close));
	assert.deepEqual(of('2026-12-10'), ['12월 10일', '12월 10일']);
	assert.deepEqual(of('2026-12-18', '2026-12-10'), ['12월 10–18일', '12월 10–18일']);
	assert.deepEqual(of('2026-12-28', '2027-01-03'), ['12월 28일 – 1월 3일', '12/28–1/3']);
	assert.deepEqual(of(), ['', '']);
});

test('names: a reference says the study it was used in by the name of the 시안 tab', async () => {
	const [boards, { titleOf }, { judgeSites }, { compareGroups }, ...projects] = await loadTogether(
		'src/lib/board/studies.ts',
		'src/lib/board/families.ts',
		'src/lib/library/judge.ts',
		'src/lib/compare/registry.ts',
		...['betlab', 'dartwork', 'gr-cnu'].map((id) => `src/lib/board/projects/${id}.ts`)
	);
	let n = 0;
	for (const p of projects.map((m) => Object.values(m).find((x) => x?.data?.studies))) {
		boards.useProject(p, compareGroups[p.id]);
		for (const { name, fields } of ['site', 'idea'].flatMap((kind) => judgeSites(p.id, kind, './'))) {
			const used = Object.fromEntries(fields)['쓰인 시안'];
			if (!used) continue;
			const [labels, title] = used.split(' — ');
			const study = p.data.studies.find((s) => s.label === labels.split(' · ')[0]);
			// (it is read from the project's list: where the two differ, the list's is the one to change)
			assert.equal(title, titleOf(p, study.slug), `${p.id}, ${name}: ${used}`);
			n++;
		}
	}
	assert.ok(n > 0);
});

test('scenes: each at the place the board gives it, from the top of the page down, and the one there', async () => {
	const [boards, { refLength }, { ownScenes, sceneAt, scenesOf, scenesOfAnother }, ...projects] = await loadTogether(
		'src/lib/board/studies.ts',
		'src/lib/board-v6/lengths.ts',
		'src/lib/compare/scenes.ts',
		...['betlab', 'dartwork', 'gr-cnu'].map((id) => `src/lib/board/projects/${id}.ts`)
	);
	const other = (slug) => (Object.hasOwn(scenesOfAnother, slug) ? scenesOfAnother[slug] : undefined);
	const lengthOf = (slug) => {
		for (let of = slug; of; of = other(of)?.of) {
			if (refLength[of]) return refLength[of].desk;
		}
	};
	/** Where the catalog, or the list of what is no element, has a scene: that of a version it goes through stands `later` further down. */
	const placeOf = (slug, id) => {
		for (let of = slug, by = 0; of; ) {
			const listed = id.startsWith(`${of}#`) && ownScenes[of].scenes[Number(id.split('#')[1])][1];
			const el = boards.elementById.get(id);
			if (listed !== false) return listed + by;
			if (el?.study === of) return el.at + by;
			by += other(of)?.later ?? 0;
			of = other(of)?.of;
		}
	};
	let n = 0;
	for (const module of projects) {
		const project = Object.values(module).find((v) => v?.data?.studies);
		boards.useProject(project);
		for (const { slug } of project.data.studies) {
			const list = scenesOf(slug);
			for (const [i, s] of list.entries()) {
				const place = placeOf(slug, s.id);
				assert.ok(Math.abs(s.at - Math.min(1, place / lengthOf(slug))) < 1e-9, `${slug}, ${s.title}: at ${(s.at * lengthOf(slug)).toFixed(2)}, not ${place}`);
				assert.ok(!i || s.at > list[i - 1].at, `${slug}: ${s.title} after ${list[i - 1]?.title}`);
				assert.equal(sceneAt(slug, s.at)?.id, s.id, `${slug}: at the place of ${s.title}`);
			}
			n += list.length;
		}
	}
	assert.ok(n > 700, `${n} scenes`);
});

test('scenes: a long stretch without one is found, also in a version that goes through the scenes of another', async () => {
	const [boards, { gapsOf, scenesOfAnother }, { betlab }] = await loadTogether('src/lib/board/studies.ts', 'src/lib/compare/scenes.ts', 'src/lib/board/projects/betlab.ts');
	boards.useProject(betlab);
	assert.deepEqual(gapsOf('s1-reality-v2', 1.5), []);
	// Its scenes from the version before, said to be four screens down where they are not one.
	scenesOfAnother['s1-reality-v2'].later = 4;
	const [[from, to], ...others] = gapsOf('s1-reality-v2', 1.5);
	assert.ok(from <= 1.5 && to >= 4 && !others.length, `${from}–${to}, and ${others.length} more`);
});

test('words: a study in them has all its scenes, as they are copied, any place of its page is read from them, and the files they name are there', async () => {
	const [boards, { studyMarkdown }, { elementNamed, sceneNamed }, { lengthOf, sceneAt, scenesOf }, { elementsOf, parsePin }, { compareGroups }, ...projects] = await loadTogether(
		'src/lib/board/studies.ts',
		'src/lib/board/studyMd.ts',
		'src/lib/board-v6/named.ts',
		'src/lib/compare/scenes.ts',
		'src/lib/board-v6/flow.ts',
		'src/lib/compare/registry.ts',
		...['betlab', 'dartwork', 'gr-cnu'].map((id) => `src/lib/board/projects/${id}.ts`)
	);
	let n = 0;
	let between = 0;
	for (const module of projects) {
		const project = Object.values(module).find((v) => v?.data?.studies);
		boards.useProject(project, compareGroups[project.id]);
		for (const { slug } of project.data.studies) {
			const [head, ...told] = studyMarkdown(slug).split('\n### ');
			assert.ok(head.includes(`/sites/${project.id}/${slug}/`), slug);
			const scenes = scenesOf(slug).map((s) => ({ ...sceneNamed(slug, s), id: s.id }));
			const shown = new Set(scenes.map((s) => s.id));
			const all = [...scenes, ...elementsOf(slug).filter((e) => !shown.has(e.id)).map(elementNamed)];
			assert.deepEqual(told.map((x) => x.split('\n')[0]), all.map((x) => `${x.name} ${x.title}`), slug);
			for (const [i, { name, href, id }] of all.entries()) {
				const asked = new URLSearchParams(href.slice(1));
				const [key, value] = asked.has('at') ? ['at', asked.get('at')] : ['sel', asked.get('sel')];
				assert.ok(told[i].split('\n')[1].startsWith(`\`${key}=${value}\``), `${slug}, ${name}`);
				if (key === 'sel') assert.equal(boards.elementById.get(value)?.study, slug, name);
				else {
					// (as the board reads it, and though it is rounded)
					const { pos } = parsePin(`${asked.get('s')}@${value}`);
					assert.equal(sceneAt(slug, Math.min(1, pos / lengthOf(slug)))?.id, id, `${slug}, ${name}`);
				}
			}
			n += all.length;
			// A place between two, read as the text says (the last scene begun by then), is the scene the board has there.
			const begun = scenes.map((_, i) => Number(/ · (\d+\.\d\d)부터 · /.exec(told[i])?.[1] ?? assert.fail(told[i])));
			const length = lengthOf(slug);
			for (let place = 0; place <= length; place += 0.05) {
				// (on the line between two, either)
				if (begun.some((b) => Math.abs(b - place) < 0.01 + length / 1000)) continue;
				assert.equal(scenes.findLast((_, i) => begun[i] <= place)?.id, sceneAt(slug, place / length)?.id, `${slug} at ${place.toFixed(2)}`);
				between++;
			}
			// Every element has its place, and what the text names of the repository is there.
			for (const e of elementsOf(slug)) assert.ok(told.find((x) => x.startsWith(`${e.handle} `)).includes(` · 자리 ${Math.min(e.at, length).toFixed(2)}(`), e.id);
			const files = [...head.matchAll(/`((?:src|notes|static)\/[^`]+)`/g)].map((m) => m[1]);
			assert.deepEqual(files.filter((f) => !fs.existsSync(path.join(root, f))), [], slug);
			assert.equal(files.some((f) => f.endsWith('/MEDIA.md')), fs.existsSync(path.join(root, `static/${project.kind}/${project.id}/${slug}/MEDIA.md`)), slug);
		}
	}
	assert.ok(n > 700 && between > 10_000, `${n} scenes, ${between} places between them`);
});

test('layout: a page is read by the media query of the study it was made from, however far back', async () => {
	const [boards, { refLength }, { phoneLayout, pinsInDesktopUnits }] = await loadTogether('src/lib/board/studies.ts', 'src/lib/board-v6/lengths.ts', 'src/lib/board-v6/flow.ts');
	const studies = [{ slug: 'zz' }, { slug: 'zz-v2' }, { slug: 'zz-v3' }, { slug: 'zz-v10' }, { slug: 'other', basis: 'zz-v2' }, { slug: 'other-v2' }, { slug: 'plain' }];
	boards.useProject({ id: 'test', data: { studies, studyBySlug: new Map(studies.map((s) => [s.slug, s])), rounds: [], boardElements: [], elementById: new Map() } });
	/** Whether each study shows its phone layout in a window so wide, where only the media queries given hold. */
	const phone = (innerWidth, ...holds) => studies.filter(({ slug }) => phoneLayout(slug, { innerWidth, matchMedia: (q) => ({ matches: holds.includes(q) }) })).map((s) => s.slug);
	const all = studies.map((s) => s.slug);
	assert.deepEqual([phone(699), phone(700)], [all, []]);
	// (a study is measured, but its query is written only where it begins)
	refLength.zz = { desk: 1, phone: 1, desktopWhen: '(a)' };
	refLength['zz-v2'] = { desk: 1, phone: 1 };
	assert.deepEqual([phone(700), phone(699, '(a)')], [all.slice(0, -1), ['plain']]);
	// From the version, or the study, that has another one on; and none where it is said to have none.
	refLength['zz-v2'].desktopWhen = '(b)';
	assert.deepEqual([phone(700, '(a)'), phone(700, '(b)')], [all.slice(1, -1), ['zz']]);
	refLength['zz-v3'] = { desk: 1, phone: 1, desktopWhen: '' };
	assert.deepEqual([phone(699, '(a)', '(b)'), phone(700)], [['zz-v3', 'zz-v10', 'plain'], ['zz', 'zz-v2', 'other', 'other-v2']]);
	assert.deepEqual(all.filter(pinsInDesktopUnits), ['zz', 'zz-v2', 'other', 'other-v2']);
});

test('CI: each file of these tests is run on every change', () => {
	const ci = fs.readFileSync(new URL('../../../../.github/workflows/ci.yml', import.meta.url), 'utf8');
	const matrix = ci.match(/^ +engine: \[(.+)\]$/m)[1].split(', ');
	const run = [...ci.matchAll(/^ +- run: pnpm test:board (.+)$/gm)].flatMap(([, names]) => (names === '${{ matrix.engine }}' ? matrix : names.split(' ')));
	const files = fs.readdirSync(import.meta.dirname).flatMap((f) => f.match(/^(.+)\.test\.mjs$/)?.[1] ?? []);
	assert.deepEqual(run.sort(), files.sort());
});

test('run.mjs: a name that is none of these files is refused, and nothing is run', () => {
	const { status, stderr } = spawnSync(process.execPath, [path.join(import.meta.dirname, 'run.mjs'), 'webkitt', 'tools'], { encoding: 'utf8', env: { ...process.env, BOARD_BUILD: 'none' } });
	assert.equal(status, 2);
	assert.match(stderr, /^no such tests: webkitt /);
});

// (skipped on a machine without it, but never in CI)
const without = process.env.CI || (spawnSync('ffmpeg', ['-version']).status === 0 && spawnSync('ffprobe', ['-version']).status === 0) ? false : 'no ffmpeg here';
test('stills: each of the twelve pictures is the middle of its part of the recording', { skip: without }, async () => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'board-stills-'));
	try {
		// Its brightness is its time: 18 steps a second, from 16.
		const clip = path.join(dir, 'clip.mp4');
		execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'nullsrc=s=96x54:r=10:d=12,geq=lum=16+18*T:cb=128:cr=128', '-pix_fmt', 'yuv420p', clip]);
		const seconds = await makeStills(clip, dir);
		assert.ok(Math.abs(seconds - 12) < 0.05, `${seconds} s`);
		for (const strip of ['clip.strip.jpg', 'clip.strip-wide.jpg']) {
			// (in two steps: ffmpeg averages no more than some hundred pixels at once)
			const each = 'scale=1200:1:flags=area,scale=12:1:flags=area';
			const shown = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', path.join(dir, strip), '-vf', each, '-pix_fmt', 'gray', '-f', 'rawvideo', '-']);
			assert.equal(shown.length, 12);
			// (a picture's black is 0 and its white 255, a video's 16 and 235)
			const times = [...shown].map((v) => (v * 219) / 255 / 18);
			// (the last frame before the middle, which is the fifth of its second; the next would be the middle's own)
			times.forEach((t, i) => assert.ok(Math.abs(t - (i + 0.4)) < 0.1, `${strip}, picture ${i + 1}: ${t.toFixed(2)} s`));
		}
		assert.ok(fs.existsSync(path.join(dir, 'clip.thumb.jpg')));
		assert.deepEqual(fs.readdirSync(dir).filter((n) => n.startsWith('.')), []);
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});
