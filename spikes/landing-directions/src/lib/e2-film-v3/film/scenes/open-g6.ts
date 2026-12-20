// The opening frame as an office tower that breathes in the sun, on a clear late afternoon (`?open=g6`): g5's
// frame and model (open-g5.ts) on another day. The low sun stands in the south-west, nearly square to the left
// face (26° off it) and at a slant to the right, so the left face's air warms most and rises fastest.
import { dayFrame, type Day } from './open-g5.js';

// 25 November at 15:45, an hour and a half before sunset, the sun 14° up in the south-west (Seoul); the street at
// 8.5 °C (a clear late-autumn day, −1 °C at dawn and 9 °C mid-afternoon); November's clear-sky coefficients.
export const G6_DAY: Day = { doy: 329, clock: 15 + 45 / 60, street: 8.5, a: 1221, b: 0.149, c: 0.063 };
const g6 = dayFrame(G6_DAY, 'own/open-g6');
export const openG6 = g6.scene;
export const openG6Model = g6.model;

/** What the frame shows, for those who cannot see it. */
export const openG6Alt = {
	en: 'A glass office tower on a clear late afternoon, seen from the street corner looking up, standing among lower office buildings under a clear sky, deep blue overhead and paler toward the horizon. The low warm sun falls full on its narrower left-hand face, where pale blinds lowered between its two layers of glass glow golden, and rakes across the wider right-hand face; the buildings around cast long shadows across the street. Fine blue-grey lines come together out of the street in front of the lobby into the band of louvres above it, then rise side by side up the gap on both faces, brighter stretches moving up along them, faster and warmer on the sunlit left face, turning a soft amber toward the top. At the roof they turn out through the top band of louvres, away from the facade, and rise on into the sky as faint amber wisps that thin away. The panel shows how much the air warms on the sunlit face between the intake and the outlet, the street’s temperature, the heat both faces carry away and the sun on the glass.',
	ko: '맑은 늦은 오후, 길모퉁이에서 올려다본 유리 업무 타워가 낮은 사무동들 사이에 서 있다. 하늘은 머리 위가 짙푸르고 지평선 쪽으로 옅어진다. 낮고 따뜻한 해가 좁은 왼쪽 면에 가득 들어 두 겹 유리 사이에 내린 밝은 블라인드가 금빛으로 빛나고, 넓은 오른쪽 면에는 비스듬히 스친다. 주변 건물들의 긴 그림자가 길을 가로지른다. 로비 앞 길거리에서 청회색 가는 선들이 모여들어 로비 위 루버 띠로 들어가고, 두 면 모두에서 그 틈을 따라 나란히 오른다. 선을 따라 밝은 마디가 위로 흘러가는데, 볕 받는 왼쪽 면에서 더 빠르고 더 따뜻하며, 위로 갈수록 부드러운 호박색으로 바뀐다. 지붕에 이르면 선들은 맨 위 루버 띠를 지나 외벽 바깥으로 꺾이고, 옅은 호박색 가닥이 되어 하늘로 오르며 흩어진다. 패널에는 볕 받는 면의 공기가 흡기구에서 배기구까지 얼마나 데워지는지, 길거리 기온, 두 면이 실어 내는 열, 유리에 닿는 햇볕이 표시된다.'
};
