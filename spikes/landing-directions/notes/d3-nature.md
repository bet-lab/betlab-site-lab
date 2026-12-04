# D3 — 도시가 하나의 빛의 흐름이 된다 (`/d3-nature/`)

6차. 2차 D2(`/d2-nature/`)의 "점이 사진에서 떠올라 깊이 있는 흐름으로 모이는" 장치를 랜딩 전체로 민다. 판단 기준은 디자인 완성도와 임팩트뿐이다
(브리프 v6): 주제 설명·논문·소프트웨어·프로젝트 구역 없음, 장면 다섯, 약 5화면, 글은 장면마다 한 줄 이하.

## 사용자 판정과 내 선택

- *"이건 판단이 안서네. 그리고 사실 임팩트 자체는 뭔가 점묘로 데이터가 3차원으로 좀 더 두께감 있게 흘러가는 v2 가 …/d2-nature/ 이게 가장 멋지긴 함."*
- 여는 방식(S1 v3 짧은 turn / v3 auto / v4 고운 점)은 사용자가 고르지 못해 **조정자 지시대로 내가 정했다**: 첫 화면은 선명한 사진, 0.3화면 안에 점으로 바뀌는 짧은 turn(S1 v3),
  점은 D2보다 곱게(S1 v4의 칸 2.8/2.3px, 국소 디테일 크기) — 그리고 날기 시작하면 D2의 깊이(크기 차, 피사계 심도, 카메라 곁을 지나는 점).
- *"…검은 화면상태로 로딩이 원래 좀 걸리냐?"* → 아래 "검은 진입 없음".

## 장면 (스크롤, 화면 단위; 고정 무대 520svh)

| # | 범위 | 무엇 | 글 |
|---|---|---|---|
| 1 사진 | 0–0.3 | 선명한 코펜하겐 해 질 녘 사진. 스크롤하면 불 켜진 창이 먼저 점이 되고 초점에서 앞선이 퍼짐 | "Every lit window is a data point." |
| 2 강 | 0.3–1.3 | 아래 줄부터 점이 떠올라(일부는 카메라 곁을 크게 흐리게 지나감) 굵은 관(반지름 0.72)으로 모인 강이 화면을 가로질러 카메라 앞 z≈3.2까지 굽어 지나감. 관은 비틀리며 흐름 | "Buildings, cities and their energy, read as one stream." |
| 3 땋임 | 1.3–2.25 | 강이 세 가닥으로 갈라져 먼 곳(z 26)에서 카메라 쪽(z 1.3)으로 꼬이며 다가옴 — 나선 | "Many signals, braided into models that learn." |
| 4 면 | 2.25–3.2 | 가닥이 넓은 빛의 면으로 펼쳐져 눈높이 아래에서 물결치며 다가옴(z 2–32) | "Forecasts that carry their own uncertainty." |
| 5 모임 | 3.2–4.2 | 면이 화면 가운데 한 점으로 모이고 그 아래 두 문이 나타남 | "Buildings and cities that use energy better." · Research · Join |

- 장면 사이 전환은 0.45화면. 점마다 지연이 있어(0–0.4) 모양이 물결처럼 바뀌고, 전환 중 일부 점이 카메라 곁을 지나간다.
- 카메라: 스크롤에 따라 좌우·상하·앞뒤로 조금씩 움직이고 y축으로 최대 0.16rad 돈다(시차). 모임 장면에서 0으로 돌아와 문 위치가 고정됨. 휴대폰은 0.35배.
- 휴대폰: 강은 세로로 흐르도록 돌림(`uPortrait`). 면과 땋임은 같은 형태.

## 검은 진입 없음

- 층: ① HTML에 들어 있는 32×21 WebP 자리표시(368 B, 흐림) ② 사진 `<img>`(`fetchpriority="high"`, `<link rel="preload">`, srcset 1400/2400) ③ WebGL 캔버스(불투명, 처음엔 opacity 0).
- GL은 사진 디코드 뒤 첫 프레임(같은 사진·같은 프레임 계산 `photo.ts frame()`)을 그린 다음 0.4초 동안 나타난다 — 겹쳐도 이음매가 없다.
- 실패 처리: WebGL2 없음·사진 오류·`decode()` 거부·스테이지 예외 → 사진이 그대로 남는다(스크롤하면 사진이 어두워져 글이 읽힘).
  `webglcontextlost` → 캔버스 숨김(사진이 보임), `webglcontextrestored`와 숨은 탭이 다시 보일 때 → 새 캔버스로 다시 만든다.
- 버그 하나를 잡음: srcset이 있는 `<img>`는 `naturalWidth`가 밀도 보정값(2400 → 1555)이라 텍스처 업로드가 실패해 GL 층이 검게 나왔다 → GL에는 같은 파일(`currentSrc`, 캐시)을 새 `Image`로 디코드해 넘긴다.

### 밝기 측정 (`black-probe`, 1440×900, 화면 평균 휘도 0–255)

