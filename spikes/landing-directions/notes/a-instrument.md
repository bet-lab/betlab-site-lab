# 방향 A — 어두운 계측기·과학 (구현 기록)

버릴 수 있는 spike다. 주 참고 Modal(Refero 스타일 `59d297c3-…`), 보조 Hume. 페이지는 `/a-instrument/`.

## 지은 그대로의 reference lock

```text
Primary reference/direction: Modal — near-black 기술 세계, 조용한 레귤러 헤드라인, 작은 기호로 지은 빛나는 조형
Preserve (지킨 것):
  (1) 가운데 약속(헤드라인·403px 지지문·36px 캡슐 두 개) + 그 아래 첫 화면 아래쪽 절반을 차지하는 기호 조형
  (2) 디스플레이 Hanken Grotesk 400, 44/48, 보통 자간. 위계는 크기·색·줄바꿈으로
  (3) 강조색 heat #ffb547 = 헤드라인 한 구절, 작은 라벨(eyebrow·번호), 포커스 링, 레티클 중심점에만.
      1차 버튼은 옅은 회색(#e2e6e9) 캡슐, 2차는 5% 흰 유리 캡슐 — 버튼 채움에 강조색 없음
  (4) 36px 캡슐 두 개(내비 Join은 32px 판)
  (5) 12px JetBrains Mono 0.03em 숫자·축 라벨(월 표시줄·범례·번호·학술지 줄)
Borrow only: Hume — 조형 안 지점을 따라 표류하는 레티클(점선 원 + 네 방향 눈금 + 중심점)과
             10.5px 대문자 고정폭 라벨 상자(4px 모서리, 사방 균일 테두리)
Role rules: 온도 색맵(cold #6f9bff → 중립 회청 → warm #ffb547 → hot #ff6a3d)은 조형과 범례 막대에만.
            heat 색이 데이터의 warm과 같은 값이라 "열 = 강조" 의미가 겹친다(의도).
Media: 코드로만 짓는다. Three.js WebGL2 Points + 4×4 기호 아틀라스(· + × ° 0–9 −) + 가산 혼합.
       WebGL2가 없으면 같은 구도의 2D 캔버스 정지 그림(같은 점 목록을 투영해 한 번 그림).
Reject (지킴): Modal 녹색·녹흑 캔버스, 굵은 디스플레이, 사진, 네온 덩어리, 그라디언트 헤드라인,
               내비 바로 아래 대시보드, 모든 라벨 고정폭(eyebrow·내비는 sans)
Tokens (그대로): canvas #05080b · band #0d1114 · rule rgba(255,255,255,.10) · text #e2e6e9 ·
  secondary #9aa3a9 · muted #7d878e(추가, 아래 참조) · heat #ffb547 · cold #6f9bff · hot #ff6a3d
  nav 65px sticky rgba(5,8,11,.9)+blur(20px)+1px 하단 rule · capsule 48px · badge 4px
```

## 장면

- 땅 덩어리(가로 15 × 깊이 8 × 높이 5 단위, 높이 = 150 m) 위에 건물 바닥 윤곽선(실선)과 아주 옅은 건물 벽 유령선.
- 보어홀 9개(3×3, BH-01…BH-09, 가운데 BH-05). 각 보어홀은 U자관 두 다리(밝은 점선)와 그 둘레의 열 기둥.
  열 기둥 = 반지름이 다른 기호 고리 4겹(휴대폰 3겹). 고리의 밝기·기호(· → ° → + → ×)·색이 그 자리 땅 온도.
  고리 안쪽 두 겹의 5%는 그 자리 온도의 일의 자리 숫자라 계절에 따라 숫자가 바뀐다.
- 윗면 측량 격자(다섯 칸마다 +), 앞·오른쪽 단면 격자, 뒤·왼쪽은 희미한 유령. 가까운 수직 모서리에 30 m 간격 + 눈금.
- 흐려지는 꼬리: 지표 격자가 덩어리 밖으로 x 방향 6.5, z 방향 3.4 단위까지 확률적으로 성기게 이어지며 사라진다.
  캔버스에 방사형 마스크.
