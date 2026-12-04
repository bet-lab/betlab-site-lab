# 방향 B2 — 시네마틱, 해 질 녘 도시 (구현 기록)

1차 B(`/b-cinematic/`)의 디자인 언어 — 색의 역할, 서체 사다리, 배치, 컴포넌트, 움직임 문법 — 를 그대로 두고 장면과 카피만
랜딩의 역할에 맞게 다시 지었다. 페이지 `/b2-cinematic/`, 코드 `src/routes/b2-cinematic/`, `src/lib/b2-cinematic/`(1차에서
복사, import 없음), 매체 `static/b2-cinematic/media/`(git 무시, 출처는 `static/b2-cinematic/MEDIA.md`).

## 한 가지 아이디어

**해 질 녘 도시, 건물들에 불이 켜진다.** 고정 카메라 타임랩스 한 컷. 푸른 시간의 도시가 흰 막 너머로 드러나고, 약 10초에 걸쳐
다리와 창에 불이 켜진다. 그 사이 건물 두 곳에 붙은 HUD가 예측 곡선과 예측 구간(밴드)을 그린다. 규모(도시)·데이터와
불확실성(밴드)·배움(헤드라인)은 체크리스트가 아니라 이 한 장면의 배경이다. 설비실·실내 컷은 넣지 않았다(조정자 지시).

## 지은 그대로의 reference lock (1차와 달라진 곳만)

```text
Scene: 해 질 녘 도시 타임랩스 1컷(8.1 s, 0.7배속 ≈ 11.6 s 반복, 디졸브로 이음매 없음). 카메라 고정 → HUD 앵커 고정
Headline: "Buildings and cities that learn" (5단어, 52px/1 weight 300, 2줄) — T1 규칙 4~8단어 가벼운 주장
HUD: 1~2개(데스크톱 2, 휴대폰 1). 건물 위 원형 표지 + 꺾인 지시선 + 이름 타이핑 → 132×34 예측 곡선(관측 실선 → 예측 중앙값 점선
     + 흰 20~26% 밴드 + '지금' 세로선)이 왼쪽부터 그려짐 → 값 타이핑 → ILLUSTRATIVE
Narrative: 건물·지구·설비 전반 + 데이터 사이언스·베이지안 통계·머신러닝 + 설계·리트로핏·운영 개선. 아래 연구 주제 4개 목록
Grade: 채도 0.62, 그늘 약간 차갑게 — 1차(0.38)보다 덜 뺐다. 해 질 녘 지평선의 온기와 불빛이 장면의 사건이라서
그대로: 토큰, Public Sans 300/400 + Spline Sans Mono, 유리 내비·버튼·소식 카드(Applied Energy 2026), 흰 막 진입,
        워드마크 조립, 스크롤 축소(8px·80px), 흰 서술 구역, 휴대폰 Menu 패널, 닫는 색인 footer
```

## Decision ledger

| 결정 | 출처 | 지킬 역할 | 이유 |
|---|---|---|---|
| 해 질 녘 → 불이 켜지는 도시 타임랩스 한 컷 | 2차 절 B2 장면 + 조정자 좁힘("아름다운 한 장면") | 영상이 주인공, 사건은 불이 켜짐 | 도시 규모의 built environment가 살아 움직이는 순간. 랜딩의 출발점으로 국소 주제가 아님 |
| 한국 장면 대신 이 컷 | 후보 약 30개 비교 | 보는 즐거움 우선 | 한국 컷(한강 일몰, 아파트 단지 항공, 밤 아파트)은 불이 켜지는 사건이 없거나 상표 간판이 큼 |
| 고정 카메라 | 원본 특성 | HUD가 건물에 정확히 붙음 | 앵커 추적 키프레임 불필요 |
| 첫 재생 = 푸른 시간(불 꺼짐) | 이야기 순서 | 진입 → 불이 켜짐 | 흰 막이 걷히며 도시가 드러나고 곧 불이 켜짐. 포스터 = 첫 프레임이라 전환에 이중 상 없음 |
| HUD = 건물별 예측 곡선 + 밴드 | 2차 절 B2 + Anduril 차용 | 2개 이하, 하늘·능선의 어두운 곳에 글 | 데이터·불확실성 층을 한 번에. 장면을 가리지 않게 작게 |
| 헤드라인 "Buildings and cities that learn" | 카피 후보 2안 중 선택 | 가벼운 주장 | "Data science for the built environment"는 범주 설명이라 정확하지만, 불이 켜지는 도시 장면과 짝을 이루는 것은 '배우는 도시'라는 약속. 무엇으로(데이터·베이지안·AI)는 서술 구역이 말함 |
| 등급 채도 0.62 | 1차 등급의 완화 | 색은 사진 속 실물에만 | 해 질 녘 색과 불빛이 장면의 사건이라 1차만큼 빼면 죽음 |
| 상단 스크림 강화 + 워드마크 은은한 그림자 | 대비 측정 | 흰 글자 대비 | 밝은 하늘 위 워드마크: 휴대폰에서 3.15:1 → 보강 |

