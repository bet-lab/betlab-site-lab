// dartwork's first round of reference sites (part of the hub's one list, index.ts): candidates for
// the direction, picked from Refero styles. Their media are not stored: the folder is on Refero's
// own CDN, so the page streams the recording Refero made of the live site and its stills.
// Left out on purpose: the current site's direction (dark stage + light paper, monochrome —
// Palantir, Figure, SpaceX, Anduril, T1 Energy) and the sites betlab's studies lead with (Modal,
// Until Labs, Etched), so the two sites do not grow alike.
import type { RefMedia, SiteRef } from '../types.js';

const cdn = 'https://images.refero.design/videos/';

/** Up to six of a site's stills, spread over all `n` it has. */
function spread(n: number, most = 6) {
	if (n <= most) return Array.from({ length: n }, (_, i) => i);
	return Array.from({ length: most }, (_, i) => Math.round((i * (n - 1)) / (most - 1)));
}

/** A Refero folder (under its CDN) holding keyframes/0.jpg … and, unless `still`, video.mp4. */
const refero = (folder: string, keyframes: number, still = false): RefMedia => ({
	dir: cdn + folder,
	clip: still ? undefined : 'video.mp4',
	poster: 'keyframes/0.jpg',
	stills: spread(keyframes).map((k) => ({ file: `keyframes/${k}.jpg` }))
});

