import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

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
			adapter: adapter({ pages: 'build', assets: 'build', fallback: undefined, strict: true })
		})
	]
});
