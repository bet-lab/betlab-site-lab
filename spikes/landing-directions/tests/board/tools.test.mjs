// The registration tools (scripts/board/) that work without a browser: the pace a recording scrolls at, and the
// pictures made from it.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { paceOf } from '../../scripts/board/pace.mjs';
import { makeStills } from '../../scripts/board/stills.mjs';

/** Where a pace is at a share of the first scroll. */
const at = (pace, share) => {
	const i = Math.max(1, pace.findIndex(([a]) => a >= share));
	const [[a0, b0], [a1, b1]] = [pace[i - 1], pace[i]];
	return b0 + ((share - a0) / (a1 - a0)) * (b1 - b0);
};

test('pace: the same place of a page in two windows, though its text is longer in one', () => {
	// Four screens of scenes, then a text of two screens in the first window and of three in the second.
	const first = { length: 5, blocks: [[0, 4], null, [4, 6]] };
	const second = { length: 6, blocks: [[0, 4], null, [4, 7]] };
	const pace = paceOf(first, second);
	assert.deepEqual([pace[0], pace.at(-1)], [[0, 0], [1, 1]]);
	// Through the scenes, screen for screen; then the text's own top and bottom.
	for (const [scrolled, there] of [[1, 1], [2.5, 2.5], [3.2, 3.2], [5, 6]]) {
		const got = at(pace, scrolled / first.length) * second.length;
		assert.ok(Math.abs(got - there) <= 0.15, `${scrolled} → ${got}, not ${there}`);
	}
	for (let i = 1; i < pace.length; i++) assert.ok(pace[i][0] > pace[i - 1][0] && pace[i][1] >= pace[i - 1][1]);
	// Evenly where the pages are the same, or cannot be told apart, or do not scroll.
	const even = [[0, 0], [1, 1]];
	assert.deepEqual(paceOf(first, first), even);
	assert.deepEqual(paceOf(first, { length: 6, blocks: [[0, 4]] }), even);
	assert.deepEqual(paceOf({ length: 0, blocks: [] }, { length: 0, blocks: [] }), even);
});

const without = spawnSync('ffmpeg', ['-version']).status === 0 && spawnSync('ffprobe', ['-version']).status === 0 ? false : 'no ffmpeg here';
test('stills: each of the twelve pictures is the middle of its part of the recording', { skip: without }, async () => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'board-stills-'));
	try {
		// Its brightness is its time: 18 steps a second, from 16.
		const clip = path.join(dir, 'clip.mp4');
		execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'nullsrc=s=96x54:r=10:d=12,geq=lum=16+18*T:cb=128:cr=128', '-pix_fmt', 'yuv420p', clip]);
		const seconds = await makeStills(clip, dir);
		assert.ok(Math.abs(seconds - 12) < 0.05, `${seconds} s`);
		for (const strip of ['clip.strip.jpg', 'clip.strip-wide.jpg']) {
			// (in two steps: ffmpeg averages no more than some hundred pixels at once)
			const each = 'scale=1200:1:flags=area,scale=12:1:flags=area';
			const shown = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', path.join(dir, strip), '-vf', each, '-pix_fmt', 'gray', '-f', 'rawvideo', '-']);
			assert.equal(shown.length, 12);
			// (a picture's black is 0 and its white 255, a video's 16 and 235)
			const times = [...shown].map((v) => (v * 219) / 255 / 18);
			times.forEach((t, i) => assert.ok(Math.abs(t - (i + 0.5)) < 0.16, `${strip}, picture ${i + 1}: ${t.toFixed(2)} s`));
		}
		assert.ok(fs.existsSync(path.join(dir, 'clip.thumb.jpg')));
		assert.deepEqual(fs.readdirSync(dir).filter((n) => n.startsWith('.')), []);
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});
