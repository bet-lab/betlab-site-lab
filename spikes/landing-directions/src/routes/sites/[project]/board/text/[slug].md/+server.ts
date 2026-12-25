// Each study of a board in words (…/board/text/<slug>.md): what serve/words.mjs answers with, where an address of the
// board is opened without a browser.
import { error } from '@sveltejs/kit';
import { betlab } from '#lib/board/projects/betlab.js';
import { dartwork } from '#lib/board/projects/dartwork.js';
import { grCnu } from '#lib/board/projects/gr-cnu.js';
import { conceptGroups, project, useProject } from '#lib/board/studies.js';
import { studyMarkdown } from '#lib/board/studyMd.js';
import { compareGroups } from '#lib/compare/registry.js';
import type { EntryGenerator, RequestHandler } from './$types';

export const prerender = true;

const projects = [betlab, dartwork, grCnu];

export const entries: EntryGenerator = () => projects.flatMap((p) => p.data.studies.map((s) => ({ project: p.id, slug: s.slug })));

export const GET: RequestHandler = ({ params }) => {
	const p = projects.find((p) => p.id === params.project);
	if (!p?.data.studyBySlug.has(params.slug)) error(404, 'not found');
	// (the pages made in the same process go on with the project they had)
	const [before, groups] = [project, conceptGroups];
	useProject(p, compareGroups[p.id]);
	try {
		return new Response(studyMarkdown(params.slug), { headers: { 'content-type': 'text/markdown; charset=utf-8' } });
	} finally {
		useProject(before, groups);
	}
};
