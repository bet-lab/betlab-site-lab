// The landing's AI scene as a photograph that comes apart into grains (`?ai=n`, scenes.ts `trialPhoto`):
// an office campus on a square plate of ground, seen from high above at an angle, on the page's paper.
// The plate's rim and underside loosen into grains that thin out onto the paper (MEDIA.md), and what is
// computed is drawn in the same grains, in the space over the campus, with the photograph's own camera
// (depth-cam.ts), so that it stands among the buildings and recedes with them.
//
// Over the street that runs through the campus stands the campus's load against the hours, along the
// street: the hours measured are a fine curtain of ink grains under the line of the load, far down the
// street; the hours ahead, toward the viewer, are a cloud of blue grains round the forecast, dense where
// the load is likely and wider the farther ahead. Each hour, in turn:
// 1. the rooftop machines' readings rise from them as loose grains and gather at the present;
// 2. the present brightens (the model takes them in), and the forecast's grains draw in toward it and
//    spread out again to the new forecast, the nearer hours first;
// 3. grains fall from the next hours back down to the machines (the decisions), and each roof takes a
//    soft ring of light;
// 4. the hour passes: everything moves one hour nearer, the next hour's grains join the measured line, and
//    the oldest hour comes apart off the far end, as the plate's rim does.
// No grain runs along a drawn line: each flies its own loose path, and the cloud breathes in and out.
import type { FrameId, MakePainter, View } from '../scenes.js';
import { bump, clamp, ease, lensOf, type Cam3, type Crop, type Lens } from './depth-cam.js';

const CAM: Cam3 = { pos: [292, 262, 292], target: [0, 30, 0], fov: 30 };
const CROP: Record<FrameId, Crop> = { L: [0, 0.17, 1, 0.92], V: [0.1, 0, 0.9, 1] };
/** the rooftop machines the photograph shows (x, top y, z, m), all in view from the camera (the guide's) */
const MACHINES: readonly (readonly [number, number, number])[] = [
	[-48.1, 25.8, -23.52],
	[-53.71, 25.8, -25.16],
	[-36.98, 25.8, -37.88],
	[-39.1, 25.8, -47.92],
	[-9.42, 33.8, -51.09],
	[-8.06, 33.8, -41.84],
	[1.9, 33.8, -39.47],
	[55.27, 21.8, -41.1],
	[37.59, 21.8, -23.17],
	[40.79, 21.8, -38.03],
	[-38.05, 19.8, 40.57],
	[-48.77, 21, 37.23],
	[-52.33, 19.8, 36.41],
	[0.63, 27.8, 48.86],
	[-3.12, 29, 22.67],
	[12.56, 29, 36.75],
	[6.51, 27.8, 38.82],
	[39.32, 23.8, 22.84],
	[42.52, 25, 37.94],
	[51.44, 23.8, 34.44],
	[50.91, 23.8, 24.42]
];
const NM = MACHINES.length;

/** the hours along the street (x, m), the present's place, and the load's height over it */
const HOUR = 6;
const NOW = -6;
const PAST = 10;
const AHEAD = 12;
const BASE = 84;
const AMP = 15;
/** the floor of the measured curtain */
const FLOOR = BASE - AMP * 1.6;

/** the campus's load at an hour (any real number; a day is 24 hours) */
const load = (h: number) => 0.55 * Math.sin(0.2618 * h) + 0.25 * Math.sin(0.83 * h + 1) + 0.14 * Math.sin(1.9 * h - 0.6);
/** what the model makes of an hour `l` ahead, as it stands at hour `k`: the truth and an error that grows with the lead */
const mean = (k: number, l: number) => load(k + l) + 0.2 * Math.sin(1.7 * k + 0.45 * l) * (l / AHEAD);
const spread = (l: number) => 0.07 + 0.055 * l;

/** one hour, s, and its steps */
const CYCLE = 9;
const T_RISE = [0, 2.9] as const;
const T_MODEL = [2.5, 3.6] as const;
const T_FORM = [3.0, 5.0] as const;
const T_DOWN = [5.0, 7.0] as const;
const T_GLOW = [6.0, 8.2] as const;
const T_SHIFT = [7.2, 9.0] as const;
/** the still (reduced motion): the forecast formed, the decisions landed, the roofs alight */
const STILL_TAU = 6.9;

const seeded = (seed: number) => () => {
	seed = (seed * 1664525 + 1013904223) >>> 0;
	return seed / 4294967296;
};
const gauss = (rand: () => number) => {
	const u = Math.max(1e-6, rand());
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
};

