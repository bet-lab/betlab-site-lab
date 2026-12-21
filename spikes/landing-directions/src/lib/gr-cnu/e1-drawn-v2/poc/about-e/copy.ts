// The words candidate E adds to the 사업단 소개 page (about/facts.ts holds the rest): the names on its drawing,
// the two majors' readings of the building, the steps of the shared design studio, and the labels of the
// lists the programme's own records fill. No name, figure or date is here; those come from the plan's file.
import type { Lines } from '../../walk/copy.js';

/** A pair joined by a middle dot (기후 · 에너지) kept on one line, so no line starts with the dot. */
export const bind = (text: string) => text.replaceAll(' · ', ' · ');

export const E = {
	eyebrow: '사업단 소개',
	photoAlt: '해 질 녘, 오래된 2층 동네 공공건물. 도장한 콘크리트 벽과 1층의 타일, 몇몇 창에 불이 켜져 있다.',
	afterAlt: '같은 건물을 고친 뒤. 외단열로 새로 마감한 벽과 새 창, 옥상의 태양광 패널.',
	drawingLabel: '오래된 공공건축물 한 채의 단면. 열이 새는 자리와, 고쳐 가며 더하는 켜.',

	/** where the heat leaves the building, named on the drawing */
	heat: { roof: '지붕', wall: '외벽', bridge: '열교', gap: '창호 틈', floor: '바닥' },
	heatNote: '단면 위의 화살표는 열이 빠져나가는 자리입니다.',

	half: '절반',
	sourceWord: '출처',

	/** the two majors, each reading the same building: its technology, its space */
	readingsHead: '한 건물을 두 눈으로',
	readings: [
		{ key: 'tech', major: '건축공학전공', word: '기술', parts: '구조 · 재료 · 시공 · 설비 · 에너지' },
		{ key: 'space', major: '건축 · 도시설계전공', word: '공간', parts: '공간 계획 · 친환경 설계 · 도시 · 역사' }
	] as const,

	/** what each step adds to the drawing */
	adds: {
		edu: '단면에 더한 켜 — 외단열, 새 창, 비계, 실측 스캔',
		industry: '단면에 더한 켜 — 열회수 환기, 히트펌프, 바닥 난방, 실내 음향',
		global: '단면에 더한 켜 — 옥상 태양광, 채광, 옥상 정원'
	},

	/** the shared design studio, in the order the strategy names its work */
	studio: ['진단', '개선안 설계', '비용 · 성능 비교', '공간 재생'],
	studioHead: '종합설계의 한 학기',
	openCourses: '두 전공에 여는 융합 교과',
	partners: '함께하는 기관',
	universities: '초청하는 해외 대학',

	facultyHint: {
		d: '이름에 손을 올리면 그 교수가 맡는 단면의 부분이 켜지고, 단면의 부분을 누르면 그 부분을 맡는 교수가 켜집니다.',
		p: '이름을 누르면 위 단면에서 그 교수가 맡는 부분이 켜집니다.'
	},
	facultyAll: '모두 보기',
	teaches: '그린리모델링 교과',

	record: {
		research: '연구과제',
		seminar: '세미나 · 특강',
		award: '학생 수상',
		track: '교육 · 자문',
		transfer: '기술이전',
		patent: '특허',
		yearHint: '해를 누르면 그해의 일이 펼쳐집니다.',
		yearSuffix: '년',
		lead: '주관',
		with: '참여'
	},

	place: {
		studio: '설계실',
		shop: '만들고 시험하는 곳',
		software: '소프트웨어',
		rooms: '강의와 발표',
		library: '도서관',
		seat: '석'
	},

	after: {
		head: '다시 살아난 건물',
		title: {
			d: ['진단하고, 고치고,', '다시 살립니다'],
			p: ['진단하고,', '고치고,', '다시 살립니다']
		} as Lines,
		line: '오래된 건물 한 채를 다시 쓰게 하는 일. 그 일을 해낼 사람을 이곳에서 기릅니다.',
		before: '고치기 전',
		now: '고친 뒤',
		range: '고치기 전과 고친 뒤를 견주어 보기',
		next: '이어서 보기'
	}
};
