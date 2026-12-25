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
import { items as betlabSeen } from './items/betlab-seen.js';
import { items as betlabEffects } from './items/betlab-effects.js';
import { items as betlabIdeas } from './items/betlab-ideas.js';
import { items as dartworkRefero } from './items/dartwork-refero.js';
import { items as dartworkScroll } from './items/dartwork-scroll.js';
import { items as dartworkIdeas } from './items/dartwork-ideas.js';
import { items as dartworkUsed } from './items/dartwork-used.js';
import { items as grCnu } from './items/gr-cnu.js';
import { sets } from './sets.js';
import { sources } from './sources.js';
import { registry } from '#lib/hub/registry.js';
import type { EffectRef, IdeaRef, RefItem, RefKind, RefPlacement, RefSet, SiteRef } from './types.js';

export type * from './types.js';
export { sets, sources };

export const library: RefItem[] = [...betlabSites, ...betlabUsed, ...betlabSeen, ...betlabEffects, ...betlabIdeas, ...dartworkRefero, ...dartworkScroll, ...dartworkUsed, ...dartworkIdeas, ...grCnu];

const prefix: Record<RefKind, string> = { site: 'ref', effect: 'fx', idea: 'idea' };

/** The key of an item's marks on a project's board state: `ref-<slug>` for a site (as since the
 * marks were first saved), `idea-<slug>` for a page of ours, `fx-<slug>` for an effect. */
export const markKey = (item: RefItem) => `${prefix[item.kind]}-${item.slug}`;

type OfKind = { site: SiteRef; effect: EffectRef; idea: IdeaRef };

/** An item as another project's page lists it (`also`): a site of that project's set, with that
 * project's tags, notes and files; its name, address and source are its own. */
const placed = (item: RefItem, p: RefPlacement): SiteRef => ({
	kind: 'site',
	slug: item.slug,
	name: item.name,
	url: item.url,
	source: item.source,
	tags: { projects: [p.project], set: p.set, section: p.section, usedIn: p.usedIn },
	media: p.media ?? item.media,
	notes: p.notes,
	aside: p.aside
});

/** Everything a project's page lists: its own items, and other projects' items it lists too. */
const shownIn = (project: string): RefItem[] => [
	...library.filter((i) => i.tags.projects.includes(project)),
	...library.flatMap((i) => (i.also ?? []).filter((p) => p.project === project).map((p) => placed(i, p)))
];

/** The items of a kind that a project's page lists, in the list's order, except that the items of a
 * set stand together and, inside it, under its headings in the set's order (the page makes a heading
 * of each run of one section). The project's own items come first, so they place the sets; one listed
 * from another project's item joins its set and heading after them. */
export const itemsOf = <K extends RefKind>(project: string, kind: K): OfKind[K][] => {
	const mine = shownIn(project).filter((i): i is OfKind[K] => i.kind === kind);
	const firstOfSet = (set: string) => mine.findIndex((i) => i.tags.set === set);
	const heading = (i: RefItem) => sets.find((s) => s.id === i.tags.set)?.sections?.findIndex((s) => s.id === i.tags.section) ?? 0;
	return mine
		.map((i, n) => ({ i, n, set: firstOfSet(i.tags.set), heading: heading(i) }))
		.sort((a, b) => a.set - b.set || a.heading - b.heading || a.n - b.n)
		.map((x) => x.i);
};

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

/** What is wrong with the list, one line each (none when it is sound): a key twice on a project's
 * page (with the items it lists from elsewhere), an unknown project, set, section or source, a set of
 * another kind, a malformed tag, a placement elsewhere that is not a site set's, names another
 * project's studies, has a blank note, or carries a page of the hub (whose address is relative). */
export function problems(list: RefItem[] = library): string[] {
	const out: string[] = [];
	const seen = new Map<string, Set<string>>();
	const once = (project: string, key: string, name: string) => {
		const keys = seen.get(project) ?? seen.set(project, new Set()).get(project)!;
		if (keys.has(key)) out.push(`${name}: ${key} twice in ${project}`);
		keys.add(key);
	};
	for (const i of list) {
		for (const p of i.tags.projects) once(p, markKey(i), `${i.kind} ${i.slug}`);
		for (const a of i.also ?? []) once(a.project, markKey(placed(i, a)), `${i.kind} ${i.slug} also in ${a.project}`);
	}
	for (const i of list) {
		const name = `${i.kind} ${i.slug}`;
		if (!/^[a-z0-9][a-z0-9-]*$/.test(i.slug)) out.push(`${name}: the slug is not lower-case letters, digits and hyphens`);
		if (i.tags.projects.length === 0) out.push(`${name}: no project`);
		for (const p of i.tags.projects) if (!projects.has(p)) out.push(`${name}: no project ${p} in the hub (src/lib/hub/registry.ts)`);
		for (const a of i.also ?? []) {
			const where = `${name} also in ${a.project}`;
			if (!projects.has(a.project)) out.push(`${where}: no project ${a.project} in the hub (src/lib/hub/registry.ts)`);
			if (i.tags.projects.includes(a.project)) out.push(`${where}: listed there already by its own tags`);
			const set = sets.find((s) => s.id === a.set);
			if (!set) out.push(`${where}: no set ${a.set}`);
			else {
				if (set.kind !== 'site') out.push(`${where}: set ${set.id} holds ${set.kind}; an item from elsewhere goes under a site set`);
				if (a.section && !set.sections?.some((s) => s.id === a.section)) out.push(`${where}: no section ${a.section} in ${set.id}`);
				if (!a.section && set.sections) out.push(`${where}: set ${set.id} has sections, the placement names none`);
			}
			if (!/^https?:\/\//i.test(i.url)) out.push(`${where}: ${i.url} is a page of the hub; only an outside site is listed elsewhere`);
			const notes = Object.entries(a.notes ?? {});
			if (notes.length === 0) out.push(`${where}: no notes`);
			for (const [label, text] of notes) if (!label.trim() || typeof text !== 'string' || !text.trim()) out.push(`${where}: a blank note (${label || 'no label'})`);
			for (const u of a.usedIn ?? []) {
				if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(u)) out.push(`${where}: usedIn ${u} is not <project>/<study>`);
				else if (u.split('/')[0] !== a.project) out.push(`${where}: usedIn ${u} names another project's study; that page shows only ${a.project}'s`);
			}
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
