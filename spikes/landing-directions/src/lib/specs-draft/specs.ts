// Draft: the spec of each study — type, colour, layout, motion, effects and technique — read from the
// study's code (the code wins where its note says otherwise). Term ids are from terms.ts, or from
// terms-proposed.ts where terms.ts has no fitting name. Spans are in screens at 1440×900; `n` is the
// board element (round8.ts, round7v2.ts) the step belongs to.
import type { StudySpec } from './types.js';

export const specs: StudySpec[] = [
	// ── B4 ─────────────────────────────────────────────────────────────────────────────────────
	{
		study: 'b4-footage',
		oneLine:
			'고정 카메라로 찍은 새벽 설비의 실사 위로 머리카락 굵기의 흰 지시선 셋이 사물에 붙고, 컷이 바뀌어도 선은 제자리에서 새 사물로 옮겨 붙는다.',
		fonts: [
			{
				family: 'Onest',
				weights: '400·500',
				role: '사람의 말 — 여는 문장, 컷마다 한 줄, 문, 내비, 푸터(워드마크만 500)',
				css: "'Onest Variable', system-ui, -apple-system, 'Segoe UI', sans-serif"
			},
			{
				family: 'Archivo',
				weights: '500',
				axes: 'wdth 82',
				role: '사물의 이름 — 괘선 위에 얹힌 설비 이름(14px)',
				css: "'Archivo Variable', 'Arial Narrow', system-ui, sans-serif",
				fvs: "'wdth' 82"
			}
		],
		colors: [
			{ hex: '#10151a', name: '바탕', role: '페이지와 판 뒤의 바탕' },
			{ hex: '#f4f1ec', name: '글', role: '제목·이름·링크' },
			{
				hex: '#b7c0cc',
				name: '둘째 글',
				role: '소속, 문 아래 분야 한 줄, 컷 이름'
			},
			{ hex: '#f7f5f1', name: '선', role: '지시선·끝점·고리, 문 위의 괘선' },
			{ hex: '#e6c9a3', name: '강조', role: '포커스 링에만' },
			{ hex: '#f4f1ec29', name: '괘선', role: '푸터 위의 구분선' }
		],
		layout: [
			{
				what: '풀블리드 실사 한 컷이 화면을 채우고 카드·판·구역 배경이 없다. 고정 무대 하나에서 스크롤이 컷을 넘긴다.',
				terms: ['pin', 'scrollytelling']
			},
			{
				what: '넓은 화면은 글을 왼쪽 3분의 1의 어두운 자리에 두고, 휴대폰은 위의 하늘과 아래의 바닥에 둔다.',
				terms: []
			},
			{
				what: '왼쪽의 괘선 셋이 처음부터 끝까지 제자리에 있고, 괘선마다 그림 속으로 이어져 45°로 한 번 꺾인 뒤 사물 위의 한 점에서 끝난다. 이름은 괘선 위에 도면 글씨처럼 얹힌다.',
				terms: ['leader-line']
			},
			{
				what: '오른쪽 아래에는 지금 컷의 이름과 눈금 넷만 있다. 번호·라벨·화살표가 없다.',
				terms: []
			},
			{
				what: '끝은 괘선 하나와 여는 문장과 같은 크기의 문 하나, 그 아래 분야 한 줄이고, 푸터는 마지막 고정 화면 안에서 올라온다.',
				terms: ['pin']
			}
		],
		sequence: [
			{
				span: [0, 3.6],
				what: '컷마다 판이 스크롤에 묶여 1.00배에서 1.05배(휴대폰 1.10배)로 천천히 밀려 들어오며 옆으로 흐르고, 선 끝은 판과 같은 식으로 계산돼 늘어나며 사물을 놓지 않는다. 판 위에서는 김·구름·물결만 영상으로 늘 움직인다.',
				terms: ['ken-burns', 'scrub', 'cinemagraph', 'ambient']
			},
			{
				n: 1,
				span: [0, 0.8],
				what: '진입 0.9초 뒤 첫 선이 냉각탑 팬 테두리까지 0.76초에 그려지고 붙는 순간 고리가 한 번 퍼진다. 스크롤이 0.14·0.30을 지나면 둘째·셋째 선이 밸브 핸들과 배관 윗면에 붙고, 0.56에서 첫 선이 김으로 건너가며 이름이 굴러 바뀐다.',
				terms: ['draw-on', 'ping', 'scroll-trigger', 'text-swap', 'leader-line']
			},
			{
				n: 2,
				span: [0.8, 1.4],
				what: '0.9를 지나면 컷이 시간으로 돈다. 글이 0.22초에 꺼지고 선 끝이 0.88초에 걸쳐 배기통·외피·불 켜진 방으로 건너가며 이름이 굴러 바뀌고, 0.17초 뒤 판이 0.46초 크로스페이드로 넘어와 2% 크게 들어왔다가 1.3초에 가라앉으며, 새 문장은 0.42초 뒤 10px 아래에서 떠오른다.',
				terms: ['scroll-trigger', 'crossfade', 'text-swap', 'fade-up', 'easing']
			},
			{
				n: 3,
				span: [1.6, 2.6],
				what: '1.8에서 같은 방식으로 기계실 컷이 넘어오고 선 셋이 환수 입상관·순환 펌프·공급 헤더에 붙는다. 2.1에서 둘째 선이 옆 펌프로, 2.4에서 첫 선이 옆 입상관으로 건너가며 이름이 Return riser에서 Supply riser로 굴러 바뀐다.',
				terms: ['scroll-trigger', 'crossfade', 'leader-line', 'text-swap']
			},
			{
				span: [2.7, 3.0],
				what: '2.7에서 젖은 거리 컷으로 넘어가고, 선 둘이 가로등과 지역난방 맨홀에 붙는다(가운데 줄은 걷힌다). 맨홀에서 김이 오른다.',
				terms: ['scroll-trigger', 'crossfade', 'leader-line', 'cinemagraph']
			},
			{
				n: 4,
				span: [3.0, 3.6],
				what: '3.0을 지나면 선이 모두 끝에서부터 0.42초에 걷히고, 괘선 하나가 왼쪽에서 1초에 그어진 뒤 문 ‘Read the research’와 분야 한 줄이 떠오른다. 3.4에서 푸터가 바닥에서 떠오르고 문은 그 높이만큼 들린다.',
				terms: ['scroll-trigger', 'draw-on', 'fade-up']
			}
		],
		effects: [
			{
				what: '또렷한 정지 그림 위에 같은 컷의 짧은 영상을 움직임 마스크로 겹쳐, 김·구름·유리 반사·물결만 움직이고 쇠와 콘크리트의 가장자리는 정지 그림 그대로다.',
				terms: ['cinemagraph'],
				clip: { at: 0.7, area: [0.5, 0, 0.5, 0.34] }
			},
			{
				what: '영상은 끝과 처음을 녹여 이은 짧은 반복이라 이음매가 보이지 않는다.',
				terms: ['loop'],
				clip: { at: 2.85, area: [0.62, 0.22, 0.19, 0.48] }
			},
			{
				what: '네 컷을 같은 새벽 날씨·같은 렌즈·같은 색으로 맞추고, 영상의 색은 채널별 이득과 오프셋으로 정지 그림에 맞췄다.',
				terms: ['color-grade'],
				clip: { at: 0.7 }
			},
			{
				what: '위·왼쪽·아래 가장자리를 어두운 선형 그러데이션으로 눌러 내비와 글 뒤를 조용하게 한다(흐림 없음).',
				terms: ['scrim'],
				clip: { at: 0.7, area: [0, 0, 0.52, 1] }
			},
			{
				what: '지시선은 1px 흰 선 아래에 3px의 옅은 어두운 받침을 깔아 밝은 하늘 위에서도 읽히고, 끝점은 반지름 2.6px의 점이며 붙는 순간 고리가 3px에서 13px로 0.62초에 퍼진다.',
				terms: ['leader-line', 'ping'],
				clip: { at: 0.08, to: 0.36, area: [0.04, 0.13, 0.76, 0.62] }
			}
		],
		tech: [
			{
				what: '지시선은 SVG 경로이고, 매 프레임 괘선 → 45° → 사물의 꺾은선을 다시 계산해 stroke-dasharray로 그린 길이만큼 보인다.',
				terms: ['svg-anim', 'draw-on']
			},
			{
				what: '판은 2.7k 정지 그림 <img>와 CSS mask-image로 움직임 마스크를 건 <video>를 한 상자에 겹친 것이고, 캔버스·WebGL은 쓰지 않는다.',
				terms: ['cinemagraph']
			},
			{
				what: '스크롤 라이브러리 없이 position: sticky로 3.6화면을 고정하고, rAF 루프가 고정 구간의 스크롤 비율로 박자를 고르며 판의 확대·이동에는 110ms 남짓 늦춰 따라가는 값을 쓴다.',
				terms: ['pin', 'scrub', 'scroll-trigger']
			},
			{
				what: '컷의 판은 스택으로 다뤄 보이는 판의 순서를 바꾸지 않고 위의 판만 걷으므로, 크로스페이드 도중에 되돌아가도 바탕색이 비치지 않는다.',
				terms: ['crossfade']
			},
			{
				what: '이름 굴림은 Svelte 전환(105% 밀기와 투명도)이고, 영상은 화면에 있는 컷의 것만 재생하며 다음 컷의 것을 미리 받는다.',
				terms: ['text-swap']
			},
			{
				what: '모션 줄이기와 스크립트 없음에서는 고정 없이 네 컷이 한 화면씩 놓이고 선 셋이 다 그려진 정지 그림만 보이며(영상 없음), 선호가 바뀌면 페이지를 다시 불러온다.',
				terms: ['reduced-motion']
			}
		],
		rules: [
			'흰색은 선·점·글에만, 텅스텐색 강조는 포커스 링에만 쓴다.',
			'Archivo 좁은 폭은 사물의 이름에만, Onest는 사람의 말에만 쓴다. 고정폭과 대문자 변환은 없다.',
			'주석은 흰 머리카락 선과 작은 점뿐이고 판·상자·숫자·좌표를 붙이지 않는다. 선 끝은 이름 붙일 수 있는 사물의 한 부위다.',
			'모서리는 모두 0이고 그림자·흐림이 없다.',
			'움직임은 셋으로 가른다 — 늘 도는 것(영상), 스크롤에 묶인 것(판의 밀려 들어옴), 박자를 넘으면 시간으로 도는 것(선과 컷).'
		]
	},

	// ── H1 v2 ──────────────────────────────────────────────────────────────────────────────────
	{
		study: 'h1-haze-v2',
		oneLine:
			'옅은 안개 속을 카메라가 같은 높이로 옆으로 지나가고 호박빛 빛줄 하나가 설비·창·가로등·배관에 걸리며, 장면은 안개 속에서 먼 것부터 잠기고 가까운 것부터 떠오르며 넘어간다.',
		fonts: [
			{
				family: 'Instrument Sans',
				weights: '400·500',
				role: '제목·문장·문·내비·푸터(워드마크만 500)',
				css: "'Instrument Sans Variable', system-ui, -apple-system, 'Segoe UI', sans-serif"
			},
			{
				family: 'Spline Sans Mono',
				weights: '400',
				role: '10–11px 라벨 — 첫 화면의 기관명, Scroll 안내, 언어 전환',
				css: "'Spline Sans Mono Variable', ui-monospace, 'SFMono-Regular', Menlo, monospace"
			}
		],
		colors: [
			{ hex: '#e6e9f1', name: '안개', role: '풍경의 안개, 캔버스 바탕' },
			{ hex: '#f3f4f5', name: '걷힌 공기', role: '끝 장면과 푸터의 밝은 바탕' },
			{ hex: '#14181c', name: '글', role: '먹 — 제목·문·내비' },
			{ hex: '#3d4650', name: '둘째 글', role: '부제·맺는 문장·문 설명·라벨' },
			{ hex: '#14181c29', name: '선', role: '푸터 괘선, 내비의 짧은 세로선' },
			{ hex: '#fff7e8', name: '빛줄 심', role: '빛줄 가운데의 밝은 심' },
			{ hex: '#ffb060', name: '빛줄', role: '빛줄의 몸' },
			{ hex: '#ffa44e', name: '빛무리', role: '빛줄 둘레의 넓고 옅은 빛' },
			{ hex: '#ffd6a0', name: '마디', role: '빛줄이 사물에 걸린 자리의 고리' },
			{ hex: '#a85a08', name: '포커스', role: '포커스 링에만' }
		],
		layout: [
			{
				what: '고정 무대 하나에 풍경이 화면을 채우고, 페이지가 내려가는 대신 카메라가 하나로 이어진 안개 속을 옆으로 나아간다. 카드·패널·구역 배경이 없다.',
				terms: ['pin', 'scrollytelling']
			},
			{
				what: '화면 가운데 높이에 빛줄이 쉬는 수평선이 있고, 글 섬은 그 위나 아래, 풍경의 빈 곳에 왼쪽과 오른쪽을 번갈아 놓인다.',
				terms: []
			},
			{
				what: '글 뒤에는 판을 대지 않고 안개를 짙게 해 읽히게 한다.',
				terms: ['scrim', 'haze']
			},
			{
				what: '끝 장면에서만 축이 가운데로 바뀌어 맺는 문장·문 Research·설명이 한 세로축에 서고, 빛줄이 문의 밑줄이 된다.',
				terms: []
			},
			{
				what: '오른쪽 아래에 장면 눈금, 아래 가운데에 늘 흐르는 Scroll 안내선이 있고 안내선은 스크롤을 시작하면 사라진다.',
				terms: ['ambient']
			}
		],
		sequence: [
			{
				span: [0, 0.72],
				what: '로드되면 포스터 그림 위로 WebGL 캔버스가 0.7초에 겹쳐 나타나고, 빛줄이 왼쪽에서 1.5초에 그어진 뒤 옥상 설비 쪽으로 왼쪽부터 차례로 휘어 걸리며 마디가 켜진다. 스크롤하면 카메라가 오른쪽으로 흐르며 조금 다가가고, 깊이 지도로 가까운 설비가 먼 것보다 빨리 지난다.',
				terms: [
					'crossfade',
					'draw-on',
					'stagger',
					'ping',
					'truck',
					'dolly',
					'parallax',
					'depth-map',
					'scrub'
				]
			},
			{
				n: 1,
				span: [0.72, 1.08],
				what: '옥상이 먼 것·낮은 것부터 안개에 잠기는 동안 입면의 가까운 창이 먼저 떠오른다. 깊이 지도에 흐르는 구름 결과 높이 기울기를 더한 문턱이 움직이고 두 판이 겹친 자리는 가까운 쪽이 앞에 서며, 빛줄은 잠기는 사물부터 놓고 떠오르는 사물부터 잡는다(1.62–1.98, 2.52–2.88도 같은 방식).',
				terms: ['gradient-wipe', 'depth-map', 'haze', 'noise', 'stagger', 'scrub']
			},
			{
				span: [1.08, 1.62],
				what: '불 켜진 유리 입면을 비스듬히 스쳐 지나가고, 빛줄이 창에서 창으로 위아래로 걸린다. 장면마다 글 섬은 16px 아래에서 떠올랐다가 장면 끝 무렵 위로 옅어지고, 그동안 옆으로 조금 흘러 풍경과 층이 갈린다.',
				terms: ['truck', 'parallax', 'fade-up', 'scrub']
			},
			{
				span: [1.98, 2.52],
				what: '거리 안쪽으로 나아가며 가까운 가로등이 먼 것보다 빨리 커지고, 빛줄이 소실점의 가로등에서 가까운 가로등까지 등에서 등으로 올라온다.',
				terms: ['dolly', 'parallax', 'stagger', 'scrub']
			},
			{
				span: [2.88, 3.42],
				what: '배관을 따라 옆으로 지나가고, 빛줄이 등에서 밸브 손잡이를 거쳐 큰 배관의 윗선을 따라 달린다.',
				terms: ['truck', 'scrub']
			},
			{
				n: 2,
				span: [3.5, 3.85],
				what: '배관이 먼 것부터 잠기는 동안 3.56부터 안개가 밝게 걷히고, 문 글자가 설 자리에 안개가 먼저 모인 뒤 Research가 떠오른다. 빛줄은 수평선에서 문의 밑줄로 내려앉는다(휴대폰은 조금 아래로).',
				terms: ['gradient-wipe', 'haze', 'scrim', 'fade-up', 'scrub']
			},
			{
				span: [3.87, 4.5],
				what: '밝게 걷힌 공기 위에서 빛줄이 양끝에서 가운데 마디로 모이고, 빛점 둘이 꼬리를 끌며 선 위를 계속 달린다. 4.2쯤부터 푸터가 아래의 빈자리로 올라와 겹친다.',
				terms: ['ambient', 'bloom', 'pin']
			}
		],
		effects: [
			{
				what: '안개는 셰이더가 그린 네 겹이 깊이 사이에 끼어 가까운 사물 뒤와 먼 것 앞을 지나고, 바닥 안개와 위쪽의 짙은 띠가 더해진다.',
				terms: ['haze', 'noise', 'depth-map'],
				clip: { at: 2.25 }
			},
			{
				what: '평면 사진을 깊이 지도로 밀어 읽어, 카메라가 옆으로 가거나 다가갈 때 가까운 것이 앞서 움직이고 더 커진다.',
				terms: ['depth-map', 'parallax', 'dolly'],
				clip: { at: 2.9, to: 3.4 }
			},
			{
				what: '빛줄은 넓고 옅은 호박빛 무리에서 밝은 심까지 다섯 겹의 띠로 빛나고, 굵기는 깊이를 따라 가까우면 굵고 멀면 가늘다.',
				terms: ['bloom'],
				clip: { at: 2.25, area: [0.45, 0.03, 0.55, 0.62] }
			},
			{
				what: '사물에 걸린 마디는 둥근 빛무리와 고리이고, 걸리는 순간 고리 하나가 커지며 사라진다.',
				terms: ['ping'],
				clip: { at: 0, to: 0.45, area: [0.5, 0.13, 0.5, 0.47] }
			},
			{
				what: '빛점 둘이 짧은 꼬리를 끌며 빛줄 위를 늘 달리고, 그 속도는 시간과 스크롤을 함께 따른다.',
				terms: ['ambient'],
				clip: { at: 4.0, area: [0, 0.44, 1, 0.12] }
			},
			{
				what: '셰이더가 푸른 기를 45% 덜어 안개를 은회색으로 맞추고, 판마다 노출을 맞춘다.',
				terms: ['color-grade'],
				clip: { at: 3.1 }
			},
			{
				what: '카메라는 늘 아주 느리게 흔들리고, 데스크톱에서는 포인터를 따라 시차가 살짝 돈다.',
				terms: ['ambient', 'parallax'],
				clip: { at: 1.3, area: [0, 0, 0.5, 1] }
			}
		],
		tech: [
			{
				what: 'three.js 전면 사각형 하나에 프래그먼트 셰이더를 걸어 판·깊이 지도·안개를 그리고, 장면 전환 동안에는 판 둘을 한 번에 읽는다.',
				terms: ['webgl-shader', 'depth-map']
			},
			{
				what: '안개 결은 CPU에서 만든 256² 반복 value-noise fBm 텍스처를 서로 비틀어 두 번 읽어 만든다.',
				terms: ['noise']
			},
			{
				what: '빛줄은 Canvas 2D에 centripetal Catmull-Rom 곡선으로 그리고, 그 점은 셰이더와 같은 카메라·깊이 식으로 투영해 사물에서 떨어지지 않는다.',
				terms: ['canvas-2d']
			},
			{
				what: '스크롤 라이브러리 없이 position: sticky 무대(550svh)를 두고, rAF 루프가 스크롤 위치를 지수적으로 늦춰 따라가며 카메라·안개·글을 한 타임라인에서 계산한다.',
				terms: ['pin', 'scrub']
			},
			{
				what: '긴 그러데이션에 계단이 생기지 않게 화소마다 ±0.8/255의 잡음을 더한다.',
				terms: []
			},
			{
				what: '모션 줄이기나 WebGL 없음에서는 고정 없이 다섯 구역이 차례로 놓이고, 판은 같은 구도의 <img>, 빛줄은 구역마다 한 번 그린 정지 그림, 글 뒤 안개는 CSS 방사형 그러데이션이다.',
				terms: ['reduced-motion']
			}
		],
		rules: [
			'호박빛은 빛에만 쓴다 — 빛줄·마디·사진 속 창빛·포커스 링. 글자나 버튼 바탕에는 쓰지 않는다.',
			'먹색은 글에만, 안개색은 풍경과 메뉴 패널의 바탕에만 쓴다.',
			'고정폭(Spline Sans Mono)은 10–11px 대문자 라벨에만 쓴다.',
			'제목은 굵기 400이고 위계는 크기·여백·자간으로 낸다.',
			'모서리는 0이고(첫 화면의 작은 빛점만 둥글다) 그림자가 없다.'
		]
	},

	// ── D4 ─────────────────────────────────────────────────────────────────────────────────────
	{
		study: 'd4-depthdots',
		oneLine:
			'밤 사진이 고운 색점의 구름으로 풀리고 카메라가 그 깊이 속을 같은 높이로 지나가며, 장면 사이는 흐르는 점의 띠가 잇는다.',
		fonts: [
			{
				family: 'Archivo',
				weights: '300·400',
				axes: 'wdth 112',
				role: '제목·장면 문장·휴대폰 메뉴(300), 워드마크·문(400)',
				css: "'Archivo Variable', 'IBM Plex Sans Variable', system-ui, sans-serif",
				fvs: "'wdth' 112"
			},
			{
				family: 'IBM Plex Sans',
				weights: '400',
				role: '소개 문장·내비·푸터',
				css: "'IBM Plex Sans Variable', system-ui, -apple-system, 'Segoe UI', sans-serif"
			}
		],
		colors: [
			{ hex: '#02091b', name: '바탕', role: '무대와 페이지의 남흑색 바탕' },
			{ hex: '#f2efe6', name: '글', role: '제목·문장·링크' },
			{ hex: '#a9b6cc', name: '둘째 글', role: '소개 문장·주소' },
			{ hex: '#dc9a3b', name: '강조', role: '포커스 링과 문의 눌림 상태에만' },
			{ hex: '#f2efe699', name: '문 테두리', role: '알약 문의 1px 테두리' },
			{ hex: '#f2efe629', name: '괘선', role: '푸터 위의 구분선' }
		],
		layout: [
			{
				what: '검은 무대에 사진과 점 구름이 화면 끝까지 차고, 고정 무대 하나에서 카메라가 장면을 옮겨 간다.',
				terms: ['pin', 'scrollytelling']
			},
			{
				what: '글은 적고 그림이 크다. 글 섬이 구름의 빈 하늘 쪽으로 자리를 바꾼다(오른쪽 위, 왼쪽 위, 오른쪽 위, 두 지붕선 사이).',
				terms: []
			},
			{
				what: '제목은 넓은 폭(wdth 112)의 가는 300 글자이고, 위계는 크기·여백·색으로 낸다.',
				terms: ['variable-font']
			},
			{
				what: '라벨·번호 없이 장소가 바뀌는 것으로 섹션을 가르고, 장면 사이에는 글 없이 점의 띠만 지나간다.',
				terms: []
			},
			{
				what: '행동은 1px 테두리의 알약 문 하나(Read the research)이고, 가리키면 글색으로 채워진다.',
				terms: []
			}
		],
		sequence: [
			{
				n: 1,
				span: [0, 0.9],
				what: '또렷한 물가 사진이 0.05–0.2에 옅어지며 같은 투영의 점 층이 드러나고, 0.06–0.38에 점이 칸을 덮는 크기에서 고운 크기로 먼 것부터 줄어든다. 이어 카메라가 오른쪽·앞으로 움직이며 가까운 나무의 불빛이 큰 보케 원반이 되어 지나가고, 탑·물·먼 기슭이 시차로 갈라진다.',
				terms: [
					'crossfade',
					'stagger',
					'stippling',
					'point-cloud',
					'truck',
					'dolly',
					'dof',
					'parallax',
					'scrub'
				]
			},
			{
				n: 2,
				span: [1.0, 1.6],
				what: '탑의 불빛에서 점의 띠(64줄 × 3겹의 흐름선)가 흘러나와 카메라 앞을 물결치며 가로지르고, 스크롤을 멈춰도 계속 흐른다. 떠나는 구름은 띠의 출발점 쪽으로 줄어드는 원 안에서 빛이 잦아들고, 다음 구름은 띠가 내리는 곳에서 커지는 원을 따라 빛이 번진다.',
				terms: ['particle-system', 'ambient', 'mask-reveal', 'fly-through', 'scrub']
			},
			{
				n: 3,
				span: [1.6, 4.2],
				what: '카메라가 입면(1.82)과 옥상(3.27) 구름의 원래 시점에 닿는 순간 조리개가 조여져 점이 사진처럼 또렷이 맺히고, 지나가면 다시 깊이로 풀리며 가까운 창과 실외기가 보케가 된다. 그 사이 둘째 띠가 입면에서 옥상으로 흐르고, 글 섬은 14px 아래에서 떠올랐다가 옅어진다.',
				terms: ['fly-through', 'dof', 'point-cloud', 'particle-system', 'fade-up', 'scrub']
			},
			{
				span: [4.2, 4.8],
				what: '셋째 띠가 옥상에서 거리의 젖은 노면으로 흐르고, 4.5에 카메라가 거리 구름에 닿으며 그 구름의 빛이 띠가 내린 곳부터 번진다.',
				terms: ['particle-system', 'fly-through', 'mask-reveal', 'scrub']
			},
			{
				n: 4,
				span: [4.8, 5.52],
				what: '카메라가 4.86에 거리 구름의 원래 시점에서 멈추고, 점이 다시 칸을 덮을 만큼 커진 뒤(4.86–5.08) 사진이 겹쳐 돌아온다(4.98–5.16). 맺는 문장과 문이 떠오르고, 5.3을 지나면 푸터가 고정된 사진의 아랫부분 위로 올라온다.',
				terms: ['hold', 'crossfade', 'fade-up', 'pin']
			}
		],
		effects: [
			{
				what: '점 하나가 색 격자 한 칸의 평균색을 띠고, 어두운 칸은 밝기에 따라 10–100%만 남겨 밝은 곳은 빽빽하고 어두운 하늘은 성기다(초점 맞은 점 지름 2px 안팎).',
				terms: ['stippling'],
				clip: { at: 3.27, area: [0.03, 0.06, 0.62, 0.52] }
			},
			{
				what: '깊이 지도로 점마다 거리를 주어 사진 넷을 한 3D 공간의 점 구름으로 세우고, 구름끼리 오른쪽·앞으로 비켜 놓는다.',
				terms: ['point-cloud', 'depth-map'],
				clip: { at: 0.4, to: 0.95 }
			},
			{
				what: '점마다 초점 밖의 흐림 크기를 계산해 가까운 점은 커지고 흐려지며, 흐린 만큼 솎아 남은 점이 빛을 나눠 갖고 가장자리가 조금 밝은 보케 원반이 된다.',
				terms: ['dof'],
				clip: { at: 3.8, area: [0.5, 0.36, 0.5, 0.64] }
			},
			{
				what: '점 단계에서는 점을 빛처럼 더해 겹친 빛망울이 환해지고, 사진처럼 칸을 덮는 단계에서는 물감처럼 덮는다.',
				terms: ['additive-blend'],
				clip: { at: 2.4, area: [0.36, 0.12, 0.6, 0.55] }
			},
			{
				what: '글 뒤의 밝은 점만 최대 92%까지 누르고(가장자리 64px로 부드럽게), 내비 밑에는 어두운 그러데이션을 깐다.',
				terms: ['scrim'],
				clip: { at: 2.1, area: [0.01, 0.12, 0.33, 0.29] }
			},
			{
				what: '불 켜진 창의 점 일부가 천천히 숨 쉬고, 카메라는 사진이 보이지 않는 동안 아주 작게 흔들리며 데스크톱에서는 포인터를 따라 시차가 생긴다.',
				terms: ['ambient', 'parallax'],
				clip: { at: 1.82, area: [0.4, 0.05, 0.6, 0.75] }
			}
		],
		tech: [
			{
				what: '라이브러리 없이 WebGL2로 점 스프라이트(gl.POINTS)를 그리고, 구름용·띠용 버텍스 셰이더 둘과 프래그먼트 셰이더 하나를 쓴다(데스크톱 구름당 약 23만 점, 띠 7.2만 점).',
				terms: ['webgl-shader', 'particle-system']
			},
			{
				what: '구름은 색 격자(webp)와 깊이 격자(png)를 CPU에서 한 번 읽어 만들고, 지금 장면에 가까운 것부터 하나씩 불러온다.',
				terms: ['point-cloud', 'depth-map']
			},
			{
				what: '띠는 3차 베지어 곡선 두 개를 중심선으로 한 리본을 버텍스 셰이더에서 계산하고, 줄마다 사진에서 고른 따뜻하거나 차가운 색을 싣는다.',
				terms: ['webgl-shader', 'particle-system']
			},
			{
				what: '카메라는 키프레임 사이를 3차 Hermite 곡선으로 잇고, 멈춤 키에서는 접선을 0으로 두어 부드럽게 서고 출발한다.',
				terms: ['easing', 'hold']
			},
			{
				what: '스크롤 라이브러리 없이 position: sticky 무대(6.3화면 + 푸터 높이)를 두고, rAF 루프가 스크롤 위치를 지수적으로 늦춰 따라가며 순수 함수 타임라인으로 모든 값을 정한다.',
				terms: ['pin', 'scrub']
			},
			{
				what: '휴대폰은 렌즈를 옆으로 옮겨(lens shift) 넓은 구름의 일부를 시차 없이 잘라 보인다.',
				terms: []
			},
			{
				what: '모션 줄이기·WebGL2 없음·컨텍스트 손실에서는 고정 없이 사진 넷이 구역마다 놓이고(휴대폰의 넓은 사진은 4:5 틀), 선호가 바뀌면 페이지를 다시 불러온다.',
				terms: ['reduced-motion']
			}
		],
		rules: [
			'강조색은 포커스 링과 문의 눌림 상태에만 쓴다 — 색은 사진 속에 있다.',
			'띠의 호박빛·푸른빛은 사진의 색에서 오고, 버튼·선 같은 화면 장치에는 쓰지 않는다.',
			'점은 제자리에 있고 움직이는 것은 카메라다. 흩어졌다 모이는 연출이 없다.',
			'둥근 모서리는 행동 알약(999px)에만 쓰고, 그림의 가장자리는 각지다.',
			'고정폭 글자와 제목 위의 라벨·번호를 쓰지 않는다.'
		]
	},

	// ── P1 v2 ──────────────────────────────────────────────────────────────────────────────────
	{
		study: 'p1-print-v2',
		oneLine:
			'미색 종이 위에 사진이 한 가지 잉크의 망점 인쇄면으로 찍혀 한 장씩 밀려 들어와 겹치고, 겹친 자리는 정해 둔 보라로 찍힌다.',
		fonts: [
			{
				family: 'Archivo',
				weights: '400·500',
				role: '제목·캡션·문 제목·내비(400), 워드마크(500)',
				css: "'Archivo Variable', system-ui, sans-serif"
			},
			{
				family: 'Spline Sans Mono',
				weights: '400',
				role: '10–11px 라벨 — 기관명, 슬러그(잉크 이름 · 망점 각), 캡션 번호, 문 설명, Scroll, 언어 전환',
				css: "'Spline Sans Mono Variable', ui-monospace, monospace"
			}
		],
		colors: [
			{
				hex: '#F3F1EC',
				name: '종이',
				role: '바탕과 종이 판(셰이더가 결을 더함)'
			},
			{ hex: '#1B1C1F', name: '글', role: '먹 — 모든 글, 문 밑줄, 포커스 링' },
			{ hex: '#5E5B55', name: '둘째 글', role: '라벨·슬러그·푸터 글' },
			{ hex: '#1B1C1F1F', name: '선', role: '내비 아래와 푸터 위의 괘선' },
			{ hex: '#2B40B4', name: '울트라마린', role: '면 A(도시)와 창 안의 망점' },
			{ hex: '#E5553F', name: '코랄', role: '면 B(밸브 매니폴드)' },
			{ hex: '#25262B', name: '먹 잉크', role: '면 C(유리 입면), 창 테두리' },
			{
				hex: '#AEA2EA',
				name: '라일락',
				role: '작은 단색 면 하나와 색 막대 한 칸'
			},
			{
				hex: '#52278A',
				name: '겹침 보라',
				role: '울트라마린과 코랄이 겹친 자리'
			},
			{ hex: '#C43C62', name: '겹침 로즈', role: '코랄과 라일락이 겹친 자리' }
		],
		layout: [
			{
				what: '미색 종이를 넓게 비우고, 직사각형 인쇄면들이 콜라주로 부딪히며 윗변과 아랫변을 같은 선에 맞춘다.',
				terms: []
			},
			{
				what: '첫 화면은 왼쪽의 글 기둥(기관명과 여는 문장)과 오른쪽의 큰 울트라마린 면이고, 글 기둥의 위·아래가 면의 위·아래와 맞는다.',
				terms: []
			},
			{
				what: '면마다 재단 표시와 슬러그가 붙고, 왼쪽 아래에 색 관리 막대 네 칸이 있다.',
				terms: ['printer-marks']
			},
			{
				what: '고정 무대 하나에 면이 한 장씩 밀려 들어오고, 끝에는 종이 판이 올라와 망점 견본을 단 문 카드 둘(Research · Join)을 보인다.',
				terms: ['pin', 'scrollytelling']
			}
		],
		sequence: [
			{
				n: 1,
				span: [0, 0.9],
				what: '첫 칠부터 울트라마린 한 색으로 찍힌 도시가 놓이고 WebGL이 첫 프레임을 그리면 0.45초에 망점 인쇄로 넘어가며, 로드 뒤 1.5초 동안 망점이 고운 상태에서 쉬는 크기로 굵어지고 기관명과 여는 문장이 12px 아래에서 떠오른다. 스크롤하면 망점이 4.6px에서 8px로 굵어지고(0–0.4) 면이 왼쪽 위 콜라주 자리로 줄어 옮겨 가며, 여는 문장은 위로 빠진다.',
				terms: ['halftone', 'crossfade', 'fade-up', 'scrub', 'easing']
			},
			{
				n: 2,
				span: [0.3, 1.62],
				what: '코랄 면 B와 먹 면 C가 오른쪽 밖에서 미끄러져 들어와 넘침 없이 지수 감속으로 앉고, 들어오는 동안 1.55배 굵던 망점이 고와지며 각이 59°에서 제 각(75°·45°)으로 돌고, 앉을 무렵 눌림 띠가 면을 지나간다. 라일락 단색 면은 아래에서(휴대폰은 왼쪽에서) 들어오고, 겹친 자리는 곱하기 대신 잉크 쌍마다 정해 둔 셋째 색(울트라마린 × 코랄 = 보라)으로 망점 굵기와 무관하게 찍힌다.',
				terms: ['easing', 'halftone', 'overprint', 'spot-color', 'scrub']
			},
			{
				span: [0.98, 1.46],
				what: '망점이 8px에서 2.8px로 고와지며 사진이 또렷해지고(0.98–1.38), 맞춤선 두 줄이 왼쪽에서 그어지며 맞춤표(⊕)가 나타났다가 사라진다(1.1–1.46). 면이 앉을 때마다 재단 표시와 슬러그가 옅게 나타나고 색 막대가 한 칸씩 0.5초에 찬다.',
				terms: ['halftone', 'draw-on', 'printer-marks', 'scroll-trigger', 'scrub']
			},
			{
				span: [1.4, 2.34],
				what: '면 B의 큰 밸브 핸들 위에 같은 크기의 원형 창이 1px 먹 테두리로 열리고, 그 안에서 옥상 냉각탑 팬이 울트라마린 망점으로 돌며 팬의 흰 테두리가 핸들 테두리 자리에 맞는다(1.4–1.62). 1.66부터 원이 화면 가운데로 옮겨 가며 커져 세 면을 밖으로 밀어내고, 1.84부터 망점이 영상의 제 색을 띤 뒤 부풀어 메워지고 원래 영상으로 풀린다.',
				terms: ['mask-reveal', 'match-cut', 'halftone', 'crossfade', 'scrub']
			},
			{
				span: [2.16, 2.5],
				what: '원색 영상(팬 회전)이 화면을 채운 채 스크롤에 묶여 아주 느리게 확대되고(3.5에서 1.04배), 종이 띠 위의 캡션 04가 떠오른다.',
				terms: ['scrub', 'fade-up']
			},
			{
				span: [2.5, 3.5],
				what: '종이 판이 스크롤과 함께 아래에서 올라와 영상을 덮고(무대의 글도 판의 가장자리에서 잘린다), 판 위에 문 둘의 망점 견본이 찍혀 있다. 견본을 가리키거나 포커스하면 망점이 2.2배 굵어지며 10° 돌고, 제목이 3px 뜨며 밑줄이 굵어진다.',
				terms: ['wipe', 'pin', 'halftone', 'easing']
			}
		],
		effects: [
			{
				what: '흑백 사진의 밝기를 기울어진 규칙 격자 위 둥근 망점의 크기로 바꾸고(각 15°·75°·45°, 최소 7%·최대 86–90%), 망점 가장자리를 거칠게 한다.',
				terms: ['halftone'],
				clip: { at: 0.96, area: [0.05, 0.1, 0.88, 0.77] }
			},
			{
				what: '면마다 정해 둔 한 가지 잉크로 찍어 사진이 그 색 하나로 읽히고, 라일락은 망점 없는 단색 면이다.',
				terms: ['spot-color'],
				clip: { at: 1.36, area: [0.05, 0.1, 0.88, 0.76] }
			},
			{
				what: '두 잉크가 겹친 자리는 곱하기 대신 잉크 세트가 정한 겹침색으로 찍히고, 각이 다른 망점이 겹친 곳에는 로제트 무늬가 생긴다.',
				terms: ['overprint', 'halftone'],
				clip: { at: 0.96, area: [0.33, 0.3, 0.12, 0.58] }
			},
			{
				what: '쉬는 동안에도 잉크 농도가 천천히 흐르고, 6.5초마다 압력 롤러의 띠가 면을 가로지른다.',
				terms: ['ambient', 'noise'],
				clip: { at: 1.36, area: [0.05, 0.1, 0.88, 0.76] }
			},
			{
				what: '종이는 고운 요철과 큰 구름 같은 얼룩을 노이즈로 그리고, 단색 면에는 얼룩과 바늘구멍을 넣는다.',
				terms: ['noise'],
				clip: { at: 1.36, area: [0.06, 0.6, 0.35, 0.33] }
			},
			{
				what: '재단 표시, 잉크 이름과 망점 각을 적은 슬러그, 맞춤선과 맞춤표, 색 관리 막대가 인쇄 공정의 질서를 장식으로 보인다.',
				terms: ['printer-marks'],
				clip: { at: 1.2, area: [0, 0.08, 0.45, 0.81] }
			}
		],
		tech: [
			{
				what: '라이브러리 없이 불투명 WebGL2 캔버스 하나가 종이·면·창·종이 판·문 견본을 모두 그리고, DOM은 글·표식·자리만 맡는다.',
				terms: ['webgl-shader']
			},
			{
				what: '면마다 잉크가 덮은 정도만 화면 밖 렌더 타깃의 한 채널(R 울트라마린, G 코랄, B 먹, A 라일락)에 찍고, 합성 패스 한 번이 종이·잉크·겹침색을 섞는다.',
				terms: ['webgl-shader', 'overprint']
			},
			{
				what: '망점은 프래그먼트 셰이더가 가까운 칸 넷을 보고 그리며, 칸 크기에 맞는 밉맵 단계로 망점 아래의 평균 톤을 읽는다.',
				terms: ['webgl-shader', 'halftone']
			},
			{
				what: '창 안의 옥상 영상은 셰이더가 텍스처로 읽고, 망점 격자를 원의 가운데에 묶어 점이 거기서 자라 나온다.',
				terms: ['video-texture']
			},
			{
				what: '첫 칠과 WebGL 없음에서는 잉크색 바탕에 흑백 사진을 screen으로, 그것을 종이에 multiply로 얹은 CSS 인쇄가 같은 콜라주를 보이고 창은 clip-path 원이다.',
				terms: ['duotone', 'overprint']
			},
			{
				what: '배치와 움직임은 스크롤(화면 단위)과 화면 크기의 순수 함수이고, position: sticky 무대(4.5화면)에서 rAF 루프가 스크롤을 85ms 남짓 늦춰 따라간다.',
				terms: ['pin', 'scrub']
			},
			{
				what: '영상은 창이 열릴 무렵에만 재생하고, 끝을 처음과 겹쳐 4.4초로 반복한다.',
				terms: ['loop']
			},
			{
				what: '모션 줄이기에서는 고정 없이 여는 문장, 쉬는 망점의 콜라주, 캡션, 정지 그림, 문, 푸터가 차례로 놓인다(영상 없음).',
				terms: ['reduced-motion']
			}
		],
		rules: [
			'잉크색은 인쇄면에만 쓴다 — 글자·버튼·배경은 먹과 종이뿐이다.',
			'라일락은 작은 단색 면 하나와 색 막대 한 칸에만 쓴다.',
			'재단 표시·맞춤선·슬러그는 장식이고 정보를 싣지 않는다(슬러그는 잉크 이름과 망점 각뿐).',
			'고정폭은 10–11px 라벨에만 쓴다.',
			'모서리는 0이고 그림자 대신 1px 선을 쓴다. 포커스 링은 먹 2px이다.'
		]
	}
];
