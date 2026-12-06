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
/** How far the outlines drawn at the logo weight may lie from the logo file, in their units. */
const TOLERANCE = 1;
// What this takes from the path data, said here rather than read off the data: the weight masters,
// the sizes of the small cut, and (further down, BETWEEN) the weights the masters are held against.
// If the brand's data stops giving any of these the run stops — taking whatever is there would
// write fewer weights or a coarser small cut and call it checked.
const MASTERS = [32, 48, 64, 80];
const SMALL_SIZES = [16, 21.9178, 32.8767];

const read = (file) => {
	try {
		return readFileSync(file, 'utf8');
	} catch {
		return fail(`cannot read ${file}: build the brand repository first (scripts/build_site.sh there)`);
	}
};

// The path data: every letter at a ladder of weights, with one command structure throughout.
const pathsFile = resolve(brand, 'dist/paths/betlab-paths.json');
let data;
try {
	data = JSON.parse(read(pathsFile));
} catch {
	fail(`${pathsFile} is not JSON`);
}
const [upm, ascender] = [positive(data.upm, 'upm'), positive(data.ascender, 'ascender')];
for (const ch of GLYPHS) if (!Array.isArray(data.glyphs?.[ch])) fail(`the path data has no states for ${ch}`);
// A state is told by its weight, size, corner and e bar. With two under one name it is anyone's
// guess which a reader takes, and holding one of them against the rest says nothing of the other:
// there may be only one.
for (const ch of GLYPHS) {
	const seen = new Set();
	for (const s of data.glyphs[ch]) {
		if (!s || typeof s !== 'object') fail(`a state of ${ch} is not an object`);
		const name = `S ${s.S}, opsz ${s.opsz}, corner ${s.corner}, ebar ${s.ebar}`;
		if (seen.has(name)) fail(`the path data draws ${ch} more than once at ${name}`);
		seen.add(name);
	}
}
const state = (ch, S, opsz) =>
	data.glyphs[ch].find((s) => s.S === S && s.opsz === opsz && s.corner === 100 && s.ebar === 4);

// The small cut. Below a wordmark height of 24px the font opens every gap between letters and
// changes nothing else; the path data lists that at the font's size masters, which are also where
// its weight masters are — so the weights of the small-cut states are the masters to draw from.
const small = data.glyphs[GLYPHS[0]].filter((s) => s.opsz !== NORMAL && s.corner === 100 && s.ebar === 4);
const sizes = [...new Set(small.map((s) => positive(s.opsz, 'opsz')))].sort((a, b) => a - b);
const weights = [...new Set(small.map((s) => positive(s.S, 'S')))].sort((a, b) => a - b);
if (!sizes.length || weights.length < 2) fail('the path data has no small-cut states to take the masters from');
const same = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-3);
if (!same(weights, MASTERS)) fail(`the weight masters in the path data are ${weights}, not ${MASTERS}`);
if (!same(sizes, SMALL_SIZES)) fail(`the small-cut sizes in the path data are ${sizes}, not ${SMALL_SIZES}`);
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
// Every master has to be a whole outline with the commands of the first one, or a weight drawn
// between two of them would come out with numbers missing.
const glyphs = GLYPHS.map((ch) => {
	let ops = null;
	const at = weights.map((S) => {
		const s = state(ch, S, NORMAL);
		if (!s || !Array.isArray(s.commands) || !s.commands.length) fail(`no outline for ${ch} at S ${S}`);
		const letters = s.commands.map((c) => (Array.isArray(c) && typeof c[0] === 'string' ? c[0] : '?')).join('');
		if (!/^M[MLCZ]*Z$/.test(letters)) fail(`${ch} at S ${S}: an outline runs from M to Z in M L C Z, this one is "${letters}"`);
		if (ops !== null && ops !== letters) fail(`${ch} changes its command structure between weights`);
		ops = letters;
		const nums = [positive(s.advance, `advance of ${ch}`)];
		for (const c of s.commands) {
			if (c.length - 1 !== ARITY[c[0]]) fail(`${ch} at S ${S}: ${c[0]} with ${c.length - 1} numbers`);
			for (const v of c.slice(1)) nums.push(finite(v, `a coordinate of ${ch}`));
		}
		return nums;
	});
	if (new Set(at.map((n) => n.length)).size !== 1) fail(`${ch} has a different count of numbers between weights`);
	return { ch, ops, at };
});

