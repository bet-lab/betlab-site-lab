// The opening frame as the office of ?open=j3b, its light now on people's bodies and nowhere else
// (`?open=j6b`, `?open=j6c`, `?open=j6d`). Everyone in the room is cut out of the film along their own edge, frame by
// frame: hair, the gap between two legs, the arm of a chair in front of a hip. Inside that edge a person takes
// the colour of their predicted mean vote (open-j3b.ts: blue through white to red); nothing is drawn round it.
// Someone who walks in front of another covers them, colour and all.
//
// First the colour comes over the whole room, so that one room is seen to be warm for some and cool for
// others. Then the room goes dark but for one person, who keeps the light the room had, and a few words say
// why they feel as they do; the light passes from one to the next, and comes back over the room at the end.
// j6b says it on a small card of faint glass with the scale under it, j6c in one line, j6d in as many words as j6b with
// no card: they lie on the picture, the scale is the line they stand on (or hang from), and the line to the person leaves
// it at the person's own mark. The words stand on the ceiling or on bare floor, never on another person, and one fine
// line joins them to the person.
//
// Where the page's scroll tells the story (story.ts, `?by=scroll`: j6d) it is the page that goes from one person to the
// next, and each stays for as long as it stays: STORY. The film goes round meanwhile, and the room keeps its light, since
// someone may be reading: at the seam the picture of the moment before lies over the frame and goes by degrees (PAST).
// Those who walk by meanwhile pass in front of the words. A window that shows a part of the room moves across it to each of
// them (View), from the windows on into the room.
//
// The model is ?open=j3's (its room, the sun, the ceiling slot's fall of air, Fanger's PMV), run for each of
// the people cut out here (open-j6-people.ts): their clothing, the sun on them and the slot's air as read off
// the film the same way, and their activity as they move, so that one who rises from her desk and walks off
// feels warmer as she goes.
//
// The tour keeps the film's time: TOUR loops of it, each person's turn at the same place in the film every
// time. So it is known beforehand who stands where while someone is shown (BUSY, open-j6-people.ts), and the
// film's own seam, where its walkers step out and in again, falls between two turns, no one lit and no words
// up: the room takes a breath there, half a second darker, and the change is made inside it (SEAM). Who is shown and
// where the words stand are two questions: where the words have no place the one shown keeps the light all the
// same, and a line of the panel says it (ReadoutJ6.svelte). A turn no one can take at some size (the frame leaves
// them out) is given to the whole room in its colour. Where no film plays, or it has stopped, the picture stands at
// the loop's first frame, and only those who sit there take turns, by the clock.
//
// Files (own/open-j6…, MEDIA.md): the photograph and plates as ?open=j3b's; the film holds, one under
// another, the picture (1920 × 680), the people's matte at the same size, and two rows of two panels at half of
// it: each one's PMV (0.5 + PMV / 6) and who they are (the people of the tour and all who walk, by level), both
// carried past the body's edge so that only the matte draws that edge; how far a pixel is hair, and how far it is
// skin. `-c.png` holds where the low sun falls in the room and where the ceiling's slot is. `-k.png` holds the loop's first frame as numbers, two pictures one under the other: the matte, whose place
// it is among those who sit, and among all (by NUM levels a person); hair, skin and the PMV.
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { pmv } from '../physics.js';
import { U, clamp, type Office, type Reading, type Run } from '../types.js';
import { UPRIGHT } from '../upright.js';
import { canvasSize, canvasTexture, pictureOf, real } from './open-own.js';
import { JET, SUN_DTR } from './open-j2.js';
import { COMFORT, OPEN_J3_INK, ROOM, SCALE, signed, toAxis, within, type Inputs } from './open-j3.js';
import { LAB, OPEN, RAMP_B, cssB, dotB } from './open-j3b.js';
import { BUSY, CHAIRS, IDS, LOOP, MARKS, NUM, PEOPLE, SPAN, STRIDE, WALK } from './open-j6-people.js';
import { MOVING, SITTING } from './open-j6-bodies.js';
import { openJ6HeldAlt, openJ6SeatedAlt, openJ6ToldAlt } from './open-j6-alt.js';

export type J6 = 'j6b' | 'j6c' | 'j6d';

// ---------------------------------------------------------------------------------------------------- the people

const CHAIR = 0.1;
/** A value of a person's at a step of the loop, between the entries it was read at. */
const at = (v: number | readonly number[], s: number) => {
	if (typeof v === 'number') return v;
	const x = s / STRIDE;
	const k = Math.min(Math.floor(x), v.length - 1);
	return v[k] + (v[Math.min(k + 1, v.length - 1)] - v[k]) * clamp(x - k);
};
const inputsAt = (i: number, s: number): Inputs => {
	const p = PEOPLE[i];
	const met = at(p.met, s);
	return {
		ta: ROOM.ta - JET.dt * p.jet,
		tr: ROOM.tr + SUN_DTR * p.sun,
		v: ROOM.v + JET.dv * p.jet + 0.3 * Math.max(met - 1, 0),
		rh: ROOM.rh,
		met,
		clo: p.clo + (p.seat && met < 1.3 ? CHAIR : 0)
	};
};
const voteOf = (x: Inputs) => pmv(x.ta, x.tr, x.v, x.rh, x.met, x.clo);
/** Each person's PMV through the loop: one value, or for those who move one at each entry of their activity. */
const VOTE: (number | readonly number[])[] = PEOPLE.map((p, i) =>
	typeof p.met === 'number' ? voteOf(inputsAt(i, 0)) : p.met.map((_, k) => voteOf(inputsAt(i, k * STRIDE)))
);
const voteAt = (i: number, s: number) => at(VOTE[i], s);

// ------------------------------------------------------------------------------------------------------ the tour

/** Seconds of one loop of the film, and how many loops the tour takes. */
const LOOP_S = LOOP.steps / 24;
const TOUR = 4;
/** The turns: when each starts and ends (seconds into the tour), and who may take it: the first of them the
 *  frame shows, with room for their words (indices into MARKS). Before the first and after the last the whole
 *  room is lit. */
const TURNS = BUSY.turns;
/** Where the loop of film is joined to its own beginning, seconds into it: those who walk are changed for one
 *  another in one step of it, halfway between the first two (none of them is ever half there), and the room is at
 *  its darkest from the one to the other. */
const SEAM = { from: 7.15, to: 7.34, fall: 0.18, rise: 0.22 } as const;
/** The seam where the page's scroll tells the story: the picture is taken as it is from here on, a few frames before it, and
 *  lies over the frame while its walkers are changed; after that it goes, over so long (s). */
const PAST = { from: 7.05, over: 0.6 } as const;
/** When, in every loop, the last turn before the seam is over. */
const LAST = Math.max(...TURNS.map((t) => t.to % LOOP_S));
/** The room has its light back from here on, once the last turn is over (seconds into the tour). */
const REST = TOUR * LOOP_S - 0.12;
/** Where no film plays the picture is the loop's first frame: the turns of those who sit there (into TURNS), by
 *  the clock, each FROZEN_S long, after and before a while of the whole room. */
const SEATED = ['sun', 'slot', 'calm', 'most'].map((how) => TURNS.findIndex((t) => MARKS[t.who[0]].how === how));
const FROZEN_S = 4.4;
const FROZEN_FROM = 3.2;
const FROZEN_TOUR = FROZEN_FROM + SEATED.length * FROZEN_S + 1.6;
/** Where the page's scroll tells the story: the turns it goes through (into TURNS; the second of two where the first has
 *  nowhere for its words), from the windows into the room, and how much of it the whole room has at its end. The first has the light from the top of the page on, FIRST_S after the colour has come over the room. Where
 *  the picture stands still they are SEATED. */
const turnOf = (how: string) => TURNS.findIndex((t) => MARKS[t.who[0]].how === how);
const STORY = [['sun'], ['rise', 'walk'], ['calm'], ['slot']].map((hows) => hows.map(turnOf));
const END = 0.12;
const FIRST_S = 0.9;
/** The turn that takes the whole of a loop, from one seam to the next: hers who gets up. Told by the scroll, each does. */
const WHOLE = TURNS.reduce((a, t, i) => (t.to - t.from > TURNS[a].to - TURNS[a].from ? i : a), 0);
/** With motion reduced the frame holds one turn: the first of these someone can take (the one in the sun). */
const HELD = [SEATED[0], SEATED[3], SEATED[1], SEATED[2]];

/** How much of the room's light is left round the one shown, and how much of their colour the others keep. */
const DIM = 0.76;
const FAINT = 0.55;
/** How much of someone's width the frame is to show for them to take their colour (from none of it to all). */
const SHOWN = [0.5, 0.62] as const;
/** The turns that tell of the sun: it stays on the floor and the desks. */
const BY_SUN = ['sun', 'most'];
/** Seconds: the light passing from one person to the next, and going from the last before a seam; the colour coming
 *  over the room, and leaving it. */
const PASS = 0.5;
const OUT = 0.22;
const COME = 1.7;
const LEAVE = 0.55;
/** Seconds the bare film runs before the colour first comes. */
const BEAT = 0.4;
/** Without a film that moves, the tour goes by the clock after this long. */
const ALONE = 7;
/** A film that has moved and stops (it is slow to come, or will not go on): after so long the seam's dark is lifted, and
 *  after so long the picture goes back to the loop's first frame, as where no film plays, until the film goes on. */
const STUCK = 1;
const STOPPED = 3;
/** How much of its light the room has at the darkest of the seam's breath. */
const BREATH = 0.16;

// ----------------------------------------------------------------------------------------------------- the words

/** A vote as it is written: to one place, as fine as the prediction is. */
const vote1 = (v: number) => (Math.abs(v) < 0.05 ? '0.0' : `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(1)}`);
type Say = { ask: string; why: readonly string[]; line: string; brief?: string };
const deg = (v: number) => `${Math.round(v)} °C`;
/** How many times as fast as elsewhere in the room the air is where someone sits (their own moving apart). */
const fast = (x: Inputs) => ((x.v - 0.3 * Math.max(x.met - 1, 0)) / ROOM.v).toFixed(0);
/** What is asked and answered of each: `sun`, by the windows; `walk`, one walking; `slot`, under the ceiling's
 *  air; `rise`, she who gets up and walks; `most`, the warmest in the room; `calm`, one within the comfort
 *  range. The figures are the model's. What is said holds for the whole of a turn (she who gets up is at her desk
 *  when hers begins). `brief`: the line, where it is too long for the panel. */
const SAY: Record<string, (x: Inputs) => { en: Say; ko: Say }> = {
	sun: (x) => ({
		en: {
			ask: 'Why so warm?',
			why: [`The low sun falls straight on this desk, like`, `a room with every wall at ${deg(x.tr)}.`],
			line: 'Warm in the low sun'
		},
		ko: {
			ask: '왜 따뜻할까?',
			why: [`창으로 드는 햇볕을 직접 받아`, `사방 벽이 ${deg(x.tr)}인 방에 있는 셈이다.`],
			line: '창가 햇볕을 받아 따뜻하다'
		}
	}),
	slot: (x) => ({
		en: {
			ask: 'Why so cool?',
			why: [`Air from the ceiling vent falls right here,`, `${(ROOM.ta - x.ta).toFixed(0)} °C cooler and ${fast(x)} times as fast as elsewhere.`],
			line: 'Cool under the ceiling vent'
		},
		ko: {
			ask: '왜 서늘할까?',
			why: [`천장 송풍구에서 바람이 바로 내려온다.`, `주변보다 온도는 ${(ROOM.ta - x.ta).toFixed(0)} °C 낮고 속도는 ${fast(x)}배다.`],
			line: '천장 송풍구 바람에 서늘하다'
		}
	}),
	rise: (x) => ({
		en: {
			ask: 'What does walking change?',
			why: [`Up and walking, a body gives off`, `${(x.met / 1.1).toFixed(1)} times the heat it does sitting.`],
			line: 'Warmer once up and walking'
		},
		ko: {
			ask: '걸으면 무엇이 달라질까?',
			why: [`일어나 걸으면 몸이 내는 열이`, `앉아 있을 때의 ${(x.met / 1.1).toFixed(1)}배가 된다.`],
			line: '일어나 걸으면 더 따뜻해진다'
		}
	}),
	walk: (x) => ({
		en: {
			ask: 'And someone on the move?',
			why: [`Walking, the body makes ${(x.met / 1.1).toFixed(1)} times the heat`, `of someone at a desk, so the same air feels warmer.`],
			line: 'Warmer while walking'
		},
		ko: {
			ask: '걷는 사람은 어떨까?',
			why: [`몸이 내는 열이 앉은 사람의 ${(x.met / 1.1).toFixed(1)}배라서`, `같은 공기도 더 따뜻하게 느낀다.`],
			line: '걷는 동안은 더 따뜻하게 느낀다'
		}
	}),
	most: () => ({
		en: {
			ask: 'Who feels warmest in this room?',
			why: [`The sun reaches this desk, and a thick`, `sweater lets less of the body’s heat out.`],
			line: 'Feels warmest here: a sunny desk, a thick sweater',
			brief: 'Warmest: sun, a thick sweater'
		},
		ko: {
			ask: '이 방에서 가장 따뜻하게 느끼는 사람은?',
			why: [`햇볕이 드는 자리에서`, `두꺼운 스웨터까지 입어 열이 덜 빠진다.`],
			line: '햇볕 드는 자리에 두꺼운 스웨터, 이 방에서 가장 따뜻하게 느낀다',
			brief: '볕과 두꺼운 스웨터로 가장 따뜻하다'
		}
	}),
	calm: () => ({
		en: {
			ask: 'Why just right?',
			why: [`No sun, no draught, and a padded vest`, `keeps in the heat of sitting still.`],
			line: 'Just right in a padded vest'
		},
		ko: {
			ask: '왜 딱 좋을까?',
			why: [`햇볕도 바람도 닿지 않고`, `패딩 조끼가 몸의 온기를 지켜 준다.`],
			line: '패딩 조끼 덕분에 딱 좋다'
		}
	})
};
/** What a turn says of a person: by what sets them apart, at the height of their turn. */
const sayOf = (m: number, turn: number): { en: Say; ko: Say } => {
	const { who, how } = MARKS[m];
	const t = TURNS[turn];
	// the figures of one who moves: their most active within the turn
	let best = 0;
	let most = -1;
	for (let s = 0; s < 24; s++) {
		const q = stepAt(t.from + ((t.to - t.from) * (s + 0.5)) / 24);
		const met = at(PEOPLE[who].met, q);
		if (met > most) [most, best] = [met, q];
	}
	return SAY[how](inputsAt(who, best));
};
const ENDS = { en: ['Cold', 'Hot'], ko: ['추움', '더움'] } as const;
const SCALE_SAY = { en: 'Predicted mean vote', ko: '예측 온열감 PMV' } as const;
const SHORT_SAY = { en: 'PMV', ko: 'PMV' } as const;
/** What the colours mean, in a line, where the panel has no room for the scale. */
const KEY = { en: ['Cool', 'Comfortable', 'Warm'], ko: ['서늘', '쾌적', '따뜻'] } as const;
/** What the frame says of someone, as it is read out. */
const heard = (look: J6, say: Say, v: number, l: Lang) => `${look !== 'j6c' ? `${say.ask} ${say.why.join(' ')}` : `${say.line}.`} ${SCALE_SAY[l]} ${vote1(v)}`;
const PANEL = {
	en: { title: 'Thermal sensation of everyone in this office, as predicted mean vote (PMV)', ask: 'Comfortable right now?', of: (a: number, b: number) => ['', `${a}`, ` of ${b}`], cold: 'Cold', ok: 'Comfortable', hot: 'Hot' },
	ko: { title: '이 사무실 사람마다의 예측 온열감(PMV)', ask: '지금 몇 명이 쾌적하게 느낄까?', of: (a: number, b: number) => [`${b}명 중 `, `${a}명`, ''], cold: '추움', ok: '쾌적', hot: '더움' }
} as const;

