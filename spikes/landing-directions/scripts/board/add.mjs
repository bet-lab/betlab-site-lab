// Puts a study on its project's board: all of HUB.md 「시안 올리기」 that needs no judgement, in one command.
//
//   pnpm board:add <project> <slug> --what '<바뀐 점 한 줄>' [<preview address>]                      a version of a study on the board
//   pnpm board:add <project> <slug> --label E4 --title '<이름>' --name '<name>' --what '<한 줄>' [<preview address>]    a new one
//
// Writes, where the study is not there yet:
//   목록      its line in the project's directions list. A version takes its round, label and names from the one before
//            it, and goes under it; `made` is the day its page came into git, or today.
//   스타일    its style family: --style, or for a study with elements of its own that of the study it comes from
//   길이      its scroll length in lengths.ts, measured at the address: for a study with elements of its own, or a version
//            whose page is not as long as that of the one it goes through (or tells its desktop layout by a query of its own)
//   장면      the version whose scenes its page goes through, in compare/scenes.ts, when its own elements do not fill it
//   썸네일    of its elements, and its 녹화 with the pictures made from it (thumbs.mjs, kclip.mjs), taken at the address
//   매체 목록  its own media in static/, and those thumbnails and that recording wherever this machine has them, added to
//            media-manifest.json (no other study's line changes)
// Then says what is left for a person, by the check of HUB.md (board-check.mjs). Called again it does what is still
// missing: after the elements of a new study are written, say, or a recording that a busy computer spoilt. A line that is
// there stays as it is, and an option that would have it otherwise is told.
//
//   --basis <slug>    the study it was built on, when that is not the version before it
//   --later <screens> how far down its page the scenes of that version start, when something new came first (with the
//                     address: their places are shares of the page's length)
//   --round <n>  --made <YYYY-MM-DD>  --style <family> (betlab)  --out <dir> (as thumbs.mjs and kclip.mjs take it)
//   --dry-run         only says what it would write
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { boardProject, existsSync, filesIn, hubRegistry, isDay, isDir, kindOf, launch, load, loadTogether, mediaRoots, newestIn, root, run, staleStills, studyUrl } from './lib.mjs';
import { lengthsOf } from './lengths.mjs';
import { quoted, withRow } from './source.mjs';

const usage = `pnpm board:add <project> <slug> --what '<한 줄>' [<preview address>]
  수정판   --what 바뀐 점 · --basis <바탕이 된 시안> · --later <밀린 화면 수>
  새 시안  --label <E4> --title <이름> --name <영어 이름> --what <무엇인지> · --round <차> · --style <계열, betlab만>
  함께     --made <YYYY-MM-DD> · --out <폴더> · --dry-run`;

const LENGTHS = 'src/lib/board-v6/lengths.ts';
const SCENES = 'src/lib/compare/scenes.ts';
const STYLES = 'src/lib/board/styles.ts';
/** Two lengths closer than this are the same page (a word that breaks elsewhere, a font a little later). */
const SAME = 0.05;
/** A stretch of a page this long with no scene is one the 비교 tab has nothing to say about (board-check.mjs). */
const BARE = 1.5;

const versionOf = (slug) => Number(slug.match(/-v(\d+)$/)?.[1] ?? 1);
const objectOf = (fields) => `{ ${Object.entries(fields).map(([k, v]) => `${k}: ${typeof v === 'number' ? v : quoted(v)}`).join(', ')} }`;
const node = (...args) => spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'inherit', 'inherit'] }).status === 0;

