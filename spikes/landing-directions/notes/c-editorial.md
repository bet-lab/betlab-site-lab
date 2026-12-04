# 방향 C — 밝은 편집·데이터 (구현 기록)

경로 `/c-editorial/`. 주 참고 Etched(Refero 스타일 `bd037bb7-…`), 보조 Rerun(움직임 관찰만).
코드는 `src/routes/c-editorial/+page.svelte`, `src/lib/c-editorial/`(load·ridge·Ridgeline·Header·Specimen).

## 지은 그대로의 reference lock

```text
Primary reference/direction: Etched — 기술 단행본에 찍힌 기계, 은회색 종이, 가는 선, 담담한 문장
Preserve: (1) 객체가 첫 주장 — 1440×900에서 위 795px 캔버스, 그 아래 12px 띄워 가운데 52px/1.32 레귤러 범주 한 줄
          (2) 제도 틀 — x=20·109·1331·1420의 0.5px 20% 검정 선(89px 채널 둘), 기술 서술은 1px 12% 가운데 솔기
          (3) 행동은 홈 — 44px 검은 직사각형, 14px 대문자 IBM Plex Mono .12em, 7px 채운 삼각 화살표
          (4) 회색 종이와 검정 잉크 — 색은 예측 띠(구리색)에만
          (5) 모서리 0, 그림자 없음(헤더 아래 선도 border, box-shadow 아님)
Borrow only: Rerun — 원근으로 겹친 판이 가까운 쪽부터 조립되고, 시간·포인터에 따라 아주 조금 표류
Role rules: 구리색 #b4602f(α .15 p10–90 / .3 p25–75 / .6 중앙선) = 예측 띠에만. 검정 = 글자·행동 막대·객체.
            흰색 = 어두운 객체 위 반전 글자와 Join 슬롯(종이 위에서는 검정 슬롯으로 바뀜).
Media strategy: Canvas2D로 짓는다. 합성 부하 1년(결정론적 시드). 판 왼쪽 아래 "synthetic data · illustrative".
Reject: 둥근 모서리·알약·그림자, 흰 캔버스, 색 띠 구역, 굵은 디스플레이, 객체 위 큰 슬로건·CTA 두 개
Token commitments (실제 값):
  paper #edeeec · ink #0b0b0b · paragraph #4a4a48 · hairline rgba(0,0,0,.2) · seam rgba(0,0,0,.12) · reverse #fff
  forecast #b4602f α .15/.3/.6
  type: IBM Plex Sans Variable 400 (display 52/1.32 −.02em, chapter 27/1.32, item 21, body 17/1.6, nav 16/1.2 −.02em),
        워드마크만 500 17px; IBM Plex Mono 400 (utility 13–14 −.02em, action 14 대문자 .12em, 그림 라벨 11–12)
  header: 공지 줄 32px + 내비 줄 56px(아래 '벗어난 점' 1) · 스크림 232px 그라디언트 + blur(14px) 마스크
```

## 객체 — 1년 부하 원근 능선

- 하루 곡선 365개(시간별 24점 → Catmull–Rom으로 15분 간격)를 아래에서 올려다본 원근으로 쌓았다. 가장 가까운 줄
  (가장 오래된 날, 12월 초)이 화면 위·양옆 밖으로 나가고, 가장 먼 줄(오늘)이 소실점 쪽으로 540px 폭까지 좁아진다.
  깊이는 로그 등간격(가까움:멂 = 6:1), 줄 높이는 원근 배율에 비례해 아래로 매달린다.
- 숨은선 제거는 부동 지평선(floating horizon) 알고리즘 — 가까운 줄부터 그리며 열마다 지금까지의 가장 낮은 y를
  기억하고, 그보다 아래로 나온 부분만 그린다. 그래서 큰 면을 매번 채우지 않고 선만 긋는다.
- 가까운 줄(원근 배율 ≳ 1.9)은 잉크로 채워 "조립체의 어두운 밑면"이 되고, 그 줄의 곡선은 흑연색 하이라이트가 된다.
  먼 줄은 종이 위 검은 0.5px 선이다. 사이 몇 줄만 회색 단계(전환 폭 0.175→0.19)를 둔다.
- 줄 양 끝에 24시간 폭의 3.5% 짜리 플랜지(기준선으로 되돌아가는 짧은 곡선)를 달아, 줄 끝이 소실점으로 가는
  한 직선 위에 맞물리게 했다 — Etched의 케이스 모서리처럼 대각선 가장자리가 생기고 아래 양옆에 종이가 남는다.
