// What forty people of one office say about its air, and what can be known from it: twice a day each of them says whether
// it is too cold, fine or too warm. Everybody has a temperature of their own, a whole number of °C, and is fine as far as
// REACH to either side of it; nobody sees it, it is worked out from the answers (Bayes), for everybody at once, since how
// warm most of them like it is learnt along with it. The office is made up: its people are drawn so that at the best
// single temperature about one in four is not comfortable, as in the votes of offices in summer.
import { mix } from './math.js';

export const PEOPLE = 40;
/** the temperatures somebody may like, °C, and how far to either side of theirs they are fine */
export const LEAST = 19;
export const KINDS = 12;
export const REACH = 2;
/** the lowest and the highest the air can be set to */
export const LOW = 20;
export const HIGH = 29;
/** what it is set to, and who has said that it is too warm like that, before anybody was asked */
export const NOW = 23;
const SAID = [11, 34];
export const complained = (who: number) => SAID.includes(who);

/** the air each time they were asked; the first time as it is now */
export const AIR = [23, 24, 25, 26, 24, 23, 26, 27, 25, 22, 24, 27, 28, 25, 23, 26, 22, 27, 24, 28] as const;
export const TIMES = AIR.length;
/** what everybody said each time: - too cold, 0 fine, + too warm */
const VOTES = [
	'0-0--0000--+000--0-0--00-00000-000+-0-00',
	'0000000++0-+0000-000-000-0000--+00+-0-00',
	'+00000+0+-0+00+0-000000000000--000+-0000',
	'00+000+0+00+0+00-00000+00+00000000+00000',
	'0-00-000+--+000--00--000-0000--000+-0-00',
	'0-0--0000--+0000-000-000-0-00--000+-0-00',
	'+0+000+0+00+0++0-+0000+0-+0000-000+0+000',
	'+0+000+++00++++0-+0000++0+00000+0++0+0+0',
	'00+000++---+0+00-0000000-+000--000+0+-00',
	'0-0---000--+000--0----0--+-----0-00-0-0-',
	'0-0000+000-+0000-0000000-0000--0+0+-0-00',
	'+0+000+++00++++0-0+000+00+0+00000++0+00+',
	'+0+000++++0++++00++00+++0+00+00++++0+0+0',
	'+0+00000+00+0+00-0000000-+00000000+-+-00',
	'000--0000--0000--00--000-0000--0-0+-0-00',
	'+0+000+++00+0++0-00000+00+00000000+00000',
	'0-----000--0000--0----00-00----0-0+-0-0-',
	'+0+00++++00++++0-+000++00+00+0000++0+0+0',
	'00+000000--+000--0-00000-+000--000+-0000',
	'+0++0++++00+++++++000+++0++++00+0++++0++'
];
/** -1 too cold, 0 fine, 1 too warm */
export type Feels = -1 | 0 | 1;
export const vote = (time: number, who: number): Feels => ('-0+'.indexOf(VOTES[time][who]) - 1) as Feels;
/** how somebody who likes `like` feels in air of `air` */
export const feels = (like: number, air: number): Feels => (like > air + REACH ? -1 : like < air - REACH ? 1 : 0);

/** by how much a liking changes from one time to the next (°C), how many taps are mistakes, how far apart people's
 *  likings lie (°C) */
const VARIES = 0.7, SLIP = 0.02, SPREAD = 2.1;
const under = (x: number): number => {
	if (x < 0) return 1 - under(-x);
	const z = x / Math.SQRT2, t = 1 / (1 + 0.3275911 * z);
	return 1 - 0.5 * ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z);
};
/** how likely each answer is from somebody who likes `like`: fine is up to half a degree past their reach */
const says = (air: number, like: number, what: Feels) => {
	const cold = under((like - REACH - 0.5 - air) / VARIES), warm = under((air - like - REACH - 0.5) / VARIES);
	return mix(what < 0 ? cold : what ? warm : 1 - cold - warm, 1 / 3, SLIP);
};
const kinds = Array.from({ length: KINDS }, (_, k) => LEAST + k);
/** what most of them may like: around 24 °C, give or take one; and how likings lie around each of these */
const mids = Array.from({ length: 25 }, (_, i) => 21 + 0.25 * i);
const among = mids.map((m) => {
	const v = kinds.map((c) => under((c + 0.5 - m) / SPREAD) - under((c - 0.5 - m) / SPREAD)), all = v.reduce((a, b) => a + b);
	return v.map((p) => p / all);
});

