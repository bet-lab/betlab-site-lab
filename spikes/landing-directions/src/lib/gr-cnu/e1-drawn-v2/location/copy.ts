// What the page says. The address, the e-mail and the school's pages are in ../pages.ts; the walking times are measured
// along the map's own footways, at 67 m a minute. A line of short words is written as the phrases it may be broken between
// (../Phrases.svelte).
import { LOCATION } from '../pages.js';
import type { Way } from './space.js';

export const OPEN = {
	title: { d: ['찾아오는 길'], p: ['찾아오는 길'] },
	lead: ['사업단은', '전남대학교 광주캠퍼스', '공과대학 2호관', '건축학부에 있습니다.'],
	address: LOCATION.address,
	alt: '밤에 책상 위에 펴 놓은 흰 종이. 비스듬히 내려다본 전남대학교 광주캠퍼스의 건물과 길, 숲을 연필로 그렸다. 정문과 북문, 동문, 전남대공과대학 정류소에서 공과대학 2호관까지 걷는 길 네 갈래는 주황 색연필로 표시했다. 오른쪽 위에 스탠드가 켜져 있다.'
};

/** On the drawing, where each way begins. */
export const FROM: Record<Way, { name: string; walk: string }> = {
	gate: { name: '정문', walk: '걸어서 13분' },
	north: { name: '북문', walk: '걸어서 8분' },
	east: { name: '동문', walk: '걸어서 9분' },
	stop: { name: '전남대공과대학', walk: '정류소에서 6분' }
};
/** Where they all come to. */
export const TO = '공과대학 2호관';

export const PLACE = {
	office: ['건축학부 조교실은', '310호입니다.'],
	/** Opens the way from where one is to the building's own door. */
	route: { label: '길 찾기', href: 'https://map.kakao.com/link/to/전남대학교 공과대학 2호관,35.17904,126.90895' },
	alt: '연필로 그린 공과대학 2호관. 창이 가로로 길게 이어지는 4층 건물이고, 정면 가운데에 낮은 현관이 튀어나와 있다. 건물을 주황 색연필로 칠했고, 걸어오는 길이 그 현관까지 이어진다.'
};

export const WALK = {
	head: '2호관까지 걷는 시간',
	/** From the nearest. */
	rows: [
		{ from: '전남대공과대학 정류소', stops: ['공과대학에서', '가장 가깝습니다'], minutes: 6 },
		{ from: '북문', stops: ['도로교통공단 정류소'], minutes: 8 },
		{ from: '동문', stops: ['전남대동문,', '전남대스포츠센터 정류소'], minutes: 9 },
		{ from: '정문', stops: ['전대치과병원,', '전남대 정류소'], minutes: 13 },
		{ from: '서문', stops: ['용봉2휴먼시아아파트', '정류소'], minutes: 21 }
	],
	buses: { label: '버스 노선 보기', href: 'https://www.jnu.ac.kr/MainIntro/CampusInfo/Way' }
};

export const BEFORE = {
	head: '방문하기 전에',
	line: ['이메일로 사업단에', '미리 알려 주세요.']
};

export const CREDIT = { label: '지도 자료 © OpenStreetMap 기여자', href: 'https://www.openstreetmap.org/copyright' };
