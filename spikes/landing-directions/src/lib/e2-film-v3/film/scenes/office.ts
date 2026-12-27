// Indoor and urban environment: one office on a winter morning, which some of its people find warm, some cool and some
// just right. Everyone in the room is cut out of the film along their own edge, frame by frame: hair, the gap between two
// legs, the arm of a chair in front of a hip. Inside that edge a person takes the colour of their predicted mean vote
// (office-scale.ts: blue through white to red); nothing is drawn round it. Someone who walks in front of another covers
// them, colour and all.
//
// First the colour comes over the whole room, so that one room is seen to be warm for some and cool for others. Then the
// room goes dark but for one person, who keeps the light the room had, and a few words say why they feel as they do; the
// light passes from one to the next, and comes back over the room at the end. The words lie on the picture itself: the
// scale is the line they stand on (or hang from), and a fine line runs from the person's own mark on it to the person. They
// stand on the ceiling or on bare floor, never on another person.
//
// Where the page's scroll tells the story (story.ts) it is the page that goes from one person to the next, and each stays
// for as long as it stays: STORY. The film goes round meanwhile, and the room keeps its light, since someone may be reading:
// at the seam the picture of the moment before lies over the frame and goes by degrees (PAST), under the words of now. Those
// who walk by meanwhile pass in front of the words. A window that shows a part of the room moves across it to each of them
// (View), from the windows on into the room, and back to where it began.
//
// The model. Six inputs make a person's PMV (Fanger, ISO 7730): the air temperature round them, the mean radiant temperature
// of what they see, the air speed (relative to a moving body), the humidity, their activity (met) and their clothing (clo).
// The room is 23 °C, air and surfaces, at 30 % relative humidity, the air nearly still (office-scale.ts). Each person's inputs
// differ from it as they are read off the film (office-people.ts): the sun on them raises their radiant temperature by up to
// SUN_DTR, the ceiling slot's fall of air makes it up to JET.dt cooler and JET.dv faster, clothing is their own (shirt,
// knitwear, padded vest or jacket, and the chair's 0.1 clo), activity goes by how they move: seated office work 1.1 met,
// walking by the ASHRAE 55 table with their speed. So one who rises from her desk and walks off feels warmer as she goes.
//
// Where the story goes by itself it keeps the film's time: TOUR loops of it, each person's turn at the same place in the
// film every time. So it is known beforehand who stands where while someone is shown (BUSY, office-people.ts), and the
// film's own seam, where its walkers step out and in again, falls between two turns, no one lit and no words
// up: the room takes a breath there, half a second darker, and the change is made inside it (SEAM). Who is shown and
// where the words stand are two questions: where the words have no place the one shown keeps the light all the
// same, and a line of the panel says it (ReadoutOffice.svelte). A turn no one can take at some size (the frame leaves
// them out) is given to the whole room in its colour. Where no film plays, or it has stopped, the picture stands at
// the loop's first frame, and only those who sit there take turns, by the clock.
//
// Files (own/open-j6…, MEDIA.md): the photograph (its floor the loop's first frame); `-d.png`, red where the light may lie,
// green when the colour reaches it, blue where the film plays; the film holds, one under
// another, the picture (1920 × 680), the people's matte at the same size, and two rows of two panels at half of
// it: each one's PMV (0.5 + PMV / 6) and who they are (the people of the tour and all who walk, by level), both
// carried past the body's edge so that only the matte draws that edge; how far a pixel is hair, and how far it is
// skin. `-c.png` holds where the low sun falls in the room and where the ceiling's slot is. `-k.png` holds the loop's first frame as numbers, two pictures one under the other: the matte, whose place
// it is among those who sit, and among all (by NUM levels a person); hair, skin and the PMV.
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { pmv } from '../physics.js';
import { U, clamp, type Office, type Reading, type Run, type Scene } from '../types.js';
import { UPRIGHT } from '../upright.js';
import { canvasSize, canvasTexture, pictureOf, real } from './canvas.js';
import { officeHeldAlt, officeSeatedAlt, officeToldAlt } from './office-alt.js';
import { MOVING, SITTING } from './office-bodies.js';
import { BUSY, CHAIRS, IDS, LOOP, MARKS, NUM, PEOPLE, SPAN, STRIDE, WALK } from './office-people.js';
import { COMFORT, JET, LAB, OPEN, RAMP_B, ROOM, SCALE, SUN_DTR, dotB, signed, toAxis, within, type Inputs } from './office-scale.js';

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
/** The seam where the page's scroll tells the story: the picture of the moment before, with no words on it, is taken from
 *  `from` on, and again every so long, and once more from `last` on, so that however few frames are drawn there is one, as
 *  late as can be. It lies over the frame while its walkers are changed; after that it goes, over so long (s). */
const PAST = { from: 6.5, again: 0.2, last: 7.05, over: 0.6 } as const;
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
/** Where the page's scroll tells the story: the turns it goes through, each for as much of it (into TURNS; the second of two
 *  where the first has nowhere for its words), from the windows into the room, and how much of it the whole room has at its
 *  end. The first has the light FIRST_S after the colour has come over the room, though the page stands still. They are the
 *  same whether the film plays or not: she who gets up then sits at her desk, and the words say what walking would change. */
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
/** Seconds: the light passing from one person to the next, and going from the last before a seam; the room's light and colour
 *  coming back over it, and leaving it. */
const PASS = 0.5;
const OUT = 0.22;
const COME = 1.7;
const LEAVE = 0.55;
/** The story by itself begins with the colour: a turn that was under way so long (s) before it was there is let go. */
const UNDER_WAY = 1;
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
type Say = { ask: string; why: readonly string[]; brief: string };
const deg = (v: number) => `${Math.round(v)}\u00a0°C`;
/** How many times as fast as elsewhere in the room the air is where someone sits (their own moving apart). */
const fast = (x: Inputs) => ((x.v - 0.3 * Math.max(x.met - 1, 0)) / ROOM.v).toFixed(0);
/** What is asked and answered of each: `sun`, by the windows; `walk`, one walking; `slot`, under the ceiling's
 *  air; `rise`, she who gets up and walks; `most`, the warmest in the room; `calm`, one within the comfort
 *  range. The figures are the model's. What is said holds for the whole of a turn (she who gets up is at her desk
 *  when hers begins). `brief`: the same in the few words the panel has room for, after the vote. */
