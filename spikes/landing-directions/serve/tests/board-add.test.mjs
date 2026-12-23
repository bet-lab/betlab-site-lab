// board:add puts a study on its project's board: on a copy of the app, so this checkout's lists stay as they are.
// The thumbnails and the recording are not taken here; the length is, where there is a browser (not in CI).
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { describe, test } from 'node:test';
import { chromium } from 'playwright';
import { withRow } from '../../scripts/board/source.mjs';
import { app, folder, put } from './helpers.mjs';

const LISTS = {
	betlab: 'src/lib/directions.ts',
	dartwork: 'src/lib/dartwork/directions.ts',
	gr: 'src/lib/gr-cnu/directions.ts',
	scenes: 'src/lib/compare/scenes.ts',
	styles: 'src/lib/board/styles.ts',
	lengths: 'src/lib/board-v6/lengths.ts'
};

/**
 * The app's lists and tools in a folder of their own, with the pages of studies that are on no board, and no preview but
 * `preview/`. On its boards are a few studies of the tests, so that nothing here hangs on what the real boards hold today:
 * in betlab `zz-one`, whose two elements fill its page, and `zz-one-v2`, which is as long and goes through its scenes (both
 * of a round later than any other, at the top of a list that grows there); in dartwork `zz-two`, whose page has a query of
 * its own for its desktop layout, and `zz-other`, which goes through the scenes of that; in gr-cnu `zz-first`, of the first
 * round, at the top of a list that grows at its end.
 */
function copy(t, ...pages) {
	const dir = folder(t);
	for (const f of ['src', 'scripts', 'notes']) fs.cpSync(path.join(app, f), path.join(dir, f), { recursive: true, mode: fs.constants.COPYFILE_FICLONE });
	for (const f of ['package.json', 'media-manifest.json', 'DIRECTIONS.md']) fs.copyFileSync(path.join(app, f), path.join(dir, f));
	fs.symlinkSync(path.join(app, 'node_modules'), path.join(dir, 'node_modules'));
	const read = (rel) => fs.readFileSync(path.join(dir, rel), 'utf8');
	const line = (file, list, row, after = '') => put(dir, file, withRow(read(file), list, row, (s) => s === after, true));
	line(LISTS.betlab, 'directions', "{ slug: 'zz-one', round: 98, made: '2026-01-02', label: 'Z1', name: 'One', nameKo: '하나 — 시험으로 지은 판', primary: 'Trial' }");
	line(LISTS.betlab, 'directions', "{ slug: 'zz-one-v2', round: 98, made: '2026-01-03', label: 'Z1 v2', name: 'One, revised', nameKo: '하나 — 둘째 판', primary: 'Trial' }", 'zz-one');
	line(LISTS.dartwork, 'directions', "{ slug: 'zz-other', round: 2, made: '2026-01-02', label: 'Z3', name: 'Other', nameKo: '다른 것 — 시험으로 지은 판' }");
	line(LISTS.dartwork, 'directions', "{ slug: 'zz-two', round: 2, made: '2026-01-02', label: 'Z2', name: 'Two', nameKo: '둘 — 시험으로 지은 판' }");
	line(LISTS.gr, 'directions', "{ slug: 'zz-first', round: 1, made: '2026-01-02', label: 'Z4', name: 'First', nameKo: '첫 판 — 시험으로 지은 판' }");
	line(LISTS.lengths, 'refLength', "'zz-one': { desk: 4, phone: 5 }");
	line(LISTS.lengths, 'refLength', "'zz-two': { desk: 3, phone: 3, desktopWhen: '(min-width: 900px)' }");
	line(LISTS.scenes, 'scenesOfAnother', "'zz-one-v2': { of: 'zz-one' }");
	line(LISTS.scenes, 'scenesOfAnother', "'zz-other': { of: 'zz-two' }");
	line(LISTS.styles, 'studyStyle', "'zz-one': 'footage'");
	elements(dir, 'zz', { study: 'zz-one', n: 1, at: 0, span: [0, 2] }, { study: 'zz-one', n: 2, at: 3, span: [2, 4] });
	for (const p of ['betlab/zz-one', 'betlab/zz-one-v2', 'dartwork/zz-two', 'dartwork/zz-other', 'gr-cnu/zz-first', ...pages]) put(dir, `src/routes/sites/${p}/+page.svelte`, '<h1>시험</h1>\n');
	const node = (args) =>
		new Promise((done) => {
			const child = spawn(process.execPath, args, { cwd: dir, env: { ...process.env, SPIKE_PREVIEW: path.join(dir, 'preview') } });
			let out = '';
			let err = '';
			child.stdout.setEncoding('utf8').on('data', (d) => (out += d));
			child.stderr.setEncoding('utf8').on('data', (d) => (err += d));
			child.on('close', (code) => done({ code, out, err }));
		});
	const add = (...args) => node(['scripts/board/add.mjs', ...args]);
	/** What a study of betlab is on the board the pages build, and its scenes on the 비교 tab. */
	const onBoard = async (slug) => {
		const got = await node([
			'--input-type=module',
			'-e',
			`const { boardProject, loadTogether } = await import(${JSON.stringify(path.join(dir, 'scripts/board/lib.mjs'))});
			const p = await boardProject('betlab');
			const [boards, { scenesOf }] = await loadTogether('src/lib/board/studies.ts', 'src/lib/compare/scenes.ts');
			boards.useProject(p);
			console.log(JSON.stringify({ study: p.data.studyBySlug.get('${slug}'), scenes: scenesOf('${slug}') }))`
		]);
		assert.equal(got.code, 0, got.err);
		return JSON.parse(got.out);
	};
	return { dir, read, line, add, onBoard };
}

