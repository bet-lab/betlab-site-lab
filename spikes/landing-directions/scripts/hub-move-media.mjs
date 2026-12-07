// Moves a checkout's media files to where the hub put their folders (src/lib/hub/moved.ts).
//
// Media files are not in git (static/**/media/), so when a checkout made before a move is brought
// up to date, git moves the tracked files of a folder (MEDIA.md …) and leaves its media/ behind at
// the old place. This moves static/<old>/media/ to static/<new>/media/ for every moved folder:
//   node scripts/hub-move-media.mjs          move, then list what was moved
//   node scripts/hub-move-media.mjs --dry    only list what would move
// A file already at the new place is kept as it is and the old one left where it was (listed as
// "both"); nothing is overwritten or deleted. Run `pnpm media:manifest` afterwards if the list of
// media changed.
import { existsSync, mkdirSync, readdirSync, renameSync, rmdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { movedStatic } from '../src/lib/hub/moved.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const staticDir = join(root, 'static');
const dry = process.argv.includes('--dry');

/** Every file under dir, as paths relative to it. */
function files(dir) {
	const out = [];
	for (const name of readdirSync(dir)) {
		const p = join(dir, name);
		if (statSync(p).isDirectory()) out.push(...files(p).map((f) => join(name, f)));
		else out.push(name);
	}
	return out;
}

/** Remove dir and the empty folders under it; folders that still hold something stay. */
function pruneEmpty(dir) {
	if (!existsSync(dir) || !statSync(dir).isDirectory()) return;
	for (const name of readdirSync(dir)) pruneEmpty(join(dir, name));
	if (readdirSync(dir).length === 0) rmdirSync(dir);
}

let moved = 0;
let both = 0;
for (const [from, to] of movedStatic) {
	const src = join(staticDir, from, 'media');
	const dst = join(staticDir, to, 'media');
	if (!existsSync(src)) continue;
	for (const f of files(src)) {
		const a = join(src, f);
		const b = join(dst, f);
		if (existsSync(b)) {
			both++;
			console.log(`both  ${relative(root, a)}  (kept; ${relative(root, b)} is used)`);
			continue;
		}
		moved++;
		if (dry) continue;
		mkdirSync(dirname(b), { recursive: true });
		renameSync(a, b);
	}
	if (!dry) {
		pruneEmpty(src);
		// The old folder itself goes too once nothing is left in it (git moved its tracked files).
		pruneEmpty(join(staticDir, from));
	}
	console.log(`${dry ? 'would move' : 'moved'}  static/${from}/media → static/${to}/media`);
}
console.log(`${moved} file(s) ${dry ? 'to move' : 'moved'}${both ? `, ${both} left at the old place (already at the new one)` : ''}`);
