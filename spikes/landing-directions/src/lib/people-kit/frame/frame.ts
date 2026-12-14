// The frame of a member's picture (frame.css draws it): the four places a picture stands — a card of the list, the head of
// a profile, the small pictures of the members written with and of the members before and after — carry `data-frame`
// and the attachment a site makes here (`frameWith`, given what lies over its pages), so the frame is drawn the same way
// in all four, on every site. The colours are the site's (frame.css reads them from the site's root).
//
// The frame's still look is plain style: without scripts, or with reduced motion, the frame stands still. The script adds
// the way in — a frame coming into the window for the first time shows it (`data-pic-in`) — and says which frames are in
// the window (`data-pic-live`). Nothing else moves on its own, and nothing for long: what changes when a member is pointed
// at (the picture swelling, the ring turning a quarter) is a short transition there and back.
import './frame.css';

// One watcher for every frame. A frame in the window at its first report has been seen as it is: it does not come in
// again. A frame first reported out of the window waits out of sight (`data-pic-wait`) and comes in when it reaches the
// window. Waiting only hides what the frame draws (nothing moves or clips the frame then), so where the frame stands is
// where it is watched, and it comes in as soon as the box over its ring (below) reaches into the window: inside it and
// below the head line, which stands over the page on its own ground. The line's height is the page's `--head`; the
// watcher is made again when a resize changes it.
//
// A page opened in a frame of another page has no way in: what the page around it shows of the frame, and what it lays
// over it (its own head line, a panel, a clip from another origin), cannot be known from inside, so no picture there
// waits to be seen — every one is drawn as it is, as when the script is off. The watcher still says which are in the
// page's own window (`data-pic-live`).
//
// What is watched is an empty box laid in the frame over the ring: the frame less the empty band the ring leaves at the
// top and at the foot (it stands low in the frame) and the hair at each side, which frame.css gives as fractions of the
// frame's height and width (`--pic-drawn-top`, `--pic-drawn-foot`, `--pic-drawn-side`). The box is the ring's own square,
// so its edges are reported as they cross the window's, also in a window too low to hold the frame (a corner of the square
// or a gap between the dots in the window is enough).
//
// While the phone menu or a panel of the head line is open, what moves rests (the keyframes by a mark set here,
// `data-pic-held`, that frame.css reads; what a pointer had set going, a transition, is held here), and no frame is
// seen for the first time: one that shows then is kept as it was. Contact's panel is small, so only a frame all of
// whose drawing in the window lies under it is kept and rests (its keyframes rest; a transition the pointer starts runs
// on, as it moves what is drawn); one out of it is seen as ever. When what was open closes, the frames are watched
// again — what was queued while it was open is dropped, what shows at that moment comes in, and what has gone by waits.
let watcher: IntersectionObserver | undefined;
/** the page is opened in a frame of another page (then nothing waits) */
let framed = false;
/** the head line's height the watcher was made for */
let under = 0;
/** each frame watched, with the box of what it draws */
const watching = new Map<HTMLElement, HTMLElement>();
/** the frame of each box */
const frames = new WeakMap<Element, HTMLElement>();
const seen = new WeakSet<Element>();
const waiting = new WeakSet<Element>();
/** the way in a frame is playing (its own token, so that a way in given up does not end a later one) */
const ins = new WeakMap<Element, object>();

/** the head line's height where a frame stands */
const headAt = (el: Element) => parseFloat(getComputedStyle(el).getPropertyValue('--head')) || 0;

/** The box of what a frame draws. It stands in the frame (frame.css places the frame), out of the flow; it is empty, and
 * takes nothing from the pointer or from what is read aloud. */
const drawnIn = (el: HTMLElement) => {
	const box = document.createElement('span');
	box.dataset.picDrawn = '';
	box.setAttribute('aria-hidden', 'true');
	box.style.cssText =
		'position: absolute; inset: calc(var(--pic-drawn-top, 0) * 100%) calc(var(--pic-drawn-side, 0) * 100%) calc(var(--pic-drawn-foot, 0) * 100%); pointer-events: none;';
	el.append(box);
	frames.set(box, el);
	return box;
};

/** Some of what the frame draws shows: a box that only touches the edge already counts as intersecting, with nothing
 * of it seen. */
const shows = (e: IntersectionObserverEntry) => e.isIntersecting && e.intersectionRatio > 0;

/** The way in has played: every animation and transition it started in the frame (its picture and marks too) is over,
 * also when something held them (an open menu stops them); then the frame is left as any other. */