/** Between two masters every number moves in a straight line: that is how the font draws a weight. */
const drawn = (g, S) => {
	const i = Math.max(1, weights.findIndex((v) => v >= S));
	const t = (S - weights[i - 1]) / (weights[i] - weights[i - 1]);
	return g.at[i - 1].map((v, k) => v + (g.at[i][k] - v) * t);
};

// The path data holds every master's outline more than once: the small cut redraws the same letter
// at each of its sizes with only the sidebearing wider. So each master read above has copies to be
// held against — the same numbers, moved sideways by half of what the advance gained. A master
// damaged on its own no longer agrees with them. (What this cannot tell is a master the brand's
// rules themselves drew differently everywhere; that is the brand's design, not damage.)
for (const g of glyphs)
	weights.forEach((S, k) => {
		for (const opsz of sizes) {
			const s = state(g.ch, S, opsz);
			const shift = (s.advance - g.at[k][0]) / 2;
			const nums = Array.isArray(s.commands) ? s.commands.flatMap((c) => c.slice(1)) : [];
			if (!Array.isArray(s.commands) || s.commands.map((c) => c[0]).join('') !== g.ops || nums.length !== g.at[k].length - 1)
				fail(`${g.ch} at S ${S}, opsz ${opsz} does not have the commands of the normal cut`);
			// numbers come in x, y pairs; the path data is rounded to hundredths
			const off = Math.max(...nums.map((v, i) => Math.abs(finite(v, `a number of ${g.ch}`) - (g.at[k][i + 1] + (i % 2 ? 0 : shift)))));
			if (!(off <= 0.05)) fail(`${g.ch} at S ${S} is ${off.toFixed(2)} units from the same letter in the small cut (opsz ${opsz})`);
		}
	});

// The path data also gives the letters at weights between the masters, straight from the brand's
// own drawing rules. Those are not written out, but they are a second opinion on the masters: a
// weight drawn between two masters has to land on what the brand drew there, number for number.
// BETWEEN names the ones this relies on. If the data stops giving one of them the run stops — a
// check that quietly had nothing to compare would vouch for masters nobody looked at.
const BETWEEN = [56, 72];
for (const S of BETWEEN)
	if (!(S > weights[0] && S < weights.at(-1)) || weights.includes(S)) fail(`S ${S} is no longer a weight between the masters ${weights}: nothing to hold them against`);
for (const g of glyphs) {
	const given = data.glyphs[g.ch]
		.filter((s) => s.opsz === NORMAL && s.corner === 100 && s.ebar === 4 && !weights.includes(s.S) && s.S > weights[0] && s.S < weights.at(-1))
		.map((s) => s.S);
	for (const S of new Set([...BETWEEN, ...given])) {
		const s = state(g.ch, S, NORMAL);
		if (!s) fail(`the path data does not draw ${g.ch} at S ${S}, which the masters are held against`);
		const nums = [s.advance, ...(Array.isArray(s.commands) ? s.commands.flatMap((c) => c.slice(1)) : [])];
		const ours = drawn(g, S);
		if (!Array.isArray(s.commands) || s.commands.map((c) => c[0]).join('') !== g.ops || nums.length !== ours.length)
			fail(`${g.ch} at S ${S} does not have the commands of the masters`);
		const off = Math.max(...nums.map((v, k) => Math.abs(finite(v, `a number of ${g.ch} at S ${S}`) - ours[k])));
		if (!(off <= TOLERANCE)) fail(`${g.ch} drawn at S ${S} between its masters is ${off.toFixed(2)} units from the brand's own S ${S}`);
	}
}

// The logo file: one path per letter. It is the same word at the logo weight, so the outlines
// above, drawn at that weight and set side by side, have to trace it — the whole of every
// contour, inner ones too, within TOLERANCE — and have to paint the same ground: a contour that
// runs the other way round lies in the same place and still fills a letter's counter.
const logo = resolve(brand, 'dist/logo/betlab-wordmark-light.svg');
const svg = read(logo);
const box = /viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/.exec(svg);
if (!box) fail('the logo file has no viewBox that starts at 0 0');
const all = [...svg.matchAll(/<path\b[^>]*>/g)];
const paths = [...svg.matchAll(/<path fill="#17181b" d="([Mm][^"]+)"\/>/g)].map((m) => m[1]);
if (paths.length !== WORD.length || all.length !== WORD.length)
	fail(`expected ${WORD.length} ink paths in the logo file and nothing else, found ${paths.length} of ${all.length}`);