- 예측 띠: 오늘 줄(13:00 발행 이후)과 미래 2일(깊이 간격을 4.5%씩 벌려 아래로 매달림)에만. 4.2초마다 새 예측을
  1.1초 동안 보간해 바꾼다. 띠 아래에 작은 시간축(00·06·12·18·24 h).
- 검토 반영(2026-12-03): 띠에도 줄과 같은 플랜지를 달아 밤 시간 끝이 원근 외곽선 안에서 기준선으로 돌아가게 했고
  (미래 줄은 가장 먼 관측 줄보다 좁다), 13:00 경계는 띠가 관측값에서 한 시간에 걸쳐 0부터 벌어지게
  (`anchorBand`, 표본 그림도 같은 처리) 하고 잉크 헤어라인 하나로 표시했다.
- 움직임: 0.15초 뒤 가까운 줄부터 1.5초에 걸쳐 각 줄이 0→24시 방향으로 그려지며 살짝 위에서 자리 잡는다(조립).
  2.3초부터 구리 띠가 0.7초에 들어온다. 이후 소실점이 시간(±14px)·포인터(±8px)로 표류하고 원근폭이 ±1.2% 숨쉰다.
  조립 중 60fps, 이후 30fps로 다시 그린다. 화면 밖(IntersectionObserver)·탭 숨김에서 멈추고, 제거 때 rAF·관찰자·
  리스너를 풀고 캔버스 버퍼를 0으로 줄인다. DPR ≤ 2.
- `prefers-reduced-motion: reduce`: 표류 0, 조립 완료, 예측 1회분의 정지 한 장면. 헤더 전환도 끈다.
- 성능(헤드리스 Chrome, DPR 2): rAF 간격 p95 16.8ms, CPU 4배 감속에서도 p95 16.8ms(첫 로드 때 긴 작업 60–100ms 2회).

## 합성 데이터(가짜) — `load.ts`

- 광주 같은 기후의 중형 사무 건물 하루 24시간 × 365일. 시드 20261203, mulberry32. 연평균 14.2°C, 1월 하순 최저·
  7월 하순 최고(진폭 13.2°C), 일교차 7.5±2.2°C, 날씨 이상치 AR(1).
- 부하 = 기저 0.17 + 재실(평일 08–19시, 토요일 반나절, 일요일·명절) 내부발열 + 난방(15.5°C 이하, 08시 예열 봉우리,
  월요일 1.35배) + 냉방(21.5°C 이상, 14:30 일사 봉우리) + 잡음. 연중 최대값으로 정규화.
- 명절 두 묶음(설·추석 자리)은 날짜가 대략적인 설명용이다.
- 예측: 같은 모델에 온도 예측 오차를 넣은 중앙값 + 재실 시간과 선행 일수에 따라 커지는 분산, 위쪽 꼬리 1.25배.
  분위수 p10/25/50/75/90. "발행 13:00"도 설명용.

## decision ledger

