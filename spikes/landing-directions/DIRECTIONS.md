# 랜딩 첫 화면 — 디자인 방향 4개의 reference lock

버릴 수 있는 spike다. 방향마다 주 참고 하나에서 정적 디자인 언어(Refero 스타일)를 가져오고, 실제 사이트에서
관찰한 움직임을 더한다. 참고 사이트의 정체(로고·팔레트·서체·첫 화면 구도를 함께 쓰는 조합)는 복제하지 않고,
장면은 betlab의 재료로 새로 짓는다.

- Refero 스타일 ID: Modal `59d297c3-873c-4c21-a1c7-51d97a1ae0f8`, T1 Energy `d8e5f0e4-9f02-4845-b52d-6a48ac7d7dc7`,
  Etched `bd037bb7-9778-4ab9-8b93-c9e327b7a865`, Until Labs `3b3b73b8-59ec-4f70-82f7-95548a2e5414`.
- 움직임 관찰(2026-12-03, Playwright, 1440×900): 시간 0.5·1.5·3·5초, 스크롤 0.5~4 화면, 휴대폰 첫 화면. 캡처는 레포 밖에 둔다.
- 공통 내용은 `src/lib/content.ts`. 논문 제목·학술지·연도는 PI 실적 데이터 그대로다. 그림 속 수치(깊이·온도·부하)는
  설명용 가짜이고 화면에 `illustrative` 표시를 단다.

## 공통 규칙

- 메뉴: Research · Projects · Software · Publications · People · News · Blog, EN/KO, Join(오른쪽 끝). 기본 언어 영어.
- 연구실 이름은 `betlab`(소문자 붙여쓰기). 로고는 아직 없으니 방향마다 원래의 단순한 워드마크로 둔다.
- 서체는 굵기 4개 이상인 가족만 쓴다. 방향마다 다른 가족을 쓰고 참고 사이트의 서체는 쓰지 않는다.
- 모든 움직임은 `prefers-reduced-motion: reduce`에서 멈춘 한 장면으로 바뀐다. WebGL은 화면 밖·탭 숨김에서 멈추고 DPR은 2로 제한한다.
- 둥근 모서리와 한쪽 강조선을 한 요소에 같이 두지 않는다.
- 첫 화면(1440×900, 390×844)과 첫 스크롤 한 화면 안의 움직임까지가 범위다.

---

## A. 어두운 계측기·과학 — 주 참고 Modal, 보조 Hume

**장면.** 땅이 계측기가 된다. 건물 아래 지중 열교환기(보어홀 9개, U자 관)가 박힌 땅 덩어리를 작은 기호(·, +, ×, °, 숫자)
수천 개로 쌓은 빛나는 조형으로 그린다. 기호의 밝기와 색이 땅의 온도다. 난방철에는 관 주위가 차가워지고(푸른 기둥),
냉방철에는 데워진다(호박색 기둥). 이 계절 순환이 천천히 돈다 — 지중 열응답, 엑서지 논문의 재료다.