export const items: SiteRef[] = [
	{
		kind: 'site',
		slug: 'vercel',
		name: 'Vercel',
		url: 'https://vercel.com',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'light-tool' },
		media: refero('vercel.com/c40d810f-3abe-4590-9dc0-2fac50b22f99', 6),
		notes: {
			'모습': '거의 흰 바탕에 촘촘한 그로테스크, 따로 떨어진 기하 조형과 가는 선의 도해가 놓이고, 파랑은 아주 작게만 드러납니다.',
			'dartwork라면': 'dartwork-mpl로 그린 실제 그래프와 계산 결과를 조형처럼 한 점씩 놓는 첫 화면.'
		},
		fonts: ['Geist', 'Geist Mono', 'Geist Pixel'],
		palette: ['#fafafa', '#171717', '#52aeff', '#0072f5'],
		refero: { n: 1, id: '15e8dcf5-17da-4012-9326-f9e8bbca5c4d', keyframes: 6 }
	},
	{
		kind: 'site',
		slug: 'coder',
		name: 'Coder',
		url: 'https://coder.com',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'light-tool' },
		media: refero('coder.com/5bf38fbe-bf9f-4d19-8b1a-b1b95823ee08', 9),
		notes: {
			'모습': '흰 종이와 거의 검은 무대가 번갈아 나오고, 라일락·복숭아빛 굴절과 분해도가 붙습니다.',
			'dartwork라면': '연구에서 시스템, 제품으로 가는 과정을 분해도로 펼치는 구역. 빛의 굴절을 한 곳에만.'
		},
		fonts: ['Lay Grotesk', 'FT System Mono'],
		palette: ['#ffffff', '#09090b', '#efb1af'],
		refero: { n: 2, id: '20fc9591-fcc3-486d-a799-b6d4ee773c81', keyframes: 9 }
	},
	{
		kind: 'site',
		slug: 'workos',
		name: 'WorkOS',
		url: 'https://workos.com',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'light-tool' },
		media: refero('workos.com/5b8bc31c-4e7b-4a3b-b554-1fb75fbb0865', 7),
		notes: {
			'모습': '여유 있는 밝은 판에 촘촘한 글자, 보라·파랑 포인트, 손에 잡힐 듯한 인터페이스 조각이 오고, 끝은 짙은 남색입니다.',
			'dartwork라면': 'Limn·dartwork-mpl을 실제 화면 조각으로 보여 주고, 마무리를 짙은 색 한 장으로.'
		},
		fonts: ['Untitled Sans', 'IBM Plex Mono'],
		palette: ['#ffffff', '#29363d', '#6363f1', '#030527', '#23f0c3'],
		refero: { n: 3, id: 'f959c186-f104-472f-aeaa-591594fa4346', keyframes: 7 }
	},
	{
		kind: 'site',
		slug: 'render',
		name: 'Render',
		url: 'https://render.com',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'light-tool' },
		media: refero('render.com/03dca595-c5aa-4245-9273-88a3a0a33737', 6, true),
		notes: {
			'모습': '밝고 공기가 많은 판에 가벼운 그로테스크, 드러난 건축적 격자, 보라 면과 평평한 도해가 놓입니다.',
			'dartwork라면': '연구·시스템·솔루션 세 사업 영역을 격자 칸으로 나눠 정돈된 지도처럼.'
		},
		fonts: ['Roobert', 'PP Neue Montreal', 'PP Neue Montreal Mono'],
		palette: ['#ffffff', '#0d0d0d', '#8a05ff', '#e7dbff', '#d67f2e'],
		refero: { n: 4, id: 'e52ca0e2-503a-4eec-8e97-41e87f0c9ad5', keyframes: 6 }
	},
	{
		kind: 'site',
		slug: 'sourcegraph',
		name: 'Sourcegraph',
		url: 'https://sourcegraph.com',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'dark-tool' },
		media: refero('sourcegraph.com/4c5fb3d0-44fa-4e06-af1a-fd025e27593e', 7),
		notes: {
			'모습': '검은 건축적 캔버스에 옅은 그로테스크, 가는 원근 격자와 픽셀 면, 작은 산호색 신호가 놓입니다.',
			'dartwork라면': '계산 격자나 시뮬레이션 메시 같은 원근 격자 위에 산출물을 띄우는 첫 화면.'
		},
		fonts: ['Poly Sans', 'Poly Sans Mono'],
		palette: ['#020202', '#ededed', '#410604', '#f34e3f', '#ffcdc3'],
		refero: { n: 5, id: '243e5bba-b6bc-483d-9a0b-6413968ba15c', keyframes: 7 }
	},
	{
		kind: 'site',
		slug: 'axiom',
		name: 'Axiom',
		url: 'https://axiom.co',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'dark-tool' },
		media: refero('axiom.co/af4bcdcb-e136-4b01-9e12-c26abb69646f', 12),
		notes: {
			'모습': '검은 계기판 같은 판에 흰 글자와 회색 본문, 고정폭 표시, 타는 주황 버튼과 빛의 궤적이 지나갑니다.',
			'dartwork라면': '데이터가 흐르는 궤적을 빛으로 그려 현장에서 돌아가는 시스템을 보여 주기.'
		},
		fonts: ['Geist', 'Berkeley Mono'],
		palette: ['#090909', '#757575', '#da5c2b', '#f97316'],
		refero: { n: 6, id: '39f9e47d-d764-4326-b9e6-0dea27b9c2e0', keyframes: 12 }
	},
	{
		kind: 'site',
		slug: 'lightdash',
		name: 'Lightdash',
		url: 'https://lightdash.com',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'dark-tool' },
		media: refero('lightdash.com/e1b3917f-491b-4d5a-adc2-0174adc09ef8', 9),
		notes: {
			'모습': '콘솔 같은 검정과 흰 블록이 줄로 나뉘고, 보라 버튼과 글자·기호로 지은 조형이 섭니다.',
			'dartwork라면': '코드·수식·문서의 기호를 모아 짓는 조형과, 줄로 나눈 블록 구성.'
		},
		fonts: ['Inter', 'Britti Sans'],
		palette: ['#0d0d12', '#5e4cff', '#8b7fff', '#d1ccff'],
		refero: { n: 7, id: 'afd725f0-1182-48bc-be7a-7e643412f1a9', keyframes: 9 }
	},
	{
		kind: 'site',
		slug: 'hume',
		name: 'Hume',
		url: 'https://hume.ai',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'science' },
		media: refero('hume.ai/e7893edb-c9fe-4880-8b61-d7563c9e9906', 8),
		notes: {
			'모습': '흰·옅은 회색에 가는 선과 네모 칸, 성긴 도해가 이어지다가 검은 무대에서 여러 색의 데이터 아트가 터집니다.',
			'dartwork라면': '연구 데이터를 색이 풍부한 데이터 아트로 보이는 한 장면. 나머지는 차분한 칸으로.'
		},
		fonts: ['Fellix', 'PP Fraktion Mono'],
		palette: ['#ffffff', '#000000', '#3452aa', '#4ebc9c', '#6e50aa', '#d29c7c'],
		refero: { n: 8, id: 'c71f500b-0717-4a99-ac0d-709984bb60ce', keyframes: 8 }
