# 방향 B — 시네마틱 산업 영상 (구현 기록)

주 참고 T1 Energy(Refero `d8e5f0e4-…`), 보조 Anduril. 페이지 `/b-cinematic/`, 코드 `src/routes/b-cinematic/`,
`src/lib/b-cinematic/`, 매체 `static/b-cinematic/media/`(git 무시, 출처는 `static/b-cinematic/MEDIA.md`).

## 지은 그대로의 reference lock

```text
Primary reference/direction: T1 Energy — 사람이 일하는 기계의 세계, 가벼운 그로테스크, 아주 작은 장비 표식
Preserve: (1) 첫 화면 전면 영상(100svh), 왼쪽 아래 52px/1 weight 300 헤드라인(max 520px, 3줄), 48px 아래 유리 버튼 하나,
              아래 여백 96px, 왼쪽 120px 들여쓰기
          (2) 큰 글자 300, 정보는 12px 대문자 고정폭 + 7px 사각 표식(소식 카드 eyebrow, 서술 구역 라벨)
          (3) 왼쪽 위 독립 워드마크 `betlab`(Public Sans 400 31px), 오른쪽 위 연기 유리 내비(44px, 16px 모서리, 36px 여백)
          (4) 인터페이스에 밝은 채움 없음 — 색은 영상 속 실물(주황 조끼, 초록 숲)에만
          (5) 오른쪽 아래 소식 카드(연기 유리 16px, 100px 썸네일) = 실제 논문 Applied Energy 2026
Borrow only: Anduril — 영상 속 사물에 붙는 원형 표지 + 꺾인 1px 지시선 + 작은 대문자 고정폭 라벨이 타이핑되듯 나타남
Role rules: 연기 유리는 영상 위 조작부(내비·버튼·카드)에만. 흰 채움은 hover 반전에만. 80px 둥근 모서리는 줄어든 영상 카드에만.
Media: UC Berkeley 지중열 시추 다큐(CC BY 3.0) 12.1 s 반복, 채도 낮춘 회녹색 등급 + CSS 어두운 막 + 필름 그레인
Reject: 영상 가운데 큰 헤드라인, 밝은 CTA 여러 개, 굵은 디스플레이, 합성 그라디언트, T1 마크 모양, 대시보드 위젯
Tokens: canvas #ffffff · ink #2b2826 · muted #5f5955 · chalk #f0eee8 · night #0e0f11 · glass rgba(20,20,22,.58)+blur(25/50px)
        Public Sans Variable 300/400 (display 52/1, narrative 32/1.2) · Spline Sans Mono Variable 400 12/1.3 대문자 0.01em
        (HUD만 11px 0.04em) · radius control 16 / join 12 / media card 80
```

## Decision ledger

