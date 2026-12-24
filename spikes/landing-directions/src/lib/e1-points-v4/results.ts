// What each place has come to where its picture stands still (Stage.svelte): the number and the lines that its layer of
// writing has there.
import type { Lang, TopicId } from '#lib/site/topics.js';
import { say } from './copy.js';
import { roomful } from './engine/air.js';
import { ALL, daysAfter } from './engine/city.js';
import { JANUARY, JULY } from './engine/earth.js';
import { LEVEL, useOf } from './engine/falls.js';
import { WORTH } from './engine/layers.js';
import { comfortAfter, DAYS, hundredths } from './engine/learned.js';
import { morningsAt, newMornings, USUAL, warmWith } from './engine/mornings.js';
import { placeOf } from './engine/places.js';
import { dayOf } from './engine/skyline.js';
import { SHARE } from './engine/store.js';

export type Result = { count: [before: string, number: string, after: string]; lines: string[] };

const of: Partial<Record<TopicId, (lang: Lang) => Result | undefined>> = {
	probabilistic(lang) {
		const def = placeOf('probabilistic'), words = say.mornings[lang];
		if (!def.mornings) return;
		const s = morningsAt(newMornings(), def.moment, 0, 10);
		return { count: [words.count[0], String(s.count), words.count[1]], lines: [words.mean, words.up(warmWith(USUAL), '6:30')] };
	},
	ai(lang) {
		if (placeOf('ai').suns) {
			const words = say.suns[lang];
			return { count: ['', words.span(DAYS), ''], lines: [words.mean, words.then(hundredths(comfortAfter(DAYS)), true), words.without(hundredths(comfortAfter(1)))] };
		}
		if (placeOf('ai').city) {
			const words = say.city[lang];
			return { count: ['', words.days(daysAfter(ALL - 1)), ''], lines: [...words.took, words.of(ALL)] };
		}
		const words = say.skyline[lang], day = dayOf(24);
		return { count: ['', words.share(Math.round((1 - day.cap / day.peak) * 100)), ''], lines: [words.mean, words.how] };
	},
	exergy(lang) {
		const words = say.falls[lang], mixed = say.layers[lang];
		// (its picture is the storm's: what it comes to is the ash)
		if (placeOf('exergy').layers) return { count: ['', `${Math.round(100 * WORTH[4])}%`, ''], lines: [...mixed.of, mixed.all] };
		if (!placeOf('exergy').falls) return;
		// (its picture is seen as usefulness)
		return { count: [words.count[0], String(Math.round(useOf(LEVEL.room))), words.count[1]], lines: [...words.still] };
	},
	renewable(lang) {
		const words = say.ground[lang], from = Math.round(SHARE * 100);
		return { count: ['', words.count(Math.round(JANUARY - JULY)), ''], lines: [...words.later, words.shared[0](from), words.shared[1](100 - from)] };
	},
	environment(lang) {
		const words = say.air[lang], { air, plate } = placeOf('environment');
		if (!air) return;
		return { count: ['', words.count(Math.round(roomful(air, plate.aspect) / 60)), ''], lines: [words.brings, words.shut] };
	}
};

export const resultOf = (id: TopicId, lang: Lang) => of[id]?.(lang);

/** the words of the telling of a place that stands, where it has a line and a scene of its own */
const tale = (id: TopicId, lang: Lang) => {
	const def = placeOf(id);
	return def.suns ? say.suns[lang] : def.city ? say.city[lang] : def.layers ? say.layers[lang] : { line: say.lines[id][lang], scene: say.scenes[id][lang] };
};
/** the line under its name */
export const lineOf = (id: TopicId, lang: Lang) => tale(id, lang).line;
/** what its dots are doing, for those who cannot see the picture */
export const sceneOf = (id: TopicId, lang: Lang) => tale(id, lang).scene;
