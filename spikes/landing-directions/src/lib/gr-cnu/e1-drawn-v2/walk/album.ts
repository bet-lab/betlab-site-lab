// Pictures fetched for a canvas: those of the first screen first, what comes over it next, and the rest when it is asked for.
export type Album = {
	/** The picture, once it has come and can be drawn at once. */
	get(name: string): HTMLImageElement | undefined;
	/** Fetch this one now. */
	ask(name: string): void;
	/** Fetch the rest of the way. */
	fill(): void;
	stop(): void;
};

/** Fetch a set of pictures by name: `came` after each, `fail` once if one of them does not come. */
export function fetched(
	order: { first: readonly string[]; then: readonly string[]; last: readonly string[] },
	url: (name: string) => string,
	told: { came(name: string): void; fail(): void }
): Album {
	const here = new Map<string, HTMLImageElement>();
	const flying = new Set<HTMLImageElement>();
	const asked = new Set<string>();
	let stopped = false;
	let failed = false;
	const ask = (name: string, urgent: boolean) =>
		new Promise<void>((next) => {
			if (stopped || asked.has(name)) return next();
			asked.add(name);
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
			img.src = url(name);
		});
	Promise.all(order.first.map((n) => ask(n, true))).then(() => order.then.forEach((n) => ask(n, false)));
	let filled = false;
	return {
		get: (name) => here.get(name),
		ask: (name) => void ask(name, true),
		fill() {
			if (filled) return;
			filled = true;
			order.last.forEach((n) => ask(n, false));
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
