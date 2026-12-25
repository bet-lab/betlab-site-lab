// The landing's words are E1's own. Two of the buildings after the work and the window at the end are pictured again
// here, and the hillside at dusk has the five mended in it, so what a reader who does not see them is told follows
// these pictures.
import { REVEAL as TOLD, SCENES as WALKED, type Scene } from '../../e1-drawn/walk/copy.js';

export * from '../../e1-drawn/walk/copy.js';

const AFTER_ALT: Record<string, string> = {
	빌딩피직스:
		'같은 집의 고친 뒤. 타일 벽과 발코니 슬래브가 이음매 없는 외단열 마감으로 한 켜 두껍게 감싸였고, 짙은 회색 새 창이 그 벽 안에 깊이 앉았다. 난간은 가는 살로 바뀌었고 발코니 끝에는 실외기를 가린 살창이 섰다.',
	도시환경:
		'같은 골목의 고친 뒤. 오른쪽 집들은 밝은 외단열 마감과 깊은 새 창으로 바뀌었고 연통과 실외기가 사라졌다. 왼쪽에는 골목이 함께 쓰는 히트펌프를 담은 나무 살 벽이 서고, 새 포장 위에 땅속 열 우물의 둥근 덮개 세 개가 줄지어 있다. 오른쪽 집과 나무 뒤 작은 집의 지붕에 태양광 패널이 얹혔고, 은행나무 둘레에 둥근 벤치가 놓였다.'
};

// How each was mended stands larger once the paper is gone, and a phone breaks its longer lines once more: these words stay together there.
const WHOLE = ['머물고 싶은 자리로', '낡은 에어컨을 걷어', '중앙식 히트펌프로 모으고,', '바깥 공기를 들입니다.', '쉼터와 옥상 정원을 둡니다.'];
const kept = (line: string) => WHOLE.reduce((all, words) => all.replace(words, words.replaceAll(' ', '\u00a0')), line);

// The lane's words keep to the dark wall on the left, clear of the sheet: every screen has the lines of the narrow one.
export const SCENES: Scene[] = WALKED.map((s) => {
	const lane = s.field === '도시환경';
	const p = s.change.p.map(kept);
	return { ...s, altAfter: AFTER_ALT[s.field] ?? s.altAfter, title: { d: lane ? s.title.p : s.title.d, p: s.title.p }, change: { d: lane ? p : s.change.d, p } };
});

export const REVEAL = {
	...TOLD,
	alt: '해 질 녘의 같은 설계실 창. 트레이싱지를 걷은 유리 너머로 고쳐진 동네가 또렷하고 창마다 불이 켜졌다. 책상 위에는 걷어서 말아 놓은 트레이싱지가 놓였고 주황 스탠드 하나가 켜져 있다.'
};

export const DUSK_ALT = '해 질 녘의 언덕 동네. 들렀던 건물들은 밝은 벽과 새 창으로 서 있고, 그 둘레의 집들은 아직 낡은 그대로다.';
