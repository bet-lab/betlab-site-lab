// What the office (office.ts) shows, for those who cannot see it: the bare photograph, everyone in their colour (the still),
// the film with its tour, the same where the page's scroll goes from one person to the next, the loop's first frame with the
// turns of those who sit there (no film moves), and one of them held (motion reduced).
type Two = { en: string; ko: string };
const join = (...t: Two[]): Two => ({ en: t.map((v) => v.en).join(' '), ko: t.map((v) => v.ko).join(' ') });

const ROOM = {
	en: 'An open-plan office on a winter morning, seen from high in one corner: rows of white desks with monitors, people at work in shirts, knitwear and padded vests, a few walking the aisle. Low sun lies across the desks by the windows on the left; a long slot in the ceiling runs above the desks on the right.',
	ko: '겨울 아침의 개방형 사무실을 한쪽 구석 높은 곳에서 내려다본다. 모니터가 놓인 흰 책상이 줄지어 있고, 셔츠나 니트, 패딩 조끼 차림의 사람들이 일하며, 몇 사람은 통로를 걷는다. 왼쪽 창가 책상에는 햇빛이 낮게 비쳐 들고, 오른쪽 책상 위 천장에는 송풍구가 길게 이어져 있다.'
};
const COLOUR = {
	en: 'Each person takes the colour of their predicted mean vote, along their own outline and nowhere else: red by the windows, blue under the ceiling slot; those the room suits keep their own colours, a little brighter.',
	ko: '사람마다 예상 평균 온열감(PMV)의 색을 제 몸의 윤곽 안에만 띤다. 창가 사람은 붉고, 천장 송풍구 아래 사람은 푸르며, 이 방 온도가 알맞은 사람은 제 색 그대로 조금 밝다.'
};
const COVER = {
	en: 'Those who pass in front cover those behind.',
	ko: '앞을 지나는 사람은 뒷사람을 가린다.'
};
/** What tells of the one shown. */
const SUN = {
	en: 'The sun on the floor and the desks keeps its light too.',
	ko: '바닥과 책상에 든 햇빛도 함께 밝게 남는다.'
};
const SLOT = {
	en: 'The slot in the ceiling and the fine threads of air that fall from it keep their light too.',
	ko: '천장의 송풍구와 거기서 내려오는 가는 바람결도 함께 밝게 남는다.'
};
const BOTH = {
	en: 'What tells of them keeps its light too: the sun on the floor and the desks, the slot in the ceiling and the fine threads of air that fall from it.',
	ko: '그 까닭도 함께 밝게 남는다. 바닥과 책상에 든 햇빛, 천장의 송풍구와 거기서 내려오는 가는 바람결이다.'
};
const TOUR = join(
	{
		en: 'Then the room darkens but for one person at a time, of those the window shows, who keeps its light: someone at a sunny desk, someone under the ceiling’s cold air, one walking the aisle, a woman who gets up from her desk and walks, a man in a padded vest who is just right, and the one who feels warmest in the room, in a thick sweater at a sunny desk.',
		ko: '이어 방이 어두워지고, 화면에 보이는 사람 가운데 한 번에 한 사람만 제 밝기로 남는다. 햇볕이 드는 자리의 사람, 천장의 찬 바람을 맞는 사람, 통로를 걷는 사람, 책상에서 일어나 걷는 여자, 패딩 조끼를 입어 온도가 딱 알맞은 남자, 그리고 햇볕 드는 자리에서 두꺼운 스웨터까지 입어 이 방에서 가장 따뜻하게 느끼는 사람이다.'
	},
	BOTH
);
/** Who is second where the page's scroll tells it: she who gets up (at her desk, where no film moves), or someone who walks,
 *  where the window has no room for her words. */
const SECOND = {
	rise: { en: 'a woman who gets up from her desk and walks', ko: '책상에서 일어나 걷는 여자' },
	walk: { en: 'someone walking the aisle', ko: '통로를 걷는 사람' },
	desk: { en: 'a woman at her desk, of whom it says what walking would change', ko: '걸으면 무엇이 달라지는지 설명이 붙은, 책상 앞의 여자' }
};
const told = (second: Two) =>
	join(
		{
			en: `As the page scrolls, the room darkens but for one person at a time, who keeps its light: someone at a sunny desk, ${second.en}, a man in a padded vest who is just right, and someone under the ceiling’s cold air.`,
			ko: `화면을 내리는 동안 방이 어두워지고 한 번에 한 사람만 제 밝기로 남는다. 햇볕이 드는 자리의 사람, ${second.ko}, 패딩 조끼를 입어 온도가 딱 알맞은 남자, 그리고 천장의 찬 바람을 맞는 사람이다.`
		},
		BOTH,
		{ en: 'At the end the whole room has its light back.', ko: '끝에는 방 전체가 다시 밝아진다.' }
	);