| 결정 | 출처 | 지킬 역할 | 이유 |
|---|---|---|---|
| 1년 부하 능선 = 객체, 아래에서 올려다본 구도 | Etched 첫 화면 레시피 + "무형 제품은 실제 시스템 부품으로 원근 조립체를" | 객체가 첫 주장, 글은 캡션 한 줄 | 연구의 실물이 데이터 |
| 가까운 줄 잉크 채움 + 흑연 하이라이트 | Etched Build 지침(검은 사다리꼴, 굵은 흑연 선, 낮은 알파 흰 하이라이트) | 위는 어둡게, 아래는 종이 위 선 | 흰 헤더 글자가 읽히고, "기계 밑면" 인상이 생김 |
| 줄 끝 플랜지로 곧은 대각선 가장자리 | Etched 케이스 모서리 관찰(t3000) | 아래 양옆 회색 여백 | 줄 끝이 들쭉날쭉하면 계단처럼 보였다(작업 캡처 v4) |
| 예측 띠만 구리색, 오늘 13시 이후 + 미래 2일 | lock "색은 재료 속에만" + 확률 예측 주제 | 데이터에만, 라벨 글자는 흑연색 | 불확실성이 betlab의 주제 |
| 범주 줄 "Predictive Building Energy Systems" | lock 후보 둘 비교(`?caption=b`로 다른 후보) | 52px 레귤러 한 줄 | "Frontier Inference Clusters"처럼 범주 이름이고 788px로 더 단단하다. b("Building Energy, Forecast Hour by Hour")는 870px에 쉼표가 범주 느낌을 흐린다 |
| 공지 줄을 내비 위 별도 32px 줄로 | Etched 공지 링크(가운데, 한 줄) + Etched 휴대폰(공지 맨 위) | 가운데·한 줄·실제 논문 DOI 링크 | 아래 '벗어난 점' 1 |
| Join = 작은 행동 슬롯(어두운 위 흰 칸, 종이 위 검은 칸) | 브리프 대안 "검은 직사각 막대 축소판" + Etched action bar | 32px, 13px 대문자 .12em, 6px 삼각 | 어두운 객체 위에서 검은 막대는 안 보여 반전 |
| 스크롤하면 헤더가 올라가 숨고, 올리면 종이 헤더로 | Etched 관찰(s0.5에 헤더 없음, header transform·color 전이 선언) | 스크림도 함께 꺼짐 | 종이 위에 어두운 스크림이 남으면 회색 띠가 된다(작업 캡처 v7-s06) |
| 두 갈래 구역: 왼쪽 sticky 표본, 오른쪽 27px 장 제목 + 17/1.6 본문 | Etched technical spread | 실제 연구 주제 4개, 각 주제의 최근 논문(content.ts 그대로) | 스크롤 0.6에서 Etched처럼 다음 구역이 시작 |
| 표본 = 하루 예측 띠 확대(정면, 부하 위로) | Etched "isolated engineering specimens" | 관측 검은 선 → 13:00 점선 → 구리 띠 | 객체의 구리 띠를 확대경으로 본 것 |
| 24px 사각 표식 안에 하루 부하 곡선을 음각 | Etched "하나의 단순한 사각 실루엣" | 헤더·파비콘 | Etched 표식(밑줄)을 복제하지 않음 |
| IBM Plex Sans + Plex Mono | lock token | 레귤러 디스플레이 | Söhne 복제 회피 |

## 쓴 관찰

- Etched `etched-sheet.jpg`, `etched/t3000.jpg`: 첫 화면 위 ~795px 객체, x=20·109·1331·1420 채널 선, 객체 아래 52px
  캡션, 헤더 흰 글자 + 위쪽 어둠. `etched/s0.5.jpg`·`s1.jpg`: 헤더가 숨고, 가운데 솔기와 왼쪽 sticky 표본(세로 중앙),
  오른쪽 790px에서 시작하는 27px 리드·17px 본문. `etched/mobile.jpg`: 공지가 맨 위 두 줄, 객체 가운데 재구도, 캡션 두 줄.
  `signals.json`: 캔버스·영상 없음, fixed 헤더 56px·216px 스크림 두 겹, sticky 100vh 표본.
- Rerun `secondary-sheet.jpg` rerun 줄, `rerun/s0.5.jpg`·`s1.5.jpg`: 비스듬한 판들이 원근으로 겹쳐 쌓인 조립.
  `signals.json`: 1440×1143 WebGL 캔버스(띠의 느린 표류).

## 가짜(설명용)인 것

- 객체의 1년 부하, 온도, 주말·명절, 예측 분위수, "issued 13:00" — 모두 `load.ts`의 합성값. 판 왼쪽 아래
  "365 days × 24 h / synthetic data · illustrative", 표본 아래 "synthetic data · illustrative"로 표시.
- 연구 주제 설명 문장 4개와 리드·본문 문장은 이 시안용 카피 제안이다(사실 주장 없음, 근거는 content.ts의 논문 제목).
- 사실(content.ts 그대로): 연구실 이름·학교·도시, 메뉴, 주제 이름 4개, 논문 제목·학술지·연도, 소프트웨어 이름 4개,
  공지의 Applied Energy 2026 논문과 DOI 링크.

## DIRECTIONS.md에서 벗어난 점과 이유

1. **헤더 높이 56px → 공지 줄 32px + 내비 줄 56px.** 1440에서 가운데 공지(Plex Mono 13–14px, 약 470–500px)를 정중앙에
   두면 오른쪽에 남는 폭이 약 420px인데, 메뉴 7개 + EN/KO + Join은 16px에서 약 690px(14px로 줄여도 약 600px)라
   한 줄에 들어가지 않는다(측정: 공지 484–956px, 메뉴 묶음 724–1416px). 브리프의 대안(Join 축소)으로는 폭이 해결되지
   않아, Etched 휴대폰의 배치처럼 공지를 맨 위 별도 줄로 올렸다. 공지는 여전히 가운데·한 줄이다.