/** Elements in a file of betlab's catalog. */
function elements(dir, file, ...list) {
	const all = list.map((e) => JSON.stringify({ title: `${e.study} ${e.n}`, what: '시험', role: 'scene', device: ['photo'], topic: 'general', ...e }));
	put(dir, `src/lib/board/catalog/${file}.ts`, `import type { BoardElement } from '../types.js';\nexport const elements: BoardElement[] = [${all.join(', ')}];\n`);
}

/** A server that gives every page of a study so many screens to scroll ({ '/sites/betlab/<slug>/': [desk, phone] }), and nothing else. */
async function pages(t, screens) {
	const server = http.createServer((req, res) => {
		const at = screens[req.url];
		if (!at) return void res.writeHead(404).end();
		res.writeHead(200, { 'content-type': 'text/html' });
		res.end(`<!doctype html><style>body { margin: 0; height: ${(at[0] + 1) * 900}px } @media (max-width: 700px) { body { height: ${(at[1] + 1) * 844}px } }</style>`);
	});
	await new Promise((done) => server.listen(0, '127.0.0.1', done));
	t.after(() => server.close());
	return `http://127.0.0.1:${server.address().port}`;
}

/** The lines a file has now and had not before, and how many it lost. */
function gained(was, now) {
	const had = new Map();
	for (const l of was.split('\n')) had.set(l, (had.get(l) ?? 0) + 1);
	const more = now.split('\n').filter((l) => !(had.get(l) > 0 && had.set(l, had.get(l) - 1)));
	return { more, lost: [...had.values()].reduce((n, v) => n + v, 0) };
}
const leftOf = (said) => said.out.slice(said.out.indexOf('남은 일')).split('\n').filter((l) => l.startsWith('  - '));
const slugsOf = (text) => [...text.matchAll(/slug: '([^']+)'/g)].map((m) => m[1]);
/** What a new study is called with. */
const words = (label) => ['--label', label, '--title', '시험 시안', '--name', 'Trial', '--what', '시험으로 지은 판'];

