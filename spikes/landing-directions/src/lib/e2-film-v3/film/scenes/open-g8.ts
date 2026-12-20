// The opening frame as a double-skin tower in winter (`?open=g8`): g5's clear December midday, the vents shut,
// the blinds raised so the sun reaches the rooms. The gap's air stays, warmed by the sun, and holds back the
// rooms' heat (open-dsf.ts).
import { dsfFrame, SUMMER_DAY, WINTER_DAY } from './open-dsf.js';

const g8 = dsfFrame(SUMMER_DAY, WINTER_DAY, 'shut', 'own/open-g8');
export const openG8 = g8.scene;
export const openG8Model = g8.model;

/** What the frame shows, for those who cannot see it. */
export const openG8Alt = {
	en: 'A glass office tower on a clear winter midday, seen from the street corner looking up, standing among lower office buildings and bare street trees under a deep blue sky. The low sun falls on the wider right-hand face; the blinds between its two layers of glass are raised, so the sun reaches the offices behind. The bands of louvres above the lobby and under the roof are shut. Between the two layers of glass, fine lines turn over slowly in tall loops, up one line and down the next, warm amber on the right-hand face, where the sun falls strongly on the glass, and paler on the left, which it only grazes; nothing comes in from the street or goes out into the sky. The panel shows a cut through the facade with the temperatures of the street, of the air between the skins on the west face, on the left, and the south face, on the right, and of the rooms, and the heat loss the shut gap holds back against a single skin.',
	ko: '맑은 겨울 한낮, 길모퉁이에서 올려다본 유리 업무 타워가 낮은 사무동들과 잎 진 가로수 사이에 서 있다. 하늘은 짙푸르다. 낮은 해가 넓은 오른쪽 면에 들고, 두 겹 유리 사이의 블라인드가 올라가 있어 햇볕이 안쪽 사무실까지 닿는다. 로비 위와 지붕 아래의 루버 띠는 닫혀 있다. 두 겹 유리 사이에서 가는 선들이 한 줄로 오르고 옆 줄로 내려오며 길게 천천히 돈다. 햇볕이 강하게 드는 오른쪽 면에서는 따뜻한 호박색, 햇볕이 비스듬히 스치는 왼쪽 면에서는 옅은 빛이다. 길거리에서 들어오거나 하늘로 나가는 선은 없다. 패널에는 외벽의 단면을 따라 바깥, 왼쪽 서쪽 면과 오른쪽 남쪽 면의 공기층, 실내의 온도와, 닫힌 공기층이 한 겹 외피에 견주어 막은 열손실이 표시된다.'
};
