// The landing's words are the walk's own. Two of the buildings after the work are pictured again here, so what a
// reader who does not see them is told follows the new pictures.
import { SCENES as WALKED, type Scene } from '../../walk/copy.js';

export * from '../../walk/copy.js';

const AFTER_ALT: Record<string, string> = {
	빌딩피직스:
		'같은 집의 고친 뒤. 타일 벽과 발코니 슬래브가 이음매 없는 외단열 마감으로 한 켜 두껍게 감싸였고, 짙은 회색 새 창이 그 벽 안에 깊이 앉았다. 난간은 가는 살로 바뀌었고 발코니 끝에는 실외기를 가린 살창이 섰다.',
	도시환경:
		'같은 골목의 고친 뒤. 오른쪽 집들은 밝은 외단열 마감과 깊은 새 창으로 바뀌었고 연통과 실외기가 사라졌다. 왼쪽에는 골목이 함께 쓰는 히트펌프를 담은 나무 살 벽이 서고, 새 포장 위에 땅속 열 우물의 둥근 덮개 세 개가 줄지어 있다. 오른쪽 집과 나무 뒤 작은 집의 지붕에 태양광 패널이 얹혔고, 은행나무 둘레에 둥근 벤치가 놓였다.'
};

// The lane's words keep to the dark wall on the left, clear of the sheet: every screen has the lines of the narrow one.
export const SCENES: Scene[] = WALKED.map((s) => ({
	...s,
	altAfter: AFTER_ALT[s.field] ?? s.altAfter,
	...(s.field === '도시환경' ? { title: { d: s.title.p, p: s.title.p }, change: { d: s.change.p, p: s.change.p } } : {})
}));