| 결정 | 출처 | 지킬 역할 | 이유 |
|---|---|---|---|
| UC Berkeley 캠퍼스 지중열 시험 보어홀 시추 영상 | T1 "documentary working world" + 사용자 재료(지중 열교환기) | 영상이 주인공 | 대학이 건물 난방용 지중열을 탐사하는 실제 현장. 사람이 실제로 일하고 깊이가 있음. 정지 사진 후보 50장보다 해상도·구도·주제 모두 우위 |
| 숏 순서 A2→D→B→A1, 첫 재생은 A1(아래로 틸트)부터 | T1 관찰(공장 숏 여럿을 잇는 영상) | 첫 장면은 전경 | 페이지가 열리며 카메라가 장비로 내려앉는 도입. A1 끝 = A2 시작이라 반복 이음매가 없음 |
| 재생 속도 0.9 | 관찰: T1 영상은 차분함 | 전경 숏이 더 오래 머묾 | 캡처 시점(약 5 s)에도 전경 숏 + HUD 2개가 보이게 |
| 흰 막 1.25 s + 글자 단위 워드마크 조립(0.95 s~) | T1 관찰 t500(흰 막), t1500(마크 조립) | 진입 한 번 | lock의 움직임. 흰 막 아래에서 포스터→영상이 바뀌도록 영상 첫 프레임을 포스터로 둠 |
| HUD 3개: 마스트(TARGET 150 M), 지면(16.2 °C), 드릴 로드(DEPTH 36.0→37.8 M 증가) | Anduril 관찰(영상 위 기술 그래픽) | 숏마다 사물에 붙음, 키프레임 추적 | 계측 연구실 인상. 값은 content.ts의 illustrative 값 + 증가 카운터. 라벨마다 ILLUSTRATIVE |
| HUD 좌표 = 영상 프레임 비율, cover 상자를 CSS로 직접 계산 | 구현 판단 | 어느 화면비에서도 같은 사물 | object-fit 대신 컨테이너 쿼리 단위로 프레임 상자를 만들어 앵커가 어긋나지 않음 |
| 스크롤: 영상이 8px 여백·80px 둥근 카드로 줄고 흰 서술 구역이 올라옴, 헤드라인은 p 0.4~0.8에서 흐려짐 | T1 관찰 s0.5 | 첫 스크롤 0.6 화면 | 고정 헤더 아래로 헤드라인이 겹치지 않게 흐리게 처리(T1은 그대로 올라감) |
| 서술 구역: 사각 라벨 RESEARCH + 연구실 주소, 가운데 축에서 32px 300 한 문단 + 연구 주제 4개 목록 | T1 offset narrative statement | 왼쪽 반은 비움 | 실제 연구 주제 4개(content.ts topics)를 문단과 목록 둘 다로 |
| 소식 카드 = Applied Energy 2026 privacy-preserving transfer learning, 제목 전문 | T1 announcement card + content.ts | 지어낸 소식 금지 | 카드 폭 420px(T1 346)로 늘려 제목을 줄이지 않음. 링크 = DOI |
| 카드 썸네일: 코드로 그린 회색 추상(블록으로 가린 원본 부하 → 다른 건물 곡선) | T1 "genuine thumbnail" | 값·축 없음 | 논문에 쓸 실제 사진이 없음. 사진을 쓰면 그 사람·장소를 betlab처럼 보이게 함 |
| Public Sans + Spline Sans Mono | lock 서체, T1 "가벼운 그로테스크 + 작은 고정폭" | 큰 글자 300 | Helvetica·Courier 복제 회피 |
| 휴대폰: 세로 전용 컷(608×1080), 헤드라인 38px 아래 고정, 카드는 버튼 아래, 메뉴 버튼→유리 패널 | T1 휴대폰 관찰 + lock | 그 크기의 구도 | 데스크톱을 줄이지 않고 마스트와 작업자가 들어오는 세로 컷을 따로 인코딩 |

## 쓴 관찰

- `observe/t1energy/t500.jpg`: 영상 위 흰 막(약 65%), 내비만 보임 → 흰 막 진입.
- `t1500`·`t3000`: 마크가 블록에서 조립, 헤드라인·버튼·카드가 이미 있음 → 워드마크만 늦게 조립.
- `s0.5`: 영상이 아래 모서리가 둥근 카드가 되어 올라가고 흰 MISSION 구역이 옴 → 스크롤 축소 + 서술 구역.
- `mobile.jpg`: 왼쪽 아래 헤드라인 + 버튼 + 바닥 카드, 오른쪽 위 Menu 유리 버튼 → 휴대폰 구도.
- `signals.json`: 1440×900 video 1개, 헤더 fixed, hero content sticky → fixed 헤더 + 영상 무음 반복.
- Anduril `t1500`·`t5000`: 글자가 스크램블되며 정착, 영상 위 원형 표지 → HUD 타이핑 + 원형 표지.

## 가짜(설명용)인 것

