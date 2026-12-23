// The stage's pictures: where each lies in the space (space.ts), and how they are fetched. A wide screen sees the wall
// as five parts side by side; a phone sees one window of it five times, one under another, and has its own small set.
import { asset } from '$app/paths';
import { FAR, H, W, type Rect } from './space.js';

/** `asset` is typed by the app's own files; these are built from data. */
const file = asset as unknown as (path: string) => string;
export const media = (name: string) => file(`sites/gr-cnu/e1-drawn-v2/media/gr/${name}.webp`);

export type Cut = 'd' | 'p';
/** What is seen of the building: as it stands; in a thermal image; with its windows changed; wrapped; the render on the mesh; finished; measured again; its roof and ground floor done too. */
export type Look = 'old' | 'heat' | 'win' | 'wool' | 'mesh' | 'done' | 'cool' | 'new';

/** From pixels of the building's photograph. */
const at = (x: number, y: number, w: number, h: number): Rect => ({ x: x / 2, y: y / 2, w: w / 2, h: h / 2 });
const WHOLE: Rect = { x: 0, y: 0, w: W, h: H };
const FRONT = at(850, 129, 1563, 1241);
/** The one window a phone sees five times. */
export const STRIP: Rect = { x: 901, y: 231.2, w: 455.6, h: 103.36 };

const WHERE: Record<string, Rect> = {
	'd/town': { x: FAR.x, y: FAR.y, w: W * FAR.k, h: H * FAR.k },
	'd/old': WHOLE,
	'd/mid': WHOLE,
	'd/heat': WHOLE,
	'd/a-old': at(850, 129, 1563, 971),
	'd/a-win': at(1257, 129, 1156, 971),
	'd/a-wool': at(1504.5, 129, 908.5, 971),
	'd/a-mesh': at(1696.4, 129, 716.6, 971),
	'd/a-heat': at(850, 129, 1563, 826),
	'd/a-cool': at(2018.7, 129, 394.3, 826),
	'd/t-mid': FRONT,
	'd/t-new': FRONT,
	'p/mid': WHOLE,
	'p/t-mid': FRONT,
	'p/t-new': FRONT,
	'p/s-old': STRIP,
	'p/s-heat': STRIP,
	'p/s-win': STRIP,
	'p/s-wool': STRIP,
	'p/s-done': STRIP,
	'p/s-cool': STRIP
};
export const lies = (name: string) => WHERE[name];

/** What each look is made of, the wider picture first. */
export const LAYERS: Record<Cut, Record<Look, string[]>> = {
	d: {
		old: ['d/old', 'd/a-old'],
		heat: ['d/heat', 'd/a-heat'],
		win: ['d/old', 'd/a-win'],
		wool: ['d/old', 'd/a-wool'],
		mesh: ['d/old', 'd/a-mesh'],
		done: ['d/mid', 'd/t-mid'],
		cool: ['d/heat', 'd/a-cool'],
		new: ['d/mid', 'd/t-new']
	},
	p: {
		old: ['p/s-old'],
		heat: ['p/s-heat'],
		win: ['p/s-win'],
		wool: ['p/s-wool'],
		mesh: ['p/s-wool'],
		done: ['p/mid', 'p/t-mid'],
		cool: ['p/s-cool'],
		new: ['p/mid', 'p/t-new']
	}
};
export const TOWN = 'd/town';

/** The order they are fetched in: what stands on the first screen, what comes over it, then the rest of the way. */
const ORDER: Record<Cut, { first: string[]; then: string[]; last: string[] }> = {
	d: {
		first: ['d/old', 'd/a-old'],
		then: ['d/heat', 'd/a-heat', 'd/a-win', 'd/a-wool', 'd/a-mesh', 'd/mid', 'd/t-mid', 'd/a-cool'],
		last: ['d/t-new', TOWN]
	},
	p: {
		first: ['p/s-old'],
		then: ['p/s-heat', 'p/s-win', 'p/s-wool', 'p/s-done', 'p/s-cool'],
		last: ['p/mid', 'p/t-mid', 'p/t-new', TOWN]
	}
};

export type Album = {
	/** The picture, once it has come and can be drawn at once. */
	get(name: string): HTMLImageElement | undefined;
	has(look: Look): boolean;
	/** Fetch the rest of the way. */
	fill(): void;
	stop(): void;
};

/** Fetch a set of pictures: `came` after each, `fail` once if one of them does not come. */
export function album(cut: Cut, told: { came(name: string): void; fail(): void }): Album {
	const here = new Map<string, HTMLImageElement>();
	const flying = new Set<HTMLImageElement>();
	let stopped = false;
	let failed = false;
	const ask = (name: string, urgent: boolean) =>
		new Promise<void>((next) => {
			if (stopped || here.has(name)) return next();
			const img = new Image();
			img.decoding = 'async';
			img.fetchPriority = urgent ? 'high' : 'auto';
			flying.add(img);
			const done = (ok: boolean) => {
				flying.delete(img);
				if (stopped) return;
				if (ok) {
					here.set(name, img);
					told.came(name);
				} else if (!failed) {
					failed = true;
					told.fail();
				}
				next();
			};
			img.onload = () => img.decode().then(() => done(true), () => done(img.naturalWidth > 0));
			img.onerror = () => done(false);
			img.src = media(name);
		});
	const { first, then, last } = ORDER[cut];
	Promise.all(first.map((n) => ask(n, true))).then(() => then.forEach((n) => ask(n, false)));
	let filled = false;
	return {
		get: (name) => here.get(name),
		has: (look) => LAYERS[cut][look].every((n) => here.has(n)) && (look !== 'done' || cut === 'd' || here.has('p/s-done')),
		fill() {
			if (filled) return;
			filled = true;
			last.forEach((n) => ask(n, false));
		},
		stop() {
			stopped = true;
			for (const img of flying) {
				img.onload = img.onerror = null;
				img.src = '';
			}
			flying.clear();
			here.clear();
		}
	};
}
