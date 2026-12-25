// A project's studies as the 시안 and 비교 tabs lay them out: a study and its revisions are one family, with the day
// each version was made, what it changed, and the short name the family goes by.
import { pagesUnder, type BoardProject, type Study } from './data.js';
import { namedPages } from './pages.js';
import { conceptGroups } from './studies.js';

export type Version = Study & {
	/** What its round was about. */
	about: string;
	/** An original: what it is. A revision: what it changed. */
	line: string;
	story: string;
	/** Its scenes, top to bottom. */
	flow: string[];
	/** The pages below it, for a study built as a whole site. */
	pages: { path: string; name: string }[];
};

export type Family = {
	key: string;
	/** The label without a version: "E1". */
	label: string;
	title: string;
	/** The round its newest version was made in. */
	round: number;
	/** Oldest first. */
	versions: Version[];
};

const after = (t = '') => t.split(' — ').slice(1).join(' — ').trim();

function build(project: BoardProject): Family[] {
	const concept = new Map(conceptGroups.flatMap((g) => g.items.map((c) => [c.slug, c] as const)));
	// (a group that is not a round's has no line after a dash: "접은 컨셉")
	const about = new Map(conceptGroups.filter((g) => after(g.title)).flatMap((g) => g.items.map((c) => [c.round as number, after(g.title)] as const)));
	const out = new Map<string, Family>();
	for (const s of project.data.studies) {
		const key = s.revises ?? s.slug;
		const c = concept.get(s.slug);
		const version: Version = {
			...s,
			about: about.get(s.round) ?? '',
			line: after(s.nameKo) || after(c?.status),
			story: c?.story ?? '',
			flow: c?.flow ?? [],
			pages: namedPages(project.id, s.slug, pagesUnder(project.kind, project.id, s.slug))
		};
		const f = out.get(key);
		if (f) f.versions.push(version);
		else out.set(key, { key, label: s.label.replace(/ v\d+$/, ''), title: c?.title ?? s.nameKo.split(' — ')[0], round: s.round, versions: [version] });
	}
	// (the project's list has each original followed by its revisions, oldest first: data.ts)
	return inOrder([...out.values()]);
}

/** Newest round first, a family under the round of its newest version; inside a round, the order of the project's list. */
const inOrder = (families: Family[]) =>
	families.map((f) => ({ ...f, round: f.versions.at(-1)!.round })).sort((a, b) => b.round - a.round);

const kept = new Map<string, Family[]>();
export function familiesOf(project: BoardProject): Family[] {
	let f = kept.get(project.id);
	if (!f) kept.set(project.id, (f = build(project)));
	return f;
}

const familyOf = (project: BoardProject, slug: string) => familiesOf(project).find((f) => f.versions.some((v) => v.slug === slug));
/** The name the 시안 tab has a study by, without its label: "점이 하는 일". */
export const titleOf = (project: BoardProject, slug: string): string => familyOf(project, slug)?.title ?? '';
/** That name with what an original is, or what a version changed: "점이 하는 일 — 글 면을 …". */
export function saidOf(project: BoardProject, slug: string): string {
	const f = familyOf(project, slug);
	return [f?.title, f?.versions.find((v) => v.slug === slug)?.line].filter(Boolean).join(' — ');
}
/** A study in one line, under that name: "E1 v3 점이 하는 일". */
export function studyName(project: BoardProject, slug: string): string {
	const f = familyOf(project, slug);
	return f ? `${f.versions.find((v) => v.slug === slug)!.label} ${f.title}` : slug;
}

/** The families with only the versions that `ok` lets stand. */
export function standing(families: Family[], ok: (v: Version) => boolean): Family[] {
	return inOrder(families.map((f) => ({ ...f, versions: f.versions.filter(ok) })).filter((f) => f.versions.length));
}

/** The days a round's versions were made on: "12월 10일", "12월 10–18일", "12월 30일 – 1월 2일" (where there is little room, "12/30–1/2"). */
export function daysOf(versions: Version[], close = false): string {
	const days = versions.map((v) => v.made).filter(Boolean).sort();
	const [a, b] = [days[0], days.at(-1)];
	if (!a || !b || a === b) return dayKo(a ?? '');
	if (a.slice(0, 7) === b.slice(0, 7)) return `${dayKo(a).slice(0, -1)}–${Number(b.slice(8))}일`;
	const day = (d: string) => (close ? `${Number(d.slice(5, 7))}/${Number(d.slice(8))}` : dayKo(d));
	return [a, b].map(day).join(close ? '–' : ' – ');
}

/**
 * Two versions to set side by side, the older on the left: `slug` (else the settled study, else the newest) and the one
 * it was built on, else the last one made before it, else the next one after it, else the settled study, else the first
 * other one. `ok`: may be offered; one asked for by name need not be.
 */
export function pairFor(project: BoardProject, slug: string | undefined, ok: (slug: string) => boolean = () => true): string[] {
	const families = familiesOf(project);
	const settled = project.settled?.slug;
	const may = (s?: string): s is string => !!s && families.some((f) => f.versions.some((v) => v.slug === s)) && ok(s);
	const all = families.flatMap((f) => f.versions);
	const one = all.find((v) => v.slug === slug) ?? all.find((v) => v.slug === settled && ok(v.slug)) ?? standing(families, (v) => ok(v.slug))[0]?.versions.at(-1);
	if (!one) return [];
	const own = families.find((f) => f.versions.includes(one))!.versions;
	const i = own.indexOf(one);
	const before = [one.basis, ...own.slice(0, i).map((v) => v.slug).reverse()].find(may);
	if (before) return [before, one.slug];
	const next = own.slice(i + 1).find((v) => ok(v.slug))?.slug;
	const other = next ?? [settled, ...all.map((v) => v.slug)].find((s) => s !== one.slug && may(s));
	return other ? [one.slug, other] : [one.slug];
}

/** "12월 15일" for a day kept as 2026-12-15. */
export function dayKo(day: string): string {
	const [, m, d] = day.split('-').map(Number);
	return m && d ? `${m}월 ${d}일` : '';
}

/** Korean text set so that no line begins with its middle dot or dash, and dusk (해 질 녘) is not parted. */
export const whole = (t: string) => t.replace(/ ([·—]) /g, '\u00a0$1 ').replace(/해 질 녘/g, '해\u00a0질\u00a0녘');
