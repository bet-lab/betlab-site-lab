#!/usr/bin/env node
// Brings the betlab wordmark over from a build of the brand repository (bet-lab/betlab-brand):
//
//   node scripts/brand-sync.mjs <brand checkout>
//
// The checkout must have been built first (its scripts/build_site.sh fills dist/). This writes
// src/lib/brand/wordmark.ts: the six letter outlines of the logo file, and how far the letters move
// apart at small sizes. The outlines are the brand's own; nothing is redrawn here.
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

// The logo file: one path per letter, drawn in place on a box as tall as the b.
const logo = resolve(brand, 'dist/logo/betlab-wordmark-light.svg');
const svg = readFileSync(logo, 'utf8');
const box = /viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/.exec(svg);
if (!box) fail('the logo file has no viewBox that starts at 0 0');
const all = [...svg.matchAll(/<path\b[^>]*>/g)];
const letters = [...svg.matchAll(/<path fill="#17181b" d="([Mm][^"]+)"\/>/g)].map((m) => m[1]);
if (letters.length !== 6 || all.length !== 6)
	fail(`expected six ink paths in the logo file and nothing else, found ${letters.length} of ${all.length}`);
if (letters.some((d) => /[^MmLlHhVvCcSsQqTtAaZz\d\s.,eE+-]/.test(d))) fail('a path holds something other than path data');
const [width, height] = [positive(Number(box[1]), 'logo width'), positive(Number(box[2]), 'logo height')];

// The small cut. Below a wordmark height of 24px the font opens every gap between letters and
// changes nothing else; the path data lists that at the font's size masters, for several weights.
const data = JSON.parse(readFileSync(resolve(brand, 'dist/paths/betlab-paths.json'), 'utf8'));
const NORMAL = 56;
const GLYPHS = ['b', 'e', 't', 'l', 'a'];
const [upm, ascender] = [positive(data.upm, 'upm'), positive(data.ascender, 'ascender')];
for (const ch of GLYPHS) if (!Array.isArray(data.glyphs?.[ch])) fail(`the path data has no states for ${ch}`);
const state = (ch, S, opsz) =>
	data.glyphs[ch].find((s) => s.S === S && s.opsz === opsz && s.corner === 100 && s.ebar === 4);
const small = data.glyphs.b.filter((s) => s.opsz !== NORMAL);
const sizes = [...new Set(small.map((s) => positive(s.opsz, 'opsz')))].sort((a, b) => a - b);
const weights = [...new Set(small.map((s) => positive(s.S, 'S')))];
if (!sizes.length || !weights.length) fail('the path data has no small-cut states');
const smallCut = sizes.map((opsz) => {
	const gains = new Set();
	for (const ch of GLYPHS)
		for (const S of weights) {
			const [a, b] = [state(ch, S, opsz), state(ch, S, NORMAL)];
			if (!a || !b) fail(`no state for ${ch} at S ${S}, opsz ${opsz}`);
			const gain = finite(a.advance, `advance of ${ch}`) - finite(b.advance, `advance of ${ch}`);
			gains.add(Math.round(gain * 100) / 100);
		}
	// One number for every letter and weight, or the layout below would not be the font's.
	if (gains.size !== 1) fail(`the gap at opsz ${opsz} differs between letters or weights: ${[...gains]}`);
	const gain = [...gains][0];
	if (gain < 0) fail(`the gap at opsz ${opsz} is tighter than the normal cut: ${gain}`);
	return [Math.round(opsz * (ascender / upm) * 100) / 100, gain];
});
if (height !== ascender) fail(`logo box ${height} is not the path data's ${ascender}`);
for (let i = 1; i < smallCut.length; i++)
	if (!(smallCut[i][0] > smallCut[i - 1][0] && smallCut[i][1] <= smallCut[i - 1][1]))
		fail(`the small cut should open as the wordmark gets smaller: ${JSON.stringify(smallCut)}`);
if (smallCut.at(-1)[1] !== 0) fail('the largest small-cut state should match the normal cut');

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

const body = `// Written by scripts/brand-sync.mjs from bet-lab/betlab-brand at ${commit}. Do not edit by hand:
// change the brand repository, build it, and run the script again.

/**
 * The betlab wordmark as the brand's logo file draws it (default weight, normal cut): one outline
 * per letter, each drawn in place on a ${width} × ${height} box as tall as the b.
 */
export const wordmark = {
	width: ${width},
	height: ${height},
	letters: [
${letters.map((d) => `\t\t'${d}'`).join(',\n')}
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
console.log(`${out}\n  brand ${commit} · ${width} × ${height} · small cut ${JSON.stringify(smallCut)}`);
