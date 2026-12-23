// Which study a study comes from, by the project's list: a revision ("-v2") from the study it revises, and one
// built on another study (`basis`) from that one.
import type { Direction } from './data.js';

/** The study a revision revises: its slug without the version. */
export const originalOf = (slug: string) => slug.replace(/-v\d+$/, '');
/** Which version it is: 1 for an original. */
export const versionOf = (slug: string) => Number(slug.match(/-v(\d+)$/)?.[1] ?? 1);

/** The version before it, of those in a list. */
export const versionBefore = <T extends { slug: string }>(studies: readonly T[], slug: string): T | undefined =>
	studies
		.filter((d) => originalOf(d.slug) === originalOf(slug) && versionOf(d.slug) < versionOf(slug))
		.sort((a, b) => versionOf(a.slug) - versionOf(b.slug))
		.at(-1);

/** The study it was made from: the one it was built on, else the version before it. */
export function madeFrom<T extends { slug: string; basis?: string }>(studies: readonly T[], slug: string): T | undefined {
	const basis = studies.find((d) => d.slug === slug)?.basis;
	return basis ? studies.find((d) => d.slug === basis) : versionBefore(studies, slug);
}

/** The first study each one goes back to: the name of its style family, where every original has a language of its own. */
export function firstOf(directions: readonly Direction[]): Record<string, string> {
	const bases = new Map(directions.map((d) => [d.slug, d.basis]));
	const first = (slug: string): string => {
		const original = originalOf(slug);
		const basis = bases.get(slug) ?? bases.get(original);
		return basis && originalOf(basis) !== original ? first(basis) : original;
	};
	return Object.fromEntries(directions.map((d) => [d.slug, first(d.slug)]));
}
