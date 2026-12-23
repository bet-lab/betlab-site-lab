// Writes src/lib/site/works.ts from the lab's publication record: a works.toml (one [[works]] block
// per publication, with title, author, venue, year, type and an optional doi) and, if given, the
// BibTeX file kept beside it, which has the DOIs the first leaves out.
//
//   node scripts/site-works.mjs <path to works.toml> [<path to the .bib>]
//
// Titles, authors, venues and years are copied as they are from the works.toml. A DOI is the one
// given there, or else that of the .bib's entry with the same title and year, or else the one looked
// up on the web and kept in site-works-links.json. Each is asked for at doi.org first: one that is
// not registered there opens nothing, so its paper is written without it and named below (run this
// again once it is). A paper without a DOI that works opens at the page site-works-links.json gives
// for it (the publisher's, the conference's, a library's), if there is one. The file is generated:
// change the record and run this again instead of editing it by hand.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [source, bib] = process.argv.slice(2);
if (!source) {
	console.error('usage: node scripts/site-works.mjs <path to works.toml> [<path to the .bib>]');
	process.exit(2);
}

const KEYS = ['title', 'author', 'venue', 'year', 'type', 'doi'];
const TYPES = ['journal', 'conference', 'other'];

/** The record is flat: `key = "text"` or `key = number` lines under [[works]] headers. */
const works = [];
let current;
for (const [i, raw] of readFileSync(source, 'utf8').split(/\r?\n/).entries()) {
	const line = raw.trim();
	if (!line || line.startsWith('#')) continue;
	if (line === '[[works]]') {
		current = {};
		works.push(current);
		continue;
	}
	const m = line.match(/^([A-Za-z_]+)\s*=\s*(.+)$/);
	if (!m || !current) throw new Error(`line ${i + 1}: not a key under [[works]]: ${line}`);
	const [, key, value] = m;
	if (!KEYS.includes(key)) throw new Error(`line ${i + 1}: unknown key ${key}`);
	// A basic TOML string with the escapes this record uses is also a JSON string.
	current[key] = JSON.parse(value);
}

for (const [i, w] of works.entries()) {
	for (const key of ['title', 'author', 'venue', 'year', 'type']) {
		if (w[key] === undefined || w[key] === '') throw new Error(`work ${i + 1}: no ${key}`);
	}
	if (!TYPES.includes(w.type)) throw new Error(`work ${i + 1}: unknown type ${w.type}`);
	if (!Number.isInteger(w.year)) throw new Error(`work ${i + 1}: year is not a whole number`);
}

/** Where the brace that opens at `from` closes. */
const closing = (text, from) => {
	for (let i = from, depth = 0; i < text.length; i++) {
		depth += text[i] === '{' ? 1 : text[i] === '}' ? -1 : 0;
		if (!depth) return i;
	}
	throw new Error(`the .bib: a brace at ${from} is never closed`);
};

