// Draft: terms that the four specced studies (B4, H1 v2, D4, P1 v2) use and terms.ts does not have yet.
// Same shape as terms.ts; merge the ones that are kept.
import type { Term } from './types.js';

export const proposedTerms: Term[] = [
	{
		id: 'gradient-wipe',
		demo: 'gradient-wipe',
		en: 'Gradient wipe (luma wipe)',
		ko: '그러데이션 와이프',
		aka: ['luma wipe', 'depth wipe', '깊이 문턱 전환'],
		group: 'transition',
		def: '흑백 그림(밝기나 깊이 지도)을 순서표로 삼아 문턱 값이 움직이고, 화소마다 차례가 오면 다음 장면으로 바뀐다. 깊이 지도를 쓰면 먼 것부터 사라지고 가까운 것부터 나타난다.',
		vs: ['wipe', 'crossfade', 'mask-reveal']
	},
	{
		id: 'scrim',
		demo: 'scrim',
		en: 'Scrim (protection gradient)',
		ko: '스크림',
		aka: ['가독 그러데이션', 'text protection'],
		group: 'image',
		def: '글 뒤의 그림을 살짝 누르는 옅은 그러데이션이나 그늘. 판이나 상자 없이 사진 위의 글을 읽히게 한다.',
		vs: ['vignette']
	},
	{
		id: 'fade-up',
		demo: 'fade-up',
		en: 'Fade-up (fade in + rise)',
		ko: '페이드업',
		aka: ['fade in up', '떠오르며 나타남'],
		group: 'type',
		def: '요소가 투명한 상태에서 짙어지며 몇 px 아래에서 제자리로 올라온다. 사라질 때는 반대로 옅어지며 비켜난다.',
		vs: ['text-reveal']
	},
	{
		id: 'ping',
		demo: 'ping',
		en: 'Ping (pulse ring)',
		ko: '핑(퍼지는 고리)',
		aka: ['pulse ring', '고리가 한 번 열림'],
		group: 'draw',
		def: '점에서 가는 고리 하나가 커지며 옅어져 사라진다. 무엇이 닿았거나 켜졌다는 신호다.'
	},
	{
		id: 'additive-blend',
		demo: 'additive-blend',
		en: 'Additive blending (add / linear dodge)',
		ko: '가산 합성',
		aka: ['add', 'linear dodge', '빛처럼 더하기'],
		group: 'image',
		def: '겹친 곳의 색을 더해 밝아지게 한다. 빛끼리 겹친 것처럼 보여 점과 빛망울이 모일수록 환해진다.',
		vs: ['overprint']
	},
	{
		id: 'spot-color',
		demo: 'spot-color',
		en: 'Spot color',
		ko: '별색',
		aka: ['spot ink', '별색 잉크'],
		group: 'image',
		def: '네 가지 원색으로 나누어 찍지 않고, 미리 섞어 둔 한 가지 잉크로 찍는다. 사진 한 장을 한 잉크의 망점으로 찍으면 그 색 하나로 읽힌다.',
		vs: ['duotone']
	},
	{
		id: 'printer-marks',
		demo: 'printer-marks',
		en: "Printer's marks (crop and registration marks)",
		ko: '인쇄 표식',
		aka: [
			'crop marks',
			'registration marks',
			'color bar',
			'slug',
			'재단 표시',
			'맞춤표',
			'맞춤선',
			'색 막대'
		],
		group: 'draw',
		def: '인쇄물 가장자리의 재단 표시, 판을 맞추는 맞춤표(⊕)와 맞춤선, 색 관리 막대, 잉크 이름을 적은 슬러그. 화면에서는 인쇄 공정의 질서를 보이는 장식으로 쓴다.'
	}
];
