// The pictures of the posts, by post: what each shows, where a crop of it holds, and, for a story whose
// picture is not the one it had in E1, what is said under it. The five buildings are the landing's, and the ginkgo
// between them turns with the dates of the posts. The files are in static/sites/gr-cnu/e1-drawn-v2/media/news/,
// each in two sizes: <name>.webp for the post itself and <name>-s.webp (SMALL wide) for the lists.
import { asset } from '$app/paths';
import { kept } from './breath.js';

export const SMALL = 800;

export type Photo = {
	name: string;
	/** how wide its file is */
	width: number;
	alt: string;
	ratio: number;
	caption?: string;
	/** where a crop of it holds, as CSS object-position; the middle when not given */
	pos?: string;
};

/** What a post gives of its picture in E1: the words, and its shape. */
type Told = Pick<Photo, 'alt' | 'ratio' | 'caption'>;

const PICTURES: Record<string, Omit<Photo, keyof Told> & Partial<Told>> = {
	'section-first': { name: 'n1', width: 2080 },
	'window-in-insulation': { name: 'n2', width: 1600 },
	'library-light': { name: 'n3', width: 1600 },
	'clinic-penetration': {
		name: 'n4',
		width: 1600,
		pos: '80% 50%',
		alt: '해가 진 보건소 뒷벽. 실외기에서 내려온 냉매관이 벽을 지나는 구멍이 헐겁게 벌어져 있고, 두 손에 든 열화상 카메라의 화면에는 벽이 보라색으로, 그 구멍 둘레만 노랗고 붉게 비친다.'
	},
	'roof-shade': {
		name: 'n5',
		width: 1600,
		pos: '24% 50%',
		alt: '작업대에 테이프로 붙인 트레이싱지에 경로당 옥상의 단면이 연필로 그려져 있다. 기운 태양광 지붕 아래 벤치에 두 사람이 앉아 있고, 여름과 겨울 한낮의 해가 드는 선이 주황색으로 그어져 있다. 옆에는 태양광 지붕과 화단을 갖춘 작은 옥상 모형이 놓여 있다.',
		caption: '해의 높이를 넣어 그린 옥상 단면과 작은 모형. 여름 볕은 패널에서 막히고, 겨울 볕은 그 아래 벤치까지 든다.'
	},
	'alley-water': {
		name: 'n6',
		width: 1600,
		pos: '64% 60%',
		alt: '비가 그친 언덕 골목. 갈라진 시멘트 바닥에 물웅덩이가 이어지고, 앞쪽 돌계단 위에 항공사진과 트레이싱지를 끼운 판과 연필이 놓여 있다. 그 뒤로 잎이 푸른 은행나무와 평상이 보인다.'
	},
	a01: {
		name: 'a01',
		width: 1817,
		pos: '50% 34%',
		alt: '벽에 핀으로 나란히 꽂은 도면. 맨 앞은 집의 단면도 위에 트레이싱지로 고친 안을 겹친 것으로, 새로 더하는 단열이 주황색으로 칠해져 있고 그 아래에 발코니가 벽을 지나는 자리를 크게 그렸다. 저녁 볕이 비스듬히 든다.'
	},
	a02: {
		name: 'a02',
		width: 1400,
		pos: '56% 74%',
		alt: '안에서 본 작은도서관 출입문. 유리문 한 짝을 열고 붉은 천의 송풍기 틀을 끼웠고, 틀에 압력계가 걸려 있으며 옆 의자 위에 노트북이 놓여 있다. 유리 너머로 잎이 거의 진 은행나무가 보인다.'
	},
	a03: {
		name: 'a03',
		width: 1600,
		alt: '두 손에 든 열화상 카메라의 화면에 낡은 미서기 창이 비친다. 벽은 노랗고 붉게, 유리는 초록색으로, 창틀과 창턱 둘레는 가장 차가운 푸른색으로 보인다. 창밖은 해 진 뒤의 건물이다.'
	},
	a04: {
		name: 'a04',
		width: 1400,
		alt: '초록 재단판 위에 줄지어 세운 벽체 단면 견본 다섯. 회색 콘크리트와 얇은 바탕 마감 사이의 연노랑 미네랄울 단열판이 하나씩 두꺼워진다. 옆에 연필과 칼이 놓여 있다.'
	},
	a05: {
		name: 'a05',
		width: 1600,
		pos: '52% 50%',
		alt: '어두운 작업실의 작업대 위, 창 쪽에만 지붕을 얹은 하얀 열람실 모형. 창밖에서 낮게 비춘 조명이 다섯 창으로 들어와 바닥에 밝은 자리를 그리고 창가 책상에 닿는다. 뒤쪽 책상에서 한 사람이 등을 보이고 일한다.'
	},
	a06: {
		name: 'a06',
		width: 1400,
		pos: '50% 78%',
		alt: '벽 아래쪽을 회색으로 칠한 지하 설비실. 낡은 초록색 보일러에 분필로 가위표를 긋고 뒤쪽 탱크에도 표시를 했으며, 배관에는 파란 테이프를 둘렀다. 배관을 감싼 단열재는 군데군데 해졌다.'
	},
	a07: {
		name: 'a07',
		width: 1600,
		alt: '방수 도장이 벗겨진 평지붕 옥상의 난간 위에 레이저 거리계와 줄자, 옥상 평면을 그리던 종이가 놓여 있다. 뒤로 파란 물탱크와 큰 은행나무, 언덕 동네가 보인다.'
	},
	a08: {
		name: 'a08',
		width: 1400,
		pos: '60% 60%',
		alt: '한 손에 든 창틀 단면 견본. 유리 세 겹과 간봉, 틀 속의 단열재가 단면에 드러난다. 뒤에는 유리 한 겹을 끼운 낡은 알루미늄 창틀 토막이 서 있다.'
	},
	a09: {
		name: 'a09',
		width: 1600,
		alt: '언덕 골목에 회색 투수 블록이 반쯤 깔려 있다. 아직 덮지 않은 자리에는 자갈과 모래의 켜가 드러나 있고, 먼저 깐 쪽은 물에 젖어 있다. 양동이와 고무망치, 쌓아 둔 블록이 옆에 있다.'
	},
	a10: {
		name: 'a10',
		width: 1400,
		pos: '50% 46%',
		alt: '비계 위에서 본 외벽. 낡은 콘크리트에 앵커로 고정한 연노랑 미네랄울 단열판이 새 창을 감싸고, 그 위로 보강 망과 회색 바탕 마감이 차례로 덮여 있다. 안쪽에서 안전모를 쓴 한 사람이 앵커를 박는다.'
	},
	a11: {
		name: 'a11',
		width: 1600,
		alt: '창가 책상의 모니터에 층마다 띄워 놓은 3층 건물의 에너지 모델이 떠 있다. 실마다 주황색의 짙기가 다르고, 옆에 실마다의 막대가 늘어서 있다. 책상에는 평면도와 연필이 놓였고 벽에는 단면도가 걸려 있다.'
	},
	a12: {
		name: 'a12',
		width: 1400,
		pos: '50% 74%',
		alt: '늦은 오후 볕이 드는 언덕 동네의 돌계단을 다섯 사람이 오르는 뒷모습. 그 위로 붉은 기와를 얹고 발코니가 길게 난 집과 잎이 푸른 은행나무가 보인다.'
	}
};

/** A post's picture, with the words E1 gave it but for those written here. */
export const pictured = (id: string, told: Told): Photo => {
	const p = { ...told, ...PICTURES[id] };
	return { ...p, caption: p.caption && kept(p.caption) };
};

/** `asset` is typed by the app's own files; these are built from data. */
const file = asset as unknown as (path: string) => string;
export const srcOf = (p: Photo) => file(`sites/gr-cnu/e1-drawn-v2/media/news/${p.name}.webp`);
/** The small one the lists show. */
export const smallOf = (p: Photo) => file(`sites/gr-cnu/e1-drawn-v2/media/news/${p.name}-s.webp`);
