import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

// Media files (photos, videos, recordings) are not in the repository: static/*/media/ is ignored.
// A build in a clean checkout (CI) sets BUILD_WITHOUT_MEDIA=1, so links to those files do not fail
// prerendering; every other broken link still fails the build. The normal build keeps the strict
// default, so a mistyped media path is still caught where the files exist.
// (An environment variable, not a Vite mode: SvelteKit resolves this file again for its inner
// builds with the default mode. loadEnv also reads matching variables of the process.)
const withoutMedia = loadEnv('production', '.', 'BUILD_').BUILD_WITHOUT_MEDIA === '1';

// Throwaway spike: four landing first-screen directions, built as static pages.
export default defineConfig({
	plugins: [
		// Tailwind only transforms stylesheets that import it: src/lib/board-v4/app.css, which only
		// the /board-v4/ route loads (see that file).
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter({ pages: 'build', assets: 'build', fallback: undefined, strict: true }),
			prerender: withoutMedia
				? {
						handleHttpError: ({ path, message }) => {
							if (/\/media\//.test(path)) return;
							throw new Error(message);
						}
					}
				: undefined
		})
	]
});