```text
Primary reference/direction: Modal — near-black 기술 세계, 조용한 레귤러 헤드라인, 작은 기호로 지은 빛나는 조형
Preserve: (1) 가운데 정렬 약속 + 그 아래 첫 화면 아래쪽 절반을 차지하는 기호 조형
          (2) 디스플레이도 레귤러 400·보통 자간, 위계는 크기·색·줄바꿈으로
          (3) 강조색은 결정적 구절·작은 라벨·포커스 링·기호 빛에만 — 버튼 채움 금지, 1차 버튼은 옅은 회색 캡슐
          (4) 36px 캡슐 버튼 두 개가 넓은 어둠 속에 작게
          (5) 12px 고정폭 숫자·축 라벨(0.03em)
Borrow only: Hume — 기호장 위 특정 지점을 따라다니는 계측 레티클(원 + 눈금)과 아주 작은 대문자 고정폭 라벨
Role rules: 강조색 = 헤드라인의 한 구절·라벨·포커스·조형의 빛. 온도 색맵(차가움→중립→따뜻함)은 조형 안의 데이터에만.
Media strategy: 코드로 짓는다(WebGL 점·기호 아틀라스, 가산 혼합). 사진 없음. WebGL이 안 되면 같은 구도의 정지 SVG/PNG.
Reject: Modal의 녹색(#7fee64)과 녹흑 캔버스, 굵고 좁은 디스플레이, 전면 스톡 사진, 네온 덩어리, 그라디언트 헤드라인,
        내비 바로 아래 대시보드, 모든 라벨을 고정폭으로
Token commitments:
  canvas #05080b(푸른 기가 도는 거의 검정) · band #0d1114 · stage #0b0e11 · rule rgba(255,255,255,.10)
  text #e2e6e9 · secondary #9aa3a9 · accent "heat" #ffb547(역할 위 참조) · data cold #6f9bff → warm #ffb547 → hot #ff6a3d
  type: Hanken Grotesk 400/500 (display 44/48 normal), JetBrains Mono 400 12/20 0.03em
  radius: capsule 48px, stage 7px, badge 4px · nav 65px sticky, rgba(5,8,11,.9) + blur(20px), 1px 하단 rule
```

**카피(제안).** 헤드라인 "The physics of building energy, *made predictable*." — 강조 구절만 heat 색, 굵기 같음.
지지문 "betlab models how buildings trade heat with the ground, the air and the grid — and builds open tools that forecast it."
버튼: Primary "Explore research", Secondary "Join the lab".

**움직임.** 관찰: 조형이 어둠에서 1.5초에 걸쳐 밝아지며 떠오르고, 3.2초 주기로 은은히 맥동한다. 우리 것: 진입 때 기호가
깊은 곳부터 켜지고, 계절 순환(약 12초)이 열 기둥 색을 바꾸며, 레티클 2~3개가 천천히 표류하며 값을 읽는다.

| 결정 | 출처 | 지킬 역할 | 이유 |
|---|---|---|---|
| 가운데 약속 + 아래 기호 조형 | Modal 첫 화면 레시피 | 조형이 시선의 사건, 문구는 짧게 | 장비 없는 연구실도 "작동하는 기계"를 보여 줄 수 있다 |
| 조형 = 보어홀 땅의 온도장 | 사용자 재료(지중 열교환) | 데이터 색맵은 조형 안에만 | 장식이 아니라 연구 대상 자체 |
| 강조색 호박색 | Modal의 단일 강조 규율 + betlab 재료(열) | 결정 구절·라벨·포커스·빛 | 녹색 정체성 회피, 열을 뜻함 |
| 레티클 라벨 | Hume 관찰(점 지도 위 원형 표지) | 아주 작게, 조형에 종속 | 계측기라는 인상을 한 번 더 |
| Hanken Grotesk + JetBrains Mono | 굵기 4개 이상 규칙, Modal의 "조용한 그로테스크 + 고정폭 숫자" | 레귤러 디스플레이 | Diatype 복제 회피 |

---

## B. 시네마틱 산업 영상 — 주 참고 T1 Energy, 보조 Anduril

**장면.** 일하는 세계를 연다. 건물 에너지 연구의 현장 — 지중 열교환기용 보어홀 시추, 히트펌프 기계실, 외피 열화상 촬영 —
을 화면 가득한 다큐멘터리 영상(없으면 고품질 정지 사진에 느린 줌)으로 깐다. 왼쪽 아래 가벼운 헤드라인 하나와 유리 버튼 하나.
오른쪽 아래 작은 소식 카드에 실제 최근 논문.

