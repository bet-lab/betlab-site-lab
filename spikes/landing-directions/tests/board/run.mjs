// The board's tests (pnpm test:board): builds the site without its media, serves a copy of it, and runs each
// engine's file and that of the registration tools at the same time. BOARD_BUILD=<folder> tests a build already made.
// The names of files run only those (pnpm test:board webkit): chromium, webkit, tools. Any other name is refused.
// Further arguments go to node --test (--test-only, --test-name-pattern=…: the value after =, not after a space).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const all = fs.readdirSync(here).flatMap((f) => f.match(/^(.+)\.test\.mjs$/)?.[1] ?? []);
const args = process.argv.slice(2);
const named = args.filter((a) => all.includes(a));
// (node would take it, and the options after it, for arguments of the tests: a pattern would be ignored, and with no
// right name beside it every file would run)
const unknown = args.find((a) => !a.startsWith('-') && !all.includes(a));
if (unknown !== undefined) {
	console.error(`no such tests: ${unknown} (there are ${all.join(', ')}; the value of an option follows its =)`);
	process.exit(2);
}
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'board-test-'));
const run = (cmd, args, env = {}) =>
	spawnSync(cmd, args, { cwd: root, stdio: 'inherit', env: { ...process.env, ...env } }).status ?? 1;

let code = 1;
try {
	let build = process.env.BOARD_BUILD;
	code = 0;
	if (!build) {
		code = run('pnpm', ['exec', 'vite', 'build', '--logLevel', 'error'], { BUILD_WITHOUT_MEDIA: '1' });
		build = path.join(root, 'build');
	}
	if (code === 0) {
		// A copy, so a build made meanwhile does not change what is being tested.
		const copy = path.join(work, 'build');
		fs.cpSync(build, copy, { recursive: true, mode: fs.constants.COPYFILE_FICLONE });
		// The recordings come from the fixtures, also where this machine has the real ones.
		fs.rmSync(path.join(copy, 'sites/betlab/k/media'), { recursive: true, force: true });
		const files = (named.length ? named : all).map((f) => path.join(here, `${f}.test.mjs`));
		code = run(process.execPath, ['--test', ...args.filter((a) => !named.includes(a)), ...files], { BOARD_TEST_WORK: work, BOARD_TEST_BUILD: copy });
	}
} finally {
	fs.rmSync(work, { recursive: true, force: true });
}
process.exit(code);