/** The entries of a BibTeX file, each with its fields (`name = {text}`, `"text"` or a bare word). */
const entriesOf = (text) => {
	const entries = [];
	for (let at = 0, m; (m = /@(\w+)\s*\{/g.exec(text.slice(at))); ) {
		const open = at + m.index + m[0].length - 1;
		const end = closing(text, open);
		at = end + 1;
		if (/^(comment|string|preamble)$/i.test(m[1])) continue;
		const body = text.slice(open + 1, end);
		const entry = {};
		for (let i = body.indexOf(','), f; i >= 0 && (f = body.slice(i).match(/^[\s,]*([\w-]+)\s*=\s*/)); ) {
			i += f[0].length;
			const stop = body[i] === '{' ? closing(body, i) + 1 : body[i] === '"' ? body.indexOf('"', i + 1) + 1 : i + body.slice(i).search(/[,\n]|$/);
			entry[f[1].toLowerCase()] = body.slice(i, stop).replace(/^[{"]|[}"]$/g, '').trim();
			i = stop;
		}
		entries.push(entry);
	}
	return entries;
};

/** A title and its year, without the marks the two files write differently. */
const nameOf = (title, year) =>
	`${title.normalize('NFKD').replace(/\\[A-Za-z]+|[{}\\$]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} ${year}`;

let taken = 0;
if (bib) {
	const dois = new Map();
	for (const e of entriesOf(readFileSync(bib, 'utf8'))) {
		if (!e.doi) continue;
		const name = nameOf(e.title, e.year);
		if (dois.has(name) && dois.get(name) !== e.doi) throw new Error(`the .bib: two DOIs for "${e.title}"`);
		dois.set(name, e.doi);
	}
	for (const w of works) {
		const doi = dois.get(nameOf(w.title, w.year));
		if (!doi) continue;
		if (w.doi && w.doi.toLowerCase() !== doi.toLowerCase()) throw new Error(`the two files differ on the DOI of "${w.title}": ${w.doi}, ${doi}`);
		if (w.doi) continue;
		w.doi = doi;
		taken++;
	}
}

/** What was looked up on the web: `{ title, year, doi }` or `{ title, year, url }`, one for a paper of the record. */
const found = JSON.parse(readFileSync(new URL('./site-works-links.json', import.meta.url), 'utf8'));
const pages = new Map();
for (const f of found) {
	const w = works.find((x) => nameOf(x.title, x.year) === nameOf(f.title, f.year));
	if (!w) throw new Error(`site-works-links.json: the record has no "${f.title}" (${f.year})`);
	if (!f.doi && !/^https:\/\//.test(f.url ?? '')) throw new Error(`site-works-links.json: neither a DOI nor an https address for "${f.title}"`);
	if (f.doi && w.doi && w.doi.toLowerCase() !== f.doi.toLowerCase()) throw new Error(`site-works-links.json gives another DOI for "${f.title}": ${f.doi}, ${w.doi}`);
	w.doi ||= f.doi;
	if (f.url) pages.set(w, f.url);
}

/** Whether doi.org knows a DOI (it answers 404 for one that nobody has registered). */
const registered = async (doi) => {
	const answer = await fetch(`https://doi.org/api/handles/${encodeURI(doi)}?type=URL`, { signal: AbortSignal.timeout(30_000) });
	if (answer.status === 404) return false;
	if (!answer.ok) throw new Error(`doi.org did not say whether ${doi} is registered (${answer.status}): nothing written`);
	return (await answer.json()).responseCode === 1;
};
const missing = [];
const given = works.filter((w) => w.doi);
for (let i = 0; i < given.length; i += 8) {
	await Promise.all(
		given.slice(i, i + 8).map(async (w) => {
			if (await registered(w.doi)) return;
			missing.push(`${w.doi}  ${w.title}`);
			delete w.doi;
		})
	);
}

const rows = works.map((w) => {
	const row = { title: w.title.replace(/\.$/, ''), authors: w.author.replace(/\.$/, ''), venue: w.venue, year: w.year, type: w.type };
	if (w.doi) row.doi = w.doi;
	else if (pages.has(w)) row.url = pages.get(w);
	return `\t${JSON.stringify(row)}`;
});

const out = `// Generated by scripts/site-works.mjs from the lab's publication record. Do not edit by hand.
export type WorkType = 'journal' | 'conference' | 'other';
export type Work = { title: string; authors: string; venue: string; year: number; type: WorkType; doi?: string; url?: string };

/** Where a paper opens: its DOI, or else a page that has it. */
export const linkOf = (w: Work) => (w.doi ? \`https://doi.org/\${w.doi}\` : w.url);

export const works: Work[] = [
${rows.join(',\n')}
];
`;

const target = fileURLToPath(new URL('../src/lib/site/works.ts', import.meta.url));
writeFileSync(target, out);
const open = works.filter((w) => w.doi || pages.has(w));
console.log(`${works.length} works, ${works.filter((w) => w.doi).length} with a DOI (${taken} given by the .bib), ${open.length} with a link → src/lib/site/works.ts`);
if (open.length < works.length) console.log(`without a link:\n  ${works.filter((w) => !open.includes(w)).map((w) => `${w.year}  ${w.title}`).join('\n  ')}`);
if (missing.length) console.log(`not registered at doi.org, left out:\n  ${missing.join('\n  ')}`);