// (each on a copy of its own, so at the same time)
describe('board:add', { concurrency: true }, () => {
	test('수정판은 명령 하나로 목록과 장면에 선다: 앞 판에서 물려받고, 다른 줄은 그대로다', async (t) => {
		// (the version before it has no length of its own: it is as long as the first)
		const { read, add, onBoard } = copy(t, 'betlab/zz-one-v3', 'betlab/zz-one-v4');
		const was = Object.fromEntries(Object.values(LISTS).map((f) => [f, read(f)]));
		const said = await add('betlab', 'zz-one-v3', '--what', "끝 장면의 문을 ‘다섯 줄’로, it’s 'thin' \\ 얇게");
		assert.equal(said.code, 0, said.err);

		const list = gained(was[LISTS.betlab], read(LISTS.betlab));
		assert.equal(list.lost, 0);
		assert.equal(list.more.length, 1);
		const today = new Date().toLocaleDateString('sv-SE');
		assert.equal(
			list.more[0],
			`\t{ slug: 'zz-one-v3', round: 98, made: '${today}', label: 'Z1 v3', name: 'Z1 v2 revised', nameKo: 'Z1 v2 수정판 — 끝 장면의 문을 ‘다섯 줄’로, it’s \\'thin\\' \\\\ 얇게', primary: 'Trial' },`
		);
		assert.deepEqual(slugsOf(read(LISTS.betlab)).slice(0, 3), ['zz-one', 'zz-one-v2', 'zz-one-v3'], 'right under the version before it');
		const scenes = read(LISTS.scenes).split('\n').filter((l) => l.includes('zz-one-v3'));
		assert.deepEqual(scenes, ["\t'zz-one-v3': { of: 'zz-one-v2' },"]);
		assert.equal(read(LISTS.styles), was[LISTS.styles], 'no elements of its own: no style line');

		// The board the pages build has it, its scenes are those of the first, and the check of HUB.md misses nothing but its recording.
		const { study, scenes: shown } = await onBoard('zz-one-v3');
		assert.equal(study.label, 'Z1 v3');
		assert.ok(study.nameKo.endsWith("it’s 'thin' \\ 얇게"));
		assert.deepEqual(shown.map((s) => [s.title, s.at]), [['zz-one 1', 0], ['zz-one 2', 0.75]]);
		const left = leftOf(said);
		assert.equal(left.length, 2, said.out);
		assert.match(left[0], /^ {2}- 녹화 매니페스트:/);
		assert.match(left[1], /^ {2}- 회차 기록:/);
		assert.match(said.out, /--only sites\/betlab\/zz-one-v3 --only sites\/betlab\/board --only sites\/betlab\/k\n/);

		// Called again: nothing twice.
		const now = Object.fromEntries(Object.values(LISTS).map((f) => [f, read(f)]));
		const again = await add('betlab', 'zz-one-v3', '--what', "끝 장면의 문을 ‘다섯 줄’로, it’s 'thin' \\ 얇게", '--basis', 'zz-one-v2');
		assert.equal(again.code, 0, again.err);
		assert.match(again.out, /이미 보드에 있다/);
		assert.doesNotMatch(again.out, /다르다/);
		// What it is told differently now is said, and stays as it was.
		const other = await add('betlab', 'zz-one-v3', '--what', '다른 글', '--name', 'Z1 v2 revised', '--round', '4');
		assert.equal(other.code, 0, other.err);
		assert.match(other.out, /목록 +--what --round: 적혀 있는 것과 다르다/);
		for (const [f, text] of Object.entries(now)) assert.equal(read(f), text, f);

		// And the one after that, however many there are between it and the page that was measured.
		const next = await add('betlab', 'zz-one-v4', '--what', '또 고친 판', '--style', 'footage');
		assert.equal(leftOf(next).length, 2, next.out + next.err);
		assert.equal((await onBoard('zz-one-v4')).scenes.length, 2);
		assert.match(next.out, /스타일 +자기 요소가 없는 수정판에는 적지 않는다/);
		assert.equal(read(LISTS.styles), was[LISTS.styles]);
	});

	test('제 요소가 쪽을 채우지 못하는 수정판은 앞 판의 장면을 잇고, 계열은 줄이 있는 판까지 거슬러 찾는다', async (t) => {
		const { dir, line, add, read, onBoard } = copy(t, 'betlab/zz-one-v3', 'betlab/zz-one-v4', 'betlab/zz-one-v5');
		// (the first a header: always on screen, so with no stretch of the page)
		elements(dir, 'zz-more', { study: 'zz-one-v3', n: 1, at: 0 }, { study: 'zz-one-v4', n: 1, at: 0, span: [0, 4] }, { study: 'zz-one-v5', n: 1, at: 0, span: [0, 1] });
		for (const slug of ['zz-one-v4', 'zz-one-v5']) line(LISTS.lengths, 'refLength', `'${slug}': { desk: 4, phone: 5 }`);
		const said = await add('betlab', 'zz-one-v3', '--what', '머리줄을 고쳤다');
		assert.equal(said.code, 0, said.err);
		assert.match(read(LISTS.scenes), /'zz-one-v3': \{ of: 'zz-one-v2' \}/);
		assert.equal((await onBoard('zz-one-v3')).scenes.length, 2);
		// (the version before it has no elements, so no line: the family is that of the first)
		assert.match(read(LISTS.styles), /'zz-one-v3': 'footage'/);
		// One that fills its page has scenes enough; a dry run says only what it hangs on.
		const dry = await add('betlab', 'zz-one-v4', '--what', '한 장면으로', '--dry-run');
		assert.match(dry.out, /장면 +제 요소가 쪽을 채우지 못하면 Z1 v3의 장면을 잇는다/);
		const full = await add('betlab', 'zz-one-v4', '--what', '한 장면으로');
		assert.equal(full.code, 0, full.err);
		assert.doesNotMatch(read(LISTS.scenes), /'zz-one-v4'/);
		// One that covers a part of its page has the rest from the version before it.
		const part = await add('betlab', 'zz-one-v5', '--what', '첫 장면만');
		assert.equal(part.code, 0, part.err);
		assert.match(read(LISTS.scenes), /'zz-one-v5': \{ of: 'zz-one-v4' \}/);
	});

	test('--later는 쪽의 길이를 알 때만 받고, 적힌 자리가 쪽의 끝을 넘거나 데스크톱 쿼리가 빠지면 남은 일로 알린다', async (t) => {
		const { dir, read, line, add } = copy(t, 'betlab/zz-one-v3', 'dartwork/zz-two-v2');
		const was = Object.values(LISTS).map(read);
		const blind = await add('betlab', 'zz-one-v3', '--what', '시험', '--later', '1');
		assert.equal(blind.code, 1, blind.out);
		assert.match(blind.err, /--later는 시안의 주소와 함께/);
		assert.deepEqual(Object.values(LISTS).map(read), was);
		line(LISTS.lengths, 'refLength', "'zz-one-v3': { desk: 5, phone: 6 }");
		const past = await add('betlab', 'zz-one-v3', '--what', '시험', '--later', '5');
		assert.equal(past.code, 1, past.out);
		assert.match(past.err, /--later.*'5'.*5화면/);
		const told = await add('betlab', 'zz-one-v3', '--what', '시험', '--later', '1');
		assert.equal(told.code, 0, told.err);
		assert.match(read(LISTS.scenes), /'zz-one-v3': \{ of: 'zz-one-v2', later: 1 \}/);
		assert.doesNotMatch(told.out, /넘는다/);
		// Told another now, it stays; written past the end of the page by hand, that is left to do.
		assert.match((await add('betlab', 'zz-one-v3', '--later', '2')).out, /장면 +--later: 적혀 있는 것과 다르다/);
		put(dir, LISTS.scenes, read(LISTS.scenes).replace("{ of: 'zz-one-v2', later: 1 }", "{ of: 'zz-one-v2', later: 500 }"));
		assert.match((await add('betlab', 'zz-one-v3')).out, /- 요소: .*later\(500화면\)가 쪽의 끝\(5화면\)을 넘는다/);
		// The page before it tells its desktop layout by a query of its own: this one has to as well.
		const asked = await add('dartwork', 'zz-two-v2', '--what', '시험');
		assert.equal(asked.code, 0, asked.err);
		assert.match(asked.out, /- 길이: .*desktopWhen/);
	});

	test('장면을 따로 적은 수정판은 길이를 제 줄에 적는다', { skip: fs.existsSync(chromium.executablePath()) ? false : 'no browser here' }, async (t) => {
		const { read, line, add, onBoard } = copy(t, 'betlab/zz-one-v3');
		const base = await pages(t, { '/sites/betlab/zz-one-v3/': [4, 5] });
		line(LISTS.scenes, 'ownScenes', "'zz-one-v3': { scenes: [['하나', 1], ['둘', 3]] }");
		const said = await add('betlab', 'zz-one-v3', base, '--what', '시험', '--later', '1', '--out', path.join(folder(t), 'media'));
		assert.match(read(LISTS.lengths), /'zz-one-v3': \{ desk: 4, phone: 5 \}/, said.out + said.err);
		assert.match(said.out, /장면 +--later: 장면을 따로 적은 판이라 쓰지 않는다/);
		assert.doesNotMatch(read(LISTS.scenes), /'zz-one-v3': \{ of:/);
		assert.deepEqual((await onBoard('zz-one-v3')).scenes.map((s) => s.at), [0.25, 0.75]);
	});

	test('바탕이 다른 시안, 밀린 장면, 날과 이름을 적을 수 있고, git에 들어온 날을 안다', async (t) => {
		const { dir, read, line, add } = copy(t, 'dartwork/zz-two-v2', 'dartwork/zz-two-v3');
		line(LISTS.lengths, 'refLength', "'zz-two-v2': { desk: 4, phone: 4, desktopWhen: '(min-width: 900px)' }");
		const day = '2026-02-03T09:00:00+0900';
		const git = (...a) =>
			execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...a], {
				cwd: dir,
				env: { ...process.env, GIT_AUTHOR_DATE: day, GIT_COMMITTER_DATE: day }
			});
		git('init', '-q');
		git('add', 'src/routes/sites/dartwork/zz-two-v2/+page.svelte');
		git('commit', '-q', '-m', 'page');
		const said = await add('dartwork', 'zz-two-v2', '--what', '빛을 넓게', '--basis', 'zz-other', '--later', '0.9', '--title', 'Z2 넓은 판', '--name', 'Z2, wide');
		assert.equal(said.code, 0, said.err);
		assert.match(
			read(LISTS.dartwork),
			/\{ slug: 'zz-two',.*\n\t\{ slug: 'zz-two-v2', round: 2, made: '2026-02-03', basis: 'zz-other', label: 'Z2 v2', name: 'Z2, wide', nameKo: 'Z2 넓은 판 — 빛을 넓게' \},\n/
		);
		// In the list of all projects' scenes, where those of its project end.
		const keys = [...read(LISTS.scenes).matchAll(/^\t'([^']+)': \{ of: /gm)].map((m) => m[1]);
		const ours = new Set(slugsOf(read(LISTS.dartwork)));
		assert.match(read(LISTS.scenes), /'zz-two-v2': \{ of: 'zz-other', later: 0\.9 \}/);
		assert.equal(keys.findLast((s) => ours.has(s)), 'zz-two-v2');
		assert.ok(ours.has(keys[keys.indexOf('zz-two-v2') - 1]), keys.join(' '));
		const set = await add('dartwork', 'zz-two-v3', '--what', '더 넓게', '--made', '2026-02-04');
		assert.equal(set.code, 0, set.err);
		assert.match(read(LISTS.dartwork), /\{ slug: 'zz-two-v2',.*\n\t\{ slug: 'zz-two-v3', round: 2, made: '2026-02-04', label: 'Z2 v3', name: 'Z2 v2 revised', nameKo: 'Z2 v2 수정판 — 더 넓게' \},\n/);
	});

	test('새 시안은 그 회차의 끝에, 새 회차는 목록이 자라는 쪽에 선다. 계열은 줄 때 적는다', async (t) => {
		const { dir, read, add } = copy(t, 'betlab/zz-same', 'betlab/zz-new', 'betlab/zz-of', 'gr-cnu/zz-late');
		elements(dir, 'zz-more', { study: 'zz-same', n: 1, at: 0, span: [0, 1] }, { study: 'zz-of', n: 1, at: 0, span: [0, 1] });
		const same = await add('betlab', 'zz-same', '--round', '10', '--style', 'footage', ...words('ZA'));
		assert.equal(same.code, 0, same.err);
		const rounds = () => [...read(LISTS.betlab).matchAll(/slug: '([^']+)', round: (\d+)/g)].map((m) => [m[1], Number(m[2])]);
		assert.equal(rounds().filter(([, r]) => r === 10).at(-1)[0], 'zz-same');
		assert.match(read(LISTS.styles), /'zz-same': 'footage'/);
		assert.match(same.out, /길이: .*lengths\.ts/, 'what is left is said');

		// (its elements are not written yet: the family it is given is not lost)
		const top = Math.max(...rounds().map(([, r]) => r)) + 1;
		const fresh = await add('betlab', 'zz-new', '--round', String(top), '--style', 'footage', ...words('ZB'));
		assert.equal(fresh.code, 0, fresh.err);
		assert.equal(rounds().filter(([s]) => !s.startsWith('zz-one'))[0].join(), `zz-new,${top}`);
		assert.match(read(LISTS.styles), /'zz-new': 'footage'/);
		// One built on another study is of that one's family.
		const built = await add('betlab', 'zz-of', '--basis', 'zz-one', ...words('ZC'));
		assert.equal(built.code, 0, built.err);
		assert.match(read(LISTS.styles), /'zz-of': 'footage'/);

		const late = await add('gr-cnu', 'zz-late', '--round', '99', ...words('ZD'));
		assert.equal(late.code, 0, late.err);
		assert.equal(slugsOf(read(LISTS.gr)).at(-1), 'zz-late');
	});

	test('길이는 재어 적는다: 앞 판과 같으면 적지 않고, 새 시안은 바탕이 된 시안과 견주지 않는다', { skip: fs.existsSync(chromium.executablePath()) ? false : 'no browser here' }, async (t) => {
		const { dir, read, add } = copy(t, 'betlab/zz-one-v3', 'betlab/zz-one-v4', 'betlab/zz-new', 'dartwork/zz-two-v2');
		const base = await pages(t, {
			'/sites/betlab/zz-one-v3/': [4, 5],
			'/sites/betlab/zz-one-v4/': [5, 6],
			'/sites/betlab/zz-new/': [4, 5],
			'/sites/dartwork/zz-two-v2/': [3, 3]
		});
		// (recorded already: only the length is taken)
		for (const slug of ['betlab/k/media/zz-one-v3', 'betlab/k/media/zz-one-v4', 'betlab/k/media/zz-new', 'dartwork/k/media/zz-two-v2'])
			for (const f of ['.mp4', '.jpg', '.thumb.jpg', '.strip.jpg', '.strip-wide.jpg']) put(dir, `static/sites/${slug}${f}`, 'x');
		const told = (said, slug) => {
			assert.equal(said.code, 0, said.err);
			return [said.out.match(/^ {2}길이 .*$/m)?.[0], read(LISTS.lengths).match(new RegExp(`^\\t'${slug}': .*$`, 'm'))?.[0]];
		};
		const [said, row] = told(await add('betlab', 'zz-one-v3', base, '--what', '시험'), 'zz-one-v3');
		assert.match(said, /앞 판\(Z1 v2\)과 같다 \(4 · 5화면\)/);
		assert.equal(row, undefined);
		// Scenes said to begin past the end of its page: nothing is written.
		const was = Object.values(LISTS).map(read);
		const past = await add('betlab', 'zz-one-v4', base, '--what', '시험', '--later', '500');
		assert.equal(past.code, 1, past.out);
		assert.match(past.err, /--later.*'500'.*5화면/);
		assert.deepEqual(Object.values(LISTS).map(read), was);
		// Longer than the one before it, and nothing said of a new scene: its own length, and a word on what may be missing.
		const more = await add('betlab', 'zz-one-v4', base, '--what', '시험', '--basis', 'zz-one-v2');
		assert.equal(told(more, 'zz-one-v4')[1], "\t'zz-one-v4': { desk: 5, phone: 6 },");
		assert.match(more.out, /앞 판\(Z1 v2\)은 4화면이다/);
		const fresh = await add('betlab', 'zz-new', base, '--basis', 'zz-one', ...words('ZB'));
		assert.match(fresh.out, /betlab zz-new, 바탕 Z1\n/);
		assert.equal(told(fresh, 'zz-new')[1], "\t'zz-new': { desk: 4, phone: 5 },");
		assert.doesNotMatch(fresh.out, /앞 판/);
		assert.doesNotMatch(read(LISTS.scenes), /zz-new/);
		const keys = [...read(LISTS.lengths).matchAll(/^\t'?([\w-]+)'?: \{ desk/gm)].map((m) => m[1]);
		const ours = new Set(slugsOf(read(LISTS.betlab)));
		assert.equal(keys.findLast((s) => ours.has(s)), 'zz-new', 'where those of its project end');
		assert.ok(ours.has(keys[keys.indexOf('zz-new') - 1]));
		// As long as the one before it, whose page has a query of its own for its desktop layout: that goes with it.
		const asked = await add('dartwork', 'zz-two-v2', base, '--what', '시험');
		assert.equal(told(asked, 'zz-two-v2')[1], "\t'zz-two-v2': { desk: 3, phone: 3, desktopWhen: '(min-width: 900px)' },");
	});

	test('매체 목록에는 그 시안의 줄만 더한다', async (t) => {
		const next = 'zz-one-v3';
		const { dir, read, add } = copy(t, `betlab/${next}`);
		const was = JSON.parse(read('media-manifest.json'));
		for (const f of [`${next}/media/sub/a.webp`, `${next}/MEDIA.md`, `k/media/${next}.mp4`, `k/media/${next}.jpg`, `k/media/${next}.strip.jpg`, 'zz-other/media/b.webp'])
			put(dir, `static/sites/betlab/${f}`, 'x');
		const said = await add('betlab', next, '--what', '시험');
		assert.equal(said.code, 0, said.err);
		const now = JSON.parse(read('media-manifest.json'));
		assert.deepEqual(
			now.filter((f) => !was.includes(f)),
			[`/sites/betlab/${next}/media/sub/a.webp`, `/sites/betlab/k/media/${next}.jpg`, `/sites/betlab/k/media/${next}.mp4`].sort()
		);
		assert.deepEqual(was.filter((f) => !now.includes(f)), []);
		assert.deepEqual(now, [...now].sort());
	});

	test('녹화가 미리보기 폴더에만 있어도 매체 목록에 적는다. 거기 남은 다른 파일은 아니다', async (t) => {
		const next = 'zz-one-v3';
		const { dir, read, add } = copy(t, `betlab/${next}`);
		const was = JSON.parse(read('media-manifest.json'));
		for (const f of [`k/media/${next}.mp4`, `k/media/${next}.jpg`, `${next}/media/left-over.webp`]) put(dir, `preview/media/sites/betlab/${f}`, 'x');
		const said = await add('betlab', next, '--what', '시험');
		assert.equal(said.code, 0, said.err);
		assert.deepEqual(
			JSON.parse(read('media-manifest.json')).filter((f) => !was.includes(f)),
			[`/sites/betlab/k/media/${next}.jpg`, `/sites/betlab/k/media/${next}.mp4`]
		);
		assert.doesNotMatch(said.out, /녹화 매니페스트|녹화가 없다/);
	});

	test('회차 기록은 시안으로 적힌 이름에서만 찾고, 검사가 끝나지 못하면 남은 일이 없다고 하지 않는다', async (t) => {
		const { dir, read, add } = copy(t, 'betlab/zzword');
		const record = (text) => put(dir, 'DIRECTIONS.md', `${read('DIRECTIONS.md')}\n${text}\n`);
		record('A plain zzword of the text, and another study `zzword-v10`.');
		const said = await add('betlab', 'zzword', ...words('ZA'));
		assert.match(said.out, /- 회차 기록:/);
		record('- `zzword`: 시험으로 지은 판');
		assert.doesNotMatch((await add('betlab', 'zzword')).out, /- 회차 기록:/);
		// A mistake in the file a person writes between the two calls.
		put(dir, 'src/lib/compare/concepts.ts', `${read('src/lib/compare/concepts.ts')}\nconst (`);
		const broken = await add('betlab', 'zzword');
		assert.equal(broken.code, 1, broken.out);
		assert.match(broken.err, /검사가 끝나지 못했다[\s\S]*concepts\.ts/);
		assert.doesNotMatch(broken.out, /남은 일|배포/);
	});

	test('보이기만 하라고 하면 아무것도 적지 않고, 모자라거나 틀리면 까닭을 말하고 아무것도 적지 않는다', async (t) => {
		const next = 'zz-one-v3';
		const { read, add } = copy(t, `betlab/${next}`, 'betlab/zz-new', 'betlab/zz-two', 'dartwork/zz-dart');
		const files = [...Object.values(LISTS), 'media-manifest.json'];
		const was = files.map(read);
		const dry = await add('betlab', next, '--what', '시험', '--dry-run');
		assert.equal(dry.code, 0, dry.err);
		assert.match(dry.out, new RegExp(`slug: '${next}'`));
		assert.match(dry.out, new RegExp(`'${next}': \\{ of: `));
		const elsewhere = await pages(t, {});
		const wrong = [
			[['betlab', next], /--what/],
			[['betlab', next, elsewhere, '--what', '시험'], /404/],
			[['betlab', next, 'http://127.0.0.1:9', '--what', '시험'], /이 시안을 지은 빌드/],
			[['betlab', 'board', ...words('ZA')], /허브의 쪽/],
			[['betlab', 'site', ...words('ZA')], /보드에 올리지 않는 쪽이다.*사이트 뼈대/],
			[['betlab', 'zz-two', ...words('ZA')], /'zz-two'는 dartwork의 시안이 쓰는 이름이다/],
			[['betlab', 'zz-new', ...words('ZA'), '--later', '1'], /수정판에만/],
			[['betlab', 'zz-new', ...words('ZA'), '--title', '시험 — 하나'], /--title/],
			[['dartwork', 'zz-dart', ...words('ZA'), '--style', 'footage'], /betlab에만/],
			[['betlab', 'zz-new', '--what', '시험'], /--label --title --name/],
			[['betlab', 'zz-none', '--what', '시험'], /쪽이 없다/],
			[['nowhere', next, '--what', '시험'], /nowhere/],
			[['betlab', next, '--what', '두\n줄'], /한 줄/],
			[['betlab', next, '--what', '시험', '--basis', 'zz-none'], /zz-none/],
			[['betlab', next, '--what', '시험', '--label', 'Z1 v2'], /이미 있다/],
			[['betlab', next, '--what', '시험', '--made', '어제'], /YYYY-MM-DD/],
			[['betlab', next, '--what', '시험', '--made', '2026-02-30'], /YYYY-MM-DD/],
			[['betlab', next, '--what', '시험', '--made', '2026-13-01'], /YYYY-MM-DD/],
			[['betlab', next, '--what', '시험', '--later', '많이'], /밀린 화면/],
			[['betlab', next, '--what', '시험', '--later', 'Infinity'], /밀린 화면/],
			[['betlab', next, 'not-an-address', '--what', '시험'], /preview address/],
			[['betlab', next, '--waht', '시험'], /waht/]
		];
		const got = await Promise.all(wrong.map(([args]) => add(...args)));
		got.forEach((r, i) => {
			assert.equal(r.code, 1, `${wrong[i][1]}\n${r.out}`);
			assert.match(r.err, wrong[i][1]);
		});
		files.forEach((f, i) => assert.equal(read(f), was[i], f));
	});

	test('목록에 한 줄을 넣어도 나머지 글은 그대로다', () => {
		const after = (name) => (n) => n === name;
		const arr = "export const a: X[] = [\n\t// first\n\t{ slug: 'p', k: [1, 2] }, // of p\n\t{ slug: 'q' }\n];\n";
		const head = "export const a: X[] = [\n\t// first\n\t{ slug: 'p', k: [1, 2] }, // of p\n";
		assert.equal(withRow(arr, 'a', "{ slug: 'n' }", after('p')), `${head}\t{ slug: 'n' },\n\t{ slug: 'q' }\n];\n`);
		assert.equal(withRow(arr, 'a', "{ slug: 'n' }", after('q')), `${head}\t{ slug: 'q' },\n\t{ slug: 'n' }\n];\n`);
		assert.equal(withRow(arr, 'a', "{ slug: 'n' }", after('z')), `${head}\t{ slug: 'q' },\n\t{ slug: 'n' }\n];\n`, 'nothing to go after: last');
		assert.equal(withRow(arr, 'a', "{ slug: 'n' }", after('z'), true), arr.replace('[\n', "[\n\t{ slug: 'n' },\n"), 'or first');
		assert.equal(withRow(arr, 'a', "{ slug: 'n' }", [after('z'), after('p')]), `${head}\t{ slug: 'n' },\n\t{ slug: 'q' }\n];\n`, 'after the next choice');
		assert.equal(withRow(arr, 'a', "{ slug: 'n' }", [after('p'), after('q')]), `${head}\t{ slug: 'n' },\n\t{ slug: 'q' }\n];\n`, 'which counts only without the first');
		const obj = "const b = { a: 1 };\nexport const o: Record<string, Y> = {\n\t'p-1': { of: 'a' },\n\t// about q\n\tq: { of: 'b' }, /* , */\n} as const;\n";
		assert.equal(withRow(obj, 'o', "'n': 1", after('p-1')), obj.replace("'a' },\n", "'a' },\n\t'n': 1,\n"));
		assert.equal(withRow(obj, 'o', "'n': 1", after('q')), obj.replace('/* , */\n', "/* , */\n\t'n': 1,\n"));
		assert.equal(withRow('export const o = {};\n', 'o', "'n': 1", after('q')), "export const o = {\n\t'n': 1\n};\n");
		assert.equal(withRow('export const o = [\n];\n', 'o', '1', after('q')), 'export const o = [\n\t1\n];\n');
		assert.throws(() => withRow(arr, 'none', '1', after('q')), /none/);
	});
});