const [width, height] = [positive(Number(box[1]), 'logo width'), positive(Number(box[2]), 'logo height')];
if (height !== ascender) fail(`logo box ${height} is not the path data's ${ascender}`);

/** Steps a curve is walked in: close enough that the straight pieces stay well inside TOLERANCE. */
const STEPS = 24;
const curve = (pts, into) => {
	// pts: the start point and the control points, as [x, y] pairs (three for a quadratic, four for a cubic)
	for (let s = 1; s <= STEPS; s++) {
		const t = s / STEPS;
		let level = pts;
		while (level.length > 1) level = level.slice(1).map((p, i) => [level[i][0] + (p[0] - level[i][0]) * t, level[i][1] + (p[1] - level[i][1]) * t]);
		into.push(level[0]);
	}
};
/** A path as closed runs of points. `read` yields [command, numbers] with absolute coordinates. */
const trace = (commands, dx = 0) => {
	const runs = [];
	let run = null;
	let at = [0, 0];
	for (const [c, n] of commands) {
		if (c === 'M') {
			run = [[n[0] + dx, n[1]]];
			runs.push(run);
			at = run[0];
			continue;
		}
		if (!run) fail('a path draws before it moves');
		if (c === 'Z') {
			run.push(run[0]);
			at = run[0];
			continue;
		}
		const pts = [];
		if (c === 'H') pts.push([n[0] + dx, at[1]]);
		else if (c === 'V') pts.push([at[0], n[0]]);
		else for (let i = 0; i < n.length; i += 2) pts.push([n[i] + dx, n[i + 1]]);
		if (c === 'L' || c === 'H' || c === 'V') run.push(pts[0]);
		else curve([at, ...pts], run);
		at = pts.at(-1);
	}
	return runs;
};
const FILE_ARITY = { M: 2, L: 2, H: 1, V: 1, Q: 4, C: 6, Z: 0 };
const readFile = (d) => {
	const commands = [];
	for (const [, c, rest] of d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
		const step = FILE_ARITY[c];
		if (step === undefined) fail(`the logo file uses a path command this does not read: ${c}`);
		const n = (rest.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
		if (n.some((v) => !Number.isFinite(v)) || (step ? n.length % step || !n.length : n.length)) fail(`the logo file has a malformed ${c}`);
		if (!step) commands.push([c, []]);
		// a command letter may be followed by several sets of numbers; after an M the rest are lines
		for (let i = 0; i < n.length; i += step) commands.push([c === 'M' && i ? 'L' : c, n.slice(i, i + step)]);
	}
	return commands;
};
const readDrawn = (g, nums) => {
	const commands = [];
	let k = 1;
	for (const c of g.ops) {
		commands.push([c, nums.slice(k, k + ARITY[c])]);
		k += ARITY[c];
	}
	return commands;
};
/** How far a point lies from the lines of `runs`. */
const distance = (runs, px, py) => {
	let near = Infinity;
	for (const run of runs)
		for (let i = 1; i < run.length; i++) {
			const [x0, y0] = run[i - 1];
			const [x1, y1] = run[i];
			const [ux, uy] = [x1 - x0, y1 - y0];
			const len = ux * ux + uy * uy;
			const t = len ? Math.min(1, Math.max(0, ((px - x0) * ux + (py - y0) * uy) / len)) : 0;
			near = Math.min(near, Math.hypot(px - (x0 + ux * t), py - (y0 + uy * t)));
		}
	return near;
};
/** The farthest any point of `a` lies from the lines of `b`. */
const reach = (a, b) => {
	let far = 0;
	for (const run of a) for (const [px, py] of run) far = Math.max(far, distance(b, px, py));
	return far;
};
/** How many times the contours wind round a point. Both the logo file and the page paint where it is not zero. */
const winding = (runs, px, py) => {
	let turns = 0;
	for (const run of runs)
		for (let i = 1; i < run.length; i++) {
			const [x0, y0] = run[i - 1];
			const [x1, y1] = run[i];
			const side = (x1 - x0) * (py - y0) - (px - x0) * (y1 - y0);
			if (y0 <= py) {
				if (y1 > py && side > 0) turns++;
			} else if (y1 <= py && side < 0) turns--;
		}
	return turns;
};
/**
 * Whether two sets of contours paint the same ground. The count of turns round a point changes
 * only on crossing a contour, so every painted or unpainted region lies along some contour: walk
 * all of them, of both sets, and ask on each side, a little way off, whether the two paint there.
 * The count itself is taken — not the way round a contour goes — so a contour that doubles back on
 * itself, or runs round twice, is seen for what it paints. What it cannot see is ground thinner
 * than twice OFF, which is inside what TOLERANCE lets the outlines differ by anyway.
 * Returns a point where they differ, or nothing.
 */
const OFF = TOLERANCE * 2;
const STRIDE = 8;
const differs = (a, b) => {
	let [asked, clear] = [0, 0];
	for (const runs of [a, b])
		for (const run of runs)
			for (let i = 1; i < run.length; i++) {
				const [x0, y0] = run[i - 1];
				const [ux, uy] = [run[i][0] - x0, run[i][1] - y0];
				const len = Math.hypot(ux, uy);
				if (!len) continue;
				const pieces = Math.ceil(len / STRIDE);
				for (let k = 0; k < pieces; k++) {
					const t = (k + 0.5) / pieces;
					for (const way of [1, -1]) {
						const [px, py] = [x0 + ux * t + (-uy / len) * OFF * way, y0 + uy * t + (ux / len) * OFF * way];
						asked++;
						// too near an outline of either to say which side of both it is on
						if (distance(a, px, py) <= TOLERANCE * 1.25 || distance(b, px, py) <= TOLERANCE * 1.25) continue;
						clear++;
						if ((winding(a, px, py) !== 0) !== (winding(b, px, py) !== 0)) return [px, py];
					}
				}
			}
	// corners and near-touching outlines drop some points; if most are dropped nothing was compared
	if (!(clear >= asked * 0.8 && clear >= 200)) fail(`only ${clear} of ${asked} points were clear of the outlines: what they paint could not be compared`);
	return null;
};
/**
 * Whether a set of contours is a sound letter on its own: every stretch of every contour is an edge
 * between painted and unpainted ground, wound round once. A contour that runs the wrong way, runs
 * over itself or runs round twice fails this, at whatever weight — which matters for the masters
 * the logo file cannot vouch for (it is drawn between two of them only).
 * Returns a point where it is not, or nothing.
 */
const unsound = (runs) => {
	let [asked, clear] = [0, 0];
	for (const run of runs)
		for (let i = 1; i < run.length; i++) {
			const [x0, y0] = run[i - 1];
			const [ux, uy] = [run[i][0] - x0, run[i][1] - y0];
			const len = Math.hypot(ux, uy);
			if (!len) continue;
			const pieces = Math.ceil(len / STRIDE);
			for (let k = 0; k < pieces; k++) {
				const t = (k + 0.5) / pieces;
				const [mx, my] = [x0 + ux * t, y0 + uy * t];
				const sides = [1, -1].map((way) => [mx + (-uy / len) * OFF * way, my + (ux / len) * OFF * way]);
				asked++;
				if (sides.some(([px, py]) => distance(runs, px, py) <= TOLERANCE * 1.25)) continue;
				clear++;
				const turns = sides.map(([px, py]) => Math.abs(winding(runs, px, py))).sort();
				if (turns[0] !== 0 || turns[1] !== 1) return [mx, my];
			}
		}
	if (!(clear >= asked * 0.8 && clear >= 100)) fail(`only ${clear} of ${asked} points were clear of the outlines: the contours could not be checked`);
	return null;
};
/** The way round a closed run goes: the sign of its area. */
const turn = (run) => {
	let twice = 0;
	for (let i = 1; i < run.length; i++) twice += run[i - 1][0] * run[i][1] - run[i][0] * run[i - 1][1];
	return Math.sign(twice);
};
// Every master on its own, and its contours running the same way round at every weight: between
// two masters each number moves in a straight line, which only draws a letter if they agree.
for (const g of glyphs) {
	const ways = g.at.map((nums, k) => {
		const runs = trace(readDrawn(g, nums));
		const at = unsound(runs);
		if (at) fail(`${g.ch} at S ${weights[k]} is not a sound outline at ${at.map((v) => v.toFixed(1))}: a contour runs the wrong way round or over itself`);
		return runs.map(turn).join();
	});
	if (new Set(ways).size !== 1) fail(`${g.ch} has a contour that runs a different way round between weights`);
}

// Between two masters. Each may be a sound letter and the weight between them still collapse: it
// is drawn point by point, so the two have to pair up point for point — a master whose contour
// starts somewhere else, say, does not. Told three ways, none of which trusts the pairing itself:
// no point moves much farther than the two outlines are apart; the outline drawn part of the way
// lies that part of the way between them; and it is a sound letter too.
const apart = (a, b) => Math.max(reach(a, b), reach(b, a));
for (const g of glyphs)
	for (let i = 1; i < weights.length; i++) {
		const [from, to] = [g.at[i - 1], g.at[i]];
		const [a, b] = [trace(readDrawn(g, from)), trace(readDrawn(g, to))];
		const gap = apart(a, b);
		const span = `${g.ch} between S ${weights[i - 1]} and S ${weights[i]}`;
		let move = 0;
		for (let k = 1; k + 1 < from.length; k += 2) move = Math.max(move, Math.hypot(to[k] - from[k], to[k + 1] - from[k + 1]));
		if (move > gap * 1.5 + TOLERANCE)
			fail(`${span}: a point moves ${move.toFixed(1)} units where the outlines are ${gap.toFixed(1)} apart, so the two do not pair up point for point`);
		for (const t of [0.25, 0.5, 0.75]) {
			const mid = trace(readDrawn(g, from.map((v, k) => v + (to[k] - v) * t)));
			const [da, db] = [apart(mid, a), apart(mid, b)];
			if (da > gap * t * 1.25 + TOLERANCE || db > gap * (1 - t) * 1.25 + TOLERANCE)
				fail(`${span}: the outline drawn ${t * 100}% of the way lies ${da.toFixed(1)} and ${db.toFixed(1)} units from them, not between them`);
			const at = unsound(mid);
			if (at) fail(`${span}: the outline drawn ${t * 100}% of the way is not a sound letter at ${at.map((v) => v.toFixed(1))}`);
		}
	}

let x = 0;
let worst = 0;
[...WORD].forEach((ch, i) => {
	const g = glyphs[GLYPHS.indexOf(ch)];
	const nums = drawn(g, LOGO_WEIGHT);
	const [file, ours] = [trace(readFile(paths[i])), trace(readDrawn(g, nums), x)];
	const name = `letter ${i + 1} (${ch})`;
	if (file.length !== ours.length) fail(`${name} has ${ours.length} contours, the logo file ${file.length}`);
	const taken = new Set();
	ours.forEach((run) => {
		// the contour of the logo file this one traces: the nearest, and no other of ours may claim it
		let [match, off] = [-1, Infinity];
		file.forEach((other, j) => {
			const d = Math.max(reach([run], [other]), reach([other], [run]));
			if (d < off) [match, off] = [j, d];
		});
		if (!(off <= TOLERANCE)) fail(`${name} lies ${off.toFixed(2)} units off the logo file`);
		if (taken.has(match)) fail(`${name} draws two contours where the logo file has one`);
		taken.add(match);
		worst = Math.max(worst, off);
	});
	const at = differs(ours, file);
	if (at)
		fail(`${name} paints differently from the logo file at ${at.map((v) => v.toFixed(1))}: a contour runs the wrong way round or over itself, so a counter fills or the letter empties`);
	x += nums[0];
});
if (Math.abs(x - width) > 0.01) fail(`the letters add up to ${x}, the logo file is ${width} wide`);

// Which revision the outlines come from. dist/ is not tracked, so this is the checkout's HEAD as
// it stands: the checkout must be clean (nothing changed, nothing new that is not ignored), and
// neither file read here may be older than that revision.
let commit = '';
try {
	const git = (...args) => execFileSync('git', ['-C', brand, ...args], { encoding: 'utf8' }).trim();
	commit = git('rev-parse', '--short', 'HEAD');
	if (git('status', '--porcelain')) fail('the brand checkout has changes that are not checked in');
	const since = Number(git('log', '-1', '--format=%ct'));
	for (const f of [logo, pathsFile])
		if (statSync(f).mtimeMs / 1000 < since) fail(`${f} is older than the checked-out revision: build the brand repository again`);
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
console.log(
	`${out}\n  brand ${commit} · masters ${weights.join(' ')} · logo ${width} × ${height} at S ${LOGO_WEIGHT}, traced within ${worst.toFixed(2)} units · small cut ${JSON.stringify(smallCut)}`
);
