# 방향 D2 — 실사·자연 + WebGL, 랜딩다운 장면 (`/d2-nature/`)

1차(`d-nature`, 겨울 숲 속 건물 → 땅속 보어홀 — 2026-12-04 보드에서 버림으로 골라 지웠다)는 지중 열 한 주제에 묶여 "연구 주제 페이지의 애셋"
같다는 사용자 피드백을 받아, 디자인 언어는 그대로 두고 장면과 카피만 다시 지었다.

**아이디어 하나**: 블루 아워의 도시, 불 켜진 창 하나하나가 점이 된다. 스크롤하면 그 점들이 떠올라 하나의 빛의 흐름으로 모인다.
(조정자의 좁힌 지시 — "모든 걸 담지 말고 큰 그림의 즐거운 출발점", "네트워크 → 분포 두 단계를 다 넣지 말고 가장 아름다운 전환 하나",
"눈금·라벨은 최소로" — 를 따라 네트워크·분포 단계와 온도 눈금을 넣지 않았다.)

## 지은 그대로의 reference lock

```text
Primary reference/direction: Until Labs — 장면이 먼저, 촘촘한 미디엄 그로테스크 한 줄, 작은 고정폭 주석, 떠 있는 유리 내비 (1차와 같음)
Preserve: (1) 첫 화면 = 전면 점묘 장면 + 아래 가장자리 Onest 500 68px 문장 한 줄 + 괄호 고정폭 스크롤 안내. 판매 패널 없음
          (2) 디스플레이 500 · 행간 0.95 · 자간 −0.03em, 본문 16/24 400
          (3) 유리 내비 54px · 위 16px · 반경 24px → 스크롤(p > 0.05)하면 430px 캡슐(반경 50px)
          (4) 색은 장면 속에. 크림 #f5f1e8은 아래 편집 구역과 글자에
          (5) 점묘로 사람 크기(창 하나)에서 도시 전체의 흐름으로 넘어가는 카메라
Borrow only: Cortical Labs — 세로 골 유리 굴절. 장면이 흐름으로 넘어가는 경계 띠에서만
Role rules: ochre #a8662b = 스크롤 안내의 괄호, 줄임 동작에서 크림 구역의 이어지는 문장에만(1차와 같음)
Media: Aerial view of Copenhagen Harbour at dusk (K. Trolle, CC BY 4.0). static/d2-nature/MEDIA.md. 화면 "Temporary stock image … modified"
Reject: 가운데 헤드라인 + CTA 둘 + 대시보드 카드, 흰 캔버스, 700 굵기, Until 올리브·로고 점, 장면 위 긴 문단,
        (2차 추가) 수치 눈금·데이터 라벨, 네트워크 선·분포 곡선 같은 설명 도식
Tokens: cream #f5f1e8 · ink #141412 · rule #bdb9b0 · ochre #a8662b · glass rgba(255,255,255,.10) + blur(25px) brightness(.6)
        어둠 #0a0e16(1차의 #0c0f12보다 푸른 밤) · type Onest Variable 500/400, Red Hat Mono Variable 400/500
```

## Decision ledger