```text
Primary reference/direction: T1 Energy — 사람이 일하는 기계의 세계, 가벼운 그로테스크, 아주 작은 장비 표식
Preserve: (1) 첫 900px 전면 영상, 왼쪽 아래 52px/1 weight 300 헤드라인(520px 폭), 그 아래 48px에 유리 버튼 하나
          (2) 큰 글자는 가볍게(300), 정보는 12px 대문자 고정폭 + 작은 사각 표식
          (3) 왼쪽 위 독립 워드마크, 오른쪽 위 얇은 연기 유리 내비(44px, 16px 모서리)
          (4) 색은 사진 속 실물에만 — 인터페이스에 밝은 채움 없음
          (5) 오른쪽 아래 소식 카드(연기 유리, 썸네일)
Borrow only: Anduril — 영상 속 사물에 붙는 가는 지시선과 작은 고정폭 측정 라벨(HUD), 타이핑되듯 나타남
Role rules: 연기 유리 = 사진 위 조작부에만. 캡슐(완전 둥근 모양)은 이미지 링크에만, 보통 버튼은 16px 모서리.
Media strategy: 실제 사진·영상(자유 이용 허가: CC0/CC BY/CC BY-SA/Unsplash/Pexels). 출처·저자·허가를 기록하고
                화면에 "임시 스톡" 표시. 등급: 채도 낮춤, 약간 차가운 회녹색, 글자 대비용 어둡게 깔기.
Reject: 영상 한가운데 큰 헤드라인, 밝은 CTA 여러 개, 굵은 디스플레이, 합성 그라디언트, T1 마크 모양·문구, 대시보드 위젯
Token commitments:
  canvas #ffffff · ink #2b2826 · muted #5f5955 · chalk #f0eee8 · night #0e0f11 · glass rgba(20,20,22,.5) + blur(25~50px)
  type: Public Sans 300/400 (display 52/1, narrative 32/1.2, stat 96/1), Spline Sans Mono 400 12/1.3 대문자 0.01em
  radius: control 16px, media 80px, image capsule 100px
```

**카피(제안).** 헤드라인 "Building energy research, from the ground up" (지열 말장난이 실제 연구와 맞음). 버튼 "Discover our research".
소식 카드: "NEW PAPER · APPLIED ENERGY 2026 — Privacy-preserving transfer learning for building energy forecasting".

**움직임.** 관찰: 흰 막이 걷히듯 영상이 1초에 드러나고 워드마크가 조립된다. 스크롤하면 영상이 80px 둥근 카드로 줄어들며
흰 서술 구역이 올라온다. 우리 것: 같은 진입과 스크롤 축소, HUD 라벨 2~3개가 사물에 붙어 타이핑되듯 나타남.

| 결정 | 출처 | 지킬 역할 | 이유 |
|---|---|---|---|
| 전면 현장 영상 + 왼쪽 아래 가벼운 헤드라인 | T1 첫 화면 레시피 | 영상이 주인공 | 연구가 "현장에서 일어나는 일"임을 보여 줌 |
| HUD 측정 라벨 | Anduril 관찰(영상 위 기술 그래픽) | 가늘고 작게, 사물에 종속 | 계측·실험 연구실임을 한 번에 |
| 실제 논문 소식 카드 | T1 announcement card | 현재의 진짜 소식만 | 지어낸 소식 금지 |
| Public Sans 300 + Spline Sans Mono | 굵기 규칙, T1의 "가벼운 그로테스크 + 작은 고정폭" | 큰 글자는 가볍게 | Helvetica·Courier 복제 회피 |

---

## C. 밝은 편집·데이터 — 주 참고 Etched, 보조 Rerun

**장면.** 종이 위의 데이터 기계. 1년치 시간별 건물 부하(8,760시간 = 하루 곡선 365개)를 가는 검은 선의 원근 능선(ridgeline)
으로 쌓아, 아래에서 올려다본 기계 조립체처럼 화면 위쪽 대부분을 채운다. 가까운 줄은 위쪽에서 크고 빽빽하며 화면 밖으로
나가고, 먼 줄은 가운데로 좁아진다. 유일한 색은 "재료" — 최근 며칠의 확률 예측 띠(분위수 부채꼴)뿐이다.
객체 아래에 한 줄 범주 헤드라인이 캡션처럼 붙는다.

