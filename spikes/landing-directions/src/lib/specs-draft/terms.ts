// Draft glossary: motion, transition and effect terms as designers and motion people say them.
// `aka` keeps the names the study notes used, so an old note can still be matched to a term.
import type { Term } from './types.js';

export const terms: Term[] = [
	// ── 스크롤 연출 ─────────────────────────────────────────────────────────────────────────────
	{
		id: 'scrollytelling',
		en: 'Scrollytelling',
		ko: '스크롤리텔링',
		group: 'scroll',
		def: '스크롤을 내리는 동작이 이야기를 한 장면씩 넘긴다. 페이지 전체가 연출된 한 편의 시퀀스로 짜인다.',
		demo: 'scrollytelling'
	},
	{
		id: 'pin',
		en: 'Pinning (sticky)',
		ko: '고정',
		aka: ['sticky', '핀'],
		group: 'scroll',
		def: '스크롤하는 동안 한 구역이 화면에 붙어 멈춰 있고 그 안의 내용만 바뀐다. 스크롤한 거리가 곧 연출 시간이 된다.',
		vs: ['parallax'],
		demo: 'pin'
	},
	{
		id: 'scrub',
		en: 'Scroll scrubbing (scroll-linked)',
		ko: '스크롤 연동 재생',
		aka: ['스크럽', '스크롤에 묶인 움직임'],
		group: 'scroll',
		def: '움직임의 진행이 스크롤 위치에 그대로 묶인다. 스크롤을 멈추면 멈추고, 올리면 거꾸로 간다. 영상 편집에서 재생 막대를 끌어 보는 "스크럽"에서 온 말.',
		vs: ['scroll-trigger'],
		demo: 'scrub'
	},
	{
		id: 'scroll-trigger',
		en: 'Scroll-triggered animation',
		ko: '스크롤 트리거',
		aka: ['박자에 맞춰 시간으로 도는 것'],
		group: 'scroll',
		def: '어느 지점을 지나는 순간 움직임이 자기 속도로 한 번 재생된다. 스크롤을 멈춰도 끝까지 간다.',
		vs: ['scrub'],
		demo: 'trigger'
	},
	{
		id: 'parallax',
		en: 'Parallax',
		ko: '패럴랙스(시차)',
		group: 'scroll',
		def: '겹친 층이 서로 다른 속도로 움직여 깊이가 생긴다. 가까운 층은 빠르게, 먼 층은 느리게.',
		vs: ['pin', 'depth-map'],
		demo: 'parallax'
	},
	{
		id: 'smooth-scroll',
		en: 'Smooth scroll (inertia)',
		ko: '관성 스크롤',
		aka: ['Lenis'],
		group: 'scroll',
		def: '휠·트랙패드의 입력을 부드럽게 이어 미끄러지듯 멈추게 하는 스크롤. 스크롤 연동 연출이 덜컥거리지 않게 받쳐 준다.',
		demo: 'smooth-scroll'
	},
	{
		id: 'snap',
		en: 'Scroll snap',
		ko: '스냅',
		group: 'scroll',
		def: '스크롤이 장면의 경계에 맞춰 딱 멈춘다. 장면을 한 장씩 넘기는 느낌.',
		demo: 'snap'
	},

	// ── 장면 전환 ───────────────────────────────────────────────────────────────────────────────
	{
		id: 'hard-cut',
		en: 'Hard cut',
		ko: '컷',
		group: 'transition',
		def: '다음 장면으로 한 프레임 만에 바뀐다. 영화 편집의 기본 전환.',
		vs: ['crossfade'],
		demo: 'cut'
	},
	{
		id: 'crossfade',
		en: 'Crossfade (dissolve)',
		ko: '크로스페이드·디졸브',
		group: 'transition',
		def: '앞 장면이 옅어지는 동안 뒤 장면이 겹쳐 나타난다.',
		vs: ['hard-cut', 'dip'],
		demo: 'crossfade'
	},
	{
		id: 'dip',
		en: 'Dip to black / white',
		ko: '암전·백전',
		group: 'transition',
		def: '한 가지 색(검정·흰색·바탕색)으로 완전히 사라졌다가 다음 장면이 나타난다.',
		vs: ['crossfade'],
		demo: 'dip'
	},
	{
		id: 'match-cut',
		en: 'Match cut',
		ko: '매치 컷',
		group: 'transition',
		def: '두 장면에서 같은 모양·같은 자리를 맞춰 넘긴다. 형태는 이어지고 세계만 바뀐다.',
		demo: 'match-cut'
	},
	{
		id: 'wipe',
		en: 'Wipe',
		ko: '와이프',
		group: 'transition',
		def: '경계선 하나가 화면을 쓸고 지나가며 장면이 바뀐다.',
		vs: ['mask-reveal'],
		demo: 'wipe'
	},
	{
		id: 'mask-reveal',
		en: 'Mask reveal',
		ko: '마스크 리빌',
		aka: ['clip-path reveal'],
		group: 'transition',
		def: '원·띠·글자 모양의 구멍이 커지거나 움직이며 아래 장면을 드러낸다.',
		vs: ['wipe'],
		demo: 'mask-reveal'
	},
	{
		id: 'morph',
		en: 'Morph',
		ko: '모핑',
		group: 'transition',
		def: '한 모양이 끊기지 않고 다른 모양으로 변한다. 같은 점·선들이 새 그림으로 다시 모이는 것도 모핑이라 한다.',
		demo: 'morph'
	},
	{
		id: 'zoom-through',
		en: 'Zoom-through (push-in)',
		ko: '줌 전환',
		group: 'transition',
		def: '화면 속 한 지점으로 파고들어, 그 안이 다음 장면이 된다.',
		demo: 'zoom-through'
	},

	// ── 타이밍·시퀀스 ───────────────────────────────────────────────────────────────────────────
	{
		id: 'easing',
		en: 'Easing',
		ko: '이징(가감속)',
		group: 'timing',
		def: '움직임의 가속·감속 곡선. ease-in은 천천히 시작, ease-out은 천천히 멈춤, linear는 일정한 속도.',
		demo: 'easing'
	},
	{
		id: 'stagger',
		en: 'Stagger',
		ko: '스태거(시차 등장)',
		group: 'timing',
		def: '여러 요소가 같은 움직임을 조금씩 시차를 두고 차례로 한다.',
		demo: 'stagger'
	},
	{
		id: 'hold',
		en: 'Hold',
		ko: '홀드(멈춤 구간)',
		group: 'timing',
		def: '움직임 사이에 일부러 멈춰 두는 구간. 읽을 시간을 준다.',
		demo: 'hold'
	},
	{
		id: 'loop',
		en: 'Seamless loop',
		ko: '끊김 없는 반복',
		group: 'timing',
		def: '끝과 처음이 이어져 이음매가 보이지 않는 반복.',
		vs: ['ping-pong'],
		demo: 'loop'
	},
	{
		id: 'ping-pong',
		en: 'Ping-pong loop',
		ko: '왕복 반복',
		group: 'timing',
		def: '끝까지 간 뒤 거꾸로 재생해 되돌아온다. 영상에 쓰면 되감기는 순간이 티가 난다.',
		vs: ['loop'],
		demo: 'ping-pong'
	},
	{
		id: 'ambient',
		en: 'Ambient motion (idle loop)',
		ko: '상시 움직임',
		aka: ['늘 도는 것'],
		group: 'timing',
		def: '아무것도 하지 않아도 잔잔하게 계속 도는 움직임. 김·구름·숨 쉬는 점처럼 화면이 살아 있게 한다.',
		demo: 'ambient'
	},

	// ── 선·주석 ─────────────────────────────────────────────────────────────────────────────────
	{
		id: 'draw-on',
		en: 'Line draw-on (stroke animation)',
		ko: '선 그리기',
		aka: ['stroke-dashoffset'],
		group: 'draw',
		def: '선이 한쪽 끝에서부터 그려진다. 지워질 때는 반대로 걷힌다.',
		demo: 'draw-on'
	},
	{
		id: 'leader-line',
		en: 'Leader line (callout)',
		ko: '지시선',
		aka: ['인출선', 'leader', '주석선'],
		group: 'draw',
		def: '사물의 한 점에서 이름표까지 이은 가는 선. 도면에서 온 말로, 꺾이는 각(45° 등)과 끝점 모양으로 성격이 정해진다.',
		demo: 'leader-line'
	},
	{
		id: 'tracking',
		en: 'Motion tracking',
		ko: '모션 트래킹',
		group: 'draw',
		def: '움직이는 영상 속 한 점을 프레임마다 따라가 그 위에 그래픽을 붙인다.'
	},
	{
		id: 'overlay',
		en: 'Data overlay (HUD)',
		ko: '데이터 오버레이',
		group: 'draw',
		def: '실사 위에 수치·도표·선을 얹은 층. 게임·영화의 계기판(HUD)에서 온 말.'
	},
	{
		id: 'sankey',
		en: 'Sankey ribbon',
		ko: '산키 띠',
		group: 'draw',
		def: '흐름의 양을 띠의 굵기로 그려 갈라지고 합쳐지는 모습을 보인다.'
	},

	// ── 글자 모션 ───────────────────────────────────────────────────────────────────────────────
	{
		id: 'text-reveal',
		en: 'Text reveal (line mask)',
		ko: '글줄 리빌',
		aka: ['split text'],
		group: 'type',
		def: '글줄이 보이지 않는 틀 아래에서 밀려 올라오며 나타난다. 낱말·낱자 단위로 쪼개 차례로 올리면 split text.',
		demo: 'text-reveal'
	},
	{
		id: 'text-swap',
		en: 'Rolling text (text swap)',
		ko: '글자 굴림',
		aka: ['이름이 굴러 바뀜'],
		group: 'type',
		def: '같은 자리에서 낱말이 위아래로 굴러 다른 낱말로 바뀐다. 출발 안내판·슬롯머신 느낌.',
		demo: 'text-swap'
	},
	{
		id: 'kinetic-type',
		en: 'Kinetic typography',
		ko: '키네틱 타이포',
		group: 'type',
		def: '글자 자체가 주인공이 되어 크기·위치·굵기가 움직인다.',
		demo: 'kinetic-type'
	},
	{
		id: 'variable-font',
		en: 'Variable font axes',
		ko: '가변 서체 축',
		aka: ['wght', 'wdth'],
		group: 'type',
		def: '한 서체 안에서 굵기(wght)·폭(wdth) 같은 축을 연속 값으로 조절한다. "Archivo wdth 82"는 폭 축을 82%로 좁혔다는 뜻.',
		demo: 'variable-font'
	},

	// ── 이미지 효과 ─────────────────────────────────────────────────────────────────────────────
	{
		id: 'halftone',
		en: 'Halftone',
		ko: '망점',
		group: 'image',
		def: '밝기를 규칙적인 격자 위 점의 크기로 나타낸다. 신문·잡지 인쇄의 방식.',
		vs: ['stippling', 'dithering'],
		demo: 'halftone'
	},
	{
		id: 'stippling',
		en: 'Stippling',
		ko: '점묘',
		group: 'image',
		def: '비슷한 크기의 점을 흩뿌리고 그 밀도로 밝기를 나타낸다. 격자가 없다.',
		vs: ['halftone', 'dithering'],
		demo: 'stippling'
	},
	{
		id: 'dithering',
		en: 'Dithering',
		ko: '디더링',
		group: 'image',
		def: '적은 색(흑백 둘 등)의 화소를 패턴으로 섞어 중간 톤을 낸다. 옛 컴퓨터 화면의 질감.',
		vs: ['halftone', 'stippling'],
		demo: 'dithering'
	},
	{
		id: 'duotone',
		en: 'Duotone',
		ko: '듀오톤',
		group: 'image',
		def: '사진을 두 가지 색만으로 다시 칠한다. 어두운 곳은 한 색, 밝은 곳은 다른 색.',
		demo: 'duotone'
	},
	{
		id: 'overprint',
		en: 'Overprint (multiply)',
		ko: '오버프린트',
		group: 'image',
		def: '투명한 잉크를 겹쳐 찍은 것처럼 겹친 곳의 색이 곱해져 진해진다. 블렌드 모드 multiply.',
		demo: 'overprint'
	},
	{
		id: 'grain',
		en: 'Film grain',
		ko: '필름 그레인',
		group: 'image',
		def: '화면 전체에 미세한 입자 노이즈를 얹어 필름 같은 질감을 낸다.',
		demo: 'grain'
	},
	{
		id: 'bloom',
		en: 'Bloom (glow)',
		ko: '블룸',
		group: 'image',
		def: '밝은 부분의 빛이 주변으로 번져 보이게 한다. 빛나는 선의 핵심.',
		demo: 'bloom'
	},
	{
		id: 'dof',
		en: 'Depth of field (bokeh)',
		ko: '피사계 심도·보케',
		group: 'image',
		def: '초점이 맞은 면 밖이 흐려지는 렌즈 효과. 흐린 빛망울을 보케라 한다.',
		demo: 'dof'
	},
	{
		id: 'depth-map',
		en: 'Depth map (2.5D)',
		ko: '깊이 지도',
		group: 'image',
		def: '사진의 각 화소가 얼마나 먼지를 흑백으로 담은 그림. 이걸로 평면 사진을 입체처럼 움직이거나 점을 깊이별로 띄운다.',
		vs: ['parallax']
	},
	{
		id: 'cinemagraph',
		en: 'Cinemagraph',
		ko: '시네마그래프',
		aka: ['움직임 마스크'],
		group: 'image',
		def: '정지 사진에서 일부만 반복해서 움직인다(김, 물결, 구름). 나머지는 사진 그대로 또렷하다.',
		demo: 'cinemagraph'
	},
	{
		id: 'color-grade',
		en: 'Color grading',
		ko: '컬러 그레이딩',
		aka: ['LUT'],
		group: 'image',
		def: '여러 장면의 색조를 한 톤으로 맞춘다. 같은 날씨·같은 필름처럼 보이게 하는 작업.'
	},
	{
		id: 'haze',
		en: 'Atmospheric haze (volumetric)',
		ko: '대기 안개',
		aka: ['volumetric fog', 'god rays'],
		group: 'image',
		def: '공기 속 안개와 빛의 산란을 그려 깊이를 낸다. 안개를 뚫는 빛줄기는 god rays라 부른다.'
	},
	{
		id: 'displacement',
		en: 'Displacement',
		ko: '변위(일렁임)',
		group: 'image',
		def: '다른 그림(노이즈 등)의 값만큼 화소를 밀어 일렁임·굴절을 만든다.'
	},
	{
		id: 'vignette',
		en: 'Vignette',
		ko: '비네팅',
		group: 'image',
		def: '화면 가장자리를 어둡게 해 시선을 가운데로 모은다.'
	},

	// ── 입자·생성 ───────────────────────────────────────────────────────────────────────────────
	{
		id: 'particle-system',
		en: 'Particle system',
		ko: '입자 시스템',
		aka: ['파티클'],
		group: 'particle',
		def: '수천 개의 점(입자)을 규칙 하나로 한꺼번에 움직인다.',
		demo: 'particles'
	},
	{
		id: 'point-cloud',
		en: 'Point cloud',
		ko: '포인트 클라우드',
		group: 'particle',
		def: '3D 공간에 찍힌 점들로 형태를 나타낸다. 카메라가 돌면 점들이 입체로 보인다.'
	},
	{
		id: 'flow-field',
		en: 'Flow field',
		ko: '흐름장',
		group: 'particle',
		def: '화면 곳곳에 정해 둔 방향을 따라 입자나 선이 흘러간다.',
		demo: 'flow-field'
	},
	{
		id: 'noise',
		en: 'Procedural noise',
		ko: '노이즈(Perlin·simplex)',
		group: 'particle',
		def: '자연스럽게 불규칙한 값을 만드는 함수. 일렁임·흔들림·구름 무늬의 원천.'
	},

	// ── 카메라 ──────────────────────────────────────────────────────────────────────────────────
	{
		id: 'dolly',
		en: 'Dolly (push in / pull out)',
		ko: '돌리',
		group: 'camera',
		def: '카메라가 앞뒤로 움직인다. 확대(줌)와 달리 원근이 바뀐다.',
		demo: 'dolly'
	},
	{
		id: 'truck',
		en: 'Truck / pan',
		ko: '트럭·팬',
		group: 'camera',
		def: '트럭은 카메라가 옆으로 이동, 팬은 제자리에서 고개를 돌린다.',
		demo: 'truck'
	},
	{
		id: 'orbit',
		en: 'Orbit',
		ko: '오빗',
		group: 'camera',
		def: '대상을 가운데 두고 둘레를 돌며 본다.',
		demo: 'orbit'
	},
	{
		id: 'fly-through',
		en: 'Fly-through',
		ko: '플라이스루',
		group: 'camera',
		def: '공간 속을 카메라가 날아서 통과한다.',
		demo: 'fly-through'
	},
	{
		id: 'rack-focus',
		en: 'Rack focus',
		ko: '랙 포커스',
		group: 'camera',
		def: '초점을 앞의 대상에서 뒤의 대상으로(또는 반대로) 옮긴다.',
		vs: ['dof'],
		demo: 'rack-focus'
	},
	{
		id: 'ken-burns',
		en: 'Ken Burns effect',
		ko: '켄 번스',
		group: 'camera',
		def: '정지 사진을 천천히 확대하거나 옆으로 밀어 움직임을 준다.',
		demo: 'ken-burns'
	},

	// ── 구현 기술 ───────────────────────────────────────────────────────────────────────────────
	{
		id: 'webgl-shader',
		en: 'WebGL shader',
		ko: '셰이더',
		group: 'tech',
		def: 'GPU에서 화소·점마다 도는 작은 프로그램. 망점·안개·점 구름 같은 효과를 매 프레임 계산한다.'
	},
	{
		id: 'canvas-2d',
		en: 'Canvas 2D',
		ko: '캔버스 2D',
		group: 'tech',
		def: '브라우저의 2D 그림판에 매 프레임 직접 그린다. 셰이더보다 단순하고 점 수가 적을 때 쓴다.'
	},
	{
		id: 'svg-anim',
		en: 'SVG animation',
		ko: 'SVG 애니메이션',
		group: 'tech',
		def: '선·경로 같은 벡터 도형의 속성을 움직인다. 선 그리기·지시선에 흔하다.'
	},
	{
		id: 'video-texture',
		en: 'Video texture',
		ko: '영상 텍스처',
		group: 'tech',
		def: '영상을 그림판(WebGL) 위에 깔고 효과를 입힌다.'
	},
	{
		id: 'instancing',
		en: 'GPU instancing',
		ko: '인스턴싱',
		group: 'tech',
		def: '같은 모양 수만 개를 GPU가 한 번에 그린다. 점이 아주 많은 장면을 가볍게 만든다.'
	},
	{
		id: 'reduced-motion',
		en: 'Reduced motion',
		ko: '모션 줄이기 대응',
		group: 'tech',
		def: '사용자가 기기에서 "동작 줄이기"를 켜면 움직임을 정지 구성으로 바꾼다.'
	}
];

export const termById = new Map(terms.map((t) => [t.id, t]));
