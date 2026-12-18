// The physics behind two of the panels: the flow exergy of moist air (the stack's plume as it mixes
// with the air around it) and Fanger's PMV (thermal comfort at the desk).

const CPA = 1.005; // dry air, kJ/(kg·K)
const CPV = 1.872; // water vapour
const CPW = 4.186; // liquid water
const HFG = 2501; // kJ/kg at 0 °C
const RA = 0.287; // dry air, kJ/(kg·K)
const P = 101.325; // kPa

/** Saturation pressure of water vapour over water (Buck 1996), kPa; t in °C. */
export const psat = (t: number) => 0.61121 * Math.exp((18.678 - t / 234.5) * (t / (257.14 + t)));
const wsat = (t: number) => (0.622 * psat(t)) / (P - psat(t));

/** Specific flow exergy of moist air per kg of dry air (Wepfer, Gaggioli and Obert 1979), kJ/kg. */
function exergy(t: number, w: number, t0: number, w0: number) {
	const T = t + 273.15;
	const T0 = t0 + 273.15;
	const a = 1.608 * w;
	const a0 = 1.608 * w0;
	const thermal = (CPA + w * CPV) * T0 * (T / T0 - 1 - Math.log(T / T0));
	const chemical = RA * T0 * ((1 + a) * Math.log((1 + a0) / (1 + a)) + a * Math.log(a / a0));
	return thermal + chemical;
}

const enthalpy = (t: number, wv: number, wl: number) => CPA * t + wv * (HFG + CPV * t) + wl * CPW * t;

/**
 * A plume leaving a stack saturated at `ts` into air at `t0` and relative humidity `rh0`, as it
 * entrains that air. `f` is the share of the mixture that is still exhaust (dry-air basis).
 * Mixing keeps enthalpy and water; water above saturation is the visible droplets.
 * Returned per kg of exhaust dry air: the energy above the surroundings (constant) and the exergy left.
 */
export function plume(ts = 50, t0 = 20, rh0 = 0.6) {
	const w1 = wsat(ts);
	const w0 = (0.622 * rh0 * psat(t0)) / (P - rh0 * psat(t0));
	const h1 = enthalpy(ts, w1, 0);
	const h0 = enthalpy(t0, w0, 0);
	const at = (f: number) => {
		const h = f * h1 + (1 - f) * h0;
		const w = f * w1 + (1 - f) * w0;
		// The mixture's temperature: bisect on enthalpy with vapour capped at saturation.
		let lo = t0 - 5;
		let hi = ts + 1;
		for (let i = 0; i < 40; i++) {
			const m = (lo + hi) / 2;
			const wv = Math.min(w, wsat(m));
			if (enthalpy(m, wv, w - wv) > h) hi = m;
			else lo = m;
		}
		const t = (lo + hi) / 2;
		const wv = Math.min(w, wsat(t));
		return { t, exergy: exergy(t, wv, t0, w0) / f };
	};
	return { energy: h1 - h0, at };
}

/** Share of exhaust left in the plume at a height (0 the mouth, 1 the top of the frame). */
export const share = (height: number) => 1 / (1 + 7 * height);

/** Fanger's predicted mean vote (ISO 7730). ta, tr in °C; v in m/s; rh in %. */
export function pmv(ta: number, tr: number, v: number, rh: number, met = 1.1, clo = 0.6) {
	const pa = rh * 10 * Math.exp(16.6536 - 4030.183 / (ta + 235));
	const icl = 0.155 * clo;
	const m = met * 58.15;
	const fcl = icl <= 0.078 ? 1 + 1.29 * icl : 1.05 + 0.645 * icl;
	const hcf = 12.1 * Math.sqrt(v);
	const taa = ta + 273;
	const tra = tr + 273;
	let tcla = taa + (35.5 - ta) / (3.5 * icl + 0.1);
	const p1 = icl * fcl;
	const p2 = p1 * 3.96;
	const p3 = p1 * 100;
	const p4 = p1 * taa;
	const p5 = 308.7 - 0.028 * m + p2 * Math.pow(tra / 100, 4);
	let xn = tcla / 100;
	let xf = tcla / 50;
	let hc = hcf;
	for (let i = 0; i < 150 && Math.abs(xn - xf) > 0.00015; i++) {
		xf = (xf + xn) / 2;
		const hcn = 2.38 * Math.pow(Math.abs(100 * xf - taa), 0.25);
		hc = Math.max(hcf, hcn);
		xn = (p5 + p4 * hc - p2 * Math.pow(xf, 4)) / (100 + p3 * hc);
	}
	tcla = 100 * xn;
	const tcl = tcla - 273;
	const hl1 = 3.05 * 0.001 * (5733 - 6.99 * m - pa);
	const hl2 = m > 58.15 ? 0.42 * (m - 58.15) : 0;
	const hl3 = 1.7 * 0.00001 * m * (5867 - pa);
	const hl4 = 0.0014 * m * (34 - ta);
	const hl5 = 3.96 * fcl * (Math.pow(xn, 4) - Math.pow(tra / 100, 4));
	const hl6 = fcl * hc * (tcl - ta);
	const ts = 0.303 * Math.exp(-0.036 * m) + 0.028;
	return ts * (m - hl1 - hl2 - hl3 - hl4 - hl5 - hl6);
}