2. **Join 슬롯 색.** "검은 직사각 막대 축소판"을 따르되, 어두운 객체 위에서는 흰 칸·검은 글자로 반전하고, 종이 위
   헤더에서는 검은 칸·흰 글자로 돌아간다.
3. **스크롤 시 헤더 숨김.** lock에는 없지만 Etched 관찰(스크롤하면 헤더가 사라짐)을 따랐다. 위로 스크롤하면 종이 바탕의
   검은 글자 헤더로 돌아온다.
4. **문서 끝 "Index" 띠 추가.** 프리렌더가 `#projects` 같은 조각 링크의 대상 id를 요구해서, 메뉴 대상마다 "not built in
   this spike"라고 적은 색인 항목을 두었다(Etched 푸터 유틸리티 줄 형식). 공통 설정은 건드리지 않았다.

## 남은 문제

- 가까운 줄이 만드는 어두운 덩어리가 첫 화면의 절반 남짓을 차지한다. Etched보다 무겁게 느껴지면 `ridge.ts`의
  `darkFrom/darkTo`(지금 0.175/0.19)를 올리면 선 영역이 넓어진다.
- 휴대폰에서 시간축·판 표기·범례가 객체 아래 좁은 틈에 모여 있다(겹치지는 않음).
- 예측 띠 갱신(4.2초 간격)은 변화가 작아 정지 캡처로는 잘 안 보인다. 실제 화면에서 몇 초 지켜봐야 보인다.
- 디스플레이 52px 캡션 아래 24px 뒤 첫 화면이 끝나는 Etched 리듬은 1440×900 기준이다. 세로가 짧은 창에서는 무대
  높이를 `max(520px, 100svh − 105px)`로 줄인다.
- 공통 파일 제안: `app.html`에 파비콘이 없어 모든 방향이 `/favicon.ico` 404 콘솔 오류를 낸다. C는 페이지 head에
  데이터 URI 아이콘을 넣어 피했다. 공통으로 하나 두면 다른 방향도 깨끗해진다.

## 사용자가 볼 곳

- 개발 서버: `http://127.0.0.1:18393/c-editorial/` (범주 줄 다른 후보: `?caption=b`)
- 캡처: `~/scratch/betlab-site-design-2026-12-03/captures/c-editorial/`
  (1440·390 × 기본·스크롤 0.6·reduced)
- 작업 캡처(반복 과정·진입 타임라인·메뉴 열림·포커스): `~/scratch/betlab-site-design-2026-12-03/work-c/`

## 화면에서 제작 메모를 걷은 뒤(2026-12-04)

지운 문구 (어디 · 전 → 후):

- 첫 화면 그림 왼쪽 아래 두 줄 판독 · `365 days × 24 h` / `synthetic data · illustrative` → 첫 줄만 남김(그림을 읽는 설명이라 콘텐츠). 휴대폰은 원래 첫 줄을 숨기고 둘째 줄만 보였으므로 이제 이 판독 전체를 숨김
- 그림 설명(스크린리더용) · `Drawing: a year of synthetic hourly load …` → `a year of hourly load …`
- 표본 그림 캡션 · `synthetic data · illustrative` → 캡션 줄과 CSS 지움(그림 아래 10px 여백도 함께 사라짐)
- 표본 그림 `title`·`desc` · `One day of synthetic building load …`, `… Synthetic, illustrative data.` → `synthetic`·꼬리 지움
- 푸터 색인 제목 · `Index · pages beyond this first-screen study` → `Index`
- 색인 항목 아래 `not built in this spike`, `/ko, not built in this spike` → 지움(Software의 소프트웨어 이름 줄은 콘텐츠라 둠)
- `<title>` · `betlab · direction C — light editorial data` → `betlab — Learning Buildings and Cities`
- `SpikeBadge` 불러오기와 사용 → 지움

실제 사이트 전에 바꿀 것 (화면 밖 기록):

- 일 년 치 시간별 부하 능선과 표본 하루의 예측 구간은 모두 시드로 만든 장난감 모델이며 실제 건물의 측정이 아니다(`lib/c-editorial/load.ts`).
- 색인의 페이지들은 아직 없다(링크 대상 id만 있음).
- 표본 그림의 설명(`<desc>`)에서 "Observed load"를 "The day's load"로 고쳤다 — 관측값이 아니다.
