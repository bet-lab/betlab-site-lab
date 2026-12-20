// The opening frame as a double-skin tower through the year (`?open=g9`): g7's summer and g8's winter on the same
// tower, turning from the one to the other and back every eighteen seconds. The photograph turns from summer to
// winter (the trees, the light, the blinds), the louvre bands shut and the air stops leaving, then all of it turns
// back (open-dsf.ts).
import { dsfFrame, SUMMER_DAY, WINTER_DAY } from './open-dsf.js';

const g9 = dsfFrame(SUMMER_DAY, WINTER_DAY, 'year', 'own/open-g9');
export const openG9 = g9.scene;
export const openG9Model = g9.model;

/** What the frame shows, for those who cannot see it. */
export const openG9Alt = {
	en: 'A glass office tower seen from the street corner looking up, standing among lower office buildings and street trees under a deep blue sky, turning slowly through the year. In summer the trees are in full leaf, the high sun falls on both faces and pale blinds are lowered between the two layers of glass; the bands of louvres above the lobby and under the roof are open, and fine lines of air come in from the street, rise up the gap, warming to a soft amber, and turn out at the roof into the sky. Then the photograph turns to winter: the trees are bare, the low sun falls on the wider right-hand face and the blinds are raised. The louvre bands shut, and the lines stop coming in and going out; the air stays between the skins, turning over slowly in tall loops, warm on the sunlit face. Then it all turns back to summer. The panel follows: in summer how much the air warms up the gap of the south face, on the right, the sun on the glass and the heat the air carries out at the top; in winter a cut through the facade with the temperatures of the street, the gap and the rooms, and the heat loss the shut gap holds back against a single skin.',
	ko: '길모퉁이에서 올려다본 유리 업무 타워가 낮은 사무동들과 가로수 사이, 짙푸른 하늘 아래 서 있고, 한 해를 천천히 돈다. 여름에는 가로수 잎이 무성하고 높은 해가 두 면에 내리쬐며, 두 겹 유리 사이에 밝은 블라인드가 내려와 있다. 로비 위와 지붕 아래의 루버 띠가 열려 있고, 가는 공기의 선들이 길거리에서 들어와 틈을 따라 오르며 부드러운 호박색으로 데워지고, 지붕에서 하늘로 꺾여 나간다. 이어 사진이 겨울로 바뀐다. 가로수 잎이 지고, 낮은 해가 넓은 오른쪽 면에 들며 블라인드가 올라간다. 루버 띠가 닫히고, 선들은 더 들어오지도 나가지도 않는다. 공기는 두 겹 유리 사이에 머물러 길게 천천히 돌고, 볕 받는 면에서 따뜻하다. 그리고 다시 여름으로 돌아온다. 패널도 함께 바뀐다. 여름에는 오른쪽 남쪽 면의 공기층이 얼마나 데워지는지, 유리에 닿는 햇볕, 공기가 꼭대기로 실어 낸 열을, 겨울에는 외벽의 단면을 따라 바깥, 공기층, 실내의 온도와 닫힌 공기층이 한 겹 외피에 견주어 막은 열손실을 보인다.'
};
