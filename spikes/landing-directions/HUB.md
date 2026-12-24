# 허브에 올리기

웹페이지 제작 허브(보드 + 왼쪽 사이드바)에 새 시안 · 매체 · 프로젝트를 올리는 절차다. 허브의 모양과 주소는 [README.md](README.md)의 「주소 구조」에 있다.

아래에서 `<kind>`는 종류(지금은 `sites` 하나), `<p>`는 프로젝트(`src/lib/hub/registry.ts`의 `id` — `betlab`, `dartwork`, `gr-cnu`), `<slug>`는 시안의 이름이다.
`<주소>`는 그 시안을 매체와 함께 내보내는 미리보기 서버의 주소다(`http://127.0.0.1:<포트>`). 도구는 시안 페이지를 열어 보기만 한다.

## 시안 올리기

시안의 코드(`src/routes/<kind>/<p>/<slug>/`, `src/lib/…/<slug>/`, `notes/`의 기록, `static/<kind>/<p>/<slug>/MEDIA.md`)가 들어간 뒤 보드에 세운다. 배포하기 전에 한다. 보드에 없는 시안은 허브에서 보이지 않고 견줄 수도 없다.

**수정판은 명령 하나다.**

```sh
pnpm board:add <p> <slug> --what '<앞 판에서 바뀐 점 한 줄>' <주소>
```

회차 · 이름표 · 이름은 앞 판에서 물려받고 처음 지은 날은 git에서 읽어 목록에 적는다(쪽의 폴더 이름을 바꾼 적이 있으면 바꾼 날이 읽히니 `--made <날>`을 준다). 이어서 앞 판의 장면을 잇고, 길이를 재고, 녹화를 찍고, 매체 목록에 그 시안의 줄을 더한다. 끝나면 사람이 할 일이 남았는지와 배포 명령을 알린다.

- `<주소>`는 그 시안을 지은 빌드를 내보내는 곳이다(`node serve/serve.mjs --port <포트>`). 빼면 재고 찍는 일은 하지 않는다.
- 바로 앞 판이 아닌 시안을 바탕으로 지었으면 `--basis <slug>`(다른 시안에서 나온 새 시안도 같다). 앞에 새 장면이 들어와 뒤가 밀렸으면 `--later <밀린 화면 수>`를 `<주소>`와 함께 준다.
- 앞 판에 없던 부품이나 장면이 있으면 요소(2)를 적고 같은 명령을 다시 부른다. 빠진 것(계열 · 길이 · 썸네일)만 한다. 기기가 바빠 녹화를 다시 찍어야 할 때도 같다.
- 이미 적힌 줄은 고치지 않는다. 적힌 것과 다른 값을 주면 어느 파일에서 고칠지 알린다. `--dry-run`은 적을 줄만 보인다.

**새 시안**은 이름을 함께 준다. 그다음 요소(2)와 이야기(5)를 쓰고 같은 명령을 다시 부른다.

```sh
pnpm board:add <p> <slug> --label E4 --title '<이름>' --name '<영어 이름>' --what '<무엇인지 한 줄>' [--round <차>] [--style <계열, betlab만>] <주소>
```

아래는 그 명령이 적고 찍는 것(1 · 3 · 4 · 7 · 8 · 9)과 손으로 쓰는 것(2 · 5 · 6)이다. 빠진 칸은 `pnpm board:check`가 알려 준다.

추적하는 파일 일곱:

1. **목록** — betlab `src/lib/directions.ts`, dartwork `src/lib/dartwork/directions.ts`, gr-cnu `src/lib/gr-cnu/directions.ts`에 한 줄(`slug` · `round` · `label` · `name` · `nameKo` · `made`). 이 줄이 없으면 라우트가 있어도 보드에 서지 않는다. 수정판은 `<slug>-v2`처럼 따로 두고, 보드는 원본과 한 칸에 놓는다.
   `nameKo`는 「이름 — 한 줄」이다. 원본의 한 줄은 무엇인지, 수정판의 한 줄은 앞 판에서 무엇이 바뀌었는지 적는다. `made`는 처음 지은 날(`YYYY-MM-DD`)이다.
   바로 앞 판이 아닌 시안을 바탕으로 지었으면 `basis`에 그 시안의 `slug`를 적는다. 「나란히」가 그 시안을 옆에 놓고, dartwork와 gr-cnu에서는 스타일 계열도 그 시안을 따른다.
   속 페이지가 있는 시안은 그 이름이 `src/lib/board/pages.ts`에 있는지 본다. 이름이 없는 쪽은 시안 탭의 패널에 나오지 않는다.
