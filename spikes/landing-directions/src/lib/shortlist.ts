// Where each surviving study is headed. The owner asked to separate candidates for the landing
// page from material that suits the research page (a figure or technique that explains a topic).
// `by: 'owner'` marks a placement the owner stated; 'proposal' marks one still to be confirmed.
export type Role = 'landing' | 'research' | 'undecided';

export type ShortlistEntry = {
	slug: string;
	role: Role;
	by: 'owner' | 'proposal';
	note: string;
};

export const shortlist: ShortlistEntry[] = [
	{
		slug: 'b3-cinematic',
		role: 'landing',
		by: 'owner',
		note: '숏리스트. 더 프로페셔널한 느낌으로 다듬어야 함.'
	},
	{
		slug: 'l1-lens',
		role: 'research',
		by: 'owner',
		note: '엑서지 관점, 벽체 열교, 미지 파라미터 추론 같은 주제에서 쓸 수 있는 기법.'
	},
	{ slug: 'a3-instrument', role: 'undecided', by: 'proposal', note: '빛나는 선과 입체. 분류 대기.' },
	{ slug: 'c3-editorial', role: 'undecided', by: 'proposal', note: '선으로 그린 데이터. 분류 대기.' },
	{
		slug: 'f1-flow',
		role: 'undecided',
		by: 'proposal',
		note: '흐름선. Safari에서 선이 보이지 않던 문제를 고친 뒤 다시 볼 것.'
	},
	{
		slug: 's1-reality-v3',
		role: 'undecided',
		by: 'proposal',
		note: '점묘 계열, 사진으로 열고 짧게 전환. 분류 대기.'
	},
	{
		slug: 's1-reality-v4',
		role: 'undecided',
		by: 'proposal',
		note: '점묘 계열, 처음부터 고운 점묘. 분류 대기.'
	}
];

export const roleTitle: Record<Role, string> = {
	landing: '랜딩 페이지 후보',
	research: '연구소개 페이지 후보',
	undecided: '아직 분류하지 않음'
};
