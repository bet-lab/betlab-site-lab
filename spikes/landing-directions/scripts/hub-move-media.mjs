// Moves a checkout's media files to where the hub put their folders (src/lib/hub/moved.ts).
//
// Media files are not in git (static/**/media/), so when a checkout made before a move is brought
// up to date, git moves the tracked files of a folder (MEDIA.md …) and leaves its media/ behind at
// the old place. This moves static/<old>/media/ to static/<new>/media/ for every moved folder:
//   node scripts/hub-move-media.mjs          move, then list what was moved
//   node scripts/hub-move-media.mjs --dry    only list what would move
// A file already at the new place with other content is kept as it is, the old one left where it was
// (listed as "both", and the run fails); nothing is overwritten. A file already there with the same
// content (a run cut short) only loses its old copy. Run `pnpm media:manifest` afterwards if the list
// of media changed.
//
// The media of pages removed with the move (removedStatic) is only listed; no page uses it, and the
// build's media check fails while it is on disk. `--removed-to <folder>` moves it there
// (<folder>/<old>/media/); the folder must be outside the repository.
import { spawnSync } from 'node:child_process';
import {
	constants, copyFileSync, existsSync, linkSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync,
	rmdirSync, statSync, unlinkSync
} from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { movedStatic, removedStatic } from '../src/lib/hub/moved.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const staticDir = join(root, 'static');
const dry = process.argv.includes('--dry');
const at = process.argv.indexOf('--removed-to');
const removedTo = at > 0 ? process.argv[at + 1] : undefined;
if (at > 0 && (!removedTo || removedTo.startsWith('--'))) {
	console.error('--removed-to needs a folder');
	process.exit(2);
}
if (removedTo) {
	// The folder, or its nearest existing parent, with links resolved, must be outside the work tree.
	let probe = resolve(removedTo);
	while (!existsSync(probe)) probe = dirname(probe);
	const real = join(realpathSync(probe), relative(probe, resolve(removedTo)));
	const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: root, encoding: 'utf8' }).stdout.trim();
	const repo = realpathSync(top || root);
	if (real === repo || real.startsWith(repo + sep)) {
		console.error(`--removed-to must be outside the repository (${repo})`);
		process.exit(2);
	}
}

/** Every file under dir, as paths relative to it. Links are not followed (they are listed and left). */
function files(dir) {
	const out = [];
	for (const name of readdirSync(dir)) {
		const p = join(dir, name);
		const st = lstatSync(p);
		if (st.isSymbolicLink()) console.log(`link  ${relative(root, p)}  (left as it is)`);
		else if (st.isDirectory()) out.push(...files(p).map((f) => join(name, f)));
		else out.push(name);
	}
	return out;
}

/** Remove dir and the empty folders under it; folders that still hold something stay. */
function pruneEmpty(dir) {
	if (!existsSync(dir) || !lstatSync(dir).isDirectory()) return;
	for (const name of readdirSync(dir)) pruneEmpty(join(dir, name));
	if (readdirSync(dir).length === 0) rmdirSync(dir);
}

/** Whether two paths hold the same file (one file under two names) or the same bytes. */
function same(a, b) {
	const x = statSync(a);
	const y = statSync(b);
	if (x.dev === y.dev && x.ino === y.ino) return true;
	return x.size === y.size && readFileSync(a).equals(readFileSync(b));
}

let conflicts = 0;

/**
 * Move every file of src to the same place under dst, never over a file that is there: a hard link
 * fails when the name is taken; where links cannot be made (another disk), the file is copied to a
 * temporary name beside the new place first and linked from there. The old name goes only once the
 * new one is in place.
 */
function moveAll(src, dst) {
	let n = 0;
	let kept = 0;
	/** The new name is taken: the old file goes if it is the same file, else both stay. */
	const taken = (a, b) => {
		if (same(a, b)) {
			if (!dry) unlinkSync(a);
			n++;
			return;
		}
		kept++;
		conflicts++;
		console.log(`both  ${relative(root, a)}  (kept; ${b} exists with other content)`);
	};
	for (const f of files(src)) {
		const a = join(src, f);
		const b = join(dst, f);
		if (existsSync(b)) {
			taken(a, b); // a run cut short leaves the same file at both names
			continue;
		}
		if (dry) {
			n++;
			continue;
		}
		mkdirSync(dirname(b), { recursive: true });
		try {
			linkSync(a, b);
		} catch (e) {
			if (e.code === 'EEXIST') {
				taken(a, b);
				continue;
			}
			// No link possible here (another disk): copy beside the new place, then link that copy in.
			const tmp = join(dirname(b), `.hub-move-${process.pid}-${f.split(sep).pop()}`);
			copyFileSync(a, tmp, constants.COPYFILE_EXCL);
			try {
				linkSync(tmp, b);
			} catch (e2) {
				if (e2.code !== 'EEXIST') throw e2;
				taken(a, b);
				continue;
			} finally {
				unlinkSync(tmp);
			}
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
console.log(`${moved} file(s) ${dry ? 'to move' : 'moved'}${both ? `, ${both} left at the old place (the new place holds other content)` : ''}`);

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
if (left || conflicts) process.exitCode = 1;
