// Media files (static/**/media/**, e.g. static/sites/<project>/<dir>/media/) are not in the repository. This writes the list of the ones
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

// The spec tab's recordings (static/<kind>/<project>/specs/media, made by scripts/specs-clips.mjs)
// are left off: the page links them only in the browser, so no build follows them, and a machine
// without them shows an empty plate in their place. Listing them would fail every build that has
// not copied them. The recordings and stills of the reference sites by reader
// (static/<kind>/<project>/refs-audience/media) and the scroll frames of dartwork's reference sites
// (static/sites/dartwork/refs/media, and gr-cnu's) are left off for the same reason. betlab's refs/media (the
// effects' recordings, which the build follows) stays listed.
const UNLISTED = /^\/[a-z0-9-]+\/[a-z0-9-]+\/(specs|refs-audience)$|^\/sites\/(dartwork|gr-cnu)\/refs$/;

// The pictures made from a study's recording (scripts/board/stills.mjs) are left off too: the recording and its
// poster stand for them on the list, and the board asks for them only in the browser.
const DERIVED = /\/k\/media\/[^/]+\.(thumb|strip|strip-wide)\.jpg$/;

// So are the idea pages of a 참고 page's 구상 tab, whole pages with their scripts and pictures
// (static/<kind>/<project>/media/ideas-…, effects-board), and their recordings (refs/media/ideas): the tab links them only in
// the browser too.
const IDEAS = /^\/[a-z0-9-]+\/[a-z0-9-]+\/(media\/(ideas-|effects-board\/)|refs\/media\/ideas\/)/;

// Every folder named `media` under static/, at any depth (static/sites/<project>/<dir>/media, …).
// A media folder's own subfolders belong to it and are not searched for further media folders.
function mediaDirs(dir, url) {
	const found = [];
	for (const name of readdirSync(dir).sort()) {
		if (name.startsWith('.')) continue;
		const path = join(dir, name);
		if (!statSync(path).isDirectory()) continue;
		if (name === 'media') {
			if (!UNLISTED.test(url)) found.push([path, `${url}/media`]);
		} else found.push(...mediaDirs(path, `${url}/${name}`));
	}
	return found;
}

const files = [];
for (const [dir, url] of mediaDirs(staticDir, '')) if (existsSync(dir)) files.push(...walk(dir, url).filter((f) => !DERIVED.test(f) && !IDEAS.test(f)));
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