const settle = (el: HTMLElement) => {
	const mine = {};
	ins.set(el, mine);
	const running = el.getAnimations({ subtree: true }).filter((a) => a.effect?.getComputedTiming().endTime !== Infinity);
	// while Contact's panel is open, the frame is looked at again as each part of its way in ends (the picture is taken
	// larger while it grows: drawnOf)
	for (const a of running)
		a.finished.then(
			() => {
				if (ins.get(el) === mine && panel) look();
			},
			() => {}
		);
	void Promise.allSettled(running.map((a) => a.finished)).then(() => {
		if (ins.get(el) !== mine) return;
		ins.delete(el);
		delete el.dataset.picIn;
	});
};

/** What lies over a site's pages while it is open, each in the document only then: `whole`, the phone menu and the panels
 *  of the head line, each over the whole page (its own ground, or the dark it lays over the rest), as a selector; and
 *  `contact`, the id of Contact's panel, a small one under the head line at the right. */
export type Covers = { whole: string; contact: string };
/** the covers of the site whose frames are attached (one site's pages are open at a time) */
let covers: Covers = { whole: '', contact: '' };
const covered = () => covers.whole !== '' && document.querySelector(covers.whole) !== null;
/** Contact's panel: it covers only what lies under it */
const contactIn = () => (covers.contact ? document.getElementById(covers.contact) : null);

// What a frame draws, for the panel's test: the ring's dots and the picture's disc, as they stand on the screen in the
// box over the ring (the ring's own square). frame.css says where they stand, in shares of the box's half width about
// its middle: `--pic-drawn-dots` so many dots evenly round from the right, at a distance, of a radius, then after a
// slash more dots, each an angle (degrees, the way the page turns, from the right), a distance and a radius;
// `--pic-drawn-disc` the disc's radius. The dots turn as the frame's `::after` (the ring) does; the disc is as large as
// the frame's `::before` stands against the ring, or as large as it will stand: its own size is taken at the larger of
// what it stands at and what it eases to, `--pic-drawn-grow` (the picture swells for a member pointed at), and while
// its way in still grows it (a `transform`, from 0.6 of its size a little past it, gone when it ends), times the most
// that reaches, `--pic-drawn-in`. Nothing else is drawn: what lies in the ring's empty corners or between its dots
// shows.
type Rect = { l: number; r: number; t: number; b: number };
type Circle = [x: number, y: number, r: number];

/** the pieces of a part of the window that lie outside a panel */
const outside = (v: DOMRectReadOnly, p: DOMRectReadOnly) => {
	const out: Rect[] = [];
	const l = Math.max(v.left, p.left);
	const r = Math.min(v.right, p.right);
	out.push({ l: v.left, r: Math.min(v.right, p.left), t: v.top, b: v.bottom });
	out.push({ l: Math.max(v.left, p.right), r: v.right, t: v.top, b: v.bottom });
	out.push({ l, r, t: v.top, b: Math.min(v.bottom, p.top) });
	out.push({ l, r, t: Math.max(v.top, p.bottom), b: v.bottom });
	return out.filter((q) => q.r > q.l && q.b > q.t);
};

const numberIn = (v: string) => {
	const n = parseFloat(v);
	return Number.isFinite(n) ? n : 0;
};
/** an angle as the page works it out, in degrees (none, or nothing in an engine without the single transform
 *  properties, which then turns nothing: 0); both read by name, so that such an engine gives an empty string */
const degreesOf = (v: string) => {
	const m = /^(-?[\d.]+(?:e[-+]?\d+)?)(deg|rad|grad|turn)$/.exec(v.trim());
	if (!m) return 0;
	const n = parseFloat(m[1]);
	return m[2] === 'deg' ? n : m[2] === 'rad' ? (n * 180) / Math.PI : m[2] === 'grad' ? n * 0.9 : n * 360;
};
/** a scale as the page works it out (none or nothing: 1) */
const sizeOf = (st: CSSStyleDeclaration) => {
	const v = st.getPropertyValue('scale');
	return v === 'none' ? 1 : numberIn(v) || 1;
};

