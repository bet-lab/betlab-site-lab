// What the opening's tower (open.ts) shows, for those who cannot see it: the tower through its year, the same told once with the
// page's scroll, from summer to winter (film/story.ts), its still, which is also the frame with motion reduced, both seasons on
// the one tower, and the photograph that stands before the canvas draws, the summer noon alone.
import type { Text } from '#lib/site/topics.js';

const SUMMER: Text = {
	en: 'Its walls are two layers of glass with a gap of air between them. In summer the trees are in full leaf and pale blinds are lowered behind the outer glass. The air is drawn as fine threads: they gather off the street into the louvres above the lobby, rise side by side between the two layers of glass, turning from a cool white to amber as the air warms, and go out through the louvres under the roof to come apart in the sky.',
	ko: '외벽은 두 겹 유리이고 그 사이에 공기층이 있다. 여름에는 가로수 잎이 무성하고 바깥 유리 뒤에 연한 색 블라인드가 내려와 있다. 공기는 가는 실로 보인다. 거리에서 로비 위 환기구로 모여 들어와 두 유리 사이를 나란히 오르고, 데워질수록 서늘한 흰빛에서 호박빛으로 바뀌며, 지붕 아래 환기구로 빠져나가 하늘에서 풀어진다.'
};
const TURNS: Text = {
	en: 'Then the street cools: the ginkgos turn yellow and the zelkovas brown. The tower answers. Its lower louvres shut blade by blade and the last of the air rises away; behind it the blinds go up, storey by storey from the lowest, window by window; the louvres under the roof shut; and the leaves come down.',
	ko: '이어 거리의 공기가 먼저 서늘해진다. 은행나무는 노랗게, 느티나무는 갈색으로 물든다. 그러면 타워도 따라 바뀐다. 아래 환기구의 날개가 하나씩 닫히고, 남은 공기가 위로 올라가 빠진다. 그 뒤를 따라 아래층부터 창마다 블라인드가 걷히고, 지붕 아래 환기구도 닫히고, 잎이 진다.'
};
const KEPT: Text = {
	en: 'The air shut between the two layers of glass is warm and stays there: a pale amber light climbs slowly behind that face, turns over under the shut louvres and comes down again.',
	ko: '두 유리 사이에 갇힌 공기는 따뜻한 채로 머문다. 옅은 호박빛이 그 면의 유리 뒤를 느리게 오르다가 닫힌 환기구 밑에서 방향을 틀어 도로 내려온다.'
};
const PANEL: Text = {
	en: 'The panel sets three temperatures side by side on one scale: outside, between the two layers of glass, and in the rooms. In summer they are 31\u00a0°C, air that comes in at 31\u00a0°C and leaves at the top at 37\u00a0°C, and 26\u00a0°C; in winter 2\u00a0°C, 23\u00a0°C and 22\u00a0°C. In autumn the outside cools first and the air between the glass with it, and once the louvres shut that air warms again while the outside goes on cooling',
	ko: '패널은 바깥, 두 유리 사이, 실내의 온도를 같은 눈금 위에 나란히 놓는다. 여름에는 바깥이 31\u00a0°C이고, 두 유리 사이의 공기는 31\u00a0°C로 들어와 꼭대기에서 37\u00a0°C로 나가며, 실내는 26\u00a0°C이다. 겨울에는 차례로 2\u00a0°C, 23\u00a0°C, 22\u00a0°C이다. 가을에는 바깥 기온이 먼저 내려가고 두 유리 사이도 따라 식다가, 환기구가 닫히면 바깥 기온이 더 떨어지는 동안 두 유리 사이는 도로 따뜻해진다.'
};