- 뒤쪽 빛: (a) 기둥 안쪽 고리·관 점 일부만 큰 부드러운 점(크기 4.5배, 알파 5.5%)으로 한 번 더 그림,
  (b) CSS 블러 원 두 장(푸른/호박색)이 계절에 따라 1.6초에 걸쳐 교대.
- 모형(전부 설명용): 지표 15.0 °C + 0.016 °C/m(0–150 m 평균 16.2 °C = content.ts `undisturbedGroundC`),
  지표 계절파 ±7 °C·감쇠 깊이 12 m, 보어홀 이상(난방 −6.5 °C, 냉방 +8 °C) × exp(−r²/σ²),
  σ는 부하가 길수록 넓어짐. 부하 신호 = −cos(2π(연중 위상 − 0.04)), 땅은 반 달 늦게 따라감.
  셰이더(GLSL)와 레티클 숫자가 `field.ts` 한 곳의 상수를 쓴다(`glslModel()`이 GLSL로 옮김).

## 움직임

- 진입: 깊이에 따라 문턱을 둬 바닥(150 m)의 9개 원반이 먼저 켜지고 기둥이 위로 자라며 지표가 마지막에 켜진다.
  1.5초. 윤곽선은 끝 무렵 페이드인, 레티클은 1.2초 뒤 0.8초에 걸쳐 나타난다.
- 계절 순환 12초(8월에서 시작해 캡처 시각 4.5초 무렵 1월 난방 최고점에 닿게 맞춤). 월 표시줄·상태 단어
  (Heating/Cooling/Shoulder)·배경 빛이 같은 상태를 따른다.
- 맥동: 기둥·관 알파와 뒤쪽 빛이 3.2초 주기로 ±6~15%.
- 표류: 방위각이 24초 주기로 ±0.035 rad 흔들림. BH-05 레티클은 깊이 40↔120 m를 15초에, BH-03은 반지름을
  11초에, FAR FIELD는 지표↔80 m를 19초에 오간다. 라벨 숫자는 초당 약 8번 모형에서 다시 읽는다.
- 첫 스크롤: 스크롤 0→1화면에 방위각 +0.3 rad, 고도 +0.07 rad — 기둥끼리 시차로 미끄러진다.
- reduced motion: 루프를 돌리지 않고 7월 냉방 최고점(호박색 기둥) 한 장면을 그린다. 스크롤 회전·흔들림 없음.
  설정이 바뀌면 그 자리에서 전환.
- 정지 조건: 탭 숨김(visibilitychange), 무대가 화면 밖(IntersectionObserver), reduced motion, WebGL 없음.
  DPR ≤ 2. 컴포넌트 제거 때 geometry·material·texture·renderer dispose + forceContextLoss, 관찰자·리스너 해제.
  `webglcontextlost`면 2D 정지 그림으로 바꾼다. 검사용으로 무대에 `data-running`, `data-mode`를 단다.

## Decision ledger

