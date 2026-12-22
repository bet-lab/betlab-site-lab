// The files the preview server sends: compression, validators and lasting names, and that ranges,
// borrowed media and the checks on links hold beside them.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { ask, folder, put, serve } from './helpers.mjs';

const page = `<!doctype html><title>page</title>${'<p>같은 줄이 되풀이되는 쪽</p>'.repeat(400)}`;
const film = Buffer.from(Array.from({ length: 5000 }, (_, i) => i % 251));
const HASHED = '/_app/immutable/chunks/a1b2c3d4.js';
const LASTING = 'public, max-age=31536000, immutable';
const undo = { br: zlib.brotliDecompressSync, gzip: zlib.gunzipSync };

const build = (t) =>
	folder(t, {
		'index.html': page,
		'small.css': 'a{}',
		'late.html': page,
		'film.mp4': film,
		'_app/version.json': JSON.stringify({ version: 'x'.repeat(2000) }),
		[HASHED.slice(1)]: `export const x = "${'y'.repeat(3000)}";`
	});

test('글 파일은 받는 쪽이 푸는 방식으로 압축한다', async (t) => {
	const base = await serve(t, '--root', build(t));
	const tags = new Set();
	for (const [accept, coding] of [
		['gzip, deflate, br, zstd', 'br'],
		['gzip', 'gzip'],
		['br;q=0, gzip', 'gzip'],
		['gzip;q=1, br;q=0.5', 'gzip'],
		['*', 'br'],
		['identity', undefined],
		['br;q=0, gzip;q=0', undefined],
		[undefined, undefined]
	]) {
		const r = await ask(base, '/', { headers: accept ? { 'accept-encoding': accept } : {} });
		assert.equal(r.status, 200);
		assert.equal(r.headers['content-encoding'], coding, `accept-encoding: ${accept}`);
		assert.equal(r.headers['content-type'], 'text/html; charset=utf-8');
		assert.equal(r.headers.vary, 'Accept-Encoding');
		assert.equal(Number(r.headers['content-length']), r.body.length);
		assert.equal((coding ? undo[coding](r.body) : r.body).toString(), page);
		if (coding) assert.ok(r.body.length < page.length / 10);
		tags.add(r.headers.etag);
	}
	assert.equal(tags.size, 3, 'br, gzip and the file itself each have their own ETag');
});

