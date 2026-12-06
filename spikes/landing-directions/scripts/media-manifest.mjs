// Media files (static/<dir>/media/**) are not in the repository. This writes the list of the ones
// that exist on this machine to media-manifest.json, as the URL paths pages link to. A build in a
// clean checkout (CI, BUILD_WITHOUT_MEDIA=1) skips a missing file only when it is on this list, so
// a mistyped or forgotten media path still fails there.
//
// CI has no media files, so it cannot tell whether the list is still true: a file deleted here but
// left on the list would let a broken link through. The list is therefore verified wherever the
// files are — `pnpm build` runs the check first and fails when the list and the disk differ in
// either direction (a file not listed, or a listed file that is gone).
//   node scripts/media-manifest.mjs           write the list
//   node scripts/media-manifest.mjs --check   exit 1 when the list differs from the files on disk
//                                             (skipped with BUILD_WITHOUT_MEDIA=1: nothing to compare)
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const staticDir = join(root, 'static');
const out = join(root, 'media-manifest.json');

function walk(dir, url) {
	const found = [];
	for (const name of readdirSync(dir).sort()) {
		if (name.startsWith('.')) continue;
		const path = join(dir, name);
		if (statSync(path).isDirectory()) found.push(...walk(path, `${url}/${name}`));
		else found.push(`${url}/${name}`);
	}
	return found;
}

// The spec page's recordings (static/specs/media, made by scripts/specs-clips.mjs) are left off:
// the page links them only in the browser, so no build follows them, and a machine without them
// shows an empty plate in their place. Listing them would fail every build that has not copied them.
const UNLISTED = new Set(['specs']);

const files = [];
for (const dir of readdirSync(staticDir).sort()) {
	if (UNLISTED.has(dir)) continue;
	const media = join(staticDir, dir, 'media');
	if (existsSync(media) && statSync(media).isDirectory()) files.push(...walk(media, `/${dir}/media`));
}
files.sort();
const text = JSON.stringify(files, null, '\t') + '\n';

if (process.argv.includes('--check') && process.env.BUILD_WITHOUT_MEDIA === '1') {
	console.log(`media-manifest.json not verified here: this checkout has no media (BUILD_WITHOUT_MEDIA=1). It lists ${JSON.parse(readFileSync(out, 'utf8')).length} files.`);
} else if (process.argv.includes('--check')) {
	const saved = existsSync(out) ? readFileSync(out, 'utf8') : '';
	if (saved !== text) {
		const had = new Set(saved ? JSON.parse(saved) : []);
		const has = new Set(files);
		const added = files.filter((f) => !had.has(f));
		const gone = [...had].filter((f) => !has.has(f));
		console.error(`media-manifest.json is out of date: ${added.length} not listed, ${gone.length} listed but missing.`);
		for (const f of [...added.slice(0, 10).map((f) => `+ ${f}`), ...gone.slice(0, 10).map((f) => `- ${f}`)]) console.error(f);
		console.error('Run: pnpm media:manifest');
		process.exit(1);
	}
	console.log(`media-manifest.json matches the ${files.length} media files on disk.`);
} else {
	writeFileSync(out, text);
	console.log(`media-manifest.json: ${files.length} media files.`);
}
