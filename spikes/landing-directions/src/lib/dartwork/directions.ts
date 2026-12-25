// The dartwork landing studies, in board order. Each lives in its own route
// (src/routes/sites/dartwork/<slug>/) and its own src/lib/dartwork/<slug>/ folder, so the studies
// never share styling. A revision never replaces the study it revises: it gets its own
// `<slug>-v2` route and folder and is listed right after the original.
import type { Direction } from '#lib/board/data.js';

export const directions: Direction[] = [
	// Round 7: one study carried from the landing to the pages under it. O1 v2's beam and glass, with
	// the five fields as the company names them, a page for each field, About, Works and Contact.
	{ slug: 'object-site', round: 7, made: '2026-12-13', basis: 'object-v2', label: 'O1 E2E', name: 'The beam and glass, carried from the landing to every page', nameKo: 'O1 v2로 지은 사이트 한 벌 — 분야마다 유리 장비 하나를 빛이 지나며 켜고, 분야마다 쪽이 선다' },
	// Round 6: three directions led by the first screen's impression, from a wider set of references,
	// each with a revision that gives every field a scene of its own. The letters already taken go on
	// to the next number (L1 is liquid, S1 is solver).
	{ slug: 'lens', round: 6, made: '2026-12-09', label: 'L2', name: 'One desk, read five ways through a glass lens', nameKo: '한 책상, 다섯 가지 눈 — 책상 사진 위를 지나는 유리 렌즈 안에서만 같은 물건이 분야마다 다르게 읽힌다' },
	{ slug: 'lens-v2', round: 6, made: '2026-12-09', label: 'L2 v2', name: 'One lens over the object of each field', nameKo: 'L2 수정판 — 렌즈는 하나, 렌즈 밑의 장면은 분야마다 그 분야의 물건' },
	{ slug: 'scale', round: 6, made: '2026-12-09', label: 'S2', name: 'From a molecule to a city, the camera keeps pulling back', nameKo: '분자에서 도시까지 — 스크롤이 한 번의 긴 숏이 되어 카메라가 계속 물러난다' },
	{ slug: 'scale-v2', round: 6, made: '2026-12-09', label: 'S2 v2', name: 'Five scenes at five scales, a zoom between each', nameKo: 'S2 수정판 — 척도마다 선 장면 다섯, 그 사이를 넘기는 줌' },
	{ slug: 'ember', round: 6, made: '2026-12-09', label: 'E1', name: 'One amber light in a dark studio', nameKo: '한 불빛 — 어두운 스튜디오의 호박색 불빛 하나가 분야마다 다른 현상이 된다' },
	{ slug: 'ember-v2', round: 6, made: '2026-12-09', label: 'E1 v2', name: 'Five scenes in a dark studio, one subject for each field', nameKo: 'E1 수정판 — 어두운 스튜디오에서 분야마다 그 분야로 읽히는 대상 하나' },
	// Round 5: the five fields as footage with the field's work drawn on it; each drawing comes apart
	// into grains that gather into the next.
	{ slug: 'grain', round: 5, made: '2026-12-08', label: 'G1', name: 'Five fields on footage, each drawing coming apart into grains that gather into the next', nameKo: '실사 영상 위의 그림 다섯 — 그림이 입자로 풀려 다음 분야의 그림으로 모인다' },
	{ slug: 'grain-v2', round: 5, made: '2026-12-08', label: 'G1 v2', name: 'The five fields take turns on the first screen, and stand side by side under the last', nameKo: 'G1 다듬기 판 — 여는 화면에서 다섯 분야가 스스로 차례로 넘어가고, 끝에서 글 면이 걷히면 다섯이 나란히 선다' },
	// Round 4: revisions of round 3. Each field gets a subject of its own; one drawing hand and a
	// transition between scenes hold the page together.
	{ slug: 'solver-v2', round: 4, made: '2026-12-08', label: 'S1 v2', name: 'A different problem solved live for each field, drawn as matter in light', nameKo: 'S1 다듬기 판 — 주제마다 다른 문제가 그 자리에서 풀려 빛을 받는 물질로 그려진다' },
	{ slug: 'liquid-v2', round: 4, made: '2026-12-08', label: 'L1 v2', name: 'Liquid metal that draws a different subject for each field', nameKo: 'L1 다듬기 판 — 액체 금속이 주제마다 다른 대상을 그린다' },
	{ slug: 'type-v2', round: 4, made: '2026-12-08', label: 'T1 v2', name: 'The letters of a question become its field, and the word does that field\'s work', nameKo: 'T1 다듬기 판 — 물음의 글자가 낱말이 되어 무대를 채우고, 낱말이 그 주제의 일을 제 모양으로 한다' },
	{ slug: 'instrument-v2', round: 4, made: '2026-12-08', label: 'I1 v2', name: 'A drawing for each field, in one ink line and one red', nameKo: 'I1 다듬기 판 — 주제마다 그 주제의 대상을 같은 먹선과 붉은 선 하나로 따로 그린다' },
	// Round 3: effects the earlier studies do not use, one per study, each carrying the five fields.
	{ slug: 'solver', round: 3, made: '2026-12-08', label: 'S1', name: 'A field solved live, handed from one problem to the next', nameKo: '살아 있는 계산 — 그 자리에서 풀리는 장 하나가 주제마다 다음 문제를 넘겨받는다' },
	{ slug: 'liquid', round: 3, made: '2026-12-08', label: 'L1', name: 'One liquid-metal surface, a state for each field', nameKo: '액체 금속 표면 — 표면 한 장이 끊기지 않은 채 주제마다 다른 상태가 된다' },
	{ slug: 'type', round: 3, made: '2026-12-08', label: 'T1', name: 'The letters of a question move to spell its field', nameKo: '문제가 답이 되는 글자 — 물음 문장의 글자가 자리를 옮겨 주제의 낱말이 된다' },
	{ slug: 'instrument', round: 3, made: '2026-12-08', label: 'I1', name: 'One signal on recording paper, read a different way in each field', nameKo: '계측기 화면 — 기록지 위의 신호 하나를 주제마다 다른 꼴로 읽는다' },
	// Round 2: one device that carries the whole scroll, taking a different form in each field.
	{ slug: 'quiet-v2', round: 2, made: '2026-12-08', label: 'Q1 v2', name: 'One point cloud, a form for each field', nameKo: 'Q1 수정판 — 점구름 한 벌이 분야마다 다른 형태로 바뀌며 페이지 끝까지 이어진다' },
	{ slug: 'object-v2', round: 2, made: '2026-12-08', label: 'O1 v2', name: 'One beam through a different piece of glass for each field', nameKo: 'O1 수정판 — 한 줄기 빛이 분야마다 다른 유리 조각을 지나 끝까지 간다' },
	{ slug: 'journey-v2', round: 2, made: '2026-12-08', label: 'J1 v2', name: 'One building, walked to the end', nameKo: 'J1 수정판 — 한 건물의 방을 걸으며 방마다 분야의 물건이 서 있다' },
	// Round 1: four directions for the first screen and the page under it.
	{ slug: 'quiet', round: 1, made: '2026-12-08', label: 'Q1', name: 'A quiet page with a particle scene', nameKo: '절제 + 입자 장면 — 정돈된 밝은 페이지 위에서 점구름이 한 다발로 모인다' },
	{ slug: 'object', round: 1, made: '2026-12-08', label: 'O1', name: 'One object', nameKo: '오브제 하나 — 거친 유리가 광학면이 되는 막대를 빛이 지나간다' },
	{ slug: 'miniature', round: 1, made: '2026-12-08', label: 'M1', name: 'A miniature world', nameKo: '미니어처 세계 — 한 판에 놓인 모형을 따라가며 불이 켜진다' },
	{ slug: 'journey', round: 1, made: '2026-12-08', label: 'J1', name: 'A scroll-driven 3D scene', nameKo: '스크롤 3D 장면 — 한 건물의 홀 넷을 걸어서 지나간다' }
];
