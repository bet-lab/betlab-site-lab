// What `pnpm board:check --deployed` lists. The preview holds pages put up from many checkouts, and a
// board only the studies its own checkout registered, so a page can stand there that no board leads to:
//   - pages right under a project (/<kind>/<project>/<slug>/) in the preview's build that have neither
//     a card on the project's board nor an exception (check-exceptions.json), with when and from which
//     branch each was last put up (deploys.jsonl) and how many pages stand under it. The hub's own
//     pages and addresses that moved are not studies and are left out.
//   - names in the project's saved board that its lists no longer have (a study, element or reference
//     renamed or removed). A discarded one would hide a new one of the same name, see HUB.md, 「버린 것」.
// Both are compared with this checkout's lists. It only reads, a board as its page does (GET).
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { boardProject, existsSync, filesIn, isDir, load, previewDir, savedBoard } from './lib.mjs';

/** The deploys on record, oldest first; a line that cannot be read is passed over. */
function deploys(home) {
	let text;
	try {
		text = readFileSync(join(home, 'deploys.jsonl'), 'utf8');
	} catch {
		return [];
	}
	return text.split('\n').flatMap((line) => {
		try {
			const r = JSON.parse(line);
			return r?.finished ? [r] : [];
		} catch {
			return [];
		}
	});
}

/** Pages in a folder of the build: how many stand below its own, and when the newest of all was put there. */
function pagesIn(dir, top = true) {
	let below = 0;
	let newest = 0;
	for (const name of filesIn(dir)) {
		const at = join(dir, name);
		if (name === 'index.html') {
			if (!top) below++;
			newest = Math.max(newest, statSync(at).ctimeMs);
		} else if (isDir(at)) {
			const inner = pagesIn(at, false);
			below += inner.below;
			newest = Math.max(newest, inner.newest);
		}
	}
	return { below, newest };
}

/**
 * The deploy that last put a page up: the one that was copying it (all pages, or --only this one or a
 * folder above it) when its newest file came there. A file touched some other way since matches none;
 * then the last deploy that names the page. One that names a folder above it says nothing of the page
 * by itself: that checkout may not have had it.
 */
function lastDeploy(records, page, newest) {
	const at = (t) => new Date(t).getTime();
	const names = (r) => r.only?.some((o) => o === page || o.startsWith(`${page}/`));
	const covers = (r) => !r.only?.length || names(r) || r.only.some((o) => page.startsWith(`${o}/`));
	return records.findLast((r) => at(r.scanned ?? r.time) <= newest && newest <= at(r.finished) && covers(r)) ?? records.findLast(names);
}

const minute = (t) => new Date(t).toLocaleString('sv-SE').slice(0, 16);

/** `projects`: [{ kind, entry }] of the hub's list. `oneLine`: only how many pages there are, for the deploy. */
export async function reportDeployed({ projects, shared, exceptions, server, oneLine }) {
	const home = previewDir();
	const build = join(home, 'build');
	if (!isDir(build)) {
		if (!oneLine) console.log(`미리보기 빌드가 없어 볼 것이 없다: ${build}`);
		return;
	}
	const { moveOf } = await load('src/lib/hub/moved.ts');
	const { bucketKo } = await load('src/lib/board/types.ts');
	const { itemsOf, markKey } = await load('src/lib/library/index.ts');
	const records = oneLine ? [] : deploys(home);
	const lines = [];
	let pages = 0;
	let names = 0;
	let unread = 0;
	for (const { kind, entry } of projects) {
		const id = entry.id;
		const data = (await boardProject(id))?.data;
		const cards = new Set(data?.studies.map((s) => s.slug));
		const hubPages = new Set([...entry.pages, ...shared].map((g) => g.slug));
		const excused = new Set(exceptions.filter((x) => x.project === id && x.check === 'directions').map((x) => x.slug));
		const missing = filesIn(join(build, kind, id))
			.filter((slug) => existsSync(join(build, kind, id, slug, 'index.html')))
			.filter((slug) => !cards.has(slug) && !excused.has(slug) && !hubPages.has(slug) && !moveOf(`${kind}/${id}/${slug}`));
		pages += missing.length;
		if (oneLine) continue;

		lines.push('', `${id} (${kind}) — 보드에 없는 쪽 ${missing.length}개`);
		for (const slug of missing.sort()) {
			const { below, newest } = pagesIn(join(build, kind, id, slug));
			const last = lastDeploy(records, `${kind}/${id}/${slug}`, newest);
			const when = last ? `${minute(last.finished)} ${last.by?.branch || '(가지 기록 없음)'}` : `${minute(newest)} (배포 기록 없음)`;
			lines.push(`  ${slug} — ${when}${below ? ` · 속 쪽 ${below}개` : ''}`);
		}

		let items;
		try {
			items = (await savedBoard(server, kind, id)).items;
		} catch (e) {
			unread++;
			lines.push(`  남은 이름은 확인 못 함 — ${e.message}`);
			continue;
		}
		// The references page keeps its marks here too, under names of its own.
		const refs = ['site', 'effect', 'idea'].flatMap((what) => itemsOf(id, what).map(markKey));
		const known = new Set([...cards, ...(data?.elementById.keys() ?? []), ...refs]);
		// An entry whose mark was cleared holds only times.
		const marked = (it) => it.bucket || it.like || it.note?.trim() || it.reasons?.length;
		const left = Object.entries(items).filter(([name, it]) => !known.has(name) && marked(it));
		names += left.length;
		if (left.length) {
			lines.push(`  저장된 상태에만 남은 이름 ${left.length}개`);
			const said = (it) => bucketKo[it.bucket] ?? '메모·좋아요';
			for (const what of new Set(left.map(([, it]) => said(it))))
				lines.push(`    ${what}: ${left.filter(([, it]) => said(it) === what).map(([name]) => name).sort().join(' ')}`);
		}
	}
	if (oneLine) {
		if (pages) console.log(`보드에 없는 쪽 ${pages}개 — \`pnpm board:check --deployed\``);
		return;
	}
	console.log(`board-check --deployed — 미리보기에는 있는데 보드에 없는 것\n\n미리보기 빌드: ${build}\n목록: 이 체크아웃 · 저장된 상태: ${server}`);
	console.log(lines.join('\n'));
	console.log(
		`\n결과: 보드에 없는 쪽 ${pages}개 · 남은 이름 ${names}개${unread ? `(읽지 못한 보드 ${unread}곳은 빼고)` : ''} — 시안이면 HUB.md 「시안 올리기」대로 올리고, 아니면 까닭과 함께 scripts/board/check-exceptions.json에 적는다. 남은 이름은 HUB.md 「버린 것」`
	);
}
