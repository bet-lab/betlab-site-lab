# 작업 지침

betlab · dartwork · 그린리모델링 인재양성 사업단 홈페이지의 디자인 시안과, 그 시안을 쌓아 두고 견주고 고르는 「웹페이지 제작 허브」가 있는 공개 리포다. 게시하는 사이트가 아니다(betlab 사이트의 소스는 `bet-lab/bet-lab.github.io`).

앱은 `spikes/landing-directions/` 하나다. 아래의 경로와 명령은 모두 그 폴더에서다.

## 읽을 것

| 할 일 | 문서 |
|---|---|
| 허브의 주소, 틀, 매체 | `README.md` |
| 시안 · 매체 · 프로젝트를 허브에 올린다, 보드의 판정을 읽고 적는다, 버린 것을 다룬다 | `HUB.md` |
| 「보드 봐줘」라는 말을 들었다, 대화에 보드의 주소가 왔다 | `HUB.md`의 「요청을 처리하기」, 「이름과 주소」 |
| 시안을 짓거나 고친다 | `DIRECTIONS.md`의 「공통 규칙」, 그 시안의 기록 `notes/` |
| betlab 로고를 놓는다 | `src/lib/brand/README.md` |
| 미리보기에 올린다, 서비스를 설치한다 | `serve/README.md` |
| 서버 코드나 저장된 보드를 손댄다 | `serve/STATE.md` |

## 지킬 것

- **공개되는 곳이다.** 사람의 말 원문, 이름과 이메일, 개인 폴더의 경로, 사설망의 주소와 기기 이름, 비용 내역을 파일 · 커밋 · PR에 적지 않는다. 결정은 결과와 까닭만 적는다.
- **저장된 보드에는 두 가지만 적는다.** 소유자가 정한 판정, 그리고 보드로 온 요청의 상태와 답이다(적는 법은 `HUB.md`의 「판정을 읽고 적기」, 「요청을 처리하기」). 그 밖에는 `pnpm board:read <프로젝트>`로 읽기만 한다. 저장을 시험할 때는 `node serve/serve.mjs --port <빈 포트> --state <임시 폴더>`로 따로 띄운 서버에만 쓴다. 상태 폴더의 `revs/`는 지우거나 고치지 않는다. 잘못 쓴 것은 앞 판의 내용을 새 번호로 더해 되돌리고 알린다.
- **고르지 않은 시안의 분류는 그대로 둔다.** 에이전트가 고른 분류나 평가는 적지 않는다. 버린 시안과 참고는 근거로 쓰지 않는다.
- **고친 시안은 `-v2`, `-v3`으로 따로 둔다.** 다른 세션이 맡은 시안의 파일은 건드리지 않는다.
- **시안의 화면은 공개할 최종판처럼 만든다.** 임시 · 예시 · 시안이라는 글, 링크와 버튼의 글 옆 화살표, 둥근 상자의 한쪽 강조선을 두지 않는다. 지어낸 수치와 임시 매체는 그 시안의 `notes/`와 `MEDIA.md`에 적는다.
- **허브에는 몇 주 뒤에 봐도 뜻이 있는 것만 둔다.** 물음, 알림, 최근 소식은 올리지 않는다. 화면은 `src/lib/components/ui/`(shadcn-svelte)의 부품으로 짓는다.
- 화면과 문서의 연구실 이름은 `betlab`이다. `bet-lab`은 GitHub 주소에만 쓴다.

## 코드의 자리

| 폴더 | 무엇 |
|---|---|
| `src/routes/sites/<프로젝트>/<시안>/`, `src/lib/<시안>/` | 시안(dartwork와 사업단은 `src/lib/dartwork/`, `src/lib/gr-cnu/` 아래) |
| `src/lib/board/` | 보드의 자료 · 저장 · 규칙 |
| `src/lib/board-v6/`, `board-v2/` · `board-v3/` · `board-v4/` | 보드의 화면. 번호는 지어진 차례일 뿐 모두 지금 쓴다 |
| `src/lib/hub/` | 사이드바와 여러 쪽이 함께 쓰는 부품. 프로젝트와 쪽의 목록은 `registry.ts` |
| `src/lib/refs-audience/`, `refs/`, `library/`, `taste-refs/` | 참고, 스타일 참고 |
| `serve/`, `scripts/board/` | 미리보기 서버와 배포, 보드에 올리는 명령 |
| `serve/tests/`, `tests/board/` | 시험 |

코드의 주석은 영어, 문서와 화면의 글은 한국어다(betlab 시안의 기본 언어는 영어).

## 검사

| 명령 | 무엇 | 걸리는 시간 |
|---|---|---|
| `pnpm check` | 타입과 Svelte 진단 | 30초 |
| `pnpm build` | 매체 목록 대조와 정적 빌드. 매체가 없는 체크아웃에서는 `BUILD_WITHOUT_MEDIA=1` | 1분 |
| `pnpm test:serve` | 서버, 저장 API, 보드의 명령 | 1분 |
| `pnpm test:board` | 허브의 쪽들을 Chromium과 WebKit에서 눌러 본다. 하나만 돌리려면 이름을 붙인다(`pnpm test:board webkit`) | 4분 |
| `pnpm board:check` | 보드에 올리다 빠뜨린 것 | 몇 초 |

- 시안을 고쳤으면 `pnpm check`와 매체가 있는 곳의 `pnpm build`를 돌리고, Chromium과 WebKit(Safari)에서 데스크톱(1440×900) · 펼친 폴더블(870×810) · 휴대폰(390×844)을 눈으로 본다. 보드에 올렸으면 `pnpm board:check`.
- 허브의 쪽을 고쳤으면 `pnpm test:board`, 서버나 명령을 고쳤으면 `pnpm test:serve`도 돌린다. CI는 PR과 `main`에서 `pnpm check`, `pnpm test:serve`, `pnpm test:board`, 매체 없는 빌드를 돌린다.
- 허브의 화면이나 조작이 바뀌면 머지하기 전에 전후 그림과 열어 볼 주소를 소유자에게 보인다.

## 가지와 배포

- 원격의 이름은 체크아웃마다 다르다. `git remote -v`에서 `bet-lab/betlab-site-lab`을 가리키는 것에 올린다. 게시하는 사이트의 원격에는 올리지 않는다.
- 여럿이 함께 고친다. 자기 워크트리와 가지에서 일하고, 올리기 전에 최신 `main`을 합친다. 허브 · 서버 · 도구 · CI는 PR로 넣는다.
- 미리보기에는 `node serve/deploy.mjs`로만 올린다(고친 쪽만이면 `--only`). 그 자리에 손으로 복사하지 않는다.
