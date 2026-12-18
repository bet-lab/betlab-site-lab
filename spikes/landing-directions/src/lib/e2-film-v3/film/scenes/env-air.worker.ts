// The room's air, computed off the page's thread. The page says how long to run and how hard the
// wind blows; the worker answers with the air as it now is.
import { Air } from './env-room.js';

const air = new Air();

// `mean`: run that many steps first and answer also with the air's mean over them, at the cells'
// centres (Air.centres) — the steady motion under the moment's eddies.
type Ask = { start?: string; dt?: number; gust?: number; n?: number; mean?: number };

self.onmessage = (e: MessageEvent<Ask>) => {
	const m = e.data;
	if (m.start) air.unpack(m.start);
	let mean: Float32Array | null = null;
	if (m.mean && m.dt) {
		mean = new Float32Array(air.T.length * 4);
		for (let i = 0; i < m.mean; i++) {
			air.step(m.dt, m.gust ?? 0);
			air.centres(mean, 1 / m.mean);
		}
	} else if (m.dt && m.n) for (let i = 0; i < m.n; i++) air.step(m.dt, m.gust ?? 0);
	const u = air.u.slice();
	const v = air.v.slice();
	const w = air.w.slice();
	const T = air.T.slice();
	const moved: Transferable[] = [u.buffer, v.buffer, w.buffer, T.buffer];
	if (mean) moved.push(mean.buffer);
	(self as unknown as Worker).postMessage({ u, v, w, T, inflow: air.inflow, mean }, moved);
};