- HUD 값 전부: `TARGET 150 M`(content.ts `illustrative.boreholeDepthM`), `16.2 °C`(`undisturbedGroundC`),
  `DEPTH 36.0–37.8 M`(숏 진행에 따라 오르는 카운터, 지어낸 값). 실제 영상의 보어홀은 제목상 400 ft(약 122 m)라
  150 m와 다르다 — 화면에 라벨마다 ILLUSTRATIVE, 크레딧 줄에 "HUD values illustrative".
- 영상은 betlab 것이 아니다(UC Berkeley 캠퍼스, 2022). 화면에 "Temporary stock footage — UC Berkeley, CC BY 3.0".
- 소식 카드 썸네일 그래픽(추상, 값 없음).
- 서술 문단은 content.ts의 연구 주제 4개를 풀어 쓴 제안 문구다(사실 주장·숫자 없음). PI 확인 필요.
- 닫는 색인 footer는 첫 화면 범위 밖이며 메뉴 조각의 대상으로만 둔 것(내용 없음, "not built" 표시).

## DIRECTIONS.md에서 벗어난 점과 이유

1. 유리 알파 .5 → .58: 흰 장비 위에서도 14px 흰 글자 대비 4.5:1 이상(밝은 배경 최악 경우 약 4.6:1, 실측 평균 13~18:1).
2. 내비 항목 간격 60px → 26px: 메뉴 7개 + EN/KO + Join을 넣으면 60px로는 폭이 모자람(1440에서 내비 폭 약 690px).
   1100px 미만은 Menu 버튼으로 접음.
3. 헤드라인 2줄 → 3줄: 520px 폭에서 "Building energy / research, from / the ground up". 폭 규칙을 지킴.
4. 소식 카드 문구: DIRECTIONS 카피 제안의 줄인 제목 대신 content.ts 제목 전문(제목을 고치지 않는다는 규칙 우선), 카드 폭 420px.
5. Ken Burns는 영상이 실패할 때만(영상이 있으므로). reduced motion은 줌 없는 정지 장면.
6. 헤드라인은 스크롤 중 흐려짐(T1은 그대로 올라감): 고정 헤더 워드마크와 겹치지 않게.
7. HUD 고정폭은 11px 0.04em(lock 12px 0.01em): 움직이는 영상 위 판독성. 그림자 추가.
8. 범위 밖 닫는 색인 footer 추가, 연구 주제 목록은 링크가 아닌 목록: `pnpm build` prerender가 `#projects` 등 조각
   대상 id가 없으면 실패한다. 공통 설정을 건드리지 않고 페이지 안에 대상을 둠.
9. SpikeBadge note를 "임시 스톡 영상 · HUD 수치는 설명용 가짜"로 지정(prop, 공통 파일은 그대로).
10. 페이지 head에 `<link rel="icon" href="data:,">`: 공통 레이아웃에 favicon이 없어 dev에서 404 콘솔 오류 → 캡처 ERRORS.

## 남은 문제

- 원본이 1080p라 DPR 2 화면에서 약간 무르다. 휴대폰 컷은 608px 폭 잘라내기라 더 무름. 실제 사이트는 자체 촬영 4K가 필요.
- B 숏(시료 담기)은 얼굴을 피하느라 깨끗한 구간이 약 0.85 s로 짧다. 라벨 없음.
- 데스크톱 mp4 6.2 MB(webm 2.9 MB). 첫 화면 무게로는 크다 — 실제 사이트는 스트리밍/더 짧은 컷 검토.
- 크롬(Chrome for Testing)에서만 확인. Safari의 backdrop-filter·webm 재생은 미확인(mp4 대체는 넣음).
- 4:5보다 넓은 세로 태블릿은 데스크톱 컷을 크게 잘라 씀 — HUD 위치는 맞지만 구도는 덜 좋음.
- 워드마크 조립은 글자 단위 상승이다(T1의 블록 조립을 흉내 내지 않음).
- svelte-autofixer: issues 0. `bind:this`→attachment 제안(Film의 video·stage, Header의 포커스 관리)은 남김.
- 공통 파일 제안: `src/app.html`에 favicon, 또는 `prerender.handleMissingId` 정책 — 다른 방향도 같은 두 문제를 만남.