/** the ring's dots and the picture's disc on the screen, the box over the ring standing at `at` */
const drawnOf = (el: HTMLElement, box: Element, at: DOMRectReadOnly): Circle[] => {
	const bs = getComputedStyle(box);
	const half = at.width / 2;
	const cx = at.left + half;
	const cy = at.top + at.height / 2;
	const [even = '', more = ''] = bs.getPropertyValue('--pic-drawn-dots').split('/');
	const nums = (q: string) => q.trim().split(/\s+/).map(Number);
	const [n, d, r] = nums(even);
	// (were the dots not said, the box itself: the ring's disc)
	if (!(n >= 1 && d >= 0 && r > 0)) return [[cx, cy, half]];
	const marks = more.split(',').map(nums).filter((m) => m.length === 3 && m.every(Number.isFinite));
	const ring = getComputedStyle(el, '::after');
	const turn = degreesOf(ring.getPropertyValue('rotate'));
	const dot = (deg: number, dist: number, rad: number): Circle => {
		const a = ((deg + turn) * Math.PI) / 180;
		return [cx + Math.cos(a) * dist * half, cy + Math.sin(a) * dist * half, rad * half];
	};
	const all = [...Array.from({ length: n }, (_, i) => dot((360 / n) * i, d, r)), ...marks.map(([a, q, w]) => dot(a, q, w))];
	const disc = numberIn(bs.getPropertyValue('--pic-drawn-disc'));
	if (disc > 0) {
		const grows = Math.max(numberIn(bs.getPropertyValue('--pic-drawn-grow')), 1);
		const before = getComputedStyle(el, '::before');
		const growing = el.dataset.picIn !== undefined && before.transform !== 'none';
		const comes = growing ? Math.max(numberIn(bs.getPropertyValue('--pic-drawn-in')), 1) : 1;
		const grown = Math.max(sizeOf(before), grows) * comes;
		all.push([cx, cy, (disc * half * grown) / sizeOf(ring)]);
	}
	return all;
};
/** does a circle on the screen reach into a rectangle: the point of the rectangle nearest its middle says */
const circleMeets = ([x, y, r]: Circle, q: Rect) => {
	const px = Math.min(Math.max(x, q.l), q.r);
	const py = Math.min(Math.max(y, q.t), q.b);
	return (px - x) ** 2 + (py - y) ** 2 < r * r;
};

/** two rectangles share some area */
const crosses = (a: DOMRectReadOnly, b: DOMRectReadOnly) =>
	Math.min(a.right, b.right) > Math.max(a.left, b.left) && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);

/** An engine without the single `translate` (Chromium before 104) sets the ring and the disc down by their corner, off
 * the middle the test takes them at: there a frame is beneath the panel only when the whole of it is (it cuts what it
 * draws at its edges). */
let offMiddle: boolean | undefined;
const drawsOffMiddle = () => (offMiddle ??= typeof CSS !== 'undefined' && !CSS.supports('translate', '0'));

/** A frame's part in the window (`part`, below the head line) lies wholly under Contact's panel: what of it lies outside
 * the panel holds none of what the frame draws. Then it is not seen for the first time, and its keyframes rest (the way
 * in grows the picture no further than the test takes it and lights the ring where it stands, so it lays nothing out
 * from under the panel). */
const beneath = (el: HTMLElement, box: Element, part: DOMRectReadOnly, bounds: DOMRectReadOnly, at: DOMRectReadOnly) => {
	if (!crosses(part, at)) return false;
	if (drawsOffMiddle()) {
		const whole = partOf(el.getBoundingClientRect());
		return whole !== null && outside(whole, at).length === 0;
	}
	const drawn = drawnOf(el, box, bounds);
	return !outside(part, at).some((q) => drawn.some((c) => circleMeets(c, q)));
};

/** watches, while frames are watched, for a menu or a panel to open or close */
let cover: MutationObserver | undefined;
/** a cover of the whole page is open */
let over = false;
/** Contact's panel, while it is open */
let panel: HTMLElement | null = null;
/** a frame's transitions held (or let go) */
const holdIn = (el: Element, on: boolean) => {
	for (const a of el.getAnimations({ subtree: true }))
		if (a instanceof CSSTransition) {
			if (on) a.pause();
			else if (a.playState === 'paused') a.play();
		}
};
/** a cover of the whole page opens over a frame (or closes): its keyframes rest by the mark (frame.css, a rule an engine
 * without `:has()` reads too); its transitions are held apart (holdIn) */
const held = (el: HTMLElement, on: boolean) => {
	if (on) el.dataset.picHeld = '';
	else delete el.dataset.picHeld;
};
/** a transition that starts in a frame: held while a cover of the whole page is open (the pointer losing a card to the
 * dark ground a panel lays); while Contact's panel is open it may move what the frame draws, so the frames are followed */
const onRun = (e: Event) => {
	const el = e.target instanceof Element ? e.target.closest('[data-frame]') : null;
	if (!(el instanceof HTMLElement) || !watching.has(el)) return;
	if (over) holdIn(el, true);
	else if (panel) look();
};
/** a frame goes wholly under Contact's panel (its keyframes rest, frame.css), or comes out of it */
const hide = (el: HTMLElement, on: boolean) => {
	if (on === (el.dataset.picHid !== undefined)) return;
	if (on) el.dataset.picHid = '';
	else delete el.dataset.picHid;
};

