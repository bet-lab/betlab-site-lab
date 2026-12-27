// The direction studies served by this spike. Each lives in its own route and its own
// `src/lib/<slug>/` folder so the studies never share styling.
// Round 1 scenes centred on ground heat exchange (kept as research-topic assets); round 2 keeps
// each design language and recasts the scene as the landing's starting point: buildings, cities
// and energy systems improved through data science, Bayesian statistics and AI. Round 3 starts
// from concepts agreed with the owner and designs the whole scroll, not only the first screen.
// A revision never replaces the study it revises: it gets its own `<slug>-v2` route and lib folder
// and is listed right after the original, so both stay comparable.
import type { Direction } from './board/data.js';

export const directions: Direction[] = [
	// Round 11 (2026-12-10): two whole sites, from the landing through every page of the menu, each
	// carrying the landing's language into the inner pages. The board shows the landing.
	{ slug: 'e1-points', round: 11, made: '2026-12-10', basis: 'd4-depthdots', label: 'E1', name: 'Dots that do the field’s work', nameKo: '점이 그 분야의 일을 한다 — 밤의 실사가 빛의 점으로 풀리고, 주제마다 같은 동네의 다른 자리에서 점이 일한다', primary: 'Josephmark' },
	{ slug: 'e1-points-v2', round: 11, made: '2026-12-10', label: 'E1 v2', name: 'Dots that do the field’s work, revised', nameKo: '점이 그 분야의 일을 한다(수정판) — 점이 굵어지고 머리줄과 발치가 전체 폭이 되며, 논문 수 그림을 걷고, 환경 장면을 폭풍 영상 위의 점으로 다시 지었다', primary: 'Josephmark' },
	{ slug: 'e1-points-v3', round: 11, made: '2026-12-15', label: 'E1 v3', name: 'Dots that do the field’s work, on a light or a dark page', nameKo: '점이 그 분야의 일을 한다(밝은 화면과 어두운 화면) — E1 v2에 밝은 화면을 더했다. 머리줄의 단추 하나로 바탕을 바꾸고, 글 면만 바탕을 따르며 장면은 밤으로 남는다', primary: 'Josephmark' },
	{ slug: 'e2-film', round: 11, made: '2026-12-10', basis: 'b3-cinematic-v9', label: 'E2', name: 'Readings painted onto the film', nameKo: '필름 속 사물에 읽기를 입힌다 — 흐린 낮의 실사 도시에 주제의 물리량을 한 색의 짙기로 입히고 작은 판독 패널이 선다', primary: 'T1 Energy' },
	{ slug: 'e2-film-v2', round: 11, made: '2026-12-10', label: 'E2 v2', name: 'Readings painted onto the film, rebuilt', nameKo: '필름 속 사물에 읽기를 입힌다(수정판) — 장면 여섯을 새로 찍어 레이어와 고정 카메라 영상으로 나누고, 색이 앞선을 따라 사물에 닿는다', primary: 'T1 Energy' },
	{ slug: 'e2-film-v3', round: 11, made: '2026-12-18', label: 'E2 v3', name: 'Readings painted onto the film, refined', nameKo: 'E2 v2 다듬은 판 — 결함을 고치고 판독 패널의 어두운 판을 걷었으며, 여는 장면은 한 해 동안 환기구를 여닫는 이중외피 타워로, 재생에너지는 해가 져도 땅이 이어서 내는 학교의 하루로, 실내 · 도시 환경은 사람마다 다르게 느끼는 사무실로 바꿨다', primary: 'T1 Energy' },
	{ slug: 'e3-strata', round: 11, made: '2026-12-11', label: 'E3', name: 'Strata: the photograph in layers', nameKo: '사진의 층 — 흐린 날의 건축 사진을 하늘과 건물로 갈라, 그 사이와 건물 위에서 그 분야의 계산이 움직인다', primary: 'Unknown, Untitled' },
	{ slug: 'e3-strata-v2', round: 11, made: '2026-12-18', label: 'E3 v2', name: 'Strata: the photograph in layers, refined', nameKo: 'E3 다듬은 판 — 결함을 고치고, 확률은 마당에 펼쳐 놓고 골라 짓는 도서관으로, AI는 물에 비친 디지털 트윈으로, 엑서지는 쓸모만큼 붉어지는 부엌으로, 재생에너지는 잘려 열리는 건물로, 환경은 바람이 돌아 식는 길과 방으로 바꿨다', primary: 'Unknown, Untitled' },
	// Round 10 (2026-12-09): landings for the lab site itself. All five carry the same header, the
	// five research topics and a way into each topic page; each is built in a different language so
	// the direction can be chosen before any detail.
	{ slug: 'r1-films', round: 10, made: '2026-12-09', label: 'R1', name: 'Five films', nameKo: '다섯 편의 필름 — 한 편의 영상이 세로 띠 다섯으로 갈라지고, 같은 다섯 영상이 목록과 문으로 자리를 옮긴다', primary: 'Lightship' },
	{ slug: 'r2-fields', round: 10, made: '2026-12-09', label: 'R2', name: 'Fields on the photograph', nameKo: '사진 위의 물리량 — 선 하나가 사진을 지나가며 사물에 그 양을 칠한다', primary: 'Scale AI' },
	{ slug: 'r3-ensemble', round: 10, made: '2026-12-09', label: 'R3', name: 'A bundle of possible futures', nameKo: '가능한 미래의 다발 — 선 다발 하나가 주제마다 꼴을 바꾸며 페이지 끝까지 이어진다', primary: 'Topology' },
	{ slug: 'r4-twin', round: 10, made: '2026-12-09', label: 'R4', name: 'The plant and its model', nameKo: '실물과 모델 — 스캔선이 설비 사진을 선 도면으로 바꾸고 그 위에 운영 화면이 맞물린다', primary: 'Etched' },
	{ slug: 'r5-emblems', round: 10, made: '2026-12-09', label: 'R5', name: 'One emblem, five forms', nameKo: '주제의 조형 — 밝은 바탕의 조형 하나가 주제마다 형태를 바꾼다', primary: 'Google DeepMind' },
	{ slug: 'r5-emblems-v4', round: 10, made: '2026-12-10', label: 'R5 v4', name: 'R5 revised: each form is a small piece of the built environment, and rests in motion', nameKo: 'R5 수정판 — 조형 다섯을 건물과 도시의 모형으로 바꾸고, 머무는 동안에도 조형이 움직인다', primary: 'Google DeepMind' },
	{ slug: 'r5-emblems-v5', round: 10, made: '2026-12-11', label: 'R5 v5', name: 'R5 v4 refined: the forms stand at one size, rest in clearer motion, and the reading part breathes', nameKo: 'R5 v4 다듬은 판 — 조형의 크기를 맞추고, 머무는 움직임을 키우고, 읽는 구간의 그림에도 불빛이 숨쉰다', primary: 'Google DeepMind' },
	// Round 9 (2026-12-07): a study from outside the earlier families. It was first built as the
	// landing of another site and brought here with the lab's words, header and ending.
	{ slug: 'k7-miniature', round: 9, made: '2026-12-07', label: 'K7', name: 'One model, lit where the camera looks', nameKo: '불이 켜지는 단면 모형 — 땅속까지 자른 긴 모형 위를 카메라가 옮겨 가고, 닿은 데까지 불이 들어온다', primary: 'Congrue' },
	// Round 8 (2026-12-04): earlier families rebuilt on generated images and video. Only the device of
	// each family is kept; the older studies stay as they are.
	{ slug: 'b4-footage', round: 8, made: '2026-12-04', basis: 'b3-cinematic-v2', label: 'B4', name: 'Instruments over footage', nameKo: '영상 위의 계측 — 설비·입면·기계실·거리의 영상 위에 계측선이 사물에 붙어 따라간다', primary: 'T1 Energy' },
	{ slug: 'k6-model', round: 8, made: '2026-12-04', basis: 'l1-lens', label: 'K6', name: 'A model and a reading lens', nameKo: '모형과 판독 렌즈 — 흰 모형 위를 렌즈가 지나가며 열·구역·신호로 읽는다', primary: 'mood K6' },
	{ slug: 'd4-depthdots', round: 8, made: '2026-12-04', basis: 'd3-nature', label: 'D4', name: 'Dots with depth', nameKo: '깊이를 가진 점묘 — 밤 사진이 점의 구름으로 풀리고 카메라가 그 깊이를 지나간다', primary: 'Josephmark' },
	{ slug: 'a4-lightlines', round: 8, made: '2026-12-04', basis: 'a3-instrument-v2', label: 'A4', name: 'A district drawn in light', nameKo: '빛으로 그린 구역 — 어두운 무대에서 빛의 선이 건물과 그 사이의 흐름을 그린다', primary: 'mood A4' },
	// Round 7: concepts that do not continue the earlier families. Generated images and video
	// (or carefully chosen stock) carry the screen; agreed with the owner from mood pictures first.
	{ slug: 'm1-material', round: 7, made: '2026-12-04', label: 'M1', name: 'One form, many materials', nameKo: '하나의 형태, 여러 재질 — 덩어리 하나가 남고 재질만 바뀐다', primary: 'BlueYard' },
	{ slug: 'm1-material-v2', round: 7, made: '2026-12-04', label: 'M1 v2', name: 'M1 revised: sharp while it rests, a portrait composition for phones', nameKo: 'M1 수정판 — 멈춘 동안에도 선명하게, 휴대폰은 세로 구도로', primary: 'BlueYard' },
	{ slug: 'h1-haze', round: 7, made: '2026-12-04', label: 'H1', name: 'One world in the haze', nameKo: '안개 속의 세계 — 이어진 안개 속을 카메라가 지나간다', primary: 'Montfort' },
	{ slug: 'h1-haze-v2', round: 7, made: '2026-12-04', label: 'H1 v2', name: 'H1 revised: scenes cross over inside the haze', nameKo: 'H1 수정판 — 장면이 안개 속에서 겹쳐 넘어간다', primary: 'Montfort' },
	{ slug: 'o1-objects', round: 7, made: '2026-12-04', label: 'O1', name: 'The specimen room', nameKo: '표본실 — 같은 크기의 흰 표본들', primary: 'Analogue' },
	{ slug: 'o1-objects-v2', round: 7, made: '2026-12-04', label: 'O1 v2', name: 'O1 revised: the wall re-sorts itself, parts slide apart in straight lines', nameKo: 'O1 수정판 — 격자가 분류대로 다시 정렬되고 부품이 직선으로 벌어진다', primary: 'Analogue' },
	{ slug: 'w1-weave', round: 7, made: '2026-12-04', label: 'W1', name: 'From facade to fabric', nameKo: '입면에서 직물로 — 창의 색실이 직물로 짜인다', primary: 'Artificial Societies' },
	{ slug: 'w1-weave-v2', round: 7, made: '2026-12-04', label: 'W1 v2', name: 'W1 revised: ordered thread lanes on phones, a larger weave', nameKo: 'W1 수정판 — 휴대폰 실의 길을 가지런히, 직물 칸을 크게', primary: 'Artificial Societies' },
	{ slug: 'p1-print', round: 7, made: '2026-12-04', label: 'P1', name: 'Overprint', nameKo: '겹치는 인쇄면 — 단색 망점 인쇄물이 겹친다', primary: 'Inferact' },
	{ slug: 'p1-print-v2', round: 7, made: '2026-12-04', label: 'P1 v2', name: 'P1 revised: a designed overprint colour, calmer inks', nameKo: 'P1 수정판 — 겹침색을 정한 잉크 세트', primary: 'Inferact' },
	// Round 6: the landing candidates rebuilt design-first. The topic walk-through, papers and
	// software sections are gone (they move to the research page); a few scenes, minimal copy.
	{ slug: 'b3-cinematic-v2', round: 6, made: '2026-12-03', label: 'B3 v2', name: 'Instruments over footage, design-first', nameKo: '영상 위의 계측 — 내용 구성을 걷어낸 수정판', primary: 'T1 Energy' },
	{ slug: 'b3-cinematic-v9', round: 6, made: '2026-12-05', basis: 'b3-cinematic-v2', label: 'B3 v9', name: 'B3 v2 revised: exergy shown as the colour of the steam itself', nameKo: 'B3 v2 수정판 — 엑서지 장면을 띠 대신 김 자체의 색으로', primary: 'T1 Energy' },
	{ slug: 'a3-instrument-v2', round: 6, made: '2026-12-03', label: 'A3 v2', name: 'Luminous lines and 3D, design-first', nameKo: '빛나는 선과 입체 — 내용 구성을 걷어낸 수정판', primary: 'Modal' },
	{ slug: 'f1-flow-v2', round: 6, made: '2026-12-03', label: 'F1 v2', name: 'Flow lines, design-first', nameKo: '흐름선 — 내용 구성을 걷어낸 수정판', primary: 'see notes' },
	{ slug: 'd3-nature', round: 6, made: '2026-12-03', basis: 'd2-nature', label: 'D3', name: 'Dots flowing in depth, design-first', nameKo: '점이 3차원으로 흐른다 — 2차 D2의 흐름을 랜딩 전체로', primary: 'Until Labs' },
	// Round 5: dynamic graphics other than particle scatter. Three extend the round-1 languages
	// (A, C, B) into whole landings; two try new devices (flow lines, a reading lens).
	{ slug: 'a3-instrument', round: 5, made: '2026-12-03', basis: 'a-instrument', label: 'A3', name: 'Luminous lines and 3D', nameKo: '빛나는 선과 입체 (1차 A 계열 확장)', primary: 'Modal' },
	{ slug: 'b3-cinematic', round: 5, made: '2026-12-03', basis: 'b-cinematic', label: 'B3', name: 'Instruments over footage', nameKo: '영상 위의 계측 (1차 B 계열 확장)', primary: 'T1 Energy' },
	{ slug: 'b3-cinematic-v8', round: 5, made: '2026-12-05', basis: 'b3-cinematic', label: 'B3 v8', name: 'B3 revised: exergy shown as the colour of the steam itself', nameKo: 'B3 수정판 — 엑서지를 띠 대신 김 자체의 색으로(붉은색에서 회색으로)', primary: 'T1 Energy' },
	{ slug: 'f1-flow', round: 5, made: '2026-12-03', label: 'F1', name: 'Flow lines', nameKo: '흐름선 — 사진 위로 가는 선이 흐른다', primary: 'see notes' },
	{ slug: 'l1-lens', round: 5, made: '2026-12-03', label: 'L1', name: 'Reading lens', nameKo: '판독 렌즈 — 사진은 그대로, 렌즈 안만 다르게 읽힌다', primary: 'see notes' },
	// Round 4: the photo-pointillism line (D) extended into whole landings, two agreed stories.
	{ slug: 's1-reality', round: 4, made: '2026-12-03', label: 'S1', name: 'Reality dissolves into the research figure', nameKo: '현실이 점으로 풀려 연구의 그림이 된다', primary: 'Until Labs' },
	{ slug: 's1-reality-v2', round: 4, made: '2026-12-03', label: 'S1 v2', name: 'S1 revised: opens on the photograph, then turns into dots', nameKo: 'S1 수정판 — 사진으로 열고 점으로 바뀐다', primary: 'Until Labs' },
	{ slug: 's1-reality-v3', round: 4, made: '2026-12-03', label: 'S1 v3', name: 'S1 revised: photograph first, short turn', nameKo: 'S1 수정판 — 사진으로 열되 전환을 짧게', primary: 'Until Labs' },
	{ slug: 's1-reality-v4', round: 4, made: '2026-12-03', basis: 's1-reality', label: 'S1 v4', name: 'S1 revised: finer pointillism from the first frame', nameKo: 'S1 수정판 — 처음부터 고운 점묘', primary: 'Until Labs' },
	{ slug: 's2-swarm', round: 4, made: '2026-12-03', label: 'S2', name: 'One swarm of dots, start to finish', nameKo: '한 장면에서 시작한 점이 끝까지 간다', primary: 'Until Labs' },
	{ slug: 's2-swarm-v2', round: 4, made: '2026-12-03', label: 'S2 v2', name: 'S2 revised: opens on the photograph, then turns into dots', nameKo: 'S2 수정판 — 사진으로 열고 점으로 바뀐다', primary: 'Until Labs' },
	// Round 3: concept agreed first, whole landing as one scroll experience.
	{ slug: 'k5-data-v2', round: 3, made: '2026-12-03', label: 'K5 v2', name: 'K5 revised: restrained type, quieter close', nameKo: '데이터가 결정이 되기까지 — 서체를 절제하고 마무리를 조용하게', primary: 'Datalands' },
	{ slug: 'a2-instrument', round: 2, made: '2026-12-03', basis: 'a-instrument', label: 'A2', name: 'Dark instrument', nameKo: '어두운 계측기·과학', primary: 'Modal' },
	{ slug: 'c2-editorial', round: 2, made: '2026-12-03', basis: 'c-editorial', label: 'C2', name: 'Light editorial data', nameKo: '밝은 편집·데이터', primary: 'Etched' },
	{ slug: 'd2-nature', round: 2, made: '2026-12-03', label: 'D2', name: 'Natural photography + WebGL', nameKo: '실사·자연 + WebGL 효과', primary: 'Until Labs' },
	{ slug: 'a-instrument', round: 1, made: '2026-12-03', label: 'A', name: 'Dark instrument', nameKo: '어두운 계측기·과학', primary: 'Modal' },
	{ slug: 'b-cinematic', round: 1, made: '2026-12-03', label: 'B', name: 'Cinematic industrial film', nameKo: '시네마틱 산업 영상', primary: 'T1 Energy' },
	{ slug: 'c-editorial', round: 1, made: '2026-12-03', label: 'C', name: 'Light editorial data', nameKo: '밝은 편집·데이터', primary: 'Etched' },
];
