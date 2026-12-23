import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';
import mediaFiles from './media-manifest.json' with { type: 'json' };
import elsewhere from './src/lib/board/elsewhere.json' with { type: 'json' };

// Media files (photos, videos, recordings) are not in the repository: static/**/media/ is ignored.
// A build in a clean checkout (CI) sets BUILD_WITHOUT_MEDIA=1. It then skips exactly one kind of
// prerender error: a linked file that is missing (404) and that media-manifest.json lists as
// existing on the workspace machine (written by scripts/media-manifest.mjs). A media path that is
// not on the list (mistyped, or added without updating the list), any other status and any other
// broken link still fail the build.
// The list can only be verified where the files are: `pnpm build` checks it against the disk first
// (see the script), so a file deleted here cannot stay on the list unnoticed.
// (An environment variable, not a Vite mode: SvelteKit resolves this file again for its inner
// builds with the default mode. loadEnv also reads matching variables of the process.)
const withoutMedia = loadEnv('production', '.', 'BUILD_').BUILD_WITHOUT_MEDIA === '1';
const knownMedia = new Set<string>(mediaFiles);
// Every build skips one more: a link to a page that another branch put on the preview and that is not in
// this repository yet, by the board's own list of them (src/lib/board/elsewhere.json; `pnpm board:check`
// says when a line there is no longer needed).
const pagesElsewhere = new Set(
	Object.entries(elsewhere.pages).flatMap(([address, below]) => [`/${address}/`, ...below.map((page) => `/${address}/${page}/`)])
);

// Throwaway spike: four landing first-screen directions, built as static pages.
export default defineConfig({
	plugins: [
		// Tailwind only transforms stylesheets that import it: src/lib/board-v4/app.css and
		// src/lib/board-v6/app.css, which only the boards and the hub's index pages load (see those files).
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter({ pages: 'build', assets: 'build', fallback: undefined, strict: true }),
			prerender: {
				handleHttpError: ({ status, path, referenceType, message }) => {
					const file = decodeURI(path.split(/[?#]/)[0]);
					if (status === 404 && referenceType === 'linked') {
						if (withoutMedia && knownMedia.has(file)) {
							console.warn(`not in this checkout, skipped (listed in media-manifest.json): ${file}`);
							return;
						}
						if (pagesElsewhere.has(file.endsWith('/') ? file : `${file}/`)) {
							console.warn(`put on the preview by another branch, skipped (listed in src/lib/board/elsewhere.json): ${file}`);
							return;
						}
					}
					throw new Error(message);
				}
			}
		})
	]
});
