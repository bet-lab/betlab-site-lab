// Draft v2: the recorded clips (clips.json, written by scripts/specs-clips.mjs) and the studies whose
// page still exists, so a "see it in the study now" button is only offered when it can work.
import raw from './clips.json';

export type ClipRec = {
	file: string;
	poster: string;
	from: number;
	to: number;
	seconds: number;
	captured: string;
	commit: string;
};

const all = raw as Record<string, ClipRec>;

export const clipOf = (study: string, key: string): ClipRec | undefined => all[`${study}/${key}`];

/** Studies with a built page in this spike (a removed study keeps its clips, loses the button). */
export const studyBuilt = new Set(
	Object.keys(import.meta.glob('/src/routes/*/+page.svelte')).map((p) => p.split('/')[3])
);
