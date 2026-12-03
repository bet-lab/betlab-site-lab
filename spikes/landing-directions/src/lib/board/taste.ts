// What the assistant currently believes about the owner's taste, as statements the owner can
// confirm, reject or rewrite on the board. `basis: 'said'` paraphrases something the owner said;
// 'guess' is an inference that has not been confirmed.
export type TasteStatement = { id: string; text: string; basis: 'said' | 'guess'; from?: string };

export const tasteStatements: TasteStatement[] = [
	{
		id: 't01',
		text: '굵고 큰 글자는 싫다. 글자는 절제된 굵기와 크기로, 위계는 여백과 색으로.',
		basis: 'said',
		from: 'K5 "폰트가 너무 플래시함"'
	},
	{ id: 't02', text: '짙은 초록 청사진·선 도해 스타일은 싫다.', basis: 'said', from: 'K4 "이런 스타일 싫음"' },
	{
		id: 't03',
		text: '공간 규모(방→도시)나 시간(하루·계절)을 이야기의 축으로 삼는 것은 맞지 않는다.',
		basis: 'said',
		from: 'K2, 2차 뒤'
	},
	{
		id: 't04',
		text: '실제 사진이 또렷하게 살아 있는 화면이 좋다.',
		basis: 'guess',
		from: '실사 점묘, B3, "원래 사진이 좀더 드러나는"'
	},
	{
		id: 't05',
		text: '점이나 선이 3차원 깊이와 두께를 갖고 흐르는 장면이 가장 멋지다.',
		basis: 'said',
		from: 'D2 "가장 멋지긴 함"'
	},
	{
		id: 't06',
		text: '사진에서 점으로 바뀔 때는 사진에서 시작하고, 전환은 짧아야 하며, 점은 고와야 한다.',
		basis: 'said',
		from: 'S1·S2 v2 뒤'
	},
	{
		id: 't07',
		text: '점으로 만든 흐릿한 도해에 가는 윤곽선을 얹은 그림은 촌스럽다. 그림은 또렷한 선과 면으로.',
		basis: 'said',
		from: 'S1의 ML·엑서지 그림'
	},
	{
		id: 't08',
		text: '한 가지 방식(점이 흩어졌다 모임)만 되풀이하면 지겹다. 여러 동적 장치를 보고 싶다.',
		basis: 'said',
		from: '"점에만 집착하지 말고"'
	},
	{
		id: 't09',
		text: '품질의 기준은 1차 시안의 임팩트와 매끄러움이다.',
		basis: 'said',
		from: '"1차가 가장 임팩트있고 매끄러웠던"'
	},
	{
		id: 't10',
		text: '랜딩은 내용 설명보다 디자인 완성도와 임팩트가 먼저다. 주제 설명은 연구 상세로 보낸다.',
		basis: 'said',
		from: '5차 뒤'
	},
	{
		id: 't11',
		text: '디테일과 마감이 모자란 시안은 판단하기 어렵다. 끝까지 다듬은 것만 보고 싶다.',
		basis: 'said',
		from: 'K1'
	},
	{
		id: 't12',
		text: '도입과 전환이 늘어지는 것은 싫다(진입할 때의 검은 화면, 긴 전환 구간).',
		basis: 'said',
		from: 'S1 v2, 검은 화면'
	},
	{
		id: 't13',
		text: '프로페셔널해 보이는 쪽이 좋다. 실제 영상 위에 정밀한 계측 주석이 붙는 식.',
		basis: 'guess',
		from: 'B3 숏리스트'
	},
	{
		id: 't14',
		text: '어두운 바탕 위의 빛나는 선은 랜딩에 어울리고, 밝은 종이 위의 절제된 선 그림은 설명용에 어울린다.',
		basis: 'guess',
		from: 'A3 랜딩, C3 미선택'
	},
	{
		id: 't15',
		text: '커서로 직접 만지며 읽는 장치(렌즈)는 랜딩보다 주제 설명에서 쓸모가 있다.',
		basis: 'guess',
		from: 'L1 "…에서 쓸 수 있는 테크닉"'
	},
	{
		id: 't16',
		text: '색은 사진에서 온 따뜻한 불빛과 남청 그늘, 여기에 호박색 강조 하나 정도가 좋다.',
		basis: 'guess'
	}
];
