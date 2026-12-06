#!/usr/bin/env node
// Brings the betlab wordmark over from a build of the brand repository (bet-lab/betlab-brand):
//
//   node scripts/brand-sync.mjs <brand checkout>
//
// The checkout must have been built first (its scripts/build_site.sh fills dist/). This writes
// src/lib/brand/wordmark.ts: the outlines of the five letters at the font's weight masters, and
// how far the letters move apart at small sizes. The outlines are the brand's own; nothing is
// redrawn here. The logo file is read only to check that the outlines add up to it.
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const brand = process.argv[2];
if (!brand) {
	console.error('usage: node scripts/brand-sync.mjs <brand checkout>');
	process.exit(2);
}
const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, '../src/lib/brand/wordmark.ts');
const fail = (why) => {
	console.error(`brand-sync: ${why}`);
	process.exit(1);
};

/** A finite number above zero, or the run stops: nothing half-read is written out. */
const positive = (v, what) => {
	if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) fail(`${what} is not a positive number: ${v}`);
	return v;
};
const finite = (v, what) => {
	if (typeof v !== 'number' || !Number.isFinite(v)) fail(`${what} is not a number: ${v}`);
	return v;
};

const WORD = 'betlab';
const GLYPHS = [...new Set(WORD)];
/** The stroke weight (S) of the logo files, and the cut they are drawn in. */
const LOGO_WEIGHT = 54;
const NORMAL = 56;
/** Numbers each path command takes. The path data uses only these. */
const ARITY = { M: 2, L: 2, C: 6, Z: 0 };

// The path data: every letter at a ladder of weights, with one command structure throughout.
const data = JSON.parse(readFileSync(resolve(brand, 'dist/paths/betlab-paths.json'), 'utf8'));
const [upm, ascender] = [positive(data.upm, 'upm'), positive(data.ascender, 'ascender')];
for (const ch of GLYPHS) if (!Array.isArray(data.glyphs?.[ch])) fail(`the path data has no states for ${ch}`);
const state = (ch, S, opsz) =>
	data.glyphs[ch].find((s) => s.S === S && s.opsz === opsz && s.corner === 100 && s.ebar === 4);

// The small cut. Below a wordmark height of 24px the font opens every gap between letters and
// changes nothing else; the path data lists that at the font's size masters, which are also where
// its weight masters are — so the weights of the small-cut states are the masters to draw from.
const small = data.glyphs[GLYPHS[0]].filter((s) => s.opsz !== NORMAL && s.corner === 100 && s.ebar === 4);
const sizes = [...new Set(small.map((s) => positive(s.opsz, 'opsz')))].sort((a, b) => a - b);
const weights = [...new Set(small.map((s) => positive(s.S, 'S')))].sort((a, b) => a - b);
if (!sizes.length || weights.length < 2) fail('the path data has no small-cut states to take the masters from');
if (!(weights[0] < LOGO_WEIGHT && LOGO_WEIGHT < weights.at(-1))) fail(`the masters ${weights} do not hold the logo weight`);
const smallCut = sizes.map((opsz) => {
	const gains = new Set();
	for (const ch of GLYPHS)
		for (const S of weights) {
			const [a, b] = [state(ch, S, opsz), state(ch, S, NORMAL)];
			if (!a || !b) fail(`no state for ${ch} at S ${S}, opsz ${opsz}`);
			const gain = finite(a.advance, `advance of ${ch}`) - finite(b.advance, `advance of ${ch}`);
			gains.add(Math.round(gain * 100) / 100);
		}
	// One number for every letter and weight, or the layout would not be the font's.
	if (gains.size !== 1) fail(`the gap at opsz ${opsz} differs between letters or weights: ${[...gains]}`);
	const gain = [...gains][0];
	if (gain < 0) fail(`the gap at opsz ${opsz} is tighter than the normal cut: ${gain}`);
	return [Math.round(opsz * (ascender / upm) * 100) / 100, gain];
});
for (let i = 1; i < smallCut.length; i++)
	if (!(smallCut[i][0] > smallCut[i - 1][0] && smallCut[i][1] <= smallCut[i - 1][1]))
		fail(`the small cut should open as the wordmark gets smaller: ${JSON.stringify(smallCut)}`);
