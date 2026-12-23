// What stands over the walk but is not part of it — the header — is told where the tracing paper lies: over the
// photograph it is written in light ink on a shade, on the paper in the pencil's own.

/** The paper across the screen, in px: from its left edge to its right one. No paper: null. */
export type Paper = { from: number; to: number } | null;

const heard = new Set<(paper: Paper) => void>();
let last: Paper = null;

export const paper = {
	tell(now: Paper) {
		if (now === last || (now && last && now.from === last.from && now.to === last.to)) return;
		last = now;
		for (const f of heard) f(now);
	},
	/** Run `f` now and whenever the paper moves. Returns the undo. */
	hear(f: (paper: Paper) => void) {
		heard.add(f);
		f(last);
		return () => {
			heard.delete(f);
		};
	}
};
