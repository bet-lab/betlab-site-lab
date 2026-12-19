// ?open=j4 with ?open=j3b's diverging scale (`?open=j4b`): the same office, the same people pointed at in
// turn and the same notes (open-j4.ts, makeJ4), but the scale runs from blue through white to red, those
// within the comfort range carry white, and the note's and the panel's numbers stand in columns
// (open-j3b.ts). Besides: a person the page's panel or headline would hide is not pointed at, the ring and
// the note are kept inside what the picture's slight zoom as the page scrolls leaves seen, and while the
// canvas's context is lost the panel names no one.
//
// Files (own/open-j4b…, MEDIA.md): j3's photograph and plates; the film and its textures are j3b's (baked
// again so that a person's light lies on their own body and carries their own PMV there); its stills are
// this light's.
import { makeJ4 } from './open-j4.js';

export const openJ4B = makeJ4(true, 'own/open-j4b');

/** What the frame shows, for those who cannot see it. */
export const openJ4BAlt = {
	en: 'An open-plan office on a winter morning, seen from high in one corner: rows of white desks with monitors, people at work in shirts, knitwear and padded vests, a few walking the aisle. Low sun lies across the desks by the windows on the left; a long slot in the ceiling runs above the desks on the right. Each person carries a light on and round them in the colour of their predicted mean vote: white for those within the comfort range, red on the warm side and blue on the cool. Where the frame has room, people are circled one at a time and everyone else’s light dims, with a note beside the one circled: their PMV and where it falls on the seven-point scale from −3 cold to +3 hot, coloured from blue through white to red, the PMV of a usual seat in this room, and their six inputs (air temperature, mean radiant temperature, air speed, humidity, activity and clothing) each with its share, so that the usual seat and the six shares add up to their PMV, those that set them apart brighter. Up to five are circled, as many as the frame shows whole: one whose radiant temperature the sun by the window raises, one the slot’s air cools, one whose activity walking raises, one whose clothing a padded vest raises, and one within the range. A panel gives the PMV of the person circled, while someone is, and the share of the office within the comfort range, from −0.5 to +0.5; where the screen has room it also shows the scale in the same colours with the edges of the range marked, everyone in the office as faint dots on it and the person circled marked above them.',
	ko: '겨울 아침의 개방형 사무실을 한쪽 구석 높은 곳에서 내려다본다. 흰 책상이 모니터와 함께 줄지어 있고, 셔츠나 니트, 패딩 조끼 차림의 사람들이 일하며, 몇 사람은 통로를 걷는다. 왼쪽 창가 책상에는 낮은 햇빛이 들고, 오른쪽 책상들 위 천장에는 긴 취출구가 지난다. 사람마다 예측 온열감(PMV)의 색으로 몸과 둘레에 빛을 띤다. 쾌적 범위 안의 사람은 흰빛을 띠고, 따뜻한 쪽은 붉은색, 서늘한 쪽은 푸른색이다. 화면에 자리가 있으면 한 사람씩 차례로 동그라미가 둘러지고 다른 사람들의 빛은 옅어지며, 곁에 주석이 선다. 주석에는 그 사람의 PMV와 −3 춥다에서 +3 덥다까지의 7점 척도 위 자리가 나온다. 척도는 파랑에서 흰색을 지나 빨강으로 칠해진다. 이어서 이 방의 보통 자리의 PMV, 그리고 여섯 입력(기온, 평균 복사 온도, 풍속, 습도, 대사량, 착의량)이 저마다의 몫과 함께 나온다. 보통 자리의 PMV와 여섯 몫을 더하면 그 사람의 PMV가 되고, 그 사람을 남과 다르게 만드는 입력은 밝게 쓰인다. 동그라미는 화면에 온전히 보이는 사람에게만, 많게는 다섯 사람에게 차례로 둘러진다. 창가 햇빛으로 복사 온도가 오른 사람, 취출구 바람에 식는 사람, 걸어서 대사량이 높은 사람, 패딩 조끼로 착의량이 높은 사람, 그리고 쾌적 범위 안의 사람이다. 패널에는 동그라미 친 사람이 있는 동안 그 사람의 PMV와, 사무실 전체에서 −0.5에서 +0.5까지의 쾌적 범위 안에 있는 사람의 비율이 나온다. 화면에 자리가 있으면 같은 색의 척도에 쾌적 범위의 양 끝이 표시되고, 사무실 사람 모두가 옅은 점으로 놓이며, 그 위에 동그라미 친 사람의 자리가 표시된다.'
};

/** What the frame's still shows (the light, without the ring and note the canvas draws), for those who cannot see it. */
export const openJ4BStillAlt = {
	en: 'An open-plan office on a winter morning, seen from high in one corner: rows of white desks with monitors, people at work in shirts, knitwear and padded vests, a few walking the aisle. Low sun lies across the desks by the windows on the left; a long slot in the ceiling runs above the desks on the right. Each person carries a light on and round them in the colour of their predicted mean vote: white for those within the comfort range, red on the warm side and blue on the cool. A panel gives the share of the office within the comfort range, from −0.5 to +0.5; where the screen has room it also shows the seven-point scale of thermal sensation from −3 cold to +3 hot, coloured from blue through white to red with the edges of the range marked, and everyone in the office as faint dots on it.',
	ko: '겨울 아침의 개방형 사무실을 한쪽 구석 높은 곳에서 내려다본다. 흰 책상이 모니터와 함께 줄지어 있고, 셔츠나 니트, 패딩 조끼 차림의 사람들이 일하며, 몇 사람은 통로를 걷는다. 왼쪽 창가 책상에는 낮은 햇빛이 들고, 오른쪽 책상들 위 천장에는 긴 취출구가 지난다. 사람마다 예측 온열감(PMV)의 색으로 몸과 둘레에 빛을 띤다. 쾌적 범위 안의 사람은 흰빛을 띠고, 따뜻한 쪽은 붉은색, 서늘한 쪽은 푸른색이다. 패널에는 사무실 전체에서 −0.5에서 +0.5까지의 쾌적 범위 안에 있는 사람의 비율이 나온다. 화면에 자리가 있으면 −3 춥다에서 +3 덥다까지의 7점 온열감 척도가 파랑에서 흰색을 지나 빨강으로 칠해지고, 쾌적 범위의 양 끝이 표시되며, 사무실 사람 모두가 옅은 점으로 놓인다.'
};
