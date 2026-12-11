// Wording of the People pages written for these candidates, in both languages. Labels the site
// already has (Education, Research areas, Research interest, Email, …) come from the shared
// wording (#lib/site/copy.js).
import type { Text } from '#lib/site/topics.js';

export const say = {
	/** the way from a profile back to the list */
	back: { en: 'All members', ko: '구성원 전체' },
	publications: { en: 'Publications', ko: '논문' },
	writtenWith: { en: 'Written with', ko: '함께 쓴 구성원' },
	before: { en: 'Previous member', ko: '이전 구성원' },
	after: { en: 'Next member', ko: '다음 구성원' },
	/** the name of the way between members on a profile */
	between: { en: 'Other members', ko: '다른 구성원' },
	affiliation: { en: 'Affiliation', ko: '소속' }
} as const satisfies Record<string, Text>;