## 쓴 관찰

1차 기록(`notes/b-cinematic.md`)의 T1·Anduril 관찰을 그대로 쓴다(흰 막 진입, 마크 조립, 스크롤 축소, 휴대폰 구도, HUD 타이핑).

## 가짜(설명용)인 것

- HUD 값: `BLDG 01 · OFFICE TOWER`, `NEXT 6 H · 412 ± 38 KW`, `DISTRICT 14 · HOMES`, `EVENING PEAK · 1.8 ± 0.3 MW` —
  이름·값 모두 지어냄. 예측 곡선과 밴드는 코드로 만든 매끈한 가짜 곡선(`film.ts`의 `trace()`). 라벨마다 ILLUSTRATIVE,
  크레딧 줄에 "HUD values illustrative".
- 영상은 betlab 것도, 한국 도시도 아닐 수 있다(장소 미확인 — MEDIA.md). 화면에 "Temporary stock footage".
- 헤드라인·서술 문단은 제안 문구다(사실 주장·숫자 없음). 소식 카드는 content.ts 실제 논문 그대로.

## DIRECTIONS.md(2차 절)에서 벗어난 점과 이유

1. 몽타주(항공·외피·설비실·실내) → 한 컷: 조정자 추가 지시("아름다운 한 장면이 몽타주보다 낫다").
2. 한국 도시 아님(아마 중국 충칭): 한국 후보 중 불이 켜지는 사건이 있는 고품질 컷을 찾지 못함. 사용자 판단 필요.
3. 원본 1080p라 4K 화면에서 무름. 휴대폰 컷은 608px 폭 잘라내기.
4. 휴대폰은 HUD 1개(지구 라벨은 세로 잘라내기 밖).
5. 1차와 같은 공통 이탈(유리 .58, 내비 간격 26px, 닫는 색인 footer, favicon data:)을 그대로 이어받음.

## 남은 문제

- 장소가 한국이 아닐 수 있다 — 실제 사이트는 광주·서울의 해 질 녘 타임랩스를 직접 찍는 것이 맞다.
- 반복 이음매는 1.2 s 디졸브(밤 → 푸른 시간)라, 불이 사그라들며 하늘이 밝아지는 순간이 보인다.
- 0.7배속이라 원본 30fps가 21fps로 재생된다(타임랩스라 거의 티 나지 않음).
- 캡처 시점(약 5 s)에는 불이 막 켜지기 시작한 장면이 찍힌다. 불이 다 켜진 장면은 reduced 캡처가 보여 준다.
- svelte-autofixer: issues 0. `bind:this`→attachment 제안만 남음(1차와 같음).
- Chromium에서만 확인.

## 사용자가 볼 곳

- http://127.0.0.1:18392/b2-cinematic/ (`pnpm dev --host 127.0.0.1 --port 18392 --strictPort`)
- 캡처: `~/scratch/betlab-site-design-2026-12-03/captures/b2-cinematic/` (1440·390 × 기본·스크롤 0.6·reduced)
- 진입 시간열 `b-work/b2/interact/intro-sheet.png`, 휴대폰 메뉴 `b-work/b2/interact/menu-open-390.png`
- 후보 비교 `b-work/b2/prev-sheet.png`, `b-work/b2/prev2-sheet.png`, 원본 시간 띠 `b-work/b2/dl/seoul-strip.jpg`

## 화면에서 제작 메모를 걷은 뒤(2026-12-04)

지운 문구 (어디 · 전 → 후):

- 첫 화면 오른쪽 아래 크레딧 줄 · `Temporary stock footage · Liuuu _61 / Pexels, Pexels License ↗` / `HUD values illustrative` → 줄 전체와 CSS 지움. Pexels License는 저작자 표시를 요구하지 않아 최종판에 실릴 표시가 아니라고 보았다. 카드·버튼의 위치와 간격은 크레딧이 절대 위치였으므로 그대로 둔다
- 영상 위 판독 라벨 3줄째 · `illustrative`(타이핑이 끝나면 나타나던 작은 글) → 지움
- 영상 설명(스크린리더용) · `Background film (temporary stock footage): … the numbers are illustrative, not measurements.` → `Background film: a city skyline … for two buildings.`
- 푸터 목차 아래 · `Chapters beyond the first screen are not built in this direction study.` → 지움
- `<title>` · `betlab · B2 — cinematic city at dusk` → `betlab — buildings and cities that learn`
- 설명 메타 · `… — direction study B2.` → `… .`
- `SpikeBadge` 불러오기와 사용 → 지움

실제 사이트 전에 바꿀 것 (화면 밖 기록):

- 배경 영상은 임시 스톡이다(Pexels, 제목의 서울이라는 위치는 확인되지 않았다). 출처·허가는 `static/b2-cinematic/MEDIA.md`와 `film.ts`의 `credit`에 있다. 실제 사이트에서는 연구실이 쓸 수 있는 영상으로 바꾼다.
- 영상 위의 예측 곡선·구간·수치 라벨(HUD)은 지어낸 값이며 실제 측정이 아니다.
