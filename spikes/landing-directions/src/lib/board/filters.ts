// Filter conditions of the board, kept in the URL query so an address can be shared.
import type { BoardEl, Study } from './studies.js';
import type { ItemState } from './types.js';

export type View = 'elements' | 'studies' | 'taste';
export type Filters = {
	/** bucket values, or "none" for not sorted yet */
	b: string[];
	/** "up", "down", "none" */
	like: string[];
	role: string[];
	device: string[];
	topic: string[];
	round: string[];
	q: string;
};
export const emptyFilters = (): Filters => ({
	b: [],
	like: [],
	role: [],
	device: [],
	topic: [],
	round: [],
	q: ''
});
const listKeys = ['b', 'like', 'role', 'device', 'topic', 'round'] as const;

export function readQuery(sp: URLSearchParams): { view: View; f: Filters; open: string } {
	const f = emptyFilters();
	for (const k of listKeys) f[k] = (sp.get(k) ?? '').split(',').filter(Boolean);
	f.q = sp.get('q') ?? '';
	const v = sp.get('view');
	return {
		view: v === 'studies' || v === 'taste' ? v : 'elements',
		f,
		open: sp.get('open') ?? ''
	};
}

export function writeQuery(view: View, f: Filters, open: string): string {
	const sp = new URLSearchParams();
	if (view !== 'elements') sp.set('view', view);
	for (const k of listKeys) if (f[k].length) sp.set(k, f[k].join(','));
	if (f.q.trim()) sp.set('q', f.q.trim());
	if (open) sp.set('open', open);
	const s = sp.toString();
	return s ? `?${s}` : '';
}

export const activeCount = (f: Filters) =>
	listKeys.reduce((n, k) => n + f[k].length, 0) + (f.q.trim() ? 1 : 0);

function verdictMatch(f: Filters, it: ItemState): boolean {
	if (f.b.length && !f.b.includes(it.bucket ?? 'none')) return false;
	if (f.like.length) {
		const l = it.like === 1 ? 'up' : it.like === -1 ? 'down' : 'none';
		if (!f.like.includes(l)) return false;
	}
	return true;
}

const has = (hay: (string | undefined)[], q: string) =>
	hay.some((h) => h?.toLowerCase().includes(q));

export function matchElement(f: Filters, e: BoardEl, it: ItemState): boolean {
	if (!verdictMatch(f, it)) return false;
	if (f.role.length && !f.role.includes(e.role)) return false;
	if (f.device.length && !e.device.some((d) => f.device.includes(d))) return false;
	if (f.topic.length && !f.topic.includes(e.topic)) return false;
	if (f.round.length && !f.round.includes(String(e.round))) return false;
	const q = f.q.trim().toLowerCase();
	if (q && !has([e.handle, e.title, e.what, e.study, it.note], q)) return false;
	return true;
}

export function matchStudy(f: Filters, s: Study, it: ItemState, els: BoardEl[]): boolean {
	if (!verdictMatch(f, it)) return false;
	if (f.round.length && !f.round.includes(String(s.round))) return false;
	const q = f.q.trim().toLowerCase();
	if (
		q &&
		!has([s.label, s.slug, s.name, s.nameKo, it.note], q) &&
		!els.some((e) => has([e.handle, e.title, e.what], q))
	)
		return false;
	return true;
}