/** The day a study's page came into git, or today for one that is not there yet. */
function firstDay(page) {
	try {
		const days = execFileSync('git', ['log', '--diff-filter=A', '--format=%as', '--', page], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
		const first = days.trim().split('\n').at(-1);
		if (first) return first;
	} catch {
		// (not a git checkout)
	}
	return new Date().toLocaleDateString('sv-SE');
}

/** How far the page at an address scrolls, in screens: { desk, phone }. */
async function lengthAt(url) {
	const browser = await launch();
	try {
		return await lengthsOf(browser, url);
	} finally {
		await browser.close();
	}
}

/** What an address answers: its status, or why there is no answer. */
const answerOf = (url) =>
	fetch(url, { signal: AbortSignal.timeout(30_000) }).then(
		async (res) => {
			await res.body?.cancel();
			return res.status;
		},
		(e) => e.cause?.code ?? e.message
	);

run(async () => {
	let args;
	try {
		const text = { type: 'string' };
		args = parseArgs({
			allowPositionals: true,
			options: { what: text, title: text, name: text, label: text, basis: text, later: text, round: text, made: text, style: text, out: text, 'dry-run': { type: 'boolean' }, help: { type: 'boolean', short: 'h' } }
		});
	} catch (e) {
		throw new Error(`${e.message}\n${usage}`);
	}
	const { values, positionals } = args;
	if (values.help) return console.log(usage);
	const [id, slug, address] = positionals;
	if (!slug || positionals.length > 3 || (address && !/^https?:\/\//.test(address))) throw new Error(usage);
	const dry = !!values['dry-run'];

	const kind = await kindOf(id);
	const page = `src/routes/${kind}/${id}/${slug}/+page.svelte`;
	if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || !existsSync(join(root, page))) throw new Error(`시안의 쪽이 없다: ${page}`);
	const { registry, shared } = await hubRegistry();
	const project = registry.find((k) => k.id === kind).projects.find((p) => p.id === id);
	if ([...project.pages, ...shared].some((p) => p.slug === slug)) throw new Error(`시안이 아니라 허브의 쪽이다: ${page}`);
	const { exceptions } = JSON.parse(readFileSync(join(root, 'scripts/board/check-exceptions.json'), 'utf8'));
	const apart = exceptions.find((x) => x.project === id && x.slug === slug && x.check === 'directions');
	if (apart) throw new Error(`보드에 올리지 않는 쪽이다(scripts/board/check-exceptions.json): ${apart.reason}`);
	const board = await boardProject(id);
	if (!board) throw new Error(`${id}에는 보드가 없다: src/lib/board/projects/${id}.ts`);
	// (the lists of lengths and scenes are one for all projects, by the slug alone)
	for (const { id: other } of registry.flatMap((k) => k.projects))
		if (other !== id && (await boardProject(other))?.data.studyBySlug.has(slug)) throw new Error(`'${slug}'는 ${other}의 시안이 쓰는 이름이다. 길이와 장면을 이름으로 함께 적으니 다른 이름으로 짓는다`);
	/** A project's own file, or betlab's (its lists were there before there were projects). */
	const own = (name, betlab) => (existsSync(join(root, `src/lib/${id}/${name}`)) ? `src/lib/${id}/${name}` : betlab);
	const listFile = own('directions.ts', 'src/lib/directions.ts');
	const [{ directions }, { elements }, { originalOf }, { refLength }, { lengthOf, ownScenes, scenesOfAnother }] = await Promise.all(
		[listFile, own('catalog.ts', 'src/lib/board/catalog.ts'), 'src/lib/board/lineage.ts', LENGTHS, SCENES].map(load)
	);

	/** One line of what was done: a name (a Korean letter is two columns wide), then the rest. */
	const say = (what, text) => console.log(`  ${what}${' '.repeat(10 - what.length - (what.match(/[가-힣]/g)?.length ?? 0))}${text}`);
	/** Puts a line into a list of a file, and says so. */
	const put = (what, file, list, row, after, first) => {
		const path = join(root, file);
		const text = withRow(readFileSync(path, 'utf8'), list, row, after, first);
		if (!dry) writeFileSync(path, text);
		say(what, `${file}\n${' '.repeat(12)}${row}`);
	};
	/** A line that is there stays: tells which of the options given say something else than it does (`agrees`, by option). */
	const stays = (what, file, agrees) => {
		const others = Object.keys(agrees).filter((option) => values[option] !== undefined && !agrees[option]);
		if (others.length) say(what, `${others.map((o) => `--${o}`).join(' ')}: 적혀 있는 것과 다르다. ${file}의 그 줄에서 고친다`);
	};

	// Which study it comes from, and the options, all read before anything is written.
	const listedAs = (s) => directions.find((d) => d.slug === s);
	/** Where its line goes in a list of every project's studies: with its other versions, else with its project's. */
	const beside = [(s) => originalOf(s) === originalOf(slug), listedAs];
	const versionBefore = (s) =>
		directions
			.filter((d) => originalOf(d.slug) === originalOf(s) && versionOf(d.slug) < versionOf(s))
			.sort((a, b) => versionOf(a.slug) - versionOf(b.slug))
			.at(-1);
	const before = versionBefore(slug);
	const listed = listedAs(slug);
	if (values.basis && !listedAs(values.basis)) throw new Error(`바탕이 된 시안 '${values.basis}'가 ${listFile}에 없다`);
	const basis = listed ? listed.basis : values.basis;
	const from = listedAs(basis ?? before?.slug);
	const line = (option) => {
		const text = values[option]?.trim();
		if (text && /[\n\r]/.test(text)) throw new Error(`--${option}는 한 줄로 적는다`);
		return text;
	};
	const what = line('what');
	if (line('title')?.includes(' — ')) throw new Error('--title에는 「 — 」를 넣지 않는다: 목록은 그 앞을 이름으로, 뒤를 바뀐 점으로 읽는다');
	const round = values.round ? Number(values.round) : (before?.round ?? Math.max(...directions.map((d) => d.round)));
	if (!Number.isInteger(round) || round < 1) throw new Error(`--round는 차수다: '${values.round}'`);
	const made = values.made ?? firstDay(page);
	if (!isDay(made)) throw new Error(`--made는 처음 지은 날을 YYYY-MM-DD로 적는다: '${made}'`);
	const later = values.later === undefined ? undefined : Number(values.later);
	if (later !== undefined && !(later > 0 && later < Infinity)) throw new Error(`--later는 밀린 화면 수다: '${values.later}'`);
	if (later && !before) throw new Error('--later는 앞 판이 있는 수정판에만 쓴다');
	const { studyStyle, styles } = board.sorting;
	if (values.style && id !== 'betlab') throw new Error(`--style은 betlab에만 쓴다: ${id}의 계열은 바탕이 된 시안을 따른다`);
	if (values.style && !styles.some((s) => s.id === values.style)) throw new Error(`스타일 계열 '${values.style}'가 없다: ${styles.map((s) => s.id).join(', ')}`);
	/** A study's family: its own line, else (a version with no elements has none) that of the one it comes from. */
	const familyOf = (s) => s && (studyStyle[s] ?? familyOf(listedAs(s)?.basis ?? versionBefore(s)?.slug));
	const url = address && studyUrl(address, kind, id, slug);
	const answer = url && (await answerOf(url));
	if (url && answer !== 200) throw new Error(`${url} → ${answer}: 이 시안을 지은 빌드를 내보내는 주소를 준다`);
	/** The page it goes through (only a version's does: a new study's is its own, whatever it was built on), and the length line that stands for that one. */
	const through = listedAs(scenesOfAnother[slug]?.of ?? (before && from?.slug));
	const lineOf = (s) => refLength[s] ?? (scenesOfAnother[s] && lineOf(scenesOfAnother[s].of));
	let entry;
	if (!listed) {
		const label = line('label') ?? (before && `${before.label.replace(/ v\d+$/, '')} v${versionOf(slug)}`);
		const title = line('title') ?? (from && before && `${from.label} 수정판`);
		const name = line('name') ?? (from && before && `${from.label} revised`);
		const lacking = Object.entries({ what, label, title, name }).filter(([, v]) => !v).map(([k]) => `--${k}`);
		if (lacking.length) throw new Error(`${before ? '바뀐 점을 한 줄로 적는다' : '새 시안의 이름을 적는다'}: ${lacking.join(' ')}\n${usage}`);
		if (directions.some((d) => d.label === label)) throw new Error(`이름표 '${label}'는 이미 있다: --label로 다른 것을`);
		entry = { slug, round, made, ...(basis && basis !== before?.slug ? { basis } : {}), label, name, nameKo: `${title} — ${what}`, ...(before?.primary ? { primary: before.primary } : {}) };
	}
	const measured = url && !refLength[slug] && !ownScenes[slug]?.length ? await lengthAt(url) : undefined;
	const long = ownScenes[slug]?.length ?? (refLength[slug] ?? measured)?.desk;
	if (later && !long) throw new Error('--later는 시안의 주소와 함께 준다: 밀린 장면의 자리는 쪽의 길이를 알아야 정해진다');
	if (later >= long) throw new Error(`--later는 밀린 화면 수다: '${values.later}' (이 쪽은 끝까지 ${long}화면이다)`);

	// 목록
	const origin = [before && `${before.label} 다음`, basis && basis !== before?.slug && `바탕 ${from?.label ?? basis}`].filter(Boolean);
	console.log(`${listed ? '이미 보드에 있다' : dry ? '보드에 올린다(적지 않고 보이기만)' : '보드에 올린다'} — ${[`${id} ${slug}`, ...origin].join(', ')}`);
	if (entry) {
		// Under the version before it; a new study under the last of its round, a new round where the list grows.
		const roundOf = new Map(directions.map((d) => [d.slug, d.round]));
		put('목록', listFile, 'directions', objectOf(entry), before ? (s) => s === before.slug : (s) => roundOf.get(s) === round, directions[0]?.round > directions.at(-1)?.round);
	} else {
		const [title, ...rest] = listed.nameKo.split(' — ');
		stays('목록', listFile, {
			what: what === rest.join(' — '),
			title: line('title') === title,
			name: line('name') === listed.name,
			label: line('label') === listed.label,
			round: round === listed.round,
			made: made === listed.made,
			basis: values.basis === (listed.basis ?? before?.slug)
		});
	}

	// 스타일 (written only in betlab's list: the others follow the study each comes from. A new study is to have elements)
	const parts = elements.filter((e) => e.study === slug);
	if (id === 'betlab' && studyStyle[slug]) stays('스타일', STYLES, { style: values.style === studyStyle[slug] });
	else if (id === 'betlab') {
		const family = values.style ?? (parts.length ? familyOf(from?.slug) : undefined);
		if (family && (parts.length || !before)) put('스타일', STYLES, 'studyStyle', `${quoted(slug)}: ${quoted(family)}`, beside);
		else if (family) say('스타일', '자기 요소가 없는 수정판에는 적지 않는다. 요소를 적은 뒤에 --style을 다시 준다');
	}

	// 길이 (none for a version as long as the page it goes through, unless that one has a query of its own for its desktop layout)
	/** Its scenes are all written apart: it goes through no other's page, and has its length in no other's line. */
	const alone = !!ownScenes[slug] && !scenesOfAnother[slug];
	if (measured) {
		const { desk, phone } = measured;
		const [theirs, was] = [lineOf(through?.slug), lengthOf(through?.slug)];
		if (!parts.length && !alone && theirs && !theirs.desktopWhen && Math.abs(theirs.desk - desk) < SAME && Math.abs(theirs.phone - phone) < SAME) say('길이', `앞 판(${through.label})과 같다 (${desk} · ${phone}화면)`);
		else {
			put('길이', LENGTHS, 'refLength', `${quoted(slug)}: { desk: ${desk}, phone: ${phone}${theirs?.desktopWhen ? `, desktopWhen: ${quoted(theirs.desktopWhen)}` : ''} }`, beside);
			if (!parts.length && !alone && was && !(later ?? scenesOfAnother[slug]?.later) && Math.abs(was - desk) >= 0.3)
				say('', `앞 판(${through.label})은 ${was}화면이다. 앞에 새 장면이 들어왔으면 scenes.ts의 그 줄에 later를, 장면이 바뀌었으면 ownScenes를 적는다`);
		}
	}

	// 장면 (--later says that its page goes through the other's, whatever it has of its own)
	if (scenesOfAnother[slug]) stays('장면', SCENES, { later: later === scenesOfAnother[slug].later });
	else if (alone && later) say('장면', `--later: 장면을 따로 적은 판이라 쓰지 않는다. ${SCENES}의 ownScenes에서 고친다`);
	else if (before && from && board.tabs.compare && !ownScenes[slug]) {
		// (an element without a stretch of the page is no scene of it)
		let bare = !parts.some((e) => e.span) || later !== undefined;
		if (!bare && dry) say('장면', `제 요소가 쪽을 채우지 못하면 ${from.label}의 장면을 잇는다(길이를 적은 뒤에 가린다)`);
		else if (!bare) {
			const [boards, scenes] = await loadTogether('src/lib/board/studies.ts', SCENES);
			boards.useProject(await boardProject(id));
			bare = scenes.gapsOf(slug, BARE).length > 0;
		}
		if (bare) put('장면', SCENES, 'scenesOfAnother', `${quoted(slug)}: { of: ${quoted(from.slug)}${later ? `, later: ${later}` : ''} }`, beside);
	}

	// 썸네일 · 녹화
	const out = resolve(values.out ?? join(root, 'static'));
	const files = (sub) => newestIn(mediaRoots(values.out ? [out] : []), join(kind, id, sub, 'media')) ?? new Map();
	const thumbs = board.tabs.elements ? parts.flatMap((e) => [`${slug}-${e.n}.webp`, `${slug}-${e.n}-phone.webp`]) : [];
	const has = files('board');
	const noThumb = parts.filter((e) => thumbs.some((f) => f.replace(/(-phone)?\.webp$/, '') === `${slug}-${e.n}` && !has.has(f))).map((e) => e.n);
	const clips = files('k');
	const noClip = !clips.has(`${slug}.mp4`) || !clips.has(`${slug}.jpg`);
	const noStill = !noClip && staleStills(clips, slug).length > 0;
	let failed = false;
	if (address && !dry) {
		const to = values.out ? ['--out', out] : [];
		if (noThumb.length) failed = !node('scripts/board/thumbs.mjs', id, slug, address, '--n', noThumb.join(','), ...to) || failed;
		if (noClip) failed = !node('scripts/board/kclip.mjs', id, slug, address, ...to) || failed;
		else if (noStill) failed = !node('scripts/board/stills.mjs', id, slug, ...to) || failed;
	} else if (noThumb.length || noClip) {
		const lack = [...(noThumb.length ? [`썸네일(요소 ${noThumb.join(', ')})`] : []), ...(noClip ? ['녹화'] : [])].join(' · ');
		say('매체', dry && address ? `${lack}를 찍는다` : `${lack}가 없다: 시안을 내보내는 주소를 주면 찍는다`);
	}

	// 매체 목록 (the lines of what another checkout holds stay)
	const manifest = join(root, 'media-manifest.json');
	const lines = new Set(JSON.parse(readFileSync(manifest, 'utf8')));
	const known = lines.size;
	const walk = (dir, at, inside) => {
		for (const f of filesIn(dir)) {
			if (isDir(join(dir, f))) walk(join(dir, f), `${at}/${f}`, inside || f === 'media');
			else if (inside) lines.add(`${at}/${f}`);
		}
	};
	walk(join(root, 'static', kind, id, slug), `/${kind}/${id}/${slug}`, false);
	for (const [sub, names] of [['k', [`${slug}.mp4`, `${slug}.jpg`]], ['board', thumbs]]) {
		const there = files(sub);
		for (const f of names) if (there.has(f)) lines.add(`/${kind}/${id}/${sub}/media/${f}`);
	}
	if (lines.size > known) {
		if (!dry) writeFileSync(manifest, `${JSON.stringify([...lines].sort(), null, '\t')}\n`);
		say('매체 목록', `media-manifest.json에 ${lines.size - known}줄`);
	}
	if (dry) return;

	// 남은 일
	const check = spawnSync(process.execPath, ['scripts/board-check.mjs', '--project', id, ...(values.out ? ['--media', out] : [])], { cwd: root, encoding: 'utf8' });
	// (a mistake in a list a person writes ends the check before it can say what is missing)
	if (!/^결과: /m.test(check.stdout)) throw new Error(`\n무엇이 남았는지 보는 검사가 끝나지 못했다: node scripts/board-check.mjs --project ${id}\n${check.stderr.trim()}`);
	const mine = check.stdout.split('\n').filter((l) => l.startsWith(`  ${id} ${slug} — `) || l.startsWith(`  ${id} ${slug}: `));
	const left = mine.map((l) => l.slice(`  ${id} ${slug}`.length).replace(/^( — |: )/, ''));
	// (named as the record names a study, in code or in a path: some slugs are plain words)
	const recorded = new RegExp(`[\`/]${slug}[\`/]`).test(readFileSync(join(root, 'DIRECTIONS.md'), 'utf8')) || [`notes/${slug}.md`, `notes/${id}/${slug}.md`].some((f) => existsSync(join(root, f)));
	if (!recorded) left.push('회차 기록: 무엇을 왜 지었고 판정이 어땠는지 — DIRECTIONS.md의 그 회차 절이나 notes/');
	if (left.length) console.log(`\n남은 일 (HUB.md 「시안 올리기」, 고친 뒤 같은 명령을 다시 부르면 빠진 것만 한다)\n${left.map((l) => `  - ${l}`).join('\n')}`);
	else console.log('\n남은 일 없음');
	console.log(`\n커밋한 뒤 배포\n  node serve/deploy.mjs --only ${[slug, 'board', 'k'].map((p) => `${kind}/${id}/${p}`).join(' --only ')}`);
	if (failed) throw new Error('\n찍지 못한 것이 있다: 위의 까닭을 보고 같은 명령을 다시 부른다');
});
