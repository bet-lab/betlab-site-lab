// What a frame shows, for someone who cannot see it: the scene's own description, or, when the
// address asks for another version of the scene (TRIALS), that version's.
import type { Lang, Text } from '#lib/site/topics.js';
import { pictures } from '../copy.js';
import { aiTrialAlt } from './scenes/ai.js';
import { blindsAlt, blindsAsked, blindsPhotoAlt, blindsStillAlt } from './scenes/ai-blinds.js';
import { lightAlt, lightAsked, lightPhotoAlt, lightStillAlt } from './scenes/ai-light.js';
import { meshAlt, meshAsked, meshPhotoAlt, meshStillAlt } from './scenes/ai-mesh.js';
import { tapeAlt, tapeAsked, tapePhotoAlt, tapeStillAlt } from './scenes/ai-tape.js';
import { aiTransferPhotoAlt } from './scenes/ai-transfer.js';
import { exergyPhotoAlt } from './scenes/exergy-film.js';
import { officeAlt, officePhotoAlt, officeStillAlt, officeToldAlt } from './scenes/office-alt.js';
import { openAlt, openOnceAlt, openPhotoAlt, openStillAlt } from './scenes/open-alt.js';
import { roofAlt, roofAsked, roofPhotoAlt, roofStillAlt } from './scenes/prob-roof.js';
import { yearAlt, yearPhotoAlt, yearStillAlt } from './scenes/prob-year.js';
import { renewableAlt, renewableOnceAlt, renewablePhotoAlt, renewableStillAlt } from './scenes/renewable-alt.js';
import { byScroll, storyOf } from './story.js';
import type { SceneId } from './types.js';

/** What there is to say of one frame: of the frame itself; of it where its story goes with the page's scroll and is told once
 *  (`once`; story.ts), when it otherwise comes round again; of its still (a page's tile, or where the canvas cannot draw); and
 *  of its bare photograph, which stands until the canvas draws. The last three only where the first would not be true of them. */
type Shows = { alt: Text; once?: Text; still?: Text; photo?: Text };

const OWN: Record<SceneId, Shows> = {
	open: { alt: openAlt, once: openOnceAlt, still: openStillAlt, photo: openPhotoAlt },
	probabilistic: { alt: pictures.probabilistic },
	ai: { alt: pictures.ai, photo: aiTransferPhotoAlt },
	exergy: { alt: pictures.exergy },
	renewable: { alt: renewableAlt, once: renewableOnceAlt, still: renewableStillAlt, photo: renewablePhotoAlt },
	// (who comes second goes with the window; once the frame draws it says itself: Reading.alt)
	environment: { alt: officeAlt, once: officeToldAlt('rise', false), still: officeStillAlt, photo: officePhotoAlt }
};

/** A scene's trial versions, by the letter its parameter takes. One without a still of its own shows the scene's. */
const TRIAL: Partial<Record<SceneId, { key: string; shows: Record<string, Shows> }>> = {
	probabilistic: { key: 'prob', shows: { a: { alt: yearAlt.a, still: yearStillAlt.a, photo: yearPhotoAlt } } },
	ai: { key: 'ai', shows: Object.fromEntries(Object.entries(aiTrialAlt).map(([v, alt]) => [v, { alt, photo: aiTransferPhotoAlt }])) },
	// (told by the scroll, it says itself what it then shows: Reading.alt)
	exergy: { key: 'exergy', shows: { b: { alt: pictures.exergy, photo: exergyPhotoAlt } } }
};
const ROOF: Shows = { alt: roofAlt, still: roofStillAlt, photo: roofPhotoAlt };
const BLINDS: Shows = { alt: blindsAlt, still: blindsStillAlt, photo: blindsPhotoAlt };
const TAPE: Shows = { alt: tapeAlt, still: tapeStillAlt, photo: tapePhotoAlt };
const LIGHT: Shows = { alt: lightAlt, still: lightStillAlt, photo: lightPhotoAlt };
const MESH: Shows = { alt: meshAlt, still: meshStillAlt, photo: meshPhotoAlt };

const showsOf = (id: SceneId, search: string): Shows => {
	if (id === 'probabilistic' && search && roofAsked()) return ROOF;
	if (id === 'ai' && search && blindsAsked()) return BLINDS;
	// (the address is asked itself: `search` is learned after the first move, and the pictures are named from the start)
	if (id === 'ai' && tapeAsked()) return TAPE;
	if (id === 'ai' && lightAsked()) return LIGHT;
	if (id === 'ai' && meshAsked()) return MESH;
	// (c told by the scroll where that frame does not stand: the frame as it is, ai-transfer.ts)
	if (id === 'ai' && new URLSearchParams(search).get('ai') === 'c' && byScroll(search)) return OWN[id];
	const trial = TRIAL[id];
	const v = trial ? new URLSearchParams(search).get(trial.key) : null;
	return trial && v !== null && Object.hasOwn(trial.shows, v) ? trial.shows[v] : OWN[id];
};

/** The description of the frame `id` under the address's query `search`; `still`: of its still
 *  picture (a page's tile, or where the canvas cannot draw). */
export const altOf = (id: SceneId, search: string, still = false): Text => {
	const s = showsOf(id, search);
	if (still) return s.still ?? OWN[id].still ?? OWN[id].alt;
	return s.once && storyOf(id, search) ? s.once : s.alt;
};

/** The description of a frame's bare photograph, where that shows less than its still. */
export const photoAltOf = (id: SceneId, search: string): Text | undefined => showsOf(id, search).photo;
/** The same of each of the frame's versions, by the letter its parameter takes ('': the frame itself), for a page that is
 *  written out before the address is known (story.ts, onceEarly). */
export const photoAltsOf = (id: SceneId, lang: Lang): Record<string, string> =>
	Object.fromEntries(Object.entries({ '': OWN[id], ...TRIAL[id]?.shows }).flatMap(([v, s]) => (s.photo ? [[v, s.photo[lang]]] : [])));
