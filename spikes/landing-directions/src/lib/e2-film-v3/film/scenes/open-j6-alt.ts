// What ?open=j6b, j6c, j6d show, for those who cannot see it: the bare photograph, everyone in their colour (the still),
// the film with its tour, the loop's first frame with the turns of those who sit there (no film moves), and one of them
// held (motion reduced). And j6d where the page's scroll goes from one person to the next (openJ6ToldAlt).
type Two = { en: string; ko: string };
const join = (...t: Two[]): Two => ({ en: t.map((v) => v.en).join(' '), ko: t.map((v) => v.ko).join(' ') });

const ROOM = {
	en: 'An open-plan office on a winter morning, seen from high in one corner: rows of white desks with monitors, people at work in shirts, knitwear and padded vests, a few walking the aisle. Low sun lies across the desks by the windows on the left; a long slot in the ceiling runs above the desks on the right.',
	ko: '겨울 아침의 개방형 사무실을 한쪽 구석 높은 곳에서 내려다본다. 흰 책상이 모니터와 함께 줄지어 있고, 셔츠나 니트, 패딩 조끼 차림의 사람들이 일하며, 몇 사람은 통로를 걷는다. 왼쪽 창가 책상에는 낮은 햇빛이 들고, 오른쪽 책상들 위 천장에는 긴 송풍구가 지난다.'
};
const COLOUR = {
	en: 'Each person takes the colour of their predicted mean vote, along their own outline and nowhere else: red by the windows, blue under the ceiling slot; those the room suits keep their own colours, a little brighter.',
	ko: '사람마다 예측 온열감(PMV)의 색을 제 몸의 윤곽 안에만 띤다. 창가 사람은 붉고, 천장 송풍구 아래 사람은 푸르며, 이 방이 맞는 사람은 제 색 그대로 조금 밝다.'
};
const COVER = {
	en: 'Those who pass in front cover those behind.',
	ko: '앞을 지나는 사람은 뒷사람을 가린다.'
};
/** Who is shown, and what tells of them. */
const SUN = {
	en: 'The sun on the floor and the desks keeps its light too.',
	ko: '바닥과 책상에 든 햇빛도 함께 밝게 남는다.'
};
const SLOT = {
	en: 'The slot in the ceiling and the fine threads of air that fall from it keep their light too.',
	ko: '천장의 송풍구와 거기서 내려오는 가는 바람결도 함께 밝게 남는다.'
};
const TOUR = {
	en: 'Then the room darkens but for one person at a time, of those the window shows, who keeps its light: someone at a sunny desk, someone under the ceiling’s cold air, one walking the aisle, a woman who gets up from her desk and walks, a man in a padded vest who is just right, and the one who feels warmest in the room, in a thick sweater at a sunny desk. What tells of them keeps its light too: the sun on the floor and the desks, the slot in the ceiling and the fine threads of air that fall from it.',
	ko: '이어 방이 어두워지고, 창에 보이는 사람 가운데 한 번에 한 사람만 제 밝기로 남는다. 햇볕이 드는 자리의 사람, 천장의 찬 바람을 맞는 사람, 통로를 걷는 사람, 책상에서 일어나 걷는 여자, 패딩 조끼를 입고 딱 좋은 남자, 그리고 햇볕 드는 자리에서 두꺼운 스웨터를 입어 이 방에서 가장 따뜻하게 느끼는 사람이다. 그 까닭도 함께 밝게 남는다. 바닥과 책상에 든 햇빛, 천장의 송풍구와 거기서 내려오는 가는 바람결이다.'
};
const TOLD = {
	en: 'As the page scrolls, the room darkens but for one person at a time, who keeps its light: someone at a sunny desk, a woman who gets up from her desk and walks, a man in a padded vest who is just right, and someone under the ceiling’s cold air. What tells of them keeps its light too: the sun on the floor and the desks, the slot in the ceiling and the fine threads of air that fall from it. At the end the whole room has its light back.',
	ko: '화면을 내리는 동안 방이 어두워지고 한 번에 한 사람만 제 밝기로 남는다. 햇볕이 드는 자리의 사람, 책상에서 일어나 걷는 여자, 패딩 조끼를 입고 딱 좋은 남자, 그리고 천장의 찬 바람을 맞는 사람이다. 그 까닭도 함께 밝게 남는다. 바닥과 책상에 든 햇빛, 천장의 송풍구와 거기서 내려오는 가는 바람결이다. 끝에는 방 전체가 다시 밝아진다.'
};
const SEATED = {
	en: 'The picture stands still. The room darkens but for one person at a time, of those at their desks the window shows, who keeps its light: someone in the sun, someone under the ceiling’s cold air, a man in a padded vest who is just right, and the one who feels warmest in the room, in a thick sweater in the sun. What tells of them keeps its light too: the sun on the floor and the desks, the slot in the ceiling and the fine threads of air that fall from it.',
	ko: '사진은 멈춰 있다. 방이 어두워지고, 창에 보이는 자리에 앉은 사람 가운데 한 번에 한 사람만 제 밝기로 남는다. 햇볕을 받는 사람, 천장의 찬 바람을 맞는 사람, 패딩 조끼를 입고 딱 좋은 남자, 그리고 햇볕 드는 자리에서 두꺼운 스웨터를 입어 이 방에서 가장 따뜻하게 느끼는 사람이다. 그 까닭도 함께 밝게 남는다. 바닥과 책상에 든 햇빛, 천장의 송풍구와 거기서 내려오는 가는 바람결이다.'
};
const ONE: Record<string, Two> = {
	sun: join({ en: 'The room is dark but for one person, who keeps its light: someone at a sunny desk, warm in the sun.', ko: '방은 어둡고 한 사람만 제 밝기로 남아 있다. 햇볕이 드는 자리에 앉아 따뜻하게 느끼는 사람이다.' }, SUN),
	most: join({ en: 'The room is dark but for one person, who keeps its light: the one who feels warmest here, in a thick sweater at a sunny desk.', ko: '방은 어둡고 한 사람만 제 밝기로 남아 있다. 햇볕 드는 자리에서 두꺼운 스웨터를 입어 이 방에서 가장 따뜻하게 느끼는 사람이다.' }, SUN),
	slot: join({ en: 'The room is dark but for one person, who keeps its light: someone under the ceiling’s cold air, cool in it.', ko: '방은 어둡고 한 사람만 제 밝기로 남아 있다. 천장의 찬 바람을 맞아 서늘하게 느끼는 사람이다.' }, SLOT),
	calm: { en: 'The room is dark but for one person, who keeps its light: a man in a padded vest who is just right.', ko: '방은 어둡고 한 사람만 제 밝기로 남아 있다. 패딩 조끼를 입고 딱 좋게 느끼는 남자다.' }
};
const WORDS = {
	j6b: {
		en: 'Where the window has room for it, a small card of faint glass, joined to the one shown by a fine line, asks why they feel as they do and answers in a line or two, with their predicted mean vote.',
		ko: '창에 자리가 있으면, 가는 선으로 그 사람과 이어진 옅은 유리 카드가 왜 그렇게 느끼는지 묻고 한두 줄로 답하며 그 사람의 PMV를 함께 적는다.'
	},
	j6c: {
		en: 'Where the window has room for it, one line of words, joined to the one shown by a fine line, says what makes them warm or cool.',
		ko: '창에 자리가 있으면, 가는 선으로 그 사람과 이어진 한 줄의 글이 무엇 때문에 따뜻하거나 서늘한지 말한다.'
	},
	j6d: {
		en: 'Where the window has room for it, a few words on the picture itself ask why they feel as they do and answer in a line or two. They stand on a thin scale from cold to hot, and from the person’s own mark on it a fine line runs to them.',
		ko: '창에 자리가 있으면, 사진 위에 바로 놓인 짧은 글이 왜 그렇게 느끼는지 묻고 한두 줄로 답한다. 글은 추움에서 더움까지의 가는 눈금 위에 서고, 눈금에 찍힌 그 사람의 점에서 가는 선이 그 사람에게 이어진다.'
	}
};
const PANEL = {
	en: 'A small panel says how many in the office are comfortable now, with everyone a dot on a scale from cold to hot.',
	ko: '작은 패널에는 지금 사무실에서 몇 명이 쾌적한지와, 추움에서 더움까지의 척도 위에 사람마다 점 하나로 놓인 모습이 나온다.'
};
type Look = keyof typeof WORDS;

