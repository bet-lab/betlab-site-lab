# S1 v3 — 짧은 turn (`/s1-reality-v3/`)

S1 v2(`notes/s1-reality-v2.md`)의 수정 버전. 코드는 `src/lib/s1-reality-v3/`, `src/routes/s1-reality-v3/`로 복사했다.
여는 장면이 선명한 사진에서 시작해 점으로 바뀌는 안무(불 켜진 창 먼저 → 초점에서 바깥으로 앞선)는 v2와 같고, **길이만** 다르다.
그 뒤는 S1과 같다.

## 왜

소유자 판정: *"매끈한 사진에서 점묘로 가는 구간이 너무 길어."* v2는 0.9화면 동안 바뀌었다.

## 무엇이 다른가

| 항목 | v2 | v3 기본 | v3 `?turn=auto` |
|---|---|---|---|
| turn 구동 | 스크롤 0 → 0.9화면 | 스크롤 0 → **0.3화면** | 시간: 무대가 열린 뒤 1.3초에 시작, 1.6초 동안(ease in-out) |
| 여는 구역 길이 | 340svh | **280svh** (100 + 30 + 150) | **250svh** (S1과 같음; turn에 스크롤을 쓰지 않음) |
| 진입(어둠 → 유기적 열림) | 약 2.9초 | 같음 | 4배 빠르게(약 0.7초) — 그래야 사진이 서 있는 시간이 남음 |
| 시간 평활 | `dt × 6` (약 0.17초) | 같음 — 빠른 휠에도 튀지 않음 | 같음 |

- `?turn=auto`: 빌드본에서 잰 시각(헤드리스, 로드 기준) — 0.65초 열리는 중, 약 1.2–2.2초 선명한 사진 전체, 2.2–3.3초 turn, 3.5초엔 점 상태.
  turn이 끝나기 전에 스크롤하면 남은 turn을 0.3초 안에 끝낸다(점프 없음). 시계는 벽시계 기준이라 프레임이 떨어져도 늘어나지 않는다.
- `?turn=<n>`: turn에 쓰는 스크롤 길이(화면 수, 0 < n ≤ 3). 예: `?turn=0.5`. 구역 길이도 따라 바뀐다.
- 프리렌더된 HTML에는 기본값(280svh)이 들어 있고, 쿼리는 브라우저에서 읽는다.
- 줄임 동작: v2와 같다(선명한 정지 사진 + 첫 문장).

## 잰 값

- turn 범위: 0–0.3화면(1440×900에서 0–270px, 390×844에서 0–253px). 0.15화면 = turn 50%(불빛 점이 맺히고 바깥은 아직 사진), 0.3화면 = 점 상태.
- 점 수·점 크기: v2·S1과 같다(데스크톱 약 7만, 칸 4.4px, 지름 3–8px × 0.92; 휴대폰 약 2.3만, 칸 4.0px).
- 프레임 간격(빌드본, 헤드리스 Chromium·Metal, 처음 2.6화면): 1440×900 중앙 16.7ms·p95 16.7ms, 390×844 p95 16.7ms.

## 조정하는 곳

- 기본 길이: `src/routes/s1-reality-v3/+page.svelte`의 `TURN_DEFAULT`(구역 높이는 인라인으로 따라감; CSS의 280svh는 프리렌더 초기값).
- auto: 같은 파일의 `AUTO_HOLD`(무대가 열린 뒤 기다림), `AUTO_DUR`(turn 길이), 진입 가속 `openSpeed={auto ? 4 : 1}`, 서두름 0.3초.
- 안무(창 먼저/앞선): `src/lib/s1-reality-v3/shaders.ts`의 `turnKey()`와 바탕 패스의 `pk`·`lk` — v2 노트 참고.

## 캡처

빌드본 정확한 위치: `~/scratch/betlab-site-design-2026-12-03/captures-exact/s1-reality-v3/`
(0·0.15·0.3·0.45·0.9화면, 두 크기; `auto-0.5s.png`·`auto-2.0s.png`·`auto-3.5s.png`는 데스크톱 DPR 1, 화면 저장 지연으로 실제 시각은 0.65·2.22·3.70초).

## 못 한 것

- 실기 노트북·휴대폰 GPU에서의 프레임과 auto 타이밍(사진이 늦게 오는 느린 망에서는 무대가 열리는 시점부터 센다).

## 화면에서 제작 메모를 걷은 뒤(2026-12-04)

지운 문구(어디 · 전 → 후):

| 어디 | 전 | 후 |
| --- | --- | --- |
| 페이지 구석 | 시안 배지(`SpikeBadge` "S1 v3") | 없음(불러오는 줄도 지움) |
| `<title>` | `betlab · S1 v3 · Reality dissolves into the research figure` | `betlab · Building Energy Technology lab` |
| 설명 메타 | "Direction study S1 for the betlab landing page: …" | "betlab, the Building Energy Technology lab at Chonnam National University." |
| 첫 장면 우하단 | 크레딧 "Temporary stock · K. Trolle, CC BY 4.0, modified" | 없음(스타일 포함) |
| 연구 장면 넷 우하단 | 크레딧 "Temporary stock · 작가, Pexels(또는 CC)" (`credit` 속성·필드 포함) | 없음 |
| 그림 속 글자(캔버스) | 네 그림의 오른쪽 아래 "illustrative", "illustrative forecast", "illustrative network" | 엑서지·ML 그림은 줄 자체를 지움, 네트워크·예측 그림은 "network"·"forecast" |
| 푸터 | 세 번째 칸 "Temporary stock" + 사진 출처 다섯 줄 | 칸 전체 없음(주소·목록 두 칸만 남음) |
| 프로젝트 절 | 안내문 "Project pages are being written. The cards below hold their place.", 카드 셋("placeholder" 표시 · 지어낸 프로젝트 제목 · "Project page coming") | 프로젝트 카드 전체를 화면에서 뺌. 절의 머리(같은 제목 "Where the figures go to work.")가 소프트웨어 소개 문장을 이어받고, 쪽 번호가 (06) Software · (07) Publications · (08) Join 으로 당겨졌다. `#projects` 링크는 이 절로 간다 |

실제 사이트 전에 바꿀 것:

- 임시 매체: 첫 장면 사진(항구 야경)과 연구 장면 사진 넷(배관·외벽·제어실·냉각탑)은 스톡 사진이다(출처·라이선스는 `media-manifest.json`·`static/s1-reality-v3/MEDIA.md`). 크레딧 줄을 이 시안에서 뺐다. 라이선스가 요구하는 표기가 있으면 연구실 자체 사진으로 바꿀 때 최종판의 형식으로 둔다.
- 지어낸 값: 그림 속 곡선·눈금·라벨 값 전부는 설명용 수치다(연구실 측정값이 아니다).
- 지어낸 프로젝트: 빼기 전 카드의 제목 셋("A heat-pump network for a mixed-use block" 등)은 실제 프로젝트가 아니었다. 공개할 프로젝트가 생기면 실제 제목으로 소프트웨어 위에 다시 둔다(`DotCard` 컴포넌트는 그대로 있다).
- 저작자 표기(바로잡음): 첫 장면 사진(K. Trolle, CC BY 4.0, modified)의 표기는 푸터에 "Photo: K. Trolle, CC BY 4.0, modified"로 남겼다. Pexels 사진은 표기 의무가 없어 뺐다. 위 표의 "크레딧 줄을 뺐다"는 임시 스톡 표시만을 뜻하고, CC 라이선스가 요구하는 표기는 최종판의 형식으로 되돌렸다.
