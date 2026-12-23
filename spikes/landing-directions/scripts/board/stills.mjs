// The pictures the 시안 and 비교 tabs show of a study's recording, made from it so that looking through a
// page plays no video:
//   <slug>.thumb.jpg       the poster, 480 wide: a cell of the grid
//   <slug>.strip.jpg       twelve moments of the recording in one row, 240×135 each: the page at a glance
//   <slug>.strip-wide.jpg  the same twelve, 480×270 each: the panel, and the versions side by side
//
//   node scripts/board/stills.mjs <project> [<slug>[,<slug>…]] [--media <dir>]… [--out <dir>]
//
// Makes those that are missing or older than the recording (scripts/board/kclip.mjs makes them with the
// recording; this is for one made or copied some other way). Recordings and pictures are looked for where
// scripts/board-check.mjs looks (--media, this checkout's static/, the preview), and the pictures written to
// <out>/<kind>/<project>/k/media/; <out> stands for static/ and is this checkout's by default. Named studies
// are made again whatever their age. Needs ffmpeg and ffprobe.
import { execFile } from 'node:child_process';
import { mkdirSync, renameSync, rmSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, promisify } from 'node:util';
import { boardProject, existsSync, kindOf, load, mediaRoots, newestIn, root, run, staleStills } from './lib.mjs';

const call = promisify(execFile);

/** Makes the pictures of one recording (its poster, <slug>.jpg, beside it) in the folder `to`. Gives its length in seconds. */
export async function makeStills(clip, to) {
	const { FRAMES } = await load('src/lib/board-v6/strip.ts');
	const slug = basename(clip, '.mp4');
	const { stdout } = await call('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', clip]);
	const seconds = Number(stdout);
	if (!(seconds > 0)) throw new Error(`${clip}: no length (is it a whole recording?)`);
	mkdirSync(to, { recursive: true });
	/** One picture, put in its place only when it is whole. */
	const make = async (name, quality, input, filter) => {
		const tmp = join(to, `.${slug}${name}`);
		try {
			await call('ffmpeg', ['-y', '-loglevel', 'error', ...input, '-vf', filter, '-frames:v', '1', '-q:v', String(quality), tmp]);
			renameSync(tmp, join(to, `${slug}${name}`));
		} finally {
			rmSync(tmp, { force: true });
		}
	};
	// The middle of each twelfth of the recording (middleOf in strip.ts): rounding to the nearest, `fps` gives each of its
	// pictures the last frame before the middle of its span. The last picture is held, should the recording end a little early.
	const twelve = (w, h) => `tpad=stop_mode=clone:stop_duration=4,fps=fps=${FRAMES / seconds}:round=near,scale=${w}:${h},tile=${FRAMES}x1`;
	const poster = clip.replace(/\.mp4$/, '.jpg');
	await make('.thumb.jpg', 5, existsSync(poster) ? ['-i', poster] : ['-ss', '1', '-i', clip], 'scale=480:-2');
	await make('.strip.jpg', 5, ['-i', clip], twelve(240, 135));
	await make('.strip-wide.jpg', 6, ['-i', clip], twelve(480, 270));
	return seconds;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const usage = 'node scripts/board/stills.mjs <project> [<slug>[,<slug>…]] [--media <dir>]… [--out <dir>]';
	let parsed;
	try {
		parsed = parseArgs({ allowPositionals: true, options: { media: { type: 'string', multiple: true }, out: { type: 'string' }, help: { type: 'boolean', short: 'h' } } });
	} catch (e) {
		console.error(`${e.message}\nusage: ${usage}`);
		process.exit(2);
	}
	const { values, positionals } = parsed;
	const [projectId, named] = positionals;
	if (values.help || !projectId || positionals.length > 2) {
		console.error(`usage: ${usage}`);
		process.exit(values.help ? 0 : 2);
	}
	run(async () => {
		const kind = await kindOf(projectId);
		const board = await boardProject(projectId);
		if (!board) throw new Error(`no board for "${projectId}": src/lib/board/projects/${projectId}.ts is missing`);
		const slugs = named?.split(',').filter(Boolean);
		for (const slug of slugs ?? []) if (!board.data.studyBySlug.has(slug)) throw new Error(`"${slug}" is not on ${projectId}'s board`);
		const rel = join(kind, projectId, 'k', 'media');
		const files = newestIn(mediaRoots(values.media ?? []), rel) ?? new Map();
		const to = join(resolve(values.out ?? join(root, 'static')), rel);
		const without = [];
		const todo = [];
		for (const slug of slugs ?? board.data.studies.map((s) => s.slug)) {
			const clip = files.get(`${slug}.mp4`);
			if (!clip) without.push(slug);
			else if (slugs || staleStills(files, slug).length) todo.push(clip.path);
		}
		// Three at a time: each decodes a whole recording twice.
		const queue = [...todo];
		await Promise.all(
			Array.from({ length: 3 }, async () => {
				for (let clip = queue.shift(); clip; clip = queue.shift()) await makeStills(clip, to);
			})
		);
		console.log(`${projectId}: pictures of ${todo.length} recording${todo.length === 1 ? '' : 's'}${todo.length ? ` → ${to}` : ' to make'}`);
		if (without.length) console.log(`  no recording: ${without.join(', ')} (scripts/board/kclip.mjs)`);
	});
}