const SEATED = join(
	{
		en: 'The picture stands still. The room darkens but for one person at a time, of those at their desks the window shows, who keeps its light: someone in the sun, someone under the ceiling’s cold air, a man in a padded vest who is just right, and the one who feels warmest in the room, in a thick sweater in the sun.',
		ko: '사진은 멈춰 있다. 방이 어두워지고, 화면에서 자리에 앉아 있는 사람 가운데 한 번에 한 사람만 제 밝기로 남는다. 햇볕을 받는 사람, 천장의 찬 바람을 맞는 사람, 패딩 조끼를 입어 온도가 딱 알맞은 남자, 그리고 햇볕 드는 자리에서 두꺼운 스웨터까지 입어 이 방에서 가장 따뜻하게 느끼는 사람이다.'
	},
	BOTH
);
const ONE: Record<string, Two> = {
	sun: join({ en: 'The room is dark but for one person, who keeps its light: someone at a sunny desk, warm in the sun.', ko: '방은 어둡고 한 사람만 제 밝기로 남아 있다. 햇볕이 드는 자리에 앉아 따뜻하게 느끼는 사람이다.' }, SUN),
	most: join({ en: 'The room is dark but for one person, who keeps its light: the one who feels warmest here, in a thick sweater at a sunny desk.', ko: '방은 어둡고 한 사람만 제 밝기로 남아 있다. 햇볕 드는 자리에서 두꺼운 스웨터까지 입어 이 방에서 가장 따뜻하게 느끼는 사람이다.' }, SUN),
	slot: join({ en: 'The room is dark but for one person, who keeps its light: someone under the ceiling’s cold air, cool in it.', ko: '방은 어둡고 한 사람만 제 밝기로 남아 있다. 천장의 찬 바람을 맞아 서늘하게 느끼는 사람이다.' }, SLOT),
	calm: { en: 'The room is dark but for one person, who keeps its light: a man in a padded vest who is just right.', ko: '방은 어둡고 한 사람만 제 밝기로 남아 있다. 패딩 조끼를 입어 딱 알맞게 느끼는 남자다.' }
};
const WORDS = {
	en: 'Where the window has room for it, a few words on the picture itself ask why they feel as they do and answer in a line or two. They stand on a thin scale from cold to hot, and from the person’s own mark on it a fine line runs to them.',
	ko: '화면에 여유가 있으면, 사진 위에 바로 놓인 짧은 글이 왜 그렇게 느끼는지 묻고 한두 줄로 답한다. 글은 추움에서 더움까지의 가는 눈금 위에 놓이고, 눈금에 찍힌 그 사람의 점에서 가는 선이 그 사람에게 이어진다.'
};
const PANEL = {
	en: 'A small panel says how many in the office are comfortable now, with everyone a dot on a scale from cold to hot.',
	ko: '작은 패널에는 지금 사무실에서 몇 명이 쾌적한지와, 추움에서 더움까지의 눈금 위에 사람마다 점 하나로 놓인 모습이 나온다.'
};

/** The film, its tour going by itself. */
export const officeAlt = join(ROOM, COLOUR, COVER, TOUR, WORDS, PANEL);
/** The page's scroll goes from one person to the next: `second` is the turn that comes second at this window; `frozen`, no
 *  film moves. */
export const officeToldAlt = (second: 'rise' | 'walk', frozen: boolean): Two => join(ROOM, COLOUR, COVER, told(SECOND[frozen && second === 'rise' ? 'desk' : second]), WORDS, PANEL);
/** The still: everyone in their colour. (Printed beside the picture too, on the page of all the areas: as short as theirs.) */
export const officeStillAlt: Two = {
	en: 'An open-plan office on a winter morning. Each person takes the colour of how warm or cool the room is for them: red in the sun by the windows, blue under the ceiling vent.',
	ko: '겨울 아침의 개방형 사무실이다. 사람마다 덥거나 춥게 느끼는 만큼 색을 띤다. 햇볕 드는 창가는 붉고, 천장 송풍구 아래는 푸르다.'
};
/** The photograph, before the canvas draws. */
export const officePhotoAlt: Two = ROOM;
/** The loop's first frame, where no film moves. */
export const officeSeatedAlt = join(ROOM, COLOUR, SEATED, WORDS, PANEL);
/** The one frame held with motion reduced: who is shown in it (`how`), if someone is. */
export const officeHeldAlt = (how: string | null): Two => (how && Object.hasOwn(ONE, how) ? join(ROOM, COLOUR, ONE[how], WORDS, PANEL) : join(ROOM, COLOUR, PANEL));
