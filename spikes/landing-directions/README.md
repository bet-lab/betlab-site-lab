# 랜딩 방향 spike (버릴 것)

betlab 홈페이지 랜딩 첫 화면의 디자인 방향 4개를 비교하려고 만든 **버릴 수 있는 시안**이다. 제품 코드가 아니다.
방향이 정해지면 설계 문서(`docs/superpowers/specs/2026-12-03-betlab-site-design.md`)에 결과만 옮기고 이 폴더는 지운다.

- 방향별 근거와 규칙: [DIRECTIONS.md](DIRECTIONS.md), 방향별 구현 기록: `notes/`
- 페이지: `/a-instrument/`, `/b-cinematic/`, `/c-editorial/`(1차 D `/d-nature/`는 2026-12-04에 지움)
- 공통 내용: `src/lib/content.ts`(논문 제목·학술지·연도는 실적 데이터 그대로, 그림 속 수치는 설명용 가짜)
- 사진·영상은 저장소에 넣지 않는다(`static/*/media/`는 무시). 출처·허가는 `static/<방향>/MEDIA.md`에 적는다.
  매체 파일을 더하거나 지우면 `pnpm media:manifest`로 `media-manifest.json`(이 기기에 있는 매체 파일 목록)을 다시 쓰고 함께 커밋한다.
  CI는 매체 없이 빌드하면서 이 목록에 있는 파일이 없는 것만 넘어가고, 목록에 없는 매체 경로는 실패시킨다.
  CI에는 파일이 없어 목록이 맞는지 알 수 없으므로, 파일이 있는 곳의 `pnpm build`가 먼저 목록과 디스크를 대조해 어긋나면 실패한다
  (목록에 없는 파일, 목록에는 있는데 지워진 파일 둘 다). 푸시 전에 여기서 빌드한다.

## 돌리기

```sh
pnpm install
pnpm dev                 # 개발 서버
pnpm build               # 정적 출력(build/)
node scripts/capture.mjs http://127.0.0.1:4173 a-instrument out/   # 1440×900·390×844 캡처
```

## 워드마크

머리줄과 끝 장면의 `betlab` 로고는 브랜드 리포(`bet-lab/betlab-brand`)가 그린 윤곽을 그대로 쓴다. `src/lib/brand/wordmark.ts`는 그 리포의 빌드에서 옮겨 적은 파일이라 손으로 고치지 않는다. 로고가 바뀌면 브랜드 리포를 받아 빌드한 뒤(`scripts/build_site.sh`) 다시 옮긴다.

```sh
node scripts/brand-sync.mjs <브랜드 리포를 받은 폴더>
```

- `src/lib/brand/Wordmark.svelte`가 글자마다 한 경로로 그린다. 색은 둘레 글의 색(`currentColor`)을 따르고, 높이는 놓는 자리의 CSS가 정한다.
- 기본 굵기(S 54)·보통 판이다. 24px 아래에서는 브랜드의 작은 판 규칙대로 글자 사이가 벌어진다. 컴포넌트가 화면에서 제 높이를 재서 맞추므로 높이를 무엇으로 정하든 따라간다. `size`(px)는 미리 그려 둔 페이지가 재기 전에 쓸 값이다.
- 옮기는 스크립트는 받은 폴더가 깨끗한 git 체크아웃이고 빌드가 그 커밋보다 새것일 때만 쓴다. 빌드한 뒤 체크아웃을 바꾸지 않는다(적히는 출처는 옮길 때의 커밋이다).
- 로고 파일은 오픈 라이선스가 아니다. 쓰임은 브랜드 리포의 `LOGO.md`를 따른다(연구실 홈페이지는 써도 되는 자리다).
- 지금 이 컴포넌트를 쓰는 판은 B3 v8·B3 v9다. 나머지 판의 머리줄은 그 판의 본문 서체로 친 글자다.

## 미리보기 서버

`serve/serve.mjs`는 `build/`를 127.0.0.1에서만 내보내고 `/healthz`와 접근 기록을 둔다.
`serve/install.sh install <port>`가 사용자 LaunchAgent로 띄우고(기록은 `~/Library/Logs/betlab-site/`),
`serve/install.sh uninstall`이 내린다. 사설망 프록시는 따로 붙인다.
`--state <폴더>`를 주면 첫 화면 보드의 저장 API(`GET/POST /api/board`, `serve/board-api.mjs`)를 열고 그 폴더에 `board.json`과 변경 기록을 둔다
(설치기는 `~/Library/Application Support/betlab-site/`, `SPIKE_STATE`로 바꿀 수 있다). 옛 목록 첫 화면은 `/list/`로 옮겼다.
