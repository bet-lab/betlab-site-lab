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
  예외는 시안 스펙 페이지(`/specs-draft-v2/`)의 녹화 `static/specs/media/`다. 목록에 올리지 않는다 — 페이지가 녹화 주소를 브라우저에서만
  이어 어느 빌드도 따라가지 않고, 녹화가 없는 기기에서는 그 자리에 빈 판이 보인다. 녹화의 기록(구간·찍은 날·커밋)은 `src/lib/specs-draft/clips.json`에 있고,
  `node scripts/specs-clips.mjs <주소> [시안…]`이 찍고 `--check`가 다시 찍을 것과 이 기기에 없는 녹화를 알린다. 다른 체크아웃에서는 녹화 폴더를 복사해 넣으면 보인다.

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

- 옮겨 오는 것은 글자 다섯의 윤곽(서체의 굵기 마스터 S 32·48·64·80, 보통 판)과 작은 판의 간격 규칙이다. 두 마스터 사이는 서체가 하듯 직선으로 잇는다. 스크립트는 그렇게 그린 S 54의 윤곽 전체(안쪽 윤곽 포함)가 로고 파일의 윤곽에서 1단위 안에 있는지, 두 쪽의 모든 윤곽을 따라가며 그 양옆이 칠해지는지가 서로 같은지(윤곽의 방향이 뒤집히거나 제 위를 되돌아가 글자 속이 메워지거나 비지 않는지 — 실제 채움 규칙인 감긴 수를 직접 잰다) 확인한 뒤에만 쓴다. 로고 파일이 보증하지 못하는 나머지 마스터(S 32·80)는 그 자체로 온전한 글자인지(윤곽의 모든 구간이 칠한 면과 빈 면의 경계인지, 방향이 굵기마다 같은지)를 따로 본다.
- 받은 폴더가 깨끗한 git 체크아웃이고(바뀐 것도, 무시되지 않는 새 파일도 없음) 읽는 두 파일이 그 커밋보다 새것일 때만 쓴다. 빌드한 뒤 체크아웃을 바꾸지 않는다(적히는 출처는 옮길 때의 커밋이다).
- `src/lib/brand/Wordmark.svelte`가 글자마다 한 경로로 그린다. 색은 둘레 글의 색(`currentColor`)을 따른다.
- 로고 파일은 오픈 라이선스가 아니다. 쓰임은 브랜드 리포의 `LOGO.md`를 따른다(연구실 홈페이지는 써도 되는 자리다).

### 표준 크기와 굵기 (`src/lib/brand/standard.svelte.ts`)

로고를 놓는 자리는 높이만 정한다. 높이는 표준 여덟 가운데 하나를 쓴다(b의 높이, px).

| 이름 | 높이 | 쓰는 자리 |
|---|---|---|
| `--wordmark-xs` | 12 | 바닥글의 작은 표시 |
| `--wordmark-s` | 16 | 작은 머리줄 |
| `--wordmark-m` | 20 | 큰 머리줄 · 좁은 화면 |
| `--wordmark-l` | 24 | 큰 머리줄 |
| `--wordmark-xl` | 36 | 끝 서명 · 좁은 화면 |
| `--wordmark-2xl` | 48 | 끝 서명 |
| `--wordmark-3xl` | 72 | 큰 끝 서명 · 좁은 화면 |
| `--wordmark-4xl` | 96 | 큰 끝 서명 |

```svelte
<a class="mark" href="#top" aria-label="betlab, home"><Wordmark size="s" /></a>

<style>
	.mark :global(svg) {
		height: var(--wordmark-s);
	}
</style>
```

- 이 변수들은 로고 자신(`svg`)에 실려 있다. 놓는 자리의 CSS가 `height: var(--wordmark-…)`로 고르고, 중단점에서 다른 것으로 바꾼다. `size`는 미리 그려 둔 페이지가 화면에서 제 높이를 재기 전에 쓸 값이다(가장 넓은 화면의 것을 준다).
- 굵기와 글자 사이는 컴포넌트가 화면에서 잰 제 높이로 정한다. 같은 획도 크면 무겁게, 작으면 가늘게 읽히므로 굵기가 크기를 조금 따라간다(곡선은 `standard.svelte.ts`의 `curves`). 24px 아래에서는 브랜드의 작은 판 규칙대로 글자 사이가 벌어진다.
- 굵기 곡선은 고르는 중이다. 견줄 것 셋(고정 · A · B)이 `curves`에 있고, 어느 페이지든 주소에 `?wm=flat|a|b`를 붙이면 그 곡선으로 그린다(붙어 있는 동안 키 1 · 2 · 3으로 제자리에서 바꾼다. 페이지를 옮길 때마다 주소를 다시 읽고, 인자가 없으면 기본 곡선으로 돌아간다). 하나로 정해지면 나머지와 이 인자를 걷는다.
- `/brand/`는 표준 크기를 실제 크기로 한 장에 놓은 작업용 페이지다.
- 로고로 바꾸는 것은 혼자 서 있는 표시(머리줄의 이름, 끝 장면의 서명)다. 문장이나 저작권 줄 안의 연구실 이름은 글자로 둔다.
- 로고는 보조 기술에 숨겨져 있다. 둘레에 이름을 말해 주는 것(링크의 `aria-label`, 곁의 글)이 없으면 `label="betlab"`을 준다.
- 지금 이 컴포넌트를 쓰는 판은 B3 v8·B3 v9다.

## 미리보기 서버

`serve/serve.mjs`는 `build/`를 127.0.0.1에서만 내보내고 `/healthz`와 접근 기록을 둔다.
`serve/install.sh install <port>`가 사용자 LaunchAgent로 띄우고(기록은 `~/Library/Logs/betlab-site/`),
`serve/install.sh uninstall`이 내린다. 사설망 프록시는 따로 붙인다.
`--state <폴더>`를 주면 첫 화면 보드의 저장 API(`GET/POST /api/board`, `serve/board-api.mjs`)를 열고 그 폴더에 `board.json`과 변경 기록을 둔다
(설치기는 `~/Library/Application Support/betlab-site/`, `SPIKE_STATE`로 바꿀 수 있다). 옛 목록 첫 화면은 `/list/`로 옮겼다.
