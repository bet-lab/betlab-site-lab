// Checks the hub's one reference list (src/lib/library/): every mark key once per project, every set,
// section and source known, every study and idea page an item names built. `pnpm build` runs it first, so a broken
// list fails the build (and CI) before any page is made.
//   node scripts/library-check.mjs   exit 1 and list what is wrong, else say how many items it holds
//
// The list is TypeScript; node strips the types itself. Its imports name the files as .js (as the
// app's bundler wants), so an import of "x.js" that is not on disk is taken from "x.ts".
import { registerHooks } from 'node:module';

registerHooks({
	resolve(spec, context, next) {
		try {
			return next(spec, context);
		} catch (error) {
			if (spec.endsWith('.js')) {
				try {
					return next(`${spec.slice(0, -3)}.ts`, context);
				} catch {
					// Neither: the first error says what is missing.
				}
			}
			throw error;
		}
	}
});

const { library, problems, markKey } = await import('../src/lib/library/index.js');
const { directions: betlab } = await import('../src/lib/directions.js');
const { directions: dartwork } = await import('../src/lib/dartwork/directions.js');

const { directions: grCnu } = await import('../src/lib/gr-cnu/directions.js');

const studies = { betlab, dartwork, 'gr-cnu': grCnu };
const found = problems();
for (const item of library)
	for (const used of [...(item.tags.usedIn ?? []), ...(item.also ?? []).flatMap((a) => a.usedIn ?? [])]) {
		const [project, slug] = used.split('/');
		// A malformed tag is already among problems(): there is nothing to look up.
		if (slug === undefined) continue;
		// An idea page of the project, named by its mark key (idea-<slug>), or one of its studies.
		if (slug.startsWith('idea-')) {
			if (!library.some((i) => i.kind === 'idea' && i.tags.projects.includes(project) && markKey(i) === slug)) found.push(`${item.kind} ${item.slug}: no idea page ${used}`);
		} else if (!(Object.hasOwn(studies, project) && studies[project].some((d) => d.slug === slug))) found.push(`${item.kind} ${item.slug}: no study ${used}`);
	}

if (found.length > 0) {
	console.error(`The reference list (src/lib/library/) has ${found.length} problem${found.length === 1 ? '' : 's'}:`);
	for (const line of found) console.error(`  ${line}`);
	process.exit(1);
}
const count = (kind) => library.filter((i) => i.kind === kind).length;
console.log(`The reference list is sound: ${count('site')} sites, ${count('effect')} effects, ${count('idea')} idea pages.`);
