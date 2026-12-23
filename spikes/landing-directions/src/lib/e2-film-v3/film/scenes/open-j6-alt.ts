// What ?open=j6b, j6c show, for those who cannot see it.
const ROOM = {
	en: 'An open-plan office on a winter morning, seen from high in one corner: rows of white desks with monitors, people at work in shirts, knitwear and padded vests, a few walking the aisle. Low sun lies across the desks by the windows on the left; a long slot in the ceiling runs above the desks on the right. ',
	ko: '겨울 아침의 개방형 사무실을 한쪽 구석 높은 곳에서 내려다본다. 흰 책상이 모니터와 함께 줄지어 있고, 셔츠나 니트, 패딩 조끼 차림의 사람들이 일하며, 몇 사람은 통로를 걷는다. 왼쪽 창가 책상에는 낮은 햇빛이 들고, 오른쪽 책상들 위 천장에는 긴 취출구가 지난다. '
};
const COLOUR = {
	en: 'Each person takes the colour of their predicted mean vote, along their own outline and nowhere else: red by the windows, blue under the ceiling slot, white where the room suits them; those who pass in front cover those behind. ',
	ko: '사람마다 예측 온열감(PMV)의 색을 제 몸의 윤곽 안에만 띤다. 창가 사람은 붉고, 천장 취출구 아래 사람은 푸르며, 이 방이 맞는 사람은 희다. 앞을 지나는 사람은 뒷사람을 가린다. '
};
const TOUR = {
	en: 'Then the room darkens but for one person at a time, who keeps its light: someone at a sunny desk, someone under the ceiling’s cold air, one walking the aisle, a woman who gets up from her desk and walks, a man in a padded vest who is just right, and the one who feels warmest in the room, in a thick sweater at a sunny desk. What tells of them keeps its light too: the sun on the floor and the desks, the slot in the ceiling and the fine threads of air that fall from it. ',
	ko: '이어 방이 어두워지고 한 번에 한 사람만 제 밝기로 남는다. 햇볕이 드는 자리의 사람, 천장의 찬 바람을 맞는 사람, 통로를 걷는 사람, 책상에서 일어나 걷는 여자, 패딩 조끼를 입고 딱 좋은 남자, 그리고 햇볕 드는 자리에서 두꺼운 스웨터를 입어 이 방에서 가장 따뜻하게 느끼는 사람이다. 그 까닭도 함께 밝게 남는다. 바닥과 책상에 든 햇빛, 천장의 취출구와 거기서 내려오는 가는 바람결이다. '
};
const WORDS = {
	j6b: {
		en: 'A small card of faint glass, joined to each by a fine line, asks why they feel as they do and answers in a line or two, over a scale from cold to hot with their place on it.',
		ko: '가는 선으로 그 사람과 이어진 옅은 유리 카드가 왜 그렇게 느끼는지 묻고 한두 줄로 답한다. 그 아래 춥다에서 덥다까지의 척도에 그 사람의 자리가 찍힌다.'
	},
	j6c: {
		en: 'One line of words, joined to each by a fine line, says what makes them warm or cool.',
		ko: '가는 선으로 그 사람과 이어진 한 줄의 글이 무엇 때문에 따뜻하거나 서늘한지 말한다.'
	}
};
const PANEL = {
	en: ' A small panel says how many in the office are comfortable now, with everyone a dot on the same scale.',
	ko: ' 작은 패널에는 지금 사무실에서 몇 명이 쾌적한지와, 사람마다 점 하나로 같은 척도 위에 놓인 모습이 나온다.'
};
const alt = (look: 'j6b' | 'j6c') => ({
	en: ROOM.en + COLOUR.en + TOUR.en + WORDS[look].en + PANEL.en,
	ko: ROOM.ko + COLOUR.ko + TOUR.ko + WORDS[look].ko + PANEL.ko
});
/** The still (everyone in their colour), and the frame held with motion reduced, which shows one of them and says why
 *  in the panel's own words (ReadoutJ6.svelte): not the tour. */
const still = { en: (ROOM.en + COLOUR.en).trim(), ko: (ROOM.ko + COLOUR.ko).trim() };

export const openJ6BAlt = alt('j6b');
export const openJ6CAlt = alt('j6c');
export const openJ6BStillAlt = still;
export const openJ6CStillAlt = still;
