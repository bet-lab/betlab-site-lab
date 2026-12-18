// The opening frame as one building's load (`?open=c`): the units on the roof are one plant serving
// the building below, so they all take one colour, as deep as the building's cooling load at that
// hour. A summer day passes in a few seconds; the panel says the hour and the load, and its bars are
// the day's hours with a mark at the one shown. Nothing differs from unit to unit, and the air over
// the row is left as it is.
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { U, clamp, type Reading, type Run } from '../types.js';

const frag = `${HEAD}
uniform float uLoad;
float haloGate(vec2 q) { return (0.3 + 0.62 * uLoad) / 0.92; }
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec3 c = plate(p, d.b);
	if (d.r > 0.003) {
		float amt = d.r * uRead;
		// The plant idling keeps nearly its own grey; running at the day's peak it is deep red.
		c = stain(c, amt * (0.3 + 0.62 * uLoad), uLoad, 30.0, 0.17, 0.78, 0.1);
		c = grain(c, amt);
	}
	o = vec4(finish(under(c, p), p), 1.0);
}`;

/**
 * The cooling load of an office building through a summer day, as a share of its peak: people,
 * lights and equipment while it is occupied, the sun on its envelope, and the heat that comes
 * through the envelope as the outdoor air rises above the room. A small base load (rooms that run
 * all night) when it is not. `h` is the hour, 0–24.
 */
const outdoor = (h: number) => 28 + 4.5 * Math.cos((2 * Math.PI * (h - 15)) / 24);
const step = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};
const raw = (h: number) => {
	const occupied = step(7, 9, h) * (1 - step(18, 20, h));
	const sun = h > 6 && h < 19.5 ? Math.sin((Math.PI * (h - 6)) / 13.5) : 0;
	const through = Math.max(0, outdoor(h) - 24) / 8.5;
	const on = 0.45 * occupied + 0.27 * sun * occupied + 0.28 * through * occupied;
	return Math.max(0.08, on);
};
const PEAK = Math.max(...Array.from({ length: 2400 }, (_, i) => raw(i / 100)));
const loadAt = (h: number) => raw(((h % 24) + 24) % 24) / PEAK;
const HOURS = Array.from({ length: 24 }, (_, i) => loadAt(i + 0.5));

/** Seconds the frame takes for a day, and the hour it opens on. */
const DAY = 20;
const FROM = 6;
/** The hour a frame held still (motion reduced) shows. */
const HELD = 14.5;

const say = {
	title: { en: 'This building’s cooling load through a day', ko: '이 건물의 하루 냉방 부하' },
	hour: { en: 'Hour', ko: '시각' },
	load: { en: 'Cooling load', ko: '냉방 부하' }
};

export const load = {
	frag,
	more: {} as Record<string, string>,
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean): Run {
		const u = U(gl, prog);
		let t0 = -1;
		let hour = HELD;
		let now = loadAt(HELD);
		return {
			frame(t, dt) {
				if (t0 < 0) t0 = t;
				// A frame seen before picks the day up at noon rather than at dawn.
				hour = dt === 0 ? HELD : (FROM + (shown ? 6 : 0) + ((t - t0) * 24) / DAY) % 24;
				now = loadAt(hour);
				gl.uniform1f(u('uLoad'), now);
			},
			reading(lang: Lang): Reading {
				const m = Math.floor(hour * 60) % (24 * 60);
				const hh = String(Math.floor(m / 60)).padStart(2, '0');
				const mm = String(Math.floor((m % 60) / 10) * 10).padStart(2, '0');
				return {
					title: say.title[lang],
					rows: [
						[say.hour[lang], `${hh}:${mm}`],
						[say.load[lang], `${Math.round(now * 100)} %`]
					],
					chart: { kind: 'bars', bars: HOURS, mark: hour / 24 }
				};
			}
		};
	}
};