2. **요소** — betlab `src/lib/board/catalog/`, dartwork `src/lib/dartwork/catalog/`, gr-cnu `src/lib/gr-cnu/catalog/`의 파일에 장면마다 하나(형식은 `src/lib/board/types.ts`). 새 회차는 새 파일로 두면 저절로 읽힌다. `n`은 1부터, 한 번 매긴 번호는 바꾸지 않는다. `topic`은 그 프로젝트의 주제 거르개에 있는 것으로.
   위치(`at` · `span` · `phoneAt` · `phoneSpan`)는 1440×900 창과 390×844 창의 화면 높이 단위다. `lengths.mjs --outline`이 페이지의 구역을 화면 단위로 보여 준다.
   `span`이 있는 요소가 비교 탭의 장면이 된다. 늘 화면에 있는 것(머리줄 · 계기)과 다른 장면 안의 부품에만 `span`을 비운다.
   수정판은 바뀐 것만 요소로 적고, 나머지 장면은 `src/lib/compare/scenes.ts`의 `scenesOfAnother`에 앞 판의 이름을 적어 이어받는다(앞에 새 장면이 들어가 뒤로 밀렸으면 `later`에 밀린 화면 수). 새로 고를 부품이 없으면 요소와 스타일(2 · 4)은 비운다. 요소도 이어받은 장면도 아닌 것이 길게 이어지거나(1.5화면을 넘으면 10의 검사가 알려 준다), 이어받은 장면이 지금 쪽과 다르면 `ownScenes`에 그 장면의 이름과 자리를 적는다. 요소인 장면이 하나도 없는 수정판은 거기에 모든 장면을 적는다.
3. **길이** — `src/lib/board-v6/lengths.ts`에 시안마다 한 줄. `node scripts/board/lengths.mjs <p> <slug> <주소>`가 그 줄을 낸다. 길이는 끝까지 스크롤한 거리(문서 높이 − 한 화면)이고, 문서 높이가 아니다.
   모든 프로젝트의 시안 이름이 한 목록에 있으니 이름이 겹치지 않게 한다(겹치면 `board:add`가 받지 않는다). 데스크톱 구성이 시안 자신의 미디어 쿼리에 달린 시안은 `desktopWhen`을 둔다. 그 시안에서 나온 판은 적지 않아도 같은 쿼리로 읽고, 이제 그런 쿼리가 없는 판에만 `desktopWhen: ''`를 적는다.
4. **스타일** — betlab `src/lib/board/styles.ts`의 `studyStyle`에 한 줄. 새 디자인 언어면 `styleFamilies`에 계열을 더한다(`StyleId`, 표지 요소 `cover`).
   dartwork와 gr-cnu는 `styles.ts`가 맨 처음 시안의 이름으로 계열을 잇는다(수정판은 원본, `basis`가 있으면 그 시안) — 새 원본 시안은 `styleFamilies`에 계열을 더한다.
5. **이야기** — 시안 탭과 비교 탭의 이름과 설명이 읽는다. betlab은 `src/lib/compare/concepts.ts`에 한 항목(손으로 쓴다). 흐름(`flow`) 문장은 화면이 실제로 하는 일과 맞춘다. 2의 자리가 없는 시안은 비교 탭이 이 문장을 장면 목록으로 보인다. 1의 `nameKo`에 바뀐 점을 적은 수정판은 항목이 없어도 된다.
   새 회차면 `round` 타입과 아래 `groups`에 그 회차를 더한다. 묶음 제목에서 「 — 」 뒤가 그 회차의 설명이 된다.
   dartwork와 gr-cnu는 `src/lib/<p>/concepts.ts`가 목록과 요소에서 만든다(새 회차의 제목만 `roundTitle`에).
