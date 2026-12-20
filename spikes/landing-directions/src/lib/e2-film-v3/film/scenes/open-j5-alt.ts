// What ?open=j5a–d show, for those who cannot see it: ?open=j4d's words, with each one's note and panel.
import type { J5 } from './open-j4.js';

const HEAD = {
	en: 'An open-plan office on a winter morning, seen from high in one corner: rows of white desks with monitors, people at work in shirts, knitwear and padded vests, a few walking the aisle. Low sun lies across the desks by the windows on the left; a long slot in the ceiling runs above the desks on the right. Each person carries a light on and round them in the colour of their predicted mean vote: white for those within the comfort range, red on the warm side and blue on the cool. Where the frame has room, people are outlined one at a time by a thin white line round their body and everyone else’s light dims, ',
	ko: '겨울 아침의 개방형 사무실을 한쪽 구석 높은 곳에서 내려다본다. 흰 책상이 모니터와 함께 줄지어 있고, 셔츠나 니트, 패딩 조끼 차림의 사람들이 일하며, 몇 사람은 통로를 걷는다. 왼쪽 창가 책상에는 낮은 햇빛이 들고, 오른쪽 책상들 위 천장에는 긴 취출구가 지난다. 사람마다 예측 온열감(PMV)의 색으로 몸과 둘레에 빛을 띤다. 쾌적 범위 안의 사람은 흰빛을 띠고, 따뜻한 쪽은 붉은색, 서늘한 쪽은 푸른색이다. 화면에 자리가 있으면 한 사람씩 차례로 몸의 윤곽을 따라 가는 흰 선이 둘러지고 다른 사람들의 빛은 옅어지며, '
};
const FIVE = {
	en: 'Up to five are marked, as many as the frame shows whole: one whose radiant temperature the sun by the window raises, one the slot’s air cools, one whose activity walking raises, one whose clothing a padded vest raises, and one within the range. ',
	ko: '표시는 화면에 온전히 보이는 사람에게만, 많게는 다섯 사람에게 차례로 붙는다. 창가 햇빛으로 복사 온도가 오른 사람, 취출구 바람에 식는 사람, 걸어서 대사량이 높은 사람, 패딩 조끼로 착의량이 높은 사람, 그리고 쾌적 범위 안의 사람이다. '
};
/** Each one's note (after HEAD) and panel (after FIVE). */
const OWN: Record<J5, { note: { en: string; ko: string }; panel: { en: string; ko: string } }> = {
	j5a: {
		note: {
			en: 'with a small note beside them written over the picture with only a soft shade behind it: their PMV and the scale’s word for it, the PMV of a usual seat in this room, and their six inputs by their symbols — Ta air temperature, Tr mean radiant temperature, v air speed, RH humidity, met activity, clo clothing — each with its value and its share as a bar from a middle line, blue to the cool side and red to the warm, so that the usual seat and the six shares add up to their PMV. ',
			ko: '곁에 작은 주석이 판 없이 옅은 그늘만 깔고 사진 위에 쓰인다. 주석에는 그 사람의 PMV와 척도의 낱말, 이 방의 보통 자리의 PMV, 그리고 여섯 입력이 기호로 나온다. Ta는 기온, Tr은 평균 복사 온도, v는 풍속, RH는 습도, met는 대사량, clo는 착의량이다. 입력마다 값과 몫이 나오고, 몫은 가운데 선에서 서늘한 쪽은 파랗게, 따뜻한 쪽은 붉게 뻗는 막대로 그려진다. 보통 자리의 PMV와 여섯 몫을 더하면 그 사람의 PMV가 된다. '
		},
		panel: {
			en: 'A thin strip of type over the picture, with only a soft shade behind it, gives the seven-point scale of thermal sensation from −3 to +3 in the same colours with the edges of the comfort range, from −0.5 to +0.5, everyone in the office as faint dots on it and the person marked above them, how many of the office are within the range, and under it what each symbol stands for.',
			ko: '사진 위에 옅은 그늘만 깐 얇은 띠에 −3에서 +3까지의 7점 온열감 척도가 같은 색으로 놓이고, −0.5에서 +0.5까지의 쾌적 범위의 양 끝이 표시된다. 척도 위에 사무실 사람 모두가 옅은 점으로, 그 위에 짚은 사람이 놓이고, 사무실에서 쾌적 범위 안에 있는 사람 수가 나온다. 띠 아래에는 기호마다 무엇인지 적혀 있다.'
		}
	},
	j5b: {
		note: {
			en: 'with a small note beside them on faint dark glass: their PMV and the scale’s word for it, and under “Unlike a usual seat” only the one to three inputs that set them apart from a usual seat in this room, each by its name with its value and its share of their PMV; for the one within the range, that they are much like a usual seat. ',
			ko: '곁에 옅고 어두운 유리 위에 작은 주석이 선다. 주석에는 그 사람의 PMV와 척도의 낱말, 그리고 「보통 자리와 다른 점」 아래에 이 방의 보통 자리와 그 사람을 다르게 만드는 입력만, 많게는 세 개까지 이름과 값, PMV에서의 몫과 함께 나온다. 쾌적 범위 안의 사람에게는 보통 자리에 가깝다고 쓰인다. '
		},
		panel: {
			en: 'A small panel of faint dark glass gives the seven-point scale of thermal sensation from −3 cold to +3 hot in the same colours with the edges of the comfort range, from −0.5 to +0.5, everyone in the office as faint dots on it and the person marked above them, and how many of the office are within the range.',
			ko: '옅고 어두운 유리의 작은 패널에 −3 춥다에서 +3 덥다까지의 7점 온열감 척도가 같은 색으로 놓이고, −0.5에서 +0.5까지의 쾌적 범위의 양 끝이 표시된다. 척도 위에 사무실 사람 모두가 옅은 점으로, 그 위에 짚은 사람이 놓이고, 사무실에서 쾌적 범위 안에 있는 사람 수가 나온다.'
		}
	},
	j5c: {
		note: {
			en: 'with one line of type beside them over the picture: a dot in their colour, their PMV, and in words what sets them apart from a usual seat in this room — the radiant temperature higher and more active, the air moving faster and cooler, dressed warmer — or, for the one within the range, that they are much like a usual seat. ',
			ko: '곁에 사진 위로 글 한 줄이 선다. 그 사람의 색의 점, PMV, 그리고 이 방의 보통 자리와 다른 점이 말로 쓰인다. 복사 온도가 높다 · 활동량이 많다, 바람이 세다 · 기온이 낮다, 옷이 두껍다 같은 말이고, 쾌적 범위 안의 사람에게는 보통 자리에 가깝다고 쓰인다. '
		},
		panel: {
			en: 'Over the picture, with only a soft shade behind it, the seven-point scale of thermal sensation from −3 cold to +3 hot stands in the same colours with the edges of the comfort range, from −0.5 to +0.5, everyone in the office as faint dots on it, and the person marked named above their place on it with their PMV; under it, how many of the office are within the range.',
			ko: '사진 위에 옅은 그늘만 깔고 −3 춥다에서 +3 덥다까지의 7점 온열감 척도가 같은 색으로 놓이고, −0.5에서 +0.5까지의 쾌적 범위의 양 끝이 표시된다. 척도 위에 사무실 사람 모두가 옅은 점으로 놓이고, 짚은 사람의 자리 위에 「짚은 사람」과 그 PMV가 적힌다. 그 아래에 사무실에서 쾌적 범위 안에 있는 사람 수가 나온다.'
		}
	},
	j5d: {
		note: {
			en: 'with a small note beside them in a dense grid of small type on very faint glass in a thin frame: their PMV and the scale’s word for it, a thin scale from blue through white to red with their place on it, the PMV of a usual seat in this room, and their six inputs by short names — air, radiant, air speed, humidity, activity, clothing — each with its value and its share, each share in the scale’s colour, all but white when small, so that the usual seat and the six shares add up to their PMV. ',
			ko: '곁에 가는 테두리를 두른 아주 옅은 유리 위에 작은 글자가 촘촘한 격자로 선 주석이 있다. 주석에는 그 사람의 PMV와 척도의 낱말, 파랑에서 흰색을 지나 빨강으로 칠한 가는 척도 위 자리, 이 방의 보통 자리의 PMV, 그리고 여섯 입력이 짧은 이름(기온, 복사 온도, 풍속, 습도, 대사량, 착의량)과 값, 몫으로 나온다. 몫은 척도의 색으로 쓰여 작을수록 희다. 보통 자리의 PMV와 여섯 몫을 더하면 그 사람의 PMV가 된다. '
		},
		panel: {
			en: 'A small panel of very faint glass in a thin frame gives, in a few lines of small type, the seven-point scale of thermal sensation from −3 to +3 in the same colours with the edges of the comfort range, from −0.5 to +0.5, everyone in the office as faint dots on it and the person marked above them, and how many of the office are within the range and their share.',
			ko: '가는 테두리를 두른 아주 옅은 유리의 작은 패널에 몇 줄의 작은 글자로 −3에서 +3까지의 7점 온열감 척도가 같은 색으로 놓이고, −0.5에서 +0.5까지의 쾌적 범위의 양 끝이 표시된다. 척도 위에 사무실 사람 모두가 옅은 점으로, 그 위에 짚은 사람이 놓이고, 사무실에서 쾌적 범위 안에 있는 사람 수와 비율이 나온다.'
		}
	}
};
export const j5Alt = (look: J5) => ({
	en: HEAD.en + OWN[look].note.en + FIVE.en + OWN[look].panel.en,
	ko: HEAD.ko + OWN[look].note.ko + FIVE.ko + OWN[look].panel.ko
});
