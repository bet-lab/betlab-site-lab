// What each place has come to where its picture stands still (Stage.svelte): the number and the lines that its layer of
// writing has there.
import type { Lang, TopicId } from '#lib/site/topics.js';
import { say } from './copy.js';
import { roomful } from './engine/air.js';
import { coreAt, SEPTEMBER } from './engine/earth.js';
import { LEFT } from './engine/falls.js';
import { morningsAt, newMornings, USUAL, warmWith } from './engine/mornings.js';
import { placeOf } from './engine/places.js';
import { dayOf } from './engine/skyline.js';

export type Result = { count: [before: string, number: string, after: string]; lines: string[] };

const of: Partial<Record<TopicId, (lang: Lang) => Result | undefined>> = {
	probabilistic(lang) {
		const def = placeOf('probabilistic'), words = say.mornings[lang];
		if (!def.mornings) return;
		const s = morningsAt(newMornings(), def.moment, 10);
		return { count: [words.count[0], String(s.count), words.count[1]], lines: [words.mean, words.up(warmWith(USUAL), '6:30')] };
	},
	ai(lang) {
		const words = say.skyline[lang], day = dayOf(24);
		return { count: ['', words.share(Math.round((1 - day.cap / day.peak) * 100)), ''], lines: [words.mean, words.how] };
	},
	exergy(lang) {
		const words = say.falls[lang];
		if (!placeOf('exergy').falls) return;
		// (its picture is the fire's: the water of the second way is not in it)
		return { count: [words.count[0], String(Math.round(LEFT.boiler)), words.count[1]], lines: [words.boiler.of, words.boiler.left[3] + words.and, words.boiler.aside] };
	},
	renewable(lang) {
		// (and the ground's as warm as it gets)
		const words = say.ground[lang];
		return { count: ['', `${Math.round(coreAt(SEPTEMBER))} °C`, ''], lines: [...words.full] };
	},
	environment(lang) {
		const words = say.air[lang], { air, plate } = placeOf('environment');
		if (!air) return;
		return { count: ['', words.count(Math.round(roomful(air, plate.aspect) / 60)), ''], lines: [words.brings, words.shut] };
	}
};

export const resultOf = (id: TopicId, lang: Lang) => of[id]?.(lang);

/** the line under the name of a place, for the telling of it that stands */
export const lineOf = (id: TopicId, lang: Lang) => say.lines[id][lang];
