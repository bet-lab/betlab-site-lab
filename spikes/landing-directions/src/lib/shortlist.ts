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
	// Round 7. Only the placement is the owner's; what each revision should polish is the
	// coordinator's proposal and is kept in DIRECTIONS.md, not in these notes (a note of an
	// `owner` entry is shown as the owner's verdict).
	{
		slug: 'm1-material',
		role: 'landing',
		by: 'owner',
		note: '7차. 선택 창에서 랜딩 후보로 고름.'
	},
	{
		slug: 'o1-objects',
		role: 'landing',
		by: 'owner',
		note: '7차. 선택 창에서 랜딩 후보로 고름.'
	},
	{
		slug: 'h1-haze',
		role: 'landing',
		by: 'owner',
		note: '7차. 선택 창에서 랜딩 후보로 고름.'
	},
	{
		slug: 'p1-print',
		role: 'landing',
		by: 'proposal',
		note: '7차. 사용자는 "랜딩 후보로"와 "부품으로"를 함께 골랐다. 랜딩 후보 쪽에 둔 것은 조정자의 읽기이고 확인이 필요하다.'
	},
	{
		slug: 'w1-weave',
		role: 'landing',
		by: 'proposal',
		note: '7차. 사용자는 "랜딩 후보로"와 "부품으로"를 함께 골랐다. 랜딩 후보 쪽에 둔 것은 조정자의 읽기이고 확인이 필요하다.'
	},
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
	{
		slug: 'a3-instrument',
		role: 'landing',
		by: 'owner',
		note: '빛나는 선과 입체. 주제별 장면은 떼어 연구소개로 보낼 수 있음.'
	},
	{
		slug: 'f1-flow',
		role: 'landing',
		by: 'owner',
		note: '흐름선. Safari에서 선이 보이지 않던 문제를 고침.'
	},
	{
		slug: 's1-reality-v3',
		role: 'landing',
		by: 'owner',
		note: '점묘 계열, 사진으로 열고 짧게 전환. 주제 그림은 랜딩에서 뺌.'
	},
	{
		slug: 's1-reality-v4',
		role: 'landing',
		by: 'owner',
		note: '점묘 계열, 처음부터 고운 점묘. 주제 그림은 랜딩에서 뺌.'
	},
	{
		slug: 'c3-editorial',
		role: 'research',
		by: 'owner',
		note: '선으로 그린 데이터. 랜딩 후보로 고르지 않음 — 예측 부채꼴·전이 네트워크·엑서지 띠는 주제 설명 그림으로.'
	}
];

export const roleTitle: Record<Role, string> = {
	landing: '랜딩 페이지 후보',
	research: '연구소개 페이지 후보',
	undecided: '아직 분류하지 않음'
};
