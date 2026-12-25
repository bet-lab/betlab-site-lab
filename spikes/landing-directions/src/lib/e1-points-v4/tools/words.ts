// What is written into the tools' pictures, and which places of the heat pump the text of its post speaks of.
import type { Lang } from '#lib/site/topics.js';
import type { Part } from './scenes.js';

/** the five steps of `enex-analysis-engine`, and what the ball over them says, a sentence a piece */
export const worthNames: Record<Lang, { steps: string[]; note: string[] }> = {
	en: {
		steps: ['Electricity', 'Flame', '100 °C', '40 °C', '20 °C'],
		note: ['The energy is always the same.', 'Only the burning part can still do work.']
	},
	ko: {
		steps: ['전기', '불꽃', '100 °C', '40 °C', '20 °C'],
		note: ['에너지의 양은 늘 같습니다.', '타고 있는 만큼만 일을 할 수 있습니다.']
	}
};

export const partNames: Record<Part, Record<Lang, string>> = {
	evaporator: { en: 'Evaporator', ko: '증발기' },
	compressor: { en: 'Compressor', ko: '압축기' },
	condenser: { en: 'Condenser', ko: '응축기' },
	valve: { en: 'Expansion valve', ko: '팽창밸브' }
};

/** The phrases of a post (site/facts.ts `readme`) that speak of a place of the loop: the source side is where the heat
 *  is taken up, hot water is where it is given off. The rest of the text is about the whole loop. */
export const phrases: Record<string, readonly (readonly [phrase: string, parts: readonly Part[]])[]> = {
	TMHP: [
		['air-, ground-, and water-source', ['evaporator']],
		['DHW boilers', ['condenser']],
		['closed refrigerant cycle', ['evaporator', 'compressor', 'condenser', 'valve']],
		['change the source side', ['evaporator']],
		['compressor work', ['compressor']],
		['heat exchangers', ['evaporator', 'condenser']]
	]
};
