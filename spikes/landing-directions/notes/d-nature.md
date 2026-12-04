# 방향 D — 실사·자연 + WebGL (`/d-nature/`)

겨울 아침 숲속 빈터의 건물 한 채를 바로 위에서 찍은 사진을 WebGL 점묘로 다시 그린다. 어둠 속 가운데에서 유기적 덩어리
모양으로 장면이 열리고, 스크롤하면 카메라가 건물 쪽 점 속으로 들어가다가 세로 골 유리 띠를 지나 땅속으로 내려간다.
땅속에서는 같은 점들이 흙 지층의 줄로 다시 모이고, 보어홀 주위로 열이 번진다(설명용 가짜). 아래 문장은
"A warm room on a cold morning," → "…starts with heat stored in the ground."로 이어진다.

## 지은 그대로의 reference lock

```text
Primary reference/direction: Until Labs — 장면이 먼저, 촘촘한 미디엄 그로테스크 한 줄, 작은 고정폭 주석, 떠 있는 유리 내비
Preserve: (1) 첫 화면 = 전면 점묘 장면 + 아래 가장자리 Onest 500 68px 문장 한 줄 + 괄호 고정폭 스크롤 안내. 판매 패널 없음
          (2) 디스플레이 500 · 행간 0.95 · 자간 −0.03em, 본문 16/24 400
          (3) 유리 내비 54px · 위 16px · 반경 24px, 스크롤(p > 0.05)하면 430px 캡슐(반경 50px: 워드마크 · Menu · Join)
          (4) 색은 장면 속에. 크림 #f5f1e8은 아래 편집 구역과 글자에
          (5) 점묘로 사람 크기(건물)에서 미시 크기(흙 알갱이)로 넘어가는 카메라
Borrow only: Cortical Labs — 세로 골 유리 굴절(갈비 26px, 휴대폰 17px). 땅 경계가 지나가는 띠(가우스 폭 화면 높이의 15%)에서만
Role rules: ground ochre #a8662b = 스크롤 안내의 괄호, 줄임 동작에서 크림 구역의 이어지는 문장에만.
            지중 온도 색(차가운 회청 → 호박 → 옅은 금색)은 땅속 장면과 옆 온도 눈금에만.
Media: Jested morning (J. Kavan, CC0, 위키미디어 공용). static/d-nature/MEDIA.md. 화면 오른쪽 아래 "Temporary stock image".
Reject: 가운데 헤드라인 + CTA 둘 + 대시보드 카드, 흰 캔버스, 700 굵기, Until 올리브와 로고 점, 장면 위 긴 문단
Tokens: cream #f5f1e8 · ink #141412 · rule #bdb9b0 · ochre #a8662b · glass rgba(255,255,255,.10) + blur(25px) (+ brightness .6, 아래 '벗어난 점')
        type Onest Variable 500 (opening 68/0.95 −0.03em, heading 56/0.95), 400 16/24; Red Hat Mono Variable 400/500 10–14px
        radius action 18px · nav 24px → 50px · menu panel 24px · 어둠 #0c0f12
```

## Decision ledger

