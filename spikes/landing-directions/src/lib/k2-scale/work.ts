// Body content placed on the scale axis. Names and paper facts come from content.ts; the scale
// each item is pinned to is an illustrative reading for this concept, and projects are placeholders.
import { papers, software, type Paper } from '#lib/content.js';
import type { Scene } from './scenes.js';

/** log10(metres): 0 = 1 m … 4 = 10 km. */
export type Scale = 0 | 1 | 2 | 3 | 4;

export const scaleLabel = ['1 m', '10 m', '100 m', '1 km', '10 km'] as const;
export const scaleScene: Scene['id'][] = ['room', 'building', 'block', 'district', 'city'];
export const scaleName = ['Room', 'Building', 'Block', 'District', 'City'] as const;

export type ProjectSlot = { scale: Scale; row: number; crop: string };

/** Four empty project slots, one per scale the zoom passed through. */
export const projectSlots: ProjectSlot[] = [
	{ scale: 0, row: 1, crop: '50% 70%' },
	{ scale: 1, row: 2, crop: '60% 45%' },
	{ scale: 2, row: 1, crop: '45% 55%' },
	{ scale: 3, row: 2, crop: '60% 40%' }
];

export type Tool = { name: (typeof software)[number]; from: number; to: number; all?: boolean };

/** Software spans on the scale axis (illustrative). */
export const tools: Tool[] = [
	{ name: 'TMHP', from: 0, to: 1.2 },
	{ name: 'DeepTimeSeries', from: 0.6, to: 3.2 },
	{ name: 'enex-analysis-engine', from: 0, to: 4 },
	{ name: 'reference-validator', from: 0, to: 4, all: true }
];

/** Paper → scale column (illustrative reading of each title). */
const paperScale: Record<string, Scale> = {
	'10.6110/KJACR.2026.38.11.608': 0,
	'10.17664/ksghe.2026.22.3.001': 2,
	'10.1016/j.apenergy.2026.127600': 3,
	'10.1016/j.csite.2025.107464': 0,
	'10.1016/j.applthermaleng.2025.129185': 1,
	'10.1016/j.buildenv.2025.113460': 0
};
const byTitle: [RegExp, Scale][] = [
	[/ground thermal response/i, 2],
	[/Interpretable deep learning/i, 1],
	[/borehole thermal resistance/i, 1],
	[/model predictive control for thermal energy storage/i, 1]
];

export function scaleOf(p: Paper): Scale {
	if (p.doi && p.doi in paperScale) return paperScale[p.doi];
	for (const [re, s] of byTitle) if (re.test(p.title)) return s;
	return 1;
}

export const paperColumns = scaleLabel.map((label, s) => ({
	s: s as Scale,
	label,
	name: scaleName[s],
	scene: scaleScene[s],
	items: papers.filter((p) => scaleOf(p) === s).sort((a, b) => b.year - a.year)
}));