/** a frame is seen for the first time: one that waited comes in (and says so) */
const see = (el: HTMLElement) => {
	seen.add(el);
	if (!waiting.has(el)) return false;
	delete el.dataset.picWait;
	el.dataset.picIn = '';
	return true;
};

/** the part of a box in the window, below the head line */
const partOf = (r: DOMRectReadOnly) => {
	const { clientWidth: w, clientHeight: h } = document.documentElement;
	const top = Math.max(r.top, under);
	const bottom = Math.min(r.bottom, h);
	const left = Math.max(r.left, 0);
	const right = Math.min(r.right, w);
	return bottom > top && right > left ? new DOMRect(left, top, right - left, bottom - top) : null;
};

/** a frame in the window is changing (a transition the pointer started moves or sizes what it draws) */
const changing = () => {
	for (const el of watching.keys())
		if (el.dataset.picLive !== undefined)
			for (const a of el.getAnimations({ subtree: true }))
				if (a instanceof CSSTransition && a.playState === 'running') return true;
	return false;
};

// While Contact's panel is open, the frames in the window are looked at again whenever what they draw may have moved
// against it (the watcher reports only what crosses the window's edges): as the page scrolls or the window changes, as
// the pointer comes onto or leaves something (a hover sizes the ring and the picture), and frame by frame while a
// transition runs (the way in moves nothing that needs a new look: the test takes the picture at the most it grows on
// its way in, and the ring's light, its `filter`, changes nothing it reads). One that goes wholly under the panel
// rests, and one that comes out of it is seen.
let looking = 0;
const lookNow = () => {
	looking = 0;
	if (!panel || over) return;
	const at = panel.getBoundingClientRect();
	// every frame is read first and marked after (a mark changes the page's style, which a read after it would work out
	// again), all against the panel and the style of the same moment
	const read: { el: HTMLElement; hid: boolean; shows: boolean }[] = [];
	for (const [el, box] of watching) {
		if (el.dataset.picLive === undefined) continue;
		const bounds = box.getBoundingClientRect();
		const part = partOf(bounds);
		const hid = part !== null && beneath(el, box, part, bounds, at);
		read.push({ el, hid, shows: part !== null && !hid });
	}
	const came: HTMLElement[] = [];
	for (const { el, hid, shows } of read) {
		hide(el, hid);
		if (shows && !seen.has(el) && see(el)) came.push(el);
	}
	for (const el of came) settle(el);
	if (changing()) look();
};
const look = () => {
	if (!looking) looking = requestAnimationFrame(lookNow);
};
/** fonts being fetched: once they are all in (WebKit says when they start, not always when they are done) */
const fontsIn = () => {
	if (document.fonts?.status === 'loading') void document.fonts.ready.then(look);
};
/** while Contact's panel is open, what moves frames on the screen without the watcher telling: the page or the window
 *  moving, the pointer coming onto or off something (a hover changes what is drawn), a font arriving late (the lines
 *  above a frame break again and move it), and an animation ending: the panel's own way in (E3's drops 6px into place
 *  over 0.18s), which the look as it opens measures on its way, before it has reached where it stays */
const lookOn = (on: boolean) => {
	if (on) {
		addEventListener('scroll', look, { passive: true });
		addEventListener('resize', look);
		addEventListener('pointerover', look, { capture: true, passive: true });
		addEventListener('pointerout', look, { capture: true, passive: true });
		addEventListener('animationend', look, { capture: true, passive: true });
		addEventListener('animationcancel', look, { capture: true, passive: true });
		document.fonts?.addEventListener('loading', fontsIn);
		document.fonts?.addEventListener('loadingdone', look);
		fontsIn();
		return;
	}
	removeEventListener('scroll', look);
	removeEventListener('resize', look);
	removeEventListener('pointerover', look, true);
	removeEventListener('pointerout', look, true);
	removeEventListener('animationend', look, true);
	removeEventListener('animationcancel', look, true);
	document.fonts?.removeEventListener('loading', fontsIn);
	document.fonts?.removeEventListener('loadingdone', look);
	if (looking) cancelAnimationFrame(looking);
	looking = 0;
};

const turnOver = () => {
	const now = covered();
	const p = contactIn();
	if (now === over && p === panel) return;
	// what closes leaves the frames to be watched again
	const closed = (over && !now) || (panel !== null && p === null);
	over = now;
	if (p !== panel) {
		if (!panel) lookOn(true);
		panel = p;
		if (p) look();
		else {
			lookOn(false);
			for (const el of watching.keys()) hide(el, false);
		}
	}
	// every frame is marked first and its transitions held after (a look at a frame's animations works the page's style
	// out again, which a mark between two looks would make it do once a frame)
	for (const el of watching.keys()) held(el, over);
	for (const el of watching.keys()) holdIn(el, over);
	if (over || panel) document.addEventListener('transitionrun', onRun, true);
	else document.removeEventListener('transitionrun', onRun, true);
	if (closed) rewatch();
};

