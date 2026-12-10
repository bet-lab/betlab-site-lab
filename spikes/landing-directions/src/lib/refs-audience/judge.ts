// What the reference-judging view (RefsJudge.svelte) shows, for any project: the 사이트 and 구상 tabs
// of a project's 참고 page. The page gives its groups and its sites in this shape, made from the hub's
// one reference list (src/lib/library/judge.ts). The view saves the owner's like, dislike, reasons
// and note on the project's board state under each site's `id`.

export type JudgeSection = {
	id: string;
	name: string;
	/** One line on what the sites of this section share (shown beside a site of it). */
	note?: string;
};

export type JudgeGroup = {
	id: string;
	name: string;
	/** What to look for in this group: a short label and a line each, above its list. */
	about: [string, string][];
	/** Headings of the group's list, in order; a site names its own (`JudgeSite.section`). */
	sections?: JudgeSection[];
};

export type JudgeStill = {
	src: string;
	/** A smaller copy for the strip under the stage (the picture itself when there is none). */
	thumb?: string;
	/** What the still shows, when that needs saying. */
	caption?: string;
};

export type JudgeSite = {
	/** Key of the saved like, dislike and note (an item id of the board API): `ref-<slug>` for a
	 * site, `idea-<slug>` for a page of ours. */
	id: string;
	slug: string;
	group: string;
	/** A section of its group (`JudgeGroup.sections`). */
	section?: string;
	name: string;
	url: string;
	/** The link's words, when they are not the site's host (a page of ours). */
	linkText?: string;
	/** The scroll recording; a site without one opens on its first still. */
	clip?: string;
	/** The picture of the site in the list (and the recording's poster). */
	poster: string;
	stills: JudgeStill[];
	/** The line under the stage while the recording plays, for a site whose stills are captioned. */
	clipCaption?: string;
	/** What it is like, as label and text, in order. */
	fields: [string, string][];
	/** The site's type faces, said in a line under the fields. */
	fonts?: string[];
	/** The site's colours, shown as swatches with the type faces. */
	palette?: string[];
	/** A line under the fields. */
	aside?: string;
};
