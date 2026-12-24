// What the page says of the choosing, and what its pictures show, for one who does not see them. The terms of a call (its
// dates, papers and numbers) are in the call, not here. A line of short words is written as the phrases it may be broken
// between (../Phrases.svelte).

export const OPEN = {
	title: { d: ['모집 안내'], p: ['모집 안내'] },
	/** two sentences, each on a line of its own */
	lead: [['이 자리에', '함께 설 사람을 찾습니다.'], ['과정생은 회차마다', '모집 공지로 뽑습니다.']]
};

/** The stage: the free place with someone drawn in it, and everybody there. */
export const ALT = {
	drawn: '오래된 아파트 앞마당에 네 사람이 뒷모습으로 서서 건물을 올려다본다. 가운데 빈자리에, 배낭을 메고 도면 통을 든 한 사람이 연필로 그려진다.',
	there: '오래된 5층 아파트 앞마당에 다섯 사람이 나란히 서서 건물을 올려다본다. 연필로 그렸던 사람이 가운데 서 있다.'
};

export const WHO = {
	name: '지원 자격',
	who: ['건축학부의 두 전공,', '건축공학전공과', '건축 · 도시설계전공의 재학생이', '지원할 수 있습니다.'],
	more: ['학년과 이수 학점, 평점 기준은', '회차마다 모집 요강에 적습니다.']
};

export const STEPS = {
	name: '선발 절차',
	of: [
		{
			name: '모집 공지와 설명회',
			line: ['학부 홈페이지와', '이곳 공지에 요강을 올리고,', '설명회를 엽니다.'],
			alt: '네 사람 사이의 빈자리에 사람이 설 자리와 키만 옅은 연필로 표시되어 있다.'
		},
		{
			name: '서류',
			line: ['학업계획서와 지원동기서로', '그린리모델링에 대한 이해와', '학업 역량을 봅니다.'],
			alt: '표시 위에 한 사람의 윤곽이 연필로 그어져 있다.'
		},
		{
			name: '면접',
			line: ['진로 계획과 참여 의지,', '두 전공을 잇는 역량을', '발표로 듣습니다.'],
			alt: '윤곽 안에 옷의 솔기와 주름, 머리카락과 그늘까지 그려져 있다.'
		},
		{
			name: '최종 선발',
			line: ['서류와 면접을', '함께 보고 뽑습니다.', '결과는 지원할 때', '남긴 연락처로 알립니다.'],
			alt: '그 자리에 실제로 한 사람이 서서, 옆 사람들과 함께 건물을 올려다본다.'
		}
	]
};

export const CALLS = { name: '모집 공지', all: '모집 공지 전체 보기', faq: '자주 묻는 질문' };