## 사용자가 볼 곳

- 개발 서버: `pnpm dev --host 127.0.0.1 --port 18392 --strictPort` → http://127.0.0.1:18392/b-cinematic/
- 캡처 (1440·390 × 기본·스크롤 0.6·reduced): 레포 밖 작업 폴더에 있다.
- 숏별 HUD 확인 캡처, 진입 시간열, 휴대폰 메뉴 열림 캡처, 매체 후보 검토 시트(정지 사진, 원본 영상 3 s 간격): 레포 밖 작업 폴더에 있다.

## 화면에서 제작 메모를 걷은 뒤(2026-12-04)

지운 문구 (어디 · 전 → 후):

- 첫 화면 오른쪽 아래 크레딧 줄 · `Temporary stock footage · UC Berkeley, CC BY 3.0 ↗` / `HUD values illustrative` → `Footage: UC Berkeley, CC BY 3.0 ↗` 한 줄. CC BY 3.0은 저작자 표시를 요구하므로 최종판에도 실릴 콘텐츠로 보고 형식만 남겼다. 줄 안의 구분 점(`·`) 규칙도 지움
- 영상 위 판독 라벨 3줄째 · `illustrative`(타이핑이 끝나면 나타나던 작은 글) → 지움
- 영상 설명(스크린리더용) · `Background film (temporary stock footage): … show illustrative values, not lab measurements.` → `Background film: a crew drills … Overlaid labels show borehole measurements.`
- 푸터 목차 아래 · `Chapters beyond the first screen are not built in this direction study.` → 지움
- `<title>` · `betlab · B — cinematic industrial film` → `betlab — building energy research, from the ground up`
- 설명 메타 · `… — direction study B.` → `… .`
- `SpikeBadge` 불러오기와 사용 → 지움

실제 사이트 전에 바꿀 것 (화면 밖 기록):

- 배경 영상은 임시 스톡이다(UC Berkeley, 시추 장면, 연구실과 무관). 출처·허가는 `static/b-cinematic/MEDIA.md`와 `film.ts`의 `credit`에 있다. 실제 사이트에서는 연구실이 쓸 수 있는 영상으로 바꾸고 크레딧 줄도 그 영상의 표시로 바꾼다.
- 영상 위의 시추공 측정 라벨(HUD) 값은 지어낸 값이며 실제 측정이 아니다. 화면의 판독 라벨은 영상의 시추 장면에 맞춘 설명용이다.
- 스크린리더용 영상 설명의 "Overlaid labels show borehole measurements."를 "Overlaid labels name what is in the picture."로 고쳤다 — 라벨 값은 지어낸 값이라 측정이라고 말하지 않는다.

## 워드마크

머리줄의 `betlab`은 표준 크기 `l`(24px), 1100px 아래 `m`(20px)의 로고다(`src/lib/brand/Wordmark.svelte`, 표준은 `README.md`의 「워드마크」). 링크 상자(44px)는 그대로이고 로고는 그 안에서 세로 가운데에 놓여 옛 글자의 기준선과 1px 안에서 같다. 1100px 아래에서는 옛 글자가 가운데보다 낮았으므로 기준선에 맞춰 아래에 붙인다. 글자가 하나씩 올라오는 진입은 글자마다의 경로에 걸었다(순서·간격 70ms 그대로, 모션 줄이기에서는 서 있다).
끝 장면의 서명은 `4xl`(96px), 900px 아래 `3xl`(72px)이다. 옛 글줄의 상자(높이 0.8em)와 기준선을 지킨다. 옛 글자의 잉크 높이는 127px·72px였고 가장 큰 표준(96px)이 그보다 작아 데스크톱 서명이 작아졌다.
