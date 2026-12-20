// The opening frame as a double-skin tower in summer (`?open=g7`): a clear July midday, the vents open, the blinds
// lowered in the gap. The air the blinds warm rises through the gap and leaves at the top, carrying the sun's heat
// off before it reaches the rooms (open-dsf.ts).
import { dsfFrame, SUMMER_DAY, WINTER_DAY } from './open-dsf.js';

const g7 = dsfFrame(SUMMER_DAY, WINTER_DAY, 'open', 'own/open-g7');
export const openG7 = g7.scene;
export const openG7Model = g7.model;

/** What the frame shows, for those who cannot see it. */
export const openG7Alt = {
	en: 'A glass office tower on a clear summer midday, seen from the street corner looking up, standing among lower office buildings and street trees in full leaf under a deep blue sky. The high sun falls steeply on both faces, where pale blinds lowered between the two layers of glass shade the rooms. Fine blue-grey lines come together out of the street in front of the lobby into the open band of louvres above it, then rise side by side up the gap on both faces, brighter stretches moving up along them, faster and warmer on the wider right-hand face, turning a soft amber toward the top. At the roof they turn out through the open top band of louvres, away from the facade, and rise on into the sky as faint amber wisps that thin away. The panel shows how much the air warms between the intake and the outlet on the south face, on the right, the sun on the glass and the heat the air carries out at the top.',
	ko: '맑은 여름 한낮, 길모퉁이에서 올려다본 유리 업무 타워가 낮은 사무동들과 잎이 무성한 가로수 사이에 서 있다. 하늘은 짙푸르다. 높은 해가 두 면에 가파르게 내리쬐고, 두 겹 유리 사이에 내린 밝은 블라인드가 방을 가린다. 로비 앞 길거리에서 청회색 가는 선들이 모여들어 로비 위의 열린 루버 띠로 들어가고, 두 면 모두에서 그 틈을 따라 나란히 오른다. 선을 따라 밝은 마디가 위로 흘러가는데, 넓은 오른쪽 면에서 더 빠르고 더 따뜻하며, 위로 갈수록 부드러운 호박색으로 바뀐다. 지붕에 이르면 선들은 열린 맨 위 루버 띠를 지나 외벽 바깥으로 꺾이고, 옅은 호박색 가닥이 되어 하늘로 오르며 흩어진다. 패널에는 오른쪽 남쪽 면의 공기가 흡기구에서 배기구까지 얼마나 데워지는지, 유리에 닿는 햇볕, 공기가 꼭대기로 실어 낸 열이 표시된다.'
};
