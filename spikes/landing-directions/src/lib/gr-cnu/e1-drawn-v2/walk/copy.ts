// The landing's words. The walk, its places and its order are E1's own (../../e1-drawn/walk/copy.ts); what is said of a
// building, and what a reader who does not see the pictures is told, is written here where it has changed. Two of the
// buildings after the work, the hillside at dusk and the window at the end are pictured again here, so those words
// follow these pictures.
import { AFTER as MENDED, OPENING as FIRST, REVEAL as TOLD, SCENES as WALKED, type Lines, type Scene } from '../../e1-drawn/walk/copy.js';

export * from '../../e1-drawn/walk/copy.js';

type Said = { title?: Lines; change?: Lines; alt?: string; altAfter: string };
const both = (...l: string[]): Lines => ({ d: l, p: l });
const SAID: Record<string, Said> = {
	빌딩피직스: {
		change: both('벽 바깥을 단열재로 빈틈없이 감싸고,', '단열이 잘되는 새 창으로 새는 열을 막습니다.'),
		altAfter:
			'같은 집을 고친 뒤. 타일 벽과 발코니 슬래브를 이음매 없는 외단열 마감으로 두껍게 감쌌고, 짙은 회색 새 창을 벽 안쪽 깊이 달았다. 난간은 가는 살로 바뀌었고 발코니 끝에는 실외기를 가리는 살창이 있다.'
	},
	'건축 열환경': {
		title: both('낮은 겨울 볕은 눈부시고', '창가 자리는 춥습니다'),
		change: {
			d: ['루버로 볕을 고르게 들이고 새 창으로 찬 기운을 막아,', '창가를 오래 머물고 싶은 자리로 바꿉니다.'],
			p: ['루버로 볕을 고르게 들이고', '새 창으로 찬 기운을 막아,', '창가를 오래 머물고 싶은 자리로 바꿉니다.']
		},
		altAfter: '같은 열람실을 고친 뒤. 창밖에 단 세로 루버 사이로 볕이 줄무늬를 그리며 고르게 들고, 창 아래에는 앉을 자리가 길게 놓였다.'
	},
	건축설비: {
		title: both('방마다 달린 낡은 에어컨,', '냉매관이 지나는 벽 구멍으로', '여름에도 겨울에도 열이 샙니다'),
		change: {
			d: ['낡은 에어컨을 중앙식 히트펌프로 바꾸고,', '전열교환 환기 장치로 열은 지키며 바깥 공기를 들입니다.'],
			p: ['낡은 에어컨을 중앙식 히트펌프로 바꾸고,', '전열교환 환기 장치로', '열은 지키며 바깥 공기를 들입니다.']
		},
		alt: '3층 보건소 건물의 뒷벽. 층마다 매단 실외기와 엉킨 배관, 그을린 연통이 벽을 덮었고, 창 하나는 추운 날에도 열려 있다.',
		altAfter: '같은 뒷벽을 고친 뒤. 실외기와 배관이 모두 사라졌고, 창마다 옆에 작은 환기 그릴이 한 쌍씩 있다. 바닥에는 히트펌프 실외기 두 대가 나무 가림막 뒤에 놓여 있다.'
	},
	'재생에너지 시스템': {
		altAfter: '같은 옥상을 고친 뒤. 가운데에 태양광 패널을 얹은 퍼걸러가 그늘을 드리우고 그 아래 벤치가 놓였다. 둘레에는 낮은 풀과 관목을 심은 옥상 정원이 있고, 남은 바닥에는 흰 차열 도장을 칠했다.'
	},
	도시환경: {
		change: both('집마다 벽 바깥을 단열재로 감싸고,', '땅속 열을 온 골목이 함께 써', '가스를 태우지 않고 겨울을 납니다.'),
		alt: '오후 볕이 드는 언덕 골목과 커다란 은행나무. 오른쪽 벽돌집들의 벽에 금속 연통과 에어컨 실외기, 녹슨 가스관이 붙어 있고, 갈라진 시멘트 바닥 한쪽에 스쿠터 두 대가 서 있다.',
		altAfter:
			'같은 골목을 고친 뒤. 오른쪽 집들은 밝은 외단열 마감과 깊은 새 창으로 바뀌었고 연통과 실외기가 사라졌다. 왼쪽에는 골목이 함께 쓰는 히트펌프를 가린 나무 살 벽이 있고, 새로 포장한 길 위에 지열공의 둥근 덮개 세 개가 줄지어 있다. 오른쪽 집과 나무 뒤 작은 집의 지붕에 태양광 패널이 얹혔고, 은행나무 둘레에 둥근 벤치가 놓였다.'
	}
};

export const OPENING = {
	...FIRST,
	alt: '남색 새벽하늘이 보이는 설계실 창. 창에 테이프로 붙인 트레이싱지 너머로 언덕 동네가 비치고, 책상 위에 주황색 스탠드 하나가 켜져 있다.'
};

// How each was mended stands larger once the paper is gone, and a phone breaks its longer lines once more: these words stay together there.
const WHOLE = ['머물고 싶은 자리로', '낡은 에어컨을', '중앙식 히트펌프로 바꾸고,', '바깥 공기를 들입니다.', '쉼터와 옥상 정원을 둡니다.', '새는 열을 막습니다.'];
const kept = (line: string) => WHOLE.reduce((all, words) => all.replace(words, words.replaceAll(' ', '\u00a0')), line);

// The lane's words keep to the dark wall on the left, clear of the sheet: every screen has the lines of the narrow one.
export const SCENES: Scene[] = WALKED.map((was) => {
	const s = { ...was, ...SAID[was.field] };
	const lane = s.field === '도시환경';
	const p = s.change.p.map(kept);
	return { ...s, title: { d: lane ? s.title.p : s.title.d, p: s.title.p }, change: { d: lane ? p : s.change.d, p } };
});

export const AFTER = {
	...MENDED,
	alt: '해 질 녘, 모두 고친 언덕 동네. 벽돌이 드러났던 집들까지 밝은 외단열 마감과 새 창으로 바뀌었고, 낡은 파란 지붕은 밝은 금속 지붕이 되었다. 여러 지붕에 태양광 패널이 얹혔고, 오른쪽 건물 옥상에는 태양광 그늘막과 작은 정원이 있다. 계단 길을 따라 어린나무와 화단이 이어진다.'
};

export const REVEAL = {
	...TOLD,
	alt: '해 질 녘의 같은 설계실 창. 트레이싱지를 걷은 유리 너머로 고쳐진 동네가 또렷하고 창마다 불이 켜졌다. 책상 위에는 말아 둔 트레이싱지가 놓여 있고 주황색 스탠드 하나가 켜져 있다.'
};

export const DUSK_ALT = '해 질 녘의 언덕 동네. 앞에서 고친 건물들은 벽이 밝고 창이 새것이고, 그 둘레의 집들은 아직 낡은 그대로다.';
