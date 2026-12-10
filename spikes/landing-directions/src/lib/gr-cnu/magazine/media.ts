// The photographs of the page and the pieces cut from them. The files sit beside the page
// (static/sites/gr-cnu/magazine/media/, kept out of git; see MEDIA.md there), so their address is
// relative to it and survives a move of the folder.

export const media = (name: string) => `media/${name}`;

export type Photo = { w: number; h: number; alt: string; small?: string };

/** Width and height of the largest file; `small` names a narrower one for small boxes. */
export const PHOTOS: Record<string, Photo> = {
	n1: { w: 1600, h: 1067, small: 'n1-800', alt: '안전모를 쓴 학생 둘이 타일 외벽의 낡은 창 앞에 서서 열화상 카메라로 창을 찍고 받아 적는다' },
	n2: { w: 1152, h: 864, small: 'n2-640', alt: '강의실 안쪽 벽에 작은 센서가 세로로 줄지어 붙어 있고, 손이 마지막 센서에 종이테이프를 붙인다' },
	n3: { w: 1152, h: 864, small: 'n3-640', alt: '복도 문틀에 붉은 천과 큰 송풍기를 단 기밀 시험 장치 옆에 학생이 쪼그려 앉아 있다' },
	n4: { w: 1152, h: 864, small: 'n4-640', alt: '옥상에 줄지어 놓인 태양광 패널과 실외기 두 대, 멀리 안전모를 쓴 학생들이 걸어간다' },
	n5: { w: 1152, h: 864, small: 'n5-640', alt: '작업대 위에 세운 벽 단면 모형. 콘크리트 블록과 분홍 단열재, 마감이 한 겹씩 보이고 손이 자로 두께를 잰다' },
	n6: { w: 1600, h: 1067, small: 'n6-800', alt: '안전모를 쓴 학생들이 타일 외벽의 오래된 4층 건물을 올려다보고, 한 명이 창을 가리킨다' },
	a1: { w: 720, h: 960, alt: '작업대 위에서 분홍 단열재를 자를 대고 칼로 자르는 두 손' },
	a2: { w: 720, h: 720, alt: '손에 든 창틀 단면 샘플. 흰 프레임 속의 빈 칸과 유리 세 겹이 보인다' },
	a3: { w: 720, h: 540, alt: '도면을 펼친 큰 탁자에 학생들이 몸을 숙이고 연필로 표시한다' },
	a4: { w: 720, h: 901, alt: '낡은 창틀 옆에 댄 연기 펜에서 연기가 틈 쪽으로 휘어 들어간다' },
	a5: { w: 720, h: 720, alt: '천장 판을 떼어 낸 자리로 보이는 환기장치와 은박 덕트, 손전등을 든 팔' },
	a6: { w: 720, h: 480, alt: '세미나실에서 한 학생이 스크린에 비친 건물 입면을 가리키고 다른 학생들이 앉아서 본다' },
	a7: { w: 720, h: 960, alt: '낡은 옥상의 파란 물탱크와 난간, 멀리서 줄자를 펴는 학생' },
	a8: { w: 720, h: 720, alt: '물방울이 가득 맺힌 낡은 홑창의 아래 모서리' },
	a9: { w: 720, h: 540, alt: '장갑 낀 두 손이 든 열화상 카메라 화면에 벽과 천장이 만나는 모서리의 어두운 줄이 보인다' },
	a10: { w: 720, h: 901, alt: '흰 건물 모형에서 외벽 한 겹을 떼어 내자 그 아래 분홍 층이 드러난다' },
	a11: { w: 720, h: 720, alt: '탁자 위에 나란히 놓인 여러 가지 단열재 샘플과 재는 손' },
	a12: { w: 720, h: 480, alt: '건물 벽 옆 히트펌프 실외기 앞에 안전모를 쓴 학생이 무릎을 꿇고 배관을 잰다' },
	a13: { w: 720, h: 960, alt: '비계를 친 타일 외벽 아래쪽에 회색 단열재가 붙어 있다' },
	a14: { w: 720, h: 540, alt: '빈 강의실 한가운데 삼각대에 올린 검은 구와 측정기, 책상 위의 노트북' },
	a15: { w: 720, h: 720, alt: '갈라진 타일 외벽의 틈에 자와 균열 게이지를 댄 손' },
	a16: { w: 720, h: 540, alt: '계단참에서 학생 둘이 큰 창의 크기를 재고 받아 적는다' },
	a17: { w: 720, h: 960, alt: '작업자 둘이 새 창을 들고 낡은 창을 떼어 낸 자리로 옮긴다' },
	a18: { w: 720, h: 720, alt: '고친 건물의 밝은 외벽과 창마다 달린 가로 차양을 아래에서 올려다본 모습' },
	a19: { w: 720, h: 901, alt: '학생이 칠판에 벽 단면과 열의 흐름을 그리고 다른 학생들이 앉아서 본다' },
	a20: { w: 720, h: 480, alt: '안전모를 쓴 학생들이 고친 건물의 옆길을 줄지어 걷는다' },
	c0: { w: 2688, h: 1512, small: 'c0-1000', alt: '고치는 중인 4층 건물. 왼쪽 절반은 낡은 타일 외벽 그대로이고, 오른쪽 절반은 비계 안쪽으로 단열재와 새 창이 들어가 있으며 옥상에 패널이 올라간다' },
	c1: { w: 1152, h: 864, small: 'c1-640', alt: '지하 기계실에서 학생이 손전등으로 낡은 보일러와 배관을 비추며 적는다' },
	c2: { w: 1152, h: 864, small: 'c2-640', alt: '장갑 낀 손이 새 창틀과 벽이 만나는 자리에 검은 기밀 테이프를 눌러 붙인다' },
	c3: { w: 1152, h: 864, small: 'c3-640', alt: '옥상의 기울어진 패널 가장자리에서 두 손이 측정 탐침을 단자에 댄다' }
};