test('작은 글과 매체는 그대로 보낸다', async (t) => {
	const base = await serve(t, '--root', build(t));
	for (const target of ['/small.css', '/film.mp4']) {
		const r = await ask(base, target, { headers: { 'accept-encoding': 'br, gzip' } });
		assert.equal(r.status, 200);
		assert.equal(r.headers['content-encoding'], undefined);
		assert.equal(r.headers['accept-ranges'], 'bytes');
		assert.match(r.headers.etag, /^W\/"/);
	}
});

test('이미 받은 것이면 304, 바뀌었으면 새 것', async (t) => {
	const root = build(t);
	const base = await serve(t, '--root', root);
	for (const target of ['/', '/film.mp4'])
		for (const accept of ['br', 'gzip', 'identity']) {
			const headers = { 'accept-encoding': accept };
			const first = await ask(base, target, { headers });
			assert.equal(first.headers['cache-control'], 'no-cache');
			for (const has of [first.headers.etag, `"other", ${first.headers.etag}`, first.headers.etag.replace('W/', ''), '*']) {
				const again = await ask(base, target, { headers: { ...headers, 'if-none-match': has } });
				assert.equal(again.status, 304, `${target} ${accept} ${has}`);
				assert.equal(again.body.length, 0);
				assert.equal(again.headers.etag, first.headers.etag);
				assert.equal(again.headers['cache-control'], 'no-cache');
			}
			assert.equal((await ask(base, target, { headers: { ...headers, 'if-none-match': '"other"' } })).status, 200);
		}

	// Another content of the same size and time: a file put in the old one's place, as a deploy puts
	// one, and the file itself written over.
	const file = path.join(root, 'index.html');
	const when = new Date('2026-01-01T00:00:00Z');
	const dated = (f) => (fs.utimesSync(f, when, when), f);
	dated(file);
	for (const [title, write] of [
		['PAGE', (next) => fs.renameSync(dated(put(root, 'next.tmp', next)), file)],
		['Page', (next) => (fs.writeFileSync(file, next), dated(file))]
	]) {
		const headers = { 'accept-encoding': 'br' };
		const { etag } = (await ask(base, '/', { headers })).headers;
		const next = page.replace('page', title);
		// past the tick of the file system's clock that the last change fell in: the change to a file
		// written over is told by that clock alone
		await new Promise((r) => setTimeout(r, 20));
		write(next);
		for (const has of [{}, { 'if-none-match': etag }]) {
			const r = await ask(base, '/', { headers: { ...headers, ...has } });
			assert.equal(r.status, 200, title);
			assert.equal(undo.br(r.body).toString(), next);
		}
	}
});

test('한꺼번에 물은 여러 파일을 모두 압축해 보낸다', async (t) => {
	const text = (n) => `<p>${n}</p>`.repeat(2000 + n);
	const many = Array.from({ length: 40 }, (_, n) => n);
	const base = await serve(t, '--root', folder(t, { 'index.html': page, ...Object.fromEntries(many.map((n) => [`${n}.html`, text(n)])) }));
	// each asked for twice at once: the second waits for the first one's
	const got = await Promise.all([...many, ...many].map(async (n) => [n, await ask(base, `/${n}.html`, { headers: { 'accept-encoding': 'br' } })]));
	for (const [n, r] of got) {
		assert.equal(r.headers['content-encoding'], 'br');
		assert.equal(undo.br(r.body).toString(), text(n));
	}
});

test('기다리다 떠난 이의 파일은 읽지 않고, 함께 물은 이가 남았으면 보낸다', async (t) => {
	// enough of them, each taking tens of milliseconds, to keep the ones behind waiting
	const heavy = randomBytes(1_500_000).toString('hex');
	const ahead = Array.from({ length: 12 }, (_, n) => `ahead-${n}.html`);
	const left = Array.from({ length: 5 }, (_, n) => `left-${n}.html`);
	const root = folder(t, {
		'small.css': 'a{}',
		'shared.html': page,
		'after.html': page,
		...Object.fromEntries(ahead.map((name) => [name, heavy])),
		...Object.fromEntries(left.map((name) => [name, page]))
	});
	// the file system notes when a file is read, if that note is older than the file's last change
	const long = new Date('2020-01-01T00:00:00Z');
	for (const name of fs.readdirSync(root)) fs.utimesSync(path.join(root, name), long, new Date());
	const wasRead = (name) => fs.statSync(path.join(root, name)).atimeMs > long.getTime();

	const base = await serve(t, '--root', root);
	const headers = { 'accept-encoding': 'br' };
	const served = ahead.map((name) => ask(base, `/${name}`, { headers }));
	const leaving = [...left, 'shared.html'].map((name) => http.get(`${base}/${name}`, { headers }).on('error', () => {}));
	const stays = ask(base, '/shared.html', { headers });
	// sent as it is, so it does not wait: by its answer, those asked for before it have come as far
	await ask(base, '/small.css');
	for (const req of leaving) req.destroy();
	const after = ask(base, '/after.html', { headers });

	for (const r of [await stays, await after]) assert.equal(undo.br(r.body).toString(), page);
	for (const r of await Promise.all(served)) assert.equal(r.status, 200);
	assert.ok(wasRead('shared.html') && wasRead('after.html'), 'this file system tells when a file is read');
	assert.deepEqual(left.filter(wasRead), []);
});

test('이름에 해시가 든 파일만 오래 두게 한다', async (t) => {
	const base = await serve(t, '--root', build(t));
	const first = await ask(base, HASHED);
	assert.equal(first.status, 200);
	assert.equal(first.headers['cache-control'], LASTING);
	const again = await ask(base, HASHED, { headers: { 'if-none-match': first.headers.etag } });
	assert.equal(again.status, 304);
	assert.equal(again.headers['cache-control'], LASTING);
	assert.equal((await ask(base, HASHED, { headers: { range: 'bytes=0-9' } })).headers['cache-control'], 'no-cache');
	assert.equal((await ask(base, '/_app/version.json')).headers['cache-control'], 'no-cache');
	for (const target of ['/_app/immutable/chunks/gone.js', '/gone.html']) {
		const gone = await ask(base, target);
		assert.equal(gone.status, 404);
		assert.equal(gone.headers['cache-control'], undefined);
		assert.equal(gone.headers.etag, undefined);
	}
});

test('HEAD는 GET과 같은 머리말을 본문 없이 준다', async (t) => {
	const base = await serve(t, '--root', build(t));
	const same = ({ date, ...rest }) => rest;
	for (const target of ['/', '/film.mp4', HASHED]) {
		const headers = { 'accept-encoding': 'br' };
		const get = await ask(base, target, { headers });
		const head = await ask(base, target, { method: 'HEAD', headers });
		assert.equal(head.status, 200);
		assert.equal(head.body.length, 0);
		assert.deepEqual(same(head.headers), same(get.headers));
		const known = await ask(base, target, { method: 'HEAD', headers: { ...headers, 'if-none-match': get.headers.etag } });
		assert.equal(known.status, 304);
		// only a GET asks for a part
		for (const range of ['bytes=0-1', 'bytes=999999-']) {
			const part = await ask(base, target, { method: 'HEAD', headers: { ...headers, range } });
			assert.equal(part.status, 200, range);
			assert.deepEqual(same(part.headers), same(get.headers));
		}
	}
});

test('Range는 파일 그대로의 조각이고, 어긋나면 416', async (t) => {
	const base = await serve(t, '--root', build(t));
	const whole = Buffer.from(page);
	for (const [target, all] of [
		['/film.mp4', film],
		['/', whole]
	]) {
		const n = all.length;
		for (const [range, from, to] of [
			['bytes=0-99', 0, 99],
			['bytes=100-', 100, n - 1],
			['bytes=-50', n - 50, n - 1],
			[`bytes=10-${n + 10}`, 10, n - 1]
		]) {
			const r = await ask(base, target, { headers: { range, 'accept-encoding': 'br, gzip' } });
			assert.equal(r.status, 206, `${target} ${range}`);
			assert.equal(r.headers['content-encoding'], undefined);
			assert.equal(r.headers['content-range'], `bytes ${from}-${to}/${n}`);
			assert.deepEqual(r.body, all.subarray(from, to + 1));
		}
		for (const range of [`bytes=${n}-`, 'bytes=9-3', 'bytes=-0', 'bytes=0-1,3-4', 'bytes=x']) {
			const r = await ask(base, target, { headers: { range } });
			assert.equal(r.status, 416, `${target} ${range}`);
			assert.equal(r.headers['content-range'], `bytes */${n}`);
		}
	}
	// "only if it is the very same file": a weak ETag does not say that, so the whole is sent
	const { etag } = (await ask(base, '/film.mp4')).headers;
	for (const has of [etag, etag.replace('W/', ''), new Date().toUTCString()]) {
		const r = await ask(base, '/film.mp4', { headers: { range: 'bytes=0-9', 'if-range': has } });
		assert.equal(r.status, 200, has);
		assert.deepEqual(r.body, film);
	}
});

test('빌드에 없는 매체만 --media에서 빌린다', async (t) => {
	const root = build(t);
	const other = folder(t, { 'sites/a/media/clip.mp4': film, 'film.mp4': 'other', 'only.html': page });
	const outside = folder(t, { 'secret.mp4': film });
	fs.symlinkSync(path.join(outside, 'secret.mp4'), path.join(other, 'leak.mp4'));
	const base = await serve(t, '--root', root, '--media', other);
	const clip = await ask(base, '/sites/a/media/clip.mp4');
	assert.equal(clip.status, 200);
	assert.equal(clip.headers['content-type'], 'video/mp4');
	assert.deepEqual(clip.body, film);
	assert.equal((await ask(base, '/sites/a/media/clip.mp4', { headers: { 'if-none-match': clip.headers.etag } })).status, 304);
	assert.equal((await ask(base, '/sites/a/media/clip.mp4', { headers: { range: 'bytes=0-9' } })).status, 206);
	assert.deepEqual((await ask(base, '/film.mp4')).body, film, "the build's own file comes first");
	assert.equal((await ask(base, '/only.html')).status, 404, 'a page is not borrowed');
	assert.equal((await ask(base, '/leak.mp4')).status, 404, 'nor a file its link leads out to');
});

test('폴더 밖은 내보내지 않는다', async (t) => {
	const root = build(t);
	const outside = folder(t, { 'secret.html': page });
	fs.symlinkSync(path.join(outside, 'secret.html'), path.join(root, 'leak.html'));
	fs.symlinkSync(outside, path.join(root, 'way'));
	fs.symlinkSync('index.html', path.join(root, 'inside.html'));
	const base = await serve(t, '--root', root);
	for (const target of ['/leak.html', '/way/secret.html', '/..%2f..%2fetc%2fhosts'])
		for (const headers of [{}, { 'accept-encoding': 'br' }, { 'if-none-match': '*' }]) {
			const r = await ask(base, target, { headers });
			assert.equal(r.status, 403, target);
			assert.equal(r.body.length, 0);
		}
	assert.equal((await ask(base, '/inside.html')).body.toString(), page);
	assert.equal((await ask(base, '/%E0%A4%A')).status, 400);
});

test('다시 짓는 동안에도 온전한 판 하나를 보낸다', async (t) => {
	const root = build(t);
	const base = await serve(t, '--root', root);
	const version = (n) => `<p>${n}</p>`.repeat(3000);
	const file = put(root, 'live.html', version(0));
	let writing = true;
	const writer = (async () => {
		for (let n = 1; writing; n++) {
			fs.renameSync(put(root, 'live.tmp', version(n)), file);
			await new Promise((r) => setTimeout(r, 1));
		}
	})();
	let whole = 0;
	const readers = Array.from({ length: 8 }, async (_, i) => {
		const coding = ['br', 'gzip'][i % 2];
		for (let k = 0; k < 40; k++) {
			const r = await ask(base, '/live.html', { headers: { 'accept-encoding': coding } });
			// a file that keeps changing under every try is "not found", as it was before compression
			if (r.status === 404) continue;
			assert.equal(r.status, 200);
			const text = undo[r.headers['content-encoding']](r.body).toString();
			assert.equal(text, version(/\d+/.exec(text)[0]));
			whole++;
		}
	});
	await Promise.all(readers).finally(() => (writing = false));
	await writer;
	assert.ok(whole > 0);
	const settled = await ask(base, '/live.html');
	assert.equal(settled.body.toString(), fs.readFileSync(file, 'utf8'));
});

test('스타일 캔버스도 압축하고 304로 답하되 격리를 지킨다', async (t) => {
	const canvas = `<head><title>Taste · One</title></head><!-- Feels: 차분 -->${'<p>x</p>'.repeat(500)}`;
	const taste = folder(t, { 'one/index.html': canvas });
	const base = await serve(t, '--root', build(t), '--taste', taste);
	const r = await ask(base, '/refs/taste/one/', { headers: { 'accept-encoding': 'br' } });
	assert.equal(undo.br(r.body).toString(), canvas);
	assert.equal(r.headers['content-security-policy'], 'sandbox allow-scripts');
	const again = await ask(base, '/refs/taste/one/', { headers: { 'accept-encoding': 'br', 'if-none-match': r.headers.etag } });
	assert.equal(again.status, 304);
	assert.equal(again.body.length, 0);
	const list = await ask(base, '/refs/taste/index.json');
	assert.equal(JSON.parse(list.body).canvases[0].title, 'One');
});
