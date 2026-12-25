// @ts-nocheck (vite.config.ts reads this file, and the project has no types for Node)
// The addresses of the pages another branch put on the preview (src/lib/board/elsewhere.json), of the studies whose
// route is not in this repository yet: a link to one is not a broken link of this build.
import { existsSync, readFileSync } from 'node:fs';

const at = (path) => new URL(`../../${path}`, import.meta.url);
const { pages } = JSON.parse(readFileSync(at('src/lib/board/elsewhere.json'), 'utf8'));

export const pagesElsewhere = new Set(
	Object.entries(pages)
		.filter(([address]) => !existsSync(at(`src/routes/${address}/+page.svelte`)))
		.flatMap(([address, below]) => [`/${address}/`, ...below.map((page) => `/${address}/${page}/`)])
);
