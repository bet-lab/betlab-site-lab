// The shape of the hub's one reference list (index.ts). Every reference the projects gathered is
// one item here, whichever project it was gathered for: where it is (`url`), where its recording and
// stills are (`media`), where it came from (`source`), and tags that say which projects' 참고 page
// list it, under which set (묶음), and which studies were built on it. A page shows the items it is
// given by filtering this list; it keeps no list of its own.

/** What an item is, which decides the tab of a 참고 page it goes to. */
export type RefKind =
	/** Another site, recorded or captured to judge its whole look or flow (the 사이트 tab). */
	| 'site'
	/** What another site does while it scrolls, recorded to choose the kind of effect (the 효과 tab). */
	| 'effect'
	/** A page of our own made to try an idea for a landing (the 구상 tab). */
	| 'idea';

export type RefTags = {
	/** The projects whose 참고 page lists it (ids of src/lib/hub/registry.ts). */
	projects: string[];
	/** 묶음: the set it is listed under on those pages (sets.ts), and its heading inside the set. */
	set: string;
	section?: string;
	/** 쓰인 시안: studies built on it, as `<project>/<study slug>`, and idea pages of ours built on it,
	 * as `<project>/idea-<slug>` (the page's mark key). A page lists its own project's only. */
	usedIn?: string[];
};

export type RefStill = {
	/** File name in the item's media folder. */
	file: string;
	/** A smaller copy for the strip under the stage. */
	thumb?: string;
	/** What it shows, when that needs saying. */
	caption?: string;
};

export type RefMedia = {
	/** The folder of its files: a path from the site root (no leading slash), kept out of git under
	 * static/, or the full address of another server's folder (Refero's). */
	dir: string;
	/** The scroll recording, when there is one. */
	clip?: string;
	/** The picture of it in a list, and the recording's poster. */
	poster: string;
	stills?: RefStill[];
	/** The line under the stage while the recording plays, for an item whose stills are captioned. */
	clipCaption?: string;
};

/** The same reference listed on another project's 참고 page too, under a site set of that project:
 * where it goes there, what that project saw in it and built on it, and its recording at that page's
 * stage size. On that page it is a site, whatever it is on its own, so its mark key there is
 * `ref-<slug>`; its key on its own project's page does not change. */
export type RefPlacement = {
	/** The other project (an id of src/lib/hub/registry.ts). */
	project: string;
	/** A site set (sets.ts) and its heading, as RefTags. */
	set: string;
	section?: string;
	/** 쓰인 시안 on that page, as RefTags (`<project>/<study>` or `<project>/idea-<slug>`). */
	usedIn?: string[];
	/** What that project saw in it, label → text, as a site's notes. */
	notes: Record<string, string>;
	aside?: string;
	/** Its files on that page, when they are not the item's own (another stage size). */
	media?: RefMedia;
};

type Common = {
	/** Its name in its set: unique among the items of a kind within a project, and the key of the
	 * marks on that project's board state (markKey in index.ts — `ref-<slug>` for a site). */
	slug: string;
	name: string;
	/** Where it is: a site's own address; for a page of ours, its path from the site root. */
	url: string;
	/** 출처: the gathering it came from (sources.ts). */
	source: string;
	tags: RefTags;
	media: RefMedia;
	/** Other projects whose 참고 page lists it too, each with what it is to that project. */
	also?: RefPlacement[];
};

export type SiteRef = Common & {
	kind: 'site';
	/** What it is like, label → text, in this order. */
	notes: Record<string, string>;
	/** Its type faces and colours. */
	fonts?: string[];
	palette?: string[];
	/** A line under the notes. */
	aside?: string;
	/** Its number on its project's page, shown before its name (`H3`): what the owner answers with. */
	code?: string;
	/** A site picked from Refero's styles: the number it had on the first list where the owner
	 * answered with these (dartwork's), the style's id, and how many stills Refero keeps of it. */
	refero?: { n?: number; id: string; keyframes: number };
	/** Scores from the notes it was written from, 1–5 (not shown). */
	scores?: Record<string, number>;
};

export type EffectRef = Common & {
	kind: 'effect';
	/** Its number on the 효과 tab (`#e<n>` points at it; concept candidates name effects by it). */
	n: number;
	/** The effect, in a line. */
	title: string;
	/** What the site does. */
	what: string;
	/** Where the same kind of effect could serve the project. */
	use: string;
};

export type IdeaRef = Common & {
	kind: 'idea';
	notes: Record<string, string>;
};

export type RefItem = SiteRef | EffectRef | IdeaRef;

export type RefSection = {
	id: string;
	name: string;
	/** One line on what its items share (shown beside an item of it). */
	note?: string;
};

/** 묶음: a set of items shown together on a 참고 page (a group of its tab, under this name). */
export type RefSet = {
	id: string;
	kind: RefKind;
	name: string;
	/** What to look for in it: a short label and a line each, above its list. */
	about?: [string, string][];
	/** Headings of its list, in order; an item names its own (`tags.section`). */
	sections?: RefSection[];
};

/** 출처: one gathering of references (a session's collection). */
export type RefSource = {
	id: string;
	/** When it was gathered (the first day, YYYY-MM-DD). */
	date: string;
	/** The working session that gathered it, by its title. */
	session: string;
	/** What was gathered, and for what. */
	what: string;
};
