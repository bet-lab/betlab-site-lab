# dartwork 홈페이지 다시 설계 (진행 중)

dartwork(Dartwork Co., Ltd.) 공식 사이트의 랜딩과 전체 구성을 처음부터 다시 잡는 기록이다. 게시하는 사이트의
소스는 따로 있는 비공개 리포이고, 여기에는 고르는 과정의 시안과 후보만 둔다. 고른 최종본만 그 리포로
옮긴다.

## 왜 다시 하는가

- 2026-12-07 결정: 지금 사이트에 기대지 않고, 기술 기업의 인상으로 처음부터 다시 구성한다. 작업 방식은
  betlab 홈페이지와 같다(Refero로 후보를 뽑고, 고른 것에서 시안 여럿을 짓고, 보드에서 고른다).
- 지금 사이트의 방향은 dartwork.io `DESIGN.md`의 "Stage"다. 어두운 무대 한 장과 밝은 종이, 흑백만, 굵기 하나,
  Palantir AIP·Figure 참고. 이번 후보에서는 이 방향을 일부러 빼고 시작한다.

## 정한 것

### 작업 자리 — 이 리포를 허브로 (2026-12-07)

- dartwork 시안은 이 리포(`bet-lab/betlab-site-lab`)의 같은 SvelteKit 앱(`spikes/landing-directions/`)에서
  `/sites/dartwork/` 아래에 둔다(`src/routes/sites/dartwork/`). 코드는 `src/lib/dartwork/`, 노트는 `notes/dartwork/`,
  시안 목록은 `src/lib/dartwork/directions.ts`.
- 고른 까닭: 보드 코드를 한 벌로 유지하고, 게시 리포에 버릴 시안 코드를 섞지 않는다.
- 장기적으로 이 리포는 홈페이지·동적 HTML·Svelte 발표자료의 시안 허브로 자란다. 리포 이름과 org는 나중에 정한다.
- 허브(`/sites/`)가 프로젝트별로 나뉘어, dartwork는 betlab과 따로 제 보드(`/sites/dartwork/board/`)를 갖는다.
  보드는 `src/lib/board/projects/dartwork.ts`가 시안 목록을 읽어 보인다.

### 스택

- dartwork.io도 이 앱과 같은 최신 스택(SvelteKit 3·Vite 8)으로 올린다(사용자 지시, 별도 세션에서 진행).

### 미리보기

- 이 작업 폴더의 빌드를 따로 띄운 미리보기 서버(LaunchAgent)가 내보내고 사설망 HTTPS로 연다. 설치는
  `serve/install.sh`에 라벨과 상태 폴더를 따로 줘서 betlab 미리보기와 겹치지 않게 했다.

## 남은 단계

1. **방향 후보** — `/sites/dartwork/refs/`. Refero 스타일을 모아 계열별로 보인다. 사용자가 번호로 고른다.
2. **시안** — 고른 후보마다 주 방향 하나에 빌릴 결정 한두 개로 reference lock을 쓰고 랜딩 시안을 짓는다.
   그림·영상은 Magnific과 fal로 한 톤의 세트를 만드는 것을 기본으로 한다(betlab 7차 이후 사용자 판정,
   2026-12-07 사용자가 fal도 쓸 수 있다고 함).
   - **워드마크 후보** — `/sites/dartwork/logo/`. 사용자 제안(2026-12-07)으로 betlab Sans(bet-lab/betlab-brand
     5ebdc85, OFL 1.1) 소문자로 `dartwork`를 짰다. 윤곽은 커닝을 켠 채 서체에서 뽑았고(`src/lib/dartwork/logo/`),
     24px 이하는 작은 판(opsz 24), 큰 크기는 보통 판(opsz 56)이다. A 둥근 끝 S57/S50, B 곧은 끝(CRNR 0) S57/S50,
     C 둥근 끝 굵게 S66/S60(작은/큰 크기). 지금 로고는 2026-12-02에 채택한 F2 대문자 워드마크다.
     서체에 대문자가 아직 없어 소문자 워드마크만 된다. betlab 로고 사용 지침은 betlab 워드마크 파일에만 걸리고
     서체로 다른 이름을 짜는 데는 걸리지 않는다.
     **사용자가 B(곧은 끝)를 골랐다(2026-12-07).** 시안은 `#lib/dartwork/Wordmark.svelte`(`height`=d 높이 px,
     24px 이하 작은 판 S57, 그 위 보통 판 S50)로 이 로고를 쓴다. dartwork.io 반영(내비·푸터·파비콘)은 별도 PR이다.
   - **랜딩 시안 방향** — 사용자가 넷 다 지어 보라고 했다(2026-12-07): 절제 + 입자 장면(Linear·Stripe + Hume),
     오브제 하나(Raycast·Resend), 미니어처 세계(Congrue), 스크롤 3D 장면(Lusion·Igloo).
3. **구성** — 메뉴와 페이지 구성을 다시 정한다. 지금 머리줄은 About · Works · Products · Books · Blog · News,
   바닥글에 Careers · Contact가 더 있고 IR 페이지가 있다.
4. **보드** — dartwork 시안도 보드(`/sites/dartwork/board/`)에서 고르고 평가한다.

## 시안 공통 규칙

betlab `DIRECTIONS.md`의 공통 규칙 가운데 프로젝트와 무관한 것을 그대로 따른다.

- 화면에 제작 메모를 넣지 않는다. 시안을 최종판처럼 다룬다. 임시 매체·지어낸 값은 `notes/dartwork/<slug>.md`에 적는다.
- 링크·버튼의 글 옆에 화살표를 달지 않는다.
- 둥근 모서리와 한쪽 강조선을 한 요소에 같이 두지 않는다.
- 움직임은 `prefers-reduced-motion: reduce`에서 멈춘 한 장면으로 바뀐다. WebGL은 화면 밖·탭 숨김에서 멈추고 DPR은 2로 제한한다.
- 참고 사이트의 정체(로고·팔레트·서체·첫 화면 구도를 함께 쓰는 조합)는 복제하지 않는다.
- 회사에 대한 사실(실적·고객·수치)은 출처가 있을 때만 쓴다.

## 최종 사이트로 옮기기 전에 다룰 것

- grain·grain-v2 그래프의 `measured` 선, grain-v2 제어 장면의 비용 비교 막대와 %, instrument의 판독 숫자는 지어낸
  시계열·모형 값이다. 옮길 때 실측 공개 자료로 바꾸거나, 사실 주장 없이 서게 다시 짓는다. 지금 시안은 그대로 둔다
  (2026-12-09 결정).
