// The commands that read a board: board:read (the board as its page shows it), board:check --deployed
// (what the preview holds and no board leads to) and scripts/specs-check.mjs (the 스펙 tab's files against
// it). They run on this checkout's own lists; the studies used are picked from those, so a new study does
// not break them.
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { before, test } from 'node:test';
import { boardProject, load, loadTogether } from '../../scripts/board/lib.mjs';
import { ask, folder, put, script, serve } from './helpers.mjs';

const API = '/sites/betlab/api/board';
const board = { 'index.html': 'home', 'sites/betlab/board/index.html': 'board' };
const post = async (base, op, from = {}) => {
	const r = await ask(base, API, { method: 'POST', headers: { 'content-type': 'application/json', ...from }, body: JSON.stringify(op) });
	assert.equal(r.status, 200, r.body.toString());
};
/** How a change pressed on the page by somebody on the tailnet comes in (see serve/who.mjs). */
const as = (name) => ({ origin: 'https://board.example', 'tailscale-user-login': `${name.toLowerCase()}@example.com`, 'tailscale-user-name': name });
const HANA = as('Hana');

let betlab;
before(async () => {
	betlab = await boardProject('betlab');
});

test('board:read는 대화로 받은 판정을 저장값에 겹쳐 읽고, 누가 언제 정했는지 함께 적는다', async (t) => {
	const { seed, data } = betlab;
	// The names of the 시안 tab, and among them one that the project's list does not have.
	const [shown, { dayKo, saidOf }, { dayOf }, { compareGroups }, { betlab: project }] = await loadTogether(
		'src/lib/board/studies.ts',
		'src/lib/board/families.ts',
		'src/lib/board/when.ts',
		'src/lib/compare/registry.ts',
		'src/lib/board/projects/betlab.ts'
	);
	shown.useProject(project, compareGroups.betlab);
	const chosen = data.studies.filter((s) => seed[s.slug]?.bucket === 'landing').map((s) => s.slug);
	const moved = chosen.find((slug) => saidOf(project, slug) !== data.studyBySlug.get(slug).nameKo);
	const kept = chosen.find((slug) => slug !== moved);
	const plain = data.studies.find((s) => !seed[s.slug]);
	assert.ok(kept && moved && plain);

	const base = await serve(t, '--root', folder(t, board), '--state', folder(t));
	await post(base, { op: 'item', id: kept, patch: { like: 1 } });
	await post(base, { op: 'item', id: kept, patch: { reasons: ['임팩트'] } }, HANA);
	await post(base, { op: 'item', id: moved, patch: { bucket: 'drop', note: '시험 메모' } });
	await post(base, { op: 'item', id: plain.slug, patch: { bucket: 'element' } }, HANA);
	await post(base, { op: 'item', id: plain.slug, patch: { like: -1, reasons: ['과함', '산만함'] } }, as('Duri'));
	await post(base, { op: 'item', id: 'ref-somewhere', patch: { bucket: 'drop' } });
	const piece = data.boardElements.find((e) => e.study === kept);
	await post(base, { op: 'request.add', targets: [plain.slug, piece.id, `${kept}@5.65`, `${kept}@m6`, 'taste:site/hero'], text: '시험 요청' });
	await post(base, { op: 'request.add', targets: ['zz-none', `${kept}:999`, kept], text: '잘못 적은 이름' });

	const [json, text] = await Promise.all([
		script('scripts/board/read.mjs', ['betlab', '--json', '--server', `${base}/`]),
		script('scripts/board/read.mjs', ['betlab'], { SPIKE_SERVER: base })
	]);
	assert.equal(json.code, 0, json.stderr);
	const state = JSON.parse(json.stdout);
	assert.equal(state.rev, 8);
	assert.deepEqual(state.settled, project.settled);
	assert.equal(state.items[kept].bucket, 'landing', 'the verdict shows though only a like was saved');
	assert.equal(state.items[kept].like, 1);
	assert.equal(state.items[moved].bucket, 'drop', 'what was pressed on the board later stands');
	assert.equal(state.items[plain.slug].bucket, 'element');
	assert.equal(state.items['ref-somewhere'].bucket, 'drop');
	const saved = JSON.parse((await ask(base, API)).body);
	assert.equal(saved.items[kept].bucket, undefined, 'the API alone does not have it');
	const { bucket, like, reasons } = state.who[kept];
	assert.deepEqual([bucket, like.said, like.name, reasons], [{ said: true, t: seed[kept].t }, true, undefined, { name: 'Hana', t: saved.items[kept].t }]);
	const rated = { name: 'Duri', t: state.items[plain.slug].t };
	assert.deepEqual(state.who[plain.slug], { bucket: { name: 'Hana', t: state.items[plain.slug].bt }, like: rated, reasons: rated });
	assert.equal('me' in state, false, 'who asked is this command');

	assert.equal(text.code, 0, text.stderr);
	const label = (slug) => data.studyBySlug.get(slug).label.replace(/\s+/g, '');
	const landing = data.studies.filter((s) => seed[s.slug]?.bucket === 'landing' && s.slug !== moved).length;
	assert.match(text.stdout, /^# betlab 보드 \(.*rev 8\)$/m);
	const { settled } = project;
	const line = settled && `정한 시안: **${label(settled.slug)}** ${saidOf(project, settled.slug)} [${dayKo(settled.on)}]`;
	assert.equal(/^정한 시안: .*$/m.exec(text.stdout)?.[0], line);
	assert.ok(text.stdout.includes(`### 랜딩 (${landing})\n`));
	const day = (slug, part) => dayOf(state.who[slug][part].t);
	// What has no name of its own goes on from whoever is named before it: so a rating's comes before its reasons. (On the
	// day of the year the verdict was given in conversation, the rating's is the same as the bucket's, and left out.)
	const again = day(kept, 'like') === day(kept, 'bucket') ? '' : ` [대화에서 · ${day(kept, 'like')}] `;
	assert.ok(text.stdout.includes(`- **${label(kept)}** ${saidOf(project, kept)} [대화에서 · ${dayOf(seed[kept].t)}] — 좋아요${again}(임팩트 [Hana · ${day(kept, 'reasons')}])\n`));
	assert.ok(text.stdout.includes(`- **${label(moved)}** ${saidOf(project, moved)} [대화에서 · ${day(moved, 'bucket')}] — 메모: 시험 메모`));
	assert.ok(text.stdout.includes(`- **${label(plain.slug)}** ${saidOf(project, plain.slug)} [Hana · ${day(plain.slug, 'bucket')}] — 싫어요 [Duri · ${day(plain.slug, 'like')}] (과함, 산만함)\n`));
	// What a request holds is called what the board calls it: a study, an element, a place of a page, one of its phone page, a style canvas.
	assert.ok(text.stdout.includes(`- [대기] r7 (${label(plain.slug)}, ${piece.handle}, ${label(kept)}@5.65, ${label(kept)}@m6.00, 스타일 site/hero): 시험 요청\n`));
	// One the board does not have is said to be that.
	assert.ok(text.stdout.includes(`- [대기] r8 (zz-none(보드에 없는 이름), ${kept}:999(보드에 없는 이름), ${label(kept)}): 잘못 적은 이름\n`), text.stdout.split('\n').find((l) => l.includes('r8')));
});

test('board:read는 읽지 못하면 까닭을 말하고 실패로 끝난다', async (t) => {
	const base = await serve(t, '--root', folder(t, board));
	const [none, away, unknown] = await Promise.all([
		script('scripts/board/read.mjs', ['betlab', '--server', base]),
		script('scripts/board/read.mjs', ['betlab', '--server', 'http://127.0.0.1:1']),
		script('scripts/board/read.mjs', ['nowhere', '--server', base])
	]);
	for (const [r, why] of [
		[none, /404/],
		[away, /서버에 닿지 않는다/],
		[unknown, /nowhere/]
	]) {
		assert.equal(r.code, 1);
		assert.equal(r.stdout, '');
		assert.match(r.stderr, why);
	}
});

test('board:check --deployed는 보드에 없는 쪽과 남은 이름만 알린다', async (t) => {
	const study = betlab.data.studies[0].slug;
	const at = 'sites/betlab';
	const home = folder(t);
	// a second early: a file's time can be a few milliseconds behind the clock
	const began = new Date(Date.now() - 1000).toISOString();
	const candidates = ['poc-b/more', 'poc-a', 'ko/poc-a', 'area/people-b', 'area/people-b/one'].map((page) => `${study}/${page}`);
	for (const page of [study, `${study}/ko`, `${study}/area`, ...candidates, 'board', 'refs', 'taste', 'refs-audience', 'site', 'zz-new', 'zz-new/poc-a', 'zz-new/poc-b/more', 'zz-old'])
		put(home, `build/${at}/${page}/index.html`, page);
	put(home, `build/${at}/zz-media/media/a.jpg`, 'not a page');
	const by = (branch) => ({ checkout: 'x', branch });
	const deploys = [
		{ time: '2020-01-01T00:00:00.000Z', finished: '2020-01-01T00:01:00.000Z', by: by('t3/early'), only: [`${at}/zz-new`] },
		{ time: began, scanned: began, finished: new Date(Date.now() + 1000).toISOString(), by: by('t3/this-one'), only: [] },
		// at the same time, but another page and a picture of this one
		{ time: began, scanned: began, finished: new Date(Date.now() + 1000).toISOString(), by: by('t3/other'), only: [`${at}/zz-media`, `${at}/zz-new/poster.jpg`] }
	];
	put(home, 'deploys.jsonl', `${deploys.map((d) => JSON.stringify(d)).join('\n')}\nnot json\n`);

	const { itemsOf, markKey } = await load('src/lib/library/index.ts');
	const base = await serve(t, '--root', path.join(home, 'build'), '--state', folder(t));
	await post(base, { op: 'item', id: study, patch: { bucket: 'landing' } });
	await post(base, { op: 'item', id: markKey(itemsOf('betlab', 'site')[0]), patch: { bucket: 'drop' } });
	await post(base, { op: 'item', id: 'zz-gone:3', patch: { bucket: 'drop' } });
	await post(base, { op: 'item', id: 'ref-zz-gone', patch: { bucket: 'drop' } });
	await post(base, { op: 'item', id: 'zz-cleared', patch: { bucket: null } });
	await post(base, { op: 'request.add', targets: ['zz-mistyped', study, `${study}@1.00`, 'taste:one', 'zz-gone:3'], text: '요청' });
	await post(base, { op: 'request.add', targets: ['zz-of-old'], text: '끝난 요청' });
	await post(base, { op: 'request.set', id: 'r7', patch: { status: 'done' } });

	// a server whose answer is no board
	const other = http.createServer((_, res) => res.setHeader('content-type', 'application/json').end('{"error":"unknown board"}'));
	await new Promise((up) => other.listen(0, '127.0.0.1', up));
	t.after(() => other.close());

	const env = { SPIKE_PREVIEW: home, SPIKE_SERVER: base };
	const deployed = (...args) => script('scripts/board-check.mjs', ['--deployed', ...args], env);
	const [all, line, off, odd, empty, typo] = await Promise.all([
		deployed('--project', 'betlab'),
		deployed('--one-line'),
		deployed('--project', 'betlab', '--server', 'http://127.0.0.1:1'),
		deployed('--project', 'betlab', '--server', `http://127.0.0.1:${other.address().port}`),
		script('scripts/board-check.mjs', ['--deployed'], { ...env, SPIKE_PREVIEW: folder(t) }),
		deployed('--project', 'betlba')
	]);
	for (const r of [all, line, off, odd, empty]) assert.equal(r.code, 0, r.stderr);
	const listed = all.stdout.split('\n').filter((l) => /^ {2}\S+ — /.test(l));
	assert.equal(listed.length, 2, all.stdout);
	assert.match(listed[0], /^ {2}zz-new — .* t3\/this-one · 속 쪽 2개$/);
	assert.match(listed[1], /^ {2}zz-old — .* t3\/this-one$/);
	assert.match(all.stdout, /저장된 상태에만 남은 이름 2개\n {4}버림: ref-zz-gone zz-gone:3\n/);
	assert.ok(all.stdout.includes(`\n  ${study} 아래의 후보 쪽 3개: area/people-b poc-a poc-b\n`), all.stdout);
	assert.match(all.stdout, /\n {2}끝나지 않은 요청이 담은, 보드에 없는 이름 2개: r6 zz-mistyped · r6 zz-gone:3\n/);
	assert.match(all.stdout, /\n결과: 보드에 없는 쪽 2개 · 남은 이름 4개 — .*\n후보 쪽 3개는 .*알리기만 한다\n$/);
	assert.equal(line.stdout, '보드에 없는 쪽 2개 — `pnpm board:check --deployed`\n');
	assert.match(off.stdout, /남은 이름은 확인 못 함 — 서버에 닿지 않는다/);
	assert.match(off.stdout, /결과: 보드에 없는 쪽 2개 · 남은 이름 0개\(읽지 못한 보드 1곳은 빼고\)/);
	assert.match(odd.stdout, /남은 이름은 확인 못 함 — .*보드의 상태가 아니다/);
	assert.match(empty.stdout, /미리보기 빌드가 없어/);
	assert.equal(typo.code, 2);
	assert.match(typo.stderr, /registry\.ts에 없는 프로젝트: betlba/);
});

test('board:check --deployed는 때가 맞는 배포가 없으면 그 쪽을 이름으로 올린 마지막 배포를 댄다', async (t) => {
	const page = 'sites/betlab/zz-old';
	const deploy = (day, branch, ...only) =>
		JSON.stringify({ time: `${day}T12:00:00.000Z`, finished: `${day}T12:01:00.000Z`, by: { checkout: 'x', branch }, only });
	const home = folder(t, {
		[`build/${page}/index.html`]: 'page',
		[`build/${page}/poc-a/index.html`]: 'page',
		[`build/${page}/media/a.jpg`]: 'picture',
		'deploys.jsonl': [
			deploy('2020-01-01', 't3/page', page),
			deploy('2020-02-01', 't3/below', `${page}/poc-a`),
			// only pictures of it, and a folder above it, whose checkout may not have had it
			deploy('2020-03-01', 't3/pictures', `${page}/media`, `${page}/poster.jpg`),
			deploy('2020-04-01', 't3/above', 'sites/betlab')
		].join('\n')
	});
	const r = await script('scripts/board-check.mjs', ['--deployed', '--project', 'betlab'], { SPIKE_PREVIEW: home, SPIKE_SERVER: 'http://127.0.0.1:1' });
	assert.equal(r.code, 0, r.stderr);
	assert.match(r.stdout, /^ {2}zz-old — 2020-02-01 .* t3\/below · 속 쪽 1개$/m);
});

test('받는 쪽이 먼저 닫아도 조용히 끝난다', async (t) => {
	const base = await serve(t, '--root', folder(t, board), '--state', folder(t));
	const env = { SPIKE_SERVER: base, SPIKE_PREVIEW: folder(t, { 'build/index.html': 'home' }) };
	const ended = await Promise.all([
		script('scripts/board/read.mjs', ['betlab'], env, { deaf: true }),
		script('scripts/board/read.mjs', ['betlab', '--json'], env, { deaf: true }),
		script('scripts/board-check.mjs', ['--deployed', '--project', 'betlab'], env, { deaf: true })
	]);
	for (const r of ended) assert.deepEqual([r.code, r.stderr], [0, '']);
});

test('긴 보고도 끝까지 낸다', async (t) => {
	// more than a pipe takes at once
	const names = Array.from({ length: 4000 }, (_, n) => `zz-${'x'.repeat(40)}-${n}`);
	const items = Object.fromEntries(names.map((name) => [name, { bucket: 'drop', t: '2026-01-01T00:00:00.000Z', bt: '2026-01-01T00:00:00.000Z' }]));
	const state = folder(t, {
		'sites/betlab/board.json': JSON.stringify({ moved: 'revs/', board: 'the highest revs/<n>.json' }),
		'sites/betlab/revs/1.json': JSON.stringify({ v: 1, rev: 1, items, requests: [], taste: {} })
	});
	const home = folder(t, { 'build/index.html': 'home', 'build/sites/betlab/board/index.html': 'board' });
	const base = await serve(t, '--root', path.join(home, 'build'), '--state', state);
	const r = await script('scripts/board-check.mjs', ['--deployed', '--project', 'betlab'], { SPIKE_PREVIEW: home, SPIKE_SERVER: base });
	assert.equal(r.code, 0, r.stderr);
	for (const name of names) assert.ok(r.stdout.includes(name), name);
	assert.match(r.stdout, /결과: 보드에 없는 쪽 0개 · 남은 이름 4000개/);
});

test('specs-check는 지금 있는 스펙을 모두 읽어 맞춰 보고, 없는 시안은 그 이름을 댄다', async () => {
	const [all, unknown] = await Promise.all([script('scripts/specs-check.mjs', []), script('scripts/specs-check.mjs', ['nowhere'])]);
	assert.equal(all.code, 0, all.stdout + all.stderr);
	assert.match(all.stdout, /^ok \([1-9]\d* file\(s\)\)$/m);
	assert.equal(unknown.code, 1);
	assert.match(unknown.stdout, /nowhere/);
});
