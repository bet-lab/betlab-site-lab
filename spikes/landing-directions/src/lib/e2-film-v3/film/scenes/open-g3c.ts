// The opening frame drawn as g3b (`?open=g3c`; open-g3b.ts), on its photograph retouched so that the band of
// exhaust louvres under the roof, where the air leaves, reads as an opening like the intake louvres over the
// lobby already do. Only that band is changed; the tower, the sky, the film and the data are g3's.
//
// Files (own/open-g3c…, MEDIA.md): the photograph and its plate, wide and upright, with the exhaust band
// retouched; the film, the data and the thing in front as g3's.
import { openG3b } from './open-g3b.js';

export const openG3c = {
	get frag() {
		return openG3b.frag;
	},
	more: openG3b.more,
	own: { ...openG3b.own, stem: 'own/open-g3c' },
	create: openG3b.create
};

/** What the frame shows, for those who cannot see it. */
export const openG3cAlt = {
	en: 'A glass office tower at dusk, seen from the street corner looking up, its floors lit, standing among lower office buildings under a wide deep blue sky with thin clouds drifting. Its facade has two layers of glass with a gap between them, open to the street through a band of louvres above the lobby and to the sky through a band of louvres under the roof. Fine blue-grey lines come together out of the street in front of the lobby into the lower louvres, then rise side by side up the gap on both faces, brighter stretches moving up along them, turning a soft amber toward the top. At the roof they turn out through the upper louvres, away from the facade, and rise on into the sky as faint amber wisps that thin away. The panel shows how much the air warms between the intake and the outlet, the street’s temperature, and the heat the air carries away.',
	ko: '해 진 뒤 옅은 구름이 흐르는 넓은 푸른 하늘 아래, 길모퉁이에서 올려다본 유리 업무 타워가 낮은 사무동들 사이에 서 있다. 층마다 불이 켜져 있다. 외벽은 유리 두 겹 사이에 틈이 있는 이중외피로, 로비 위 루버 띠로 길거리에, 지붕 아래 루버 띠로 하늘에 열려 있다. 로비 앞 길거리에서 청회색 가는 선들이 모여들어 아래 루버로 들어가고, 두 면 모두에서 그 틈을 따라 나란히 오른다. 선을 따라 밝은 마디가 위로 흘러가고, 위로 갈수록 부드러운 호박색으로 바뀐다. 지붕에 이르면 선들은 위 루버를 지나 외벽 바깥으로 꺾이고, 옅은 호박색 가닥이 되어 하늘로 오르며 흩어진다. 패널에는 공기가 흡기구에서 배기구까지 얼마나 데워지는지, 길거리 기온, 공기가 실어 내는 열이 표시된다.'
};