,
		also: [
			{
				project: 'betlab',
				set: 'used',
				section: 'borrow',
				usedIn: ['betlab/a-instrument', 'betlab/a2-instrument', 'betlab/a3-instrument', 'betlab/f1-flow'],
				media: { dir: 'sites/betlab/refs-audience/media', clip: 'hume.mp4', poster: 'hume.jpg' },
				notes: {
					'볼 것': '어두운 첫 화면에서 점선 원과 작은 고정폭 글자가 데이터 위를 떠다니고, 아래로 가면 밝은 칸과 가는 선의 도해가 이어진다.',
					'빌린 것': '조형 위를 떠다니는 레티클(점선 원과 눈금, 중심점)과 아주 작은 대문자 고정폭 라벨. 계측기라는 인상을 작게 준다.',
					'두고 온 것': '레티클과 라벨 밖의 것 — 밝은 칸 구성, 사람 사진, 여러 색의 데이터 아트.'
				},
				aside: 'F1은 이 레티클을 주석에만 썼고, A3 v2와 F1 v2에서는 걷었습니다.'
			}
		]
	},
	{
		kind: 'site',
		slug: 'nominal',
		name: 'Nominal',
		url: 'https://nominal.io',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'science' },
		media: refero('nominal.io/313e288d-b066-4b66-b2bf-6a6ff48a885e', 10),
		notes: {
			'모습': '밝은 제도판 같은 배치와 검은 기술 무대가 번갈아 나오고, 레귤러 그로테스크와 작은 고정폭 표시, 초록은 아주 조금 씁니다.',
			'dartwork라면': '시험·계측 데이터를 다루는 엔지니어링 회사의 말투. 과제 이력을 계측 기록처럼.'
		},
		fonts: ['Muoto', 'Fraktion Mono', 'Inter'],
		palette: ['#000000', '#ffffff', '#357f46'],
		refero: { n: 9, id: 'be78c106-8eac-44b0-9ac1-97b2c6b64944', keyframes: 10 }
	},
	{
		kind: 'site',
		slug: 'baseten',
		name: 'Baseten',
		url: 'https://baseten.co',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'science' },
		media: refero('baseten.co/4fd9653a-3753-4df5-ba57-822432b3a71e', 9),
		notes: {
			'모습': '흰 바탕과 옅은 세이지에 빛나는 아이소메트릭 도해, 드러난 제도 격자, 전기 초록과 고정폭 라벨이 놓입니다.',
			'dartwork라면': '데이터에서 모델, 운영으로 이어지는 시스템 구성을 아이소메트릭 도해로.'
		},
		fonts: ['Neue Alte Grotesk', 'Chivo Mono'],
		palette: ['#ffffff', '#000000', '#19e76e', '#ffa9fd'],
		refero: { n: 10, id: '6a3c0a8c-faf3-4366-8e96-5b16ffef09a4', keyframes: 9 }
	},
	{
		kind: 'site',
		slug: 'inferact',
		name: 'Inferact',
		url: 'https://inferact.ai',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'science' },
		media: refero('inferact.ai/3e37606c-4742-4588-9705-bce270a1d631', 9),
		notes: {
			'모습': '밝은 종이와 얼음빛 파랑의 현장 노트 같은 판에 에디토리얼 세리프, 반고정폭 라벨, 청사진 도해, 레몬색 섬광이 놓입니다.',
			'dartwork라면': '블로그·책 연재와 연구 노트를 현장 기록처럼 묶는 결.'
		},
		fonts: ['STK Bureau Serif', 'STK Bureau Sans', 'STK Bureau Semi Mono'],
		palette: ['#fafafd', '#000000', '#f0ee82', '#3b9eff', '#d8ecfe'],
		refero: { n: 11, id: '7b195fd2-723f-4052-8b67-7807697ebb16', keyframes: 9 }
	},
	{
		kind: 'site',
		slug: 'microsoft',
		name: 'Microsoft AI',
		url: 'https://microsoft.ai',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'editorial' },
		media: refero('microsoft.ai/61571e8c-e5a9-462d-9a74-52d7e5c2ee99', 10),
		notes: {
			'모습': '따뜻한 종이와 갈색 잉크에 표정 있는 세리프와 고정폭 주석, 퍼지는 복숭아빛과 수채 자국이 놓입니다.',
			'dartwork라면': '책 연재와 블로그 글을 첫 화면 가까이 올리는, 읽히는 회사.'
		},
		fonts: ['Bradford LL', 'Red Hat Mono'],
		palette: ['#fef9ed', '#5d524b', '#fbd3be'],
		refero: { n: 12, id: '2a85b0ae-de76-45ed-9ab8-7efd414c3f92', keyframes: 10 }
	},
	{
		kind: 'site',
		slug: 'arrakis',
		name: 'Arrakis',
		url: 'https://arrakis.tech',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'editorial' },
		media: refero('arrakis.tech/a19ef99c-7d0a-4245-a9a2-0a53785b90d5', 11),
		notes: {
			'모습': '따뜻한 종이와 거의 검은색에 먼지 낀 현장 사진, 불씨 같은 빛, 짙은 파랑 도해, 가벼운 세리프와 장비 라벨 같은 표시가 놓입니다.',
			'dartwork라면': '건물·설비 현장 사진 위에 짙은 파랑 도해를 얹어 현장의 문제를 보여 주기.'
		},
		fonts: ['Terrane Serif', 'Terrane Sans', 'PX Grotesk'],
		palette: ['#fcf9f4', '#1a1714', '#e08a3c', '#c46a2a', '#7993e2'],
		refero: { n: 13, id: 'ee52d703-ccbc-4a8e-a021-2d23c7727ff1', keyframes: 11 }
	},
	{
		kind: 'site',
		slug: 'hyperliquid',
		name: 'Hyperliquid',
		url: 'https://hyperliquid.xyz',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'editorial' },
		media: refero('hyperliquid.xyz/a7dee30f-e02b-4915-ac99-33a966a91b45', 9),
		notes: {
			'모습': '차가운 흰색과 짙은 숲색에 액체 같은 민트, 섬세한 세리프, 점구름 조형이 놓입니다.',
			'dartwork라면': '점구름으로 지은 조형 하나가 첫 화면을 끌고, 글은 에디토리얼하게.'
		},
		fonts: ['ABC Diatype', 'Teodor'],
		palette: ['#f8f9f9', '#03211c', '#97fce3', '#77b694', '#0f3933'],
		refero: { n: 14, id: '17dfeba8-0938-4240-b7fb-555694c6bfe8', keyframes: 9 }
	},
	{
		kind: 'site',
		slug: 'ankar',
		name: 'Ankar',
		url: 'https://ankar.ai',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'editorial' },
		media: refero('ankar.ai/eab8ef10-fa33-4e75-980d-69cf71e97581', 8),
		notes: {
			'모습': '문학적인 세리프와 아주 작은 고정폭 라벨, 옅은 회색의 읽는 자리, 넓은 와인·남색·자정색 면이 놓입니다.',
			'dartwork라면': '긴 기술 글과 사례 기록을 품위 있게 읽히게 하는 결.'
		},
		fonts: ['Crimson Pro', 'EB Garamond', 'DM Mono', 'Switzer'],
		palette: ['#eef2f6', '#000000', '#ba484f', '#2f3d86', '#162247', '#94b9eb'],
		refero: { n: 15, id: 'e1590395-c7a2-471d-a6ba-327e785132d5', keyframes: 8 }
	},
	{
		kind: 'site',
		slug: 'congrue',
		name: 'Congrue',
		url: 'https://congrue.ai',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'scene' },
		media: refero('congrue.ai/37e871e2-0a51-4de9-9863-b26c0e062809', 5),
		notes: {
			'모습': '작업실 같은 숯빛에 형광 라임·민트·주황, 고정폭 계기 라벨, 따뜻하게 불 켜진 미니어처 장면과 기술 문서가 놓입니다.',
			'dartwork라면': '연구실·현장·서버실을 미니어처 장면으로 만들어 복잡한 일을 보이게 하는 회사로.'
		},
		fonts: ['Perfektta', 'Instrument Sans', 'DM Mono'],
		palette: ['#282828', '#d8ff8f', '#b9d5c3', '#f46d2f'],
		refero: { n: 16, id: '46e0ed97-6b7d-4dcc-9a68-5b5e7e6cd549', keyframes: 5 }
	},
	{
		kind: 'site',
		slug: 'channel',
		name: 'Channel Studio',
		url: 'https://channel.studio',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'scene' },
		media: refero('channel.studio/0797c7f3-f70c-4477-b8fd-77dafa587a94', 9),
		notes: {
			'모습': '검은 미술관 같은 판에 은빛 그로테스크와 산호색 제목, 거의 흑백인 계산 이미지가 넓은 무대를 채우고 내비는 작습니다.',
			'dartwork라면': '시뮬레이션·계산 결과를 전시 작품처럼 크게 거는 연구 회사.'
		},
		fonts: ['Lausanne'],
		palette: ['#000000', '#727272', '#ff7777'],
		refero: { n: 17, id: '18a6de39-5549-40f5-87bd-c247e6ff5426', keyframes: 9 }
