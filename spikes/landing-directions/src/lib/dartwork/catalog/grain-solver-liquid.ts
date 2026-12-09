// Elements of the dartwork studies G1 · S1 · L1 and their revisions: footage with field drawings that
// pass on as grains, a field solved live, and one liquid-metal surface.
// Positions were read from the served build (1440×900 and 390×844) on 2026-12-09. G1 and G1 v2 have no
// pinned stage on the phone, so their phone layout is about half as long: every element carries its own
// phone position, and G1's carry their phone range too (the fields stack as bands there; each range runs
// halfway to the neighbouring phone positions). The liquid studies carry a phone position as well,
// since their phone pages run a little longer.
import type { BoardElement } from '../../board/types.js';

export const elements: BoardElement[] = [
	// G1 — five fields on footage; each drawing comes apart into grains that gather into the next
	{
		study: 'grain',
		n: 1,
		title: '격자 영상 위의 여는 문장',
		what: '금속 막대와 구로 짠 격자 영상이 화면을 채우고, 왼쪽 아래에 여는 문장과 한 줄, 버튼 둘이 선다. 그림은 아직 없다. 영상은 저절로 돈다.',
		role: 'hero',
		device: ['video', 'type'],
		topic: 'general',
		at: 0,
		span: [0, 0.7],
		phoneAt: 0,
		phoneSpan: [0, 0.5]
	},
	{
		study: 'grain',
		n: 2,
		title: '영상 위에 바로 놓인 머리줄',
		what: '띠 없이 영상 위에 바로 놓인 한 줄 머리줄 — 왼쪽에 워드마크, 오른쪽에 Fields · About · Works와 바탕색으로 채운 Contact 알약. 페이지 끝까지 화면 위에 고정되고, 좁은 화면에서는 메뉴 버튼 하나로 접힌다.',
		role: 'nav',
		device: ['layout', 'type'],
		topic: 'general',
		at: 5.85,
		phoneAt: 2.6
	},
	{
		study: 'grain',
		n: 3,
		title: '격자에 붙들리는 분자',
		what: '왼쪽 밖에서 들어온 입자가 그림 자리로 모이며 여는 문장이 분야 이름으로 바뀐다. 격자 영상 위로 기체가 들어와 호박색 분자는 구멍에 붙들리고 옅은 분자는 지나간다. 스크롤, 머무는 동안 저절로.',
		role: 'figure',
		device: ['video', 'dots'],
		topic: 'molecular',
		at: 1.75,
		span: [0.85, 2.2],
		phoneAt: 1.0,
		phoneSpan: [0.5, 1.2]
	},
	{
		study: 'grain',
		n: 4,
		title: '입자로 풀려 다음 그림으로',
		what: '앞 분야의 그림이 왼쪽부터 입자 수천 개로 풀려 화면을 건너 다음 분야의 그림 자리로 모이고, 그동안 영상은 어두워졌다가 다음 영상으로 밝아진다. 분야 사이 넷이 모두 이 방식이고, 휴대폰에서는 전환 없이 분야마다 띠가 쌓인다. 스크롤.',
		role: 'transition',
		device: ['dots', 'video'],
		topic: 'general',
		at: 2.62,
		span: [2.2, 3.35],
		phoneAt: 1.4,
		phoneSpan: [1.2, 1.58]
	},
	{
		study: 'grain',
		n: 5,
		title: '달궈지는 열교환기',
		what: '해 질 녘 열교환기 영상 위로 뜨거운 흐름과 찬 흐름이 지나며 금속이 달궈지고, 네 포트에 온도가 적힌다. 머무는 동안 저절로.',
		role: 'figure',
		device: ['video', 'lines'],
		topic: 'heat',
		at: 3.8,
		span: [2.78, 4.25],
		phoneAt: 1.75,
		phoneSpan: [1.58, 2.18]
	},
	{
		study: 'grain',
		n: 6,
		title: '풍력 단지 앞의 예측 띠',
		what: '바다 위 풍력 단지 영상 위에 지금까지의 측정선이 오고, 그 앞으로 범위를 가진 예측 띠가 뻗는다. 새 측정이 들어올 때마다 띠가 다시 붙는다. 머무는 동안 저절로.',
		role: 'figure',
		device: ['video', 'chart'],
		topic: 'uncertainty',
		at: 5.85,
		span: [4.83, 6.3],
		phoneAt: 2.6,
		phoneSpan: [2.18, 3.03]
	},
	{
		study: 'grain',
		n: 7,
		title: '건물에서 건물로 건너가는 학습',
		what: '위에서 본 건물 단지 영상 위에서 기록이 있는 건물마다 작은 선 그래프가 서고, 배운 것이 호를 따라 기록이 없는 건물로 건너가 예측선이 자리 잡는다. 머무는 동안 저절로.',
		role: 'figure',
		device: ['video', 'chart'],
		topic: 'ml',
		at: 7.9,
		span: [6.88, 8.35],
		phoneAt: 3.45,
		phoneSpan: [3.03, 3.9]
	},
	{
		study: 'grain',
		n: 8,
		title: '탱크 수위 옆의 계획 경로',
		what: '저장 탱크 둘과 설비 영상 위에 탱크의 수위가 표시되고, 그 오른쪽으로 앞으로 몇 시간의 계획 경로와 조작이 두 한계 선 사이에 놓인다. 머무는 동안 저절로.',
		role: 'figure',
		device: ['video', 'chart'],
		topic: 'control',
		at: 9.95,
		span: [8.93, 10.4],
		phoneAt: 4.35,
		phoneSpan: [3.9, 4.78]
	},
	{
		study: 'grain',
		n: 9,
		title: '흩어진 뒤 올라오는 활자 면',
		what: '마지막 그림이 입자로 오른쪽 위로 흩어지고 영상이 바탕색으로 내려간 뒤, 활자만 있는 면이 무대 위로 올라온다 — 큰 문장 하나, 가는 선으로 나뉜 세 걸음, 오픈소스 도구 둘. 스크롤.',
		role: 'section',
		device: ['type', 'layout'],
		topic: 'general',
		at: 12.3,
		span: [10.4, 12.6],
		phoneAt: 5.2,
		phoneSpan: [4.78, 5.78]
	},
	{
		study: 'grain',
		n: 10,
		title: '연락 문장과 메일 주소',
		what: '바탕색 위에 연락 문장 두 줄과 메일 주소, 응답 기간이 서고 맨 아래에 바닥글이 붙는다. 끝까지 내리면 선다.',
		role: 'closing',
		device: ['type'],
		topic: 'general',
		at: 12.98,
		span: [12.6, 12.98],
		phoneAt: 6.36,
		phoneSpan: [5.78, 6.36]
	},

	// G1 v2 — the five fields take turns on the first screen and stand side by side under the last
	{
		study: 'grain-v2',
		n: 1,
		title: '스스로 넘어가는 다섯 분야',
		what: '맨 위에서 다섯 분야의 영상과 그림이 몇 초씩 머물며 입자로 차례로 넘어가고, 왼쪽 아래에 지금 분야의 이름과 여는 문장, 한 줄, 버튼 둘이 선다. 스크롤을 시작하면 문장이 사라지고 보이던 분야에서 첫 분야로 넘어간다. 원본 G1-1과 달리 격자 영상 하나에 머물지 않는다. 저절로.',
		role: 'hero',
		device: ['video', 'dots'],
		topic: 'general',
		at: 0,
		span: [0, 0.7],
		phoneAt: 0
	},
	{
		study: 'grain-v2',
		n: 2,
		title: '머리줄의 멈춤 기호',
		what: '머리줄의 워드마크와 링크 사이에 멈춤 기호 하나가 있어, 누르면 여는 화면의 차례와 영상, 그림의 시계가 모두 서고 다시 누르면 이어진다. 머리줄 밑으로 옅은 그늘이 깔린다. 원본 G1-2와 달리 이 조작부가 더해졌다. 포인터.',
		role: 'nav',
		device: ['layout'],
		topic: 'general',
		at: 7.85,
		phoneAt: 3.6
	},
	{
		study: 'grain-v2',
		n: 3,
		title: '열 저장 계획과 비용 막대',
		what: '저장 탱크 영상 위에서 저장된 열의 높이부터 오른쪽으로 앞으로 서른 시간의 계획 곡선과 충전 띠가 두 한계 사이에 놓이고, 오른쪽 아래에 고정 규칙과 견준 에너지 비용 막대가 함께 자란다. 원본 G1-8과 달리 계획이 저장량의 곡선이고 비용 비교가 붙는다. 머무는 동안 저절로.',
		role: 'figure',
		device: ['video', 'chart'],
		topic: 'control',
		at: 9.9,
		span: [8.9, 10.37],
		phoneAt: 4.3
	},
	{
		study: 'grain-v2',
		n: 4,
		title: '글 면이 걷히며 선 다섯 띠',
		what: '불투명한 글 면이 위로 걷히면 그 밑에 있던 마지막 화면이 드러난다 — 연락 문장과 메일, 다섯 분야의 장면을 들여다보는 세로 띠 다섯(띠 안에서 영상과 그림이 돈다), 바닥글. 띠마다 그 분야로 가는 링크다. 원본 G1-10과 달리 활자만 있는 끝이 아니다. 스크롤.',
		role: 'closing',
		device: ['video', 'layout'],
		topic: 'general',
		at: 13.32,
		span: [12.32, 13.32],
		phoneAt: 6.75
	},

	// S1 — one field solved live, handing each problem's answer to the next
	{
		study: 'solver',
		n: 1,
		title: '평형을 이룬 따뜻한 장',
		what: '어두운 바탕 오른쪽에 따뜻한 곳과 찬 곳 열한 군데가 평형을 이룬 둥근 장이 고른 간격의 가는 선으로 새겨져 있고, 왼쪽에 제목과 한 줄, 버튼 둘이 선다. 포인터를 가져가면 따뜻한 곳이 하나 더 생기고 장이 다시 가라앉는다. 포인터.',
		role: 'hero',
		device: ['lines'],
		topic: 'general',
		at: 0,
		span: [0, 0.5]
	},
	{
		study: 'solver',
		n: 2,
		title: '왼쪽에 머무는 주제 목록',
		what: '고정 구간 동안 화면 왼쪽에 다섯 주제의 이름이 세로로 머물고 지금 주제만 밝게 켜지며, 그 아래에 지금 주제의 한 줄이 선다. 휴대폰에서는 지금 주제의 이름만 위에 선다. 스크롤.',
		role: 'nav',
		device: ['type'],
		topic: 'general',
		at: 1.4
	},
	{
		study: 'solver',
		n: 3,
		title: '식으며 서는 이온 격자',
		what: '앞 장면의 원천 자리에서 생긴 알갱이 스물넷이 밀고 당기며 떠돌다, 스크롤에 따라 식어 따뜻한 것과 찬 것이 번갈아 놓인 격자가 된다. 포인터로 알갱이를 민다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'molecular',
		at: 1.25,
		span: [0.68, 1.68]
	},
	{
		study: 'solver',
		n: 4,
		title: '앞 해를 넘겨받는 장',
		what: '장이 끊기지 않은 채 다음 문제를 넘겨받는다 — 알갱이 몇이 관이 되어 흐름이 들고, 데워진 흐름이 다음 주제의 첫 짐작이 되는 식으로 앞 문제의 해가 다음 문제의 출발점이 된다. 넘어가는 동안 두 문제가 함께 돌며 섞인다. 스크롤.',
		role: 'transition',
		device: ['lines'],
		topic: 'general',
		at: 1.85,
		span: [1.68, 2.02]
	},
	{
		study: 'solver',
		n: 5,
		title: '관 뒤로 끌리는 열의 결',
		what: '장 안에 둥근 관 여럿이 서고, 흐름이 빨라지며 관 둘레의 온기와 냉기가 오른쪽으로 긴 결로 끌린다. 포인터를 대면 따뜻한 관이 하나 더 생긴다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'heat',
		at: 2.25,
		span: [1.85, 2.53]
	},
	{
		study: 'solver',
		n: 6,
		title: '단서로 모이는 면',
		what: '흐릿하던 면 위에 작은 단서 점이 찍히고, 단서가 늘수록 면이 한 모양으로 모인다. 포인터 자리에 단서가 하나 더 놓인다. 스크롤.',
		role: 'figure',
		device: ['lines', 'dots'],
		topic: 'uncertainty',
		at: 3.1,
		span: [2.7, 3.38]
	},
	{
		study: 'solver',
		n: 7,
		title: '점들 사이에 서는 이음매',
		what: '면이 따뜻한 편과 찬 편으로 갈리고 표본 점이 찍히며, 표본이 늘수록 두 편의 경계가 점들 사이로 자리를 잡는다. 포인터 자리에 표본이 하나 더 놓인다. 스크롤.',
		role: 'figure',
		device: ['lines', 'dots'],
		topic: 'ml',
		at: 3.95,
		span: [3.55, 4.23]
	},
	{
		study: 'solver',
		n: 8,
		title: '고른 띠로 가라앉는 막',
		what: '장이 출렁이는 막이 되고, 되먹임이 세지며 출렁임이 고른 줄무늬 띠로 가라앉는다. 밀린 자리만 밝게 패였다가 돌아온다. 포인터로 막을 민다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'control',
		at: 4.9,
		span: [4.4, 5.35]
	},
	{
		study: 'solver',
		n: 9,
		title: '물러난 장 옆의 걸음과 도구',
		what: '장이 오른쪽으로 물러나 어두워지고, 왼쪽에 큰 문장 하나, 이어서 가는 선으로 나뉜 세 걸음과 오픈소스 도구 둘이 지나간다. 스크롤.',
		role: 'section',
		device: ['type', 'layout'],
		topic: 'general',
		at: 6.4,
		span: [5.35, 6.99]
	},
	{
		study: 'solver',
		n: 10,
		title: '원천 하나만 남은 빈 장',
		what: '줄무늬가 풀려 장이 다시 열리고, 왼쪽에 닫는 말과 메일 주소가 선다. 장에는 따뜻한 원천 하나만 느리게 떠돌고, 포인터를 대면 그 자리가 원천이 된다. 포인터.',
		role: 'closing',
		device: ['lines', 'type'],
		topic: 'general',
		at: 7.29,
		span: [6.99, 7.29]
	},

	// S1 v2 — a different problem solved live for each field, drawn as matter in light (nearly all new)
	{
		study: 'solver-v2',
		n: 1,
		title: '빛을 받는 봉우리 열둘',
		what: '오른쪽에 따뜻한 봉우리와 찬 봉우리 열두 군데가 윤기 있는 몸처럼 솟아 왼쪽 위의 빛을 받고, 얇은 단으로 깎인 벽이 빛과 그늘로 나뉜다. 포인터를 대면 따뜻한 곳이 생기고 누르면 그 자리에 물결이 인다. 원본 S1-1과 달리 가는 선의 새김이 아니라 빛을 받는 표면이다. 포인터.',
		role: 'hero',
		device: ['lines'],
		topic: 'general',
		at: 0,
		span: [0, 0.3]
	},
	{
		study: 'solver-v2',
		n: 2,
		title: '왼쪽 아래 주제 이름 줄',
		what: '지금 주제의 이름이 큰 제목으로 서고, 왼쪽 아래(휴대폰은 위)에 다섯 주제의 이름이 작게 한 줄로 놓여 지금 주제에만 밑줄이 그어진다. 원본 S1-2와 달리 세로 목록이 아니다. 스크롤.',
		role: 'nav',
		device: ['type'],
		topic: 'general',
		at: 1.95
	},
	{
		study: 'solver-v2',
		n: 3,
		title: '보라·청록의 벌집 격자',
		what: '화면 오른쪽을 채운 보라·청록 원자들이 떨리다가, 스크롤에 따라 떨림이 잦아들며 자리를 잡고 결합선으로 이어진 벌집 격자가 선다. 몇 자리는 비어 있다. 포인터로 원자를 민다. 스크롤.',
		role: 'figure',
		device: ['dots', 'lines'],
		topic: 'molecular',
		at: 0.95,
		span: [0.5, 1.15]
	},
	{
		study: 'solver-v2',
		n: 4,
		title: '화면을 건너는 경계',
		what: '다음 장면이 화면을 건너는 경계 뒤에서 들어온다 — 가운데에서 번지는 원, 바닥에서 오르는 선, 옆에서 밀려오는 선. 건너는 동안 두 장면이 함께 돈다. 원본 S1-4와 달리 앞 장면의 해를 넘겨받지 않는다. 스크롤.',
		role: 'transition',
		device: ['lines'],
		topic: 'general',
		at: 1.35,
		span: [1.15, 1.55]
	},
	{
		study: 'solver-v2',
		n: 5,
		title: '달궈진 막대 위 불기둥',
		what: '바닥의 달궈진 막대 다섯에서 숯빛부터 금빛까지 타는 열기둥이 말리며 오르고, 스크롤에 따라 막대가 더 달궈져 기둥이 높아진다. 포인터를 대면 달궈진 막대가 하나 더 생긴다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'heat',
		at: 1.8,
		span: [1.35, 2.0]
	},
	{
		study: 'solver-v2',
		n: 6,
		title: '안개 속에서 또렷해지는 고리',
		what: '푸른 안개 위에 단서 점이 놓이고, 단서가 늘수록 단서가 있는 구간부터 고리가 한 구간씩 또렷해진다. 포인터를 대면 단서가 하나 생기고 누르면 남는다. 스크롤.',
		role: 'figure',
		device: ['dots', 'lines'],
		topic: 'uncertainty',
		at: 2.65,
		span: [2.2, 2.85]
	},
	{
		study: 'solver-v2',
		n: 7,
		title: '앞선 시도가 남는 소용돌이',
		what: '장미·황동색 두 갈래 소용돌이에 빛의 고리가 지날 때마다 꼴이 잡히고, 위쪽에 앞선 시도 셋이 작게 남는다. 뒤쪽에서는 배운 꼴이 다른 자리에 한 번에 선다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'ml',
		at: 3.5,
		span: [3.05, 3.7]
	},
	{
		study: 'solver-v2',
		n: 8,
		title: '관문 사이로 돌아오는 물줄기',
		what: '바다 유리색 물줄기 하나가 화면을 가로지르며 작은 점으로 표시된 관문 사이를 지나도록 붙들리고, 돌풍에 밀려도 금세 되돌아온다. 포인터로 물줄기를 밀고 누르면 돌풍이 인다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'control',
		at: 4.5,
		span: [3.9, 5.0]
	},
	{
		study: 'solver-v2',
		n: 9,
		title: '봉우리가 돌아오는 끝 화면',
		what: '물러나 있던 물줄기가 가운데에서 번지는 원 뒤로 사라지고 따뜻한·찬 봉우리가 돌아오며, 원천 다섯이 느리게 떠돈다. 왼쪽에 닫는 말과 메일 주소. 원본 S1-10과 달리 원천이 하나가 아니다. 포인터.',
		role: 'closing',
		device: ['lines', 'type'],
		topic: 'general',
		at: 7.02,
		span: [6.4, 7.02]
	},

	// L1 — one liquid-metal surface that becomes a different state for each field
	{
		study: 'liquid',
		n: 1,
		title: '수평선까지 펼친 금속 바다',
		what: '화면 전체가 수평선까지 이어진 수은빛 금속 표면이고, 사방에서 오는 긴 물결이 겹쳐 발밑으로 흘러온다. 왼쪽에 여는 제목과 한 줄, 버튼 둘이 표면 위에 바로 놓인다. 포인터가 지나간 자리에서 물결이 퍼진다. 포인터.',
		role: 'hero',
		device: ['lines', 'type'],
		topic: 'general',
		at: 0,
		span: [0, 0.72],
		phoneAt: 0
	},
	{
		study: 'liquid',
		n: 2,
		title: '결정립으로 얼어붙은 면',
		what: '표면이 결정립마다 방향이 다른 원자 배열로 얼어붙고, 스크롤에 따라 결정립이 하나씩 얼어 원자 줄이 선다. 스크롤.',
		role: 'figure',
		device: ['dots'],
		topic: 'molecular',
		at: 1.45,
		span: [0.72, 1.67],
		phoneAt: 1.45
	},
	{
		study: 'liquid',
		n: 3,
		title: '수평선에서 밀려오는 물마루',
		what: '물마루 하나가 수평선에서 발밑으로 밀려와 지나가고, 그 뒤의 표면은 다음 분야의 상태가 되어 있다. 글은 물마루가 닿기 전에 사라지고 지나간 뒤에 나타난다. 모든 장면 사이가 이 방식이다. 스크롤.',
		role: 'transition',
		device: ['lines'],
		topic: 'general',
		at: 1.6,
		span: [1.48, 1.86],
		phoneAt: 1.6
	},
	{
		study: 'liquid',
		n: 4,
		title: '호박색 대류 셀',
		what: '표면이 가운데서 솟고 가장자리로 가라앉는 다각형 셀 무늬가 되고, 온도 차가 커질수록 셀 가운데는 호박색, 가장자리는 청회색으로 물든다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'heat',
		at: 2.4,
		span: [1.67, 2.62],
		phoneAt: 2.4
	},
	{
		study: 'liquid',
		n: 5,
		title: '한 점으로 모이는 동심원',
		what: '여러 곳에서 퍼지던 동심원 파문이 스크롤에 따라 한 점으로 모이고, 그 둘레가 잔잔한 거울이 된다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'uncertainty',
		at: 3.3,
		span: [2.62, 3.57],
		phoneAt: 3.3
	},
	{
		study: 'liquid',
		n: 6,
		title: '지형을 내려가는 빛줄기',
		what: '면이 굵은 조각에서 잘게 나뉘다 매끈한 골짜기 지형이 되고, 밝은 줄기 하나가 경사를 따라 낮은 곳으로 내려가 바닥에 고인다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'ml',
		at: 4.25,
		span: [3.57, 4.52],
		phoneAt: 4.25
	},
	{
		study: 'liquid',
		n: 7,
		title: '거친 물 사이의 잔잔한 길',
		what: '거친 물결 사이로 잔잔한 길 하나가 수평선 쪽으로 뻗고, 처음에 좌우로 흔들리던 길이 스크롤에 따라 곧게 잡히며 길어진다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'control',
		at: 5.2,
		span: [4.52, 5.47],
		phoneAt: 5.2
	},
	{
		study: 'liquid',
		n: 8,
		title: '정렬되는 물결과 세 걸음',
		what: '엇갈린 물결이 방향과 파장을 맞춰 한 방향의 고른 물결 열이 되고, 그동안 문장 하나 아래 세 걸음이 차례로 밝아진다. 이어 물결이 낮고 긴 너울로 내려앉고 그 위에 오픈소스 도구 둘이 놓인다. 스크롤.',
		role: 'section',
		device: ['lines', 'type'],
		topic: 'general',
		at: 6.15,
		span: [5.47, 7.22],
		phoneAt: 6.15
	},
	{
		study: 'liquid',
		n: 9,
		title: '물방울이 떨어지는 고요한 면',
		what: '너울이 멎은 거울 같은 면에 물방울이 가끔 떨어져 파문이 퍼지고 수평선이 밝다. 왼쪽에 닫는 말과 메일 주소, 아래에 바닥글. 포인터가 닿은 자리에서도 파문이 퍼진다. 저절로.',
		role: 'closing',
		device: ['lines', 'type'],
		topic: 'general',
		at: 7.64,
		span: [7.22, 7.64],
		phoneAt: 7.75
	},

	// L1 v2 — liquid metal that draws a different subject for each field
	{
		study: 'liquid-v2',
		n: 1,
		title: '들어오자 떨어지는 물방울',
		what: '원본 L1-1과 같은 금속 바다에, 들어오자마자 물방울 하나가 떨어져 파문이 퍼진다. 빛이 오른쪽에서 들어와 글 반대편이 밝다. 포인터가 지나간 자리와 누른 자리에서 물결이 퍼진다. 로드되면, 포인터.',
		role: 'hero',
		device: ['lines', 'type'],
		topic: 'general',
		at: 0,
		span: [0, 0.72],
		phoneAt: 0
	},
	{
		study: 'liquid-v2',
		n: 2,
		title: '크롬 구슬의 벌집 격자',
		what: '얼음빛 조명 아래 크롬 구슬과 막대가 벌집으로 이어진 격자가 표면에서 솟고, 스크롤에 따라 가운데서 바깥으로 구슬이 솟고 결합이 이웃에 닿는다. 원본 L1-2와 달리 판 위의 무늬가 아니라 솟은 입체다. 스크롤.',
		role: 'figure',
		device: ['wire3d'],
		topic: 'molecular',
		at: 1.45,
		span: [0.72, 1.67],
		phoneAt: 1.45
	},
	{
		study: 'liquid-v2',
		n: 3,
		title: '스스로 빛나는 쇳물 셀',
		what: '한 자리에서 달궈진 쇳물이 대류 셀로 번지고, 셀 가운데가 흰 노랑까지 빛나며 닿지 않은 쪽은 붉게 식어 어둡다. 스크롤에 따라 열이 수평선 쪽으로 번진다. 원본 L1-4와 달리 셀 자체가 빛난다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'heat',
		at: 2.4,
		span: [1.67, 2.62],
		phoneAt: 2.4
	},
	{
		study: 'liquid-v2',
		n: 4,
		title: '김 서린 거울 속의 고리',
		what: '흐릿한 빛 뭉치가 가운데부터 걷히며 또렷한 빛의 고리 하나와 그 위의 점 다섯이 된다. 포인터로 김을 닦을 수 있다. 원본 L1-5와 달리 파문이 아니라 스스로 빛나는 고리다. 스크롤.',
		role: 'figure',
		device: ['lines', 'dots'],
		topic: 'uncertainty',
		at: 3.3,
		span: [2.62, 3.57],
		phoneAt: 3.3
	},
	{
		study: 'liquid-v2',
		n: 5,
		title: '정확해지는 다섯 번의 시도',
		what: '같은 형태를 다섯 번 만든 금속 덩어리가 줄지어 솟는다 — 먼 것은 거친 덩어리, 가까울수록 면이 서고 마지막은 정확히 깎였다. 끝에 다른 자리에 같은 형태 둘이 한 번에 선다. 원본 L1-6과 달리 지형이 아니라 깎인 형태의 줄이다. 스크롤.',
		role: 'figure',
		device: ['wire3d'],
		topic: 'ml',
		at: 4.25,
		span: [3.57, 4.52],
		phoneAt: 4.25
	},
	{
		study: 'liquid-v2',
		n: 6,
		title: '물을 가르는 구슬과 자국',
		what: '거친 물을 가르는 구슬 하나 뒤로 자국이 처음에 크게 흔들렸다가 곧아지고, 구슬 앞의 물은 수평선까지 미리 잔잔해진다. 원본 L1-7과 달리 길을 내는 구슬이 있다. 스크롤.',
		role: 'figure',
		device: ['lines'],
		topic: 'control',
		at: 5.2,
		span: [4.52, 5.47],
		phoneAt: 5.2
	}
];
