// Elements of the round-10 studies (R1–R5): landings for the lab site, each in its own language.
// Every one carries the same header, the five research topics and a way into each topic page.
// Positions were read from the served build (1440×900 and 390×844) on 2026-12-09. The pinned
// stages scroll the same number of screens on both sizes, so the phone position is given
// wherever the proportional conversion would miss it.
import type { BoardElement } from '../types.js';

export const elements: BoardElement[] = [
	// R1 — one film splits into five vertical films; the same five move through the page
	{
		study: 'r1-films',
		n: 1,
		title: '화면을 채운 한 편의 필름',
		what: '옥상 설비 위로 구름과 김이 지나가는 영상이 화면을 채우고, 여는 문장이 왼쪽 위 하늘에 놓인다. 영상은 계속 돈다. 로드되면.',
		role: 'hero',
		device: ['video'],
		topic: 'general',
		at: 0,
		span: [0, 0.06],
		phoneAt: 0
	},
	{
		study: 'r1-films',
		n: 2,
		title: '프레임이 다섯 띠로 잘려 걷힌다',
		what: '영상이 가장자리에서 물러나며 세로 조각 다섯으로 잘리고, 조각이 왼쪽부터 차례로 위로 걷히면 띠마다 다른 영상이 돌고 있다. 띠 아래 종이에 주제 이름 다섯이 선다. 스크롤.',
		role: 'transition',
		device: ['video', 'layout'],
		topic: 'general',
		at: 0.45,
		span: [0.06, 0.64],
		phoneAt: 0.45
	},
	{
		study: 'r1-films',
		n: 3,
		title: '주제 하나씩 넓어지는 띠',
		what: '다섯 띠 가운데 하나가 넓어지고 나머지 넷이 좁아지며, 넓은 띠 아래에 그 주제의 이름과 한 줄이 선다. 스크롤이 띠를 차례로 넘기고, 포인터나 키보드 포커스가 올라간 띠도 넓어진다.',
		role: 'figure',
		device: ['video', 'layout'],
		topic: 'general',
		at: 2.05,
		span: [0.86, 3.06],
		phoneAt: 2.05
	},
	{
		study: 'r1-films',
		n: 4,
		title: '목록의 줄로 내려앉는 필름',
		what: '띠 다섯이 왼쪽부터 차례로 줄어들며 왼쪽 위로 모였다가, 올라오는 목록에서 제 주제의 줄로 내려앉는다. 줄마다 작은 영상과 그 주제의 최근 논문, 오른쪽에는 소식. 스크롤.',
		role: 'list',
		device: ['video', 'layout'],
		topic: 'general',
		at: 3.5,
		span: [3.28, 4.7],
		phoneAt: 3.5
	},
	{
		study: 'r1-films',
		n: 5,
		title: '다섯 필름이 다시 선 문',
		what: '여백에 포개져 있던 영상이 문의 줄로 떨어져 세로 띠 다섯으로 다시 서고, 아래에 주제 이름과 한 줄이 놓인다. 포인터가 올라간 문이 넓어진다. 그 아래 작은 푸터. 끝.',
		role: 'closing',
		device: ['video', 'layout'],
		topic: 'general',
		at: 5.4,
		span: [4.7, 5.4],
		phoneAt: 7.47
	},

	// R2 — a front crosses dark photographs and paints each object with the quantity it carries
	{
		study: 'r2-fields',
		n: 1,
		title: '창을 읽다 서는 앞선',
		what: '어두운 건물 사진의 왼쪽 밖에서 굽은 선 하나가 들어와 화면의 3분의 2쯤에 서고, 지나온 쪽의 창이 방마다 다른 짙기로 칠해진다. 선은 잔잔히 굽고 포인터 쪽으로 기운다. 여는 문장은 왼쪽 아래. 로드되면.',
		role: 'hero',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 0,
		span: [0, 0.5],
		phoneAt: 0
	},
	{
		study: 'r2-fields',
		n: 2,
		title: '방마다 다른 값이 칠해진 창',
		what: '앞선이 오른쪽 끝까지 밀려 건물 전체가 읽히고, 창마다의 값이 느리게 오르내린다. 주제 이름과 한 줄이 선다. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'uncertainty',
		at: 0.65,
		span: [0.5, 0.8],
		phoneAt: 0.65
	},
	{
		study: 'r2-fields',
		n: 3,
		title: '탱크에 차는 열',
		what: '기계실의 축열 탱크에 열의 경계면이 위에서부터 내려오고, 배관을 따라 띠가 흐른다. 스크롤.',
		role: 'figure',
		device: ['photo'],
		topic: 'ml',
		at: 1.5,
		span: [1.35, 1.65],
		phoneAt: 1.5
	},
	{
		study: 'r2-fields',
		n: 4,
		title: '두 앞선 사이로 들어오는 다음 사진',
		what: '선 둘이 한 묶음으로 왼쪽에서 오른쪽으로 지나간다. 앞의 선이 다음 사진을 데려오고 뒤의 선이 그 사진을 읽어, 두 선 사이에만 읽기 전의 사진이 보인다. 주제가 바뀔 때마다. 스크롤.',
		role: 'transition',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 1.95,
		span: [1.65, 2.2],
		phoneAt: 1.95
	},
	{
		study: 'r2-fields',
		n: 5,
		title: '김에 남는 붉은색',
		what: '굴뚝에서 오르는 김이 제자리에서 일렁이고, 붉은색이 입에서 멀어질수록 옅어진다. 스크롤하면 붉은색이 더 멀리까지 남는다.',
		role: 'figure',
		device: ['photo'],
		topic: 'exergy',
		at: 2.35,
		span: [2.2, 2.5],
		phoneAt: 2.35
	},
	{
		study: 'r2-fields',
		n: 6,
		title: '햇빛이 닿은 면',
		what: '지붕과 패널에서 햇빛이 닿은 면만 칠해지고, 엷은 구름이 지나가듯 짙기가 일렁인다. 스크롤하면 짙어진다.',
		role: 'figure',
		device: ['photo'],
		topic: 'network',
		at: 3.2,
		span: [3.05, 3.35],
		phoneAt: 3.2
	},
	{
		study: 'r2-fields',
		n: 7,
		title: '유리를 타고 내려오는 찬 공기',
		what: '실내 사진에서 찬 공기의 줄기가 유리를 타고 내려와 바닥으로 번진다. 스크롤하면 더 멀리 번진다.',
		role: 'figure',
		device: ['photo'],
		topic: 'general',
		at: 4.05,
		span: [3.9, 4.2],
		phoneAt: 4.05
	},
	{
		study: 'r2-fields',
		n: 8,
		title: '앞선이 한 번 읽고 지나가는 문 다섯',
		what: '주제마다의 사진이 세로 띠 다섯으로 서고, 줄이 화면에 들어오면 선 하나가 다섯 띠를 왼쪽에서 오른쪽으로 한 번 지나가며 읽는다. 띠 아래에 이름과 한 줄. 포인터나 포커스가 올라간 띠는 다시 읽힌다.',
		role: 'section',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 5.25,
		span: [4.7, 5.8],
		phoneAt: 5.45
	},
	{
		study: 'r2-fields',
		n: 9,
		title: '읽힌 조각이 붙은 논문 목록',
		what: '왼쪽에 최근 논문 다섯(읽힌 사진의 작은 조각 · 제목 · 저자 · 학술지 · 주제), 오른쪽에 소식 다섯. 논문 줄에 포인터가 오면 그 주제의 조각이 다시 읽힌다.',
		role: 'list',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 6.15,
		span: [5.8, 6.9],
		phoneAt: 6.6
	},
	{
		study: 'r2-fields',
		n: 10,
		title: '읽힌 조각 다섯이 맞붙은 띠',
		what: '읽힌 사진 조각 다섯이 틈 없이 맞붙은 낮은 띠 하나와 주제 이름, 그 아래 작은 푸터(워드마크 · 주소 · 메뉴). 띠의 그림은 포인터에 조금 다가온다. 끝.',
		role: 'closing',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 7.3,
		span: [6.9, 7.3],
		phoneAt: 9.4
	},

	// R3 — one bundle of strands takes a formation per topic and runs to the end of the page
	{
		study: 'r3-ensemble',
		n: 1,
		title: '다섯 색의 타래',
		what: '밝은 종이 위에 다섯 색의 가는 가닥 수백 올이 꼬인 타래 하나. 가닥을 따라 짙기가 천천히 흐른다. 여는 문장은 왼쪽 위. 로드되면.',
		role: 'hero',
		device: ['lines'],
		topic: 'general',
		at: 0,
		span: [0, 0.1],
		phoneAt: 0
	},
	{
		study: 'r3-ensemble',
		n: 2,
		title: '수백 갈래의 미래와 남는 한 갈래',
		what: '타래가 풀려 한 줄기가 되고, 세 번 갈라져 수백 개의 가능한 미래로 부채처럼 퍼진다. 더 스크롤하면 한 갈래만 보라색으로 남고 나머지가 옅어진다.',
		role: 'figure',
		device: ['lines'],
		topic: 'uncertainty',
		at: 0.72,
		span: [0.1, 0.95],
		phoneAt: 0.72
	},
	{
		study: 'r3-ensemble',
		n: 3,
		title: '띠 안으로 들어오는 궤적',
		what: '가닥이 위아래 두 벽을 이루어 그 사이에 빈 띠가 생기고, 파란 궤적이 띠 안으로 한 구간씩 들어온다. 앞 구간은 부채로 열려 있고 지나온 구간은 한 줄로 조여진다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'ml',
		at: 1.8,
		span: [1.45, 1.95],
		phoneAt: 1.8
	},
	{
		study: 'r3-ensemble',
		n: 4,
		title: '한 줄기로 모였다가 다음 꼴로',
		what: '주제가 바뀔 때 가닥이 왼쪽 끝부터 한 줄기로 모였다가 다음 꼴로 풀린다. 다발은 끊기지 않는다. 스크롤.',
		role: 'transition',
		device: ['lines'],
		topic: 'general',
		at: 2.2,
		span: [1.95, 2.45],
		phoneAt: 2.2
	},
	{
		study: 'r3-ensemble',
		n: 5,
		title: '굴뚝을 타고 올라 흩어지는 김',
		what: '가닥이 건물과 굴뚝의 윤곽을 타고 올라 굴뚝 끝에서 김으로 흩어진다. 붉은 잉크의 짙기가 한 방향으로 줄어 회색이 된다. 스크롤하면 김이 더 낮고 넓게 눕는다.',
		role: 'figure',
		device: ['lines'],
		topic: 'exergy',
		at: 2.95,
		span: [2.45, 2.95],
		phoneAt: 2.95
	},
	{
		study: 'r3-ensemble',
		n: 6,
		title: '해의 길과 땅속의 고리',
		what: '집 셋 위로 호박색 호가 겹겹이 지나고, 집마다 가닥이 땅속으로 내려갔다 올라온다. 스크롤하면 호가 낮아지고 땅속 고리가 깊어진다.',
		role: 'figure',
		device: ['lines'],
		topic: 'network',
		at: 3.95,
		span: [3.45, 3.95],
		phoneAt: 3.95
	},
	{
		study: 'r3-ensemble',
		n: 7,
		title: '지붕을 넘는 바람과 방을 지나는 올',
		what: '가닥이 건물 셋의 지붕을 넘어 건물 사이 골로 내려앉고, 청록 가닥은 한 건물의 창으로 들어와 방을 지나 반대 창으로 나간다. 스크롤하면 방 안의 올이 바닥까지 처진다.',
		role: 'figure',
		device: ['lines'],
		topic: 'general',
		at: 4.9,
		span: [4.45, 4.95],
		phoneAt: 4.9
	},
	{
		study: 'r3-ensemble',
		n: 8,
		title: '여백을 타고 내려가 가로줄이 되는 줄기',
		what: '줄기가 왼쪽 여백을 타고 내려가며 가닥이 목록의 가로줄이 된다. 최근 논문 넷과 소식 넷이 나란히 놓인다. 스크롤.',
		role: 'list',
		device: ['lines', 'layout'],
		topic: 'general',
		at: 6.1,
		span: [5.4, 6.4],
		phoneAt: 6.5
	},
	{
		study: 'r3-ensemble',
		n: 9,
		title: '다섯 갈래로 갈라진 문',
		what: '줄기가 다섯 갈래로 갈라져 문 다섯의 작은 그림(주제마다의 꼴)이 되고, 다시 한 줄로 모여 푸터의 윗줄이 된다. 문에 포인터나 포커스가 오면 그 꼴이 둘째 상태로 바뀐다. 끝.',
		role: 'closing',
		device: ['lines', 'layout'],
		topic: 'general',
		at: 7.14,
		span: [6.4, 7.14],
		phoneAt: 9.22
	},

	// R4 — the plant in a photograph and its model in line, parted by a scan line
	{
		study: 'r4-twin',
		n: 1,
		title: '사진 반 · 선 반의 설비',
		what: '옥상 설비(패널 · 히트펌프 · 축열 탱크)가 왼쪽은 사진, 오른쪽은 같은 자리에 맞춘 선 도면으로 서 있고, 둘을 가르는 스캔선이 실외기 팬의 한가운데까지 스스로 간다. 여는 문장은 왼쪽 위의 빈 배경지에. 로드되면.',
		role: 'hero',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 0,
		span: [0, 0.03],
		phoneAt: 0
	},
	{
		study: 'r4-twin',
		n: 2,
		title: '설비 전체를 선으로 바꾸는 스캔선',
		what: '스캔선이 오른쪽 끝까지 지나가 설비 전체가 선 도면이 되고, 왼쪽 아래의 세 단계 가운데 둘째가 켜진다. 스크롤.',
		role: 'transition',
		device: ['photo', 'lines'],
		topic: 'general',
		at: 0.25,
		span: [0.03, 0.58],
		phoneAt: 0.25
	},
	{
		study: 'r4-twin',
		n: 3,
		title: '설비의 변에 맞물리는 운영 화면',
		what: '선 도면 위에 예보 곡선과 그 띠(패널 위), 운전 계획의 단(히트펌프 위), 탱크의 온도 층과 붉게 켜지는 공급관이 차례로 그려진다. 조각은 지시선 없이 설비의 변과 윤곽에서 시작한다. 스크롤.',
		role: 'figure',
		device: ['lines', 'chart'],
		topic: 'ml',
		at: 2.1,
		span: [0.67, 2.3],
		phoneAt: 2.1
	},
	{
		study: 'r4-twin',
		n: 4,
		title: '주제마다 실물이 모델로 바뀌는 줄',
		what: '주제 다섯이 그림과 글이 좌우로 번갈아 놓인 줄로 이어지고, 그림이 창을 지나는 동안 스캔선이 그 그림을 건너 선이 된 쪽에 그 주제의 모델이 선다. 스크롤.',
		role: 'section',
		device: ['photo', 'lines', 'layout'],
		topic: 'general',
		at: 4.66,
		span: [2.5, 6.1],
		phoneAt: 4.9
	},
	{
		study: 'r4-twin',
		n: 5,
		title: '설비 한 부분과 연구실 소식',
		what: '순환 펌프와 밸브를 크게 자른 그림이 왼쪽 가장자리에 붙고 같은 스캔선이 건넌다. 옆에 최근 논문 셋과 소식 셋.',
		role: 'list',
		device: ['photo', 'lines', 'layout'],
		topic: 'general',
		at: 6.6,
		span: [6.1, 7],
		phoneAt: 7.2
	},
	{
		study: 'r4-twin',
		n: 6,
		title: '사진으로 돌아오는 문 다섯',
		what: '주제 다섯이 사진 반 · 선 반의 작은 그림과 이름, 한 줄 설명으로 서 있다. 닿거나 키보드로 고르면 그 그림이 사진으로 돌아온다. 그 아래 푸터. 끝.',
		role: 'closing',
		device: ['photo', 'lines', 'layout'],
		topic: 'general',
		at: 7.9,
		span: [7, 7.9],
		phoneAt: 9.01
	},

	// R5 — one sculptural object on a light ground takes a new form for each topic
	{
		study: 'r5-emblems',
		n: 1,
		title: '밝은 바탕의 조형 하나',
		what: '밝은 바탕 가운데 오른쪽에 구리관과 핀으로 이루어진 조형 하나. 서 있는 동안에도 관 안의 빛이 오르내리고 핀 위로 빛이 지나간다. 왼쪽 아래에 여는 문장, 오른쪽 아래에 주제 다섯의 이름. 로드되면.',
		role: 'hero',
		device: ['video'],
		topic: 'general',
		at: 0,
		span: [0, 0.3],
		phoneAt: 0
	},
	{
		study: 'r5-emblems',
		n: 2,
		title: '다음 주제의 형태로 변하는 조형',
		what: '조형이 같은 자리 · 같은 크기 · 같은 카메라에서 형태만 바뀌어 다음 주제의 조형이 된다. 변하는 한가운데에는 글이 없다. 주제가 바뀔 때마다. 스크롤.',
		role: 'transition',
		device: ['video'],
		topic: 'general',
		at: 0.55,
		span: [0.3, 0.8],
		phoneAt: 0.55
	},
	{
		study: 'r5-emblems',
		n: 3,
		title: '주제 하나가 선 자리',
		what: '형태가 자리 잡으면 왼쪽에 주제 이름과 한 줄, 주제 페이지로 가는 링크가 들고 오른쪽 목록에서 지금 주제에 표시가 붙는다. 머무는 동안 조형이 천천히 오간다. 주제 다섯이 차례로. 스크롤.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'general',
		at: 2.55,
		span: [0.8, 4.3],
		phoneAt: 2.55
	},
	{
		study: 'r5-emblems',
		n: 4,
		title: '한 줄로 서는 조형 다섯',
		what: '조형의 판이 작아져 줄의 마지막 자리로 가고, 앞의 넷이 차례로 나타난 뒤 이름이 든다. 다섯 조형이 주제의 문이 된다. 스크롤.',
		role: 'section',
		device: ['video', 'layout'],
		topic: 'general',
		at: 4.95,
		span: [4.3, 5.05],
		phoneAt: 4.95
	},
	{
		study: 'r5-emblems',
		n: 5,
		title: '재질을 가까이 본 그림과 읽는 구간',
		what: '왼쪽에 조형의 재질을 가까이 본 세로 그림, 오른쪽에 연구실 소개 · 최근 논문 넷 · 소식 다섯. 움직임 없이 읽는 구간이다.',
		role: 'list',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 5.95,
		span: [5.2, 7.6],
		phoneAt: 5.95
	},
	{
		study: 'r5-emblems',
		n: 6,
		title: '작은 조형이 붙은 주제 목록',
		what: '주제 이름 다섯이 큰 목록으로 서고 줄마다 작은 조형과 한 줄이 붙는다. 이름에 포인터를 올리면 밑줄이 자란다. 그 아래 작은 푸터. 끝.',
		role: 'closing',
		device: ['photo', 'type', 'layout'],
		topic: 'general',
		at: 8.23,
		span: [7.6, 8.23],
		phoneAt: 9.07
	},

	// R5 v4 — the same stage; the five forms are small models of buildings and a city, each form
	// turns straight into the next, and each moves a little while it rests
	{
		study: 'r5-emblems-v4',
		n: 1,
		title: '밝은 바탕의 조형 하나',
		what: '밝은 바탕 가운데 오른쪽에 구리관과 핀으로 이루어진 조형 하나. 서 있는 동안에도 관 안의 빛이 오르내린다. 왼쪽 아래에 여는 문장, 오른쪽 아래에 주제 다섯의 이름. 로드되면.',
		role: 'hero',
		device: ['video'],
		topic: 'general',
		at: 0,
		span: [0, 0.3],
		phoneAt: 0
	},
	{
		study: 'r5-emblems-v4',
		n: 2,
		title: '다음 조형으로 바로 바뀌는 조형',
		what: '조형이 같은 자리 · 같은 카메라에서 다음 주제의 조형으로 바로 바뀐다 — 코일이 분포 둘로, 분포 둘이 건물의 무리로, 무리가 계단으로, 계단이 단지로. 변하는 한가운데에는 글이 없다. 주제가 바뀔 때마다. 스크롤.',
		role: 'transition',
		device: ['video'],
		topic: 'general',
		at: 0.55,
		span: [0.3, 0.8],
		phoneAt: 0.55
	},
	{
		study: 'r5-emblems-v4',
		n: 3,
		title: '주제 하나가 선 자리 — 건물과 도시의 모형',
		what: '조형은 건물과 도시의 작은 모형이다: 넓은 분포와 좁은 분포 아래의 집 둘, 전선으로 이어진 건물의 무리, 전기 불꽃에서 실온의 집까지 내려가는 계단, 따뜻한 배관과 찬 배관이 잇는 단지, 길을 사이에 둔 두 건물. 자리 잡으면 왼쪽에 주제 이름과 한 줄 · 링크가 들고, 머무는 동안 조형이 조금씩 움직인다(불빛이 숨쉬고, 불꽃이 흔들리고, 바람이 흐른다). 주제 다섯이 차례로. 스크롤.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'general',
		at: 2.85,
		span: [0.8, 4.9],
		phoneAt: 2.85
	},
	{
		study: 'r5-emblems-v4',
		n: 4,
		title: '한 줄로 서는 조형 다섯',
		what: '조형의 판이 작아져 줄의 마지막 자리로 가고, 앞의 넷이 차례로 나타난 뒤 이름이 든다. 다섯 조형이 주제의 문이 된다. 스크롤.',
		role: 'section',
		device: ['video', 'layout'],
		topic: 'general',
		at: 5.55,
		span: [4.9, 5.65],
		phoneAt: 5.55
	},
	{
		study: 'r5-emblems-v4',
		n: 5,
		title: '조형을 가까이 본 그림과 읽는 구간',
		what: '왼쪽에 조형을 가까이 본 세로 그림(코일의 핀, 그물의 노드, 단지 아래의 배관), 오른쪽에 연구실 소개 · 최근 논문 넷 · 소식 다섯. 움직임 없이 읽는 구간이다.',
		role: 'list',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 6.6,
		span: [5.65, 8.1],
		phoneAt: 6.63,
		phoneSpan: [5.65, 8.76]
	},
	{
		study: 'r5-emblems-v4',
		n: 6,
		title: '작은 조형이 붙은 주제 목록',
		what: '주제 이름 다섯이 큰 목록으로 서고 줄마다 작은 조형과 한 줄이 붙는다. 이름에 포인터를 올리면 밑줄이 자란다. 그 아래 작은 푸터. 끝.',
		role: 'closing',
		device: ['photo', 'type', 'layout'],
		topic: 'general',
		at: 8.83,
		span: [8.1, 8.83],
		phoneAt: 9.67,
		phoneSpan: [8.76, 9.67]
	},

	// R5 v5 — R5 v4 refined: the second and third forms stand at the others' size, the light moves
	// more while each form rests, the fourth form turns into the fifth without a stray shape, and the
	// close views of the reading part breathe
	{
		study: 'r5-emblems-v5',
		n: 1,
		title: '밝은 바탕의 조형 하나',
		what: '밝은 바탕 가운데 오른쪽에 구리관과 핀으로 이루어진 조형 하나. 서 있는 동안에도 관 안의 빛이 오르내린다. 왼쪽 아래에 여는 문장, 오른쪽 아래에 주제 다섯의 이름. 로드되면.',
		role: 'hero',
		device: ['video'],
		topic: 'general',
		at: 0,
		span: [0, 0.3],
		phoneAt: 0
	},
	{
		study: 'r5-emblems-v5',
		n: 2,
		title: '다음 조형으로 바로 바뀌는 조형',
		what: '조형이 같은 자리 · 같은 카메라에서 다음 주제의 조형으로 바로 바뀐다 — 코일이 분포 둘로, 분포 둘이 건물의 무리로, 무리가 계단으로, 계단이 단지로, 단지가 길을 사이에 둔 두 건물로. 변하는 한가운데에는 글이 없다. 주제가 바뀔 때마다. 스크롤.',
		role: 'transition',
		device: ['video'],
		topic: 'general',
		at: 0.55,
		span: [0.3, 0.8],
		phoneAt: 0.55
	},
	{
		study: 'r5-emblems-v5',
		n: 3,
		title: '주제 하나가 선 자리 — 건물과 도시의 모형',
		what: '조형은 건물과 도시의 작은 모형이다: 넓은 분포와 좁은 분포 아래의 집 둘, 전선으로 이어진 건물의 무리, 전기 불꽃에서 실온의 집까지 내려가는 계단, 따뜻한 배관과 찬 배관이 잇는 단지, 길을 사이에 둔 두 건물. 자리 잡으면 왼쪽에 주제 이름과 한 줄 · 링크가 들고, 머무는 동안 조형이 조금씩 움직인다(불빛이 숨쉬고, 불꽃이 흔들리고, 바람이 흐른다). 주제 다섯이 차례로. 스크롤.',
		role: 'figure',
		device: ['video', 'type'],
		topic: 'general',
		at: 2.85,
		span: [0.8, 4.9],
		phoneAt: 2.85
	},
	{
		study: 'r5-emblems-v5',
		n: 4,
		title: '한 줄로 서는 조형 다섯',
		what: '조형의 판이 작아져 줄의 마지막 자리로 가고, 앞의 넷이 차례로 나타난 뒤 이름이 든다. 다섯 조형이 주제의 문이 된다. 스크롤.',
		role: 'section',
		device: ['video', 'layout'],
		topic: 'general',
		at: 5.55,
		span: [4.9, 5.65],
		phoneAt: 5.55
	},
	{
		study: 'r5-emblems-v5',
		n: 5,
		title: '불빛이 숨쉬는 가까이 본 그림과 읽는 구간',
		what: '왼쪽에 조형을 가까이 본 세로 그림(코일의 핀, 그물의 노드, 단지 아래의 배관), 오른쪽에 연구실 소개 · 최근 논문 넷 · 소식 다섯. 그림 속 불빛이 무대의 조형처럼 6초마다 밝아졌다 어두워진다. 로드되면.',
		role: 'list',
		device: ['photo', 'layout'],
		topic: 'general',
		at: 6.6,
		span: [5.65, 8.1],
		phoneAt: 6.63,
		phoneSpan: [5.65, 8.86]
	},
	{
		study: 'r5-emblems-v5',
		n: 6,
		title: '작은 조형이 붙은 주제 목록',
		what: '주제 이름 다섯이 큰 목록으로 서고 줄마다 작은 조형과 한 줄이 붙는다. 이름에 포인터를 올리면 밑줄이 자란다. 그 아래 작은 푸터. 끝.',
		role: 'closing',
		device: ['photo', 'type', 'layout'],
		topic: 'general',
		at: 8.83,
		span: [8.1, 8.83],
		phoneAt: 9.77,
		phoneSpan: [8.86, 9.77]
	}
];