/** The loop's step at a time of the tour. */
function stepAt(t: number) {
	return Math.min(Math.floor((((t % LOOP_S) + LOOP_S) % LOOP_S) * 24), LOOP.steps - 1);
}

/** The card's measures (CSS px): padding, type, the scale. */
const B = { pad: 12, ask: 14.5, why: 12.5, note: 11, lead: 17, bar: 4 } as const;
/** The same with no card (j6d), on a wide frame and on a smaller one: `edge`, the clear round the words for the shadows of
 *  their letters; `rule`, from the last line to the scale (or from it to the question). */
const D = [
	{ edge: 14, ask: 16.5, why: 14, lead: 19.5, note: 12.5, bar: 3, rule: 15, dot: 5.2 },
	{ edge: 12, ask: 15, why: 12.8, lead: 17.5, note: 12, bar: 3, rule: 13, dot: 4.8 }
] as const;
/** Whether the frame is one of the smaller. */
const smallOf = (cssW: number, cssH: number) => !(cssW >= 1200 && cssH >= 521);
const fontOf = (px: number, weight: number, family: string) => `${weight} ${px}px ${family}`;
type Fonts = { sans: string; mono: string };
let gauge: CanvasRenderingContext2D | null = null;
const wide = (t: string, font: string) => {
	gauge ??= document.createElement('canvas').getContext('2d')!;
	gauge.font = font;
	return gauge.measureText(t).width;
};
/** The words' size for a person (CSS px). `short`: the card without its scale, the vote beside the question — for a
 *  frame with no room for the whole card (a small phone's, whose panel has the scale just under it). */
const sizeOf = (look: J6, say: Say, f: Fonts, lang: Lang, short: boolean, small: boolean): [number, number] => {
	if (look === 'j6d') {
		const d = D[+small];
		const top = wide(say.ask, fontOf(d.ask, 600, f.sans)) + 22 + wide(SHORT_SAY[lang], fontOf(d.note, 460, f.sans)) + 6 + wide('+0.0', fontOf(d.note, 600, f.mono));
		return [Math.ceil(Math.max(top, ...say.why.map((l) => wide(l, fontOf(d.why, 460, f.sans))))) + 2 * d.edge, Math.ceil(2 * d.edge + 0.74 * d.ask + 7 + d.lead * say.why.length + d.rule)];
	}
	if (look === 'j6c') return [Math.ceil(16 + wide(say.line, fontOf(14, 520, f.sans))) + 20, 26];
	if (short) {
		const top = wide(say.ask, fontOf(B.ask, 580, f.sans)) + 16 + wide(SHORT_SAY[lang], fontOf(B.note, 420, f.sans)) + 6 + wide('+0.0', fontOf(12.5, 560, f.mono));
		return [Math.ceil(Math.max(top, ...say.why.map((l) => wide(l, fontOf(B.why, 420, f.sans))))) + 2 * B.pad, 13 + 15 + 6 + B.lead * say.why.length + 8];
	}
	const w = Math.max(wide(say.ask, fontOf(B.ask, 580, f.sans)), ...say.why.map((l) => wide(l, fontOf(B.why, 420, f.sans))), 206);
	return [Math.ceil(w) + 2 * B.pad, 13 + 15 + 6 + B.lead * say.why.length + 10 + 11 + 9 + 11 + 11];
};
/** The words, drawn for the frame to lay over itself: `v` the PMV now. */
const drawWords = (c: CanvasRenderingContext2D, look: J6, say: Say, v: number, lang: Lang, r: number, w: number, h: number, f: Fonts, short: boolean, small: boolean, hung: boolean) => {
	c.setTransform(r, 0, 0, r, 0, 0);
	c.textBaseline = 'alphabetic';
	c.fillStyle = '#fff';
	const ink = dotB(v);
	if (look === 'j6d') {
		const d = D[+small];
		const [x0, x1] = [d.edge, w - d.edge];
		// (each letter has its own shade: one close round it, one wide and faint. The shades are thrown from beside the canvas,
		// so that the letter itself is drawn once: twice would thicken it)
		const AWAY = 4096;
		const shaded = (blur: number, a: number, draw: (away: number) => void) => {
			c.shadowColor = `rgb(6 9 12 / ${a})`;
			c.shadowBlur = blur * r;
			c.shadowOffsetX = AWAY * r;
			draw(-AWAY);
			c.shadowColor = 'transparent';
			c.shadowOffsetX = 0;
		};
		const write = (t: string, x: number, y: number) => {
			const ink = c.fillStyle;
			c.fillStyle = '#000';
			shaded(9, 0.55, (away) => c.fillText(t, x + away, y));
			shaded(2.5, 0.6, (away) => c.fillText(t, x + away, y));
			c.fillStyle = ink;
			c.fillText(t, x, y);
		};
		const bar = ruleOf(small, h, hung);
		let y = (hung ? bar + d.rule : d.edge) + 0.74 * d.ask;
		c.font = fontOf(d.ask, 600, f.sans);
		write(say.ask, x0, y);
		// the vote, at the far end of the question's line
		c.textAlign = 'right';
		c.font = fontOf(d.note, 600, f.mono);
		// (lighter where it is warm than on the card's glass: it may stand on a floor in the sun)
		c.fillStyle = ink === '#fff' ? '#fff' : v > 0 ? '#ffc6b0' : inkOn(v);
		write(vote1(v), x1, y);
		const by = x1 - c.measureText(vote1(v)).width - 6;
		c.font = fontOf(d.note, 460, f.sans);
		c.fillStyle = 'rgb(255 255 255 / 0.9)';
		write(SHORT_SAY[lang], by, y);
		c.textAlign = 'left';
		y += 7;
		c.font = fontOf(d.why, 460, f.sans);
		c.fillStyle = '#fff';
		for (const l of say.why) write(l, x0, (y += d.lead) - 1);
		// the scale is the line they stand on: its colours, the comfort range's two edges, and the person's mark on it, which
		// the line to them leaves from
		const g = c.createLinearGradient(x0, 0, x1, 0);
		RAMP_B.forEach((k, i) => g.addColorStop(i / (RAMP_B.length - 1), k));
		shaded(5, 0.6, (away) => c.fillRect(x0 + away, bar - d.bar / 2, x1 - x0, d.bar));
		c.fillStyle = g;
		c.fillRect(x0, bar - d.bar / 2, x1 - x0, d.bar);
		c.fillStyle = 'rgb(255 255 255 / 0.85)';
		for (const e of [-COMFORT, COMFORT]) c.fillRect(x0 + toAxis(e) * (x1 - x0) - 0.5, bar - 4.5, 1, 9);
		c.beginPath();
		c.arc(x0 + toAxis(v) * (x1 - x0), bar, d.dot, 0, 2 * Math.PI);
		c.fillStyle = ink;
		c.fill();
		c.lineWidth = 1.5;
		c.strokeStyle = '#0d1216';
		c.stroke();
		return;
	}
	if (look === 'j6c') {
		c.beginPath();
		c.arc(13, h / 2, 4, 0, 2 * Math.PI);
		c.fillStyle = ink;
		c.fill();
		c.fillStyle = '#fff';
		c.font = fontOf(14, 520, f.sans);
		c.fillText(say.line, 24, h / 2 + 5);
		return;
	}
	const x0 = B.pad;
	const x1 = w - B.pad;
	let y = 13 + 12;
	c.font = fontOf(B.ask, 580, f.sans);
	c.fillText(say.ask, x0, y);
	const vote = (y: number) => {
		c.font = fontOf(12.5, 560, f.mono);
		c.textAlign = 'right';
		c.fillStyle = ink === '#fff' ? '#fff' : inkOn(v);
		c.fillText(vote1(v), x1, y);
	};
	if (short) {
		vote(y);
		const by = x1 - c.measureText(vote1(v)).width - 6;
		c.font = fontOf(B.note, 420, f.sans);
		c.fillStyle = 'rgb(255 255 255 / 0.86)';
		c.fillText(SHORT_SAY[lang], by, y);
		c.textAlign = 'left';
	}
	y += 9;
	c.font = fontOf(B.why, 420, f.sans);
	c.fillStyle = 'rgb(255 255 255 / 0.94)';
	for (const l of say.why) c.fillText(l, x0, (y += B.lead) - 3);
	if (short) return;
	// what the scale measures, and where this person is on it
	y += 10 + 8;
	c.font = fontOf(B.note, 420, f.sans);
	c.fillStyle = 'rgb(255 255 255 / 0.86)';
	c.fillText(SCALE_SAY[lang], x0, y);
	vote(y);
	y += 13;
	const [cold, hot] = ENDS[lang];
	c.font = fontOf(B.note, 420, f.sans);
	c.fillStyle = 'rgb(255 255 255 / 0.86)';
	c.fillText(hot, x1, y + 5);
	c.textAlign = 'left';
	c.fillText(cold, x0, y + 5);
	const a = x0 + c.measureText(cold).width + 8;
	const b = x1 - c.measureText(hot).width - 8;
	const g = c.createLinearGradient(a, 0, b, 0);
	RAMP_B.forEach((k, i) => g.addColorStop(i / (RAMP_B.length - 1), k));
	c.fillStyle = g;
	c.fillRect(a, y - B.bar / 2 + 1, b - a, B.bar);
	// the comfort range's two edges
	c.fillStyle = 'rgb(255 255 255 / 0.8)';
	for (const e of [-COMFORT, COMFORT]) c.fillRect(a + toAxis(e) * (b - a) - 0.5, y - 3.5, 1, 9);
	const mx = a + toAxis(v) * (b - a);
	c.beginPath();
	c.arc(mx, y + 1, 5, 0, 2 * Math.PI);
	c.fillStyle = ink;
	c.fill();
	c.lineWidth = 1.5;
	c.strokeStyle = '#0d1216';
	c.stroke();
};
/** Where the scale lies in the words' box with no card (j6d; CSS px from its top): under them, or over them where they hang
 *  from it. */
const ruleOf = (small: boolean, h: number, hung: boolean) => (hung ? D[+small].edge : h - D[+small].edge);
/** A PMV's colour as type on dark glass: the scale's hue, light enough to be read. */
const inkOn = (v: number) => (v > 0 ? '#ffb59a' : '#a8d3f2');

// ------------------------------------------------------------------------------------------------------- the frame

const N_ID = IDS + 1;
/** The film's parts, of its height: the picture, the matte, the two rows of half panels. */
const PART = [680 / 2040, 680 / 2040, 340 / 2040] as const;
const v3 = (c: number[]) => `vec3(${c.map((v) => v.toFixed(5)).join(', ')})`;
const STOPS_N = LAB.length;

