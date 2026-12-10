// 화면의 글은 모두 여기 있다. 사실처럼 읽히는 수 · 기관 · 인물 · 과목은 쓰지 않는다
// (지어 쓴 줄의 목록은 notes/gr-cnu/points.md 「지어 쓴 것」).
// 제목의 줄은 직접 나눈다: 배열의 한 칸이 데스크톱의 한 줄, 칸 안의 '|'는 휴대폰에서만 줄이 바뀌는 자리.
import { asset } from "$app/paths";

const at = asset as unknown as (path: string) => string;
/** 구조 목의 쪽. 속 쪽은 이 시안이 짓지 않는다. */
const page = (route: string) =>
  `${at("sites/gr-cnu/site-structure/index.html")}#/${route}`;

export const site = {
  name: "그린리모델링 인재양성 사업단",
  belongs: "전남대학교 건축학부",
  title: "그린리모델링 인재양성 사업단 — 전남대학교 건축학부",
  description:
    "낡은 건물과 도시가 안고 있는 에너지와 환경의 문제를 풀 사람을 기르는 전남대학교 건축학부의 교육 사업단입니다.",
};

export const menu = [
  { label: "그린리모델링이란?", href: page("gr") },
  { label: "교육과정", href: page("curriculum") },
  { label: "소식", href: page("news/notice") },
  { label: "활동", href: page("activity") },
];
export const apply = { label: "지원 안내", href: page("apply") };

export type Lines = string[];

export type Scene = {
  id: string;
  /** 장면의 제목(직접 나눈 줄) */
  title: Lines;
  /** 짧은 한 줄 */
  text: string;
  /** 정지 구성 · WebGL이 없을 때의 사진 설명 */
  alt: string;
};

export const opening: Scene = {
  id: "town",
  title: ["오래된 동네의 건물들은", "오늘도 조용히|에너지를 잃습니다"],
  text: "벽과 창에서 방과 설비로, 옥상과 골목으로. 낡은 도시가 안고 있는 에너지와 환경의 문제를 따라가 봅니다.",
  alt: "언덕을 따라 오래된 다세대 주택과 옥상 물탱크가 빼곡한 동네를 조금 높은 길에서 내려다본 모습",
};

export const scenes: Scene[] = [
  {
    id: "facade",
    title: ["낡은 외벽은", "겨울밤 내내 열을 놓칩니다"],
    text: "창 둘레의 틈, 층마다 드러난 슬래브 끝, 얇은 지붕 가장자리로 안에서 데운 열이 빠져나갑니다.",
    alt: "층 사이마다 회색 슬래브 띠가 드러난 오래된 4층 적벽돌 다세대 주택, 알루미늄 홑창과 작은 발코니, 옥상의 파란 물탱크",
  },
  {
    id: "room",
    title: ["같은 집 안에서도", "방은 고르게 따뜻하지 않습니다"],
    text: "창가에는 찬 공기가 유리를 타고 흘러내리고 구석에는 물이 맺힙니다. 난로 곁만 따뜻한 방에서 겨울을 납니다.",
    alt: "겨울의 오래된 아파트 방 안, 아랫부분에 물방울이 맺힌 알루미늄 창과 얇은 커튼, 노란 장판 위에 접힌 이불과 작은 전기난로",
  },
  {
    id: "plant",
    title: ["오래된 설비는", "많이 쓰고도|쾌적하지 않습니다"],
    text: "층마다 벽에 매달린 실외기와 벽을 뚫고 나온 보일러 연도가 쉬지 않고 열을 내놓습니다.",
    alt: "오래된 5층 아파트의 옆 벽, 층마다 녹슨 받침대에 매달린 에어컨 실외기와 얽힌 배관, 벽을 뚫고 나온 보일러 연도",
  },
  {
    id: "roofs",
    title: ["옥상에 내리는 햇빛은", "쓰이지 않고 흩어집니다"],
    text: "하루 종일 볕이 드는 지붕은 비어 있고, 발밑 땅이 품은 고른 온도도 쓰이지 않습니다.",
    alt: "맑은 날 높은 옥상에서 내려다본 낡은 저층 주택들의 평지붕, 바랜 초록 방수 칠과 물탱크, 아무것도 놓이지 않은 옥상",
  },
  {
    id: "alley",
    title: ["그늘 없는 골목은", "밤이 되어도 식지 않습니다"],
    text: "달궈진 포장면과 실외기가 내뿜는 열이 골목에 고입니다. 건물이 모여 도시가 더워집니다.",
    alt: "여름 오후 오래된 적벽돌 주택 사이의 좁은 골목, 나무 없이 햇볕에 달궈진 포장면과 양쪽 벽의 실외기, 머리 위의 전선",
  },
];

export const reveal = {
  title: ["이 문제를 풀 사람을", "길러 냅니다"],
  about: [
    "그린리모델링 인재양성 사업단은 낡은 건물의 외피와 실내 환경, 설비와 재생에너지, 도시의 열환경을 함께 보는 사람을 기르는 교육 사업단입니다.",
    "건물이 에너지를 어디서 잃는지 진단하고, 고쳤을 때 무엇이 달라지는지 계산하고, 현장에서 직접 재어 확인하는 일을 배웁니다.",
  ],
  door: { label: "교육과정 살펴보기", href: page("curriculum") },
};

export const notices = [
  { date: "2026.12.08", title: "2027학년도 1학기 교육과정 지원 안내" },
  { date: "2026.11.27", title: "겨울 현장 실측 참가 신청" },
  { date: "2026.11.14", title: "교육과정 설명회 안내" },
  { date: "2026.10.30", title: "참여 학생 서류 제출 안내" },
];

export const stories = [
  {
    date: "2026.12.02",
    title: "겨울 골목에서 외벽의 열을 재 본 하루",
    text: "열화상 카메라를 들고 오래된 다세대 주택의 창 둘레와 슬래브 끝을 따라 걸었습니다.",
    photo: "news/field",
    alt: "눈이 조금 남은 골목에서 학생 두 명이 적벽돌 주택을 향해 열화상 카메라와 기록판을 들고 선 뒷모습",
  },
  {
    date: "2026.11.19",
    title: "단면 모형 위에서 벽 속을 다시 그리다",
    text: "잘라 낸 건물 모형과 상세도를 펼쳐 놓고 열이 지나가는 길을 함께 짚었습니다.",
    photo: "news/studio",
    alt: "작업대 위의 흰 건물 단면 모형과 펼친 상세도, 단열재 견본을 가리키는 두 사람의 손",
  },
];

export const newsLinks = {
  notice: { label: "공지 모두 보기", href: page("news/notice") },
  story: { label: "소식 모두 보기", href: page("news/story") },
};

export const sitemap = {
  links: menu,
  about: ["사업단 소개", "참여 기관", "자주 묻는 질문"],
  apply,
};
