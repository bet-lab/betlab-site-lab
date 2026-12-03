// Static preview server for the spike build, bound to loopback only.
// Usage: node serve/serve.mjs --root <build dir> --port <port> [--log <access log file>]
//        [--state <dir>]
// Serves files, answers /healthz, and appends one access-log line per request.
// With --state, also answers GET/POST /api/board (board state kept in <dir>; see board-api.mjs).
// Without it, /api/board is 404 and the board page falls back to the browser's storage.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createBoardApi } from './board-api.mjs';

const args = process.argv.slice(2);
const opt = (name, dflt) => {
	const i = args.indexOf(`--${name}`);
	return i >= 0 ? args[i + 1] : dflt;
};
const root = path.resolve(opt('root', 'build'));
const port = Number(opt('port', '4318'));
const logFile = opt('log', '');
// Optional instance id echoed by /healthz, so an installer can tell this server from another
// process that happens to answer on the same port.
const instanceId = opt('id', '');
const stateDir = opt('state', '');
const boardApi = stateDir ? createBoardApi(stateDir) : null;
const types = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.webp': 'image/webp',
	'.avif': 'image/avif',
	'.mp4': 'video/mp4',
	'.webm': 'video/webm',
	'.woff2': 'font/woff2',
	'.woff': 'font/woff',
	'.txt': 'text/plain; charset=utf-8',
	'.ico': 'image/x-icon'
};
const log = (line) => {
	if (!logFile) return;
	fs.mkdirSync(path.dirname(logFile), { recursive: true });
	fs.appendFile(logFile, line + '\n', () => {});
};

const handler = (req, res) => {
		const started = Date.now();
		// Behind the tailnet proxy the socket peer is loopback; X-Forwarded-For names the device.
		const from = req.headers['x-forwarded-for'] ?? req.socket.remoteAddress;
		const done = (status) =>
			log(
				`${new Date().toISOString()} ${from} ${req.method} ${req.url} ${status} ${Date.now() - started}ms`
			);
		const url = new URL(req.url ?? '/', 'http://localhost');
		if (url.pathname === '/healthz') {
			res.writeHead(200, { 'content-type': 'text/plain' }).end(instanceId ? `ok ${instanceId}\n` : 'ok\n');
			return done(200);
		}
		if (url.pathname.startsWith('/api/')) {
			if (boardApi && url.pathname === '/api/board') {
				boardApi(req, res, String(from ?? '')).then(done);
				return;
			}
			res.writeHead(404, { 'content-type': 'text/plain' }).end('not found\n');
			return done(404);
		}
		let p = decodeURIComponent(url.pathname);
		// The tailnet proxy may forward a path prefix; tolerate it.
		let file = path.join(root, p);
		if (!file.startsWith(root)) {
			res.writeHead(403).end();
			return done(403);
		}
		try {
			if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
		} catch {
			if (fs.existsSync(file + '.html')) file = file + '.html';
		}
		fs.stat(file, (err, st) => {
			if (err || !st.isFile()) {
				res.writeHead(404, { 'content-type': 'text/plain' }).end('not found\n');
				return done(404);
			}
			const type = types[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
			const range = req.headers.range;
			if (range && /^bytes=/.test(range)) {
				const [s, e] = range.replace('bytes=', '').split('-');
				const start = Number(s);
				const end = e ? Number(e) : st.size - 1;
				res.writeHead(206, {
					'content-type': type,
					'content-range': `bytes ${start}-${end}/${st.size}`,
					'accept-ranges': 'bytes',
					'content-length': end - start + 1,
					'cache-control': 'no-cache'
				});
				fs.createReadStream(file, { start, end }).pipe(res);
				return done(206);
			}
			res.writeHead(200, {
				'content-type': type,
				'content-length': st.size,
				'accept-ranges': 'bytes',
				'cache-control': 'no-cache'
			});
			fs.createReadStream(file).pipe(res);
			done(200);
		});
	};

http.createServer(handler).listen(port, '127.0.0.1', () => console.log(`serving ${root} on http://127.0.0.1:${port}`));