const shaderOf = (look: J6) => `${HEAD}${look === 'j6d' ? PAST_IN : ''}
uniform sampler2D uKeep; // the loop's first frame as numbers. Above, red: the people's matte, green: whose place it is among those who sit, blue: among all; under it hair, skin, the PMV
uniform sampler2D uCause; // over the wide photograph, red: where the low sun falls in the room, green: the ceiling's slot
uniform sampler2D uWords; // the words (premultiplied)
uniform float uOn;    // how far the colour has first come over the room (0 the bare film … 1)
uniform float uRoom;  // how far the room has its light and colour back (0 dark round one person … 1)
uniform float uDark;
uniform vec4 uPick;   // the one shown and the one before: who, and how much of the light is on them
uniform vec4 uAt;     // the words' box on the canvas: left, top, width, height (device px)
uniform float uSay;   // how far they are in
uniform vec4 uLead;   // the line from the words to the person (device px)
uniform vec2 uStay;   // how far the sun on the room, and the slot, keep their light while the room is dark
uniform vec4 uAir;    // the slot's air: where it comes out, and the crown of the one it falls on (device px)
uniform vec2 uSink;   // how far down that way the ceiling itself runs from the one to over the other (of the height between them), and how squarely the air turns down there (2: a round quarter)
uniform float uWind;  // how far it is seen
uniform vec4 uPanel;  // the page's panel over the frame (device px): the air is faint behind it
uniform vec4 uCopy;   // the page's headline and its line (device px; no width: none over the frame)
uniform float uShade; // how far those are there
uniform float uSeen[${PEOPLE.length + 1}]; // by row (from 1): how far the frame shows enough of someone for their colour to be read
uniform float uBreath; // how much of its light the whole frame has (less where the film is joined to its beginning)
uniform float uOf;     // whom the words are of (who, as uPick has them)
uniform float uDpr;
uniform vec3 uVeil;   // the page's own shade (its height on the frame: start and scale; 1 on an upright phone, 0 over the wide frame)
float haloGate(vec2 q) { return 0.0; }
const float P0 = ${PART[0].toFixed(5)};
const float P1 = ${PART[1].toFixed(5)};
const float P2 = ${PART[2].toFixed(5)};
// (each part read half a texel inside its edges, so that none takes in the part beside it)
vec4 keepAt(vec2 q, float row) { return texture(uKeep, vec2(q.x, 0.5 * row + clamp(0.5 * q.y, 0.0004, 0.4996))); }
float matteAt(vec2 q) { return uHasVideo < 0.5 ? keepAt(q, 0.0).r : texture(uVideo, vec2(q.x, P0 + clamp(q.y * P1, 0.0006, P1 - 0.0006))).r; }
// The number a person (their row, from 1) has in the film's panel (0: none), and their row back from it.
const int IDOF[${PEOPLE.length + 1}] = int[${PEOPLE.length + 1}](${[0, ...PEOPLE.map((_, i) => MARKS.find((m) => m.who === i)?.id ?? 0)].join(', ')});
int stillAt(vec2 q) { return int(texelFetch(uKeep, ivec2(clamp(q, 0.0, 0.9999) * vec2(1920.0, 680.0)), 0).b * ${(255 / NUM).toFixed(1)} + 0.5); }
// Whose row a point is: those who walk by the film's panel, the rest by where they sit.
const int ROWOF[${N_ID}] = int[${N_ID}](${Array.from({ length: N_ID }, (_, i) => (WALK.find((w) => w[0] === i)?.[1] ?? -1) + 1).join(', ')});
int rowAt(vec2 q) {
	if (uHasVideo < 0.5) return stillAt(q);
	vec2 g = (floor(clamp(q, 0.0, 0.9999) * vec2(960.0, 340.0)) + 0.5) / vec2(960.0, 340.0);
	int row = ROWOF[clamp(int(texture(uVideo, vec2(0.5 + 0.5 * g.x, P0 + P1 + g.y * P2)).r * ${N_ID.toFixed(1)} + 0.5), 0, ${N_ID - 1})];
	return row > 0 ? row : int(texelFetch(uKeep, ivec2(clamp(q, 0.0, 0.9999) * vec2(1920.0, 680.0)), 0).g * ${(255 / NUM).toFixed(1)} + 0.5);
}
// How far a point of them is hair, and how far skin; the rest is what they wear.
vec2 partsAt(vec2 q) {
	if (uHasVideo < 0.5) return keepAt(q, 1.0).rg;
	float y = P0 + P1 + P2 + clamp(q.y * P2, 0.0006, P2 - 0.0006);
	float hx = clamp(0.5 * q.x, 0.0006, 0.4994);
	return vec2(texture(uVideo, vec2(hx, y)).r, texture(uVideo, vec2(0.5 + hx, y)).r);
}
// Who is at a point of the film: how much of a body (their edge), its PMV, and which of the tour's people.
vec3 body(vec2 q) {
	float m = matteAt(q);
	if (uHasVideo < 0.5) return vec3(m, (keepAt(q, 1.0).b * 2.0 - 1.0) * ${SCALE.toFixed(1)}, float(IDOF[stillAt(q)]));
	float y = P0 + P1 + clamp(q.y * P2, 0.0006, P2 - 0.0006);
	float hx = clamp(0.5 * q.x, 0.0006, 0.4994);
	return vec3(m, (texture(uVideo, vec2(hx, y)).r * 2.0 - 1.0) * ${SCALE.toFixed(1)}, texture(uVideo, vec2(0.5 + hx, y)).r * ${N_ID.toFixed(1)});
}
float isOne(float id, float who) { return 1.0 - smoothstep(0.3, 0.5, abs(id - who)); }
// How far a point is the one shown (x) and the one before (y). The numbers are laid down at half the film's size,
// so where one body stands against another the sixteen round the point are asked and their answers weighed (a cubic
// B-spline's weights), not their numbers: the line between the two runs smooth, and a stray one is outvoted.
vec2 ones(vec2 q) {
	vec2 g = q * vec2(960.0, 340.0) - 0.5;
	vec2 at = floor(g);
	vec2 k = g - at;
	vec2 k2 = k * k, k3 = k2 * k, i1 = 1.0 - k;
	vec2 ws[4] = vec2[4](i1 * i1 * i1 / 6.0, (4.0 - 6.0 * k2 + 3.0 * k3) / 6.0, (1.0 + 3.0 * (k + k2 - k3)) / 6.0, k3 / 6.0);
	vec2 sum = vec2(0.0);
	for (int i = 0; i < 16; i++) {
		int x = i & 3, y = i >> 2;
		vec2 t = clamp(at + vec2(float(x), float(y)) - 0.5, vec2(0.5), vec2(959.5, 339.5)) / vec2(960.0, 340.0);
		float id = uHasVideo < 0.5 ? float(IDOF[stillAt(t)]) : texture(uVideo, vec2(0.5 + 0.5 * t.x, P0 + P1 + t.y * P2)).r * ${N_ID.toFixed(1)};
		sum += ws[x].x * ws[y].y * vec2(isOne(id, uPick.x), isOne(id, uPick.z));
	}
	return smoothstep(0.3, 0.7, sum);
}
// The scale's colour at a PMV (labAt in open-j3b.ts), in OKLab.
const vec3 STOP[${STOPS_N}] = vec3[${STOPS_N}](${LAB.map(v3).join(', ')});
vec3 labAt(float v) {
	float x = clamp(v / ${SCALE.toFixed(1)}, -1.0, 1.0);
	x = (sign(x) * pow(abs(x), ${OPEN.toFixed(2)}) + 1.0) * ${(0.5 * (STOPS_N - 1)).toFixed(1)};
	int k = min(int(floor(x)), ${STOPS_N - 2});
	return mix(STOP[k], STOP[k + 1], x - float(k));
}
// How the colour is laid on them: how far cloth goes from its own light or dark to the middle, how much of its own
// colour it keeps, and how far skin and hair turn.
const vec4 COAT = vec4(0.42, 0.10, 0.32, 0.50);
const float DIM = ${DIM.toFixed(2)};
const float FAINT = ${FAINT.toFixed(2)};
vec3 picture(vec2 p, float moves) {
	vec3 c = texture(uBase, p).rgb;
	if (uHasVideo > 0.5 && moves > 0.003) {
		vec2 q = filmAt(p);
		c = mix(c, texture(uVideo, vec2(q.x, min(q.y * P0, P0 - 0.0006))).rgb, moves);
	}
	return grade(c);
}
// How dark the page's words want the frame behind them: a soft pool round their box.
float pool(vec2 f) {
	if (uCopy.z <= uCopy.x) return 0.0;
	vec2 d = max(max(uCopy.xy - f, f - uCopy.zw), 0.0) / uDpr;
	return 1.0 - smoothstep(0.0, 1.0, length(d / vec2(120.0, 70.0)));
}
// Behind words the brightest of the room (its windows) is held down, never above b, what is below a left as it is.
vec3 held(vec3 c, float a, float b) {
	float y = dot(c, vec3(0.3, 0.6, 0.1));
	return y <= a ? c : c * (a + (b - a) * (1.0 - exp((a - y) / (b - a)))) / y;
}
// The shade the page lays over the frame for its head line and headline (.shade, pages/Landing.svelte), laid here
// instead, under the words this frame writes rather than over them.
float ramp(float y, vec3 a, vec2 stop) { return y < stop.x ? mix(a.x, a.y, clamp(y / stop.x, 0.0, 1.0)) : mix(a.y, a.z, clamp((y - stop.x) / (stop.y - stop.x), 0.0, 1.0)); }
vec3 veil(vec3 c, float fy) {
	if (uVeil.y <= 0.0) return c;
	float y = uVeil.x + fy * uVeil.y;
	const vec3 slate = vec3(11.0, 15.0, 19.0) / 255.0;
	if (uVeil.z > 0.5) return mix(c, slate, ramp(y, vec3(0.68, 0.5, 0.0), vec2(0.12, 0.32)));
	c = mix(c, slate, 0.4 * clamp((y - 0.78) / 0.22, 0.0, 1.0));
	return mix(c, slate, ramp(y, vec3(0.68, 0.5, 0.0), vec2(0.28, 0.6)));
}
// The slot's air, drawn as a few threads: along under the ceiling, and down, spreading, on the one below. Each is a
// superellipse's quarter from the one point to the other.
float air(vec2 f) {
	vec2 v = (f - uAir.xy) / (uAir.zw - uAir.xy);
	v.y = (v.y - uSink.x * v.x) / (1.0 - uSink.x);
	float n = uSink.y;
	float x = max(v.x, 0.0), z = max(1.0 - v.y, 0.0);
	float r = pow(pow(x, n) + pow(z, n) + 1e-6, 1.0 / n);
	float px = max(length(vec2(dFdx(r), dFdy(r))), 1e-6);
	float s = atan(x, z) / 1.5707963;
	float wide_ = mix(0.012, 0.115, smoothstep(0.0, 1.0, s));
	float sum = 0.0;
	for (int i = 0; i < ${THREADS}; i++) {
		float k = float(i);
		float a = hash(vec2(k, 3.7)), b = hash(vec2(k, 9.1));
		float at = 1.0 + wide_ * ((k + 0.5 * a) / ${((THREADS - 1) / 2).toFixed(1)} - 1.0) + 0.012 * s * sin(5.0 * s + 0.7 * uTime + 6.28 * b);
		float d = abs(r - at) / px / uDpr;
		// (a slow swell runs down each, none in step with the next)
		float go = 0.5 + 0.5 * sin(6.2831853 * (1.3 * s - 0.32 * uTime + a));
		sum += (1.0 - smoothstep(0.25, 0.95, d)) * mix(0.28, 1.0, go * go) * smoothstep(0.0, 0.1 + 0.1 * b, s) * smoothstep(0.01, 0.06 + 0.07 * a, z);
	}
	vec2 out_ = max(max(uPanel.xy - f, f - uPanel.zw), 0.0) / uDpr;
	float clear_ = uPanel.z > uPanel.x ? mix(0.34, 1.0, smoothstep(0.0, 8.0, length(out_))) : 1.0;
	return min(sum, 1.0) * clear_ * step(-0.2, v.y) * step(-0.05, v.x);
}
float boxAt(vec2 f, vec4 b, float r) {
	vec2 h = 0.5 * b.zw;
	vec2 d = abs(f - b.xy - h) - h + r;
	return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
void main() {
	vec2 p = photo();
	vec2 f = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
	vec3 d = texture(uData, p).rgb;
	vec3 c = picture(p, d.b);
	vec2 q = filmAt(p);
	vec3 b = d.r > 0.003 ? body(q) : vec3(0.0);
	float m = b.x;
	// Along their edge a pixel of the film is part them and part the room behind. The two are told apart: what is
	// theirs is taken from just inside the edge, what is the room's from just outside it, and they are laid
	// together again by the matte once each has its own light. So nothing of a bright desk stands round a head.
	vec3 them = c;
	vec3 room = c;
	if (m > 0.004 && m < 0.996) {
		const vec2 h = vec2(0.6 / 1920.0, 0.6 / 680.0);
		float a0 = matteAt(q - h), a1 = matteAt(q + vec2(h.x, -h.y)), a2 = matteAt(q + vec2(-h.x, h.y)), a3 = matteAt(q + h);
		m = 0.25 * (a0 + a1 + a2 + a3);
		vec2 n = vec2(a1 + a3 - a0 - a2, a2 + a3 - a0 - a1);
		float nl = length(n);
		if (nl > 0.04) {
			n *= vec2(2.4 / 1920.0, 2.4 / 1080.0) / uMap.zw / nl;
			them = picture(p + n * (1.0 - m), d.b);
			room = picture(p - n * m, d.b);
		}
	}
	m = smoothstep(0.1, 0.9, m) * d.r;
	float one = m > 0.002 ? clamp(dot(ones(q), uPick.yw), 0.0, 1.0) : 0.0;
	float dim = mix(1.0, DIM, uDark);
	// (what the turn tells of keeps its light too: the sun on the floor and the desks, the slot in the ceiling)
	float here = mix(dim, 1.0, min(dot(texture(uCause, wide(p)).rg, uStay), 1.0));
	c *= here;
	float amt = 0.0;
	if (m > 0.002) {
		// the colour comes over the room along a line, and goes back along it as the room darkens
		float first = smoothstep(-0.05, 0.05, min(uRead, uOn) * 1.1 - 0.05 - d.g);
		float back = smoothstep(-0.05, 0.05, uRoom * 1.1 - 0.05 - d.g);
		amt = first * mix(mix(FAINT, 1.0, back), 1.0, one) * uSeen[rowAt(q)];
		float out_ = smoothstep(${COMFORT.toFixed(2)}, ${(COMFORT + 0.08).toFixed(2)}, abs(b.y));
		// (what is lit is theirs alone: a bright speck of the room caught along their edge would be lit with them, so
		// nothing there is let be brighter than what is just inside it on the same body)
		if (one > 0.01) {
			const vec3 Y = vec3(0.3, 0.6, 0.1);
			vec2 h = vec2(3.0 / 1920.0, 3.0 / 1080.0) / uMap.zw;
			float most = 0.0, sum = 0.0, in_ = 0.0;
			for (int i = 0; i < 8; i++) {
				float a = 0.7854 * float(i);
				vec2 e = p + h * vec2(cos(a), sin(a));
				vec3 near = body(filmAt(e));
				float w = smoothstep(0.8, 1.0, near.x) * max(isOne(near.z, uPick.x) * step(0.01, uPick.y), isOne(near.z, uPick.z) * step(0.01, uPick.w));
				float y = dot(picture(e, d.b), Y);
				in_ += 0.125 * w;
				sum += 0.125 * w * y;
				most = max(most, y * smoothstep(0.5, 0.9, w));
			}
			float top = max(most, sum / max(in_, 0.001)) + 0.03;
			them *= mix(1.0, min(1.0, top / max(dot(them, Y), 0.001)), smoothstep(0.1, 0.25, in_) * (1.0 - smoothstep(0.8, 1.0, in_)));
		}
		vec3 lab = toLab(them);
		// outside the comfort range the scale's colour, as a light of it on them: hair stays dark but for its sheen, skin
		// stays skin, and what they wear, its own colour nearly drawn out first (blue jeans in a red light would be
		// neither), takes it by how bright each fold is
		vec3 k = labAt(b.y);
		vec3 t = them;
		if (out_ > 0.0 && amt > 0.0) {
			vec2 hs = clamp(partsAt(q), 0.0, 1.0);
			hs.x *= 1.0 - hs.y;
			// (what little there is of folds in dark cloth, drawn out: against what is round it on the same body, a little
			// at most, so that the edge of a collar or a shoe is not drawn as one)
			vec2 h = vec2(3.0 / 1920.0, 3.0 / 1080.0) / uMap.zw;
			float fold = 0.0;
			for (int i = 0; i < 4; i++) {
				vec2 e = h * vec2(float(i & 1) * 2.0 - 1.0, float(i >> 1) * 2.0 - 1.0);
				float by = dot(them - picture(p + e, d.b), vec3(0.3, 0.6, 0.1));
				fold += 0.25 * smoothstep(0.8, 1.0, matteAt(filmAt(p + 1.9 * e))) * by / (1.0 + abs(by) / 0.05);
			}
			fold *= 1.3 * smoothstep(0.6, 1.0, m);
			float l = max(mix(lab.x, 0.5 * (0.58 + k.x), COAT.x) + fold, 0.02);
			vec3 wear = vec3(l, lab.yz * COAT.y + k.yz * pow(l / k.x, 0.6));
			vec3 skin = vec3(lab.x, mix(lab.yz, k.yz * lab.x / k.x, COAT.z));
			vec3 hair = vec3(lab.x, mix(lab.yz, k.yz * lab.x / k.x, COAT.w));
			vec3 all_ = mix(mix(wear, hair, hs.x), skin, hs.y);
			t = lch(clamp(all_.x, 0.0, 1.0), length(all_.yz), degrees(atan(all_.z, all_.y)));
		}
		// within it their own colours, a little brighter (by less the brighter they are: a face keeps its features)
		float up = min(mix(1.1, 1.2, one), 0.8 + 0.2 / max(lab.x, 0.2));
		vec3 w = toSrgb(labToLin(lab * up));
		them = mix(them, mix(w, t, out_), amt);
		// the room round the one shown is dark; they keep its light
		c = mix(c, mix(room * here, them * mix(dim, 1.0, one), m), clamp(1.6 * max(amt, one), 0.0, 1.0));
		amt *= m;
	}
	if (uWind > 0.001) c = mix(c, vec3(0.80, 0.91, 1.0), 0.7 * uWind * air(f) * (1.0 - m));
	c *= uBreath;
	float deep = uShade * pool(f);
	c *= 1.0 - 0.34 * deep;
	c = veil(c, f.y);
	c = mix(c, held(c, 0.34, 0.45), deep);
	${look === 'j6d' ? 'if (uPanel.z > uPanel.x) c = mix(c, held(c, 0.2, 0.34), 1.0 - smoothstep(-8.0, 64.0, boxAt(f, vec4(uPanel.xy, uPanel.zw - uPanel.xy), 0.0) / uDpr));' : ''}
	c = finish(grain(under(c, p), amt), p);
	if (uSay > 0.001) {
		// the line
		vec2 ab = uLead.zw - uLead.xy;
		float len = length(ab);
		if (len > 1.0) {
			float s = clamp(dot(f - uLead.xy, ab) / (len * len), 0.0, 1.0);
			float e = length(f - uLead.xy - ab * s);
			float wd = 0.55 * uDpr;
			// (it ends where it first comes to the one it points at, and goes behind anyone who passes)
			float open_ = 0.0;
			if (e < wd + 2.0 * uDpr) {
				open_ = uSay * (1.0 - m);
				// (asked at the same places for every pixel of it, or a shoe it grazes would break it into dashes)
				for (int i = 1; i < 72; i++) {
					float at_ = float(i) / 72.0;
					if (at_ > s) break;
					vec2 g = uLead.xy + ab * at_;
					vec3 k = body(filmAt(uCrop.xy + g / uRes * uCrop.zw));
					if (k.x > 0.5 && isOne(k.z, uOf) > 0.5) { open_ = 0.0; break; }
				}
			}
			c = mix(c, c * 0.55, 0.5 * (1.0 - smoothstep(wd, wd + 2.0 * uDpr, e)) * open_);
			c = mix(c, vec3(1.0), 0.9 * (1.0 - smoothstep(wd - 0.5, wd + 0.5, e)) * open_);
		}
		${{ j6b: GLASS, j6c: SHADE, j6d: BARELY }[look]}
		vec2 t = (f - uAt.xy) / uAt.zw;
		if (all(greaterThan(t, vec2(0.0))) && all(lessThan(t, vec2(1.0)))) {
			vec4 w = texture(uWords, t) * uSay${look === 'j6d' ? ' * (1.0 - m)' : ''};
			c = c * (1.0 - w.a) + w.rgb;
		}
	}
${look === 'j6d' ? PAST_OVER : ''}	o = vec4(c, 1.0);
}`;