| 결정 | 출처 | 지킬 역할 | 이유 |
|---|---|---|---|
| 가운데 약속 + 아래 기호 조형 하나 | Modal 첫 화면 레시피(관찰 t3000) | 조형이 시선의 사건, 문구는 짧게 | 장비 없는 연구실도 "작동하는 기계"를 보여 줌 |
| 조형 = 보어홀 땅의 온도장 | DIRECTIONS A 장면 | 색맵은 조형 안에만 | 연구 대상 자체(지중 열응답·엑서지) |
| 열 기둥을 채운 부피가 아닌 겹 고리로 | Modal "평면·모서리를 기호로 샘플" 빌드 노트 | 기호 표면, 광택 3D 금지 | 고리 테두리가 저절로 밝아져 Modal의 "빛난 모서리" 느낌이 남 |
| 방위각 0.47 rad(27°), 고도 0.36 rad | 캡처 비교(0.6은 기둥 두 쌍이 겹쳐 덩어리, 0.42는 균등하지만 납작) | 9개가 모두 따로 보임 | 3×3 배치가 화면에서 읽혀야 함 |
| 진입 = 깊은 곳부터 | DIRECTIONS A 움직임, Modal 관찰(t500 어둠 → t1500 밝음) | 1.5초 안에 끝 | "땅속에서 올라오는 열" |
| 레티클 + 대문자 고정폭 라벨 | Hume 관찰(t5000 점선 원 + CONTEMPT/ANXIETY 상자) | 작게, 조형에 종속 | 계측기라는 인상 |
| 레티클 라벨을 꺾인 지시선으로, 크기별 방향 지정 | 캡처에서 라벨끼리 겹침 | 겹치면 반대쪽으로 뒤집음 | 가운데 기둥 위 충돌 방지 |
| 월 표시줄 + 상태 + 범례를 첫 화면 바닥에 | Modal 신뢰 띠 자리(첫 화면 바닥 줄) | 고정폭 12px, 데이터 표식 | 색이 무엇을 뜻하는지 글로 말함 |
| 아래 첫 장 = 번호 붙은 4열(주제 4개 + 실제 최근 논문) | Modal "Numbered technical triptych" | 12px mono 번호, 1px 세로 rule | 실제 내용만으로 첫 스크롤을 채움 |
| Hanken Grotesk 400/500 + JetBrains Mono 400/500 | DIRECTIONS token | 레귤러 디스플레이 | Diatype·DM Mono 복제 회피 |

## 쓴 관찰

- `observe/modal/t500·t1500·t3000.jpg`: 조형이 어두운 녹색에서 밝은 녹색으로 1초 남짓에 밝아짐, 헤드라인은 그대로.
  `signals.json`의 `v2-glow-pulse` 3200ms → 맥동 주기. 휴대폰(`mobile.jpg`)은 조형 넷을 2×2로 다시 배치 —
  우리는 조형 하나라 같은 덩어리를 폭에 맞춰 다시 맞추고(가로 10, 깊이 7.2), 기둥 겹을 줄였다.
- `observe/hume/t5000.jpg`: 점선 원 레티클(안에 사선 무늬)과 짙은 바탕 대문자 고정폭 라벨 상자. 무늬 대신 네 방향 눈금을
  썼다(브리프의 "원 + 눈금").

## 가짜(설명용)인 것

- 조형 속 모든 수치·색: 깊이(−40 M 등), 온도(10.5 °C 등), 범례 6 / 16 / 26 °C, 월별 상태(Heating/Cooling/Shoulder),
  부하·감쇠·이상 진폭 상수, 보어홀 번호 BH-01…09와 "FAR FIELD". 9개·150 m·16.2 °C는 content.ts `illustrative` 값.
- 화면 표시: 범례 옆 "Synthetic data · illustrative", 스크린리더용 figcaption "Illustration with synthetic data…",
  SpikeBadge.
- 진짜인 것: 메뉴, 연구실 이름·소속, 주제 4개, 논문 제목·학술지·연도·DOI(content.ts 그대로).

## DIRECTIONS.md에서 벗어난 점과 이유

1. **muted #7d878e 추가.** 월 표시줄의 꺼진 달·kicker·학술지 줄용. secondary(#9aa3a9)만 쓰면 지금 달과 구분이 약하고,
   더 어두운 회색은 대비 4.5:1 아래로 떨어진다. #7d878e는 #05080b 위 5.48:1, band #0d1114 위 5.17:1.
   (참고: secondary 7.83:1, text 15.99:1, heat 11.43:1, cold 7.46:1 — 모두 canvas 위.)
