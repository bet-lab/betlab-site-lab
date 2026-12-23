// Loaded before the server (node --import) by a test that decides itself when compressing goes on:
// brotli waits until the test says 'go'. Any message is answered with what has happened so far.
import fs from 'node:fs';
import http from 'node:http';
import zlib from 'node:zlib';

/** Files open now, looked at (fstat, all of its callback done), read, handed to brotli, and visitors gone. */
const so = { open: 0, looked: 0, read: 0, packing: 0, gone: 0 };
let go;
const going = new Promise((done) => (go = done));
// (a Proxy: promisify reads properties of the function itself)
const around = (of, name, apply) => {
	of[name] = new Proxy(of[name], { apply: (f, self, args) => apply((...given) => Reflect.apply(f, self, given), args) });
};

around(fs, 'open', (open, args) => {
	so.open++;
	open(...args);
});
around(fs, 'close', (close, args) => {
	so.open--;
	close(...args);
});
around(fs, 'fstat', (fstat, args) => {
	const done = args.pop();
	fstat(...args, (...found) => {
		done(...found);
		so.looked++;
	});
});
around(fs, 'read', (read, args) => {
	so.read++;
	read(...args);
});
around(zlib, 'brotliCompress', (compress, args) => {
	so.packing++;
	void going.then(() => compress(...args));
});
around(http, 'createServer', (create, args) => create(...args).on('request', (_, res) => res.on('close', () => so.gone++)));

process.on('message', (said) => {
	if (said === 'go') go();
	process.send(so);
});