| 결정 | 출처 | 지킬 역할 | 이유 |
|---|---|---|---|
| 사진: 겨울 아침 숲속 빈터의 건물, 바로 내려다본 드론 사진 | 브리프(위에서 본 겨울 아침, 땅속 열로 이어짐) + 후보 비교(아래) | 사람의 장면이 먼저 | 해 뜨는 쪽 나무만 금빛이고 눈은 푸르다 — "차가운 아침의 따뜻한 방"을 사진이 말한다. 붉은 지붕이 화면의 유일한 따뜻한 점 |
| 데스크톱 2.05배 확대, 건물을 가운데 약간 왼쪽에 | 첫 캡처에서 건물이 눈밭에 묻혀 안 보였음 | 주인공이 보이게 | 오른쪽에 햇빛 받은 숲이 더 들어온다 |
| 휴대폰은 사진을 90° 반시계로 돌려 세로 구도로 | 바로 내려다본 사진엔 위아래가 없음 | 휴대폰은 따로 짠 구도 | 4:3 가로 사진을 세로 화면에 억지로 자르지 않고, 아래쪽이 어두운 숲이라 문장이 잘 읽힌다 |
| 건물 둘레만 더 잘고 선명한 점(2–4px), 가장자리 점은 조금 크게 | Until 관찰(인물은 또렷, 둘레 잎은 큰 점으로 흐림) | 주인공 판독 | 눈 덮인 지붕이 눈밭과 섞여 윤곽이 사라지던 문제 해결 |
| 진입: 0.45초 어둠 → 1.6초까지 작은 유기 덩어리 → 3초 전면 | Until t500·t1500·t3000 | 장면이 스스로 열림 | 가장자리는 점이 듬성듬성 사라지는 점묘 경계 |
| 스크롤 0→0.62: 건물 쪽으로 2.55배 확대, 점이 커지며 틈이 보임 | Until s0.5–s3 | 사람 크기 → 미시 크기 | 점 크기 = 기본 × 확대^0.92 |
| 땅 경계(front)가 화면 아래에서 위로 올라가고 그 띠에 골 유리 | Cortical 첫 화면 골 유리 + 사용자 지시 | 전환 구간에만 | scroll 0.6에서 위 1/3 사진 점 · 가운데 골 유리 · 아래 지층이 한 화면에 보이게 맞춤 |
| 같은 점이 지층 줄로 다시 모임(줄은 지층 경계를 따라 휘어짐) | 사용자 지시("점들이 흙 지층으로 재배열") | 점 하나하나가 이어짐 | 줄은 확대된 좌표계에 있어 스크롤해도 튀지 않는다 |
| 보어홀 4개(휴대폰 2개), U관 두 줄, 가우스 열 번짐 | content.ts illustrative(150 m, 16.2 °C) | 데이터 색은 땅속에만 | 9공 배치의 한 줄 단면이라는 가정. 번짐 폭은 공 간격의 0.2배로 제한 |
| 왼쪽 가는 온도 눈금 + 위에 읽음값 | Until s4(왼쪽 세로 눈금, 위 25.1°C) | 작게, 장면에 종속 | `synthetic data · illustrative` 표시 |
| 이어지는 문장은 크림 | 역할 규칙 | 표현 문장 | 호박색 열 번짐 위에 ochre 글자를 얹으면 강조색과 데이터 색이 섞이고 대비가 떨어진다 |
| 스크롤 안내 괄호만 ochre | 역할 규칙(안내) | 안내 | ochre 작은 글씨는 어두운 사진 위 대비 4.5:1이 안 나와 글자는 크림, 괄호만 ochre |
| Onest + Red Hat Mono | DIRECTIONS 토큰 | 500이 상한 | Neue Haas·Geist Mono 복제 회피 |

## 쓴 관찰

- Until: t500 거의 어둠 → t1500 가운데 유기적 덩어리(가장자리 점이 흩어짐) → t3000 전면, 아래 큰 문장과 `[ Scroll to discover ]`.
  s0.5~s2 점 속으로 확대 + 내비가 작은 캡슐로. s3 점이 커지고 틈으로 바탕색이 보임. s4 색 면 + 왼쪽 가는 온도 눈금과 읽음값.
  mobile 두 줄 문장, 캡슐 내비(Join + 메뉴).
- Cortical: t5000·s1 화면 전체의 세로 줄무늬 굴절(골 유리) + 고운 입자.

## 사진 후보와 고른 이유

위키미디어 공용 API로 찾았다(Unsplash 사이트 검색은 자동 요청을 403으로 막아, 공용에 CC0로 옮겨진 Unsplash 사진을 함께 봤다).