/** the looks: ink (measured), blue (forecast, decisions), pale ink (readings), grey (the hours' ticks); eight strengths each */
const INKS = [
	[52, 62, 76],
	[58, 112, 168],
	[74, 88, 108],
	[150, 156, 164]
] as const;
const LEVELS = 8;
const STYLE = INKS.flatMap((c) => Array.from({ length: LEVELS }, (_, a) => `rgba(${c[0]},${c[1]},${c[2]},${(((a + 1) / LEVELS) * 0.95).toFixed(3)})`));
const INK = 0;
const BLUE = 1;
const READ = 2;
const TICK = 3;

// ---------------------------------------------------------------- the grains (made once)
/** the measured curtain: each grain in one of the past hours' slots, at a share of the hour, and how far down the curtain */
const NP = 1600;
const pslot = new Uint8Array(NP);
const pfrac = new Float32Array(NP);
const pdown = new Float32Array(NP);
const pz = new Float32Array(NP);
const psize = new Float32Array(NP);
/** its scatter off the far end: a direction */
const psx = new Float32Array(NP);
const psy = new Float32Array(NP);
/** the forecast: each grain in one of the hours ahead's slots, its place in the spread (z-score), its depth */
const NF = 1800;
const fslot = new Uint8Array(NF);
const ffrac = new Float32Array(NF);
const fg = new Float32Array(NF);
const fz = new Float32Array(NF);
const fsize = new Float32Array(NF);
/** the readings: per machine, grains with a start, a length and a sideways bow */
const PER = 44;
const NRD = NM * PER;
const rt0 = new Float32Array(NRD);
const rdur = new Float32Array(NRD);
const rbx = new Float32Array(NRD);
const rby = new Float32Array(NRD);
const rbz = new Float32Array(NRD);
const rjx = new Float32Array(NRD);
const rjz = new Float32Array(NRD);
/** the decisions: per machine, grains from a lead ahead down to the machine */
const DPER = 26;
const ND = NM * DPER;
const dt0 = new Float32Array(ND);
const ddur = new Float32Array(ND);
const dlead = new Float32Array(ND);
const dg = new Float32Array(ND);
const dbx = new Float32Array(ND);
const dbz = new Float32Array(ND);
(() => {
	const rand = seeded(4242);
	for (let i = 0; i < NP; i++) {
		pslot[i] = i % PAST;
		pfrac[i] = rand();
		// most grains near the line, fewer down the curtain; one in five on the line itself
		pdown[i] = i % 7 === 0 ? 0 : rand() ** 2.1;
		pz[i] = (rand() - 0.5) * 1.6;
		psize[i] = i % 7 === 0 ? 0.3 + 0.12 * rand() : 0.24 + 0.22 * rand();
		const a = rand() * Math.PI * 2;
		psx[i] = Math.cos(a);
		psy[i] = -0.6 - rand();
	}
	for (let i = 0; i < NF; i++) {
		fslot[i] = i % AHEAD;
		ffrac[i] = rand();
		let g = gauss(rand);
		while (Math.abs(g) > 2.6) g = gauss(rand);
		fg[i] = g;
		fz[i] = gauss(rand) * 1.2;
		fsize[i] = 0.26 + 0.24 * rand();
	}
	for (let m = 0; m < NM; m++)
		for (let j = 0; j < PER; j++) {
			const i = m * PER + j;
			rt0[i] = T_RISE[0] + (m / NM) * 0.5 + rand() * 0.9;
			rdur[i] = 1.3 + rand() * 0.6;
			rbx[i] = (rand() - 0.5) * 18;
			rby[i] = 8 + rand() * 14;
			rbz[i] = (rand() - 0.5) * 18;
			rjx[i] = (rand() - 0.5) * 1.6;
			rjz[i] = (rand() - 0.5) * 1.6;
		}
	for (let m = 0; m < NM; m++)
		for (let j = 0; j < DPER; j++) {
			const i = m * DPER + j;
			dt0[i] = T_DOWN[0] + rand() * 0.7;
			ddur[i] = 1.0 + rand() * 0.5;
			dlead[i] = 0.4 + rand() * 1.8;
			dg[i] = gauss(rand) * 0.7;
			dbx[i] = (rand() - 0.5) * 12;
			dbz[i] = (rand() - 0.5) * 12;
		}
})();