,
		also: [
			{
				project: 'betlab',
				set: 'used',
				section: 'main',
				usedIn: ['betlab/f1-flow', 'betlab/f1-flow-v2'],
				media: { dir: 'sites/betlab/refs-audience/media', clip: 'channel.mp4', poster: 'channel.jpg' },
				notes: {
					'볼 것': '검은 무대에 은빛으로 일렁이는 면과 한 줄 소개로 열고, 프로젝트마다 큰 사진·영상이 화면 폭을 채우며 이름은 작게 붙는다.',
					'빌린 것': '검은 무대, 굵기 하나의 글자, 미디어가 곧 구조가 되는 배치, 작은 사실 캡션, 작은 내비.',
					'두고 온 것': '산호색 제목과 Lausanne, 화면을 채우는 큰 글자, 은빛 입자 조각, 둥근 카드.'
				}
			}
		]
	},
	{
		kind: 'site',
		slug: 'shader',
		name: 'Shader',
		url: 'https://shader.se',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'scene' },
		media: refero('shader.se/88ee6452-fb89-4485-b204-be0070371672', 16),
		notes: {
			'모습': '늦은 밤 방송 같은 레트로 미래 분위기에 숯빛 무대와 상아색, 바랜 스펙트럼 띠, 만질 듯한 CG 사물과 문학적 세리프가 놓입니다.',
			'dartwork라면': 'CG 사물 하나에 이야기를 싣는 첫 화면. 가장 과감한 쪽입니다.'
		},
		fonts: ['STIX Two Text'],
		palette: ['#000000', '#34362f', '#251a83', '#7daba5', '#b77e9b', '#bd8063'],
		refero: { n: 18, id: '156fc893-1a3a-4a94-8011-af8fce05b61f', keyframes: 16 }
	},
	{
		kind: 'site',
		slug: 'sharplink',
		name: 'Sharplink',
		url: 'https://sharplink.com',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'scene' },
		media: refero('sharplink.com/f6174aab-e31b-4761-a53c-a67ed1982632', 2),
		notes: {
			'모습': '밤의 기계실 같은 판에 은빛 산업 렌더와 짙은 푸른 안개, 좁은 대문자 라벨이 놓이고, 종이빛 흰 면이 숨을 돌립니다.',
			'dartwork라면': '설비·에너지 시스템을 은빛 렌더로 보여 주는 산업 기술 회사의 결.'
		},
		fonts: ['Archivo', 'Archivo Narrow'],
		palette: ['#f7f7f5', '#000000', '#c4d5e7', '#0e76ff'],
		refero: { n: 19, id: '9f9aa876-0e7e-46ba-9bc9-37791c5fc5d1', keyframes: 2 }
	},
	{
		kind: 'site',
		slug: 'warp',
		name: 'Warp',
		url: 'https://warp.dev',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'code' },
		media: refero('warp.dev/7c0629f0-8363-4693-bd9d-06ad8ac5402c', 6),
		notes: {
			'모습': '옅은 라벤더 종이에 거의 검은 글자와 전기 파랑, 반고정폭 헤드라인, 가는 줄 틀과 살아 움직이는 듯한 도해가 놓입니다.',
			'dartwork라면': 'dartwork-mpl·Limn 같은 오픈소스를 실행되는 노트처럼 보여 주기.'
		},
		fonts: ['Azeret Semi Mono', 'The Future', 'Matter', 'Matter Mono'],
		palette: ['#fbf9fe', '#1a1522', '#2a1eff'],
		refero: { n: 20, id: '927152b9-0309-47aa-aeb4-06a4c1b946ef', keyframes: 6 }
	},
	{
		kind: 'site',
		slug: 'hyperstudio',
		name: 'Hyperstudio',
		url: 'https://hyperstudio.org',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'code' },
		media: refero('hyperstudio.org/63feb5e8-5d99-4670-b896-a4bc4ea405c8', 7),
		notes: {
			'모습': '검은 기술 작업실에 모래빛 주석, 부드러운 그로테스크, 초기 컴퓨터의 도트 매트릭스 그래픽이 놓입니다.',
			'dartwork라면': '도트 매트릭스로 그린 그래프·도식으로 기술 회사의 손맛을 내기.'
		},
		fonts: ['Aeonik', 'Input'],
		palette: ['#080808', '#e7c59a'],
		refero: { n: 21, id: 'a51a281b-a72c-4f29-81ec-9dc4173397eb', keyframes: 7 }
	},
	{
		kind: 'site',
		slug: 'reflag',
		name: 'Reflag',
		url: 'https://reflag.com',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'code' },
		media: refero('reflag.com/9e663c3e-c973-457e-a4da-a9ff1be13747', 7),
		notes: {
			'모습': '문서 같은 검은 판에 밝은 그로테스크 제목과 회색 본문, 고정폭 주석, 어두운 UI 시연이 이어집니다.',
			'dartwork라면': '제품 페이지를 문서처럼 정직하게. 장점마다 실제 제품 그림 한 장씩.'
		},
		fonts: ['Overused Grotesk', 'Geist', 'Geist Mono'],
		palette: ['#09090b', '#ffffff', '#48bb78'],
		refero: { n: 22, id: 'd26e085c-fb77-4a28-9416-2b9edc580be9', keyframes: 7 }
	},
	{
		kind: 'site',
		slug: 'krea',
		name: 'Krea',
		url: 'https://krea.ai',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'swiss' },
		media: refero('krea.ai/df3c31a9-a9ba-4319-93c7-779fc80301a4', 6),
		notes: {
			'모습': '미술관 같은 흰 바탕에 큰 스위스 그로테스크, 진줏빛 리본 아트, 검은 시연 구역이 놓입니다.',
			'dartwork라면': '큰 글자와 진줏빛 3D 리본 하나로, 단단하지만 차갑지 않은 첫 화면.'
		},
		fonts: ['Suisse Intl'],
		palette: ['#ffffff', '#000000', '#006eff'],
		refero: { n: 23, id: '3ce50793-adf1-425b-866b-339f431f9645', keyframes: 6 }
	},
	{
		kind: 'site',
		slug: 'displace',
		name: 'Displace',
		url: 'https://displace.agency',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'swiss' },
		media: refero('displace.agency/af1159dc-a171-4f02-9f26-3f31e11c5ae1', 4),
		notes: {
			'모습': '흰 에디토리얼 격자와 시네마틱 사진, 큰 레귤러 문장이 번갈아 나오고, 작은 색 타일이 절제를 깹니다.',
			'dartwork라면': '사업 영역을 색 타일 몇 개로 정리하고, 사진은 크게 한 장씩.'
		},
		fonts: ['Suisse Intl'],
		palette: ['#ffffff', '#000000', '#048060', '#146ef5', '#f03e2f', '#635bff'],
		refero: { n: 24, id: 'fe0ac316-3a0e-4041-9da6-39c05efe2d59', keyframes: 4 }
	},
	{
		kind: 'site',
		slug: 'plaid',
		name: 'Plaid',
		url: 'https://plaid.com',
		source: 'dartwork-refero',
		tags: { projects: ['dartwork'], set: 'r1', section: 'swiss' },
		media: refero('plaid.com/ae748cc3-e13b-47bb-a759-cde8b641ffdf', 10),
		notes: {
			'모습': '지폐 같은 판화 결에 전기 파랑·민트의 데이터 필라멘트, 둥근 기하 산세리프, 남색 무대가 놓입니다.',
			'dartwork라면': '데이터 흐름을 판화 같은 가는 선으로 그리는 장면.'
		},
		fonts: ['Plaid Sans', 'Cern', 'Inconsolata'],
		palette: ['#ffffff', '#111111', '#0dadf2', '#42f0cd', '#07578c'],
		refero: { n: 25, id: '78d3afcc-b61d-4b1f-b723-541e7f751082', keyframes: 10 }
	}
];