| 후보 | 허가 | 판단 |
|---|---|---|
| **Jested morning (Unsplash) — J. Kavan** | CC0 | **채택.** 바로 내려다본 구도, 겨울 아침 낮은 해, 금빛 나무·푸른 눈·검은 S자 길, 건물 한 채 |
| Droning Winter (Unsplash) — Larry Tseng | CC0 | 집들이 또렷하지만 거의 흑백이고 오른쪽 아래에 서명이 박혀 있음. 점묘가 판화처럼 차갑다 |
| Kayaks on snow-covered bank of Isloch River (nadir) — Budgawl | CC BY-SA 4.0 | 바로 내려다본 사람 크기 사물(카약), 건물 없음 |
| Top Down Snow Fall / Wintry evergreen forest from above (Unsplash) | CC0 | 숲만 있음 |
| Сперанская Мыза 겨울 마을, Hausdülmen 마을 2026, Quebec Saint-Sacrement | CC BY-SA 4.0 / CC0 | 비스듬한 시점에 하늘이 보여 "위에서 내려다본" 구도가 아님 |
| Frederiksberg Palace from above (winter) | CC BY-SA 3.0 | 비스듬하고 2272px로 작음 |

## 가짜(설명용)인 것

- 땅속 장면 전체: 지층 구분, 보어홀 수(데스크톱 4·휴대폰 2), 열 번짐 모양 — 계산 결과가 아니라 그림이다.
- 온도 눈금 10·15·20·25 °C와 읽음값 16.2 °C(content.ts `illustrative.undisturbedGroundC`), `borehole · 150 m`(`illustrative.boreholeDepthM`).
  화면에 `synthetic data · illustrative`, `illustrative` 표시.
- 사진: 임시 스톡. 체코 Ještěd 근처 주차장 옆 건물이며 betlab과 무관. 화면에 `Temporary stock image` 표시.
- 아래 크림 구역의 문장 "We study how buildings trade heat with the ground, the air and the grid — and build open tools that
  forecast it."은 DIRECTIONS.md A의 지지문 제안을 다듬은 카피 제안이다(사실 주장 아님). 연구 주제 4개는 content.ts 그대로.

## DIRECTIONS.md에서 벗어난 점

- **유리 내비가 뒤를 어둡게 한다**(`backdrop-filter: blur(25px) brightness(.6) saturate(1.1)`). 채움은 토큰대로 흰색 10%.
  뒤가 밝은 눈밭이라 토큰 그대로면 크림 링크 대비가 약 2.7:1이었다.
- **ochre가 첫 화면에 거의 없다**(안내 괄호뿐). 위 decision ledger 참고. 줄임 동작에서는 크림 구역의 이어지는 문장이 ochre.
- **첫 스크롤 아래 크림 편집 구역**을 짧게 두었다(범위 밖이지만 크림 캔버스의 역할과 페이지 끝을 보이려고). 
- **메뉴 조각 링크의 빈 목표**: `#projects` 등 대상이 없으면 prerender가 `prerender_missing_id`로 빌드를 멈춰, 페이지 끝에 빈
  목표 요소를 두었다. **파비콘** 404가 콘솔 오류로 잡혀 이 페이지 `<svelte:head>`에 `<link rel="icon" href="data:,">`.
  둘 다 공통 파일(파비콘·`handleMissingId`)에서 푸는 게 맞다.

## 성능·접근성·줄임 동작

- 점 수(계산값): 데스크톱 약 7.6만(기본 격자 6.5만 + 건물 둘레 잔 점 약 1.1만), 휴대폰 약 2.4만(1.9만 + 0.5만). 점 크기도 휴대폰 0.8배. DPR ≤ 2. 렌더 = 바탕 사각형 + 점 한 번 + 골 유리 후처리 한 번.
- 정지: 진입이 끝나고 스크롤이 멈추면 그리지 않음(땅속에 있을 때만 열 번짐이 천천히 숨 쉼). 탭 숨김·화면 밖(IntersectionObserver)에서 멈춤.
  컴포넌트 제거 때 geometry·material·texture·render target·renderer를 dispose하고 컨텍스트를 놓는다. three.js는 브라우저에서만 동적 import.
