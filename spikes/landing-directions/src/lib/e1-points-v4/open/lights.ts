// The lights of the opened building's rooms. Left alone, a room comes on or goes off now and then. Where the building
// thinks ahead (the AI area), it does so in rounds: what goes on in the lit rooms runs to one office, the office works
// out the next hours, the rooms that will be needed fill with a cold light first, and then the building follows.
import type { TopicId } from '#lib/site/topics.js';
import type { Numbers } from '../dots/field.js';
import { boxOf, OFFICE, PLANT, ROOMS, STOREYS } from './plan.js';

/** s of a round of the mind: the signals set out, the office works, its word goes out, the rooms follow, all rest */
export const MIND = { set: 0.2, there: 1.9, out: 2.7, told: 4.1, follow: 4.7, round: 8.2 };

const N = ROOMS.length;
const own = ROOMS.map(([, , , lit]) => lit !== 2);
/** the rooms the lights go on and off in */
const free = ROOMS.map((_, i) => i).filter((i) => own[i] && i !== PLANT && i !== OFFICE);
/** how far a room is from the office, along the shaft (units) */
const far = ROOMS.map(([f, l, r]) => Math.abs((l + r) / 2 - 1015) + Math.abs(STOREYS[f][0] - STOREYS[3][0]));
const FAR = Math.max(...far);

export class Lights {
	/** four rows of a texel a room: left, top, right, bottom · light (0 dark … 1 lit), the cold light of what is to come,
	 *  whether it speaks to the office in this round, whether the office speaks to it · and two of its morning (tomorrow.ts) */
	readonly sheet: Numbers = { w: N, h: 4, data: new Float32Array(N * 16), per: 4 };
	/** s into the round of the mind */
	mind = 0;
	private light = new Float32Array(N);
	private cold = new Float32Array(N);
	private on = ROOMS.map(([, , , lit]) => lit === 1);
	private next = [...this.on];
	private says = new Float32Array(N);
	private hears = new Float32Array(N);
	private wait = 1.2;
	private held = new Float32Array(N);
	private seed = 7;

	constructor() {
		for (let i = 0; i < N; i++) this.sheet.data.set(boxOf(i), i * 4);
	}

	private rand() {
		this.seed = (this.seed * 16807) % 2147483647;
		return this.seed / 2147483647;
	}

	/** another hour of the building: about as many rooms lit, a good part of them others */
	private plan() {
		this.next = this.on.map((x, i) => (free.includes(i) ? (this.rand() < 0.62 ? this.rand() < 0.56 : x) : x));
		for (let i = 0; i < N; i++) {
			this.says[i] = own[i] && i !== OFFICE && this.on[i] ? 1 : 0;
			this.hears[i] = i !== OFFICE && this.next[i] !== this.on[i] ? (this.next[i] ? 1 : 0.4) : 0;
		}
	}

	/** The mind begins a round of its own (the area has just been chosen). */
	begin() {
		this.mind = 0;
		this.plan();
	}

	/**
	 * open: up to where the building has come open (a height of the picture: what is under it is open)
	 * pick: how far each area is chosen (0…1); dim: how far the rooms' light is held down for the sake of what is drawn
	 * over them; touched: the room under the pointer (-1 none)
	 */
	step(dt: number, open: number, pick: Record<TopicId, number>, dim: number, touched: number, calm: boolean) {
		const thinks = pick.ai > 0.5, m = this.mind;
		if (thinks) {
			this.mind += dt;
			if (m < MIND.follow + 1.6 && this.mind >= MIND.follow + 1.6) this.on = [...this.next];
			if (this.mind >= MIND.round) this.begin();
		} else if (!calm && (this.wait -= dt) < 0) {
			// a room comes on or goes off, so that about two in three are lit
			const lit = free.filter((i) => this.on[i]).length / free.length, turn = lit < 0.58 ? false : lit > 0.74 ? true : this.rand() < 0.5;
			const those = free.filter((i) => this.on[i] === turn);
			const i = those[Math.floor(this.rand() * those.length)];
			if (i !== undefined) this.on[i] = !turn;
			this.wait = 1.1 + this.rand() * 1.5;
		}
		const d = this.sheet.data, ease = (rate: number) => (calm ? 1 : 1 - Math.exp(-dt * rate));
		for (let i = 0; i < N; i++) {
			const [, , , bottom] = boxOf(i);
			let want = this.on[i] ? 1 : 0, cold = 0;
			if (thinks && i !== OFFICE) {
				const k = far[i] / FAR, told = MIND.out + 0.15 + k * (MIND.told - MIND.out - 0.15), at = MIND.follow + k * 1.3;
				// its word passes through every room as a cold light, and stays where a room will be needed
				if (own[i] && this.mind > told) cold = 0.9 * Math.exp(-(this.mind - told) / 0.24);
				if (this.next[i] !== this.on[i]) {
					if (this.mind > told && this.mind < at + 0.2 && this.next[i]) cold = Math.max(cold, 0.95);
					if (this.mind > at) want = this.next[i] ? 1 : 0;
				}
			}
			if (i === OFFICE && thinks) {
				const works = bump(this.mind, MIND.there - 0.35, MIND.out + 0.7);
				want = 0.8 + 0.25 * works;
				cold = 0.12 + 1.5 * works;
			}
			want *= 1 - (i === OFFICE && thinks ? dim * 0.5 : dim);
			this.held[i] = i === touched ? 2.2 : calm ? 0 : Math.max(0, this.held[i] - dt);
			if (this.held[i] && own[i]) want = 1.08;
			// (a room behind the front that is still there is dark; it comes on when that has gone from before it)
			if (open > bottom - 40 && !calm) want = 0;
			if (!own[i]) want = 1;
			this.light[i] += (want - this.light[i]) * ease(want > this.light[i] ? 7 : 4.5);
			this.cold[i] += (cold - this.cold[i]) * ease(cold > this.cold[i] ? 13 : 6);
			d[N * 4 + i * 4] = this.light[i];
			d[N * 4 + i * 4 + 1] = this.cold[i];
			d[N * 4 + i * 4 + 2] = this.says[i];
			d[N * 4 + i * 4 + 3] = this.hears[i];
		}
	}
}

/** 0 outside a…b, 1 in the middle */
const bump = (x: number, a: number, b: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return Math.sin(Math.PI * t) ** 2;
};
