# 시안과 허브

betlab · dartwork · 그린리모델링 인재양성 사업단 홈페이지의 디자인 시안과, 그 시안을 쌓아 두고 견주고 고르는 「웹페이지 제작 허브」가 한 앱(SvelteKit, 정적 출력)에 있다. 시안의 코드는 제품 코드가 아니다. 게시하는 사이트에는 정해진 것만 옮겨 짓는다.

## 문서

| 할 일 | 읽을 것 |
|---|---|
| 시안 · 매체 · 프로젝트를 허브에 올린다, 버린 것을 다룬다 | [HUB.md](HUB.md) |
| 시안을 짓거나 고친다 | [DIRECTIONS.md](DIRECTIONS.md)의 「공통 규칙」과 그 회차의 절, 그 시안의 기록 `notes/<시안>.md`(dartwork는 `notes/dartwork/`, 사업단은 `notes/gr-cnu/`) |
| betlab 로고를 놓거나 바꾼다 | [src/lib/brand/README.md](src/lib/brand/README.md) |
| 미리보기에 올린다, 서비스를 설치한다 | [serve/README.md](serve/README.md) |
| 서버 코드나 저장된 보드(상태 폴더)를 손댄다 | [serve/STATE.md](serve/STATE.md) |

## 매체

사진 · 영상 · 녹화는 git에 넣지 않는다(`static/**/media/`는 무시한다). 출처와 사용 허가는 `static/<종류>/<프로젝트>/<시안>/MEDIA.md`에 적는다.

- 매체 파일을 더하거나 지우면 `pnpm media:manifest`로 `media-manifest.json`(이 기기에 있는 매체 파일 목록)을 다시 쓰고 함께 커밋한다.
- CI는 매체 없이 빌드하면서 이 목록에 있는 파일이 없는 것만 넘어가고, 목록에 없는 매체 경로는 실패시킨다. CI에는 파일이 없어 목록이 맞는지 알 수 없으므로, 파일이 있는 곳의 `pnpm build`가 먼저 목록과 디스크를 대조해 어긋나면 실패한다(목록에 없는 파일, 목록에는 있는데 지워진 파일 둘 다). 푸시 전에 그곳에서 빌드한다.
- 예외는 시안 스펙(보드의 스펙 탭, `/sites/betlab/board/?v=specs`)의 녹화 `static/sites/betlab/specs/media/`다. 목록에 올리지 않는다. 페이지가 녹화 주소를 브라우저에서만 이어 어느 빌드도 따라가지 않고, 녹화가 없는 기기에서는 그 자리에 빈 판이 보인다. 녹화의 기록(구간 · 찍은 날 · 커밋)은 `src/lib/specs-draft/clips.json`에 있고, `node scripts/specs-clips.mjs <주소> [시안…]`이 찍고 `--check`가 다시 찍을 것과 이 기기에 없는 녹화를 알린다. 다른 체크아웃에서는 녹화 폴더를 복사해 넣으면 보인다.

## 주소 구조

작업을 종류와 프로젝트로 나눈다 — `/<종류>/<프로젝트>/<페이지>/`. 지금 종류는 Svelte 웹 페이지(`sites`) 하나다.

| 주소 | 무엇 | 코드 |
|---|---|---|
| `/`, `/sites/` | 보드로 넘긴다 — 이 브라우저가 마지막으로 있던 프로젝트의 보드(첫 페이지), 처음이면 첫 프로젝트 | `src/lib/hub/HubForward.svelte` |
| `/sites/betlab/` | 보드로 바로 넘긴다 | `src/routes/sites/betlab/+page.svelte` |
| `/sites/betlab/board/` | 보드(탭: 시안·요소·비교·스펙·용어 사전) | `src/lib/board/view/Board.svelte`가 프로젝트를 받는다 |
| `/sites/betlab/<시안>/` | 시안 하나 | `src/routes/sites/betlab/<시안>/`, `src/lib/<시안>/` |
| `/sites/<프로젝트>/brand/`, `refs/` | 브랜드(워드마크), 참고(탭: 사이트 · 효과 · 구상) — 모든 프로젝트에 같은 이름으로 있는 페이지 | 허브 사이드바에서 연다 |
| `/sites/<프로젝트>/taste/` | 스타일 참고 — 모든 프로젝트가 함께 쓰는 한 페이지 | `src/lib/taste-refs/` |
| `/sites/betlab/site/` | 사이트 뼈대 — 머리줄 · 메뉴와 그 메뉴가 여는 페이지들(한국어는 `site/ko/` 아래). 시안처럼 틀 없이 서고 허브 목록에는 없다 | `src/routes/sites/betlab/site/`, `src/lib/site/`, 기록 `notes/site.md` |

