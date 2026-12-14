// How the dartwork board sorts elements: style families and research themes (BoardProject.sorting).
// Every dartwork study was built in a language of its own (directions.ts: the studies never share
// styling), so a family is one study and its revision.
import type { StyleFamily, Theme } from '../board/data.js';
import { directions } from './directions.js';

/** In board order (directions.ts). */
export const styleFamilies: StyleFamily[] = [
	{ id: 'lens', title: '유리 렌즈', what: '책상 사진 위를 지나는 유리 렌즈 안에서만 같은 물건이 분야마다 다르게 읽힌다.', cover: 'lens:3' },
	{ id: 'scale', title: '척도를 넘는 줌', what: '분자에서 도시까지 카메라가 물러나며 척도마다 장면 하나가 선다.', cover: 'scale:1' },
	{ id: 'ember', title: '어둠 속의 불빛', what: '어두운 스튜디오의 호박색 불빛 하나가 분야마다 다른 현상이 된다.', cover: 'ember:1' },
	{ id: 'grain', title: '실사 영상 위의 그림', what: '분야마다 실사 영상 위에 그 분야의 일이 그려지고, 그림이 입자로 풀려 다음 그림으로 모인다.', cover: 'grain:5' },
	{ id: 'solver', title: '살아 있는 계산', what: '그 자리에서 풀리는 장이 빛을 받는 물질로 그려지고, 주제마다 다른 문제가 된다.', cover: 'solver:1' },
	{ id: 'liquid', title: '액체 금속', what: '액체 금속 표면 한 장이 끊기지 않은 채 주제마다 다른 상태가 된다.', cover: 'liquid:1' },
	{ id: 'type', title: '움직이는 글자', what: '물음 문장의 글자가 자리를 옮겨 주제의 낱말이 된다.', cover: 'type:1' },
	{ id: 'instrument', title: '먹선과 붉은 선', what: '먹선과 붉은 선 하나로 주제마다 신호와 대상을 그린다.', cover: 'instrument:1' },
	{ id: 'quiet', title: '점구름', what: '정돈된 밝은 페이지 위에서 점구름 한 벌이 모이고 분야마다 다른 형태가 된다.', cover: 'quiet:1' },
	{ id: 'object', title: '빛과 유리', what: '한 줄기 빛이 유리 조각을 지나며 꺾이고 갈라진다.', cover: 'object:1' },
	{ id: 'journey', title: '걸어서 지나는 건물', what: '스크롤이 한 건물의 홀과 방을 걸어서 지나간다.', cover: 'journey:1' },
	{ id: 'miniature', title: '불이 켜지는 모형', what: '한 판에 놓인 모형을 따라가며 불이 켜진다.', cover: 'miniature:1' }
];

/** Studies built on another study's language without being its revision. */
const builtOn: Record<string, string> = { 'object-site': 'object' };

/** Each study belongs to the family of its original (a revision "-v2" to the study it revises). */
export const studyStyle: Record<string, string> = Object.fromEntries(
	directions.map((d) => [d.slug, builtOn[d.slug] ?? d.slug.replace(/-v\d+$/, '')])
);

/** dartwork's fields, as the pages name them. */
export const themes: Theme[] = [
	{ id: 'molecular', title: '분자 화학', what: 'Molecular chemistry' },
	{ id: 'heat', title: '열역학·열전달', what: 'Thermodynamics · Heat transfer' },
	{ id: 'uncertainty', title: '확률 예측', what: 'Probabilistic forecasting' },
	{ id: 'ml', title: '머신러닝·AI', what: 'Machine learning · AI' },
	{ id: 'control', title: '모델예측제어', what: 'Model predictive control' },
	{ id: 'general', title: '주제와 무관', what: '주제와 무관(여는 장면·전환·마무리, 분야가 아닌 구역 등)' }
];