/**
 * The 54 pieces, in the order they are packed in media/tiles.webp (nine to a row, 128px each).
 * `main` is the centre square of its photograph, `detail` an enlarged square from elsewhere in it,
 * so two pieces of one photograph look like two pictures.
 */
export const TILES: [photo: string, cut: 'main' | 'detail'][] = [
	['a12', 'main'], ['n2', 'detail'], ['c1', 'detail'], ['c3', 'main'], ['a11', 'main'], ['a13', 'main'], ['a4', 'main'], ['a17', 'main'], ['n5', 'detail'],
	['a1', 'detail'], ['a5', 'main'], ['a7', 'main'], ['a3', 'detail'], ['c0', 'detail'], ['n6', 'main'], ['c0', 'main'], ['n4', 'detail'], ['a14', 'main'],
	['n4', 'main'], ['a16', 'main'], ['n1', 'main'], ['a20', 'main'], ['a8', 'main'], ['a19', 'detail'], ['n2', 'main'], ['c1', 'main'], ['a18', 'main'],
	['n5', 'main'], ['a1', 'main'], ['a10', 'detail'], ['a20', 'detail'], ['n1', 'detail'], ['a5', 'detail'], ['c3', 'detail'], ['a12', 'detail'], ['a6', 'main'],
	['n3', 'main'], ['a13', 'detail'], ['a6', 'detail'], ['a19', 'main'], ['a9', 'main'], ['c2', 'main'], ['a17', 'detail'], ['a9', 'detail'], ['a2', 'main'],
	['a15', 'main'], ['n3', 'detail'], ['a16', 'detail'], ['a3', 'main'], ['a14', 'detail'], ['a10', 'main'], ['a7', 'detail'], ['a4', 'detail'], ['n6', 'detail']
];
export const ATLAS = { file: 'tiles.webp', cols: 9, rows: 6 };

/**
 * The elevation the pieces build, one character a cell: X a piece of wall, T the roof tank, S the
 * stair tower (pieces too), w a window opening, d the doorway, p a roof panel, . nothing.
 * Both drawings hold the same 54 pieces, read row by row.
 */
export const WIDE = ['.T.pp.SS.', 'XXXXXXXXX', 'XwXwXwXwX', 'XXXXXXXXX', 'XwXwXwXwX', 'XXXXXXXXX', 'XwXwXXdXX', 'XXXXXXdXX'];
export const TALL = ['.TppSS.', 'XXXXXXX', 'XwXwXwX', 'XXXXXXX', 'XwXwXwX', 'XXXXXXX', 'XwXwXwX', 'XXXXXXX', 'XwXXdXX', 'XXXXdXX'];

export type Cell = { r: number; c: number; kind: 'piece' | 'window' | 'panel' | 'door'; tile?: number; order?: number };

/** The cells of an elevation; pieces are numbered in reading order, windows from the top floor down. */
export const cells = (plan: string[]): Cell[] => {
	let tile = 0;
	let fixed = 0;
	const out: Cell[] = [];
	plan.forEach((row, r) =>
		[...row].forEach((ch, c) => {
			if (ch === 'X' || ch === 'T' || ch === 'S') out.push({ r, c, kind: 'piece', tile: tile++ });
			else if (ch === 'w') out.push({ r, c, kind: 'window', order: fixed++ });
			else if (ch === 'p') out.push({ r, c, kind: 'panel' });
			else if (ch === 'd') out.push({ r, c, kind: 'door' });
		})
	);
	return out;
};

/** Where a piece leads: the record its photograph belongs to. */
export const home = (photo: string) =>
	photo[0] === 'n' ? `#news-${photo.slice(1)}` : photo[0] === 'a' ? `#act-${photo.slice(1)}` : '#course';