| 엔진 · 모드 | 0.3s | 0.8s | 1.5s | 2.5s | 4.0s | 6.0s | 8.0s |
|---|---|---|---|---|---|---|---|
| Chromium direct | 86 | 88 | 88 | 88 | 88 | 88 | 88 |
| Chromium slow(이미지 3초 지연) | 86 | 88 | 88 | 88 | 88 | 88 | 88 |
| WebKit direct | 86 | 88 | 88 | 88 | 88 | 88 | 88 |
| WebKit slow | 88 | 88 | 88 | 88 | 88 | 88 | 88 |
| (비교) D2 Chromium direct | 15 | 21 | 38 | 71 | 73 | 73 | 73 |

slow에서 1초 화면은 흐린 자리표시(`captures-exact/d3-nature/d3-nature-slow-1s-*.png`). 자리표시와 사진의 평균 밝기가 같아 값이 같다.

## 잰 값

- 점: 데스크톱 칸 2.8px(약 16.5만), 휴대폰 2.3px(약 6.2만). 사진 위 지름: 하늘·물 3.4px(휴대폰 3.0) → 윤곽·불빛 1.7px(1.5), 위치 지터 0.55.
  흐름에 남는 비율 0.55(휴대폰 0.7, 불빛은 1.8배) — 나머지는 떠날 때 사라진다.
- 흐름 점 크기(z=6 기준): 먼지 1.7–2.6px(알파 0.72), 불빛 3.2–5.0px. 원근으로 크기가 바뀌고, 피사계 심도: 조리개 0.07, 초점 거리 장면별 5.2/6.4/7.2/6.5, 흐림 원 면적만큼 알파를 낮춤(최소 0.04).
- 초점 거리(화면 px) = 화면 높이 × 1.1. 안개: z 15–34.
- 프레임 간격(빌드본, 헤드리스 Chromium·Metal, 전체 스크롤): 1440×900 중앙·p95 16.7ms, 390×844 p95 16.8ms.
- 유니폼: `uTurn, uLift, uShape(0..3), uFlow(vec4), uCam, uYaw, uZf, uAperture, uZp, uDoor, uPortrait, uF`.

## 조정하는 곳

- 장면 시간표: `src/lib/d3-nature/Stage.svelte`의 `T`(turn·lift·전환 구간·끝). 고정 길이는 `+page.svelte`의 `.pin`(100 + T.end·100 svh)과 글 구간 `lines[].at`.
- 모양: `shaders.ts`의 `river / braid / sheet / converge`. 강 두께 `R`, 가장 가까운 거리 `8.2 - 5.0`, 땋임 반지름 `rho`·가닥 굵기 `sr`, 면 높이 `-1.15`.
- 밀도·크기: `stream.ts`의 `CELL`, `KEEP`, `big/small`; 셰이더의 `streamPx`, `dust`.
- 카메라: `Stage.svelte`의 `cam`, `yaw`, 휴대폰 배율 0.35. 피사계 심도: `uAperture`(stream.ts), `zfs`.

## 정직성·가짜

- 숫자 없음. 연구실 이름·소속만 사실(content.ts). 장면 글 셋과 끝 문장은 카피 제안.
- 사진: 임시 스톡(K. Trolle, CC BY 4.0, 가공), `/s1-reality/media/city-*.webp`(S1과 같은 보정본)을 원래 경로로 읽음. 새 매체 없음.

## 확인한 것 / 못 한 것

- Chromium·WebKit 같은 위치(0, 0.15, 1.0, 2.0, 2.9, 4.0화면) 대조: 같게 그려짐, 콘솔 오류 없음(`captures-exact/d3-nature/engines/`).
- 줄임 동작: 사진 + 첫 문장, 이어서 장면 글·문·푸터를 차례로(고정·GL 없음).
- 키보드로 끝까지, 휴대폰 메뉴 열고 닫힘.
- 못 함: 실제 Safari(데스크톱·iOS)와 실기 GPU, 많은 탭을 연 상태의 컨텍스트 손실 재현(코드 경로만 있음), 느린 망에서 사진 대신 자리표시가 오래 있을 때의 인상.

## 화면에서 제작 메모를 걷은 뒤(2026-12-04)

지운 문구(어디 · 전 → 후):

- 끝 장면 오른쪽 아래 크레딧: `Temporary stock · K. Trolle, CC BY 4.0, modified` → `Photograph: K. Trolle, CC BY 4.0, modified`. CC BY 4.0은 저작자 표시가 의무라 표시는 콘텐츠로 남기고 "임시 스톡" 말만 뺐다.
- `<title>`: `betlab · D3 · The city as one stream of light` → `betlab — Building Energy Technology lab`. 설명 메타: `Direction study D3 for the betlab landing page: …` → 연구실 이름·소속과 장면 한 줄.
- `SpikeBadge`(`D3`) → import와 사용 삭제.

실제 사이트 전에 바꿀 것:

- 임시 매체: 해질녘 도시 사진(K. Trolle, CC BY 4.0, 편집본) — 파일은 `static/s1-reality/media/city-*.webp`, 출처 기록은 그 폴더의 MEDIA.md. 연구실 자체 사진으로 바꾸면 크레딧 줄도 함께 뺀다.
- 지어낸 값: 없음.
