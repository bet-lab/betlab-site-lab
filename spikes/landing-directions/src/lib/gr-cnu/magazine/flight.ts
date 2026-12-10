// The scroll takes the building apart and sets its pieces down as the page.
//
// Three things move, all read from the scroll position and nothing else:
//  1. the pieces come loose floor by floor from the ground up and spread until the wall is a loose
//     field as wide as the page; the field then hangs on the screen, drifting, while the sheet of
//     the news slides up over it;
//  2. the pieces cut from the news photographs come forward instead: each travels, opens, colours
//     and lands in the frame of its own article (a flyer, lerped between the two places);
//  3. every later photograph settles into its place from a little above as it comes into view.
// With reduced motion none of this runs and the page is its plain layout; the switch is live.

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type Piece = { el: HTMLElement; depart: number; dx: number; dy: number; hold: number; q: number; y: number };
type Lead = {
	piece: HTMLElement;
	slot: HTMLElement;
	img: HTMLImageElement;
	flyer: HTMLElement;
	px: number;
	py: number;
	size: number;
	sx: number;
	sy: number;
	sw: number;
	sh: number;
	end: number;
	t: number;
	depart: number;
	dx: number;
	dy: number;
	hold: number;
};
type Arrival = { el: HTMLElement; top: number; lag: number; p: number; lead?: Lead };

/** When the pieces start to come loose and how long one takes, in screens of scroll. */
const START = 0.02;
const SPAN = 0.14;
const TAKE = 0.3;
const LEAD_START = 0.08;