/** j6d: the picture of the moment before the seam, over the frame, moved as the frame has moved since. */
const PAST_IN = `
uniform sampler2D uPast;
uniform vec2 uKept; // how much of it there is, and how far the frame has gone to the right since (device px)`;
const PAST_OVER = `	if (uKept.x > 0.0) {
		vec2 g = (gl_FragCoord.xy + vec2(uKept.y, 0.0)) / uRes;
		if (g.x > 0.0 && g.x < 1.0) c = mix(c, texture(uPast, g).rgb, uKept.x);
	}
`;
/** j6b: behind the words the frame as through faint glass, blurred and a little darker. */
const GLASS = `float e = boxAt(f, uAt, 5.0 * uDpr);
		if (e < 1.0) {
			vec3 g = vec3(0.0);
			float turn = hash(gl_FragCoord.xy) * 6.2831853;
			for (int i = 0; i < 20; i++) {
				float a = 2.3999632 * float(i) + turn;
				vec2 q = p + vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 20.0) * 20.0 * uDpr / uRes * uCrop.zw;
				g += picture(q, texture(uData, q).b);
			}
			g = veil(g / 20.0 * dim, f.y);
			g = held(mix(g, vec3(0.05, 0.068, 0.085), 0.46), 0.22, 0.32);
			c = mix(c, g, (1.0 - smoothstep(-0.5, 0.5, e)) * uSay);
		}`;
/** j6c: no plate, a soft shade the words are read on. */
const SHADE = `float e = boxAt(f, uAt, 0.5 * uAt.w) / uDpr;
		float s = (1.0 - smoothstep(-9.0, 16.0, e)) * uSay;
		c = mix(c, held(0.5 * c, 0.3, 0.4), s);`;
/** j6d: nothing is laid behind them. Only what is bright there (a desk, a window) is held down, by degrees and from far round
 *  them, so that it has no edge; what is dark already is left as it is, and so are the people: whoever walks by goes in front
 *  of the words. */
const BARELY = `float e = boxAt(f, uAt, 0.5 * min(uAt.z, uAt.w)) / uDpr;
		c = mix(c, held(c, 0.2, 0.34), (1.0 - smoothstep(-16.0, 64.0, e)) * uSay * (1.0 - m));`;
/** The slot's air: how squarely it turns from the ceiling down (2 a round quarter, more a squarer one; the second
 *  where it is to keep over the page's panel), and how many threads it is drawn in. */
const BEND = [2.6, 5] as const;
const THREADS = 10;
/** Where the slot's two edges meet (of the wide photograph), how much nearer than over the one it falls on the air may
 *  leave it, and how far over the page's panel it then runs (CSS px). */
const VANISH = [1498.6 / 1920, 394 / 1080] as const;
const NEARER = 1.5;
const CLEAR = 38;
const shaders: Partial<Record<J6, string>> = {};

// ------------------------------------------------------------------------------------------------- where words stand

/** The picture's zoom as the page scrolls (pages/Landing.svelte), and the point it grows from. */
const ZOOM = 1.035;
const ORIGIN = [0.5, 0.62] as const;

const FOCUS: [number, number] = [0.77, 0.6];
const MAP: [number, number, number, number] = [0.38, 0, 0.5, 1];
/** Held upright, left of the middle: a phone too narrow for the whole of MAP then still has the one who gets up
 *  and walks out from their desk at its left, and (from 390 wide) the ones under the ceiling's slot at its right. */
const UP_FOCUS: [number, number] = [0.25, 0.5];

type Box = [number, number, number, number];
/** The part of the wide photograph a frame shows: its left and top, its width and height (0..1). */
type View = readonly [number, number, number, number];
/** The one it shows where it does not move across the room, as FilmScene crops it. */
const viewOf = (w: number, h: number, up: boolean): View => {
	const map = up ? MAP : [0, 0, 1, 1];
	const [fx, fy] = up ? UP_FOCUS : FOCUS;
	const ac = w / h;
	const ai = (16 / 9) * (map[2] / map[3]);
	const [zw, zh] = ac > ai ? [1, ai / ac] : [ac / ai, 1];
	return [map[0] + (1 - zw) * fx * map[2], map[1] + (1 - zh) * fy * map[3], zw * map[2], zh * map[3]];
};
/** How fast it goes there (1/s; it is there in some five of these), and how near it is, of its own width, for the words to
 *  come. */
const GLIDE = 4;
const NEAR = 0.05;
/** How the line runs from the words: which end of someone's it goes to, and where it leaves the words (0 the point
 *  nearest that end, 1 and 2 near their left and right corner). */
type Way = { to: number; side: 0 | 1 | 2 };
/** Where the words stand, and the line from them: of one who sits the same throughout; of one who walks, one for each
 *  STRIDE steps of the film from the entry `since`. It is settled with the place, so that the line that was looked over is
 *  the line that is drawn. */
type Spot = { x: number; y: number; w: number; h: number; since: number; ways: readonly Way[] };
/** Where on someone the line ends: the point, the way out from there, and how far inside them the line is drawn to (their
 *  own edge ends it); and their PMV at that moment, whose mark on the scale it leaves where there is no card (j6d). */
type End = { x: number; y: number; dx: number; dy: number; into: number; v: number };
/** How long the line from the words is to be (CSS px). */
const LEAD = [40, 90] as const;
/** The longest line to one who keeps their seat (one who walks away from the words may leave them further); with no card
 *  (j6d) the room between them is all the words have, so it grows with the frame. */
const FAR = 200;
const farOf = (look: J6, cssH: number) => (look === 'j6d' ? Math.max(FAR, 0.3 * cssH) : FAR);
/** What a place may cost at the most: past it the line would run over so much of the room that it is better unsaid. */
const WORST: Record<J6, number> = { j6b: 420, j6c: 420, j6d: 540 };
/** What it costs that someone is shown small (told by the scroll, whose frame can go to any of them): so much for each px
 *  their height falls short of. */
const TINY = [80, 3] as const;
const SIDES = [0, 1, 2] as const;
/** The sides that may take turns while someone walks: any, or, with no card (j6d), the one the scale lies on for good (0: under
 *  the words, 1: over them). The line leaves it at the person's mark, and no flatter than so. */
const SETS: Record<J6, readonly (readonly Way['side'][])[]> = { j6b: [SIDES], j6c: [SIDES], j6d: [[0], [1]] };
const STEEP = 0.3;
const long = (len: number) => 0.12 * len + 4 * Math.max(LEAD[0] - len, 0) + 1.6 * Math.max(len - LEAD[1], 0);
/** What it costs that others pass in front of the words (told by the scroll): of all of them, all the time, so much. And
 *  that the line comes to another first: to one who passes (for so much of the loop as it does), to one who sits there. */
const PASSING = 6000;
const PASSED = 20;
const SAT = 80;
/** The line of one who walks goes from one end of theirs to another only where that is worth so much. */
const TURNING = 180;
/** Who takes a turn, where the words stand (null: nowhere, the panel says them), and what the frame shows then. */
type Cast = { m: number; spot: Spot | null; short: boolean; view: View };

/** A turn's people but the one shown, all the places they pass through while it lasts, as cells of the film; with no
 *  turn, everyone as they are at the loop's first frame. */
const decoded = new Map<string, Uint32Array>();
const busyOf = (turn: number, m: number) => {
	const key = `${turn}:${m}`;
	const had = decoded.get(key);
	if (had) return had;
	const t = BUSY.turns[turn];
	const s = atob(t ? t.others[t.who.indexOf(m)] : BUSY.first);
	const { cols, rows } = BUSY;
	// counted from the top left, so that any box of cells is one sum
	const sum = new Uint32Array((cols + 1) * (rows + 1));
	for (let y = 0; y < rows; y++)
		for (let x = 0; x < cols; x++) {
			const n = y * cols + x;
			const on = (s.charCodeAt(n >> 3) >> (n & 7)) & 1;
			sum[(y + 1) * (cols + 1) + x + 1] = on + sum[y * (cols + 1) + x + 1] + sum[(y + 1) * (cols + 1) + x] - sum[y * (cols + 1) + x];
		}
	decoded.set(key, sum);
	return sum;
};
/** How many of those cells a box of the wide photograph (0..1) touches. */
const busyIn = (sum: Uint32Array, x0: number, y0: number, x1: number, y1: number) => {
	const { cols, rows, top, bottom } = BUSY;
	const cx = (x: number) => clamp(x) * cols;
	const cy = (y: number) => clamp((y - top) / (bottom - top)) * rows;
	const [a, b, c, d] = [Math.floor(cx(x0)), Math.floor(cy(y0)), Math.ceil(cx(x1)), Math.ceil(cy(y1))];
	if (c <= a || d <= b) return 0;
	const k = cols + 1;
	return sum[d * k + c] - sum[b * k + c] - sum[d * k + a] + sum[b * k + a];
};
/** Where the picture is bare, for words to stand on (of the wide photograph): the ceiling and the far wall, the
 *  aisle's floor, the floor by the windows. */