```text
Primary reference/direction: Etched — 기술 단행본에 찍힌 기계, 은회색 종이, 가는 선, 담담한 문장
Preserve: (1) 객체가 첫 주장 — 첫 화면 위 ~795px를 차지, 그 아래 가운데 52px 레귤러 범주 한 줄(캡션처럼)
          (2) 제도 틀: 양옆 89px 채널을 0.5px 20% 검정 선으로, 기술 서술은 1px 가운데 솔기
          (3) 행동은 알약이 아닌 홈: 44px 검은 직사각형, 14px 대문자 고정폭 0.12em, 작은 화살표
          (4) 거의 전부 회색 종이와 검정 잉크 — 색은 재료(데이터) 속에만, 큰 면 채색 없음
          (5) 모서리 0, 그림자 없음
Borrow only: Rerun — 데이터를 원근으로 겹친 판(layer)으로 보여 주고, 그것이 천천히 표류하며 조립되는 움직임
Role rules: 예측 띠 색(구리색 계열, 알파 단계)은 데이터 띠에만. 검정 = 글자·행동 막대. 흰색 = 어두운 영역 위 반전 글자.
Media strategy: 코드로 짓는다(SVG 또는 Canvas, 가는 선 수천 개). 데이터는 합성이며 판 구석에 "synthetic data · illustrative".
Reject: 둥근 모서리·알약·그림자, 흰 캔버스, 색 띠 구역, 굵은 디스플레이, 객체 위에 큰 슬로건과 CTA 두 개
Token commitments:
  paper #edeeec · ink #0b0b0b · paragraph #4a4a48 · hairline rgba(0,0,0,.2) · seam rgba(0,0,0,.12) · reverse #ffffff
  forecast band #b4602f (α .15/.3/.6 분위수)
  type: IBM Plex Sans 400/500 (display 52/1.32 −0.02em, section 41, chapter 27), IBM Plex Mono 400 (utility 14, action 14 대문자 .12em)
  header 56px: 왼쪽 24px 사각 표식 + 워드마크, 오른쪽 링크 16px; 어두운 객체 위에서는 흰 글자 + 위쪽 스크림·흐림
```

**카피(제안).** 범주 한 줄: "Building Energy, Forecast Hour by Hour" 또는 "Predictive Building Energy Systems" 중 화면에서 더 나은 것.
헤더 가운데 공지(실제): "New in Applied Energy — privacy-preserving transfer learning ↗".

**움직임.** 관찰: Etched는 정지(스크롤 때 왼쪽 표본이 sticky로 바뀌는 정도), Rerun은 WebGL 띠가 천천히 표류하고 스크롤하면
원근 판들이 조립된다. 우리 것: 선이 가까운 쪽부터 그려지며 들어오고, 포인터·시간에 따라 원근이 아주 조금 표류하며,
예측 띠가 몇 초마다 새 예측으로 갱신된다.

| 결정 | 출처 | 지킬 역할 | 이유 |
|---|---|---|---|
| 1년 부하 능선 = 객체 | Etched "무형 제품은 실제 시스템 부품으로 원근 조립체를" | 단색 선, 가까움→멂 | 연구의 실물이 데이터 |
| 예측 띠만 색 | Etched "색은 재료 속에만" + 연구 주제(확률 예측) | 데이터에만 | 불확실성이 betlab의 주제 |
| 조립·표류 움직임 | Rerun 관찰 | 객체에만 | Etched의 정지를 데이터로 살림 |
| IBM Plex Sans + Mono | 굵기 규칙, Etched의 "곧은 그로테스크 + 표식 같은 고정폭" | 레귤러 디스플레이 | Söhne 복제 회피 |

---

