// The board's tests (pnpm test:board): builds the site without its media, serves a copy of it, and runs each
// engine's file and that of the registration tools at the same time. BOARD_BUILD=<folder> tests a build already made.
// Further arguments go to node --test (--test-name-pattern=…, --test-only).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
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
		const files = ['chromium', 'webkit', 'tools'].map((e) => path.join(here, `${e}.test.mjs`));
		code = run(process.execPath, ['--test', ...process.argv.slice(2), ...files], { BOARD_TEST_WORK: work, BOARD_TEST_BUILD: copy });
	}
} finally {
	fs.rmSync(work, { recursive: true, force: true });
}
process.exit(code);
