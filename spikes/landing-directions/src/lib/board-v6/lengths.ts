import { PINNED as grainPinned } from '../dartwork/grain/screens.js';
import { PINNED as grainV2Pinned } from '../dartwork/grain-v2/screens.js';

// Board v6: each study's scroll length in screen heights, a line for each, MEASURED in the served build with a
// 1440×900 window (desktop) and a 390×844 window (phone) — the units element positions (`at`,
// `span`, `phoneAt`) were read in. A page of another size scrolls a different number of its own
// screens, so positions are converted proportionally (see flow.ts `toRef`/`fromRef`).
// Measured 2026-12-03 by the coordinator; re-measure when a study's length changes.
// (2026-12-04: re-measured for the studies whose pages got shorter when maker's notes and the
// placeholder project blocks were taken out; element positions after those blocks moved with them.)
// `desktopWhen`: the study's own media query for its desktop layout, for a study that keeps its phone
// layout well above the board's 700 px split (a window too narrow, short or square, or less motion). The
// flow viewer's frame is narrower than the window (1440 less the 360 px panel), so such a study can show
// its phone layout there; where the query fails, it is read in phone positions. A study made from it is
// read by the same query without saying so (`desktopWhen: ''` for one that has none any more).
export const refLength: Record<string, { desk: number; phone: number; desktopWhen?: string }> = {
	'a-instrument': { desk: 1.21, phone: 2.15 },
	'a2-instrument': { desk: 1.16, phone: 2.11 },
	'a3-instrument': { desk: 12.4, phone: 13.33 },
	'a3-instrument-v2': { desk: 4.31, phone: 4.45 },
	'b-cinematic': { desk: 1.44, phone: 1.47 },
	'b3-cinematic': { desk: 11.19, phone: 13.03 },
	'b3-cinematic-v2': { desk: 4.32, phone: 4.06 },
	'b3-cinematic-v8': { desk: 11.19, phone: 13.03 },
	'b3-cinematic-v9': { desk: 4.32, phone: 4.06 },
	'c-editorial': { desk: 2.15, phone: 3.12 },
	'c2-editorial': { desk: 2.24, phone: 3.21 },
	'd2-nature': { desk: 2.11, phone: 2.24 },
	'd3-nature': { desk: 4.34, phone: 4.41 },
	'f1-flow': { desk: 10.95, phone: 13.39 },
	'f1-flow-v2': { desk: 4.7, phone: 4.47 },
	'k5-data-v2': { desk: 10.82, phone: 13.18 },
	'l1-lens': { desk: 12.13, phone: 13.2 },
	's1-reality': { desk: 17.51, phone: 18.59 },
	's1-reality-v2': { desk: 18.41, phone: 19.49 },
	's1-reality-v3': { desk: 17.81, phone: 18.89 },
	's1-reality-v4': { desk: 17.51, phone: 18.59 },
	's2-swarm': { desk: 12.62, phone: 14.08 },
	's2-swarm-v2': { desk: 13.42, phone: 14.88 },
	// Round 7, measured 2026-12-04.
	'm1-material': { desk: 3.81, phone: 3.94 },
	'm1-material-v2': { desk: 3.81, phone: 3.94 },
	'h1-haze': { desk: 4.76, phone: 4.98 },
	'h1-haze-v2': { desk: 4.5, phone: 4.5 },
	'o1-objects': { desk: 5.27, phone: 5.61 },
	'o1-objects-v2': { desk: 5, phone: 5 },
	'w1-weave': { desk: 4.53, phone: 4.7 },
	'w1-weave-v2': { desk: 4.53, phone: 4.7 },
	'p1-print': { desk: 3.69, phone: 3.84 },
	'p1-print-v2': { desk: 3.67, phone: 3.82 },
	// Round 8, measured 2026-12-04 on the served build (H1 v2 and O1 v2 above were measured again
	// the same day: their footers now sit inside the last screen).
	'b4-footage': { desk: 3.6, phone: 3.6 },
	'k6-model': { desk: 4.31, phone: 4.34 },
	'd4-depthdots': { desk: 5.52, phone: 5.57 },
	'a4-lightlines': { desk: 2.84, phone: 2.84 },
	// Round 9, measured 2026-12-07 on the served build.
	'k7-miniature': { desk: 4.9, phone: 4.9 },
	// Round 10, measured 2026-12-09 on the served build.
	'r1-films': { desk: 5.4, phone: 7.47 },
	'r2-fields': { desk: 7.3, phone: 9.4 },
	'r3-ensemble': { desk: 7.14, phone: 9.22 },
	'r4-twin': { desk: 7.9, phone: 9.01 },
	'r5-emblems': { desk: 8.23, phone: 9.07 },
	// Round 11, measured on the served build.
	'e3-strata': { desk: 8.94, phone: 10.46 },
	'e3-strata-v2': { desk: 8.94, phone: 10.46 },
	// measured 2026-12-10 on the served build.
	'r5-emblems-v4': { desk: 8.83, phone: 9.67 },
	// Round 11, measured 2026-12-10 on the served build.
	'e1-points': { desk: 10.51, phone: 10.58 },
	'e1-points-v2': { desk: 10.22, phone: 10.87 },
	// measured 2026-12-15 on the served build.
	'e1-points-v3': { desk: 10.22, phone: 10.87 },
	'e2-film': { desk: 9.13, phone: 10.25 },
	'e2-film-v2': { desk: 9.1, phone: 10.16 },
	'e2-film-v3': { desk: 9.1, phone: 10.16 },
	'r5-emblems-v5': { desk: 8.83, phone: 9.77 },
	// dartwork (/sites/dartwork/<slug>/), measured 2026-12-09 on the served build as the furthest scroll
	// (page height less one window). Keys are slugs of
	// either project: dartwork's never take the letter-and-number prefix betlab's carry.
	'object-site': { desk: 4.83, phone: 5.43 }, // measured 2026-12-15
	'lens': { desk: 7.2, phone: 7.2 },
	'lens-v2': { desk: 7.75, phone: 7.75 },
	'scale': { desk: 7.78, phone: 7.79 },
	'scale-v2': { desk: 7.83, phone: 7.84 },
	'ember': { desk: 7.75, phone: 7.75 },
	'ember-v2': { desk: 6.75, phone: 6.75 },
	'grain': { desk: 12.98, phone: 6.36, desktopWhen: grainPinned },
	'grain-v2': { desk: 13.32, phone: 6.91, desktopWhen: grainV2Pinned },
	'solver-v2': { desk: 7.02, phone: 7.2 },
	'liquid-v2': { desk: 7.64, phone: 7.75 },
	'type-v2': { desk: 8.11, phone: 8.43 },
	'instrument-v2': { desk: 6.66, phone: 6.66 },
	'solver': { desk: 7.29, phone: 7.46 },
	'liquid': { desk: 7.64, phone: 7.75 },
	'type': { desk: 7.55, phone: 7.83 },
	'instrument': { desk: 6.42, phone: 6.42 },
	'quiet-v2': { desk: 5.3, phone: 5.49 },
	'object-v2': { desk: 4.6, phone: 4.73 },
	'journey-v2': { desk: 5.76, phone: 5.89 },
	'quiet': { desk: 5.04, phone: 5.54 },
	'object': { desk: 5.56, phone: 5.87 },
	'miniature': { desk: 6.21, phone: 6.09 },
	'journey': { desk: 5.57, phone: 5.83 },
	// gr-cnu (/sites/gr-cnu/<slug>/), round 1, measured 2026-12-10 on the served build.
	// Each keeps its phone layout above the board's 700 px split, so each gives its own query.
	'section': { desk: 11.21, phone: 11.84, desktopWhen: '(min-width: 900px)' },
	'overlay': { desk: 12.25, phone: 13.05, desktopWhen: '(min-width: 900px)' },
	'magazine': { desk: 9.94, phone: 12.34, desktopWhen: '(min-width: 761px)' },
	'film': { desk: 12.14, phone: 11.6, desktopWhen: '(min-width: 900px)' },
	// round 2, measured 2026-12-11 on the served build.
	'thermal': { desk: 10.88, phone: 12.99, desktopWhen: '(min-width: 961px)' },
	'forms': { desk: 8.64, phone: 10.1, desktopWhen: '(min-width: 900px) and (min-aspect-ratio: 1/1)' },
	// round 3, measured 2026-12-11 on the served build.
	'oneday': { desk: 10.62, phone: 12.16, desktopWhen: '(min-width: 961px)' },
	'oneshot': { desk: 16.75, phone: 18, desktopWhen: '(min-width: 961px)' },
	'oneshot-v2': { desk: 22.42, phone: 22.92, desktopWhen: '(min-width: 961px)' },
	// round 4, measured 2026-12-11 on the served build.
	'drawn': { desk: 27.03, phone: 27.4, desktopWhen: '(min-aspect-ratio: 1/1)' },
	'drawn-v2': { desk: 26.95, phone: 27.29, desktopWhen: '(min-aspect-ratio: 1/1)' },
	'drawn-v3': { desk: 26.95, phone: 27.29, desktopWhen: '(min-aspect-ratio: 1/1)' },
	'e1-drawn': { desk: 26.95, phone: 27.34, desktopWhen: '(min-aspect-ratio: 1/1)' },
	'e1-drawn-v2': { desk: 19.34, phone: 19.86 },
	'seam': { desk: 18.09, phone: 15.1, desktopWhen: '(min-width: 1025px) and (min-height: 560px), (orientation: landscape) and (min-height: 560px)' },
	'seam-v2': { desk: 18.01, phone: 14.98, desktopWhen: '(min-width: 1025px) and (min-height: 560px), (orientation: landscape) and (min-height: 560px)' },
	'hands': { desk: 23.96, phone: 24.66, desktopWhen: 'not all and (max-aspect-ratio: 1/1)' },
	'hands-v2': { desk: 23.85, phone: 24.43, desktopWhen: 'not all and (max-aspect-ratio: 1/1)' }
};
