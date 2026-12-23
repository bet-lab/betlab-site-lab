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
	scenes: 'src/lib/compare/scenes.ts',
	styles: 'src/lib/board/styles.ts',
	lengths: 'src/lib/board-v6/lengths.ts'
};

/** The app's lists and tools in a folder of their own, with the pages of studies that are on no board, and no preview but `preview/`. */
function copy(t, ...pages) {
	const dir = folder(t);
	for (const f of ['src', 'scripts', 'notes']) fs.cpSync(path.join(app, f), path.join(dir, f), { recursive: true, mode: fs.constants.COPYFILE_FICLONE });
	for (const f of ['package.json', 'media-manifest.json', 'DIRECTIONS.md']) fs.copyFileSync(path.join(app, f), path.join(dir, f));
	fs.symlinkSync(path.join(app, 'node_modules'), path.join(dir, 'node_modules'));
	for (const p of pages) put(dir, `src/routes/sites/${p}/+page.svelte`, '<h1>시험</h1>\n');
	const read = (rel) => fs.readFileSync(path.join(dir, rel), 'utf8');
	const add = (...args) =>
		new Promise((done) => {
			const child = spawn(process.execPath, ['scripts/board/add.mjs', ...args], { cwd: dir, env: { ...process.env, SPIKE_PREVIEW: path.join(dir, 'preview') } });
			let out = '';
			let err = '';
			child.stdout.setEncoding('utf8').on('data', (d) => (out += d));
			child.stderr.setEncoding('utf8').on('data', (d) => (err += d));
			child.on('close', (code) => done({ code, out, err }));
		});
	return { dir, read, add };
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

/** The version of E1 that is on the board now. */
const latest = Math.max(...[...fs.readFileSync(path.join(app, LISTS.betlab), 'utf8').matchAll(/slug: 'e1-points(?:-v(\d+))?'/g)].map((m) => Number(m[1] ?? 1)));

// (each on a copy of its own, so at the same time)
describe('board:add', { concurrency: true }, () => {
	test('수정판은 명령 하나로 목록과 장면에 선다: 앞 판에서 물려받고, 다른 줄은 그대로다', async (t) => {
		const next = `e1-points-v${latest + 1}`;
		const { dir, read, add } = copy(t, `betlab/${next}`);
		const was = Object.fromEntries(Object.values(LISTS).map((f) => [f, read(f)]));
		const said = await add('betlab', next, '--what', "끝 장면의 문을 ‘다섯 줄’로, it’s 'thin' \\ 얇게");
		assert.equal(said.code, 0, said.err);

		const list = gained(was[LISTS.betlab], read(LISTS.betlab));
		assert.equal(list.lost, 0);
		assert.equal(list.more.length, 1);
		const today = new Date().toLocaleDateString('sv-SE');
		assert.equal(
			list.more[0],
			`\t{ slug: '${next}', round: 11, made: '${today}', label: 'E1 v${latest + 1}', name: 'E1 v${latest} revised', nameKo: 'E1 v${latest} 수정판 — 끝 장면의 문을 ‘다섯 줄’로, it’s \\'thin\\' \\\\ 얇게', primary: 'Josephmark' },`
		);
		const lines = read(LISTS.betlab).split('\n');
		assert.match(lines[lines.indexOf(list.more[0]) - 1], new RegExp(`slug: 'e1-points-v${latest}'`), 'right under the version before it');
		const scenes = read(LISTS.scenes).split('\n').filter((l) => l.includes(next));
		assert.equal(scenes.length, 1);
		assert.match(scenes[0], new RegExp(`^\\t'${next}': \\{ of: 'e1-points-v${latest}' \\},?$`));
		assert.equal(read(LISTS.styles), was[LISTS.styles], 'no elements of its own: no style line');

		// The board the pages build has it, and the check of HUB.md misses nothing but its recording.
		const code = `const { boardProject } = await import(${JSON.stringify(path.join(dir, 'scripts/board/lib.mjs'))}); const p = await boardProject('betlab'); console.log(JSON.stringify(p.data.studyBySlug.get('${next}')))`;
		const study = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { cwd: dir, encoding: 'utf8' }));
		assert.equal(study.label, `E1 v${latest + 1}`);
		assert.ok(study.nameKo.endsWith("it’s 'thin' \\ 얇게"));
		const left = said.out.slice(said.out.indexOf('남은 일')).split('\n').filter((l) => l.startsWith('  - '));
		assert.equal(left.length, 2, said.out);
		assert.match(left[0], /^ {2}- 녹화 매니페스트:/);
		assert.match(left[1], /^ {2}- 회차 기록:/);
		assert.match(said.out, new RegExp(`--only sites/betlab/${next} --only sites/betlab/board --only sites/betlab/k\n`));

		// Called again: nothing twice.
		const now = Object.fromEntries(Object.values(LISTS).map((f) => [f, read(f)]));
		const again = await add('betlab', next, '--what', "끝 장면의 문을 ‘다섯 줄’로, it’s 'thin' \\ 얇게", '--basis', `e1-points-v${latest}`);
		assert.equal(again.code, 0, again.err);
		assert.match(again.out, /이미 보드에 있다/);
		assert.doesNotMatch(again.out, /다르다/);
		// What it is told differently now is said, and stays as it was.
		const other = await add('betlab', next, '--what', '다른 글', '--name', `E1 v${latest} revised`, '--round', '3', '--later', '2');
		assert.equal(other.code, 0, other.err);
		assert.match(other.out, /목록 +--what --round: 적혀 있는 것과 다르다/);
		assert.match(other.out, /장면 +--later: 적혀 있는 것과 다르다/);
		for (const [f, text] of Object.entries(now)) assert.equal(read(f), text, f);
	});

	test('바탕이 다른 시안, 밀린 장면, 날과 이름을 적을 수 있고, git에 들어온 날을 안다', async (t) => {
		const { dir, read, add } = copy(t, 'dartwork/object-v3', 'dartwork/object-v4');
		const day = '2026-02-03T09:00:00+0900';
		const git = (...a) =>
			execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...a], {
				cwd: dir,
				env: { ...process.env, GIT_AUTHOR_DATE: day, GIT_COMMITTER_DATE: day }
			});
		git('init', '-q');
		git('add', 'src/routes/sites/dartwork/object-v3/+page.svelte');
		git('commit', '-q', '-m', 'page');
		const said = await add('dartwork', 'object-v3', '--what', '빛을 넓게', '--basis', 'lens-v2', '--later', '0.9', '--title', 'O1 넓은 판', '--name', 'O1, wide');
		assert.equal(said.code, 0, said.err);
		assert.match(
			read(LISTS.dartwork),
			/\{ slug: 'object-v2',.*\n\t\{ slug: 'object-v3', round: 2, made: '2026-02-03', basis: 'lens-v2', label: 'O1 v3', name: 'O1, wide', nameKo: 'O1 넓은 판 — 빛을 넓게' \},\n/
		);
		assert.match(read(LISTS.scenes), /'object-v3': \{ of: 'lens-v2', later: 0\.9 \}/);
		const set = await add('dartwork', 'object-v4', '--what', '더 넓게', '--made', '2026-02-04');
		assert.equal(set.code, 0, set.err);
		assert.match(read(LISTS.dartwork), /\{ slug: 'object-v3',.*\n\t\{ slug: 'object-v4', round: 2, made: '2026-02-04', label: 'O1 v4', name: 'O1 v3 revised', nameKo: 'O1 v3 수정판 — 더 넓게' \},\n/);
	});

	test('새 시안은 그 회차의 끝에, 새 회차는 목록이 자라는 쪽에 선다. 자기 요소가 있으면 계열도 적는다', async (t) => {
		const { dir, read, add } = copy(t, 'betlab/zz-same', 'betlab/zz-new', 'gr-cnu/zz-late');
		const words = ['--title', '시험 시안', '--name', 'Trial', '--what', '시험으로 지은 판'];
		const element = "{ study: 'zz-same', n: 1, title: '여는 장면', what: '시험', role: 'hero', device: ['photo'], topic: 'general', at: 0, span: [0, 1] }";
		put(dir, 'src/lib/board/catalog/zz.ts', `import type { BoardElement } from '../types.js';\nexport const elements: BoardElement[] = [${element}];\n`);
		const same = await add('betlab', 'zz-same', '--label', 'Z1', '--round', '10', '--style', 'footage', ...words);
		assert.equal(same.code, 0, same.err);
		const rounds = () => [...read(LISTS.betlab).matchAll(/slug: '([^']+)', round: (\d+)/g)].map((m) => [m[1], Number(m[2])]);
		assert.equal(rounds().filter(([, r]) => r === 10).at(-1)[0], 'zz-same');
		assert.match(read(LISTS.styles), /'zz-same': 'footage'/);
		assert.match(same.out, /길이: .*lengths\.ts/, 'what is left is said');

		const top = Math.max(...rounds().map(([, r]) => r)) + 1;
		const fresh = await add('betlab', 'zz-new', '--label', 'Z2', '--round', String(top), ...words);
		assert.equal(fresh.code, 0, fresh.err);
		assert.deepEqual(rounds()[0], ['zz-new', top]);
		const late = await add('gr-cnu', 'zz-late', '--label', 'Z3', '--round', '99', ...words);
		assert.equal(late.code, 0, late.err);
		const gr = [...read('src/lib/gr-cnu/directions.ts').matchAll(/slug: '([^']+)'/g)].map((m) => m[1]);
		assert.equal(gr.at(-1), 'zz-late');
	});

	test('길이는 재어 적는다: 앞 판과 같으면 적지 않고, 새 시안은 바탕이 된 시안과 견주지 않는다', { skip: fs.existsSync(chromium.executablePath()) ? false : 'no browser here' }, async (t) => {
		const lengthOf = (slug) => fs.readFileSync(path.join(app, LISTS.lengths), 'utf8').match(new RegExp(`'${slug}': \\{ desk: ([\\d.]+), phone: ([\\d.]+)`)).slice(1).map(Number);
		const last = lengthOf(`e1-points-v${latest}`);
		const basis = lengthOf('d4-depthdots');
		const [like, longer] = [latest + 1, latest + 2].map((v) => `e1-points-v${v}`);
		const { dir, read, add } = copy(t, `betlab/${like}`, `betlab/${longer}`, 'betlab/zz-new');
		const base = await pages(t, { [`/sites/betlab/${like}/`]: last, [`/sites/betlab/${longer}/`]: [last[0] + 1, last[1] + 1], '/sites/betlab/zz-new/': basis });
		// (recorded already: only the length is taken)
		for (const slug of [like, longer, 'zz-new']) for (const f of ['.mp4', '.jpg', '.thumb.jpg', '.strip.jpg', '.strip-wide.jpg']) put(dir, `static/sites/betlab/k/media/${slug}${f}`, 'x');
		const told = (said, slug) => {
			assert.equal(said.code, 0, said.err);
			return [said.out.match(/^ {2}길이 .*$/m)?.[0], read(LISTS.lengths).match(new RegExp(`^\\t'${slug}': .*$`, 'm'))?.[0]];
		};
		const [said, row] = told(await add('betlab', like, base, '--what', '시험'), like);
		assert.match(said, new RegExp(`앞 판\\(E1 v${latest}\\)과 같다`));
		assert.equal(row, undefined);
		// Longer than the one before it, and nothing said of a new scene: its own length, and a word on what may be missing.
		const more = await add('betlab', longer, base, '--what', '시험', '--basis', `e1-points-v${latest}`);
		assert.equal(told(more, longer)[1], `\t'${longer}': { desk: ${last[0] + 1}, phone: ${last[1] + 1} },`);
		assert.match(more.out, new RegExp(`앞 판\\(E1 v${latest}\\)은 ${last[0]}화면이다`));
		const fresh = await add('betlab', 'zz-new', base, '--label', 'Z2', '--title', '시험 시안', '--name', 'Trial', '--what', '시험으로 지은 판', '--basis', 'd4-depthdots');
		assert.match(fresh.out, /betlab zz-new, 바탕 D4\n/);
		assert.match(told(fresh, 'zz-new')[1], new RegExp(`'zz-new': \\{ desk: ${basis[0]}, phone: ${basis[1]} \\}`));
		assert.doesNotMatch(fresh.out, /앞 판/);
		assert.doesNotMatch(read(LISTS.scenes), /zz-new/);
	});

	test('매체 목록에는 그 시안의 줄만 더한다', async (t) => {
		const next = `e1-points-v${latest + 1}`;
		const { dir, read, add } = copy(t, `betlab/${next}`);
		const was = JSON.parse(read('media-manifest.json'));
		for (const f of [`${next}/media/sub/a.webp`, `${next}/MEDIA.md`, `k/media/${next}.mp4`, `k/media/${next}.jpg`, `k/media/${next}.strip.jpg`, 'zz-other/media/b.webp'])
			put(dir, `static/sites/betlab/${f}`, 'x');
		const said = await add('betlab', next, '--what', '시험');
		assert.equal(said.code, 0, said.err);
		const now = JSON.parse(read('media-manifest.json'));
		assert.deepEqual(
			now.filter((f) => !was.includes(f)),
			[`/sites/betlab/${next}/media/sub/a.webp`, `/sites/betlab/k/media/${next}.jpg`, `/sites/betlab/k/media/${next}.mp4`]
		);
		assert.deepEqual(was.filter((f) => !now.includes(f)), []);
		assert.deepEqual(now, [...now].sort());
	});

	test('녹화가 미리보기 폴더에만 있어도 매체 목록에 적는다. 거기 남은 다른 파일은 아니다', async (t) => {
		const next = `e1-points-v${latest + 1}`;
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

	test('보이기만 하라고 하면 아무것도 적지 않고, 모자라거나 틀리면 까닭을 말하고 아무것도 적지 않는다', async (t) => {
		const next = `e1-points-v${latest + 1}`;
		const { read, add } = copy(t, `betlab/${next}`, 'betlab/zz-new', 'dartwork/zz-dart');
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
			[['betlab', 'board', '--what', '시험', '--label', 'Z9', '--title', '보드', '--name', 'Board'], /허브의 쪽/],
			[['betlab', 'zz-new', '--what', '시험', '--label', 'Z9', '--title', '시험', '--name', 'Trial', '--later', '1'], /수정판에만/],
			[['betlab', 'zz-new', '--what', '시험', '--label', 'Z9', '--title', '시험 — 하나', '--name', 'Trial'], /--title/],
			[['dartwork', 'zz-dart', '--what', '시험', '--label', 'Z9', '--title', '시험', '--name', 'Trial', '--style', 'footage'], /betlab에만/],
			[['betlab', 'zz-new', '--what', '시험'], /--label --title --name/],
			[['betlab', 'zz-none', '--what', '시험'], /쪽이 없다/],
			[['nowhere', next, '--what', '시험'], /nowhere/],
			[['betlab', next, '--what', '두\n줄'], /한 줄/],
			[['betlab', next, '--what', '시험', '--basis', 'zz-none'], /zz-none/],
			[['betlab', next, '--what', '시험', '--label', 'E1 v2'], /이미 있다/],
			[['betlab', next, '--what', '시험', '--made', '어제'], /YYYY-MM-DD/],
			[['betlab', next, '--what', '시험', '--later', '많이'], /밀린 화면/],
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
		const obj = "const b = { a: 1 };\nexport const o: Record<string, Y> = {\n\t'p-1': { of: 'a' },\n\t// about q\n\tq: { of: 'b' }, /* , */\n} as const;\n";
		assert.equal(withRow(obj, 'o', "'n': 1", after('p-1')), obj.replace("'a' },\n", "'a' },\n\t'n': 1,\n"));
		assert.equal(withRow(obj, 'o', "'n': 1", after('q')), obj.replace('/* , */\n', "/* , */\n\t'n': 1,\n"));
		assert.equal(withRow('export const o = {};\n', 'o', "'n': 1", after('q')), "export const o = {\n\t'n': 1\n};\n");
		assert.equal(withRow('export const o = [\n];\n', 'o', '1', after('q')), 'export const o = [\n\t1\n];\n');
		assert.throws(() => withRow(arr, 'none', '1', after('q')), /none/);
	});
});