if (smallCut.at(-1)[1] !== 0) fail('the largest small-cut state should match the normal cut');

// The outlines, normal cut, at each master: [advance, ...the numbers of the commands in order].
const glyphs = GLYPHS.map((ch) => {
	let ops = '';
	const at = weights.map((S) => {
		const s = state(ch, S, NORMAL);
		if (!s || !Array.isArray(s.commands)) fail(`no outline for ${ch} at S ${S}`);
		const letters = s.commands.map((c) => c[0]).join('');
		if ([...letters].some((c) => !(c in ARITY))) fail(`${ch} at S ${S} uses a command outside M L C Z: ${letters}`);
		if (ops && ops !== letters) fail(`${ch} changes its command structure between weights`);
		ops = letters;
		const nums = [positive(s.advance, `advance of ${ch}`)];
		for (const c of s.commands) {
			if (c.length - 1 !== ARITY[c[0]]) fail(`${ch} at S ${S}: ${c[0]} with ${c.length - 1} numbers`);
			for (const v of c.slice(1)) nums.push(finite(v, `a coordinate of ${ch}`));
		}
		return nums;
	});
	return { ch, ops, at };
});

/** Between two masters every number moves in a straight line: that is how the font draws a weight. */
const drawn = (g, S) => {
	const i = Math.max(1, weights.findIndex((v) => v >= S));
	const t = (S - weights[i - 1]) / (weights[i] - weights[i - 1]);
	return g.at[i - 1].map((v, k) => v + (g.at[i][k] - v) * t);
};

// The logo file: one path per letter. It is the same word at the logo weight, so the outlines
// above, drawn at that weight, have to land on it — letter by letter, within a unit.
const logo = resolve(brand, 'dist/logo/betlab-wordmark-light.svg');
const svg = readFileSync(logo, 'utf8');
const box = /viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/.exec(svg);
if (!box) fail('the logo file has no viewBox that starts at 0 0');
const all = [...svg.matchAll(/<path\b[^>]*>/g)];
const paths = [...svg.matchAll(/<path fill="#17181b" d="([Mm][^"]+)"\/>/g)].map((m) => m[1]);
if (paths.length !== WORD.length || all.length !== WORD.length)
	fail(`expected ${WORD.length} ink paths in the logo file and nothing else, found ${paths.length} of ${all.length}`);
const [width, height] = [positive(Number(box[1]), 'logo width'), positive(Number(box[2]), 'logo height')];
if (height !== ascender) fail(`logo box ${height} is not the path data's ${ascender}`);

/** Bounds of the points a path passes through (ends of its segments), absolute commands only. */
const boundsOfFile = (d) => {
	const b = [Infinity, Infinity, -Infinity, -Infinity];
	let [x, y] = [0, 0];
	for (const [, c, rest] of d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
		const n = rest.match(/-?\d*\.?\d+(?:e-?\d+)?/g)?.map(Number) ?? [];
		const step = { M: 2, L: 2, Q: 4, C: 6, H: 1, V: 1, Z: 0 }[c];
		if (step === undefined) fail(`the logo file uses a path command this does not read: ${c}`);
		for (let i = 0; i + step <= n.length && step; i += step) {
			if (c === 'H') x = n[i];
			else if (c === 'V') y = n[i];
			else [x, y] = [n[i + step - 2], n[i + step - 1]];
			b[0] = Math.min(b[0], x);
			b[1] = Math.min(b[1], y);
			b[2] = Math.max(b[2], x);
			b[3] = Math.max(b[3], y);
		}
	}
	return b;
};
const boundsOfDrawn = (g, nums, dx) => {
	const b = [Infinity, Infinity, -Infinity, -Infinity];
	let k = 1;
	for (const c of g.ops) {
		const n = ARITY[c];
		if (n) {
			const [x, y] = [nums[k + n - 2] + dx, nums[k + n - 1]];
			b[0] = Math.min(b[0], x);
			b[1] = Math.min(b[1], y);
			b[2] = Math.max(b[2], x);
			b[3] = Math.max(b[3], y);
		}
		k += n;
	}
	return b;
};
let x = 0;
[...WORD].forEach((ch, i) => {
	const g = glyphs[GLYPHS.indexOf(ch)];
	const nums = drawn(g, LOGO_WEIGHT);
	const [a, b] = [boundsOfFile(paths[i]), boundsOfDrawn(g, nums, x)];
	const off = Math.max(...a.map((v, k) => Math.abs(v - b[k])));
	if (!(off <= 1)) fail(`letter ${i + 1} (${ch}) is ${off.toFixed(2)} units off the logo file`);
	x += nums[0];
});
if (Math.abs(x - width) > 0.01) fail(`the letters add up to ${x}, the logo file is ${width} wide`);