6. **회차 기록** — `DIRECTIONS.md`의 그 회차 절: 무엇을 왜 지었고 판정이 어땠는지 요지로. 공개 리포라 사람의 말 원문, 리포 밖 경로, 생성 비용·크레딧, 생성 계정의 기록 주소는 적지 않는다(`notes/`, `MEDIA.md`도 같다).
7. **매체 목록** — `media-manifest.json`. 아래 썸네일 · 녹화를 만든 뒤 `pnpm media:manifest`. 이 명령은 이 체크아웃의 `static/`에 있는 매체로 목록을 다시 쓰므로, `git diff media-manifest.json`이 새 시안의 줄을 더하기만 하는지 본다. 다른 시안의 줄이 빠지면 그 매체가 이 체크아웃에 없는 것이다 — 그 줄은 되살린다.

git 밖의 매체 둘(위 2 · 3을 넣은 체크아웃에서, `<주소>`가 그 시안을 내보낼 때):

8. **썸네일** — `node scripts/board/thumbs.mjs <p> <slug> <주소>` → `static/<kind>/<p>/board/media/<slug>-<n>.webp`(720×450)과 `-phone.webp`(260×563). 요소의 위치에서 찍는다. 위치를 고친 뒤 다시 찍을 때는 이 명령을 부르고, `--n 2,5`는 그 요소만.
9. **녹화** — `node scripts/board/kclip.mjs <p> <slug> <주소>` → `static/<kind>/<p>/k/media/<slug>.mp4`(960 폭, 34초)와 첫 장면 `.jpg`, 녹화에서 만든 그림 셋(`.thumb.jpg` · `.strip.jpg` · `.strip-wide.jpg`). 시안 탭과 비교 탭은 이 그림으로 훑어보고, 누르면 녹화를 튼다.
   모든 녹화가 같은 때에 스크롤을 시작하고 끝내며, 2의 위치를 읽은 1440×900 창의 자리대로 나아간다. 그래서 비교 탭이 여러 편을 같은 자리에 세우고, 장면을 누르면 그 장면으로 간다. 그러니 녹화는 이 도구로만 찍는다. 한 편에 1분쯤 걸리고, 기기가 바쁘면 움직임이 끊기니 한가할 때 찍는다(움직임이 끊기거나 짧게 끝난 녹화는 제자리에 놓지 않고, 다시 찍으라고 알려 준다). 랜딩이 눈에 띄게 바뀌면 이 명령으로 다시 찍는다(`board:add`는 녹화가 없을 때만 찍는다).
   그림 셋은 한 칸의 작은 그림과, 녹화를 열둘로 나눈 구간마다 가운데 장면을 한 줄로 놓은 띠 둘이다. 녹화만 있고 그림이 없거나 오래됐으면 `node scripts/board/stills.mjs <p>`가 그 그림만 만든다. 매체 목록(7)에는 올리지 않는다.

`thumbs.mjs`와 `kclip.mjs`는 `--out <폴더>`를 주면 `static/` 대신 그 폴더 아래 같은 경로로 쓴다. 쉼표로 여러 시안을 줄 수 있다(`a,b`). 썸네일에는 `cwebp`, 녹화에는 `ffmpeg` · `ffprobe`가 있어야 한다.

