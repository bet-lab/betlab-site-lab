// A short introduction of each member, in both languages, for the head of a profile. Every sentence
// says only what the lab's record already says: the member's position and research interest
// (facts.ts), the lab's own statement, and what the member's papers are about (their titles in
// works.ts). Names stay in English in the Korean text, as everywhere on the site. A member with no
// introduction here is shown without one; the profile does not need it to stand.
import type { Person } from '#lib/site/people.js';
import type { Text } from '#lib/site/topics.js';
import { tieEnd } from './words.js';

const bios: Record<string, Text> = {
	'wonjun-choi': {
		en: "Wonjun Choi is an Associate Professor at the School of Architecture, Chonnam National University, and leads betlab. The lab works on energy and environmental problems in the built environment, drawing on building physics and data science. Wonjun Choi's papers range from exergy analysis of heat conduction and thermal response tests of borehole heat exchangers to deep learning models for load and temperature forecasting.",
		ko: 'Wonjun Choi는 전남대학교 건축학부 부교수이며 betlab을 이끌고 있습니다. 연구실은 건축물리와 데이터 과학으로 건축 환경의 에너지 · 환경 문제를 다룹니다. 논문은 열전도의 엑서지 해석과 보어홀 열교환기의 열응답 시험에서 부하와 온도를 예측하는 딥러닝 모델까지 이어집니다.'
	},
	'habin-jo': {
		en: "Habin Jo is a student in the integrated master's and doctoral program in betlab, with a research interest in exergy analysis of the built environment. Habin Jo has written on exergy analysis of heat conduction and of an electric resistance water heater, and on the dynamic exergy characteristics of the ground and ground heat exchanger in a ground source heat pump system. Another paper models the refrigerant cycle of an air-source heat pump boiler.",
		ko: 'Habin Jo는 betlab의 석박사 통합과정 학생이며, 관심 연구는 건축 환경의 엑서지 해석입니다. 열전도와 전기저항 온수기의 엑서지 해석, 그리고 지열 히트펌프 시스템에서 지반과 지중 열교환기의 동적 엑서지 특성에 관한 논문을 썼습니다. 공기열원 히트펌프 보일러의 냉매 사이클을 모델링한 논문도 있습니다.'
	},
	'suhyun-park': {
		en: "Suhyun Park is a master's student in betlab, with a research interest in exergy analysis of energy systems. Suhyun Park has written on the dynamic exergy characteristics of the ground and ground heat exchanger in a ground source heat pump system.",
		ko: 'Suhyun Park은 betlab의 석사과정 학생이며, 관심 연구는 에너지 시스템의 엑서지 해석입니다. 지열 히트펌프 시스템에서 지반과 지중 열교환기의 동적 엑서지 특성에 관한 논문을 썼습니다.'
	},
	'taegyu-park': {
		en: 'Taegyu Park is an undergraduate research assistant in betlab.',
		ko: 'Taegyu Park은 betlab의 학부 연구생입니다.'
	}
};

/** names and titles that stay on one line inside an introduction */
const names = /(Associate Professor|School of Architecture|Chonnam National University|전남대학교 건축학부)/;

/**
 * An introduction in the pieces a line may break between: a title, a school's or a university's name
 * is kept whole, and so are the last words, so the paragraph never ends on a word or two of its own.
 */
export function bioPieces(text: string): { text: string; keep: boolean }[] {
	const out = text
		.split(names)
		.filter(Boolean)
		.map((t) => ({ text: t, keep: names.test(t) }));
	const last = out.at(-1);
	if (last && !last.keep) {
		const [head, end] = tieEnd(last.text, 20);
		out.splice(-1, 1, ...(head ? [{ text: head, keep: false }] : []), { text: end, keep: true });
	}
	return out;
}

/** the member's introduction, if the record gives enough to write one */
export const bioOf = (p: Person): Text | undefined => bios[p.slug];