// Which revision the outlines come from. dist/ is not tracked, so this is the checkout's HEAD as
// it stands: the checkout must be clean, and the build must not be older than that revision.
let commit = '';
try {
	const git = (...args) => execFileSync('git', ['-C', brand, ...args], { encoding: 'utf8' }).trim();
	commit = git('rev-parse', '--short', 'HEAD');
	if (git('status', '--porcelain', '--untracked-files=no')) fail('the brand checkout has changes that are not checked in');
	if (statSync(logo).mtimeMs / 1000 < Number(git('log', '-1', '--format=%ct')))
		fail('dist/ is older than the checked-out revision: build the brand repository again');
} catch {
	fail('the brand checkout is not a git repository');
}

const row = (nums) => `[${nums.map((v) => Math.round(v * 100) / 100).join(', ')}]`;
const body = `// Written by scripts/brand-sync.mjs from bet-lab/betlab-brand at ${commit}. Do not edit by hand:
// change the brand repository, build it, and run the script again.

/**
 * The betlab wordmark as the brand's font draws it (normal cut): the outline of each letter at the
 * font's weight masters, on a box ${height} units tall — the height of the b. Between two masters
 * every number moves in a straight line, which is how the font itself draws a weight.
 */
export const wordmark = {
	height: ${height},
	/** Stroke weight (S) of the brand's logo files. */
	weight: ${LOGO_WEIGHT},
	/** The weights the outlines are given at. */
	weights: [${weights.join(', ')}],
	/** The word, letter by letter, as places in \`glyphs\`. */
	word: [${[...WORD].map((ch) => GLYPHS.indexOf(ch)).join(', ')}],
	/**
	 * Per letter: \`ops\` is its path commands (M and L take two numbers, C six, Z none); \`at\` holds,
	 * for each weight, the letter's advance and then the numbers of those commands in order. The
	 * outline is drawn from the letter's own origin, left sidebearing included, y downwards.
	 */
	glyphs: [
${glyphs.map((g) => `\t\t// ${g.ch}\n\t\t{\n\t\t\tops: '${g.ops}',\n\t\t\tat: [\n${g.at.map((n) => `\t\t\t\t${row(n)}`).join(',\n')}\n\t\t\t]\n\t\t}`).join(',\n')}
	],
	/**
	 * The small cut: [wordmark height in px, what every gap between letters gains, in the units of
	 * the outlines]. Linear between rows, the first row below it, nothing from the last row up.
	 */
	smallCut: [
${smallCut.map(([h, g]) => `\t\t[${h}, ${g}]`).join(',\n')}
	]
} as const;
`;
writeFileSync(out, body);
console.log(`${out}\n  brand ${commit} · masters ${weights.join(' ')} · logo ${width} × ${height} at S ${LOGO_WEIGHT} · small cut ${JSON.stringify(smallCut)}`);