const report = (entries: IntersectionObserverEntry[]) => {
	const came: HTMLElement[] = [];
	// While Contact's panel is open, a frame that shows is seen on the next frame (lookNow), where it stands then against
	// the panel: a report says where it stood when it was made, and the page may have moved since.
	const contact = contactIn() !== null;
	for (const e of entries) {
		const el = frames.get(e.target);
		if (!el || watching.get(el) !== e.target) continue;
		const now = shows(e);
		if (now) el.dataset.picLive = '';
		else {
			delete el.dataset.picLive;
			hide(el, false);
		}
		if (seen.has(el) || framed) continue;
		if (!now) {
			waiting.add(el);
			el.dataset.picWait = '';
			continue;
		}
		if (covered() || contact) continue;
		if (see(el)) came.push(el);
	}
	// the ways in are read when every frame of the report is marked: the page's style is worked out once for them all
	for (const el of came) settle(el);
	if (contact) look();
};

const make = (one: Element) => {
	under = headAt(one);
	// past an edge by a hair: far under the least step of a layout (1/64 px) over the tallest box, so the first bit of a
	// box past the edge it was touching is reported
	const how = { rootMargin: `${-under}px 0px 0px`, threshold: [0, 1e-6] };
	// the page's own window is the root, so that the head line is taken off the top of it in a frame of another page
	// too (the window of the whole tab is the root by default, and the margin is laid on that); an engine that does not
	// take a document as a root watches the tab's
	try {
		return new IntersectionObserver(report, { ...how, root: document });
	} catch {
		return new IntersectionObserver(report, how);
	}
};
/** the page is opened in a frame of another page (if that cannot be read, it is taken to be) */
const inFrame = () => {
	try {
		return window.top !== window.self;
	} catch {
		return true;
	}
};

/** The frames are watched again: reports already queued are dropped, and the new watcher's first reports say where
 * every frame is now. */
const rewatch = () => {
	const one = watching.keys().next().value;
	if (!watcher || !one) return;
	watcher.takeRecords();
	watcher.disconnect();
	watcher = make(one);
	for (const box of watching.values()) watcher.observe(box);
};

/** After a resize: if the head line changed height, the frames are watched again under the new one (what was queued
 * was measured under the old line). */
const refit = () => {
	const one = watching.keys().next().value;
	if (watcher && one && headAt(one) !== under) rewatch();
};

// The watcher is made a moment after the first frames are attached, and watches them together.
let starting = false;
const start = () => {
	starting = false;
	const one = watching.keys().next().value;
	if (watcher || !one) return;
	framed = inFrame();
	watcher = make(one);
	window.addEventListener('resize', refit);
	over = false;
	panel = null;
	cover = new MutationObserver(turnOver);
	cover.observe(document.body, { childList: true, subtree: true });
	for (const box of watching.values()) watcher.observe(box);
	turnOver();
};

/** The attachment of a frame on a site's pages, given what lies over them: watched while it is in the page. */
export const frameWith = (site: Covers) => (el: HTMLElement) => {
	covers = site;
	const box = drawnIn(el);
	watching.set(el, box);
	if (over) held(el, true);
	if (watcher) watcher.observe(box);
	else if (!starting) {
		starting = true;
		queueMicrotask(start);
	}
	return () => {
		// reports already queued: this frame's are dropped (it may be watched again at once), the others' are read now
		const rest = watcher?.takeRecords().filter((e) => e.target !== box) ?? [];
		watcher?.unobserve(box);
		box.remove();
		// the frame's state is its own box's (a frame attached again before this let go keeps what its new box found)
		if (watching.get(el) === box) {
			watching.delete(el);
			ins.delete(el);
			seen.delete(el);
			waiting.delete(el);
			delete el.dataset.picLive;
			delete el.dataset.picWait;
			delete el.dataset.picIn;
			delete el.dataset.picHid;
			delete el.dataset.picHeld;
		}
		if (watching.size === 0) {
			watcher?.disconnect();
			watcher = undefined;
			cover?.disconnect();
			cover = undefined;
			over = false;
			panel = null;
			document.removeEventListener('transitionrun', onRun, true);
			window.removeEventListener('resize', refit);
			lookOn(false);
		}
		report(rest);
	};
};