## D. 실사·자연 + WebGL 효과 — 주 참고 Until Labs, 보조 Cortical Labs

**장면.** 사람의 장면에서 땅속으로. 나무와 잔디 사이 건물(또는 겨울 아침의 캠퍼스)을 위에서 본 실제 사진을 WebGL 점묘로
다시 그린다. 진입 때 가운데에서 유기적 마스크로 장면이 열리고, 스크롤하면 카메라가 점 속으로 파고들어 점들이 흙의
지층으로 재배열되고 보어홀에서 열이 번진다. 아래 가장자리 문장: "A warm room on a cold morning," → 스크롤하면
"…starts with heat stored in the ground."

```text
Primary reference/direction: Until Labs — 크림빛 편집 공간, 장면이 먼저, 촘촘한 미디엄 그로테스크, 작은 고정폭 주석
Preserve: (1) 첫 화면은 판매 패널이 아니라 장면 — 전면 이미지, 아래쪽에 큰 미디엄 문장 한 줄과 작은 스크롤 안내
          (2) 디스플레이 weight 500, 행간 0.95, 자간 −0.03em; 본문 16/24 400
          (3) 떠 있는 유리 내비(54px, 위에서 16px), 스크롤하면 작은 캡슐로 줄어듦
          (4) 색은 장면 속에, 크림 캔버스는 편집 구역에
          (5) 입자(점묘)로 사람 크기에서 미시 크기로 넘어가는 카메라
Borrow only: Cortical Labs — 세로 골 유리(fluted glass) 굴절 셰이더. 장면이 땅속으로 넘어가는 전환 띠에서만 쓴다
Role rules: 강조색(ground ochre)은 표현용 문장·스크롤 안내에만. 데이터 색(지중 온도)은 땅속 장면에만.
Media strategy: 실제 사진 1장(자유 이용 허가), 출처 기록, 화면에 "임시 스톡" 표시. 사진 → 3~8px 불규칙 점 + 흐린 원본 바탕.
Reject: 가운데 헤드라인 + CTA 두 개 + 대시보드 카드, 흰 캔버스, 700 굵기, 장 색 남발, Until의 올리브(#6c853b)와 로고 점,
        장면 위 긴 설명 문단
Token commitments:
  cream #f5f1e8 · ink #141412 · rule #bdb9b0 · accent "ground ochre" #a8662b · glass rgba(255,255,255,.10) + blur(25px)
  type: Onest 500 (opening 68/0.95 −0.03em, heading 56/0.95), 400 body 16/24; Red Hat Mono 400/500 12~14
  radius: action 18px, card 32px/24px, nav 24px→50px
```

**움직임.** 관찰: 0.5초 어둠 → 1.5초 가운데 유기적 덩어리로 열림 → 3초 전면. 스크롤 0.5~2화면 동안 카메라가 점묘 속으로
확대되고 내비가 캡슐로 줄며, 이후 장이 색 면과 떠다니는 구로 바뀐다(옆에 가는 온도 눈금). 우리 것: 같은 열림, 스크롤 확대,
그리고 굴절 띠를 지나 땅속 온도장으로 — 옆에 지중 온도 눈금(illustrative).

| 결정 | 출처 | 지킬 역할 | 이유 |
|---|---|---|---|
| 실사 → 점묘 → 땅속 | Until 첫 화면 레시피 + 관찰 | 사람의 장면이 먼저 | 기술이 사람의 따뜻함으로 이어짐 |
| 굴절 전환 띠 | Cortical 관찰(골 유리 WebGL) | 전환 구간에만 | 자연광 실사와 WebGL을 잇는 한 수 |
| ground ochre | betlab 재료(흙·열) | 표현 문장에만 | 올리브 정체성 회피 |
| Onest + Red Hat Mono | 굵기 규칙, Until의 "촘촘한 미디엄 + 작은 고정폭" | 500이 상한 | Neue Haas·Geist Mono 복제 회피 |
