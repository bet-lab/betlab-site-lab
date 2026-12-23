// Which study a study comes from, by the project's list: a revision ("-v2") from the study it revises, and one
// built on another study (`basis`) from that one.
import type { Direction } from './data.js';

/** The study a revision revises: its slug without the version. */
export const originalOf = (slug: string) => slug.replace(/-v\d+$/, '');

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
