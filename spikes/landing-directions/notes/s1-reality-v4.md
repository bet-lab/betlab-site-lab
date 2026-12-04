# S1 v4 — 첫 화면부터 고운 점묘 (`/s1-reality-v4/`)

원본 S1(`notes/s1-reality.md`)의 수정 버전. 코드는 `src/lib/s1-reality-v4/`, `src/routes/s1-reality-v4/`로 복사했다.
사진 단계 없이 첫 화면이 점묘인 것은 S1과 같고, **점묘를 곱게** 해서 장면이 한눈에 알아보이게 했다. 그 뒤(흐름, 구역 길이 250svh,
네 주제·카드·논문·합류)는 S1과 같다.

## 왜

소유자 판정: *"기존의 너무 거친 점묘로 인해 사진의 원형상이 알아보기 힘든 부분을 조금 더 매끈한 점묘로 만들어보던가."*

## 무엇이 다른가 (여는 장면만)

| 항목 | S1 | v4 |
|---|---|---|
| 칸(지터 격자) | 데스크톱 4.4px, 휴대폰 4.0px | **2.8px / 2.3px** |
| 점 수 | 약 6.7만 / 2.1만 | **약 16.5만 / 6.2만** (예산 26만 / 8만 안) |
| 점 지름 | 3–8px × 0.92(무작위) | **국소 디테일로**: 하늘·물 3.5px(휴대폰 3.0) → 윤곽·불빛 1.7px(1.5), ±14% |
| 위치 지터 | 칸의 0.95 | **0.55** (선이 덜 흔들림) |
| 밝기 지터 | ±7% | ±3% |
| 밑바탕 | 원본을 20칸 폭으로 흐림, 밝기 0.55 | **5칸 폭으로만 흐림, 밝기 0.42** — 점 사이로 형태가 비치되 어둡게 눌러 점이 도드라짐 |

- 국소 디테일 = 이웃 칸 밝기 차(가로+세로) × 2.2, 0..1. 밝은 불빛(밝기 0.42–0.8)도 디테일로 쳐서 창이 작은 점으로 또렷하다.
- 흐름 밀도: 점이 떠날 때 S1 밀도에 맞춰 솎는다. 남는 비율 = (v4 칸 / S1 칸)² ≈ 데스크톱 0.40, 휴대폰 0.33(불빛 점은 1.6배 더 남김).
  나머지는 출발하며 사라진다. 흐름 화면은 S1과 같은 밀도.
- 다른 구역 무대(네 주제)는 S1 그대로(칸 4.2/3.6px). 이 노트의 값은 여는 장면에만 해당.
- 새 `Figure` 선택 필드(`types.ts`): `jitter`, `toneJitter`, `sizeOf(dot, r)`, `underlay {blur, dim}`; `DotIn.edge`. 지정하지 않으면 S1 동작.

## 잰 값

- 첫 화면(빌드본): 1440×900 100% 확대에서 둥근 점이 낱낱이 보이고, 돔·다리·사무동의 창 격자·물에 비친 불빛이 알아보인다.
- 프레임 간격(빌드본, 헤드리스 Chromium·Metal): 처음 2.6화면 1440×900 중앙·p95 16.7ms, 390×844 p95 16.7ms. 전체 스크롤 1440×900 p95 16.7ms(최대 50ms 한 번).

## 조정하는 곳

`src/lib/s1-reality-v4/figures/opening.ts`:
- `CELL`(칸) — 작을수록 곱고 점이 많다. `keep`은 자동 계산.
- `sizeOf`의 `big`/`small`(하늘·물 / 윤곽·불빛 지름)과 지수 0.7.
- `jitter`, `toneJitter`.
- `underlay.blur`(칸 수 단위 흐림)와 `underlay.dim` — dim을 올리면 사진처럼, 내리면 점이 더 도드라진다(0.62에서는 100%에서 점이 결로 묻혀 0.42로 내림).

## 캡처

빌드본 정확한 위치: `~/scratch/betlab-site-design-2026-12-03/captures-exact/s1-reality-v4/` (0·0.45·0.9화면, 두 크기).

## 못 한 것

- 실기 GPU(특히 휴대폰 6만 점)에서의 프레임. 고해상도(DPR 3) 휴대폰 실기 확인 안 함.

## 화면에서 제작 메모를 걷은 뒤(2026-12-04)

지운 문구(어디 · 전 → 후):

| 어디 | 전 | 후 |
| --- | --- | --- |
| 페이지 구석 | 시안 배지(`SpikeBadge` "S1 v4") | 없음(불러오는 줄도 지움) |
| `<title>` | `betlab · S1 v4 · Reality dissolves into the research figure` | `betlab · Building Energy Technology lab` |
| 설명 메타 | "Direction study S1 for the betlab landing page: …" | "betlab, the Building Energy Technology lab at Chonnam National University." |
| 첫 장면 우하단 | 크레딧 "Temporary stock · K. Trolle, CC BY 4.0, modified" | 없음(스타일 포함) |
| 연구 장면 넷 우하단 | 크레딧 "Temporary stock · 작가, Pexels(또는 CC)" (`credit` 속성·필드 포함) | 없음 |
| 그림 속 글자(캔버스) | 네 그림의 오른쪽 아래 "illustrative", "illustrative forecast", "illustrative network" | 엑서지·ML 그림은 줄 자체를 지움, 네트워크·예측 그림은 "network"·"forecast" |
| 푸터 | 세 번째 칸 "Temporary stock" + 사진 출처 다섯 줄 | 칸 전체 없음(주소·목록 두 칸만 남음) |
| 프로젝트 절 | 안내문 "Project pages are being written. The cards below hold their place.", 카드 셋("placeholder" 표시 · 지어낸 프로젝트 제목 · "Project page coming") | 프로젝트 카드 전체를 화면에서 뺌. 절의 머리(같은 제목 "Where the figures go to work.")가 소프트웨어 소개 문장을 이어받고, 쪽 번호가 (06) Software · (07) Publications · (08) Join 으로 당겨졌다. `#projects` 링크는 이 절로 간다 |

실제 사이트 전에 바꿀 것:

- 임시 매체: 첫 장면 사진(항구 야경)과 연구 장면 사진 넷(배관·외벽·제어실·냉각탑)은 스톡 사진이다(출처·라이선스는 `media-manifest.json`·`static/s1-reality-v4/MEDIA.md`). 크레딧 줄을 이 시안에서 뺐다. 라이선스가 요구하는 표기가 있으면 연구실 자체 사진으로 바꿀 때 최종판의 형식으로 둔다.
- 지어낸 값: 그림 속 곡선·눈금·라벨 값 전부는 설명용 수치다(연구실 측정값이 아니다).
- 지어낸 프로젝트: 빼기 전 카드의 제목 셋("A heat-pump network for a mixed-use block" 등)은 실제 프로젝트가 아니었다. 공개할 프로젝트가 생기면 실제 제목으로 소프트웨어 위에 다시 둔다(`DotCard` 컴포넌트는 그대로 있다).
- 저작자 표기(바로잡음): 첫 장면 사진(K. Trolle, CC BY 4.0, modified)의 표기는 푸터에 "Photo: K. Trolle, CC BY 4.0, modified"로 남겼다. Pexels 사진은 표기 의무가 없어 뺐다. 위 표의 "크레딧 줄을 뺐다"는 임시 스톡 표시만을 뜻하고, CC 라이선스가 요구하는 표기는 최종판의 형식으로 되돌렸다.