2. **헤드라인 크기 44/48은 lock대로.** 관찰 캡처의 Modal 실제 헤드라인은 약 62px로 보이지만 lock 수치를 따랐다.
3. **푸터를 넣었다.** SvelteKit prerender가 `#projects` 같은 조각 대상 id가 페이지에 없으면 빌드를 실패시킨다
   (공통 설정이라 `handleMissingId`를 못 바꿈). 작은 푸터에 연구실 이름·소속과 "Not built in this first-screen study"
   목록으로 id를 두었다. EN 링크는 `#top`, KO는 푸터의 `#ko`(국문 연구실 이름)를 가리킨다.
4. **휴대폰 내비에 Join을 남겼다.** Modal은 휴대폰에서 메뉴 버튼만 두지만, 합류가 연구실 사이트의 주 행동이라 남겼다.
5. **아이소메트릭 45°가 아니라 27°.** 위 ledger 참조.
6. **파비콘 요청 404 차단.** `<link rel="icon" href="data:,">`(내 페이지 head). capture.mjs가 404를 콘솔 오류로 셌다.

## 남은 문제

- three.js가 든 청크가 541 kB(gzip 135 kB). 동적 import라 첫 화면 HTML·CSS를 막지는 않지만 빌드 경고가 난다.
- 냉방(호박색) 장면에서 화면상 가까운 기둥 두 쌍이 겹친 곳이 조금 더 밝다. 덩어리로 보이지는 않는 수준.
- 휴대폰에서 BH-03 라벨이 기둥 위에 놓인다(바탕 80% 불투명이라 읽힘).
- 2D 대체 그림은 강제(`?nogl`)로만 확인했다. 실제 WebGL 없는 브라우저에서는 못 봤다.
- 디지트 아틀라스는 JetBrains Mono 로딩을 최대 1.2초 기다리고, 못 오면 시스템 고정폭으로 그린다.

## 공통 파일에 대한 제안(고치지 않음)

- `vite.config.ts`: prerender `handleMissingId: 'warn'`이면 방향마다 조각 대상용 마크업을 덧붙이지 않아도 된다.
- `src/app.html`: `<link rel="icon" href="data:,">`가 있으면 capture.mjs가 favicon 404를 오류로 세지 않는다.

## 사용자가 볼 곳

- 개발 서버: `pnpm dev --host 127.0.0.1 --port 18391 --strictPort` → `http://127.0.0.1:18391/a-instrument/`
  (`?nogl` = WebGL 없는 정지 그림)
- 캡처(레포 밖): `~/scratch/betlab-site-design-2026-12-03/captures/a-instrument/`
  - `a-instrument-1440x900.png`, `-s0.6.png`, `-reduced.png`, `a-instrument-390x844.png`, `-s0.6.png`, `-reduced.png`
  - `work/intro-*.png`(진입 0.25·0.7·1.2·1.8·3.2초), `work/nogl-1440.png`, `work/nogl-390.png`,
    `work/menu-open-390.png`, `work/focus-nav.png`, `work/focus-cta.png`, 검사 스크립트 `work/verify.mjs`

## 화면에서 제작 메모를 걷은 뒤(2026-12-04)

지운 문구 (어디 · 전 → 후):

- 계절 범례(SeasonStrip) 옆 · `Synthetic data · illustrative` → 줄과 CSS 지움. 그리드 칸 수를 한 칸 줄여 빈 칸이 남지 않게 함
- 푸터 오른쪽 목록 위 · `Not built in this first-screen study` → 지움(목록만 남음)
- 그림 설명(스크린리더용 `figcaption`) · `Illustration with synthetic data: a block of ground …` → `A block of ground …`
- 설명 메타 · `… Direction A spike.` → 꼬리 지움
- `SpikeBadge` 불러오기와 사용 → 지움

실제 사이트 전에 바꿀 것 (화면 밖 기록):

- 그림은 모두 지어낸 데이터로 그린 것이다. 장면의 건물·지반 값, 시간·계절 판독값, 색 눈금 값은 설명용이며 실제 측정이 아니다.
- 푸터 목록의 페이지들은 아직 없다(링크 대상 id만 있음).
