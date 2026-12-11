// Wording of the People pages written for this candidate, in both languages. Labels the site already
// has (Education, Teaching, Research areas, …) come from the shared wording (#lib/site/copy.js).
import type { Text } from '#lib/site/topics.js';

export const say = {
	/** the one sentence under the title of the list; the school's name is kept whole */
	lead: {
		en: ['Members of betlab,', 'School of Architecture,', 'Chonnam National University.'],
		ko: ['전남대학교 건축학부', 'betlab의 구성원입니다.']
	},
	/** the way from a profile back to the list */
	back: { en: 'All members', ko: '구성원 전체' } satisfies Text,
	publications: { en: 'Publications', ko: '논문' } satisfies Text,
	writtenWith: { en: 'Written with', ko: '함께 쓴 구성원' } satisfies Text,
	nextMember: { en: 'Next member', ko: '다음 구성원' } satisfies Text
} as const;
