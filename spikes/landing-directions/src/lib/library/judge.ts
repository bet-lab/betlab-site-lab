// The reference list's sites and idea pages in the shape of the judging view every 참고 page uses
// (RefsJudge.svelte): a project's sets of a kind become the view's groups, its items the view's
// sites, with their files addressed from the page.
import type { JudgeGroup, JudgeSite } from '#lib/refs-audience/judge.js';
import { directions as betlabStudies } from '#lib/directions.js';
import { directions as dartworkStudies } from '#lib/dartwork/directions.js';
import { directions as grCnuStudies } from '#lib/gr-cnu/directions.js';
import { itemsOf, library, markKey, mediaUrl, setsOf } from './index.js';

const studies: Record<string, readonly { slug: string; label: string; nameKo: string }[]> = { betlab: betlabStudies, dartwork: dartworkStudies, 'gr-cnu': grCnuStudies };

/** The entries of 쓰인 시안 that name one of the project's own studies or idea pages: a page shows
 * what its project built on the item, not what another project did. */
const own = (usedIn: string[] | undefined, project: string) =>
	(usedIn ?? []).filter((u) => u.startsWith(`${project}/`)).map((u) => u.slice(project.length + 1));

/** 쓰인 시안 in a line: the studies' numbers, then the first one's title (`M1 · M1 v2 — 하나의 형태, 여러 재질`). */
function usedLine(slugs: string[], project: string): string | undefined {
	const known = slugs.map((slug) => studies[project]?.find((d) => d.slug === slug)).filter((d) => d !== undefined);
	if (known.length === 0) return undefined;
	return `${known.map((d) => d.label).join(' · ')} — ${known[0].nameKo.split(' — ')[0]}`;
}

/** 쓰인 구상 in a line: the names of the project's idea pages built on it (`idea-<slug>` entries). */
function ideasLine(slugs: string[], project: string): string | undefined {
	const names = slugs
		.filter((s) => s.startsWith('idea-'))
		.map((s) => library.find((i) => i.kind === 'idea' && i.tags.projects.includes(project) && markKey(i) === s)?.name)
		.filter((n) => n !== undefined);
	return names.length === 0 ? undefined : names.join(' · ');
}

/** A project's sets of a kind, as the view's groups. */
export const judgeGroups = (project: string, kind: 'site' | 'idea'): JudgeGroup[] =>
	setsOf(project, kind).map((s) => ({ id: s.id, name: s.name, about: s.about ?? [], sections: s.sections }));

/** A project's items of a kind, as the view's sites, their files addressed from a page `root` (the
 * relative way from the page to the site root). */
export function judgeSites(project: string, kind: 'site' | 'idea', root: string): JudgeSite[] {
	return itemsOf(project, kind).map((i) => {
		const file = (name: string) => mediaUrl(root, i.media.dir, name);
		const mine = own(i.tags.usedIn, project);
		const used = usedLine(mine, project);
		const ideas = ideasLine(mine, project);
		const page = i.kind === 'idea';
		return {
			id: markKey(i),
			slug: i.slug,
			group: i.tags.set,
			section: i.tags.section,
			name: i.kind === 'site' && i.code ? `${i.code} · ${i.name}` : i.name,
			url: page ? root + i.url : i.url,
			linkText: page ? '페이지 열기' : undefined,
			clip: i.media.clip ? file(i.media.clip) : undefined,
			poster: file(i.media.poster),
			stills: (i.media.stills ?? []).map((s) => ({ src: file(s.file), thumb: s.thumb ? file(s.thumb) : undefined, caption: s.caption })),
			clipCaption: i.media.clipCaption,
			fields: [
				...Object.entries(i.notes),
				...(used ? [['쓰인 시안', used] as [string, string]] : []),
				...(ideas ? [['쓰인 구상', ideas] as [string, string]] : [])
			],
			fonts: i.kind === 'site' ? i.fonts : undefined,
			palette: i.kind === 'site' ? i.palette : undefined,
			aside: i.kind === 'site' ? i.aside : undefined
		};
	});
}