10. **검사** — `pnpm board:check`. 빌드되는 시안 라우트마다 1–5 · 7 · 8 · 9가 있는지 대조한다. 매체 파일은 `static/`, 미리보기 폴더(`SPIKE_PREVIEW`)의 `media/` · `build/`, `--media <폴더>`에서 찾고, 이 기기에 그 프로젝트의 매체 폴더가 없으면 "확인 못 함"으로 둔다.
    `pnpm check`에는 들어 있지 않다. 등록 전의 시안도 짓고 얹을 수 있어야 하기 때문이다. 대신 배포가 빌드 뒤에 이 검사를 돌려 빠진 칸을 보인다(멈추지는 않는다). 빠진 칸의 목록이 곧 남은 등록 일이고, 시안을 다 올렸다고 하기 전에 그 시안의 줄이 비어 있는지 본다.
    보드에 올리지 않는 라우트(사이트 뼈대 같은 시안 아닌 페이지)는 `scripts/board/check-exceptions.json`에 까닭과 함께 적는다. 보드에 이름이 없는 속 페이지(1), 페이지 길이 밖에 적힌 요소, 비교 탭의 장면이 하나도 없는 긴 구간(2)은 빠진 칸으로 세지 않고 참고로 알린다.
    쪽이 다른 가지에서 미리보기에만 올라갔고 이 리포에는 아직 없는 시안도 보드에 세울 수 있다. `src/lib/board/elsewhere.json`에 주소와 그 아래 쪽을 적고 1 · 5 · 7 · 9를 한다. 라우트가 들어오면 검사가 그 줄을 지우라고 알린다.
    이 검사는 지금 체크아웃의 라우트만 본다. 다른 가지에서 얹은 쪽까지 보려면 `pnpm board:check --deployed` — 미리보기에 있는데 보드 카드도 예외도 없는 쪽을 마지막으로 올린 때 · 가지와 함께, 저장된 상태에만 남은 시안 · 요소 이름을 함께 알린다(알리기만 한다).
11. **미리보기에 올리기** — [serve/README.md](serve/README.md)의 「배포」.

스펙 탭(betlab)은 방향이 정해진 시안에만 쓴다: `src/lib/specs-draft/studies/<slug>.json`, 검사 `node scripts/specs-check.mjs`, 녹화 `node scripts/specs-clips.mjs <주소> <slug>`.

## 매체 더하기

- 사진 · 영상은 `static/<kind>/<p>/<slug>/media/`에 둔다. git은 이 폴더를 무시한다. 출처와 사용 허가는 같은 자리의 `MEDIA.md`(추적한다)에 적는다.
- 매체를 더하거나 지우면 `pnpm media:manifest`로 `media-manifest.json`을 다시 쓰고 함께 커밋한다(위 7의 주의 그대로). 매체가 있는 곳의 `pnpm build`는 목록과 디스크가 어긋나면 멈추고, 매체 없이 짓는 CI(`BUILD_WITHOUT_MEDIA=1`)는 목록에 있는 파일이 없는 것만 넘어간다.
- 목록에 올리지 않는 매체 폴더(스펙 녹화 · betlab 독자 참고 · dartwork와 gr-cnu의 참고)는 `scripts/media-manifest.mjs`의 `UNLISTED`가 정한다.
- 미리보기 서버가 내보내는 매체 자리에 옮기는 것은 「배포」다(위 11).

## 프로젝트 더하기

지금 구조에서 셋째 프로젝트는 dartwork를 본떠 짓는다.

1. `src/lib/hub/registry.ts` — 종류 아래 한 항목. 페이지는 표준 셋(`page('board', …)`, `page('brand', …)`, `page('refs', …)`)을 이 순서로.
2. 라우트 — `src/routes/<kind>/<p>/`에 `+page.svelte`(보드로 넘김)와 `board/` · `brand/` · `refs/` · `taste/`(공통 스타일 참고). `board/+page.svelte`는 `<Board project={…} {groups} />` 한 줄이다(`groups`는 4의 `concepts.ts`).
3. 보드 — `src/lib/board/projects/<p>.ts`(`BoardProject`: `boardData(kind, p, directions, elements)`, 주제 · 스타일 거르개 `sorting`, 탭 `tabs`, 다른 프로젝트와 겹치지 않는 브라우저 저장 이름 `storage`). 한 시안으로 정해지면 `settled`에 그 시안과 정한 날을 적는다. 시안 탭과 비교 탭이 그 시안에서 시작한다.
4. 목록 — 목록(directions), 요소 폴더와 그것을 모으는 파일(`src/lib/dartwork/catalog.ts`처럼), 스타일 · 주제, 회차와 이야기(`concepts.ts`의 `groups`). 비교 탭을 켜는 프로젝트는 `src/lib/compare/registry.ts`에도 한 줄(등록 검사가 읽는다. 시안이 아직 없어 `tabs.compare`를 끈 프로젝트는 첫 시안을 올릴 때 더한다). 속 페이지가 있는 시안은 그 이름을 `src/lib/board/pages.ts`에. 새 주제는 `src/lib/board/types.ts`의 `Topic`에도 더한다.
5. 시안을 하나씩 「시안 올리기」대로 올린다. `pnpm board:check`는 registry에 있는 프로젝트를 저절로 본다.