const BARE: readonly (readonly [number, number])[][] = [
	[[0, 0], [1, 0], [1, 0.33], [0.92, 0.36], [0.92, 0.44], [0.8, 0.43], [0.7, 0.42], [0.6, 0.4], [0.58, 0.345], [0.3, 0.31], [0, 0.29]],
	[[0.62, 0.7], [0.65, 0.62], [0.77, 0.62], [0.76, 0.76], [0.75, 1], [0.39, 1], [0.43, 0.95], [0.5, 0.86], [0.505, 0.74], [0.55, 0.76], [0.6, 0.75]],
	[[0, 0.76], [0.05, 0.8], [0.11, 0.87], [0.2, 0.9], [0.29, 0.93], [0.31, 1], [0, 1]]
];
const inside = (g: readonly (readonly [number, number])[], x: number, y: number) => {
	let on = false;
	for (let i = 0, j = g.length - 1; i < g.length; j = i++)
		if (g[i][1] > y !== g[j][1] > y && x < ((g[j][0] - g[i][0]) * (y - g[i][1])) / (g[j][1] - g[i][1]) + g[i][0]) on = !on;
	return on;
};
/** Outlines with the box each lies in, so that most of what is asked of them is answered by the box. */
type Shape = { g: readonly (readonly [number, number])[]; x0: number; y0: number; x1: number; y1: number };
const shapes = (gs: readonly (readonly (readonly [number, number])[])[]): Shape[] =>
	gs.map((g) => ({ g, x0: Math.min(...g.map((p) => p[0])), y0: Math.min(...g.map((p) => p[1])), x1: Math.max(...g.map((p) => p[0])), y1: Math.max(...g.map((p) => p[1])) }));
const onAny = (ss: readonly Shape[], x: number, y: number) => ss.some((q) => x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1 && inside(q.g, x, y));
const SEATS = shapes(CHAIRS);
/** Those who keep their seats, each with the box they are in (film px). */
const SEATED_AT = SITTING.map(([who, p]) => {
	const [xs, ys] = [p.filter((_, i) => !(i & 1)), p.filter((_, i) => i & 1)];
	return { who, p, x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
});
/** Whether a line crosses an outline. */
const cuts = (p: readonly number[], x0: number, y0: number, x1: number, y1: number) => {
	const [dx, dy] = [x1 - x0, y1 - y0];
	for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
		const [ex, ey] = [p[i] - p[j], p[i + 1] - p[j + 1]];
		const d = dx * ey - dy * ex;
		if (!d) continue;
		const [ax, ay] = [p[j] - x0, p[j + 1] - y0];
		const [s, t] = [(ax * ey - ay * ex) / d, (ax * dy - ay * dx) / d];
		if (s >= 0 && s <= 1 && t >= 0 && t <= 1) return true;
	}
	return false;
};
/** Whether a line passes between the eight sides at `o` (MOVING). */
const enters = (v: readonly number[], o: number, x0: number, y0: number, x1: number, y1: number) => {
	let a = 0;
	let b = 1;
	const within_ = (p: number, d: number, lo: number, hi: number) => {
		if (!d) return p >= lo && p <= hi;
		a = Math.max(a, ((d > 0 ? lo : hi) - p) / d);
		b = Math.min(b, ((d > 0 ? hi : lo) - p) / d);
		return a <= b;
	};
	const [dx, dy] = [x1 - x0, y1 - y0];
	return within_(x0, dx, v[o], v[o + 2]) && within_(y0, dy, v[o + 1], v[o + 3]) && within_(x0 + y0, dx + dy, v[o + 4], v[o + 5]) && within_(x0 - y0, dx - dy, v[o + 6], v[o + 7]);
};
/** Whether a line over the wide photograph (0..1) comes to anyone but `who`: to those who sit, and to those who move
 *  where they are through an entry of the loop. */
const meetsSeated = (who: number, x0: number, y0: number, x1: number, y1: number) => {
	const [a, b, c, d] = [x0 * 1920, y0 * 1080, x1 * 1920, y1 * 1080];
	const [l, r, t, u] = [Math.min(a, c), Math.max(a, c), Math.min(b, d), Math.max(b, d)];
	return SEATED_AT.some((q) => q.who !== who && q.x1 > l && q.x0 < r && q.y1 > t && q.y0 < u && cuts(q.p, a, b, c, d));
};
const meetsMoving = (who: number, entry: number, x0: number, y0: number, x1: number, y1: number) =>
	MOVING.some(([i, v]) => i !== who && enters(v, 8 * Math.min(entry, v.length / 8 - 1), x0 * 1920, y0 * 1080, x1 * 1920, y1 * 1080));
/** Whether a box of the wide photograph (0..1) comes on anyone who sits, but `who`. */
const onSeated = (who: number, x0: number, y0: number, x1: number, y1: number) => {
	const [a, b, c, d] = [x0 * 1920, y0 * 1080, x1 * 1920, y1 * 1080];
	return SEATED_AT.some(
		(q) =>
			q.who !== who &&
			q.x1 > a &&
			q.x0 < c &&
			q.y1 > b &&
			q.y0 < d &&
			(q.p.some((v, i) => !(i & 1) && v > a && v < c && q.p[i + 1] > b && q.p[i + 1] < d) || cuts(q.p, a, b, c, b) || cuts(q.p, a, d, c, d) || cuts(q.p, a, b, a, d) || cuts(q.p, c, b, c, d))
	);
};
/** How much of a box those who move are in front of, all of the loop together (0 … 1). */
const passedBy = (who: number, x0: number, y0: number, x1: number, y1: number) => {
	const [a, b, c, d] = [x0 * 1920, y0 * 1080, x1 * 1920, y1 * 1080];
	const n = LOOP.steps / STRIDE;
	let sum = 0;
	for (const [i, v] of MOVING)
		if (i !== who)
			for (let k = 0; k < n; k++) {
				const o = 8 * Math.min(k, v.length / 8 - 1);
				sum += Math.max(Math.min(c, v[o + 2]) - Math.max(a, v[o]), 0) * Math.max(Math.min(d, v[o + 3]) - Math.max(b, v[o + 1]), 0);
			}
	return sum / ((c - a) * (d - b) * n);
};
/** How much of a box stands off the bare parts (0 … 1). */
const offBare = (x0: number, y0: number, x1: number, y1: number) => {
	let off = 0;
	for (let i = 0; i < 5; i++)
		for (let j = 0; j < 4; j++) {
			const [x, y] = [x0 + ((x1 - x0) * (i + 0.5)) / 5, y0 + ((y1 - y0) * (j + 0.5)) / 4];
			if (!BARE.some((g) => inside(g, x, y))) off++;
		}
	return off / 20;
};
/** A person of the tour at a step of the loop (0..1, wide): their box, the crown of their head, and their
 *  outline's two sides at the shoulders, with the height of those. */
const WIDTH = 8;
const markAt = (m: number, s: number) => {
	const b = MARKS[m].box;
	const x = s / STRIDE;
	const k = Math.min(Math.floor(x), b.length / WIDTH - 1);
	const n = Math.min(k + 1, b.length / WIDTH - 1);
	return Array.from({ length: WIDTH }, (_, j) => b[k * WIDTH + j] + (b[n * WIDTH + j] - b[k * WIDTH + j]) * clamp(x - k));
};

