// The hub's one reference list: every site, effect and idea page any project gathered, in one list
// with one shape (types.ts). Projects, sets and the studies built on an item are its tags, so a
// reference gathered for one project can be listed on another's page by adding a tag, and a page
// shows what it is given by filtering this list (`itemsOf`). The files under items/ are only how
// the list is written down, one gathering each; a new gathering is a file there and a line below.
//
// A mark the owner gave an item (like, dislike, reasons, note) is saved on the board state of the
// project whose page it was given on, under `markKey(item)`: an item's slug may be the same in two
// projects (the same site gathered twice), never twice in one.
import { items as betlabSites } from './items/betlab-sites.js';
import { items as betlabUsed } from './items/betlab-used.js';
import { items as betlabEffects } from './items/betlab-effects.js';
import { items as dartworkRefero } from './items/dartwork-refero.js';
import { items as dartworkScroll } from './items/dartwork-scroll.js';
import { items as dartworkIdeas } from './items/dartwork-ideas.js';
import { items as dartworkUsed } from './items/dartwork-used.js';
import { sets } from './sets.js';
import { sources } from './sources.js';
import { registry } from '#lib/hub/registry.js';
import type { EffectRef, IdeaRef, RefItem, RefKind, RefSet, SiteRef } from './types.js';

export type * from './types.js';
export { sets, sources };

export const library: RefItem[] = [...betlabSites, ...betlabUsed, ...betlabEffects, ...dartworkRefero, ...dartworkScroll, ...dartworkUsed, ...dartworkIdeas];

const prefix: Record<RefKind, string> = { site: 'ref', effect: 'fx', idea: 'idea' };

/** The key of an item's marks on a project's board state: `ref-<slug>` for a site (as since the
 * marks were first saved), `idea-<slug>` for a page of ours, `fx-<slug>` for an effect. */
export const markKey = (item: RefItem) => `${prefix[item.kind]}-${item.slug}`;

type OfKind = { site: SiteRef; effect: EffectRef; idea: IdeaRef };

/** The items of a kind that a project's page lists, in the list's order. */
export const itemsOf = <K extends RefKind>(project: string, kind: K): OfKind[K][] =>
	library.filter((i): i is OfKind[K] => i.kind === kind && i.tags.projects.includes(project));

/** The sets those items are listed under, in the order of sets.ts. */
export const setsOf = (project: string, kind: RefKind): RefSet[] => {
	const mine = itemsOf(project, kind);
	return sets.filter((s) => s.kind === kind && mine.some((i) => i.tags.set === s.id));
};

/** The address of one of an item's files from a page `root` (the relative way from the page to the
 * site root, e.g. '../../../'); a folder on another server is used as it is. */
export const mediaUrl = (root: string, dir: string, file: string) => `${/^https?:\/\//.test(dir) ? '' : root}${dir}/${file}`;

/** The projects of the hub (src/lib/hub/registry.ts): a tag naming another would list the item nowhere. */
const projects = new Set(registry.flatMap((k) => k.projects.map((p) => p.id)));

/** What is wrong with the list, one line each (none when it is sound): a key twice in a project, an
 * unknown project, set, section or source, a set of another kind, a malformed tag. */
export function problems(list: RefItem[] = library): string[] {
	const out: string[] = [];
	const seen = new Set<string>();
	for (const i of list) {
		const name = `${i.kind} ${i.slug}`;
		if (!/^[a-z0-9][a-z0-9-]*$/.test(i.slug)) out.push(`${name}: the slug is not lower-case letters, digits and hyphens`);
		if (i.tags.projects.length === 0) out.push(`${name}: no project`);
		for (const p of i.tags.projects) {
			if (!projects.has(p)) out.push(`${name}: no project ${p} in the hub (src/lib/hub/registry.ts)`);
			const key = `${p} ${markKey(i)}`;
			if (seen.has(key)) out.push(`${name}: ${markKey(i)} twice in ${p}`);
			seen.add(key);
		}
		const set = sets.find((s) => s.id === i.tags.set);
		if (!set) out.push(`${name}: no set ${i.tags.set}`);
		else {
			if (set.kind !== i.kind) out.push(`${name}: set ${set.id} holds ${set.kind}, not ${i.kind}`);
			if (i.tags.section && !set.sections?.some((s) => s.id === i.tags.section)) out.push(`${name}: no section ${i.tags.section} in ${set.id}`);
			if (!i.tags.section && set.sections) out.push(`${name}: set ${set.id} has sections, the item names none`);
		}
		if (!sources.some((s) => s.id === i.source)) out.push(`${name}: no source ${i.source}`);
		for (const u of i.tags.usedIn ?? []) if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(u)) out.push(`${name}: usedIn ${u} is not <project>/<study>`);
	}
	const ids = new Set<string>();
	for (const s of sets) {
		if (ids.has(s.id)) out.push(`set ${s.id} twice`);
		ids.add(s.id);
	}
	const effects = list.filter((i): i is EffectRef => i.kind === 'effect');
	for (const e of effects)
		for (const p of e.tags.projects)
			if (effects.some((x) => x !== e && x.n === e.n && x.tags.projects.includes(p))) out.push(`effect ${e.slug}: number ${e.n} twice in ${p}`);
	return out;
}