const SAY: Record<string, (x: Inputs) => { en: Say; ko: Say }> = {
	sun: (x) => ({
		en: {
			ask: 'Why so warm?',
			why: [`The low sun falls straight on this desk, like`, `a room with every wall at ${deg(x.tr)}.`],
			brief: 'Warm in the low sun'
		},
		ko: {
			ask: '왜 따뜻할까?',
			why: [`창으로 드는 햇볕을 직접 받아`, `사방 벽이 ${deg(x.tr)}인 방에 있는 셈이다.`],
			brief: '창가 햇볕을 받아 따뜻하다'
		}
	}),
	slot: (x) => ({
		en: {
			ask: 'Why so cool?',
			why: [`Air from the ceiling vent falls right here,`, `${(ROOM.ta - x.ta).toFixed(0)}\u00a0°C cooler and ${fast(x)} times as fast as elsewhere.`],
			brief: 'Cool under the vent'
		},
		ko: {
			ask: '왜 서늘할까?',
			why: [`천장 송풍구에서 바람이 바로 내려온다.`, `주변보다 온도는 ${(ROOM.ta - x.ta).toFixed(0)}\u00a0°C 낮고 속도는 ${fast(x)}배다.`],
			brief: '송풍구 바람에 서늘하다'
		}
	}),
	rise: (x) => ({
		en: {
			ask: 'What does walking change?',
			why: [`Up and walking, a body gives off`, `${(x.met / 1.1).toFixed(1)} times the heat it does sitting.`],
			brief: 'Warmer once walking'
		},
		ko: {
			ask: '걸으면 무엇이 달라질까?',
			why: [`일어나 걸으면 몸이 내는 열이`, `앉아 있을 때의 ${(x.met / 1.1).toFixed(1)}배가 된다.`],
			brief: '걸으면 더 따뜻해진다'
		}
	}),
	walk: (x) => ({
		en: {
			ask: 'And someone on the move?',
			why: [`Walking, the body makes ${(x.met / 1.1).toFixed(1)} times the heat`, `of someone at a desk, so the same air feels warmer.`],
			brief: 'Warmer while walking'
		},
		ko: {
			ask: '걷는 사람은 어떨까?',
			why: [`몸이 내는 열이 앉아 있는 사람의 ${(x.met / 1.1).toFixed(1)}배라서`, `같은 공기도 더 따뜻하게 느낀다.`],
			brief: '걷는 동안은 더 따뜻하다'
		}
	}),
	most: () => ({
		en: {
			ask: 'Who feels warmest in this room?',
			why: [`The sun reaches this desk, and a thick`, `sweater lets less of the body’s heat out.`],
			brief: 'Sun, and a thick sweater'
		},
		ko: {
			ask: '이 방에서 가장 따뜻하게 느끼는 사람은?',
			why: [`햇볕이 드는 자리인 데다`, `두꺼운 스웨터까지 입어 몸의 열이 덜 빠진다.`],
			brief: '햇볕에 두꺼운 스웨터까지'
		}
	}),
	calm: () => ({
		en: {
			ask: 'Why just right?',
			why: [`No sun, no draught, and a padded vest`, `keeps in the heat of sitting still.`],
			brief: 'Just right in a vest'
		},
		ko: {
			ask: '왜 딱 좋을까?',
			why: [`햇볕도 바람도 닿지 않고`, `패딩 조끼가 몸의 온기를 지켜 준다.`],
			brief: '패딩 조끼 덕분에 딱 좋다'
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
const SCALE_SAY = { en: 'Predicted mean vote', ko: '예상 평균 온열감(PMV)' } as const;
/** …as it is written beside a value. */
const SHORT = 'PMV';
/** What the colours mean, in a line, where the panel has no room for the scale. */
const KEY = { en: ['Cool', 'Comfortable', 'Warm'], ko: ['서늘함', '쾌적함', '따뜻함'] } as const;
/** What the frame says of someone, as it is read out. */
const heard = (say: Say, v: number, l: Lang) => `${say.ask} ${say.why.join(' ')} ${SCALE_SAY[l]} ${vote1(v)}`;
const PANEL = {
	en: { title: 'Thermal sensation of everyone in this office, as predicted mean vote (PMV)', ask: 'Comfortable right now?', of: (a: number, b: number) => ['', `${a}`, ` of ${b}`], cold: 'Cold', ok: 'Comfortable', hot: 'Hot' },
	ko: { title: '이 사무실 사람별 예상 평균 온열감(PMV)', ask: '지금 몇 명이 쾌적하게 느낄까?', of: (a: number, b: number) => [`${b}명 중 `, `${a}명`, ''], cold: '추움', ok: '쾌적함', hot: '더움' }
} as const;

/** The loop's step at a time of the tour. */
function stepAt(t: number) {
	return Math.min(Math.floor((((t % LOOP_S) + LOOP_S) % LOOP_S) * 24), LOOP.steps - 1);
}

/** The words' measures (CSS px), on a wide frame and on a smaller one: type, lines, the scale; `edge`, the clear round them
 *  for the shadows of their letters; `rule`, from the last line to the scale (or from it to the question). */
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
/** The words' size for a person (CSS px). */
const sizeOf = (say: Say, f: Fonts, small: boolean): [number, number] => {
	const d = D[+small];
	const top = wide(say.ask, fontOf(d.ask, 600, f.sans)) + 22 + wide(SHORT, fontOf(d.note, 460, f.sans)) + 6 + wide('+0.0', fontOf(d.note, 600, f.mono));
	return [Math.ceil(Math.max(top, ...say.why.map((l) => wide(l, fontOf(d.why, 460, f.sans))))) + 2 * d.edge, Math.ceil(2 * d.edge + 0.74 * d.ask + 7 + d.lead * say.why.length + d.rule)];
};
/** The words, drawn for the frame to lay over itself: `v` the PMV now. */
const drawWords = (c: CanvasRenderingContext2D, say: Say, v: number, r: number, w: number, h: number, f: Fonts, small: boolean, hung: boolean) => {
	c.setTransform(r, 0, 0, r, 0, 0);
	c.textBaseline = 'alphabetic';
	const ink = dotB(v);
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
	c.fillStyle = '#fff';
	c.font = fontOf(d.ask, 600, f.sans);
	write(say.ask, x0, y);
	// the vote, at the far end of the question's line, in the scale's hue made light enough to be read on a floor in the sun
	c.textAlign = 'right';
	c.font = fontOf(d.note, 600, f.mono);
	c.fillStyle = ink === '#fff' ? '#fff' : v > 0 ? '#ffc6b0' : '#a8d3f2';
	write(vote1(v), x1, y);
	const by = x1 - c.measureText(vote1(v)).width - 6;
	c.font = fontOf(d.note, 460, f.sans);
	c.fillStyle = 'rgb(255 255 255 / 0.9)';
	write(SHORT, by, y);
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
};
/** Where the scale lies in the words' box (CSS px from its top): under them, or over them where they hang from it. */
const ruleOf = (small: boolean, h: number, hung: boolean) => (hung ? D[+small].edge : h - D[+small].edge);

// ------------------------------------------------------------------------------------------------------- the frame

const N_ID = IDS + 1;
/** The film's parts, of its height: the picture, the matte, the two rows of half panels. */
const PART = [680 / 2040, 680 / 2040, 340 / 2040] as const;
const v3 = (c: number[]) => `vec3(${c.map((v) => v.toFixed(5)).join(', ')})`;
const STOPS_N = LAB.length;

/** The slot's air: how squarely it turns from the ceiling down (2 a round quarter, more a squarer one; the second
 *  where it is to keep over the page's panel), and how many threads it is drawn in. */
const BEND = [2.6, 5] as const;
const THREADS = 10;

const frag = () => `${HEAD}
uniform sampler2D uKeep; // the loop's first frame as numbers. Above, red: the people's matte, green: whose place it is among those who sit, blue: among all; under it hair, skin, the PMV
uniform sampler2D uCause; // over the wide photograph, red: where the low sun falls in the room, green: the ceiling's slot
uniform sampler2D uWords; // the words (premultiplied)
uniform sampler2D uPast;  // the picture of the moment before the film's seam, with no words on it
uniform vec2 uKept;   // how much of it lies over the frame, and how far the frame has gone to the right since (device px)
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
uniform vec4 uPanel;  // the page's panel over the frame (device px): the air is faint behind it, and what is bright there held down
uniform float uPanelOn; // …as far as the panel is there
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
// The scale's colour at a PMV (labAt in office-scale.ts), in OKLab.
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
	// (at the way's one end both are nought, and the angle is anything: it is told there)
	float s = atan(x, max(z, 1e-6)) / 1.5707963;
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
	float clear_ = uPanel.z > uPanel.x ? mix(1.0 - 0.66 * uPanelOn, 1.0, smoothstep(0.0, 8.0, length(out_))) : 1.0;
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
		float first = smoothstep(-0.05, 0.05, uRead * 1.1 - 0.05 - d.g);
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
	if (uPanel.z > uPanel.x) c = mix(c, held(c, 0.2, 0.34), uPanelOn * (1.0 - smoothstep(-8.0, 64.0, boxAt(f, vec4(uPanel.xy, uPanel.zw - uPanel.xy), 0.0) / uDpr)));
	c = finish(grain(under(c, p), amt), p);
	// the picture of the moment before the seam, moved as the frame has moved since; what is written is of now
	if (uKept.x > 0.0) {
		vec2 g = (gl_FragCoord.xy + vec2(uKept.y, 0.0)) / uRes;
		if (g.x > 0.0 && g.x < 1.0) c = mix(c, texture(uPast, g).rgb, uKept.x);
	}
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
		// Nothing is laid behind the words. Only what is bright there (a desk, a window) is held down, by degrees and from far
		// round them, so that it has no edge; what is dark already is left as it is, and so are the people: whoever walks by
		// goes in front of the words.
		float near_ = boxAt(f, uAt, 0.5 * min(uAt.z, uAt.w)) / uDpr;
		c = mix(c, held(c, 0.2, 0.34), (1.0 - smoothstep(-16.0, 64.0, near_)) * uSay * (1.0 - m));
		vec2 t = (f - uAt.xy) / uAt.zw;
		if (all(greaterThan(t, vec2(0.0))) && all(lessThan(t, vec2(1.0)))) {
			vec4 w = texture(uWords, t) * uSay * (1.0 - m);
			c = c * (1.0 - w.a) + w.rgb;
		}
	}
	o = vec4(c, 1.0);
}`;
let shader = '';

// ------------------------------------------------------------------------------------------------- where words stand

/** How far the picture has grown by the last turn (it does a little all the while the page scrolls: pages/Landing.svelte),
 *  and the point it grows from. */
const ZOOM = 1.024;
const ORIGIN = [0.5, 0.62] as const;

/** Where the slot's two edges meet (of the wide photograph), how much nearer than over the one it falls on the air may
 *  leave it, and how far over the page's panel it then runs (CSS px). */
const VANISH = [1498.6 / 1920, 394 / 1080] as const;
const NEARER = 1.5;
const CLEAR = 38;

/** Set to the right of the middle, so that a frame narrower than the photograph keeps both the desks in the sun and those
 *  under the ceiling's slot. */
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
/** How the line runs from the words: which end of someone's it goes to, and whether they stand on the scale it leaves (0:
 *  it is under them) or hang from it (1: it is over them). */
type Way = { to: number; side: 0 | 1 };
/** Where the words stand, and the line from them: of one who sits the same throughout; of one who walks, one for each
 *  STRIDE steps of the film from the entry `since`. It is settled with the place, so that the line that was looked over is
 *  the line that is drawn. */
type Spot = { x: number; y: number; w: number; h: number; since: number; ways: readonly Way[] };
/** Where on someone the line ends: the point, the way out from there, and how far inside them the line is drawn to (their
 *  own edge ends it); and their PMV at that moment, whose mark on the scale it leaves. */
type End = { x: number; y: number; dx: number; dy: number; into: number; v: number };
/** How long the line from the words is to be (CSS px). */
const LEAD = [40, 90] as const;
/** The longest line to one who keeps their seat (one who walks away from the words may leave them further): the room between
 *  them is all the words have, so it grows with the frame. */
const farOf = (cssH: number) => Math.max(200, 0.3 * cssH);
/** What a place may cost at the most: past it the line would run over so much of the room that it is better unsaid. */
const WORST = 540;
/** What it costs that someone is shown small (told by the scroll, whose frame can go to any of them): so much for each px
 *  their height falls short of. */
const TINY = [80, 3] as const;
/** The scale lies on one side of the words for the whole of a turn. The line leaves it at the person's mark, and no flatter
 *  than so. */
const SIDES: readonly Way['side'][] = [0, 1];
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
type Cast = { m: number; spot: Spot | null; view: View };
/** Whether the words of two are of the same person, in the same place, with the frame as it is. */
const alike = (a: Cast, b: Cast | null) =>
	!!b && a.m === b.m && a.view[0] === b.view[0] && a.spot?.x === b.spot?.x && a.spot?.y === b.spot?.y && a.spot?.ways[0].side === b.spot?.ways[0].side;
/** Something worked out a little at a time. */
type Work<T> = Generator<void, T>;
/** How long a frame may go on looking for places (ms). */
const SLICE = 4;
/** The places last found, by the turn, and of which frames they are: where the scene is made again (its frame had been far
 *  out of view, or the tab hidden) none is looked for twice. */
const FOUND: { of: string; stood: readonly number[]; cast: (Cast | null | undefined)[] }[] = [];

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

export const office: Scene = {
	stem: 'own/open-j6',
	more: { uKeep: 'k.png', uCause: 'c.png' },
	get frag() {
		return (shader ||= frag());
	},
	focus: FOCUS,
	upright: MAP,
	uprightFocus: UP_FOCUS,
	// The five by the windows, in their colours: the upright composition is of the aisle, and the people in it are small.
	door: [0.15, 0.5],
	ink: { l: 0.7, c: 0.11, h: 197 },
	roams: true,
	high: true,
	beside: true,
	film: { box: [0, 400 / 1080, 1, 680 / 1080], matte: 0 },
	create(gl, prog, shown, again): Run {
		const u = U(gl, prog);
		const canvas = real(gl) ? (gl.canvas as HTMLCanvasElement) : null;
		const words = canvas ? canvasTexture(gl, prog, 9, 'uWords') : null;
		/** The picture taken just before the seam (told by the scroll): of which size of canvas (none: ''), where the frame then
		 *  was, when it was taken, and whether so late that it is the last of its loop; and which step of the loop it is of. */
		const past = canvas ? { ...pictureOf(gl, prog, 10, 'uPast'), of: '', gaze: 0, when: 0, late: false, step: 0 } : null;
		let lang: Lang = typeof document !== 'undefined' && document.documentElement.lang.startsWith('ko') ? 'ko' : 'en';
		const held = typeof matchMedia === 'undefined' ? null : matchMedia(UPRIGHT);
		/** The frame of the page this one is the picture of (pages/Landing.svelte, pages/Topic.svelte), and the shade the page
		 *  lays over it: stood down while the frame lays it itself (not while ?tone= gives it another). */
		const host = canvas?.closest<HTMLElement>('.scene, .head') ?? null;
		const shade = host?.querySelector<HTMLElement>(':scope > .shade') ?? null;
		let taken = false;
		let had = '';
		let t0 = -1;
		let still = false;
		let step = 0;
		/** How much of the frame is still the picture from before the seam (0 … 1): all that is said of someone goes over to the
		 *  loop's beginning with it, and not before it. */
		let keeps = 0;
		/** Someone's vote as the frame has it. */
		const voteNow = (i: number) => {
			const v = voteAt(i, step);
			return keeps && past ? v + (voteAt(i, past.step) - v) * keeps : v;
		};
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
		/** The page's scroll tells the story. */
		let scrolled = false;
		/** When the colour had come over the whole room, and where in its loop the film then was (s). */
		let full = shown ? -Infinity : Infinity;
		let began = 0;
		/** The frame was out of view until now. */
		let anew = false;
		/** The frame is one of the smaller (the words' measures), and how far in from its edge the page's column begins (CSS px). */
		let small = false;
		let column = 0;
		/** The left of what the frame shows, where it is going, and how fast (of the photograph's width, a second); at which size
		 *  of frame that is so, and how much of the width it then shows. */
		let gaze = 0;
		let aimed = 0;
		let speed = 0;
		let framed = '';
		let across_ = 0;
		/** The loop of film the tour is in, counted from the end of its seam's breath (−1: none). */
		let lap = -1;
		/** The turn now (−1: the whole room). */
		let turn = -1;
		/** Who takes each at this size (null: no one), and where their words stand, looked for a little with each frame
		 *  (undefined: not found yet). It is of this size, and of what of the page then stood where (`stood`), and of words
		 *  as large as they then were (`measured`), and of the picture as it moves or as it stands still (`iced`). */
		let cast: (Cast | null | undefined)[] = [];
		let jobs: (Work<Cast | null> | undefined)[] = [];
		let sized = '';
		let stood: number[] = [];
		let measured = '';
		let iced = false;
		/** Told by the scroll, who has each turn in this window (by the turn), as they last had words by them: though the film
		 *  stops, or goes on, it is theirs for as long as there is room for those words, which alone may go elsewhere. */
		let stays: (Cast | undefined)[] = [];
		const castOf = (k: number) => (k >= 0 ? (cast[k] ?? null) : null);
		// the light on the one shown and on the one before (into MARKS; −1: no one); the room's; the words' own coming and going
		const pick = { m: -1, w: 0, m0: -1, w0: 0, turn: -1 };
		let dark = 0;
		let lift = 1;
		// what the room keeps lit for the turn's reason (the sun, the slot), and the slot's air
		const stay = { sun: 0, slot: 0, wind: 0 };
		/** The words that are up: whose turn they are of, how far they are there, and who says them where. */
		let said: { turn: number; a: number; at: Cast | null } = { turn: -1, a: 0, at: null };
		/** What the panel is to say of the one shown, and what it last said. */
		let news = '';
		let given = '';
		/** No one shown, nothing said. */
		const clear = () => {
			pick.w = pick.w0 = 0;
			stay.sun = stay.slot = stay.wind = 0;
			said = { turn: -1, a: 0, at: null };
		};
		let airOf = [0, 0, 1, 1];
		let sink: [number, number] = [0, BEND[0]];
		const seen = new Float32Array(PEOPLE.length + 1).fill(1);
		let painted = '';

		/** Give the page its shade back (what the page has since set it to is left as it is). */
		const leaveShade = () => {
			if (taken && shade?.style.opacity === '0') shade.style.opacity = had;
			taken = false;
		};
		/** Where the page's shade lies on the frame, for the frame to lay it itself once it has been taken over. */
		const layShade = () => {
			if (!canvas || !shade) return;
			const [box, r] = [canvas.getBoundingClientRect(), shade.getBoundingClientRect()];
			gl.uniform3f(u('uVeil'), (box.top - r.top) / (r.height || 1), taken ? box.height / gl.drawingBufferHeight / (r.height || 1) : 0, held?.matches ? 1 : 0);
		};
		/** The canvas's box as laid out, before the picture's zoom (CSS px, page coordinates). */
		const laid = (cssW: number, cssH: number) => {
			const box = canvas!.getBoundingClientRect();
			return { left: box.left + (box.width - cssW) * ORIGIN[0], top: box.top + (box.height - cssH) * ORIGIN[1] };
		};
		/** How far something of the page's is there: its opacity, and that of all it lies in. */
		const thereOf = (el: Element | null) => {
			let a = el ? 1 : 0;
			for (let e = el; e && e !== host; e = e.parentElement) a *= Number(getComputedStyle(e).opacity);
			return a;
		};
		const fonts = (): Fonts => {
			const cs = getComputedStyle(canvas!);
			return { sans: cs.fontFamily || 'system-ui, sans-serif', mono: cs.getPropertyValue('--mono').trim() || 'ui-monospace, monospace' };
		};
		/** The left of what the frame shows where it has another size than it had: the middle of it stays where it was while
		 *  someone is shown. */
		const leftIn = (base: View) => (Math.abs(base[2] - across_) < 1e-3 ? gaze : pick.m >= 0 ? clamp(gaze + (across_ - base[2]) / 2, 0, 1 - base[2]) : base[0]);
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
		/** The point of the words' box the line leaves from: the person's own mark on the scale. */
		const outOf = (s: { x: number; y: number; w: number; h: number }, v: number, side: Way['side']): [number, number] => {
			const { edge } = D[+small];
			return [s.x + edge + toAxis(v) * (s.w - 2 * edge), s.y + ruleOf(small, s.h, side === 1)];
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
		 *  them that comes to no one else on its way, for less than `most`. Of no other place than that of `only`, if given. */
		function* spotOf(k: number, m: number, cssW: number, cssH: number, view: View, up: boolean, off: readonly Box[], f: Fonts, panel: Box | null, most: number, only?: Spot): Work<{ spot: Spot; cost: number } | null> {
			const l = lens(cssW, cssH, view);
			const path = pathOf(k, m);
			if (!path.every((b) => whole(b, l, cssW, cssH))) return null;
			// (where the frame moves to them, not to behind the page's words or its panel)
			if (scrolled && path.some((b) => off.some((q) => l.X(b[0]) < q[2] && l.X(b[2]) > q[0] && l.Y(b[1]) < q[3] && l.Y(b[3]) > q[1]))) return null;
			const [w, h] = sizeOf(sayOf(m, k)[lang], f, small);
			// (told by the scroll the words stand there for as long as the reader does, whoever walks by: those go in front of
			// them, and of the line, the less the better)
			const cells = scrolled && !frozen ? null : busyOf(frozen ? -1 : k, m);
			// (the words begin and end within the page's own column, like all that is written on the frame: on the right, where
			// the last ones stand, as far in as the picture's growing has by then carried them out)
			const m0 = Math.max(Math.min(column, 0.06 * cssW) - D[+small].edge, 4);
			const last = cssW - w - m0 - (1 - 1 / ZOOM) * ((1 - ORIGIN[0]) * cssW - m0 - D[+small].edge);
			const top = up ? 66 : 84;
			let best: Spot | null = null;
			let least = most;
			// (they have their own clear round them, and stand down to the frame's foot where it is a picture's edge: a phone's)
			const gap = -7;
			const foot = up ? 0 : 14;
			const far = farOf(cssH);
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
			// until no other can be better
			const free: { x: number; y: number; floor: number; passed: number }[] = [];
			// (no further off one who sits than their line can be long)
			const reach = sits ? far : Infinity;
			const [xs, ys] = [ends[0].map((e) => e.x), ends[0].map((e) => e.y)];
			const [x0, x1] = [Math.min(...xs) - reach - w, Math.min(Math.max(...xs) + reach, last)];
			const [y0, y1] = [Math.max(Math.min(...ys) - reach - h, top), Math.max(...ys) + reach];
			const across = only ? [only.x] : Array.from({ length: Math.max(Math.floor((x1 - m0) / 8) + 1, 0) }, (_, i) => m0 + 8 * i);
			if (!only && x1 === last && last > m0) across.push(last);
			for (let y = only ? only.y : cssH - h - foot; y >= (only ? Math.max(only.y, y0) : y0); y -= 4) {
				yield;
				if (y > y1) continue;
				for (const x of across) {
					if (x < x0 || x > x1) continue;
					if (off.some((q) => x < q[2] && x + w > q[0] && y < q[3] && y + h > q[1])) continue;
					if (path.some((b) => x - gap < l.X(b[2]) && x + w + gap > l.X(b[0]) && y - gap < l.Y(b[3]) && y + h + gap > l.Y(b[1]))) continue;
					let floor = 0;
					for (const es of ends) {
						let near = Infinity;
						for (const e of es) near = Math.min(near, Math.hypot(Math.max(x - e.x, 0, e.x - x - w), Math.max(y - e.y, 0, e.y - y - h)));
						floor += long(Math.max(near, LEAD[0])) / ends.length;
					}
					// (what is left to ask takes longer: only of those that could still be the best)
					if (floor >= least) continue;
					const at = [l.x(x - gap), l.y(y - gap), l.x(x + w + gap), l.y(y + h + gap)] as const;
					if (cells ? busyIn(cells, ...at) : onSeated(who, ...at)) continue;
					const passed = cells ? 0 : PASSING * passedBy(who, l.x(x), l.y(y), l.x(x + w), l.y(y + h));
					if (floor + passed < least) free.push({ x, y, floor: floor + passed, passed });
				}
			}
			free.sort((p, q) => p.floor - q.floor);
			for (const { x, y, floor, passed } of free) {
				if (floor >= least) break;
				yield;
				const box = { x, y, w, h };
				// the line: which end of theirs it goes to (one who sits keeps theirs, one who walks the side they are
				// on), as long as is read as a line and no longer, clear of chairs, of the others and of the slot's air
				const open_ = passed + 120 * offBare(l.x(x), l.y(y), l.x(x + w), l.y(y + h)) + blown.reduce((n, [ax, ay]) => n + (ax > x - gap && ax < x + w + gap && ay > y - gap && ay < y + h + gap ? 14 : 0), 0);
				if (open_ + floor - passed >= least) continue;
				const bareOf = (e: End, a: readonly [number, number], side: Way['side']) => {
					const [dx, dy] = [e.x - a[0], e.y - a[1]];
					const len = Math.hypot(dx, dy);
					// (away from the words, and not along the scale it leaves)
					if ((side === 1 ? -dy : dy) < STEEP * len) return Infinity;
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
						if (onAny(SEATS, wx, wy)) cost += 10;
						if (blown.some(([ax, ay]) => Math.hypot(ax - qx, ay - qy) < 14)) cost += 12;
					}
					return cost;
				};
				/** Of one who walks: the way through the lines from this side of the words that costs least, if it is less than `cap`. */
				const along = (side: Way['side'], cap: number): [number, Way[]] | null => {
					// the lines that come to no one from an entry's beginning to its end, and what each costs by its length
					// (none: the place is no good, and that entry is the first to be asked of the next)
					const at: number[][] = [];
					const blocked = (i: number) => {
						at[i] ??= momentsOf(i)[0].map((_, to) => {
							let most = 0;
							let by = 0;
							for (const es of momentsOf(i)) {
								const [q, a] = [es[to], outOf(box, es[to].v, side)];
								most = Math.max(most, bareOf(q, a, side));
								const [met, sat] = most < Infinity ? [meets(a, q, since + i), seated(a, q)] : [false, false];
								if (most === Infinity || ((met || sat) && cells)) return Infinity;
								by = Math.max(by, (met ? PASSED : 0) + (sat ? SAT : 0));
							}
							return most + by;
						});
						if (at[i].some((v) => v < Infinity)) return false;
						order.unshift(...order.splice(order.indexOf(i), 1));
						return true;
					};
					if (order.slice(0, 3).some(blocked)) return null;
					// roughly first, at the moments looked at above, by the likeliest line at each
					let cost = open_;
					const clutter: number[][] = ends.map(() => []);
					const clutterAt = (j: number, to: number) => (clutter[j][to] ??= clutterOf(ends[j][to], outOf(box, ends[j][to].v, side), Infinity));
					for (const [j, es] of ends.entries()) {
						let c = Infinity;
						for (const [to, e] of es.entries()) {
							const b = bareOf(e, outOf(box, e.v, side), side);
							if (b < c) c = Math.min(c, b + clutterAt(j, to));
						}
						cost += c / ends.length;
						if (cost >= cap) return null;
					}
					// then all through the turn: the way through those lines that costs least and seldom goes from one to another
					if ([...order].some(blocked)) return null;
					for (const [i, row] of at.entries()) {
						const j = Math.round((i / Math.max(count - 1, 1)) * (ends.length - 1));
						at[i] = row.map((v, to) => (v < Infinity ? v + clutterAt(j, to) : v));
					}
					let sum = at[0];
					const back: number[][] = [];
					for (let i = 1; i < count; i++) {
						const low = sum.indexOf(Math.min(...sum));
						back.push(sum.map((v, to) => (v <= sum[low] + TURNING ? to : low)));
						sum = at[i].map((v, to) => v + Math.min(sum[to], sum[low] + TURNING));
					}
					let to = sum.indexOf(Math.min(...sum));
					cost = open_ + sum[to] / count;
					const ways: Way[] = [];
					for (let i = count - 1; i >= 0; i--) {
						ways[i] = { to, side };
						if (i) to = back[i - 1][to];
					}
					return cost < cap ? [cost, ways] : null;
				};
				let cost = Infinity;
				let ways: Way[] = [];
				if (sits)
					for (const [to, e] of ends[0].entries())
						for (const side of SIDES) {
							const a = outOf(box, e.v, side);
							const cap = Math.min(cost, least);
							let c = open_ + bareOf(e, a, side);
							if (c < cap) c += clutterOf(e, a, cap - c);
							if (c >= cap) continue;
							if (seated(a, e)) c += cells ? Infinity : SAT;
							if (c >= cap) continue;
							c += order.reduce((n, i) => n + (meets(a, e, since + i) ? (cells ? Infinity : 8) : 0), 0);
							if (c < cap) [cost, ways] = [c, [{ to, side }]];
						}
				else
					for (const side of SIDES) {
						const it = along(side, Math.min(cost, least));
						if (it) [cost, ways] = it;
					}
				if (cost < least) {
					least = cost;
					best = { ...box, since, ways };
				}
			}
			return best && { spot: best, cost: least };
		}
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
		function* settle(k: number, cssW: number, cssH: number, up: boolean, off: readonly Box[], panel: Box | null): Work<Cast | null> {
			const f = fonts();
			const base = viewOf(cssW, cssH, up);
			const l = lens(cssW, cssH, base);
			// (whoever had the turn has it still, and their words stay where they are if nobody is in their way there)
			const was = stays[k];
			if (was?.spot) {
				const at = yield* spotOf(k, was.m, cssW, cssH, was.view, up, off, f, panel, WORST, was.spot);
				if (at) return { ...was, spot: at.spot };
			}
			const from = (was?.view ?? base)[0];
			/** What is so of someone at how much of the turn (0 … 1). */
			const part = (m: number, so: (b: number[]) => number) => pathOf(k, m).reduce((n, b, _, all) => n + so(b) / all.length, 0);
			const over = (a: number, b: number, c: number, d: number) => Math.max(Math.min(b, d) - Math.max(a, c), 0) / (b - a);
			const all = TURNS[k].who.filter((m) => !panel || scrolled || part(m, (b) => over(l.X(b[0]), l.X(b[2]), panel[0], panel[2]) * over(l.Y(b[1]), l.Y(b[3]), panel[1], panel[3])) < 0.75);
			// the first who can, unless the words would stand far off and the next has them nearer; the others only where whoever
			// had the turn had words by them and has nowhere for them any more, or had none and the film goes on
			for (const some of !was ? [all] : was.spot || !frozen ? [[was.m], all.filter((m) => m !== was.m)] : [[was.m]]) {
				let best: Cast | null = null;
				let least = WORST;
				for (const [n, m] of some.entries()) {
					const tiny = scrolled ? TINY[1] * Math.max(TINY[0] - part(m, (b) => l.Y(b[3]) - l.Y(b[1])), 0) : 0;
					for (const view of was ? [was.view, ...viewsOf(k, m, base)] : viewsOf(k, m, base)) {
						const less = 70 * n + tiny + (30 * Math.abs(view[0] - from)) / base[2];
						const at = yield* spotOf(k, m, cssW, cssH, view, up, off, f, panel, least - less);
						if (!at) continue;
						least = at.cost + less;
						best = { m, spot: at.spot, view };
					}
				}
				if (best) return best;
			}
			const who = was ? [was.m] : all;
			const seen = (m: number) => part(m, (b) => +whole(b, l, cssW, cssH));
			const m = who.find((m) => seen(m) > 0.99) ?? who.find((m) => seen(m) > 0.7) ?? (scrolled ? who[0] : undefined);
			return m === undefined ? null : { m, spot: null, view: was?.view ?? viewsOf(k, m, base)[0] };
		}
		// The words are drawn, so the face they are set in is asked for by them (it comes in pieces, by the letters): nothing on
		// the page may have asked for these. What was measured and drawn before a piece came is measured and drawn again.
		let faces = 0;
		let faced = -1;
		const facesIn = () => {
			faces++;
			again?.();
		};
		const called = new Set<Lang>();
		const callFaces = (l: Lang) => {
			if (!canvas || !document.fonts || called.has(l)) return;
			called.add(l);
			const f = fonts();
			const d = D[+small];
			const says = TURNS.flatMap((q, k) => q.who.map((m) => sayOf(m, k)[l]));
			void Promise.allSettled([
				document.fonts.load(fontOf(d.ask, 600, f.sans), says.map((s) => s.ask).join('')),
				document.fonts.load(fontOf(d.why, 460, f.sans), says.flatMap((s) => s.why).join('') + SHORT),
				document.fonts.load(fontOf(d.note, 600, f.mono), '0123456789.+−')
			]).then(facesIn);
		};
		if (canvas) document.fonts?.addEventListener('loadingdone', facesIn);
		/** The sizes of all the words there are, one after another. */
		const measure = () => {
			const f = fonts();
			return TURNS.map((q, k) => q.who.map((m) => sizeOf(sayOf(m, k)[lang], f, small)).join()).join();
		};
		/** Of the turns that may take a place in the story, the one that does: the first with room for its words (or whose place is
		 *  still to be looked for), else the first the frame shows; and before any other the one that has had it. */
		const asked = (js: readonly number[]) => {
			const may = (j: number) => cast[j] === undefined || castOf(j)?.spot;
			return js.find((j) => stays[j] && may(j)) ?? js.find(may) ?? js.find((j) => stays[j] && castOf(j)) ?? js.find((j) => castOf(j)) ?? js[0];
		};
		const toward = (v: number, to: number, by: number) => v + Math.sign(to - v) * Math.min(Math.abs(to - v), by);
		const ease = (v: number) => v * v * (3 - 2 * v);

		return {
			frame(t, dt, clip, filmed, read = 1, told) {
				if (canvas && gl.isContextLost()) {
					turn = -1;
					said = { turn: -1, a: 0, at: null };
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
				scrolled = told !== undefined;
				if (halt !== halted && (!film || hush === 1)) {
					[halted, clocked] = [halt, t];
					// (told by the scroll, where no film has moved, nothing in the picture changes with this: whoever has the light keeps it)
					if (film || !scrolled) {
						[dark, lift] = [0, 1];
						clear();
					}
				}
				const playing = film && !halted;
				stuck = toward(stuck, playing && t - went > STUCK ? 1 : 0, dt / 0.5);
				frozen = still || halted;
				step = playing ? Math.min(Math.floor(clamp(clip) * LOOP.steps), LOOP.steps - 1) : 0;
				/** Seconds into the loop of film. */
				const c = clamp(clip) * LOOP_S;
				// the colour comes over the room as the page lays its reading on; the story begins once it is all there, and again
				// where it has been away
				const on = still ? 1 : read;
				if (on < 1) full = Infinity;
				else if (full === Infinity) [full, loops, began] = [t, 0, playing ? c : 0];
				if (!canvas || !words || !past) return;
				const { w, h, ratio, cssW, cssH } = canvasSize(gl);
				const up = !!held?.matches;
				small = smallOf(cssW, cssH);
				callFaces(lang);
				if (shade) {
					// (the canvas comes over the still by degrees: until it is all there the page's shade stays over both,
					// and the two are changed for one another in one frame; the address may ask for another look, and leave
					// it again, on the same page)
					if (document.documentElement.dataset.e2Tone !== undefined) leaveShade();
					else if (!taken) {
						taken = Number(getComputedStyle(canvas).opacity) > 0.995;
						if (taken) [had, shade.style.opacity] = [shade.style.opacity, '0'];
						else if (still) again?.();
					}
					layShade();
				}
				// where the page's own words and its panel stand over the frame, as it is laid out
				const org = laid(cssW, cssH);
				const rel = (el: Element | null | undefined): Box | null => {
					const r = el?.getBoundingClientRect();
					return r && r.width && r.height ? [r.left - org.left, r.top - org.top, r.right - org.left, r.bottom - org.top] : null;
				};
				const title = host?.querySelector('.words .t-page') ?? null;
				const board = up ? null : (host?.querySelector('.office') ?? null);
				column = title ? title.getBoundingClientRect().left - org.left : 0.05 * cssW;
				const copy = up || !title ? [] : [...title.parentElement!.children].map(rel).filter((b) => b !== null);
				const around: Box | null = copy.length ? [Math.min(...copy.map((b) => b[0])), Math.min(...copy.map((b) => b[1])), Math.max(...copy.map((b) => b[2])), Math.max(...copy.map((b) => b[3]))] : null;
				const panel = rel(board);
				/** What the words of a turn keep off: the page's, and its panel. */
				const kept = () => {
					const grow = (b: Box, by: number): Box => [b[0] - by, b[1] - by, b[2] + by, b[3] + by];
					const panels = up ? [] : [...(host?.querySelectorAll('.panel') ?? [])].map(rel).filter((b) => b !== null);
					return [...(around ? [grow(around, 18)] : []), ...panels.map((b) => grow(b, 14))];
				};
				const base = viewOf(cssW, cssH, up);
				const key = `${cssW}x${cssH}@${ratio}:${up}:${lang}:${scrolled}`;
				const bounds = [around, panel].flatMap((b) => b ?? [0, 0, 0, 0]);
				const sizes = key !== sized || faced !== faces ? measure() : measured;
				faced = faces;
				const shifted = (at: readonly number[]) => bounds.some((v, i) => Math.abs(v - at[i]) > 1.5);
				const other = key !== sized || sizes !== measured || shifted(stood);
				if (other || frozen !== iced) {
					if (key !== sized) stays = [];
					else if (scrolled && frozen !== iced)
						for (const js of STORY) {
							const j = asked(js);
							const now = castOf(j);
							const kept = now?.spot ? now : (stays[j] ?? now ?? undefined);
							for (const i of js) stays[i] = i === j ? kept : undefined;
						}
					// (words that stand by what the page then was are not left there: they come anew)
					if (other) said = { turn: -1, a: 0, at: null };
					const of = `${key}:${frozen}:${sizes}`;
					const had = FOUND.find((q) => q.of === of && !shifted(q.stood));
					[sized, measured, stood, iced, cast, jobs] = [key, sizes, bounds, frozen, had?.cast ?? [], []];
					if (!had) FOUND.splice(0, FOUND.length, { of, stood, cast }, ...FOUND.slice(0, 3));
					// (what was found when the turn was another's is not for whoever has it now)
					for (const [j, one] of stays.entries()) if (one && cast[j] && cast[j].m !== one.m) cast[j] = undefined;
				}
				gl.uniform4fv(u('uCopy'), around ? around.map((v) => v * ratio) : [0, 0, 0, 0]);
				gl.uniform1f(u('uShade'), around ? thereOf(title) : 0);
				gl.uniform4fv(u('uPanel'), panel ? panel.map((v) => v * ratio) : [0, 0, 0, 0]);
				gl.uniform1f(u('uPanelOn'), panel ? thereOf(board) : 0);
				gl.uniform1f(u('uDpr'), ratio);
				/** All of it is to be as the page has it, with no coming or going. */
				const there = scrolled && anew && on === 1;
				anew = false;
				// Places are looked for a little with each frame, so that no frame waits for them (all at once where the picture is to be
				// whole with this one).
				const until = still || there ? Infinity : performance.now() + SLICE;
				/** Whether the place of a turn is found, having looked for it as long as this frame may. */
				const placed = (j: number) => {
					while (cast[j] === undefined) {
						const { done, value } = (jobs[j] ??= settle(j, cssW, cssH, up, kept(), panel)).next();
						if (done) [cast[j], jobs[j]] = [value, undefined];
						else if (performance.now() >= until) return false;
					}
					return true;
				};
				/** The same of a place in the story, whichever turn takes it. */
				const ready = (js: readonly number[]) => {
					while (cast[asked(js)] === undefined) if (!placed(asked(js))) return false;
					return true;
				};
				// whose turn it is by the story's time: the page's scroll, the film's, or the clock's where no film moves; and `left`, how
				// long the turn has still to go
				let k = -1;
				let left = Infinity;
				/** The whole room is to have its light (rather than wait in the dark for the next one). */
				let rest = true;
				if (still) k = HELD.find((j) => placed(j) && castOf(j)?.spot) ?? HELD.find((j) => castOf(j)) ?? -1;
				else if (scrolled) {
					const x = told! / (1 - END);
					const now = on === 1 && x < 1 && (told! > 0 || t - full >= FIRST_S) ? STORY[Math.floor(x * STORY.length)] : null;
					// (until its place is found the light stays where it is; the others' are looked for before they are asked for)
					if (now) k = ready(now) ? asked(now) : pick.turn;
					if (!there) STORY.every(ready);
				} else if (on === 1) {
					let next = -1;
					if (playing) {
						const time = loops * LOOP_S + c;
						k = TURNS.findIndex((q) => time >= q.from && time < q.to);
						next = Math.max(TURNS.findIndex((q) => q.from > time), 0);
						rest = time < TURNS[0].from || time >= REST || stuck > 0;
						// (one that had long begun when the colour was over the room is let go)
						if (k >= 0 && !loops && TURNS[k].from < began - UNDER_WAY) [k, rest] = [-1, true];
						left = k >= 0 ? TURNS[k].to - time : 0;
					} else if (frozen) {
						const time = ((t - Math.max(clocked, full)) % FROZEN_TOUR) - FROZEN_FROM;
						const n = Math.floor(time / FROZEN_S);
						k = SEATED[n] ?? -1;
						next = SEATED[n + 1] ?? SEATED[0];
						left = (n + 1) * FROZEN_S - time;
					}
					// (the next one's place is looked for before it comes)
					if ((k < 0 || placed(k)) && next >= 0) placed(next);
				}
				const shownNow = castOf(k);
				turn = shownNow ? k : -1;
				/** Who has the light (−1: no one). One whose place is looked for again, the frame being of another size, keeps it. */
				const m = shownNow?.m ?? (k >= 0 && k === pick.turn && cast[k] === undefined ? pick.m : -1);
				const how = m < 0 ? '' : MARKS[m].how;
				// (a turn no one can take is given to the whole room in its colour)
				if (k >= 0) rest = cast[k] === null;
				// what the frame shows: it begins as the still has it, and goes over to each who is shown once the words of the one
				// before are gone; where the whole room has its light, back to where it began
				const frame_ = `${cssW}x${cssH}:${up}`;
				if (framed !== frame_) [gaze, speed] = [leftIn(base), 0];
				const goal = !scrolled ? base[0] : shownNow ? shownNow.view[0] : m >= 0 ? gaze : base[0];
				/** The words that are up are those to be up, where they are to stand; or that is being looked for again, the film having
				 *  stopped or gone on, and they wait. */
				const same = said.turn === turn && (!said.at || alike(said.at, shownNow));
				const waits = !!said.at && said.turn === k && cast[k] === undefined;
				if (!scrolled || there || framed !== frame_ || same || said.a < 0.04) aimed = goal;
				[framed, across_] = [frame_, base[2]];
				if (!scrolled || there) [gaze, speed] = [aimed, 0];
				else {
					// (a spring that comes to rest without going past)
					const [off, e] = [gaze - aimed, Math.exp(-GLIDE * dt)];
					const push = (speed + GLIDE * off) * dt;
					[gaze, speed] = [aimed + (off + push) * e, (speed - GLIDE * push) * e];
				}
				const view: View = [gaze, base[1], base[2], base[3]];
				gl.uniform4fv(u('uCrop'), view);
				gl.uniform4f(u('uMap'), 0, 0, 1, 1);
				// the seam: the frame's light down before it and back after it; told by the scroll no breath, but the picture of the
				// moment before over the frame
				const on_ = c < 1 ? c + LOOP_S : c;
				const breath = playing && !scrolled ? ease(clamp((on_ - SEAM.from + SEAM.fall) / SEAM.fall)) * (1 - ease(clamp((on_ - SEAM.to) / SEAM.rise))) : 0;
				const size = `${w}x${h}`;
				const nears = scrolled && playing && c >= PAST.from && c < SEAM.from;
				const lies = scrolled && playing && !there && on_ >= SEAM.from && past.of === size ? (1 - ease(clamp((on_ - SEAM.to) / PAST.over))) * (1 - ease(stuck)) : 0;
				if (!lies && !nears) past.of = '';
				keeps = lies;
				gl.uniform2f(u('uKept'), lies, ((gaze - past.gaze) / base[2]) * w);
				if (still || there) {
					[pick.m, pick.w, pick.m0, pick.w0, pick.turn] = [m, m < 0 ? 0 : 1, -1, 0, k];
					[dark, lift] = m < 0 ? [0, 1] : [1, 0];
					said = { turn, a: turn < 0 ? 0 : 1, at: shownNow };
					[stay.sun, stay.slot, stay.wind] = [+BY_SUN.includes(how), +(how === 'slot'), +(how === 'slot')];
				} else {
					// (past the end of a breath, whatever was there before it is over, though not one frame was drawn within it)
					const now = playing && !scrolled ? Math.floor(loops + (c - (SEAM.to + SEAM.rise - LOOP_S)) / LOOP_S + TOUR) % TOUR : -1;
					if (now !== lap && lap >= 0) clear();
					lap = now;
					if (k !== pick.turn) {
						if (pick.w > 0.01) [pick.m0, pick.w0] = [pick.m, pick.w];
						[pick.m, pick.w, pick.turn] = [m, 0, k];
					} else if (m !== pick.m) {
						// (the frame is of another size, or its words of another length, and the turn is another's: the light is on
						// them at once, as the words are theirs)
						if (pick.m >= 0) pick.w0 = 0;
						[pick.m, pick.w] = [m, m < 0 ? 0 : pick.w];
					}
					pick.w = toward(pick.w, m < 0 ? 0 : 1, dt / PASS);
					pick.w0 = toward(pick.w0, 0, dt / (m < 0 ? OUT : PASS));
					stay.sun = toward(stay.sun, BY_SUN.includes(how) ? 1 : 0, dt / LEAVE);
					stay.slot = toward(stay.slot, how === 'slot' ? 1 : 0, dt / LEAVE);
					// (the air comes a little after the one it falls on is lit, and is gone before the seam)
					stay.wind = toward(stay.wind, how === 'slot' && pick.w > 0.5 && left > OUT ? 1 : 0, dt / (left > OUT ? 0.9 : OUT));
					if (m >= 0 || rest) {
						dark = toward(dark, m < 0 ? 0 : 1, dt / (m < 0 ? 0.8 : LEAVE));
						lift = toward(lift, m < 0 ? 1 : 0, dt / (m < 0 ? COME : LEAVE));
					}
					// the words are gone as their turn ends, before the next ones come (told by the scroll no one knows beforehand
					// when that is: they go then, as they do where they are to stand elsewhere), and those come once the frame shows
					// whom they are of
					if (same) said.at = shownNow;
					else if (!waits) {
						if (scrolled && said.at) said.a = toward(said.a, 0, dt / OUT);
						if (!scrolled || !said.a || !said.at) said = { turn, a: 0, at: shownNow };
					}
					if (said.at && said.at === shownNow && left >= 0.28 && pick.w > 0.6 && Math.abs(gaze - goal) < NEAR * base[2]) said.a = toward(said.a, 1, dt / 0.35);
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
				const wind = how === 'slot' ? airTo(m, markAt(m, step), l, panel) : null;
				if (wind) {
					airOf = [wind.from[0] * ratio, wind.from[1] * ratio, wind.to[0] * ratio, wind.to[1] * ratio];
					sink = [wind.sink, wind.bend];
				}
				gl.uniform4fv(u('uAir'), airOf);
				gl.uniform2f(u('uSink'), ...sink);
				gl.uniform1f(u('uWind'), airOf[3] > airOf[1] ? ease(stay.wind) : 0);
				gl.uniform1f(u('uRoom'), lift);
				gl.uniform1f(u('uDark'), ease(dark));
				const idOf = (i: number) => (i < 0 ? -9 : MARKS[i].id);
				gl.uniform4f(u('uPick'), idOf(pick.m), ease(pick.w), idOf(pick.m0), ease(pick.w0));
				const now = said.at;
				news = `${now ? now.m : ''}:${+!!now?.spot}:${said.a}:${lang}:${+still}${+halted}`;
				gl.uniform1f(u('uOf'), idOf(now ? now.m : -1));
				const said_ = now?.spot ? ease(said.a) : 0;
				gl.uniform1f(u('uSay'), said_);
				if (now?.spot) {
					// (the words stand in the room: they go with it as the frame moves)
					const s = { ...now.spot, x: now.spot.x + ((now.view[0] - gaze) / base[2]) * cssW };
					gl.uniform4f(u('uAt'), Math.round(s.x * ratio), Math.round(s.y * ratio), Math.round(s.w * ratio), Math.round(s.h * ratio));
					const way = s.ways[clamp(Math.floor(step / STRIDE) - s.since, 0, s.ways.length - 1)];
					const v = voteNow(MARKS[now.m].who);
					const a = outOf(s, v, way.side);
					const q = aim(endsOf(now.m, step, l)[way.to]);
					// (one who walks is somewhere else after the seam: the line lets go of them before it, and goes out to them
					// again as the loop's beginning comes)
					const moves = scrolled && playing && !there && MARKS[now.m].box.length > WIDTH;
					const out = on_ < SEAM.from ? 1 - clamp((on_ - SEAM.from + OUT) / OUT) : clamp((on_ - SEAM.to) / PAST.over);
					const far = moves ? Math.max(ease(out), ease(stuck)) : 1;
					gl.uniform4f(u('uLead'), a[0] * ratio, a[1] * ratio, (a[0] + (q[0] - a[0]) * far) * ratio, (a[1] + (q[1] - a[1]) * far) * ratio);
					// (drawn again once it reads otherwise, or its place on the scale has moved enough to be seen)
					const mark = `${now.m}:${said.turn}:${vote1(v)}:${Math.round(v * 50)}:${way.side}:${faces}:${sized}`;
					if (mark !== painted) {
						painted = mark;
						const [cw, ch] = [Math.round(s.w * ratio), Math.round(s.h * ratio)];
						words.paint(cw, ch, (c) => drawWords(c, sayOf(now.m, said.turn)[lang], v, ratio, s.w, s.h, fonts(), small, way.side === 1));
					}
				}
				// The picture the seam is to have over it: this very frame, with no words on it, drawn first and kept.
				if (nears && !there && (past.of !== size || t - past.when >= PAST.again || (c >= PAST.last && !past.late))) {
					gl.uniform1f(u('uSay'), 0);
					gl.drawArrays(gl.TRIANGLES, 0, 3);
					past.copy(w, h);
					gl.uniform1f(u('uSay'), said_);
					[past.of, past.gaze, past.when, past.late, past.step] = [size, gaze, t, c >= PAST.last, step];
				}
			},
			reading(l: Lang): Reading {
				if (l !== lang) {
					lang = l;
					again?.();
				}
				const say = PANEL[l];
				// (everyone, those the seam lets out for a moment too: they have not left the office)
				const votes = PEOPLE.map((_, i) => voteNow(i));
				const ok = votes.filter(within).length;
				given = news;
				// (the scale's mark comes and goes with the words, not before them)
				const one = said.a > 0 ? said.at : null;
				const says = one && sayOf(one.m, said.turn)[l];
				const who = one ? MARKS[one.m].who : -1;
				const v = who >= 0 ? voteNow(who) : 0;
				const second = turnOf('walk') === asked(STORY[1]) ? 'walk' : 'rise';
				return {
					title: say.title,
					rows: [[say.ask, `${ok}/${votes.length}`]],
					chart: {
						kind: 'office',
						ask: say.ask,
						count: [...say.of(ok, votes.length)] as [string, string, string],
						words: [say.cold, say.ok, say.hot],
						range: [toAxis(-COMFORT), toAxis(COMFORT)],
						ramp: RAMP_B,
						dots: votes.map((p) => ({ x: toAxis(p), c: dotB(p) })),
						marked: who >= 0 ? { x: toAxis(v), c: dotB(v), pmv: signed(v), who, a: ease(said.a) } : null,
						key: KEY[l].map((w, i) => ({ c: dotB([-0.9, 0, 0.9][i]), say: w })),
						line: one && says && !one.spot ? { say: `${SHORT} ${vote1(v)} · ${says.brief}`, c: dotB(v) } : null,
						said: says ? heard(says, v, l) : null
					},
					// (the scene's own description is of the film and its tour)
					alt: still ? officeHeldAlt(one ? MARKS[one.m].how : null)[l] : scrolled ? officeToldAlt(second, frozen)[l] : halted ? officeSeatedAlt[l] : undefined
				};
			},
			due: () => news !== given,
			afresh() {
				anew = true;
			},
			view(w, h) {
				const base = viewOf(w, h, !!held?.matches);
				return [leftIn(base), base[1], base[2], base[3]];
			},
			resized() {
				// (what stands at places of the old size is left out of the one picture drawn before the next frame)
				for (const name of ['uSay', 'uWind', 'uPanelOn', 'uShade']) gl.uniform1f(u(name), 0);
				gl.uniform2f(u('uKept'), 0, 0);
				layShade();
			},
			dispose() {
				words?.dispose();
				past?.dispose();
				if (canvas) document.fonts?.removeEventListener('loadingdone', facesIn);
				leaveShade();
			},
			blankWhenLost: true,
			// (with motion reduced it holds one turn, not the tour: what it says of them is in the panel, to be read out)
			heldAsStill: true
		};
	}
};
