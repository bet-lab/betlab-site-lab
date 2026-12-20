// Candidate C of 그린리모델링이란?: the page as a feature spread in a magazine (the first study's
// magazine). The headline, the standfirst and the longer paragraphs on each step come from that study's
// feature, kept to what they say of the work itself; the photographs are that study's, read from where
// it keeps them, and the five stills of the one building are the film's.
import { asset } from '$app/paths';
import type { Lines } from '../../content.js';

const file = asset as unknown as (path: string) => string;
/** A photograph of the magazine study. */
export const mag = (name: string) => file(`/sites/gr-cnu/magazine/media/${name}.webp`);

export type Photo = { src: string; w: number; h: number; alt: string; caption: string };

export const FEATURE = {
	title: {
		d: ['낡은 건물을 고치는 일은', '재는 데서 시작해', '다시 재는 데서 끝납니다'],
		p: ['낡은 건물을 고치는 일은', '재는 데서 시작해', '다시 재는 데서 끝납니다']
	} as Lines,
	standfirst:
		'그린리모델링은 낡은 건물의 벽과 창, 설비를 고쳐 에너지를 덜 쓰고도 더 쾌적하게 만드는 일입니다. 먼저 재고, 바깥을 고치고, 속을 고치고, 지붕에서 만들고, 다시 잽니다.',
	opener: {
		src: mag('c0'),
		w: 2688,
		h: 1512,
		alt: '고치는 중인 4층 건물. 왼쪽 절반은 낡은 타일 외벽 그대로이고, 오른쪽 절반은 비계 안쪽으로 단열재와 새 창이 들어가 있으며 옥상에 패널이 올라간다.',
		caption: '고치는 일은 한쪽부터 차례로 나아갑니다. 낡은 타일 외벽 옆으로 단열재와 새 창이 올라갑니다.'
	} as Photo,
	stripHead: '한 건물이 고쳐지는 차례',
	/** the longer paragraphs and the photograph of each of the page's five steps */
	steps: [
		{
			paras: [
				'고치기 전에 건물을 읽습니다. 열화상 카메라로 외벽과 창 둘레를 찍고, 문틀에 송풍기를 달아 실내의 압력을 낮춘 뒤 바람이 드는 틈을 찾습니다.',
				'에너지를 어디에 얼마나 쓰는지 기록을 모으고, 도면이 남아 있지 않으면 줄자와 거리계로 다시 그립니다. 이때 적어 둔 값이 고친 뒤에 다시 견줄 기준이 됩니다.'
			],
			photo: {
				src: mag('a9'),
				w: 720,
				h: 540,
				alt: '장갑 낀 두 손이 든 열화상 카메라 화면에 벽과 천장이 만나는 모서리의 어두운 줄이 보인다.',
				caption: '열화상 화면에서 벽과 천장이 만나는 모서리에 찬 줄이 드러납니다.'
			}
		},
		{
			paras: [
				'창은 유리의 겹과 그 사이의 간봉, 프레임 속의 단열 끊김까지 봅니다. 그리고 틈을 막습니다.',
				'새 창과 벽이 만나는 자리에 기밀 테이프와 막을 붙여 공기가 새지 않게 잇는 일은, 손으로 해 봐야 아는 일입니다.'
			],
			photo: {
				src: mag('c2'),
				w: 1152,
				h: 864,
				alt: '장갑 낀 손이 새 창틀과 벽이 만나는 자리에 검은 기밀 테이프를 눌러 붙인다.',
				caption: '새 창틀과 벽이 만나는 자리를 기밀 테이프로 잇습니다.'
			}
		},
		{
			paras: [
				'열이 가장 많이 드나드는 곳은 건물의 껍질입니다. 외벽 바깥에 단열재를 덧붙이면 구조체가 따뜻한 쪽에 놓이고, 슬래브 끝이나 창 둘레처럼 단열이 끊기던 자리, 곧 열교가 함께 덮입니다.',
				'어디에서 단열이 끊기는지를 단면으로 그려 보는 일이 그 절반입니다.'
			],
			photo: {
				src: mag('a13'),
				w: 720,
				h: 960,
				alt: '비계를 친 타일 외벽 아래쪽에 회색 단열재가 붙어 있다.',
				caption: '비계 너머로 본 외단열 시공. 타일 벽의 아래쪽부터 단열재가 덮여 올라갑니다.'
			}
		},
		{
			paras: [
				'틈을 막은 건물은 숨 쉴 길을 따로 내야 합니다. 열회수 환기장치는 나가는 공기의 열을 들어오는 공기에 넘겨주어, 창을 열지 않고도 실내 공기를 바꿉니다. 냉난방은 히트펌프로 옮겨 갑니다.',
				'줄일 만큼 줄인 다음에 만듭니다. 옥상에 태양광 패널을 올릴 자리를 재고, 물탱크와 옥탑이 드리우는 그늘을 피해 줄을 세웁니다.'
			],
			photo: {
				src: mag('n4'),
				w: 1152,
				h: 864,
				alt: '옥상에 줄지어 놓인 태양광 패널과 실외기 두 대. 멀리 사람들이 옥상 끝을 걸어간다.',
				caption: '옥상에 줄지어 놓인 태양광 패널과 히트펌프 실외기.'
			}
		},
		{
			paras: [
				'고치기 전에 시뮬레이션으로 내다본 값은 고친 뒤의 실측과 만나야 합니다. 같은 자리에서 같은 방법으로 다시 재고, 예측과 어긋난 곳이 있으면 까닭을 찾습니다.',
				'에너지만 보지 않습니다. 실내의 공기 온도와 복사 온도, 습도와 기류를 함께 재어 그 방에 있는 사람이 실제로 더 쾌적해졌는지를 확인합니다.'
			],
			photo: {
				src: mag('a14'),
				w: 720,
				h: 540,
				alt: '빈 강의실 한가운데 삼각대에 올린 검은 구와 측정기, 책상 위의 노트북.',
				caption: '빈 강의실 한가운데 세운 실내 환경 측정기.'
			}
		}
	],
	quote: { d: ['고치는 일의 끝은', '숫자가 아니라 그 방입니다'], p: ['고치는 일의 끝은', '숫자가 아니라 그 방입니다'] } as Lines
};
