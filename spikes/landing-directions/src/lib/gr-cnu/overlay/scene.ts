// 첫 장면의 자리와 값. 좌표는 사진에서 잰 것이고(사진 폭 · 높이의 %),
// 표식은 사진과 같은 상자 안에 % 로 놓여 화면이 사진을 어떻게 자르든 같이 움직인다.

export type Layout = 'desk' | 'phone';

/** 색이 걷히는 차례: 0 창, 1 외벽, 2 옥상 */
export type Channel = 0 | 1 | 2;

export type HeroSpot = {
	key: string;
	name: string;
	x: number;
	y: number;
	/** 고치기 전 · 후의 바깥 표면 온도(°C) */
	before: number;
	after: number;
	channel: Channel;
	/** 순서 지도에서 읽은 그 자리의 값 — 셰이더와 같은 식으로 그 자리가 언제 바뀌는지 안다 */
	order: number;
	side: 'right' | 'left' | 'above' | 'below';
};

export const SOFT: [number, number, number] = [0.1, 0.006, 0.14];

export const frames: Record<Layout, { ratio: number; width: number; height: number; ax: number; ay: number }> = {
	// ax · ay: 사진이 화면보다 클 때 어느 쪽을 남기는가(0 = 왼쪽 · 위)
	desk: { ratio: 16 / 9, width: 2720, height: 1530, ax: 0, ay: 0.35 },
	phone: { ratio: 9 / 16, width: 1350, height: 2400, ax: 0.5, ay: 0.35 }
};

// 바깥 표면 온도 = 바깥 공기 + U × 0.04 × (실내 − 바깥). 실내 20 °C, 바깥 −2 °C.
// 고치기 전: 홑유리 5.7, 알루미늄 창틀 6.4, 슬래브 끝 2.4, 지붕 끝 2.0, 외벽 0.9 W/m²K.
// 고친 뒤: 창 0.9, 창틀 1.0, 문 1.5, 외단열한 벽 · 지붕 0.15 W/m²K.
export const spots: Record<Layout, HeroSpot[]> = {
	desk: [
		{ key: 'frame', name: '창틀', x: 73.38, y: 66.27, before: 3.6, after: -1.1, channel: 0, order: 0.643, side: 'below' },
		{ key: 'glass', name: '창 유리', x: 50.33, y: 47.58, before: 3.0, after: -1.2, channel: 0, order: 0.337, side: 'below' },
		{ key: 'slab', name: '슬래브 끝', x: 77.39, y: 54.97, before: 0.1, after: -1.9, channel: 1, order: 0.502, side: 'above' },
		{ key: 'roof', name: '지붕 끝', x: 54.41, y: 20.92, before: -0.2, after: -1.9, channel: 2, order: 0.345, side: 'above' },
		{ key: 'wall', name: '외벽', x: 46.1, y: 87.58, before: -1.2, after: -1.9, channel: 1, order: 0.063, side: 'right' },
		{ key: 'door', name: '출입문', x: 62.32, y: 77.52, before: 3.0, after: -0.7, channel: 0, order: 0.922, side: 'above' }
	],
	phone: [
		{ key: 'frame', name: '창틀', x: 56.14, y: 73.6, before: 3.6, after: -1.1, channel: 0, order: 0.675, side: 'right' },
		{ key: 'glass', name: '창 유리', x: 79.02, y: 60.66, before: 3.0, after: -1.2, channel: 0, order: 0.51, side: 'below' },
		{ key: 'slab', name: '슬래브 끝', x: 36.6, y: 65.92, before: 0.1, after: -1.9, channel: 1, order: 0.467, side: 'above' },
		{ key: 'roof', name: '지붕 끝', x: 35.03, y: 39.85, before: -0.2, after: -1.9, channel: 2, order: 0.298, side: 'above' },
		{ key: 'wall', name: '외벽', x: 43.01, y: 90.51, before: -1.2, after: -1.9, channel: 1, order: 0.063, side: 'right' }
	]
};

/** 무대의 스크롤 진행(0–1)에서 단계가 서는 구간. 다섯 단계: 진단 · 창호 · 외단열 · 옥상 · 고친 뒤 */
export const beats = {
	title: [0, 0.075] as const,
	steps: [
		[0.105, 0.235],
		[0.265, 0.455],
		[0.485, 0.675],
		[0.705, 0.825],
		[0.855, 1.01]
	] as const,
	reveal: [
		[0.28, 0.44],
		[0.5, 0.66],
		[0.715, 0.815]
	] as const,
	/** 단계 줄을 눌렀을 때 가는 자리 */
	stops: [0.17, 0.4, 0.62, 0.79, 0.93] as const
};

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const ramp = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
export const ease = (t: number) => t * t * (3 - 2 * t);

/** 셰이더와 같은 식: 한 자리가 얼마나 바뀌었는가 */
export function local(rev: number, order: number, channel: Channel) {
	const s = SOFT[channel];
	return clamp01((rev * (1 + s) - order) / s);
}

export function formatTemp(v: number) {
	const r = Math.round(v * 10) / 10;
	const sign = r < 0 ? '−' : '';
	return `${sign}${Math.abs(r).toFixed(1)} °C`;
}
