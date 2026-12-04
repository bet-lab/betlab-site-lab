// Board v6: each study's scroll length in screen heights, MEASURED in the served build with a
// 1440×900 window (desktop) and a 390×844 window (phone) — the units element positions (`at`,
// `span`, `phoneAt`) were read in. A page of another size scrolls a different number of its own
// screens, so positions are converted proportionally (see flow.ts `toRef`/`fromRef`).
// Measured 2026-12-03 by the coordinator; re-measure when a study's length changes.
export const refLength: Record<string, { desk: number; phone: number }> = {
	'a-instrument': { desk: 1.24, phone: 2.19 },
	'a2-instrument': { desk: 1.19, phone: 2.14 },
	'a3-instrument': { desk: 12.66, phone: 13.96 },
	'a3-instrument-v2': { desk: 4.31, phone: 4.45 },
	'b-cinematic': { desk: 1.49, phone: 1.54 },
	'b2-cinematic': { desk: 1.53, phone: 1.54 },
	'b3-cinematic': { desk: 11.77, phone: 14.29 },
	'b3-cinematic-v2': { desk: 4.32, phone: 4.06 },
	'c-editorial': { desk: 2.2, phone: 3.37 },
	'c2-editorial': { desk: 2.29, phone: 3.45 },
	'c3-editorial': { desk: 11.3, phone: 9.63 },
	'd-nature': { desk: 2.11, phone: 2.2 },
	'd2-nature': { desk: 2.11, phone: 2.24 },
	'd3-nature': { desk: 4.34, phone: 4.41 },
	'f1-flow': { desk: 11.2, phone: 14.01 },
	'f1-flow-v2': { desk: 4.72, phone: 4.5 },
	'k1-lenses': { desk: 12.84, phone: 14.13 },
	'k1-lenses-v2': { desk: 12.84, phone: 14.13 },
	'k2-scale': { desk: 10.99, phone: 13.95 },
	'k4-masterplan': { desk: 13.48, phone: 14.5 },
	'k5-data': { desk: 11.33, phone: 13.67 },
	'k5-data-v2': { desk: 10.82, phone: 13.34 },
	'l1-lens': { desk: 12.47, phone: 13.92 },
	's1-reality': { desk: 18.14, phone: 20 },
	's1-reality-v2': { desk: 19.04, phone: 20.9 },
	's1-reality-v3': { desk: 18.44, phone: 20.3 },
	's1-reality-v4': { desk: 18.14, phone: 20 },
	's2-swarm': { desk: 12.62, phone: 14.08 },
	's2-swarm-v2': { desk: 13.42, phone: 14.88 },
	// Round 7, measured 2026-12-04.
	'm1-material': { desk: 3.81, phone: 3.94 },
	'm1-material-v2': { desk: 3.81, phone: 3.94 },
	'h1-haze': { desk: 4.82, phone: 5.06 },
	'h1-haze-v2': { desk: 4.5, phone: 4.5 },
	'o1-objects': { desk: 5.27, phone: 5.61 },
	'o1-objects-v2': { desk: 5, phone: 5 },
	'w1-weave': { desk: 4.53, phone: 4.7 },
	'w1-weave-v2': { desk: 4.53, phone: 4.7 },
	'p1-print': { desk: 3.69, phone: 3.93 },
	'p1-print-v2': { desk: 3.67, phone: 3.91 },
	// Round 8, measured 2026-12-04 on the served build (H1 v2 and O1 v2 above were measured again
	// the same day: their footers now sit inside the last screen).
	'b4-footage': { desk: 3.6, phone: 3.6 },
	'k6-model': { desk: 4.31, phone: 4.34 },
	'd4-depthdots': { desk: 5.58, phone: 5.76 },
	'a4-lightlines': { desk: 2.84, phone: 2.84 }
};
