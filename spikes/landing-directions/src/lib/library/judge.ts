// The reference list's sites and idea pages in the shape of the judging view every 참고 page uses
// (RefsJudge.svelte): a project's sets of a kind become the view's groups, its items the view's
// sites, with their files addressed from the page.
import type { JudgeGroup, JudgeSite } from '#lib/refs-audience/judge.js';
import { directions as betlabStudies } from '#lib/directions.js';
import { directions as dartworkStudies } from '#lib/dartwork/directions.js';
import { itemsOf, markKey, mediaUrl, setsOf } from './index.js';

const studies: Record<string, readonly { slug: string; label: string; nameKo: string }[]> ={ betlab: betlabStudies, dartwork: dartworkStudies };

/** 쓰인 시안 in a line: the studies' numbers, then the first one's title (`M1 · M1 v2 — 하나의 형태, 여러 재질`). */
function usedLine(usedIn: string[] | undefined): string | undefined {
	const found = (usedIn ?? []).map((u) => {
		const [project, slug] = u.split('/');
		return studies[project]?.find((d) => d.slug === slug);
	});
	const known = found.filter((d) => d !== undefined);
	if (known.length === 0) return undefined;
	return `${known.map((d) => d.label).join(' · ')} — ${known[0].nameKo.split(' — ')[0]}`;
}

/** A project's sets of a kind, as the view's groups. */
export const judgeGroups = (project: string, kind: 'site' | 'idea'): JudgeGroup[] =>
	setsOf(project, kind).map((s) => ({ id: s.id, name: s.name, about: s.about ?? [], sections: s.sections }));

/** A project's items of a kind, as the view's sites, their files addressed from a page `root` (the
 * relative way from the page to the site root). */
export function judgeSites(project: string, kind: 'site' | 'idea', root: string): JudgeSite[] {
	return itemsOf(project, kind).map((i) => {
		const file = (name: string) => mediaUrl(root, i.media.dir, name);
		const used = usedLine(i.tags.usedIn);
		const page = i.kind === 'idea';
		return {
			id: markKey(i),
			slug: i.slug,
			group: i.tags.set,
			section: i.tags.section,
			name: i.name,
			url: page ? root + i.url : i.url,
			linkText: page ? '페이지 열기' : undefined,
			clip: i.media.clip ? file(i.media.clip) : undefined,
			poster: file(i.media.poster),
			stills: (i.media.stills ?? []).map((s) => ({ src: file(s.file), thumb: s.thumb ? file(s.thumb) : undefined, caption: s.caption })),
			clipCaption: i.media.clipCaption,
			fields: [...Object.entries(i.notes), ...(used ? [['쓰인 시안', used] as [string, string]] : [])],
			fonts: i.kind === 'site' ? i.fonts : undefined,
			palette: i.kind === 'site' ? i.palette : undefined,
			aside: i.kind === 'site' ? i.aside : undefined
		};
	});
}
