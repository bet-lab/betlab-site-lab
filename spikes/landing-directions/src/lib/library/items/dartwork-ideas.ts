// dartwork's own pages for trying ideas of a landing (part of the hub's one list, index.ts): the
// effect sketches, six effects on one skeleton, and two batches of landing ideas that differ from
// each other in skeleton, controls and media. The pages and their media are kept out of git under
// sites/dartwork/media/; a demo recording of each and its poster are beside the 참고 page's media.
import type { IdeaRef, RefMedia, RefTags } from '../types.js';

/** The page's demo recording (<slug>.mp4) and its poster (<slug>.jpg). */
const demo = (slug: string): RefMedia => ({ dir: 'sites/dartwork/refs/media/ideas', clip: `${slug}.mp4`, poster: `${slug}.jpg` });

const sketch: RefTags = { projects: ['dartwork'], set: 'effects-board' };
const first: RefTags = { projects: ['dartwork'], set: 'ideas', section: 'ideas-1' };
const second: RefTags = { projects: ['dartwork'], set: 'ideas', section: 'ideas-2' };

export const items: IdeaRef[] = [
	// 효과 스케치
	{
		kind: 'idea',
		slug: 'wall',
		name: '모자이크 벽',
		url: 'sites/dartwork/media/effects-board/wall.html',
		source: 'dartwork-effects-board',
		tags: sketch,
		media: demo('wall'),
		notes: {
			무엇: '다섯 영상에서 잘라 낸 작은 창 서른여섯이 한 벽에서 함께 움직이다가, 분야별로 모여 이음매 없는 한 편의 영상이 된다.',
			조작: '스크롤'
		}
	},
	{
		kind: 'idea',
		slug: 'depth',
		name: '깊이 속의 글자',
		url: 'sites/dartwork/media/effects-board/depth.html',
		source: 'dartwork-effects-board',
		tags: sketch,
		media: demo('depth'),
		notes: {
			무엇: '깊이 지도로 세운 장면 속 한 깊이에 분야 이름이 선다. 가까운 막대 · 탑 · 날개가 글자 앞을 지나가고, 장면 사이는 안개로 넘어간다.',
			조작: '스크롤, 포인터로 시점이 조금 움직임'
		}
	},
	{
		kind: 'idea',
		slug: 'ask',
		name: '물음에서 시작',
		url: 'sites/dartwork/media/effects-board/ask.html',
		source: 'dartwork-effects-board',
		tags: sketch,
		media: demo('ask'),
		notes: {
			무엇: '크고 조용한 물음 한 줄이 써지고, 그 글줄 높이의 틈이 열려 분야의 영상이 비친다. 틈이 화면 전체로 벌어지면 물음은 작아져 분야 이름 위에 내려앉는다.',
			조작: '스크롤, 멈춰 두면 저절로 다음 물음으로'
		}
	},
	{
		kind: 'idea',
		slug: 'glyph',
		name: '데이터로 그린 그림',
		url: 'sites/dartwork/media/effects-board/glyph.html',
		source: 'dartwork-effects-board',
		tags: sketch,
		media: demo('glyph'),
		notes: {
			무엇: '영상에서 매 프레임 읽어 낸 작은 표지(점 · 획 · 고리)의 장이 칸 크기에 따라 흩어진 별자리에서 사진으로, 다시 실제 영상으로 넘어간다.',
			조작: '스크롤이 칸의 크기를 바꿈'
		}
	},
	{
		kind: 'idea',
		slug: 'slats',
		name: '프리즘 루버',
		url: 'sites/dartwork/media/effects-board/slats.html',
		source: 'dartwork-effects-board',
		tags: sketch,
		media: demo('slats'),
		notes: {
			무엇: '세 면짜리 프리즘 벽이 저마다 영상의 세로 띠를 들고 있다가, 물결처럼 돌아 다음 분야의 영상으로 맞춰진다.',
			조작: '스크롤, 물결은 포인터에서 시작'
		}
	},
	{
		kind: 'idea',
		slug: 'facet',
		name: '굴절 유리',
		url: 'sites/dartwork/media/effects-board/facet.html',
		source: 'dartwork-effects-board',
		tags: sketch,
		media: demo('facet'),
		notes: {
			무엇: '화면 전체가 면으로 깎은 유리라 뒤의 영상이 조각조각 어긋나 보이다가, 물결이 지나가며 면이 평평해져 영상이 선다. 다음 분야로 갈 때 물결이 면을 다시 깎는다.',
			조작: '스크롤, 포인터 둘레의 면이 먼저 평평해짐'
		}
	},
	// 랜딩 구상 — 첫 묶음
	{
		kind: 'idea',
		slug: 'apart',
		name: '분해와 조립',
		url: 'sites/dartwork/media/ideas-1/apart.html',
		source: 'dartwork-ideas-1',
		tags: first,
		media: demo('apart'),
		notes: {
			무엇: '스튜디오에서 찍은 물건 하나가 분해되어 떠 있다가 다음 물건의 부품으로 풀리고 다시 조립된다(열교환기 → 격자 모형 → 제어 밸브).',
			조작: '스크롤'
		}
	},
	{
		kind: 'idea',
		slug: 'draft',
		name: '스케치에서 실물로',
		url: 'sites/dartwork/media/ideas-1/draft.html',
		source: 'dartwork-ideas-1',
		tags: first,
		media: demo('draft'),
		notes: {
			무엇: '분야마다 가로 띠 하나가 연필 스케치 → 계산한 모델 → 설치된 실물로 이어지는 한 장의 그림이다. 띠 위 포인터의 가로 위치가 그 띠의 시간이다.',
			조작: '포인터의 가로 위치, 단계 이름을 누르면 모든 띠가 그 단계로'
		}
	},
	{
		kind: 'idea',
		slug: 'column',
		name: '비켜 흐르는 본문',
		url: 'sites/dartwork/media/ideas-1/column.html',
		source: 'dartwork-ideas-1',
		tags: first,
		media: demo('column'),
		notes: {
			무엇: '잡지 지면처럼 짠 편지 두 단 사이에 살아 있는 3D 물체(풍차 · 증기 · 격자)가 서 있고, 본문이 매 프레임 물체를 비켜 흐른다.',
			조작: '스크롤, 물체를 끌어 옮김'
		}
	},
	{
		kind: 'idea',
		slug: 'shell',
		name: '터미널 세션',
		url: 'sites/dartwork/media/ideas-1/shell.html',
		source: 'dartwork-ideas-1',
		tags: first,
		media: demo('shell'),
		notes: {
			무엇: '페이지 전체가 스스로 타이핑하는 터미널이다. 분야를 열면 그 영상이 움직이는 색 글자로 인쇄되고, 포인터 밑 둥근 창에서만 실제 영상이 보인다.',
			조작: '저절로 진행, 포인터 밑 창, 언제든 직접 입력'
		}
	},
	{
		kind: 'idea',
		slug: 'board',
		name: '함께 쓰는 캔버스',
		url: 'sites/dartwork/media/ideas-1/board.html',
		source: 'dartwork-ideas-1',
		tags: first,
		media: demo('board'),
		notes: {
			무엇: '넓은 작업 보드 위에서 분야마다 이름 붙은 커서 다섯이 동시에 자기 분야의 일을 그린다. 방문자가 메모를 쓰면 가까운 커서가 다가온다.',
			조작: '끌어 옮기기 · 확대, 빈 곳을 눌러 메모'
		}
	},
	{
		kind: 'idea',
		slug: 'brief',
		name: '방문자의 문장',
		url: 'sites/dartwork/media/ideas-1/brief.html',
		source: 'dartwork-ideas-1',
		tags: first,
		media: demo('brief'),
		notes: {
			무엇: '물음 하나에 방문자가 큰 글자로 답을 쓰면 분야에 닿는 낱말마다 작은 영상이 열리고, Enter 를 누르면 그 문장이 제목이 되며 그 문제에 맞춘 페이지가 짜인다.',
			조작: '글 입력, Enter'
		}
	},
	// 랜딩 구상 — 둘째 묶음
	{
		kind: 'idea',
		slug: 'bench',
		name: '작업대',
		url: 'sites/dartwork/media/ideas-2/bench.html',
		source: 'dartwork-ideas-2',
		tags: second,
		media: demo('bench'),
		notes: {
			무엇: '위에서 내려다본 작업대에 실물 여섯이 놓여 있고, 하나를 집어 가운데 종이에 올리면 그 분야의 일이 물건 위와 둘레에 계산되어 그려진다.',
			조작: '집어 옮기기'
		}
	},
	{
		kind: 'idea',
		slug: 'filter',
		name: '필터 바퀴',
		url: 'sites/dartwork/media/ideas-2/filter.html',
		source: 'dartwork-ideas-2',
		tags: second,
		media: demo('filter'),
		notes: {
			무엇: '물가의 에너지 설비 사진 한 장을 아래 필터 바퀴가 다섯 분야의 판독(열 · 예측 · 분류 · 분자 · 제어)으로 바꿔 읽는다. 새 판독은 바퀴에서 열리는 원으로 번진다.',
			조작: '바퀴를 끌거나 누르기, 방향키'
		}
	},
	{
		kind: 'idea',
		slug: 'cube',
		name: '정육면체',
		url: 'sites/dartwork/media/ideas-2/cube.html',
		source: 'dartwork-ideas-2',
		tags: second,
		media: demo('cube'),
		notes: {
			무엇: '면마다 한 분야의 장면이 깊이 있게 든 정육면체를 손으로 돌리다가, 경첩대로 펼치면 십자 전개도가 페이지가 된다. 면을 누르면 그 영상이 화면을 채운다.',
			조작: '끌어 돌리기, 면 누르기'
		}
	},
	{
		kind: 'idea',
		slug: 'go',
		name: '카운트다운',
		url: 'sites/dartwork/media/ideas-2/go.html',
		source: 'dartwork-ideas-2',
		tags: second,
		media: demo('go'),
		notes: {
			무엇: '시스템이 가동되기 전 마지막 20초. 시계가 줄어드는 동안 다섯 분야를 차례로 점검하고(장면마다 실제로 계산), 0이 되면 작은 창이 가동 영상으로 커진다.',
			조작: '저절로 진행'
		}
	},
	{
		kind: 'idea',
		slug: 'island',
		name: '검은 한 덩어리',
		url: 'sites/dartwork/media/ideas-2/island.html',
		source: 'dartwork-ideas-2',
		tags: second,
		media: demo('island'),
		notes: {
			무엇: '흰 바탕의 검은 덩어리 하나가 늘어나고 싹을 틔우고 부풀어 메뉴 · 영상 창 · 연락처가 된다. 끊기지 않는 한 형태가 모든 상태를 잇는다.',
			조작: '누르기, 방향키 · Enter · Esc'
		}
	},
	{
		kind: 'idea',
		slug: 'guess',
		name: '그려서 맞히기',
		url: 'sites/dartwork/media/ideas-2/guess.html',
		source: 'dartwork-ideas-2',
		tags: second,
		media: demo('guess'),
		notes: {
			무엇: '사진 위에 방문자가 답을 그리면 페이지가 계산한 답을 겹쳐 그리고, 그린 선에서 계산한 수로 둘의 차이를 한 문장에 말한다.',
			조작: '사진 위에 그리기'
		}
	}
];