- WebGL2가 없으면 같은 사진의 정지 이미지(`--disable-webgl`로 확인, 콘솔 오류 없음).
- 줄임 동작: 열린 상태의 정지 점묘 한 장면 + 첫 문장 + 안내. 스크롤 구간이 한 화면으로 줄고, 이어지는 문장은 크림 구역 머리에 ochre로.
- 키보드: 워드마크 → 메뉴 7개 → EN → KO → Join 순서, 크림 외곽선 + 어두운 바깥 고리. 휴대폰·작은 캡슐에서는 Menu 버튼이 패널을 열고
  (aria-expanded, 첫 링크로 포커스), Esc로 닫으면 버튼으로 포커스가 돌아온다.
- 대비(캡처 픽셀 표본): 데스크톱 문장 뒤 가장 밝은 곳 약 4.9:1, 휴대폰 약 4.4:1(68px·약 44px 큰 글자 기준 3:1 통과), 안내 약 8:1.
- headless Chromium(M 시리즈, Metal)에서 스크롤 중 약 60fps. 실제 휴대폰은 재지 못함.

## 남은 문제

- 휴대폰에서 건물 윤곽이 데스크톱보다 흐리다. 눈 덮인 지붕이 눈밭과 같은 색이라서다. 창에 불이 켜졌거나 지붕이 드러난 건물 사진이면
  "따뜻한 방"이 더 바로 읽힌다.
- 사진이 전체로 푸르고 차갑다(의도와 맞지만 금빛은 가장자리뿐).
- 땅속 줄 점은 확대 단계에 따라 점 행렬처럼 보이는 순간이 있다.
- three.js 청크 545 kB(동적 import라 첫 화면 HTML에는 안 들어가지만 빌드가 크기 경고).
- svelte-autofixer 제안(bind:this → attachment)은 issues가 아니라 그대로 두었다.

## 볼 곳

- 페이지: `pnpm dev --host 127.0.0.1 --port 18394 --strictPort` 후 http://127.0.0.1:18394/d-nature/
- 캡처: `~/scratch/betlab-site-design-2026-12-03/captures/d-nature/`
- 코드: `src/routes/d-nature/+page.svelte`, `src/lib/d-nature/`(scene.ts, shaders.ts, framing.ts, GroundStage.svelte, GlassNav.svelte)

## 화면에서 제작 메모를 걷은 뒤(2026-12-04)

지운 문구 (어디 · 전 → 후):

- 첫 화면 오른쪽 아래 크레딧 · `Temporary stock image · J. Kavan, CC0` → 줄과 CSS 지움. CC0은 저작자 표시를 요구하지 않아 최종판에 실릴 표시가 아니라고 보았다
- 지온 눈금 아래 `synthetic data · illustrative` 줄 → 지움(눈금 높이·간격은 그대로)
- 눈금 `aria-label` · `Ground temperature scale, illustrative values only, not lab measurements` → `Ground temperature scale`
- 시추공 라벨 · `borehole · 150 m · illustrative` → `borehole · 150 m`
- `<title>` · `betlab · D · A warm room on a cold morning` → `betlab — A warm room on a cold morning`
- 설명 메타 · `Direction study D … redrawn in WebGL dots …` → 연구실 소개 문장 + 헤드라인
- `SpikeBadge` 불러오기와 사용 → 지움

실제 사이트 전에 바꿀 것 (화면 밖 기록):

- 배경 사진은 임시 스톡이다(J. Kavan, CC0). 출처·허가는 `static/d-nature/MEDIA.md`에 있다. 실제 사이트에서는 연구실이 쓸 수 있는 사진으로 바꾼다.
- 지온 눈금의 `16.2 °C`와 시추공 깊이 `150 m`, 땅속 색 단계는 설명용 값이다(`content.ts`의 `illustrative`) — 실제 사이트 전에 실제 값과 출처로 바꾼다.
