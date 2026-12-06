#!/usr/bin/env node
// Brings the betlab wordmark over from a build of the brand repository (bet-lab/betlab-brand):
//
//   node scripts/brand-sync.mjs <brand checkout>
//
// The checkout must have been built first (its scripts/build_site.sh fills dist/). This writes
// src/lib/brand/wordmark.ts: the six letter outlines of the logo file, and how far the letters move
// apart at small sizes. The outlines are the brand's own; nothing is redrawn here.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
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

// The logo file: one path per letter, drawn in place on a box as tall as the b.
const svg = readFileSync(resolve(brand, 'dist/logo/betlab-wordmark-light.svg'), 'utf8');
const box = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
const letters = [...svg.matchAll(/<path fill="#17181b" d="([^"]+)"\/>/g)].map((m) => m[1]);
if (!box || letters.length !== 6) fail(`expected six ink paths in the logo file, found ${letters.length}`);
const [width, height] = [Number(box[1]), Number(box[2])];

// The small cut. Below a wordmark height of 24px the font opens every gap between letters and
// changes nothing else; the path data lists that at the font's size masters, for several weights.
const data = JSON.parse(readFileSync(resolve(brand, 'dist/paths/betlab-paths.json'), 'utf8'));
const NORMAL = 56;
const state = (ch, S, opsz) =>
	data.glyphs[ch].find((s) => s.S === S && s.opsz === opsz && s.corner === 100 && s.ebar === 4);
const small = data.glyphs.b.filter((s) => s.opsz !== NORMAL);
const sizes = [...new Set(small.map((s) => s.opsz))].sort((a, b) => a - b);
const weights = [...new Set(small.map((s) => s.S))];
const smallCut = sizes.map((opsz) => {
	const gains = new Set();
	for (const ch of Object.keys(data.glyphs))
		for (const S of weights) {
			const [a, b] = [state(ch, S, opsz), state(ch, S, NORMAL)];
			if (!a || !b) fail(`no state for ${ch} at S ${S}, opsz ${opsz}`);
			gains.add(Math.round((a.advance - b.advance) * 100) / 100);
		}
	// One number for every letter and weight, or the layout below would not be the font's.
	if (gains.size !== 1) fail(`the gap at opsz ${opsz} differs between letters or weights: ${[...gains]}`);
	return [Math.round(opsz * (data.ascender / data.upm) * 100) / 100, [...gains][0]];
});
if (height !== data.ascender) fail(`logo box ${height} is not the path data's ${data.ascender}`);
if (smallCut.at(-1)[1] !== 0) fail('the largest small-cut state should match the normal cut');

let commit = '';
try {
	commit = execFileSync('git', ['-C', brand, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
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