## 이름과 주소

번호 · 시안 · 용어 · 사이트 · 효과 · 캔버스의 이름 곁에 있는 복사 단추는 `E1-2 — https://…/board/?v=library&sel=e1-points:2`처럼 이름과 그것을 여는 주소를 한 줄로 복사한다(스타일 참고는 다음 줄에 캔버스 파일의 자리도). 대화에 이 줄이 오면 주소의 값이 가리키는 것이다 — `sel`은 요소의 id, `s`는 시안의 slug, `term`은 용어의 id, `ref`는 사이트나 캔버스, `#e<번호>`는 효과.

- 복사는 `src/lib/hub/CopyLink.svelte` 하나로 한다. 찾는 규칙(띄어 쓴 낱말 모두, 조사, 같은 뜻의 이름)은 `src/lib/board-v6/find.ts` 하나이고, 고른 줄의 모양은 `src/lib/hub/row.ts`에 있다.

## 판정을 읽고 적기

- **읽기** — `pnpm board:read <p>`. 대괄호 안은 바로 앞의 것을 정한 사람과 날이고, 대괄호가 없는 것은 그 줄의 앞에 적힌 것과 같다(평가의 이유는 사람만 같고 날은 다를 수 있다). 이름 없이 날만 있으면 그것 하나의 날이다. 사람의 이름과 메모가 들어 있으니 커밋 · PR처럼 공개되는 곳에 붙이지 않는다.
- **적기** — 대화에서 소유자가 정한 것만 보드에 적는다. 화면에는 「대화에서」와 그날로 보여, 사람이 보드에서 누른 것과 갈린다(사설망 주소로 보내면 그 기기를 쓰는 사람의 이름이 앞에 붙는다). 에이전트가 고른 분류나 평가는 적지 않는다.

  ```sh
  curl -fsS -H 'content-type: application/json' <주소>/<kind>/<p>/api/board \
    -d '{"op":"item","id":"<slug 또는 요소의 id>","patch":{"bucket":"landing"}}'
  ```

  `bucket`은 `landing`(랜딩) · `element`(부품) · `drop`(버림) · `undecided`(보류) 가운데 하나이고 `null`이면 분류를 지운다. 평가는 `"like": 1`이나 `-1`, 메모는 `"note"`다. 있던 메모를 고칠 때는 `"was": "<고치기 전 메모>"`를 함께 보낸다.

## 버린 것

보드(시안 · 요소), 참고(사이트 · 효과 · 구상), 스타일 참고에는 「버림」이 있다. 누르면 그 항목의 상태에 `bucket: 'drop'`이 남는다 — 보드는 시안의 slug와 요소의 id, 참고는 그 프로젝트 보드의 `ref-<slug>` · `fx-<slug>` · `idea-<slug>`, 스타일 참고는 공통 저장소(`/shared/common/api/board`)의 `taste:<캔버스>[/<조각>]`. 버린 항목은 기본 보기와 셈에서 빠지고, 그 페이지의 「버린 것」 탭에서 되살린다(`bucket: null`). 보드에서 시안을 버리면 자기 분류가 없는 요소도 따라 빠진다(분류가 있는 요소는 남는다).

- 에이전트는 버린 항목을 참고로 쓰지 않는다. 대화에서 참조 이름이나 번호로 가리킬 때도 버림인지 먼저 본다. 프로젝트 보드의 것은 `pnpm board:read <p>`로 본다(`ref-…` 같은 참고 항목은 `--json`에 있다).
- 파일(녹화 · 캔버스 · 목록 항목)은 소유자가 버린 것을 정리하라고 한 뒤, 지울 목록을 보여 확인받고서만 지운다. 지울 때 그 항목의 표시도 지운다(`bucket: null` — 남겨 두면 같은 이름이 다시 생겼을 때 버린 것으로 보인다. 프로젝트의 보드와 참고에 남은 표시는 `pnpm board:check --deployed`가 알려 준다. 스타일 참고의 것은 알려 주지 않는다).