- 허브의 작업 페이지(보드, 브랜드, 참고 …)는 모두 한 틀 안에 선다 — 왼쪽 사이드바(`src/lib/hub/HubShell.svelte`). 위에 프로젝트 전환(종류별로 묶이고,
  여섯 이상이면 찾기 칸이 생긴다), 아래에 그 프로젝트의 페이지 목록. 사이드바는 아이콘 줄로 접히고(브라우저가 기억한다), 태블릿 폭(768–1023px)에서는
  아이콘 줄로 시작해 펴면 페이지 위에 겹쳐 열리며, 휴대폰에서는 서랍이 된다.
- 목록은 한 곳, `src/lib/hub/registry.ts`다(가져오는 것이 없는 순수 데이터 — 아이콘은 이름으로 적고 `src/lib/hub/projects.ts`가 그림으로 바꾼다).
  프로젝트나 작업 페이지를 더할 때는 여기에 한 줄을 적고 그 페이지를 짓는다 — 루트 레이아웃(`src/routes/+layout.ts`)이
  목록에 있는 페이지(`/<종류>/<프로젝트>/<페이지>/`)에만 틀을 씌우고, 프로젝트의 첫 페이지가 그 프로젝트가 열리는 곳이다. 지어진 페이지만 보이며 페이지가 하나도
  없는 프로젝트는 빠진다. 시안 페이지는 목록에 넣지 않는다 — 틀도, 틀의 코드도 싣지 않는다.
- **모든 프로젝트는 같은 페이지를 같은 이름 · 아이콘 · 주소로 가진다** — 보드(`board`) · 브랜드(`brand`) · 참고(`refs`), 이 순서(`registry.ts`의 `standard`).
  프로젝트는 각 페이지가 무엇을 담는지만 적는다. 한 프로젝트에만 더 있는 자료는 페이지를 늘리지 않고 그 페이지의 탭으로 둔다(betlab 참고의 효과 탭).
  어디에도 맞지 않는 페이지만 셋 뒤에 둔다.
- 틀은 자기 스타일 파일(`src/lib/hub/shell.css`, Tailwind 리셋 없음)만 가져와 페이지 안의 디자인을 바꾸지 않는다. 보드 밖의 작업 페이지는
  `src/lib/hub/HubFrame.svelte`로 짓는다 — 보드와 같은 머리줄에 그 페이지의 보기를 탭으로 두고(하나여도 탭, 주소는 `?v=<탭>`, 첫 탭은 물음 없음),
  그 아래 안내 한 줄과 내용.
- 보드는 하나다. 프로젝트의 시안·요소·저장 이름은 `src/lib/board/projects/<프로젝트>.ts`(형식 `BoardProject`, `src/lib/board/data.ts`)에 두고,
  `src/routes/<종류>/<프로젝트>/board/+page.svelte`가 `<Board project={…} {groups} />`로 띄운다(`groups`는 회차마다의 제목과 시안의 이름 · 이야기 · 장면, `concepts.ts`). 요소가 없는 프로젝트는 시안 탭만 보인다(`tabs`).
- 매체 폴더도 같은 길을 따른다 — `static/<종류>/<프로젝트>/<방향>/media/`.
- 옮긴 주소: 허브 이전에 루트에 있던 주소(`/b3-cinematic/`, `/board-v6/`, `/k/`, `/specs-draft/` …)는 `src/routes/[...old=moved]/`의 작은 페이지가
  새 주소로 넘긴다(물음표 뒤와 `#` 뒤를 그대로, 보드 탭의 옛 페이지는 그 탭의 물음으로 바꿔서). 목록은 `src/lib/hub/moved.ts`다.
  옮기면서 없앤 페이지(옛 보드 v2–v5, `/list/`, `/concepts-7/`)와 첫 보드의 물음이 붙은 `/`(`/?view=…`)는 물음 없이 보드로 간다.
- 옮기기 전에 만든 체크아웃을 최신으로 올리면 git은 추적하는 파일만 옮기고 매체는 옛 자리에 남긴다. `node scripts/hub-move-media.mjs`(`--dry`로 먼저 보기)가
  `moved.ts`의 표대로 매체를 새 자리로 옮긴다. 새 자리에 이미 있는 파일은 덮어쓰지 않는다. 없앤 페이지의 매체(`/concepts-7/`)는 쓰는 곳이 없어
  매체 검사를 막으므로 알려 주기만 하고, `--removed-to <리포 밖 폴더>`를 주면 그리로 옮긴다.

## 돌리기

```sh
pnpm install
pnpm dev                 # 개발 서버
pnpm build               # 정적 출력(build/)
pnpm test:serve          # 미리보기 서버 · 저장 API · 보드 읽기 명령의 시험(serve/tests/)
pnpm test:board          # 보드를 두 엔진(Chromium · WebKit)에서 눌러 보는 시험과 등록 도구의 시험(tests/board/)
node scripts/capture.mjs http://127.0.0.1:4173 a-instrument out/   # 1440×900·390×844 캡처(이름만 주면 betlab의 시안, 경로를 주면 그 경로)
```

## 워드마크

`betlab` 로고를 옮겨 오는 법, 표준 크기와 굵기, 놓는 법은 [src/lib/brand/README.md](src/lib/brand/README.md)에 있다.
