// Wording of this People study (names written in dots), in both languages. Names, roles and
// interests stay as the lab's record has them (#lib/site/people.js); only the headings are here.
import type { PersonGroup } from '#lib/site/people.js';
import type { Text } from '#lib/site/topics.js';

export const say = {
	/** the way back to the list, apart from the head line's People */
	all: { en: 'All people', ko: '구성원 전체' },
	members: { en: 'Members', ko: '구성원' },
	others: { en: 'Other members', ko: '다른 구성원' },
	areas: { en: 'Research areas', ko: '연구 분야' },
	interest: { en: 'Research interest', ko: '관심 연구' },
	with: { en: 'Written with', ko: '함께 쓴 구성원' },
	publications: { en: 'Publications', ko: '논문' },
	group: {
		faculty: { en: 'Group leader', ko: '지도교수' },
		graduate: { en: 'Graduate student', ko: '대학원생' },
		undergraduate: { en: 'Undergraduate student', ko: '학부생' }
	} satisfies Record<PersonGroup, Text>
} as const;