export const makeAIDust: MakePainter = ({ front }) => {
	let view: View | undefined;
	let lens: Lens | undefined;
	let clock = 0;
	const q = [0, 0, 0];
	const p3 = [0, 0, 0];
	const N = NP + NF + NRD + ND + 600;
	const gx = new Float32Array(N);
	const gy = new Float32Array(N);
	const gr = new Float32Array(N);
	const key = new Int32Array(N);
	const counts = new Int32Array(STYLE.length + 1);
	const order = new Int32Array(N);
	let n = 0;
	/** the machines in this box: their place (CSS px), and the scale there (px per m) */
	const mx = new Float32Array(NM);
	const my = new Float32Array(NM);
	const ms = new Float32Array(NM);
	/** a soft ring of light, drawn once for the box; laid on the roofs in perspective */
	const glowCv = typeof document === 'undefined' ? null : document.createElement('canvas');
	/** the share of grains shown in this box (the same everywhere: they are in no order) */
	let share = 1;

	const layout = (v: View, ln: Lens) => {
		share = clamp((v.W * v.H) / (900 * 860), 0.4, 1);
		for (let m = 0; m < NM; m++) {
			ln.at(MACHINES[m], q);
			mx[m] = q[0];
			my[m] = q[1];
			ms[m] = ln.scale(q[2]);
		}
		const gctx = glowCv?.getContext('2d');
		if (glowCv && gctx) {
			glowCv.width = 64;
			glowCv.height = 64;
			const g = gctx.createRadialGradient(32, 32, 0, 32, 32, 32);
			g.addColorStop(0, 'rgba(120,180,235,0.85)');
			g.addColorStop(0.35, 'rgba(110,170,230,0.45)');
			g.addColorStop(0.7, 'rgba(100,160,225,0.12)');
			g.addColorStop(1, 'rgba(100,160,225,0)');
			gctx.clearRect(0, 0, 64, 64);
			gctx.fillStyle = g;
			gctx.fillRect(0, 0, 64, 64);
		}
	};

	/** add a grain at a scene point, of size `size` m, in look `ink` at strength `a` (0–1) */
	const put = (ln: Lens, x: number, y: number, z: number, size: number, ink: number, a: number) => {
		const lv = Math.round(a * LEVELS);
		if (lv < 1 || n >= N) return;
		p3[0] = x;
		p3[1] = y;
		p3[2] = z;
		ln.at(p3, q);
		if (q[0] < -4 || q[1] < -4 || !view || q[0] > view.W + 4 || q[1] > view.H + 4) return;
		gx[n] = q[0];
		gy[n] = q[1];
		gr[n] = clamp(size * ln.scale(q[2]), 0.6, 2.6);
		key[n] = ink * LEVELS + Math.min(LEVELS, lv) - 1;
		n++;
	};

	/** the present's place at hour k */
	const nowY = (k: number) => BASE + AMP * load(k);

	const draw = (k: number, tau: number, still: boolean) => {
		front.save();
		front.setTransform(1, 0, 0, 1, 0, 0);
		front.clearRect(0, 0, front.canvas.width, front.canvas.height);
		front.restore();
		const ln = lens;
		if (!view || !ln || view.W < 2 || view.H < 2) return;
		n = 0;
		const shift = still ? 0 : ease((tau - T_SHIFT[0]) / (T_SHIFT[1] - T_SHIFT[0]));
		/** the hour the street stands at: k, moving on to k + 1 */
		const at = k + shift;
		// the present's height moves on with the hour, from this hour's load to the next's
		const ny = nowY(k) + (nowY(k + 1) - nowY(k)) * shift;

		// the hours' ticks along the curtain's floor, and the present's column
		for (let h = Math.ceil(at - PAST); h <= Math.floor(at + AHEAD); h++) {
			const o = h - at;
			const x = NOW + o * HOUR;
			const edge = clamp((o + PAST) / 0.8) * clamp((AHEAD - o) / 1.2);
			for (let j = 0; j < 3; j++) put(ln, x, FLOOR + j * 0.55, 0, 0.3, TICK, 0.55 * edge);
			// every other hour, a faint stem of grains down to the street: the chart stands in the street's own plane
			if (h % 2 === 0)
				for (let j = 0; j < 16; j++) {
					const k = (j + 0.5) / 16;
					put(ln, x + (((j * 7) % 5) - 2) * 0.18, 1.5 + (FLOOR - 1.5) * k, 0, 0.24, TICK, (0.05 + 0.2 * k * k) * edge);
				}
		}
		// the present's column, from the street up to the present: faint, and fainter toward the street
		for (let j = 0; j < 40; j++) {
			const k = (j + 0.5) / 40;
			put(ln, NOW, 2 + (ny - 2) * k, 0, 0.26, TICK, 0.2 + 0.4 * k * k);
		}

		// the measured curtain: slots of past hours up to the hour coming (k + 1); a grain shows once the present has
		// passed it, so the measured line grows as the forecast's grains cross the present, and the oldest hour comes
		// apart off the far end while the hour turns
		for (let i = 0; i < Math.round(NP * share); i++) {
			const age = (((k + 1 - pslot[i]) % PAST) + PAST) % PAST;
			const A = k + 1 - age - pfrac[i];
			const o = A - at;
			const top = BASE + AMP * load(A);
			let x = NOW + o * HOUR;
			let y = top - pdown[i] * (top - FLOOR);
			let a = pdown[i] === 0 ? 0.72 : 0.62 * (1 - pdown[i]) ** 1.4 + 0.08;
			a *= clamp(-o / 0.12);
			// the oldest hour: its grains come loose and scatter down and out as the hour turns
			const off = age === PAST - 1 ? shift : 0;
			if (off > 0) {
				x += psx[i] * 3 * off;
				y += psy[i] * 6 * off;
				a *= 1 - off;
			}
			put(ln, x, y, pz[i] + (off > 0 ? psx[i] * 2 * off : 0), psize[i], INK, a);
		}

		// the forecast's cloud: slots of hours ahead; the far end comes in out of the haze as the hour turns
		const formed = (l: number) => (still ? 1 : ease((tau - T_FORM[0] - 0.75 * (l / AHEAD)) / 1.15));
		const drawIn = still ? 0 : 0.72 * bump(tau, T_MODEL[0], T_FORM[0] + 0.9);
		for (let i = 0; i < Math.round(NF * share); i++) {
			const ahead = (((fslot[i] - k) % AHEAD) + AHEAD) % AHEAD;
			const A = k + ahead + ffrac[i];
			const lead = A - k;
			const l = A - at;
			// before this hour's forecast forms, the last one's (made at k − 1) stands; then it moves to the new one
			const f = formed(lead);
			const mOld = mean(k - 1, lead + 1);
			const mNew = mean(k, lead);
			const sd = spread(lead);
			const yOld = BASE + AMP * (mOld + fg[i] * spread(lead + 1));
			const yNew = BASE + AMP * (mNew + fg[i] * sd);
			let x = NOW + l * HOUR;
			let y = yOld + (yNew - yOld) * f;
			const lc = Math.max(0, l);
			let z = fz[i] * (0.5 + lc / AHEAD);
			// the cloud draws in toward the present while the model takes the readings in, and spreads out again
			if (drawIn > 0) {
				x += (NOW - x) * drawIn * (1 - 0.5 * (lead / AHEAD));
				y += (ny - y) * drawIn * (1 - 0.5 * (lead / AHEAD));
				z *= 1 - drawIn;
			}
			let a = 0.78 * Math.exp(-0.5 * fg[i] * fg[i]) * (1 - 0.4 * (lc / AHEAD)) + 0.06;
			// crossing the present as the hour turns, a grain joins the measured line and goes
			a *= clamp(l / 0.25);
			// the hour that has just come in at the far end
			if (ahead === AHEAD - 1 && !still) a *= ease(tau / 2.2);
			a *= clamp((AHEAD - l) / 0.9);
			put(ln, x, y, z, fsize[i], BLUE, a);
		}

		// the readings: from each machine, loose grains rise and gather at the present
		if (still || (tau > T_RISE[0] && tau < T_RISE[1] + 0.6)) {
			// every machine sends its readings: in a small box, fewer grains from each, not fewer machines
			const per = Math.max(4, Math.round(PER * share));
			for (let c = 0; c < NM * per; c++) {
				const m = (c / per) | 0;
				const i = m * PER + (c % per);
				const [sx, sy, sz] = MACHINES[m];
				// the still keeps the readings' last stretch, faintly, by the present
				const u = still ? 0.55 + 0.45 * ((i % PER) / PER) : (tau - rt0[i]) / rdur[i];
				if (u <= 0 || u >= 1) continue;
				const e = ease(u);
				// a loose bow up from the roof to the present (a quadratic path of its own)
				const cxm = (sx + NOW) / 2 + rbx[i];
				const cym = Math.max(sy, ny) + rby[i];
				const czm = sz / 2 + rbz[i];
				const v = 1 - e;
				const x = v * v * (sx + rjx[i]) + 2 * v * e * cxm + e * e * NOW;
				const y = v * v * (sy + 0.8) + 2 * v * e * cym + e * e * ny;
				const z = v * v * (sz + rjz[i]) + 2 * v * e * czm + e * e * 0;
				put(ln, x, y, z, 0.42, READ, (still ? 0.4 : 0.95) * Math.sin(Math.PI * u) ** 0.4);
			}
		}

		// the present: a knot of grains that brightens as the model takes the readings in
		const knot = still ? 0.45 : bump(tau, T_MODEL[0], T_MODEL[1]);
		for (let j = 0; j < 22; j++) {
			const a = (j / 22) * Math.PI * 2;
			const r = 0.6 + 1.6 * ((j * 7) % 11) / 11 * (0.6 + 0.8 * knot);
			put(ln, NOW + Math.cos(a) * r, ny + Math.sin(a) * r * 0.8, Math.sin(a * 3) * 0.8, 0.36, j % 3 ? INK : BLUE, 0.5 + 0.45 * knot);
		}

		// the decisions: grains fall from the next hours down to the machines
		if (still || (tau > T_DOWN[0] && tau < T_DOWN[1] + 0.3)) {
			const per = Math.max(4, Math.round(DPER * share));
			for (let c = 0; c < NM * per; c++) {
				const m = (c / per) | 0;
				const i = m * DPER + (c % per);
				const [ex, ey, ez] = MACHINES[m];
				const u = still ? 0.82 + 0.18 * ((i % DPER) / DPER) : (tau - dt0[i]) / ddur[i];
				if (u <= 0 || u >= 1) continue;
				const e = ease(u);
				const sx = NOW + dlead[i] * HOUR;
				const sy = BASE + AMP * (mean(k, dlead[i]) + dg[i] * spread(dlead[i]));
				const cxm = (sx + ex) / 2 + dbx[i];
				const cym = (sy + ey) / 2 + 6;
				const czm = ez / 2 + dbz[i];
				const v = 1 - e;
				const x = v * v * sx + 2 * v * e * cxm + e * e * ex;
				const y = v * v * sy + 2 * v * e * cym + e * e * (ey + 0.6);
				const z = v * v * 0 + 2 * v * e * czm + e * e * ez;
				put(ln, x, y, z, 0.44, BLUE, (still ? 0.6 : 0.95) * Math.sin(Math.PI * u) ** 0.35);
			}
		}

		// grouped by look: one fill style per group
		counts.fill(0);
		for (let i = 0; i < n; i++) counts[key[i]]++;
		let acc = 0;
		for (let c = 0; c < counts.length; c++) {
			const v = counts[c];
			counts[c] = acc;
			acc += v;
		}
		for (let i = 0; i < n; i++) order[counts[key[i]]++] = i;
		let last = -1;
		for (let j = 0; j < n; j++) {
			const i = order[j];
			if (key[i] !== last) {
				last = key[i];
				front.fillStyle = STYLE[last];
			}
			const r = gr[i];
			front.fillRect(gx[i] - r / 2, gy[i] - r / 2, r, r);
		}

		// each roof takes a soft ring of light as its decisions land
		const glow = still ? 0.85 : bump(tau, T_GLOW[0], T_GLOW[1]);
		if (glowCv && glow > 0.01) {
			front.save();
			for (let m = 0; m < NM; m++) {
				const r = Math.min(4.2 * ms[m], 40);
				// the ring may not pass the box's edges
				const room = Math.min(mx[m], view.W - mx[m], my[m], view.H - my[m]);
				const rr = Math.min(r, Math.max(0, room));
				if (rr < 1) continue;
				front.globalAlpha = 0.75 * glow;
				front.drawImage(glowCv, mx[m] - rr, my[m] - rr * 0.55, rr * 2, rr * 1.1);
			}
			front.restore();
		}
	};

	const at = (t: number): [number, number] => {
		const k = Math.floor(t / CYCLE);
		return [k, t - k * CYCLE];
	};

	return {
		resize(v) {
			view = v;
			lens = lensOf(CAM, CROP, v);
			layout(v, lens);
		},
		frame(_t, dt) {
			if (!view) return;
			clock += dt;
			const [k, tau] = at(clock);
			draw(k, tau, false);
		},
		still() {
			// the hour it is at, its steps all shown: the readings in, the forecast made, the decisions landed
			const [k] = at(clock);
			draw(k, STILL_TAU, true);
		}
	};
};
