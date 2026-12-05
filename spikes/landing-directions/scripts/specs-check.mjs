// Checks the spec page's study files (draft): src/lib/specs-draft/studies/<slug>.json.
//   node scripts/specs-check.mjs [slug …]     (all files by default; exit 1 on any error)
// Checks shape, that every term id exists (terms.ts, terms-proposed.ts or a study file's
// proposedTerms), that `n` is an element of that study in the board catalog, that spans and clip
// positions are sane, that effect areas lie inside the frame, and that no text carries a maker's
// note or a private detail.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { terms } from '../src/lib/specs-draft/terms.ts';
import { proposedTerms } from '../src/lib/specs-draft/terms-proposed.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const dir = join(root, 'src/lib/specs-draft/studies');
const only = process.argv.slice(2);

const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const all = files.map((f) => ({ file: f, data: JSON.parse(readFileSync(join(dir, f), 'utf8')) }));

const known = new Map([...terms, ...proposedTerms].map((t) => [t.id, 'glossary']));
for (const { file, data } of all)
	for (const t of data.proposedTerms ?? []) {
		if (known.has(t.id) && known.get(t.id) !== file) console.log(`${file}: proposed term "${t.id}" is already defined (${known.get(t.id)})`);
		else known.set(t.id, file);
	}

// Board elements: study → set of n, read from the catalog sources.
const catDir = join(root, 'src/lib/board/catalog');
const elements = new Map();
for (const f of readdirSync(catDir)) {
	const src = readFileSync(join(catDir, f), 'utf8');
	for (const m of src.matchAll(/study:\s*['"]([^'"]+)['"],\s*n:\s*(\d+)/g)) {
		if (!elements.has(m[1])) elements.set(m[1], new Set());
		elements.get(m[1]).add(Number(m[2]));
	}
}
const routes = new Set(readdirSync(join(root, 'src/routes')));

const GROUPS = ['scroll', 'transition', 'timing', 'draw', 'type', 'image', 'particle', 'camera', 'tech'];
const BANNED = [
	[/placeholder|illustrative|stock|temporary|lorem/i, "maker's note"],
	[/임시|가짜|설명용|예시 데이터|지어낸|생성 이미지|생성 영상|생성물/, "maker's note"],
	[/magnific|freepik|fal\.ai|\bfal\b/i, 'tool name'],
	[/\/Users\/|ts\.net|tailnet/i, 'private detail']
];

let errors = 0;
const err = (file, msg) => {
	errors++;
	console.log(`${file}: ${msg}`);
};
const isNum = (x) => typeof x === 'number' && Number.isFinite(x);

for (const { file, data: s } of all) {
	if (only.length && !only.includes(s.study)) continue;
	const f = file;
	if (`${s.study}.json` !== file) err(f, `study "${s.study}" does not match the file name`);
	if (!routes.has(s.study)) err(f, `no route src/routes/${s.study}`);
	for (const k of ['oneLine']) if (typeof s[k] !== 'string' || !s[k].trim()) err(f, `${k} missing`);
	for (const k of ['fonts', 'colors', 'layout', 'sequence', 'effects', 'tech', 'rules'])
		if (!Array.isArray(s[k])) err(f, `${k} must be an array`);
	if (!s.fonts?.length) err(f, 'fonts empty');
	for (const ft of s.fonts ?? [])
		for (const k of ['family', 'weights', 'role', 'css']) if (!ft[k]) err(f, `font ${ft.family ?? '?'}: ${k} missing`);
	for (const c of s.colors ?? []) {
		if (!/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(c.hex ?? '')) err(f, `colour "${c.hex}" is not a hex value`);
		if (!c.name || !c.role) err(f, `colour ${c.hex}: name or role missing`);
	}
	const checkTerms = (where, ids) => {
		if (!Array.isArray(ids)) return err(f, `${where}: terms must be an array`);
		for (const id of ids) if (!known.has(id)) err(f, `${where}: unknown term "${id}"`);
	};
	const els = elements.get(s.study) ?? new Set();
	(s.sequence ?? []).forEach((st, i) => {
		const w = `sequence[${i}]`;
		if (!st.what) err(f, `${w}: what missing`);
		checkTerms(w, st.terms);
		if (st.n !== undefined && !els.has(st.n)) err(f, `${w}: n=${st.n} is not a board element of ${s.study} (has ${[...els].join(',') || 'none'})`);
		if (!st.span) err(f, `${w}: span missing (needed for its clip)`);
		else if (!(isNum(st.span[0]) && isNum(st.span[1]) && st.span[0] >= 0 && st.span[1] > st.span[0] && st.span[1] <= 30))
			err(f, `${w}: span ${JSON.stringify(st.span)} is not [from, to] with 0 ≤ from < to ≤ 30`);
	});
	for (const where of ['layout', 'tech']) (s[where] ?? []).forEach((x, i) => {
		if (!x.what) err(f, `${where}[${i}]: what missing`);
		checkTerms(`${where}[${i}]`, x.terms);
	});
	(s.effects ?? []).forEach((x, i) => {
		const w = `effects[${i}]`;
		if (!x.what) err(f, `${w}: what missing`);
		checkTerms(w, x.terms);
		const c = x.clip;
		if (!c) return err(f, `${w}: clip missing`);
		if (!(isNum(c.at) && c.at >= 0 && c.at <= 30)) err(f, `${w}: clip.at ${c.at} out of range`);
		if (c.to !== undefined && !(isNum(c.to) && c.to > c.at && c.to <= 30)) err(f, `${w}: clip.to ${c.to} must be after at`);
		if (c.area !== undefined) {
			const a = c.area;
			if (!(Array.isArray(a) && a.length === 4 && a.every((v) => isNum(v) && v >= 0 && v <= 1) && a[0] + a[2] <= 1.01 && a[1] + a[3] <= 1.01 && a[2] > 0 && a[3] > 0))
				err(f, `${w}: clip.area ${JSON.stringify(a)} must be [x, y, w, h] fractions inside the frame`);
		}
	});
	for (const t of s.proposedTerms ?? []) {
		if (!t.id || !t.en || !t.ko || !t.def) err(f, `proposed term ${t.id ?? '?'}: id, en, ko and def are required`);
		if (!GROUPS.includes(t.group)) err(f, `proposed term ${t.id}: group "${t.group}" unknown`);
	}
	const text = JSON.stringify(s);
	for (const [re, why] of BANNED) {
		const m = text.match(re);
		if (m) err(f, `${why}: "${m[0]}"`);
	}
}
console.log(errors ? `${errors} problem(s)` : `ok (${only.length || all.length} file(s))`);
process.exit(errors ? 1 : 0);
