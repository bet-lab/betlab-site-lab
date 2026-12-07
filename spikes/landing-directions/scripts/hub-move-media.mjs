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
//
// The media of pages removed with the move (removedStatic) is only listed; no page uses it, and the
// build's media check fails while it is on disk. `--removed-to <folder>` moves it there, out of the
// repository (<folder>/<old>/media/), keeping what is already there.
import { constants, copyFileSync, existsSync, linkSync, mkdirSync, readdirSync, rmdirSync, statSync, unlinkSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { movedStatic, removedStatic } from '../src/lib/hub/moved.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const staticDir = join(root, 'static');
const dry = process.argv.includes('--dry');
const at = process.argv.indexOf('--removed-to');
const removedTo = at > 0 ? process.argv[at + 1] : undefined;
if (at > 0 && !removedTo) {
	console.error('--removed-to needs a folder');
	process.exit(2);
}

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

/** Move every file of src to the same place under dst; a file already there stays and is counted. */
function moveAll(src, dst) {
	let n = 0;
	let kept = 0;
	for (const f of files(src)) {
		const a = join(src, f);
		const b = join(dst, f);
		if (existsSync(b)) {
			kept++;
			console.log(`both  ${relative(root, a)}  (kept; ${b} exists)`);
			continue;
		}
		if (dry) {
			n++;
			continue;
		}
		mkdirSync(dirname(b), { recursive: true });
		// Never over a file that appeared meanwhile: a hard link (or, across disks, a copy) fails
		// when the name is taken, and the old name goes only once the new one is in place.
		try {
			try {
				linkSync(a, b);
			} catch (e) {
				if (e.code !== 'EXDEV') throw e;
				copyFileSync(a, b, constants.COPYFILE_EXCL);
			}
		} catch (e) {
			if (e.code !== 'EEXIST') throw e;
			kept++;
			console.log(`both  ${relative(root, a)}  (kept; ${b} exists)`);
			continue;
		}
		unlinkSync(a);
		n++;
	}
	return [n, kept];
}

let moved = 0;
let both = 0;
for (const [from, to] of movedStatic) {
	const src = join(staticDir, from, 'media');
	const dst = join(staticDir, to, 'media');
	if (!existsSync(src)) continue;
	const [n, kept] = moveAll(src, dst);
	moved += n;
	both += kept;
	if (!dry) {
		pruneEmpty(src);
		// The old folder itself goes too once nothing is left in it (git moved its tracked files).
		pruneEmpty(join(staticDir, from));
	}
	console.log(`${dry ? 'would move' : 'moved'}  static/${from}/media → static/${to}/media`);
}
console.log(`${moved} file(s) ${dry ? 'to move' : 'moved'}${both ? `, ${both} left at the old place (already at the new one)` : ''}`);

let left = 0;
for (const slug of removedStatic) {
	const src = join(staticDir, slug, 'media');
	if (!existsSync(src)) continue;
	if (!removedTo) {
		left++;
		console.log(`removed page: static/${slug}/media is unused (move it out with --removed-to <folder>)`);
		continue;
	}
	const dst = resolve(removedTo, slug, 'media');
	const [n, kept] = moveAll(src, dst);
	if (!dry) {
		pruneEmpty(src);
		pruneEmpty(join(staticDir, slug));
	}
	console.log(`${dry ? 'would move' : 'moved'}  static/${slug}/media → ${dst} (${n} file(s)${kept ? `, ${kept} kept` : ''})`);
}
if (left) process.exitCode = 1;