| 결정 | 출처 | 지킬 역할 | 이유 |
|---|---|---|---|
| 사진: 코펜하겐 항구, 블루 아워 드론 사진 | 2차 표(D2: 해 질 녘 도시 항공) + 후보 비교(아래) | 도시 규모가 먼저 | 불 켜진 사무·주거 창이 줄지어 보여 "건물이 읽히고 따뜻함이 보인다" — 1차의 두 약점을 사진이 푼다 |
| 데스크톱 1.15배, 휴대폰 1.08배로 세로 자름(회전 없음) | 사진이 비스듬한 항공(하늘이 있음) | 휴대폰은 따로 짠 구도 | 휴대폰은 불 켜진 사무동·다리·물이 세로로 쌓이는 조각을 쓴다 |
| 진입: 0.45초 어둠 → 유기적 덩어리 → 약 3초 전면 | 1차와 같음(Until 관찰) | 장면이 스스로 열림 | 문법 유지 |
| 스크롤: 경계가 아래에서 위로 오르고, 그 띠에서 골 유리, 지나간 점들은 흐름으로 | Cortical 골 유리 + 2차 지시 | 전환 하나 | scroll 0.6에 위 점묘 도시 · 가운데 골 유리 · 아래 모이는 빛이 한 화면에 보이도록 맞춤 |
| 흐름: 왼쪽에서 넓게 흩어진 빛이 오른쪽으로 갈수록 한 줄기로(데스크톱), 아래에서 위로 오르는 기둥(휴대폰) | 지시("하나의 흐름(연결)으로 모인다") | 느낌이 먼저, 도식 아님 | 점은 자기 자리에서 가장 가까운 흐름 위치로 가고, 자기 쪽의 갈래(5갈래)에 붙어 땋이듯 하나가 된다 |
| 불빛(밝고 따뜻한 점)은 크고 또렷하게, 나머지는 작은 반투명 먼지로 | 사진의 밝기·온기 | 빛이 주인공 | 흐름 아래쪽은 가로등의 주황, 위쪽은 하늘·물의 푸른 점이라 두 색이 땋이며 모인다 |
| 카피 "Every lit window is a data point," → "…and the city keeps learning." | 조정자 후보 둘째 | 사람 척도의 문장 조각 | 첫째 후보("ten thousand rooms…")는 수치처럼 읽히고 길다. 둘째는 장면(창의 불빛)과 일(데이터·학습)을 한 번에 잇는다 |
| 크림 구역 문장 "We use data, Bayesian statistics and machine learning to make buildings, cities and their energy systems work better." | 2차 "랜딩의 역할" | 첫 스크롤 아래의 큰 그림 | 연구 주제 4개는 그 아래 목록(content.ts 그대로) |
| 휴대폰 스크림을 조금 더 높고 진하게 | 캡처 대비 표본 | 글 판독 | 두 줄 문장이 더 높이 올라와 밝은 다리 위에 걸림 |

## 사진 후보와 고른 이유

위키미디어 공용 API로 찾았다(Unsplash 사이트 검색은 자동 요청을 403으로 막음).

| 후보 | 허가 | 판단 |
|---|---|---|
| **Aerial view of Copenhagen Harbour at dusk (2020) — K. Trolle** | CC BY 4.0 | **채택.** 블루 아워, 불 켜진 창이 건물 형태를 그대로 그림, 물에 비친 불빛, 도시가 지평선까지 |
| Michigan Avenue from Above (Unsplash) — E. Ziegelmeyer | CC0 | 아름답지만 거의 검정이라 점묘하면 대부분 사라짐. 거리 한 줄의 근경 |
| Aarhus city center by night from drone | CC0 | 초록 조명 건물이 시선을 독차지 |
| Pasig River drone dusk / Cebu·Cagayan de Oro drone dusk | CC BY-SA 4.0 | 하늘이 화면 절반, 도시 불빛이 작음 |
| Mexico City 야간 드론 연작 | CC BY 4.0 | 완전한 밤이라 건물 형태가 안 읽힘, 관람차·광고 조명이 주인공 |
| Lower Manhattan at dusk, Thessaloniki port at night | CC BY-SA 4.0 | 앞은 아직 낮빛이라 불빛이 약함 / 어안 왜곡과 흐림 |
| Chicago at dusk on approach (Midway) | CC BY-SA 2.0 | 스모그로 뿌옇다 |

## 가짜(설명용)인 것

- 수치·라벨은 화면에 없다(눈금·`illustrative` 표시를 둘 그림이 없음). 흐름은 데이터나 모델 결과가 아니라 느낌을 주는 그림이다.
- 사진: 임시 스톡. 코펜하겐의 건물이며 betlab과 무관. 화면에 `Temporary stock image` 표시.
- 카피 두 줄과 크림 구역 문장은 카피 제안이다(사실 주장 아님). 연구 주제 4개는 content.ts 그대로.

## DIRECTIONS.md(2차 절)에서 벗어난 점

- **네트워크 → 분포 두 단계 대신 흐름 하나.** 조정자의 좁힌 지시를 따랐다. 분포(베이지안)의 느낌은 흐름의 넓은 쪽이 흩어진 표본처럼,
  좁은 쪽이 한 줄기 추정처럼 읽히는 정도로만 남았다.
- **유리 내비 brightness(.6)**, **메뉴 조각 링크용 빈 목표**, **빈 파비콘**은 1차와 같은 이유로 그대로 가져왔다.
- 1차 코드는 import하지 않고 `GlassNav.svelte`를 복사했다(메뉴 id만 `d2-menu`로 바꿈). WebGL 쪽(scene·shaders·framing·CityStage)은
  1차 구조를 복사해 다시 썼다.