/** by how many people, at the least and at the most as far as nine times in ten, and how many most likely on average */
export type Span = { lo: number; hi: number; mean: number };
export type Known = {
	/** how likely each of them likes each temperature: `of[who * KINDS + kind]` */
	of: Float32Array;
	/** the temperature each of them likes most likely */
	like: number[];
	/** by the air (LOW … HIGH) and by how they feel (cold, fine, warm) how many there may be */
	spans: Span[][];
	/** the same of those who stand where they are most likely to belong */
	stand: number[][];
	/** the airs in which the most are fine, or hardly fewer */
	best: number;
	good: number[];
};
const had = new Map<number, Known>();
/** what is known once everybody has been asked `times` times */
export function known(times: number): Known {
	const was = had.get(times);
	if (was) return was;
	const goes = Array.from({ length: PEOPLE }, (_, i) =>
		kinds.map((c) => {
			let p = complained(i) ? says(NOW, c, 1) : 1;
			for (let h = 0; h < times; h++) p *= says(AIR[h], c, vote(h, i));
			return p;
		})
	);
	const fit = among.map((a) => goes.map((g) => a.reduce((s, p, k) => s + p * g[k], 0))), log = mids.map((m, j) => fit[j].reduce((s, p) => s + Math.log(p), -((m - 24) ** 2) / 2)), top = Math.max(...log);
	const w = log.map((l) => Math.exp(l - top)), all = w.reduce((a, b) => a + b), of = new Float32Array(PEOPLE * KINDS);
	w.forEach((p, j) => goes.forEach((g, i) => g.forEach((q, k) => (of[i * KINDS + k] += ((p / all) * among[j][k] * q) / fit[j][i]))));
	const like = goes.map((_, i) => {
		let at = 0;
		for (let k = 1; k < KINDS; k++) if (of[i * KINDS + k] > of[i * KINDS + at]) at = k;
		return LEAST + at;
	});
	// what somebody has just said of the air as it is, holds for it as it is, and all the more past it
	const told = (i: number, air: number): Feels | undefined => {
		if (times > 1) return;
		if (complained(i)) return air >= NOW ? 1 : undefined;
		const v = times ? vote(0, i) : undefined;
		return v === undefined || (v ? (air - NOW) * v < 0 : air !== NOW) ? undefined : v;
	};
	const airs = Array.from({ length: HIGH - LOW + 1 }, (_, a) => LOW + a), three = [-1, 0, 1] as const;
	const spans = airs.map((air) =>
		three.map((f) => {
			// how many of them there are: one person after another, for each of the places the middle may be at
			const chance = new Float64Array(PEOPLE + 1);
			w.forEach((p, j) => {
				if (p < 1e-5) return;
				const d = new Float64Array(PEOPLE + 1);
				d[0] = 1;
				for (let i = 0; i < PEOPLE; i++) {
					let q = 0;
					const own = told(i, air);
					if (own !== undefined) q = own === f ? 1 : 0;
					else {
						for (let k = 0; k < KINDS; k++) if (feels(LEAST + k, air) === f) q += among[j][k] * goes[i][k];
						q /= fit[j][i];
					}
					for (let n = i + 1; n > 0; n--) d[n] = d[n] * (1 - q) + d[n - 1] * q;
					d[0] *= 1 - q;
				}
				for (let n = 0; n <= PEOPLE; n++) chance[n] += (p / all) * d[n];
			});
			let sum = 0, mean = 0, lo = -1, hi = -1;
			chance.forEach((p, n) => {
				sum += p;
				mean += n * p;
				if (lo < 0 && sum >= 0.05) lo = n;
				if (hi < 0 && sum >= 0.95) hi = n;
			});
			return { lo, hi, mean };
		})
	);
	const stand = airs.map((air) => three.map((f) => like.filter((l) => feels(l, air) === f).length));
	const mean = spans.map((s) => s[1].mean), most = Math.max(...mean);
	const out = { of, like, spans, stand, best: LOW + mean.indexOf(most), good: airs.filter((_, a) => mean[a] >= most - 1) };
	had.set(times, out);
	return out;
}

/** how much electricity the cooling takes against what it takes now: 4.7 % less with every degree up, 6.5 % more with
 *  every degree down (Korea Energy Agency, May 2020) */
export const power = (air: number) => (air > NOW ? 0.953 ** (air - NOW) : 1.065 ** (NOW - air));