function run(root: HTMLElement): () => void {
	const cover = root.querySelector<HTMLElement>('[data-cover]');
	const stage = root.querySelector<HTMLElement>('[data-stage]');
	const layer = root.querySelector<HTMLElement>('[data-flyers]');
	if (!cover || !stage || !layer) return () => {};

	const movers = [...cover.querySelectorAll<HTMLElement>('[data-piece], [data-mend]')];
	const fades = [...cover.querySelectorAll<HTMLElement>('[data-fade]')];
	const landing = [...root.querySelectorAll<HTMLElement>('[data-landing]')];
	const arriving = [...root.querySelectorAll<HTMLElement>('[data-arrive]')];

	let vh = 1;
	let pin = 0;
	let pieces: Piece[] = [];
	let leads: Lead[] = [];
	let arrivals: Arrival[] = [];
	let raf = 0;
	let hidden = false;

	const flyers = new Map<string, HTMLElement>();
	const flyerFor = (photo: string, img: HTMLImageElement) => {
		let f = flyers.get(photo);
		if (!f) {
			f = document.createElement('div');
			f.className = 'mz-flyer';
			const copy = document.createElement('img');
			copy.alt = '';
			copy.decoding = 'async';
			f.append(copy);
			layer.append(f);
			flyers.set(photo, f);
		}
		const copy = f.firstElementChild as HTMLImageElement;
		const src = img.currentSrc || img.src;
		if (copy.src !== src) copy.src = src;
		return f;
	};

	const clear = () => {
		for (const el of [...movers, ...fades, ...arriving]) {
			el.style.transform = '';
			el.style.opacity = '';
			el.style.visibility = '';
			el.style.pointerEvents = '';
		}
		for (const el of landing) el.style.opacity = '';
		for (const a of arriving) {
			a.removeAttribute('data-await');
			a.classList.remove('is-in');
		}
		for (const f of flyers.values()) f.style.display = 'none';
	};

	const measure = () => {
		clear();
		vh = innerHeight;
		pin = Math.max(0, cover.offsetHeight - stage.offsetHeight);
		const y = scrollY;
		const box = stage.getBoundingClientRect();
		const rects = movers.map((el) => el.getBoundingClientRect());
		const ground = Math.max(...rects.map((r) => r.bottom));
		const left = Math.min(...rects.map((r) => r.left));
		const right = Math.max(...rects.map((r) => r.right));
		const mid = (left + right) / 2;
		const unit = rects[0].width;
		const pitch = unit * 1.08;
		const floors = Math.max(1, Math.round((ground - Math.min(...rects.map((r) => r.top))) / pitch) - 1);
		// The pieces spread from the building's width to the page's.
		const widen = Math.max(1, (Math.min(box.width, 1440) - unit * 2.4) / (right - left));
		// ...and to the height of the screen under the header.
		const top = Math.min(...rects.map((r) => r.top)) - box.top;
		const rise = Math.max(0, Math.min(0.56, (top - 88) / (0.4 * floors * unit)));

		// How a piece comes loose: the floors part (the upper ones rise a little, the lower ones sink,
		// no piece quite level), and `hold` is how much of the scroll it resists once the cover lets go.
		const loose = (k: number) => {
			const r = rects[k];
			const floor = Math.round((ground - r.bottom) / pitch);
			const jitter = ((k * 7919) % 13) / 13;
			return {
				depart: START + SPAN * (floor / floors) + 0.05 * jitter,
				dx: (r.left + r.width / 2 - mid) * (widen - 1) * (0.86 + 0.28 * jitter),
				dy: (0.6 * floors - floor) * unit * rise + (jitter - 0.5) * unit * 0.5,
				hold: 0.6 + 0.3 * (((k * 104729) % 17) / 17)
			};
		};

		// Which frames are close enough to the cover to be flown to: those level with the first one.
		leads = [];
		const first = root.querySelector<HTMLElement>('[data-slot]');
		const band = first ? first.getBoundingClientRect().bottom + y : 0;
		const taken = new Set<HTMLElement>();
		for (const slot of root.querySelectorAll<HTMLElement>('[data-slot]')) {
			const photo = slot.dataset.slot ?? '';
			const piece = cover.querySelector<HTMLElement>(`[data-piece][data-photo="${photo}"][data-cut="main"]`);
			const img = slot.querySelector('img');
			const r = slot.getBoundingClientRect();
			if (!piece || !img || r.top + y >= band) continue;
			const pr = piece.getBoundingClientRect();
			taken.add(piece);
			leads.push({
				piece,
				slot,
				img,
				flyer: flyerFor(photo, img),
				px: pr.left,
				py: pr.top - box.top,
				size: pr.width,
				sx: r.left,
				sy: r.top + y,
				sw: r.width,
				sh: r.height,
				end: Math.max(LEAD_START + 0.5, (r.top + y + r.height / 2 - 0.7 * vh) / vh),
				t: -1,
				...loose(movers.indexOf(piece))
			});
		}

		pieces = movers
			.map((el, k) => ({ el, k }))
			.filter(({ el }) => !taken.has(el))
			.map(({ el, k }) => ({ el, ...loose(k), q: -1, y: -1 }));

		arrivals = arriving.map((el) => {
			const r = el.getBoundingClientRect();
			return { el, top: r.top + y, lag: Number(el.dataset.arrive) || 0, p: -1, lead: leads.find((l) => l.slot === el) };
		});
		frame();
	};

	const frame = () => {
		raf = 0;
		const y = scrollY;
		const s = y / vh;
		const lift = y > pin ? pin - y : 0; // where the stage's top is on the screen

		const carried = Math.max(0, y - pin);

		// Past the cover its stage is under the sheet: nothing of it needs drawing.
		const under = y >= cover.offsetHeight;
		if (under !== hidden) {
			hidden = under;
			stage.style.visibility = under ? 'hidden' : '';
		}

		if (!under) {
			const gone = String(1 - smooth(clamp((s - 0.01) / 0.13)));
			for (const el of fades) if (el.style.opacity !== gone) el.style.opacity = gone;

			for (const p of pieces) {
				const q = clamp((s - p.depart) / TAKE);
				if (q === p.q && carried === p.y) continue;
				p.q = q;
				p.y = carried;
				if (q === 0) {
					p.el.style.transform = '';
					p.el.style.pointerEvents = '';
					continue;
				}
				const e = inOut(q);
				p.el.style.transform = `translate3d(${(p.dx * e).toFixed(1)}px,${(p.dy * e + p.hold * carried).toFixed(1)}px,0)`;
				p.el.style.pointerEvents = 'none';
			}
		}

		let landed = 1;
		for (const l of leads) {
			const ready = l.img.complete && l.img.naturalWidth > 0;
			const t = ready ? clamp((s - LEAD_START) / (l.end - LEAD_START)) : s > LEAD_START ? 1 : 0;
			if (l === leads[0]) landed = t;
			const flying = t > 0 && t < 1;
			if (t !== l.t) {
				l.t = t;
				l.piece.style.visibility = t > 0 ? 'hidden' : '';
				l.flyer.style.display = flying ? 'block' : 'none';
				if (t < 1 && ready) l.slot.setAttribute('data-await', '');
				else l.slot.removeAttribute('data-await');
				l.slot.classList.toggle('is-in', t >= 1);
			}
			if (!flying) continue;
			// The piece travels first and opens late, so five of them never crowd the screen.
			const e = inOut(t);
			const grow = Math.pow(t, 4);
			// It sets out from where it hangs in the loose field, not from the wall.
			const q = inOut(clamp((s - l.depart) / TAKE));
			const fx = l.px + l.dx * q + l.size / 2;
			const fy = l.py + lift + l.dy * q + l.hold * carried + l.size / 2;
			const w = mix(l.size, l.sw, grow);
			const h = mix(l.size, l.sh, grow);
			l.flyer.style.width = `${w.toFixed(1)}px`;
			l.flyer.style.height = `${h.toFixed(1)}px`;
			const cx = mix(fx, l.sx + l.sw / 2, e);
			const cy = mix(fy, l.sy - y + l.sh / 2, e);
			l.flyer.style.transform = `translate3d(${(cx - w / 2).toFixed(1)}px,${(cy - h / 2).toFixed(1)}px,0)`;
			l.flyer.style.filter = `grayscale(${(1 - smooth(clamp(e * 1.6))).toFixed(3)}) brightness(${mix(0.9, 1, e).toFixed(3)})`;
		}
		const told = leads.length ? String(smooth(clamp((landed - 0.6) / 0.3))) : '';
		for (const el of landing) if (el.style.opacity !== told) el.style.opacity = told;

		for (const a of arrivals) {
			if (a.lead) continue;
			const p = clamp((y + vh - a.top - a.lag * 0.035 * vh) / (0.3 * vh));
			if (p === a.p) continue;
			a.p = p;
			if (p === 1) {
				a.el.style.transform = '';
				a.el.style.opacity = '';
			} else {
				const e = 1 - Math.pow(1 - p, 3);
				a.el.style.transform = `translate3d(0,${(-(1 - e) * 44).toFixed(1)}px,0)`;
				a.el.style.opacity = String(smooth(clamp(p * 1.5)));
			}
			a.el.classList.toggle('is-in', p > 0.8);
		}
	};

	const tick = () => {
		if (!raf) raf = requestAnimationFrame(frame);
	};
	let settle = 0;
	let over = false;
	const again = () => {
		// a late call (the fonts arriving after the page asked for less motion) must not start it again
		if (over) return;
		clearTimeout(settle);
		settle = window.setTimeout(measure, 80);
	};

	root.classList.add('mz-on');
	measure();
	addEventListener('scroll', tick, { passive: true });
	addEventListener('resize', again);
	// The page's height changes when a notice opens or the feed shows more; places below move.
	const watch = new ResizeObserver(again);
	watch.observe(root);
	const loaded = () => tick();
	for (const img of root.querySelectorAll<HTMLImageElement>('[data-slot] img')) img.addEventListener('load', loaded);
	document.fonts?.ready.then(again);

	return () => {
		over = true;
		removeEventListener('scroll', tick);
		removeEventListener('resize', again);
		watch.disconnect();
		clearTimeout(settle);
		if (raf) cancelAnimationFrame(raf);
		for (const img of root.querySelectorAll<HTMLImageElement>('[data-slot] img')) img.removeEventListener('load', loaded);
		clear();
		for (const m of movers) m.style.visibility = '';
		stage.style.visibility = '';
		for (const f of flyers.values()) f.remove();
		flyers.clear();
		root.classList.remove('mz-on');
	};
}

/** Starts the engine on the page and keeps it in step with the reduced-motion setting. */
export function fly(root: HTMLElement): () => void {
	const calm = matchMedia('(prefers-reduced-motion: reduce)');
	let stop: (() => void) | null = null;
	const sync = () => {
		stop?.();
		stop = calm.matches ? null : run(root);
	};
	calm.addEventListener('change', sync);
	sync();
	return () => {
		calm.removeEventListener('change', sync);
		stop?.();
	};
}
