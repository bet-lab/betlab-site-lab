// betlab's sites only looked at (part of the hub's one list, index.ts): sites seen while looking for
// a concept — in round 7 for how they move when scrolled, in round 3 on a sheet of concept
// references — that no study took anything from. Each has twelve frames from the first screen to the
// end, taken again for this list, and says what the site is like, its one striking moment, and what a
// study could take from it or should leave behind.
import type { RefMedia, SiteRef } from '../types.js';

/** Twelve frames (NN.webp, 1440×900) and their thumbnails (tNN.webp), beside the readers' recordings
 * (the same folder the 사이트 tab's other betlab sites keep out of git). `picture` is the frame the
 * list shows. */
const frames = (slug: string, picture = 0): RefMedia => ({
	dir: `sites/betlab/refs-audience/media/${slug}`,
	poster: `t${String(picture).padStart(2, '0')}.webp`,
	stills: Array.from({ length: 12 }, (_, i) => {
		const n = String(i).padStart(2, '0');
		return { file: `${n}.webp`, thumb: `t${n}.webp` };
	})
});

const seen = (section: 'r7' | 'r3') => ({ projects: ['betlab'], set: 'seen', section });

export const items: SiteRef[] = [
	// Round 7: scrolled and watched, not recorded.
	{
		kind: 'site',
		slug: 'caserne',
		name: 'Caserne',
		url: 'https://caserne.com',
		source: 'betlab-observe-7',
		tags: seen('r7'),
		media: frames('caserne', 2),
		notes: {
			'느낌': '옅은 색 번짐이 깔린 흰 바탕에 작업 사진이 크기와 자리를 바꿔 가며 흩어지는, 여백이 넉넉한 스튜디오 포트폴리오.',
			'와우 순간': '첫 화면의 굵은 소개 문단에서 낱말 몇 개(agency, brands, craft, work)만 옅게 빠지고, 바로 아래 쇼릴 영상이 이어진다.',
			'가져올 것': '작업 사진을 같은 크기 격자에 넣지 않고 크기와 높이를 달리해 흩어 두는 배치 — 사진이 많은 연구 소개에.',
			'두고 올 것': '고객 이름 목록, 수상 이력.'
		}
	},
	{
		kind: 'site',
		slug: 'peter-tarka',
		name: 'Peter Tarka',
		url: 'https://petertarka.com',
		source: 'betlab-observe-7',
		tags: seen('r7'),
		media: frames('peter-tarka', 11),
		notes: {
			'느낌': '고객 이름을 단 파스텔 그라데이션 칸이 두 열로 엇갈려 내려가는 조용한 목록.',
			'와우 순간': '빈 그라데이션 칸에 광택 있는 3D 렌더(유리 구슬 속의 작은 장치)가 뒤늦게 떠올라, 색 면이 작품의 무대가 된다.',
			'가져올 것': '작업마다 한 색의 그라데이션 면을 깔고 그 위에 대상 하나를 띄우는 방식 — 주제마다 색을 줄 때.',
			'두고 올 것': '렌더가 뜨기 전까지 빈 칸만 보이는 구성, 고객 이름 목록.'
		}
	},
	{
		kind: 'site',
		slug: 'unknown-untitled',
		name: 'Unknown, Untitled',
		url: 'https://unknown-untitled.com',
		source: 'betlab-observe-7',
		tags: seen('r7'),
		media: frames('unknown-untitled', 2),
		notes: {
			'느낌': '회색조의 제품 사진과 렌더가 두 장씩 짝을 지어 내려가는, 조용한 디자인 오피스의 편집 격자.',
			'와우 순간': '사진 옆 글자 칸에서 낱말(Produce, Store)이 한 줄씩 어긋나며 계단처럼 쌓이고, 끝에는 회사 이름이 화면 폭을 채운다.',
			'가져올 것': '사진 두 장을 짝으로 붙여 한 장면을 만드는 두 칸 격자, 회색조 안에 따뜻한 색 하나만 두는 절제.',
			'두고 올 것': '문단 한 덩어리로 여는 첫 화면.'
		}
	},
	{
		kind: 'site',
		slug: 'telepathic-instruments',
		name: 'Telepathic Instruments',
		url: 'https://telepathicinstruments.com',
		source: 'betlab-observe-7',
		tags: seen('r7'),
		media: frames('telepathic-instruments'),
		notes: {
			'느낌': '보라 조명 아래 음악가 영상과 제품 사진이 쇼핑몰 구성 안에서 번갈아 나오는 대중문화 쪽 톤.',
			'와우 순간': '화면을 가로지르는 픽셀 글자(STUDIOS, SIGN UP)가 사진 뒤에 깔리고, 손이 기계를 만지는 사진이 그 위에 놓인다.',
			'가져올 것': '장비를 쓰는 손을 가까이 찍은 사진 — 기계보다 그것을 쓰는 사람을 먼저 보이는 장면.',
			'두고 올 것': '판매 구성(제품 카드, 품절 표시, 배송 띠), 협업 아티스트 광고.'
		}
	},
	// Round 3: on the sheet of concept references.
	{
		kind: 'site',
		slug: 'chaos-labs',
		name: 'Chaos Labs',
		url: 'https://chaoslabs.xyz',
		source: 'betlab-observe-3',
		tags: seen('r3'),
		media: frames('chaos-labs'),
		notes: {
			'느낌': '짙은 남색과 밝은 회색이 구역마다 바뀌는, 금융 위험 분석 회사의 정돈된 판.',
			'와우 순간': '첫 화면의 점 입자 구름, 그리고 끝에서 파란 선으로만 그린 다면체가 놓인 장면.',
			'가져올 것': '첫 화면의 점 구름과 끝의 선 조형을 같은 파랑 하나로 묶어 처음과 끝을 잇는 방식.',
			'두고 올 것': '큰 숫자 하나로 신뢰를 세우는 구역, 고객 로고 격자, FAQ.'
		}
	},
	{
		kind: 'site',
		slug: 'kode',
		name: 'Kode',
		url: 'https://kodeimmersive.com',
		source: 'betlab-observe-3',
		tags: seen('r3'),
		media: frames('kode', 4),
		notes: {
			'느낌': '흰 바탕의 좁은 세리프 문장과 주황 바탕의 검은 3D 물체가 번갈아 오는 강한 대비.',
			'와우 순간': '주황 무대에 검은 물체 하나가 떠 있고, 서비스 번호(001 · 002 · 003)가 바뀔 때마다 별, 고리, 부푼 십자로 모양이 바뀐다.',
			'가져올 것': '같은 무대, 같은 자리에서 물체만 바꿔 단계를 넘기는 장치 — 주제를 한 무대에서 차례로 넘길 때.',
			'두고 올 것': '입장 화면, 화면을 다 채우는 주황, 물체와 겹쳐 읽기 어려운 큰 글자.'
		}
	},
	{
		kind: 'site',
		slug: 'zaro',
		name: 'Zaro',
		url: 'https://zaro.ai',
		source: 'betlab-observe-3',
		tags: seen('r3'),
		media: frames('zaro', 1),
		notes: {
			'느낌': '밝은 종이 바탕에 가는 선 도해와 사진 카드가 섞인, 차분한 기업용 AI 판.',
			'와우 순간': '어두운 패널 위에 점으로 찍은 자물쇠가 떠 있는 장면, 낱말의 글자 일부가 기호로 바뀌어 흐트러진 문장.',
			'가져올 것': '같은 일을 전후 두 패널로 나란히 놓고 숫자 하나(41 % → 99 %)로 차이를 말하는 비교.',
			'두고 올 것': '쿠키 창, 기능 카드 나열, 상담 버튼.'
		}
	},
	{
		kind: 'site',
		slug: 'ethereum',
		name: 'Ethereum',
		url: 'https://ethereum.org',
		source: 'betlab-observe-3',
		tags: seen('r3'),
		media: frames('ethereum'),
		notes: {
			'느낌': '보라 선화 일러스트가 장마다 다른 장면을 그리는, 처음 온 사람을 향한 친절한 안내서.',
			'와우 순간': '한 화풍으로 그린 세계(정원, 온실, 거리)가 장마다 한 장면씩 나와 글을 받친다.',
			'가져올 것': '한 화풍으로 그린 장면 연작을 주제마다 하나씩 두는 방식, 화면 안에서 직접 눌러 보는 작은 체험.',
			'두고 올 것': '카드 목록과 소식 목록이 길게 이어지는 뒤쪽 구성.'
		}
	}
];