export const openJ6BAlt = join(ROOM, COLOUR, COVER, TOUR, WORDS.j6b, PANEL);
export const openJ6CAlt = join(ROOM, COLOUR, COVER, TOUR, WORDS.j6c, PANEL);
export const openJ6DAlt = join(ROOM, COLOUR, COVER, TOUR, WORDS.j6d, PANEL);
/** j6d told by the page's scroll. */
export const openJ6ToldAlt = join(ROOM, COLOUR, COVER, TOLD, WORDS.j6d, PANEL);
/** The still: everyone in their colour. */
export const openJ6BStillAlt = join(ROOM, COLOUR);
export const openJ6CStillAlt = openJ6BStillAlt;
export const openJ6DStillAlt = openJ6BStillAlt;
/** The photograph, before the canvas draws. */
export const openJ6PhotoAlt: Two = ROOM;
/** The loop's first frame, where no film moves. */
export const openJ6SeatedAlt: Record<Look, Two> = {
	j6b: join(ROOM, COLOUR, SEATED, WORDS.j6b, PANEL),
	j6c: join(ROOM, COLOUR, SEATED, WORDS.j6c, PANEL),
	j6d: join(ROOM, COLOUR, SEATED, WORDS.j6d, PANEL)
};
/** The one frame held with motion reduced: who is shown in it (`how`), if someone is. */
export const openJ6HeldAlt = (look: Look, how: string | null): Two => (how && Object.hasOwn(ONE, how) ? join(ROOM, COLOUR, ONE[how], WORDS[look], PANEL) : join(ROOM, COLOUR, PANEL));