export const openAlt: Text = {
	en: `A glass office tower seen from the street corner looking up, standing among lower office buildings and street trees under a clear sky at noon, as the year passes over it. ${SUMMER.en} ${TURNS.en} Through the winter noon the low sun falls into the rooms behind the right-hand face, a bright patch in each window cut by the shadows of the mullions, moving slowly along. ${KEPT.en} Then young leaves come out, the louvres open, the air climbs again from the lower louvres, the blinds come down behind it, and it is summer. ${PANEL.en}; in spring, when they open, it falls back toward the outside.`,
	ko: `길모퉁이에서 올려다본 유리 업무 타워가 낮은 사무동들과 가로수 사이, 맑은 한낮 하늘 아래 서 있고, 그 위로 한 해가 지나간다. ${SUMMER.ko} ${TURNS.ko} 겨울 한낮에는 낮게 뜬 해의 볕이 오른쪽 면의 방마다 들어, 창틀 그림자가 또렷한 볕 자리가 창마다 생기고 천천히 옆으로 옮겨 간다. ${KEPT.ko} 그리고 새잎이 돋고, 환기구가 열리고, 아래 환기구에서부터 다시 공기가 오르고, 그 뒤로 블라인드가 내려오며 여름이 돌아온다. ${PANEL.ko} 봄에 환기구가 열리면 두 유리 사이의 온도는 바깥 온도 가까이로 내려간다.`
};
export const openOnceAlt: Text = {
	en: `A glass office tower seen from the street corner looking up, standing among lower office buildings and street trees under a clear sky at noon, as the year turns from summer to winter. ${SUMMER.en} ${TURNS.en} Through the winter noon the low sun falls into the rooms behind the right-hand face, a bright patch in each window cut by the shadows of the mullions. ${KEPT.en} ${PANEL.en}.`,
	ko: `길모퉁이에서 올려다본 유리 업무 타워가 낮은 사무동들과 가로수 사이, 맑은 한낮 하늘 아래 서 있고, 철이 여름에서 겨울로 바뀐다. ${SUMMER.ko} ${TURNS.ko} 겨울 한낮에는 낮게 뜬 해의 볕이 오른쪽 면의 방마다 들어, 창틀 그림자가 또렷한 볕 자리가 창마다 생긴다. ${KEPT.ko} ${PANEL.ko}`
};
export const openStillAlt: Text = {
	en: 'A glass office tower seen from the street corner looking up, under a clear noon sky, in two seasons at once, its corner between them. On the left it is summer: the street trees are in leaf, blinds are lowered behind the outer glass, and air, drawn as fine threads, gathers into the louvres above the lobby, rises between the two layers of glass, warming from a cool white to amber, and goes out through the louvres under the roof. On the right it is winter: the trees are bare, both bands of louvres are shut, the blinds are up, the low sun falls into each room, and the air shut between the two layers of glass is a pale amber warmth that turns over under the shut louvres and stays inside. The panel sets the temperatures of both seasons side by side on one scale: outside, 31\u00a0°C in summer and 2\u00a0°C in winter; between the two layers of glass, from 31\u00a0°C to 37\u00a0°C in summer and 23\u00a0°C in winter; in the rooms, 26\u00a0°C in summer and 22\u00a0°C in winter.',
	ko: '길모퉁이에서 올려다본 유리 업무 타워가 맑은 한낮 하늘 아래 두 계절을 함께 보인다. 건물 모서리가 두 계절의 경계다. 왼쪽은 여름이다. 가로수 잎이 무성하고 바깥 유리 뒤에 블라인드가 내려와 있으며, 가는 실로 그린 공기가 로비 위 환기구로 모여 들어와 두 유리 사이를 오르고, 데워질수록 서늘한 흰빛에서 호박빛으로 바뀌며, 지붕 아래 환기구로 나간다. 오른쪽은 겨울이다. 가로수는 잎이 다 떨어졌고, 위아래 환기구가 닫혔고, 블라인드가 걷혀 낮게 뜬 해의 볕이 방마다 들고, 두 유리 사이에 갇힌 공기는 닫힌 환기구 밑에서 방향을 틀어 안에 머무는 옅은 호박빛 온기로 보인다. 패널은 두 계절의 온도를 같은 눈금 위에 나란히 놓는다. 바깥은 여름 31\u00a0°C와 겨울 2\u00a0°C, 두 유리 사이는 여름 31\u00a0°C에서 37\u00a0°C까지와 겨울 23\u00a0°C, 실내는 여름 26\u00a0°C와 겨울 22\u00a0°C이다.'
};
export const openPhotoAlt: Text = {
	en: 'A glass office tower seen from the street corner looking up on a clear summer noon, among lower office buildings and street trees in full leaf. Pale blinds are lowered behind its outer glass, and the louvres above the lobby and under the roof are open.',
	ko: '맑은 여름 한낮, 길모퉁이에서 올려다본 유리 업무 타워. 둘레에 낮은 사무동들과 잎이 무성한 가로수가 있다. 바깥 유리 뒤에 연한 색 블라인드가 내려와 있고, 로비 위와 지붕 아래의 환기구가 열려 있다.'
};
