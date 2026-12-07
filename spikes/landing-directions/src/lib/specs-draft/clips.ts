// Draft v2: the recorded clips (clips.json, written by scripts/specs-clips.mjs) and the studies whose
// page still exists, so a "see it in the study now" button is only offered when it can work.
import raw from './clips.json';
import { isBuilt } from '../board/data.js';
import { ROOT } from '../board-v2/model.js';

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

/** A clip's file or poster as the board (/<kind>/<project>/board/) reaches it: clips.json keeps
 * paths from the site's root, two steps above the project's folder (ROOT). */
export const clipSrc = (path: string) => `${ROOT}../..${path}`;

/** Studies with a built page in this spike (a removed study keeps its clips, loses the button). */
export const studyBuilt = { has: (slug: string) => isBuilt('sites', 'betlab', slug) };
