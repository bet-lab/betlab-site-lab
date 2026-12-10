// Wording of the People pages drawn as one building (the shared wording stays in #lib/site/copy.js).
import type { PersonGroup } from '#lib/site/people.js';
import type { Text } from '#lib/site/topics.js';

export const say = {
	lead: { en: 'Everyone at betlab, one room each.', ko: 'betlab의 사람들, 한 사람에 방 하나.' },
	/** what the drawing shows, for those who cannot see it */
	drawing: {
		en: 'A section through the lab drawn in dots: rooms of one size side by side under a sawtooth roof, each lit in the colours of its person’s research areas.',
		ko: '점으로 그린 연구실의 단면. 같은 크기의 방들이 톱날 지붕 아래 나란히 있고, 방마다 그 사람의 연구 분야 색으로 불이 켜져 있습니다.'
	},
	rooms: { en: 'Members', ko: '구성원' },
	all: { en: 'All members', ko: '구성원 모두' },
	building: { en: 'The other rooms', ko: '다른 방' },
	plan: { en: 'Rooms of the lab', ko: '연구실의 방' },
	group: {
		faculty: { en: 'Faculty', ko: '교수' },
		graduate: { en: 'Graduate student', ko: '대학원생' },
		undergraduate: { en: 'Undergraduate student', ko: '학부생' }
	} satisfies Record<PersonGroup, Text>,
	role: { en: 'Role', ko: '역할' },
	groupHead: { en: 'Group', ko: '구분' },
	interest: { en: 'Research interest', ko: '연구 관심' },
	areas: { en: 'Research areas', ko: '연구 분야' },
	contact: { en: 'Email', ko: '메일' },
	affiliation: { en: 'Affiliation', ko: '소속' },
	coauthors: { en: 'Written with', ko: '함께 쓴 구성원' },
	works: { en: 'Publications', ko: '논문' }
} as const;
