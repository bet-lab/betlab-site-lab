// What the tests share: throwaway folders, the real server on a free port, and plain requests (fetch
// would undo the compression and hide the headers the tests are about).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const app = fileURLToPath(new URL('../..', import.meta.url));

/** A folder with these files ({ 'a/b.html': content }), removed when the test ends. */
export function folder(t, files = {}) {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-test-'));
	t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
	for (const [rel, content] of Object.entries(files)) put(dir, rel, content);
	return dir;
}

export function put(dir, rel, content) {
	const file = path.join(dir, rel);
	fs.mkdirSync(path.dirname(file), { recursive: true });
	fs.writeFileSync(file, content);
	return file;
}

/** serve.mjs on a port the system picks, stopped when the test ends. Resolves to its address. */
export const serve = async (t, ...args) => (await start(t, [], args)).base;

/** The same on a machine whose home folder is this one. */
export const serveFrom = async (t, home, ...args) => (await start(t, [], args, { HOME: home })).base;

/** The same with hold.mjs loaded before it. `so` tells what has happened, `until` waits for some of it. */
export async function serveHeld(t, ...args) {
	const { child, base } = await start(t, ['--import', new URL('hold.mjs', import.meta.url).href], args);
	const so = (say = 'so') =>
		new Promise((done) => {
			child.once('message', done);
			child.send(say);
		});
	const until = async (enough) => {
		while (!enough(await so())) await new Promise((r) => setTimeout(r, 5));
	};
	return { base, so, until };
}

function start(t, node, args, env = {}) {
	const child = spawn(process.execPath, [...node, path.join(app, 'serve/serve.mjs'), '--port', '0', ...args], { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
	t.after(() => child.kill());
	return new Promise((resolve, reject) => {
		let out = '';
		const hear = (d) => {
			out += d;
			const m = /^serving .* on (http:\/\/127\.0\.0\.1:\d+)$/m.exec(out);
			if (m) resolve({ child, base: m[1] });
		};
		child.stdout.on('data', hear);
		child.stderr.on('data', hear);
		child.on('exit', (code) => reject(new Error(`the server ended (${code}):\n${out}`)));
	});
}

/** One request as it is on the wire: { status, headers, body }. */
export function ask(base, target, { method = 'GET', headers = {}, body } = {}) {
	return new Promise((resolve, reject) => {
		// the path as given: a URL object would fold "..", which the server must refuse itself
		const { hostname, port } = new URL(base);
		const req = http.request({ hostname, port, path: target, method, headers }, (res) => {
			const chunks = [];
			res.on('data', (c) => chunks.push(c));
			res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
			res.on('error', reject);
		});
		req.on('error', reject);
		req.end(body);
	});
}

/** A node script of the app, run to its end: { code, stdout, stderr }. With `deaf`, whoever reads what
 * it prints is gone before it prints, as `| head` is once it has its lines. */
export function script(rel, args = [], env = {}, { deaf = false } = {}) {
	return new Promise((resolve) => {
		const child = spawn(process.execPath, [path.join(app, rel), ...args], { cwd: app, env: { ...process.env, ...env } });
		if (deaf) child.stdout.destroy();
		let stdout = '';
		let stderr = '';
		// as text: a letter can lie across two pieces of what comes
		child.stdout.setEncoding('utf8').on('data', (d) => (stdout += d));
		child.stderr.setEncoding('utf8').on('data', (d) => (stderr += d));
		child.on('close', (code) => resolve({ code, stdout, stderr }));
	});
}
