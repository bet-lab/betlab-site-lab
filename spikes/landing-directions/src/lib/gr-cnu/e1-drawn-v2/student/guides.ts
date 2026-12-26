// How the work outside the classes is taken into account: what the programme told its students when they began, and the
// notes on its two forms. They name no one and no sum, so they are kept here; the rest of the board is in
// ./private/portal.json (course.ts).
import { LOCATION } from '../pages.js';
import type { Post } from './course.js';

/** The guide the papers are handed in on. */
export const PAPERS = 'activity-papers';
/** The guide to the order things go in. */
export const ORDER = 'activity-order';

export const GUIDES: Post[] = [
	{
		id: PAPERS,
		kind: '안내',
		date: '2026.11.09',
		title: '활동계획서와 활동보고서 쓰는 법',
		parts: [
			{
				head: '활동계획서',
				text: ['스스로 찾은 활동을 시작하기 전에 냅니다.'],
				list: [
					'참여자: 대표와 팀원, 구성원 수',
					'활동 개요: 활동 구분과 활동명, 주제, 기간',
					'활동 계획: 실제로 할 일과 목표, 그린리모델링과 전공에 어떻게 이어지는지',
					'예상 경비: 참가비와 교통비, 수강료처럼 활동에 드는 비용'
				]
			},
			{
				head: '활동보고서',
				text: ['활동을 마친 뒤에 증빙 자료와 함께 냅니다.'],
				list: [
					'참여자와 활동 개요: 활동명은 포스터나 공문에 적힌 이름 그대로',
					'활동 내용: 활동 설명과 소감, 활동 사진',
					'지출 내역: 결제 건마다 영수증 한 장'
				]
			},
			{
				head: '활동별 증빙 자료',
				list: [
					'공모전: 제출물 사진과 접수 화면',
					'특강과 세미나, 현장 답사: 장소 전경과 본인이 나온 사진',
					'외부 교육: 수료증이나 이수증'
				]
			},
			{
				head: '파일과 메일',
				mail: { what: '서류는 사업단 메일로 보냅니다.', to: LOCATION.mail },
				list: [
					'PDF와 한글 원본을 모두 냅니다.',
					'파일 이름은 「제출일_활동명_참여자명」\u2060으로 적습니다.',
					'메일 제목은 「학번 이름 비교과 활동계획서(활동 구분) 제출」로 적습니다.'
				]
			}
		],
		comments: []
	},
	{
		id: ORDER,
		kind: '안내',
		date: '2026.09.03',
		title: '비교과 활동을 인정받는 순서',
		parts: [
			{ text: ['사업단이 공지한 활동과 스스로 찾은 활동은 인정받는 순서가 다릅니다.'] },
			{
				head: '사업단이 공지한 활동',
				text: ['단체 대화방에 지정 활동으로 공지한 특강과 워크숍, 공모전, 자격증 시험 등입니다.'],
				steps: [
					'참여하겠다고 알립니다. 활동계획서는 내지 않아도 됩니다.',
					'활동에 참여합니다.',
					'활동보고서와 증빙 자료를 냅니다.',
					'사업단이 보고서를 검토해 인정 여부를 결정합니다.'
				]
			},
			{
				head: '스스로 찾은 활동',
				text: ['활동계획서를 내지 않고 시작한 활동은 인정하지 않습니다.'],
				steps: [
					'활동을 시작하기 전에 활동계획서를 냅니다.',
					'사업단이 계획서를 검토해 인정 여부를 알립니다.',
					'인정된 범위 안에서 활동합니다.',
					'활동보고서와 증빙 자료를 냅니다.',
					'사업단이 보고서를 검토해 인정 여부를 최종 결정합니다.'
				]
			}
		],
		leads: [
			{ label: '활동계획서와 활동보고서 쓰는 법', path: `portal/board/${PAPERS}/` },
			{ label: '비교과 프로그램 보기', path: 'curriculum/programs/' }
		],
		comments: []
	},
	{
		id: 'activity-costs',
		kind: '안내',
		date: '2026.09.03',
		title: '활동비 지원과 영수증 정리',
		parts: [
			{
				text: [
					'참가비와 교통비, 수강료, 공모전 재료비와 출품비, 논문 심사료와 게재료처럼 활동에 드는 비용을 지원합니다. 예산과 신청 규모에 따라 지원 금액이 달라질 수 있습니다.'
				]
			},
			{
				head: '영수증을 붙일 때',
				list: [
					'한 쪽에 결제 한 건의 영수증을 붙입니다.',
					'활동명과 구분, 결제일, 금액, 무엇에 썼는지를 함께 적습니다.',
					'참가비는 참가를 확인할 수 있는 자료나 사진을 함께 냅니다.',
					'교통비는 승차권과 영수증을 한 쪽에 함께 붙입니다.',
					'계좌로 보냈다면 이체확인증을 냅니다.',
					'글자를 알아볼 수 있는 해상도로 붙입니다.'
				]
			}
		],
		leads: [{ label: '활동계획서와 활동보고서 쓰는 법', path: `portal/board/${PAPERS}/` }],
		comments: []
	}
];