## 성능·접근성·줄임 동작

- 점 수(계산값): 데스크톱 약 7.0만, 휴대폰 약 2.3만(격자 4.0px, 점 크기 0.85배). DPR ≤ 2. 렌더 = 바탕 + 점 한 번 + 골 유리 후처리 한 번.
- 흐름이 시작된 뒤(스크롤 > 0.12)에는 빛이 계속 흘러 매 프레임 그린다. 그 전에는 진입이 끝나고 스크롤이 멈추면 그리지 않는다.
  탭 숨김·화면 밖에서 멈추고, 제거 때 geometry·material·texture·render target·renderer를 dispose한다. three.js는 브라우저에서만 동적 import.
- WebGL2가 없으면 같은 사진의 정지 이미지(`--disable-webgl` 확인, 콘솔 오류 없음).
- 줄임 동작: 열린 정지 점묘 도시 + 첫 문장 + 안내. 스크롤 구간이 한 화면으로 줄고, 이어지는 문장은 크림 구역 머리에 ochre로.
- 키보드: 워드마크 → 메뉴 7개 → EN → KO → Join. 휴대폰 Menu 버튼이 패널을 열고(첫 링크로 포커스) Esc로 닫으면 버튼으로 돌아온다.
- 대비(캡처 픽셀 표본, 글자 픽셀이 섞여 실제보다 낮게 나옴): 데스크톱 문장 5.1–5.9:1, 내비 7.2–7.9:1, 안내 9.2:1. 휴대폰 문장 왼쪽 끝 3.2:1
  (밝은 다리 위, 큰 글자 3:1 기준) → 휴대폰 스크림을 높이고 진하게 해 보강.
- headless Chromium(Metal)에서 스크롤·흐름 중 약 60fps. 실제 휴대폰은 재지 못함.

## 남은 문제

- 데스크톱 흐름이 끝난 화면(scroll 1)은 오른쪽 위가 비어 있다. 의도한 여백이지만 흐름이 더 길게 화면을 가로질러도 좋다.
- 흐름의 색 갈래(아래 주황, 위 파랑)는 사진 속 위치에서 왔다. 의미는 없다.
- 줄임 동작에서는 흐름을 볼 수 없다(정지 도시만).
- three.js 청크 크기 경고(동적 import)와 autofixer 제안(bind:this → attachment)은 1차와 같다.

## 볼 곳

- 페이지: `pnpm dev --host 127.0.0.1 --port 18394 --strictPort` 후 http://127.0.0.1:18394/d2-nature/
- 캡처: `~/scratch/betlab-site-design-2026-12-03/captures/d2-nature/`
- 코드: `src/routes/d2-nature/+page.svelte`, `src/lib/d2-nature/`(scene.ts, shaders.ts, framing.ts, CityStage.svelte, GlassNav.svelte)

## 화면에서 제작 메모를 걷은 뒤(2026-12-04)

지운 문구 (어디 · 전 → 후):

- 첫 화면 오른쪽 아래 크레딧 · `Temporary stock image · K. Trolle, CC BY 4.0, modified` → `Photo: K. Trolle, CC BY 4.0, modified` (CC BY 4.0은 저작자 표시와 변경 사실 표시를 요구하므로 최종판에도 실릴 콘텐츠로 보고 형식만 남겼다)
- `<title>` · `betlab · D2 · Every lit window is a data point` → `betlab — Every lit window is a data point`
- 설명 메타 · `Direction study D2 for the betlab landing page: … redrawn in WebGL dots …` → 연구실 소개 문장 + 헤드라인
- `SpikeBadge` 불러오기와 사용 → 지움

실제 사이트 전에 바꿀 것 (화면 밖 기록):

- 배경 사진은 임시 스톡이다(출처·허가는 `static/d2-nature/MEDIA.md`). 실제 사이트에서는 연구실이 쓸 수 있는 사진으로 바꾸고, 바꾸면 크레딧 줄도 새 사진의 표시로 바꾼다.
- 점으로 다시 그린 도시와 불빛 흐름은 사진에서 만든 효과이며 실제 도시 데이터가 아니다.