const make = (look: J6) => ({
	get frag() {
		return (shaders[look] ||= shaderOf(look));
	},
	more: { uKeep: 'k.png', uCause: 'c.png' } as Record<string, string>,
	own: {
		stem: 'own/open-j6',
		// (set to the right of the middle, so that a frame narrower than the photograph keeps both the desks in
		// the sun and those under the ceiling's slot)
		focus: FOCUS,
		upright: MAP,
		uprightFocus: UP_FOCUS,
		ink: OPEN_J3_INK,
		roams: look === 'j6d',
		film: { box: [0, 400 / 1080, 1, 680 / 1080], matte: 0 }
	},
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean, again?: () => void): Run {
		const u = U(gl, prog);
		const drawn = real(gl);
		const words = drawn ? canvasTexture(gl, prog, 9, 'uWords') : null;
		/** The picture taken just before the seam (told by the scroll): of which size of canvas (none: ''), where the frame then
		 *  was, and whether it is to be taken once this frame is drawn. */
		const past = drawn && look === 'j6d' ? { ...pictureOf(gl, prog, 10, 'uPast'), of: '', gaze: 0, take: false } : null;
		let lang: Lang = typeof document !== 'undefined' && document.documentElement.lang.startsWith('ko') ? 'ko' : 'en';
		const held = typeof matchMedia === 'undefined' ? null : matchMedia(UPRIGHT);
		// the page's shade over this frame, stood down while the frame lays it itself (not while ?tone= gives it another)
		const shadeOf = drawn ? (gl.canvas as HTMLCanvasElement).closest('.scene')?.querySelector<HTMLElement>(':scope > .shade') : null;
		let t0 = -1;
		let still = false;
		let step = 0;
		// the tour's clock: the loops of film gone by, where the film last was, and whether it has been seen to move
		let loops = 0;
		let was = -1;
		let moved = false;
		/** When the film last went on, and how far the seam's dark is lifted because it does not (0 … 1). */
		let went = 0;
		let stuck = 0;
		/** No film moves: the picture is the loop's first frame, and the tour goes by the clock from `clocked` on. The two
		 *  pictures are changed for one another at the darkest of a breath like the seam's (`hush`, 0 … 1). */
		let halted = false;
		let clocked = 0;
		let hush = 0;
		/** The picture stands at the loop's first frame, and stays there. */
		let frozen = false;
		/** The page's scroll tells the story (j6d): how far the colour has come over the room, when it had, and whether the
		 *  frame was out of view until now. */
		let scrolled = false;
		let arrived = shown ? 1 : 0;
		let full = shown ? -Infinity : Infinity;
		let anew = false;
		/** The frame is one of the smaller (the words' measures), and how far in from its edge the page's column begins (CSS px). */
		let small = false;
		let column = 0;
		/** The left of what the frame shows, where it is going, and how fast (of the photograph's width, a second). */
		let gaze = 0;
		let aimed = 0;
		let speed = 0;
		let framed = '';
		/** The loop of film the tour is in, counted from the end of its seam's breath (−1: none). */
		let lap = -1;
		/** The page's shade has been taken over by the frame (the canvas is all there). */
		let taken = false;
		/** The turn now (−1: the whole room); who takes each at this size (null: no one), and where their words
		 *  stand, found as it comes (undefined: not yet). */
		let turn = -1;
		let sized = '';
		let cast: (Cast | null | undefined)[] = [];
		const castOf = (k: number) => (k >= 0 ? (cast[k] ?? null) : null);
		// the light on the one shown and on the one before; the room's; the words' own coming and going
		const pick = { id: 0, w: 0, id0: 0, w0: 0, turn: -1 };
		let dark = 0;
		let lift = 1;
		// what the room keeps lit for the turn's reason (the sun, the slot), and the slot's air
		const stay = { sun: 0, slot: 0, wind: 0 };
		let said = { turn: -1, a: 0 };
		/** What the panel is to say of the one shown, and what it last said. */
		let news = '';
		let given = '';
		/** No one shown, nothing said. */
		const clear = () => {
			pick.w = pick.w0 = 0;
			stay.sun = stay.slot = stay.wind = 0;
			said = { turn: -1, a: 0 };
		};
		let airOf = [0, 0, 1, 1];
		let sink: [number, number] = [0, BEND[0]];
		const seen = new Float32Array(PEOPLE.length + 1).fill(1);
		let painted = '';

		/** Give the page its shade back (what the page has since set it to is left as it is). */
		const leaveShade = () => {
			if (taken && shadeOf?.style.opacity === '0') shadeOf.style.opacity = '';
			taken = false;
		};
		/** The canvas's box as laid out, before the picture's zoom (CSS px, page coordinates). */
		const laid = (cssW: number, cssH: number) => {
			const box = (gl.canvas as HTMLCanvasElement).getBoundingClientRect();
			return { left: box.left + (box.width - cssW) * ORIGIN[0], top: box.top + (box.height - cssH) * ORIGIN[1] };
		};
		const fonts = (): Fonts => {
			const cs = getComputedStyle(gl.canvas as HTMLCanvasElement);
			return { sans: cs.fontFamily || 'system-ui, sans-serif', mono: cs.getPropertyValue('--mono').trim() || 'ui-monospace, monospace' };
		};
		/** From the wide photograph (0..1) to the canvas (CSS px), and back. */
		const lens = (cssW: number, cssH: number, [x0, y0, zw, zh]: View) => ({
			X: (x: number) => ((x - x0) / zw) * cssW,
			Y: (y: number) => ((y - y0) / zh) * cssH,
			x: (X: number) => (X / cssW) * zw + x0,
			y: (Y: number) => (Y / cssH) * zh + y0
		});
		/** The slot's air on its way to someone (CSS px): where it leaves the slot, the crown it comes down on, how far the
		 *  ceiling sinks between the two (of the height between them) and how squarely the air turns down there. */
		const airTo = (m: number, b: number[], l: ReturnType<typeof lens>, panel: Box | null) => {
			const at0 = MARKS[m].air;
			if (!at0) return null;
			const [x, y] = [l.X(b[4]), l.Y(b[1]) - 2];
			const over = l.Y(at0[1]);
			let from: readonly [number, number] = at0;
			if (panel && over > panel[1] - CLEAR && over < panel[3] && x > panel[0] && l.X(at0[0]) < panel[2]) {
				// (it would run behind the page's panel: it leaves the slot a little nearer, and runs over it)
				const k = (VANISH[1] - l.y(panel[1] - CLEAR)) / (VANISH[1] - at0[1]);
				if (k < NEARER) from = [VANISH[0] + k * (at0[0] - VANISH[0]), VANISH[1] + k * (at0[1] - VANISH[1])];
			}
			const top = l.Y(from[1]);
			return { from: [l.X(from[0]), top], to: [x, y], sink: clamp((over - top) / Math.max(y - top, 1), 0, 0.9), bend: BEND[from === at0 ? 0 : 1] };
		};
		/** Points along that way. */
		const airPath = ({ from, to, sink, bend }: NonNullable<ReturnType<typeof airTo>>) =>
			Array.from({ length: 14 }, (_, i) => {
				const a = ((i + 0.5) / 14) * (Math.PI / 2);
				const [vx, vy] = [Math.sin(a) ** (2 / bend), 1 - Math.cos(a) ** (2 / bend)];
				return [from[0] + vx * (to[0] - from[0]), from[1] + (vy * (1 - sink) + sink * vx) * (to[1] - from[1])] as const;
			});
		/** Where on someone the line from the words may end, at a step (CSS px). Of one who sits, points on their outline
		 *  clear of their chair; of one who walks, their sides at the shoulders and the hips, and the crown. */
		const endsOf = (m: number, s: number, l: ReturnType<typeof lens>): End[] => {
			const { to, who } = MARKS[m];
			const into = Math.min((9 * (l.X(1) - l.X(0))) / 1920, 9);
			const v = voteAt(who, s);
			if (to) return Array.from({ length: to.length / 4 }, (_, i) => ({ x: l.X(to[4 * i]), y: l.Y(to[4 * i + 1]), dx: to[4 * i + 2], dy: to[4 * i + 3], into, v }));
			const b = markAt(m, s);
			const y = l.Y(b[7] + 0.08 * (b[3] - b[1]));
			const low = l.Y(b[1] + 0.52 * (b[3] - b[1]));
			return [
				{ x: l.X(b[5]), y, dx: -1, dy: 0, into, v },
				{ x: l.X(b[6]), y, dx: 1, dy: 0, into, v },
				{ x: l.X(b[4]), y: l.Y(b[1]), dx: 0, dy: -1, into, v },
				{ x: l.X(b[5]), y: low, dx: -0.7, dy: 0.7, into, v },
				{ x: l.X(b[6]), y: low, dx: 0.7, dy: 0.7, into, v }
			];
		};
		/** The point the line is drawn to; and how far it comes towards it before it is sure to be on them (0..1, wide). */
		const aim = (e: End) => [e.x - e.dx * e.into, e.y - e.dy * e.into] as const;
		const reachOf = (a: readonly [number, number], e: End, l: ReturnType<typeof lens>): [number, number, number, number] => {
			const [x, y] = aim(e);
			const f = Math.max(1 - e.into / (Math.hypot(x - a[0], y - a[1]) || 1), 0);
			return [l.x(a[0]), l.y(a[1]), l.x(a[0] + f * (x - a[0])), l.y(a[1] + f * (y - a[1]))];
		};
		/** The point of the words' box the line leaves from: the nearest, kept off its corners. */
		const leaves = (s: { x: number; y: number; w: number; h: number }, q: [number, number]): [number, number] => {
			const inX = Math.min(14, 0.3 * s.w);
			const x = clamp(q[0], s.x + inX, s.x + s.w - inX);
			if (q[1] > s.y + s.h) return [x, s.y + s.h];
			if (q[1] < s.y) return [x, s.y];
			return [q[0] < s.x ? s.x : s.x + s.w, clamp(q[1], s.y + 8, s.y + s.h - 8)];
		};
		/** The same, or near either corner of the side it leaves by; with no card, the person's own mark on the scale. */
		const outOf = (s: { x: number; y: number; w: number; h: number }, e: End, side: Way['side']): [number, number] => {
			if (look === 'j6d') {
				const { edge } = D[+small];
				return [s.x + edge + toAxis(e.v) * (s.w - 2 * edge), s.y + ruleOf(small, s.h, side === 1)];
			}
			const a = leaves(s, [e.x, e.y]);
			return side && (a[1] === s.y || a[1] === s.y + s.h) ? [side === 1 ? s.x + 14 : s.x + s.w - 14, a[1]] : a;
		};
		/** What of the film the one shown is seen through: their turn, or, told by the scroll, all of the loop from one seam
		 *  to the next. */
		const spanOf = (k: number) => TURNS[scrolled ? WHOLE : k];
		/** So many moments of it (steps of the loop), its first and its last among them (of one who does not move, or at the
		 *  loop's first frame: that), and someone at each. */
		const stepsOf = (k: number, m: number) => {
			const { from, to } = spanOf(k);
			if (frozen || MARKS[m].box.length === WIDTH) return [0];
			return Array.from({ length: 9 }, (_, j) => stepAt(from + ((to - from) * j) / 8));
		};
		const pathOf = (k: number, m: number) => stepsOf(k, m).map((s) => markAt(m, s));
		/** Whether the frame shows them whole there, but for an elbow at its edge. */
		const whole = (b: number[], l: ReturnType<typeof lens>, cssW: number, cssH: number) => {
			const by = 0.12 * (l.X(b[2]) - l.X(b[0]));
			return l.X(b[0]) >= -by && l.X(b[2]) <= cssW + by && l.Y(b[1]) >= 70 && l.Y(b[7]) <= cssH - 20;
		};
		/** Where a person's words stand for the whole of a turn, or null: the frame does not show the person whole, or
		 *  has nowhere for the words that is off everyone else, the person, the page's words and its panel, with a line from
		 *  them that comes to no one else on its way, for less than `most`. */
		const spotOf = (k: number, m: number, cssW: number, cssH: number, view: View, up: boolean, off: Box[], f: Fonts, short: boolean, panel: Box | null, most: number): { spot: Spot; cost: number } | null => {
			const l = lens(cssW, cssH, view);
			const path = pathOf(k, m);
			if (!path.every((b) => whole(b, l, cssW, cssH))) return null;
			// (where the frame moves to them, not to behind the page's words or its panel)
			if (scrolled && path.some((b) => off.some((q) => l.X(b[0]) < q[2] && l.X(b[2]) > q[0] && l.Y(b[1]) < q[3] && l.Y(b[3]) > q[1]))) return null;
			const say = sayOf(m, k)[lang];
			const [w, h] = sizeOf(look, say, f, lang, short, small);
			// (told by the scroll the words stand there for as long as the reader does, whoever walks by: those go in front of
			// them, and of the line, the less the better)
			const cells = scrolled && !frozen ? null : busyOf(frozen ? -1 : k, m);
			// (with no card the words begin and end within the page's own column, like all that is written on it)
			const m0 = look === 'j6d' ? Math.max(Math.min(column, 0.06 * cssW) - D[+small].edge, 4) : up ? 14 : 22;
			const last = cssW - w - m0;
			const top = up ? 66 : 84;
			let best: Spot | null = null;
			let least = most;
			// (the words with no card have their own clear round them, and stand down to the frame's foot where it is a picture's
			// edge: a phone's)
			const gap = look === 'j6d' ? -7 : 9;
			const foot = look === 'j6d' && up ? 0 : 14;
			const far = farOf(look, cssH);
			const air = airTo(m, path[0], l, panel);
			const blown = air ? airPath(air) : [];
			const ends = stepsOf(k, m).map((s) => endsOf(m, s, l));
			const { to: sits, own, who } = MARKS[m];
			const outline = own && shapes(own);
			// the entries of the loop the words are there for (they come once the light is on the person)
			const since = frozen ? 0 : Math.floor(stepAt(spanOf(k).from + 0.5 * PASS) / STRIDE);
			const count = frozen ? 1 : Math.floor(stepAt(spanOf(k).to - 0.02) / STRIDE) - since + 1;
			const meets = (a: readonly [number, number], e: End, entry: number) => meetsMoving(who, entry, ...reachOf(a, e, l));
			const seated = (a: readonly [number, number], e: End) => meetsSeated(who, ...reachOf(a, e, l));
			// (of one who walks: their ends as each entry begins, half-way through it and as it is over, found when asked)
			const moments: End[][][] = [];
			const momentsOf = (i: number) => (moments[i] ??= (frozen ? [0] : [0, 0.5, 1]).map((v) => endsOf(m, (since + i + v) * STRIDE, l)));
			// the entries in the order they are looked at
			const order = Array.from({ length: count }, (_, i) => i).sort((p, q) => (p % 5) - (q % 5));
			// every place that is free, with the least its line can cost by its length alone; then the likeliest first,
			// until no other can be better (this is worked out as the turn comes, between two frames)
			const free: { x: number; y: number; floor: number; passed: number }[] = [];
			// (no further off one who sits than their line can be long)
			const reach = sits ? far : Infinity;
			const [xs, ys] = [ends[0].map((e) => e.x), ends[0].map((e) => e.y)];
			const [x0, x1] = [Math.min(...xs) - reach - w, Math.min(Math.max(...xs) + reach, last)];
			const [y0, y1] = [Math.max(Math.min(...ys) - reach - h, top), Math.max(...ys) + reach];
			const across = Array.from({ length: Math.max(Math.floor((x1 - m0) / 8) + 1, 0) }, (_, i) => m0 + 8 * i);
			if (look === 'j6d' && x1 === last && last > m0) across.push(last);
			for (let y = cssH - h - foot; y >= y0; y -= 4)
				for (const x of across) {
					if (x < x0 || y > y1) continue;
					if (off.some((q) => x < q[2] && x + w > q[0] && y < q[3] && y + h > q[1])) continue;
					const at = [l.x(x - gap), l.y(y - gap), l.x(x + w + gap), l.y(y + h + gap)] as const;
					if (cells ? busyIn(cells, ...at) : onSeated(who, ...at)) continue;
					if (path.some((b) => x - gap < l.X(b[2]) && x + w + gap > l.X(b[0]) && y - gap < l.Y(b[3]) && y + h + gap > l.Y(b[1]))) continue;
					const passed = cells ? 0 : PASSING * passedBy(who, l.x(x), l.y(y), l.x(x + w), l.y(y + h));
					let floor = passed;
					for (const es of ends) {
						let near = Infinity;
						for (const e of es) near = Math.min(near, Math.hypot(Math.max(x - e.x, 0, e.x - x - w), Math.max(y - e.y, 0, e.y - y - h)));
						floor += long(Math.max(near, LEAD[0])) / ends.length;
					}
					free.push({ x, y, floor, passed });
				}
			free.sort((p, q) => p.floor - q.floor);
			for (const { x, y, floor, passed } of free) {
				if (floor >= least) break;
				const box = { x, y, w, h };
				// the line: which end of theirs it goes to (one who sits keeps theirs, one who walks the side they are
				// on), as long as is read as a line and no longer, clear of chairs, of the others and of the slot's air
				const open_ = passed + 120 * offBare(l.x(x), l.y(y), l.x(x + w), l.y(y + h)) + blown.reduce((n, [ax, ay]) => n + (ax > x - gap && ax < x + w + gap && ay > y - gap && ay < y + h + gap ? 14 : 0), 0);
				if (open_ + floor - passed >= least) continue;
				const bareOf = (e: End, a: readonly [number, number], side: Way['side']) => {
					const [dx, dy] = [e.x - a[0], e.y - a[1]];
					const len = Math.hypot(dx, dy);
					// (with no card: away from the words, and not along the scale it leaves)
					if (look === 'j6d' && (side === 1 ? -dy : dy) < STEEP * len) return Infinity;
					// (into the body, not along it or from behind)
					const facing = len > 0 ? -(dx * e.dx + dy * e.dy) / len : 0;
					return facing < 0.1 || (sits && len > far) ? Infinity : long(len) + 60 * (1 - facing);
				};
				const clutterOf = (e: End, a: readonly [number, number], cap: number) => {
					const [dx, dy] = [e.x - a[0], e.y - a[1]];
					const len = Math.hypot(dx, dy);
					let cost = 0;
					const steps = Math.max(Math.ceil(len / 6), 2);
					for (let i = 0; i < steps && cost < cap; i++) {
						const [qx, qy] = [a[0] + (dx * (i + 0.5)) / steps, a[1] + (dy * (i + 0.5)) / steps];
						const [wx, wy] = [l.x(qx), l.y(qy)];
						// (it comes to them from clear of them: their own hand or knee on the way would end it there)
						const still = len * (1 - (i + 0.5) / steps);
						if (outline && [-6, 0, 6].some((n) => still > (n ? 16 : 5) && onAny(outline, l.x(qx - (n * dy) / len), l.y(qy + (n * dx) / len)))) return Infinity;
						if (onAny(SEATS, wx, wy)) cost += look === 'j6d' ? 10 : 30;
						if (blown.some(([ax, ay]) => Math.hypot(ax - qx, ay - qy) < 14)) cost += 12;
					}
					return cost;
				};
				/** Of one who walks: the way through the lines from these sides that costs least, if it is less than `cap`. */
				const along = (sides: readonly Way['side'][], cap: number): [number, Way[]] | null => {
					// the lines that come to no one from an entry's beginning to its end, and what each costs by its length
					// (none: the place is no good, and that entry is the first to be asked of the next)
					const at: number[][] = [];
					const blocked = (i: number) => {
						at[i] ??= momentsOf(i)[0].flatMap((_, to) =>
							sides.map((side) => {
								let most = 0;
								let by = 0;
								for (const es of momentsOf(i)) {
									const [q, a] = [es[to], outOf(box, es[to], side)];
									most = Math.max(most, bareOf(q, a, side));
									const [met, sat] = most < Infinity ? [meets(a, q, since + i), seated(a, q)] : [false, false];
									if (most === Infinity || ((met || sat) && cells)) return Infinity;
									by = Math.max(by, (met ? PASSED : 0) + (sat ? SAT : 0));
								}
								return most + by;
							})
						);
						if (at[i].some((v) => v < Infinity)) return false;
						order.unshift(...order.splice(order.indexOf(i), 1));
						return true;
					};
					if (order.slice(0, 3).some(blocked)) return null;
					// roughly first, at the moments looked at above, by the likeliest line at each
					let cost = open_;
					const clutter: number[][] = ends.map(() => []);
					const clutterAt = (j: number, o: number) => {
						const e = ends[j][Math.floor(o / sides.length)];
						return (clutter[j][o] ??= clutterOf(e, outOf(box, e, sides[o % sides.length]), Infinity));
					};
					for (const [j, es] of ends.entries()) {
						let c = Infinity;
						for (let o = 0; o < es.length * sides.length; o++) {
							const e = es[Math.floor(o / sides.length)];
							const side = sides[o % sides.length];
							const b = bareOf(e, outOf(box, e, side), side);
							if (b < c) c = Math.min(c, b + clutterAt(j, o));
						}
						cost += c / ends.length;
						if (cost >= cap) break;
					}
					if (cost >= cap) return null;
					// then all through the turn: the way through those lines that costs least and seldom goes from one to another
					if ([...order].some(blocked)) return null;
					for (const [i, row] of at.entries()) {
						const j = Math.round((i / Math.max(count - 1, 1)) * (ends.length - 1));
						at[i] = row.map((v, o) => (v < Infinity ? v + clutterAt(j, o) : v));
					}
					let sum = at[0];
					const back: number[][] = [];
					for (let i = 1; i < count; i++) {
						const low = sum.indexOf(Math.min(...sum));
						back.push(sum.map((v, o) => (v <= sum[low] + TURNING ? o : low)));
						sum = at[i].map((v, o) => v + Math.min(sum[o], sum[low] + TURNING));
					}
					let o = sum.indexOf(Math.min(...sum));
					cost = open_ + sum[o] / count;
					const ways: Way[] = [];
					for (let i = count - 1; i >= 0; i--) {
						ways[i] = { to: Math.floor(o / sides.length), side: sides[o % sides.length] };
						if (i) o = back[i - 1][o];
					}
					return cost < cap ? [cost, ways] : null;
				};
				let cost = Infinity;
				let ways: Way[] = [];
				if (sits)
					ends[0].forEach((e, to) => {
						// (straight from the words' nearest side, or aslant from either end of it)
						for (const side of SETS[look].flat()) {
							const a = outOf(box, e, side);
							const cap = Math.min(cost, least);
							let c = open_ + bareOf(e, a, side);
							if (c < cap) c += clutterOf(e, a, cap - c);
							if (c >= cap) continue;
							if (seated(a, e)) c += cells ? Infinity : SAT;
							if (c >= cap) continue;
							c += order.reduce((n, i) => n + (meets(a, e, since + i) ? (cells ? Infinity : 8) : 0), 0);
							if (c < cap) [cost, ways] = [c, [{ to, side }]];
						}
					});
				else
					for (const sides of SETS[look]) {
						const it = along(sides, Math.min(cost, least));
						if (it) [cost, ways] = it;
					}
				if (cost < least) {
					least = cost;
					best = { ...box, since, ways };
				}
			}
			return best && { spot: best, cost: least };
		};
		/** What the frame may show while someone has their turn: as it stands, where that has them; or, told by the scroll, with
		 *  them in its middle or to either side of it. */
		const viewsOf = (k: number, m: number, base: View): View[] => {
			if (!scrolled) return [base];
			const path = pathOf(k, m);
			const [lo, hi] = [Math.min(...path.map((b) => b[0])), Math.max(...path.map((b) => b[2]))];
			const views: View[] = lo > base[0] && hi < base[0] + base[2] ? [base] : [];
			for (const f of [0.5, 0.3, 0.7]) {
				const x = clamp((lo + hi) / 2 - f * base[2], 0, 1 - base[2]);
				if (!views.some((v) => Math.abs(v[0] - x) < 0.02 * base[2])) views.push([x, base[1], base[2], base[3]]);
			}
			return views;
		};
		/** Who takes a turn at this size, of those who are not all but behind the page's panel: one with room for their words,
		 *  or, where there is none for anyone's, the first the frame shows whole, if not for all of the turn (they may walk out
		 *  of it) then for most of it. */
		const settle = (k: number, cssW: number, cssH: number, up: boolean, off: Box[], panel: Box | null): Cast | null => {
			const f = fonts();
			const base = viewOf(cssW, cssH, up);
			const l = lens(cssW, cssH, base);
			/** What is so of someone at how much of the turn (0 … 1). */
			const part = (m: number, so: (b: number[]) => number) => pathOf(k, m).reduce((n, b, _, all) => n + so(b) / all.length, 0);
			const over = (a: number, b: number, c: number, d: number) => Math.max(Math.min(b, d) - Math.max(a, c), 0) / (b - a);
			const who = TURNS[k].who.filter((m) => !panel || scrolled || part(m, (b) => over(l.X(b[0]), l.X(b[2]), panel[0], panel[2]) * over(l.Y(b[1]), l.Y(b[3]), panel[1], panel[3])) < 0.75);
			// the first who can, unless the words would stand far off and the next has them nearer; the card without its
			// scale (the panel has one) where that is what brings it near
			let best: Cast | null = null;
			let least = WORST[look];
			for (const [n, m] of who.entries()) {
				const tiny = scrolled ? TINY[1] * Math.max(TINY[0] - part(m, (b) => l.Y(b[3]) - l.Y(b[1])), 0) : 0;
				for (const view of viewsOf(k, m, base))
					for (const short of look === 'j6b' ? [false, true] : [false]) {
						const less = (short ? 80 : 0) + 70 * n + tiny + (30 * Math.abs(view[0] - base[0])) / base[2];
						const at = spotOf(k, m, cssW, cssH, view, up, off, f, short, panel, least - less);
						if (!at) continue;
						least = at.cost + less;
						best = { m, spot: at.spot, short, view };
					}
			}
			if (best) return best;
			const seen = (m: number) => part(m, (b) => +whole(b, l, cssW, cssH));
			const m = who.find((m) => seen(m) > 0.99) ?? who.find((m) => seen(m) > 0.7) ?? (scrolled ? who[0] : undefined);
			return m === undefined ? null : { m, spot: null, short: false, view: viewsOf(k, m, base)[0] };
		};
		// The words are drawn, so the face they are set in is asked for by them (it comes in pieces, by the letters),
		// in both languages at once: nothing on the page may have asked for these letters. What was measured and drawn
		// before a piece came is measured and drawn again.
		let faces = 0;
		const facesIn = () => {
			faces++;
			again?.();
		};
		if (drawn && document.fonts) {
			const f = fonts();
			const text = MARKS.flatMap((_, m) => {
				const k = TURNS.findIndex((t) => t.who.includes(m));
				if (k < 0) return [];
				const s = sayOf(m, k);
				return [s.en, s.ko].flatMap((w) => [w.ask, w.line, ...w.why]);
			}).join('') + [...ENDS.en, ...ENDS.ko, SCALE_SAY.en, SCALE_SAY.ko, SHORT_SAY.ko].join('');
			void Promise.allSettled([fontOf(B.ask, 580, f.sans), fontOf(B.why, 420, f.sans), fontOf(14, 520, f.sans), fontOf(12.5, 560, f.mono)].map((font) => document.fonts.load(font, text))).then(facesIn);
			document.fonts.addEventListener('loadingdone', facesIn);
		}
		const toward = (v: number, to: number, by: number) => v + Math.sign(to - v) * Math.min(Math.abs(to - v), by);
		const ease = (v: number) => v * v * (3 - 2 * v);

		return {
			frame(t, dt, clip, filmed, _read, told) {
				if (drawn && gl.isContextLost()) {
					turn = -1;
					said = { turn: -1, a: 0 };
					return;
				}
				if (t0 < 0) t0 = went = t;
				still = dt === 0;
				if (filmed) {
					// (a film that has a frame but does not move — a browser that will not start it — is no clock)
					if (was >= 0 && clip !== was) moved = true;
					if (moved && was - clip > 0.5) loops = (loops + 1) % TOUR;
					if (clip !== was) went = t;
					was = clip;
				}
				const film = filmed && moved;
				const halt = film ? t - went >= STOPPED : t - t0 >= ALONE;
				hush = toward(hush, film && halt !== halted ? 1 : 0, dt / (halt !== halted ? SEAM.fall : SEAM.rise));
				if (halt !== halted && (!film || hush === 1)) {
					[halted, clocked, dark, lift] = [halt, t, 0, 1];
					clear();
				}
				const playing = film && !halted;
				stuck = toward(stuck, playing && t - went > STUCK ? 1 : 0, dt / 0.5);
				frozen = still || halted;
				scrolled = told !== undefined;
				step = playing ? Math.min(Math.floor(clamp(clip) * LOOP.steps), LOOP.steps - 1) : 0;
				if (!drawn || !words) return;
				const { w, h, ratio, cssW, cssH } = canvasSize(gl);
				const up = !!held?.matches;
				small = smallOf(cssW, cssH);
				// where the page's own words and panel stand over the frame, as it is laid out
				const org = laid(cssW, cssH);
				if (shadeOf) {
					// (the canvas comes over the still by degrees: until it is all there the page's shade stays over both,
					// and the two are changed for one another in one frame; the address may ask for another look, and leave
					// it again, on the same page)
					if (document.documentElement.dataset.e2Tone !== undefined) leaveShade();
					else if (!taken) {
						taken = Number(getComputedStyle(gl.canvas as HTMLCanvasElement).opacity) > 0.995;
						if (taken) shadeOf.style.opacity = '0';
						else if (still) again?.();
					}
					const box = (gl.canvas as HTMLCanvasElement).getBoundingClientRect();
					const r = shadeOf.getBoundingClientRect();
					gl.uniform3f(u('uVeil'), (box.top - r.top) / (r.height || 1), taken ? box.height / cssH / ratio / (r.height || 1) : 0, up ? 1 : 0);
				}
				const rel = (el: Element | null | undefined): Box | null => {
					const r = el?.getBoundingClientRect();
					return r && r.width && r.height ? [r.left - org.left, r.top - org.top, r.right - org.left, r.bottom - org.top] : null;
				};
				const panel = up ? null : rel((gl.canvas as HTMLCanvasElement).closest('.scene')?.querySelector('.j6'));
				const title = document.querySelector('h1.t-page');
				const head = up ? null : title;
				column = title ? title.getBoundingClientRect().left - org.left : 0.05 * cssW;
				const copy = up ? [] : [rel(head), rel(head?.nextElementSibling)].filter((b) => b !== null);
				const around: Box | null = copy.length ? [Math.min(...copy.map((b) => b[0])), Math.min(...copy.map((b) => b[1])), Math.max(...copy.map((b) => b[2])), Math.max(...copy.map((b) => b[3]))] : null;
				const base = viewOf(cssW, cssH, up);
				const key = `${cssW}x${cssH}@${ratio}:${up}:${lang}:${faces}:${frozen}:${scrolled}`;
				if (key !== sized) {
					sized = key;
					cast = [];
					painted = '';
				}
				/** What the words of a turn keep off: the page's, and its panel wherever it stands. */
				const kept = () => {
					const grow = (b: Box, by: number): Box => [b[0] - by, b[1] - by, b[2] + by, b[3] + by];
					const panels = up ? [] : [...((gl.canvas as HTMLCanvasElement).closest('.scene')?.querySelectorAll('.j6, .readout, .panel') ?? [])].map(rel).filter((b) => b !== null);
					return [...(around ? [grow(around, 18)] : []), ...panels.map((b) => grow(b, 14))];
				};
				/** A turn, if someone can take it: their place found the first time it comes. */
				const taker = (k: number) => {
					if (k < 0) return -1;
					if (cast[k] === undefined) cast[k] = settle(k, cssW, cssH, up, kept(), panel);
					return cast[k] ? k : -1;
				};
				// (the page's words fade as it scrolls, their shade with them; the page lays none of its own behind them
				// here, as it does behind the other openings': pages/Landing.svelte)
				const shade = head ? Number((head.closest('.words') as HTMLElement | null)?.style.opacity || 1) : 0;
				gl.uniform4fv(u('uCopy'), around ? around.map((v) => v * ratio) : [0, 0, 0, 0]);
				gl.uniform1f(u('uShade'), shade);
				gl.uniform1f(u('uDpr'), ratio);
				// the tour's time: the film's, or by the clock where no film moves; `left`, how long the turn has still to go.
				// (told by the scroll, the colour comes at once to a reader already on the way, and is there for one who comes back)
				if (scrolled) arrived = anew && (told! > 0 || arrived === 1) ? 1 : toward(arrived, 1, dt / (told! > 0 ? 0.5 : t - t0 > BEAT ? COME : Infinity));
				const on = still || shown ? 1 : scrolled ? arrived : clamp((t - t0 - BEAT) / COME);
				if (on === 1) full = Math.min(full, t);
				/** All of it is to be as the page has it, with no coming or going. */
				const there = scrolled && anew && on === 1;
				anew = false;
				let k = -1;
				let left = 0;
				/** The whole room is to have its light (rather than wait in the dark for the next one). */
				let rest = true;
				if (still) turn = HELD.find((j) => taker(j) >= 0 && castOf(j)?.spot) ?? HELD.find((j) => taker(j) >= 0) ?? -1;
				else {
					if (scrolled) {
						// (their places are found one with each frame, before the first of them is shown; all at once where someone is)
						const list = frozen ? SEATED.map((j) => [j]) : STORY;
						const asked = (js: number[]) => js.find((j) => cast[j] === undefined || castOf(j)?.spot) ?? js.find((j) => castOf(j)) ?? js[0];
						for (const js of list)
							while (cast[asked(js)] === undefined) {
								taker(asked(js));
								if (pick.turn < 0 && !there) break;
							}
						const can = list.every((js) => cast[asked(js)] !== undefined) ? list.map(asked).filter((j) => castOf(j)) : [];
						const x = told! / (1 - END);
						if (x < 1 && (told! > 0 || t - full >= FIRST_S)) k = can[Math.floor(x * can.length)] ?? -1;
						left = Infinity;
					} else if (playing) {
						const time = (loops + clamp(clip)) * LOOP_S;
						k = TURNS.findIndex((q) => time >= q.from && time < q.to);
						left = k >= 0 ? TURNS[k].to - time : 0;
						rest = time < TURNS[0].from || time >= REST || stuck > 0;
					} else if (frozen) {
						const time = ((t - clocked) % FROZEN_TOUR) - FROZEN_FROM;
						const n = Math.floor(time / FROZEN_S);
						k = SEATED[n] ?? -1;
						left = (n + 1) * FROZEN_S - time;
					}
					turn = on < 1 ? -1 : taker(k);
				}
				const shownNow = castOf(turn);
				// what the frame shows: it begins as the still has it, goes over to the one shown, and stays there while the whole
				// room is lit
				const frame_ = `${cssW}x${cssH}:${up}`;
				if (shownNow && scrolled) aimed = shownNow.view[0];
				else if (!scrolled || framed !== frame_) aimed = base[0];
				if (!scrolled || there || framed !== frame_) [gaze, speed, framed] = [aimed, 0, frame_];
				else {
					// (a spring that comes to rest without going past)
					const [off, e] = [gaze - aimed, Math.exp(-GLIDE * dt)];
					const push = (speed + GLIDE * off) * dt;
					[gaze, speed] = [aimed + (off + push) * e, (speed - GLIDE * push) * e];
				}
				const view: View = [gaze, base[1], base[2], base[3]];
				if (look === 'j6d') {
					gl.uniform4fv(u('uCrop'), view);
					gl.uniform4f(u('uMap'), 0, 0, 1, 1);
				}
				const id = shownNow ? MARKS[shownNow.m].id : 0;
				const how = shownNow ? MARKS[shownNow.m].how : null;
				// the seam: the frame's light down before it and back after it
				const c = clamp(clip) * LOOP_S;
				const on_ = c < 1 ? c + LOOP_S : c;
				const breath = playing && !scrolled ? ease(clamp((on_ - SEAM.from + SEAM.fall) / SEAM.fall)) * (1 - ease(clamp((on_ - SEAM.to) / SEAM.rise))) : 0;
				if (past) {
					// (told by the scroll: no breath, the picture of the moment before over the frame instead)
					past.take = scrolled && playing && c >= PAST.from && c < SEAM.from;
					const lies = scrolled && playing && !there && !past.take && past.of === `${w}x${h}` ? (1 - ease(clamp((on_ - SEAM.to) / PAST.over))) * (1 - ease(stuck)) : 0;
					if (!lies && !past.take) past.of = '';
					gl.uniform2f(u('uKept'), lies, ((gaze - past.gaze) / base[2]) * w);
				}
				if (still) {
					pick.id = id;
					pick.w = id ? 1 : 0;
					pick.w0 = 0;
					dark = id ? 1 : 0;
					lift = id ? 0 : 1;
					said = { turn, a: turn >= 0 ? 1 : 0 };
					[stay.sun, stay.slot, stay.wind] = [+BY_SUN.includes(how ?? ''), +(how === 'slot'), +(how === 'slot')];
				} else if (there) {
					[pick.id, pick.w, pick.id0, pick.w0, pick.turn] = [id, id ? 1 : 0, 0, 0, k];
					[dark, lift] = [id ? 1 : 0, id ? 0 : 1];
					said = { turn, a: id ? 1 : 0 };
					[stay.sun, stay.slot, stay.wind] = [+BY_SUN.includes(how ?? ''), +(how === 'slot'), +(how === 'slot')];
				} else {
					rest = scrolled ? k < 0 : rest || k >= 0;
					// (past the end of a breath, whatever was there before it is over, though not one frame was drawn within it)
					const now = playing && !scrolled ? Math.floor(loops + (c - (SEAM.to + SEAM.rise - LOOP_S)) / LOOP_S + TOUR) % TOUR : -1;
					if (now !== lap && lap >= 0) clear();
					lap = now;
					if (k !== pick.turn) {
						if (pick.w > 0.01) [pick.id0, pick.w0] = [pick.id, pick.w];
						[pick.id, pick.w, pick.turn] = [id, 0, k];
					} else if (id !== pick.id) {
						// (the frame is of another size, or its words of another length, and the turn is another's: the light is on
						// them at once, as the words are theirs)
						[pick.id, pick.w, pick.w0] = [id, id ? pick.w : 0, 0];
					}
					pick.w = toward(pick.w, id ? 1 : 0, dt / PASS);
					pick.w0 = toward(pick.w0, 0, dt / (id ? PASS : OUT));
					stay.sun = toward(stay.sun, how && BY_SUN.includes(how) ? 1 : 0, dt / LEAVE);
					stay.slot = toward(stay.slot, how === 'slot' ? 1 : 0, dt / LEAVE);
					// (the air comes a little after the one it falls on is lit, and is gone before the seam)
					stay.wind = toward(stay.wind, how === 'slot' && pick.w > 0.5 && left > OUT ? 1 : 0, dt / (left > OUT ? 0.9 : OUT));
					if (id || rest) {
						dark = toward(dark, id ? 1 : 0, dt / (id ? LEAVE : 0.8));
						lift = toward(lift, id ? 0 : 1, dt / (id ? LEAVE : COME));
					}
					// the words are gone as their turn ends, before the next ones come (told by the scroll no one knows beforehand
					// when that is: they go then)
					if (said.turn !== turn && scrolled && castOf(said.turn)) said.a = toward(said.a, 0, dt / OUT);
					if (said.turn !== turn && (!scrolled || !said.a || !castOf(said.turn))) said = { turn, a: 0 };
					if (said.turn === turn && turn >= 0 && left >= 0.28 && pick.w > 0.6 && Math.abs(gaze - aimed) < NEAR * base[2]) said.a = toward(said.a, 1, dt / 0.35);
					said.a = Math.min(said.a, clamp((left - 0.06) / 0.22), 1 - hush);
					// what the last turn before a seam leaves is gone by the film's own time, however few frames are drawn of it:
					// none of it is there in the dark, nor after it
					if (playing && !scrolled && on_ >= LAST && on_ < SEAM.to + SEAM.rise) {
						const gone = (s: number) => clamp(1 - (on_ - LAST) / s);
						pick.w0 = Math.min(pick.w0, gone(OUT));
						[stay.sun, stay.slot, stay.wind] = [Math.min(stay.sun, gone(LEAVE)), Math.min(stay.slot, gone(LEAVE)), 0];
					}
				}
				// (the breath in which the film is changed for its first frame, or that for the film; and a film that stops in the
				// seam does not leave the room in the dark)
				const hushed = Math.max(breath * (1 - ease(stuck)), ease(hush));
				gl.uniform1f(u('uBreath'), 1 - hushed * (1 - BREATH / (1 - (1 - DIM) * ease(dark))));
				if (halted) gl.uniform1f(u('uHasVideo'), 0);
				// who the frame shows enough of: their head and most of their width inside it (someone who walks in or out of it
				// takes their colour as they come)
				const l = lens(cssW, cssH, view);
				PEOPLE.forEach((p, i) => {
					const j = (step / SPAN) * 3;
					const n = p.span.length;
					const span = (e: number) => {
						const from = Math.min(Math.floor(j / 3) * 3, n - 3);
						return p.span[from + e] + (p.span[Math.min(from + 3, n - 3) + e] - p.span[from + e]) * clamp((j - from) / 3);
					};
					const [x0, x1, hx] = [l.X(span(0)), l.X(span(1)), l.X(span(2))];
					const part = (Math.min(x1, cssW) - Math.max(x0, 0)) / Math.max(x1 - x0, 1);
					const crown = Math.min(hx, cssW - hx) / Math.max(x1 - x0, 1);
					seen[i + 1] = clamp((part - SHOWN[0]) / (SHOWN[1] - SHOWN[0])) * clamp(crown / 0.12);
				});
				gl.uniform1fv(u('uSeen'), seen);
				gl.uniform2f(u('uStay'), ease(stay.sun), ease(stay.slot));
				const wind = shownNow && how === 'slot' ? airTo(shownNow.m, markAt(shownNow.m, step), l, panel) : null;
				if (wind) {
					airOf = [wind.from[0] * ratio, wind.from[1] * ratio, wind.to[0] * ratio, wind.to[1] * ratio];
					sink = [wind.sink, wind.bend];
				}
				gl.uniform4fv(u('uAir'), airOf);
				gl.uniform2f(u('uSink'), ...sink);
				gl.uniform1f(u('uWind'), airOf[3] > airOf[1] ? ease(stay.wind) : 0);
				gl.uniform4fv(u('uPanel'), panel ? panel.map((v) => v * ratio) : [0, 0, 0, 0]);
				gl.uniform1f(u('uOn'), on);
				gl.uniform1f(u('uRoom'), lift);
				gl.uniform1f(u('uDark'), ease(dark));
				gl.uniform4f(u('uPick'), pick.id || -9, ease(pick.w), pick.id0 || -9, ease(pick.w0));
				const now = castOf(said.turn);
				news = `${now ? now.m : ''}:${+!!now?.spot}:${said.a}:${lang}:${+still}${+halted}`;
				gl.uniform1f(u('uSay'), now?.spot ? ease(said.a) : 0);
				gl.uniform1f(u('uOf'), now ? MARKS[now.m].id : -9);
				if (!now?.spot) return;
				// (the words stand in the room: they go with it as the frame moves)
				const s = { ...now.spot, x: now.spot.x + ((now.view[0] - gaze) / base[2]) * cssW };
				gl.uniform4f(u('uAt'), Math.round(s.x * ratio), Math.round(s.y * ratio), Math.round(s.w * ratio), Math.round(s.h * ratio));
				const way = s.ways[clamp(Math.floor(step / STRIDE) - s.since, 0, s.ways.length - 1)];
				const e = endsOf(now.m, step, l)[way.to];
				const a = outOf(s, e, way.side);
				const q = aim(e);
				gl.uniform4f(u('uLead'), a[0] * ratio, a[1] * ratio, q[0] * ratio, q[1] * ratio);
				const v = voteAt(MARKS[now.m].who, step);
				// (drawn again once it reads otherwise, or its place on the scale has moved enough to be seen)
				const mark = `${now.m}:${said.turn}:${vote1(v)}:${Math.round(v * 50)}:${lang}:${sized}`;
				if (mark !== painted) {
					painted = mark;
					const [cw, ch] = [Math.round(s.w * ratio), Math.round(s.h * ratio)];
					words.paint(cw, ch, (c) => drawWords(c, look, sayOf(now.m, said.turn)[lang], v, lang, ratio, s.w, s.h, fonts(), now.short, small, way.side === 1));
				}
			},
			reading(l: Lang): Reading {
				if (l !== lang) {
					lang = l;
					again?.();
				}
				const say = PANEL[l];
				// (everyone, those the seam lets out for a moment too: they have not left the office)
				const votes = PEOPLE.map((_, i) => voteAt(i, step));
				const ok = votes.filter(within).length;
				given = news;
				// (the scale's mark comes and goes with the words, not before them)
				const one = said.a > 0 ? castOf(said.turn) : null;
				const says = one && sayOf(one.m, said.turn)[l];
				const who = one ? MARKS[one.m].who : -1;
				const v = who >= 0 ? voteAt(who, step) : 0;
				const office: Office = {
					look,
					ask: say.ask,
					count: [...say.of(ok, votes.length)] as [string, string, string],
					words: [say.cold, say.ok, say.hot],
					range: [toAxis(-COMFORT), toAxis(COMFORT)],
					ramp: RAMP_B,
					dots: votes.map((p) => ({ x: toAxis(p), c: dotB(p) })),
					marked: who >= 0 ? { x: toAxis(v), c: dotB(v), pmv: signed(v), who, a: ease(said.a) } : null,
					key: KEY[l].map((w, i) => ({ c: dotB([-0.9, 0, 0.9][i]), say: w })),
					line: one && says && !one.spot ? { say: says.brief ?? says.line, c: dotB(v) } : null,
					said: says ? heard(look, says, v, l) : null
				};
				return {
					title: say.title,
					rows: [[say.ask, `${ok}/${votes.length}`]],
					chart: {
						kind: 'scale',
						ticks: ['−3', '−2', '−1', '0', '+1', '+2', '+3'],
						words: [...office.words],
						lo: office.range[0],
						hi: office.range[1],
						band: say.ok,
						ramp: RAMP_B,
						diverging: true,
						quiet: true,
						dots: votes.map((p) => ({ x: toAxis(p), c: within(p) ? '' : cssB(p) })),
						...(office.marked ? { mark: { x: office.marked.x, c: within(v) ? '' : cssB(v) } } : {})
					},
					office,
					// (the scene's own description is of the film and its tour)
					alt: still ? openJ6HeldAlt(look, one ? MARKS[one.m].how : null)[l] : halted ? openJ6SeatedAlt[look][l] : scrolled ? openJ6ToldAlt[l] : undefined
				};
			},
			due: () => news !== given,
			drew() {
				if (!past?.take || gl.isContextLost()) return;
				const { w, h } = canvasSize(gl);
				past.copy(w, h);
				[past.of, past.gaze] = [`${w}x${h}`, gaze];
			},
			afresh() {
				anew = true;
			},
			...(look === 'j6d' && {
				view: (w: number, h: number) => {
					const [, y, zw, zh] = viewOf(w, h, !!held?.matches);
					return [clamp(gaze, 0, 1 - zw), y, zw, zh] as const;
				}
			}),
			dispose() {
				words?.dispose();
				past?.dispose();
				if (drawn) document.fonts?.removeEventListener('loadingdone', facesIn);
				leaveShade();
			},
			blankWhenLost: true,
			// (with motion reduced it holds one turn, not the tour: what it says of them is in the panel, to be read out)
			heldAsStill: true
		};
	}
});

export const openJ6B = make('j6b');
export const openJ6C = make('j6c');
export const openJ6D = make('j6d');
